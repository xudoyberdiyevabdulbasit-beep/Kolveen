/**
 * The session: one instance per watch page, tying the player, the storage layer
 * and the UI together.
 *
 * Two behaviours are worth reading closely.
 *
 * **Visibility.** The Kolveen bar mirrors YouTube's own controls, because it is
 * mounted inside the player and simply reflects the `ytp-autohide` class. But
 * mirroring alone would make the Search panel vanish mid-sentence, since typing
 * involves no mouse movement and YouTube's idle timer does not care that the
 * user is busy. So Kolveen is "engaged" whenever a panel or modal is open and
 * stays visible; and it closes on an explicit signal instead — a pointer press
 * outside the player, which is also when YouTube hides its own controls.
 *
 * **Navigation.** Every Kolveen-initiated seek goes through `navigateTo`, which
 * records the departed position in the timeline history first. Ordinary playback
 * and YouTube's own skip controls never touch that history.
 */

import { PlayerAdapter } from './player.js';
import { Host } from './ui/host.js';
import { Menu } from './ui/menu.js';
import { requestVideoData } from './bridge.js';
import { downloadTranscript } from './transcriptFetch.js';
import { TimelineHistory } from '../core/history.js';
import { getSettings, updateSettings as persistSettings } from '../core/settings.js';
import { normaliseChapters } from '../core/chapters.js';
import { formatExact } from '../core/time.js';
import { loadTranscript, STATUS } from '../core/transcript.js';
import {
  getWorkspace, createWorkspace, updateWorkspace, recordPosition,
  listCategories, categoryName, thumbnailFor,
} from '../core/workspaces.js';
import { addBookmark, countBookmarks, describeMoment } from '../core/bookmarks.js';
import { checkQuota, recordBookmark, recordWorkspace, isPremium } from '../core/entitlements.js';

import { askCreateWorkspace, askWorkspaceCategory, blockedDialog } from './ui/panels/workspaceCreate.js';
import { askAddBookmark } from './ui/panels/addBookmark.js';
import { bookmarksPanel } from './ui/panels/bookmarksPanel.js';
import { searchPanel } from './ui/panels/searchPanel.js';
import { jumpPanel } from './ui/panels/jumpPanel.js';
import { settingsPanel } from './ui/settings/index.js';
import { openRepeatDialog } from './ui/settings/remainingFunctions.js';
import { modal, button, el } from './ui/components.js';

const POSITION_SAVE_INTERVAL_MS = 5000;
const QUICK_HISTORY_URL = 'https://myactivity.google.com/product/youtube';

export class Session {
  constructor({ videoId, playerEl }) {
    this.videoId = videoId;
    this.playerEl = playerEl;
    this.player = new PlayerAdapter(playerEl);
    this.host = new Host(playerEl);
    this.menu = new Menu(this, this.host);
    this.history = new TimelineHistory();

    this.workspace = null;
    this.transcript = null;
    this.settings = null;
    this.video = { title: '', channel: '', duration: 0, thumbnail: thumbnailFor(videoId), chapters: [] };

    this.panelStack = [];
    this.modals = [];
    this.menuOpen = false;
    this.ready = false;
    this.destroyed = false;
    this.disposers = [];
    this.lastSavedAt = 0;
  }

  /* ── Lifecycle ─────────────────────────────────────────────────────────── */

  async start() {
    this.settings = await getSettings();
    this.host.setTheme(this.settings.appearance.theme);

    // Mirror YouTube's controls *before* anything that touches the network, so
    // the K button is never briefly dead while a page-bridge request is in
    // flight. (An earlier version loaded video data first, and the button
    // stayed invisible for as long as that took.)
    this.#wireVisibility();
    this.#wirePositionTracking();
    this.#syncVisibility();

    await this.#loadVideoData();
    this.workspace = await getWorkspace(this.videoId);
    if (this.workspace) await this.#hydrateWorkspace();

    this.applyRepeat();
    this.ready = true;
    this.#syncVisibility();
  }

  destroy() {
    this.destroyed = true;
    for (const dispose of this.disposers) dispose();
    this.disposers.length = 0;
    this.player.destroy();
    this.host.destroy();
  }

  /**
   * Read what the page knows about this video. The bridge is the good path; if
   * it is unavailable we still show a usable workspace using the DOM title and
   * the media element's duration.
   */
  async #loadVideoData() {
    let data = null;
    try {
      data = await requestVideoData();
    } catch {
      data = null;
    }
    const duration = data?.duration || this.player.duration;
    this.video = {
      title: data?.title || document.title.replace(/ - YouTube$/, ''),
      channel: data?.channel ?? '',
      duration,
      thumbnail: data?.thumbnail || thumbnailFor(this.videoId),
      chapters: normaliseChapters(data?.chapters ?? [], duration),
      captionTracks: data?.captionTracks ?? [],
      isLive: Boolean(data?.isLive),
    };
  }

  async #hydrateWorkspace() {
    this.transcript = await loadTranscript(this.videoId);
    const count = await countBookmarks(this.videoId);
    const categories = await listCategories();
    this.workspaceCategoryName = categoryName(categories, this.workspace.categoryId);

    // Keep the workspace's cached copy of the video's identity fresh — titles
    // get edited and chapters get added after a workspace is created.
    const patch = { bookmarkCount: count };
    if (this.video.duration && this.video.duration !== this.workspace.duration) patch.duration = this.video.duration;
    if (this.video.title && this.video.title !== this.workspace.title) patch.title = this.video.title;
    if (this.video.chapters.length) patch.chapters = this.video.chapters;
    this.workspace = await updateWorkspace(this.videoId, patch);

    // A transcript that never finished downloading (tab closed mid-fetch)
    // should not stay "pending" forever.
    if (this.workspace.transcript?.status === STATUS.pending && !this.transcript) {
      this.#beginTranscriptDownload();
    }
  }

  /* ── Visibility ────────────────────────────────────────────────────────── */

  get engaged() {
    return this.panelStack.length > 0 || this.modals.length > 0;
  }

  #syncVisibility() {
    this.host.setBarVisible(this.player.controlsVisible || this.engaged);
  }

  #wireVisibility() {
    this.disposers.push(this.player.onControlsChange(() => this.#syncVisibility()));

    // An explicit press outside the player is the signal to pack up: YouTube
    // hides its controls for the same reason.
    const onPointerDown = (event) => {
      if (this.playerEl.contains(event.target)) return;
      this.closeEverything();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    this.disposers.push(() => document.removeEventListener('pointerdown', onPointerDown, true));

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (this.modals.length) this.closeModal(this.modals.at(-1));
      else if (this.panelStack.length) this.closePanel();
      else if (this.menuOpen) this.setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    this.disposers.push(() => document.removeEventListener('keydown', onKeyDown));
  }

  #wirePositionTracking() {
    this.disposers.push(this.player.onTimeUpdate((time) => {
      if (!this.workspace) return;
      const now = Date.now();
      if (now - this.lastSavedAt < POSITION_SAVE_INTERVAL_MS) return;
      this.lastSavedAt = now;
      recordPosition(this.videoId, time).then((updated) => {
        if (updated) this.workspace = updated;
      });
    }));
  }

  /* ── Menu and panels ───────────────────────────────────────────────────── */

  /** Pressing K: first time on a video it offers a workspace, thereafter it toggles the menu. */
  async onLogoClick() {
    // The button exists from the moment the player does, but a click before
    // `start()` has finished would work with half-loaded video data.
    if (!this.ready) return;
    if (!this.workspace) {
      await this.createWorkspaceFlow();
      return;
    }
    this.setMenuOpen(!this.menuOpen);
  }

  setMenuOpen(open) {
    this.menuOpen = Boolean(open);
    this.menu.setOpen(this.menuOpen);
    if (!this.menuOpen) this.closePanel({ all: true });
    this.#syncVisibility();
  }

  rebuildMenu() {
    if (this.menuOpen) this.menu.rebuild();
  }

  openNamedPanel(name) {
    const factory = {
      search: () => searchPanel(this),
      jump: () => jumpPanel(this),
      bookmarks: () => bookmarksPanel(this),
      settings: () => settingsPanel(this),
    }[name];
    if (!factory) return;
    this.closePanel({ all: true });
    const view = factory();
    this.currentPanelName = name;
    if (name === 'search') this.searchView = view;
    if (name === 'jump') this.jumpView = view;
    this.openPanelNode(view);
  }

  /** Push a panel. Closing it returns to whatever was underneath (e.g. Settings). */
  openPanelNode(view) {
    const previous = this.panelStack.at(-1);
    if (previous) previous.root.remove();
    this.panelStack.push(view);
    this.host.panels.append(view.root);
    this.#syncVisibility();
  }

  closePanel({ all = false } = {}) {
    const closing = this.panelStack.pop();
    closing?.root.remove();
    if (all) {
      for (const view of this.panelStack) view.root.remove();
      this.panelStack.length = 0;
    } else {
      const restored = this.panelStack.at(-1);
      if (restored) this.host.panels.append(restored.root);
    }
    this.#syncVisibility();
  }

  openModal(node) {
    this.modals.push(node);
    this.host.panels.append(node);
    this.#syncVisibility();
  }

  closeModal(node) {
    node?.remove();
    this.modals = this.modals.filter((m) => m !== node);
    this.#syncVisibility();
  }

  closeEverything() {
    for (const node of this.modals) node.remove();
    this.modals = [];
    this.closePanel({ all: true });
    this.setMenuOpen(false);
  }

  /* ── Navigation ────────────────────────────────────────────────────────── */

  /**
   * The single entry point for every Kolveen-initiated seek.
   *
   * It records the position being left onto the back stack *before* moving, so
   * pressing ← afterwards returns there. Playback the user does themselves,
   * including YouTube's own skip controls, never comes through here and so never
   * disturbs the history — which is exactly the rule the specification sets out.
   */
  navigateTo(seconds, { pause = false, recordHistory = true } = {}) {
    if (recordHistory) this.history.recordDeparture(this.player.currentTime);
    this.player.seek(seconds, { pause });
    this.menu.refreshNav();
    if (this.workspace) {
      recordPosition(this.videoId, seconds).then((updated) => { if (updated) this.workspace = updated; });
    }
  }

  goBack() {
    const target = this.history.goBack(this.player.currentTime);
    if (target === null) return;
    this.player.seek(target, { pause: false });
    this.menu.refreshNav();
  }

  goForward() {
    const target = this.history.goForward(this.player.currentTime);
    if (target === null) return;
    this.player.seek(target, { pause: false });
    this.menu.refreshNav();
  }

  goToLastWatched() {
    const target = this.workspace?.lastWatched ?? 0;
    if (target <= 0) return;
    this.navigateTo(target, { pause: this.settings.behaviour.pauseAfterJump });
  }

  goToWorkspace(workspace) {
    window.location.href = `https://www.youtube.com/watch?v=${encodeURIComponent(workspace.videoId)}`;
  }

  openQuickHistory() {
    chrome.runtime.sendMessage({ type: 'KOLVEEN_OPEN_TAB', url: QUICK_HISTORY_URL });
  }

  /* ── Workspace creation ────────────────────────────────────────────────── */

  async createWorkspaceFlow() {
    const quota = await checkQuota('workspace', { duration: this.video.duration });
    if (!quota.allowed) {
      blockedDialog(this, { title: 'Not available on the Free plan', message: quota.reason });
      return;
    }

    const answer = await askCreateWorkspace(this, { video: this.video });
    if (!answer) return; // Cancel on the first popup means: do not create.

    this.workspace = await createWorkspace({
      videoId: this.videoId,
      purpose: answer.purpose,
      categoryId: null,
      video: this.video,
    });
    await recordWorkspace();

    // Start the transcript now, so it downloads while the user picks a category.
    this.#beginTranscriptDownload();

    // Cancel on the second popup means: created, but Unspecified.
    const categoryId = await askWorkspaceCategory(this);
    this.workspace = await updateWorkspace(this.videoId, { categoryId });
    const categories = await listCategories();
    this.workspaceCategoryName = categoryName(categories, categoryId);

    this.setMenuOpen(true);
  }

  #beginTranscriptDownload() {
    updateWorkspace(this.videoId, { transcript: { status: STATUS.pending, error: null } });
    downloadTranscript(this.videoId, { tracks: this.video.captionTracks }).then(async (record) => {
      if (this.destroyed) return;
      this.transcript = record;
      this.workspace = await updateWorkspace(this.videoId, {
        transcript: {
          status: record.status,
          cueCount: record.cueCount,
          lang: record.lang,
          fetchedAt: record.fetchedAt,
          error: record.error,
        },
      });
    });
  }

  async redownloadTranscript() {
    const record = await downloadTranscript(this.videoId, { tracks: this.video.captionTracks });
    this.transcript = record;
    this.workspace = await updateWorkspace(this.videoId, {
      transcript: {
        status: record.status, cueCount: record.cueCount, lang: record.lang,
        fetchedAt: record.fetchedAt, error: record.error,
      },
    });
    return record;
  }

  /* ── Bookmarks ─────────────────────────────────────────────────────────── */

  /**
   * Add Bookmark. With Insta Bookmark on this saves immediately with no
   * questions; otherwise it opens the full popup.
   */
  async addBookmarkFlow() {
    if (!this.workspace) return;
    const quota = await checkQuota('bookmark');
    if (!quota.allowed) {
      blockedDialog(this, { title: 'Bookmark limit reached', message: quota.reason });
      return;
    }

    const time = this.player.currentTime;

    if (this.settings.functionalities.instaBookmark) {
      const moment = describeMoment({
        time,
        duration: this.video.duration,
        chapters: this.video.chapters,
        cues: this.transcript?.cues ?? [],
      });
      await addBookmark(this.videoId, { name: '', categoryId: null, note: '', moment });
      await recordBookmark();
      await this.#refreshBookmarkCount();
      this.#flashBookmarkConfirmation(time);
      return;
    }

    this.bookmarkSeq = await countBookmarks(this.videoId);
    const answer = await askAddBookmark(this, { time });
    if (!answer) return;
    await addBookmark(this.videoId, answer);
    await recordBookmark();
    await this.#refreshBookmarkCount();
  }

  #flashBookmarkConfirmation(time) {
    const { root } = modal({
      title: 'Bookmark saved',
      onClose: () => this.closeModal(root),
      body: [el('p.k-note', {}, 'Saved at ', el('span.k-time', { text: formatExact(time) }), ' in Unspecified.')],
      foot: [button('OK', { variant: 'primary', onClick: () => this.closeModal(root) })],
    });
    this.openModal(root);
    setTimeout(() => this.closeModal(root), 1600);
  }

  async #refreshBookmarkCount() {
    const count = await countBookmarks(this.videoId);
    this.workspace = await updateWorkspace(this.videoId, { bookmarkCount: count });
    this.rebuildMenu();
  }

  async setBookmarkCount(count) {
    this.workspace = await updateWorkspace(this.videoId, { bookmarkCount: count });
    this.rebuildMenu();
  }

  /* ── Settings plumbing ─────────────────────────────────────────────────── */

  async updateSettings(patch) {
    this.settings = await persistSettings(patch);
    return this.settings;
  }

  applyTheme() {
    this.host.setTheme(this.settings.appearance.theme);
  }

  applyRepeat() {
    this.player.setRepeat(this.settings.repeat);
  }

  refreshJumpUnits() {
    this.jumpView?.refreshUnits?.();
  }

  refreshSearchMode() {
    this.searchView?.refreshMode?.();
    this.rebuildMenu();
  }

  openRepeatDialog() {
    openRepeatDialog(this, () => this.rebuildMenu());
  }

  /** Gate a premium feature, explaining rather than silently doing nothing. */
  async requirePremium(featureName) {
    if (await isPremium()) return true;
    blockedDialog(this, {
      title: `${featureName} is Premium`,
      message: `${featureName} is part of Kolveen Premium ($4.99/month).`,
    });
    return false;
  }
}
