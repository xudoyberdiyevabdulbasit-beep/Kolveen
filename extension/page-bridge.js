/**
 * Kolveen page bridge.
 *
 * A content script runs in an isolated world: it can see the DOM but not the
 * page's JavaScript objects. Almost everything Kolveen needs about a video —
 * a *fresh* caption track list with signed URLs, the exact duration, the
 * chapter markers — lives on YouTube's own player object and in
 * `ytInitialData`. So this small script is injected into the page world and
 * answers questions over `window.postMessage`.
 *
 * It is intentionally read-only: it never changes YouTube's state, it only
 * reports what the page already knows.
 */
(() => {
  const CS = 'kolveen-cs';
  const PAGE = 'kolveen-page';

  function player() {
    return document.querySelector('#movie_player') || document.querySelector('.html5-video-player');
  }

  /**
   * Depth-first search for every value under `key`. Used to find chapter
   * renderers without hard-coding YouTube's very deep and very unstable
   * `playerOverlays.….multiMarkersPlayerBarRenderer.…` path.
   */
  function collect(node, key, out = [], depth = 0) {
    if (!node || typeof node !== 'object' || depth > 14) return out;
    if (Array.isArray(node)) {
      for (const item of node) collect(item, key, out, depth + 1);
      return out;
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      else collect(v, key, out, depth + 1);
    }
    return out;
  }

  function textOf(node) {
    if (!node) return '';
    if (typeof node === 'string') return node;
    if (node.simpleText) return node.simpleText;
    if (Array.isArray(node.runs)) return node.runs.map((r) => r.text ?? '').join('');
    return '';
  }

  /** Chapters from `ytInitialData`, when it is still describing this video. */
  function chaptersFromInitialData(videoId) {
    const data = window.ytInitialData;
    if (!data) return null;
    const currentId = data?.currentVideoEndpoint?.watchEndpoint?.videoId;
    if (currentId && videoId && currentId !== videoId) return null; // stale after SPA nav

    const renderers = collect(data, 'chapterRenderer');
    if (renderers.length === 0) return null;
    const chapters = renderers
      .map((r) => ({ title: textOf(r.title), start: Number(r.timeRangeStartMillis ?? 0) / 1000 }))
      .filter((c) => Number.isFinite(c.start));
    return chapters.length > 0 ? chapters : null;
  }

  /**
   * Chapters from the progress bar. YouTube renders one
   * `.ytp-chapter-hover-container` per chapter, sized proportionally, so the
   * boundaries can be recovered from the widths even when `ytInitialData` has
   * gone stale. Titles are not available this way, hence "Chapter N".
   */
  function chaptersFromProgressBar(duration) {
    const containers = document.querySelectorAll('#movie_player .ytp-chapter-hover-container');
    if (containers.length < 2 || !duration) return null;
    let totalWidth = 0;
    const widths = [];
    for (const el of containers) {
      const width = el.getBoundingClientRect().width;
      widths.push(width);
      totalWidth += width;
    }
    if (totalWidth <= 0) return null;
    const chapters = [];
    let cursor = 0;
    widths.forEach((width, i) => {
      chapters.push({ title: `Chapter ${i + 1}`, start: (cursor / totalWidth) * duration });
      cursor += width;
    });
    return chapters;
  }

  /**
   * Chapter titles from the description's chapter list, when the panel has been
   * rendered. Used to put real names on progress-bar-derived boundaries.
   */
  function chaptersFromMacroMarkers() {
    const items = document.querySelectorAll('ytd-macro-markers-list-item-renderer');
    if (items.length === 0) return null;
    const chapters = [];
    for (const item of items) {
      const title = item.querySelector('#details h4')?.textContent?.trim();
      const time = item.querySelector('#time')?.textContent?.trim();
      if (!title || !time) continue;
      const parts = time.split(':').map(Number);
      if (parts.some((n) => !Number.isFinite(n))) continue;
      const start = parts.reduce((acc, n) => acc * 60 + n, 0);
      chapters.push({ title, start });
    }
    return chapters.length > 0 ? chapters : null;
  }

  function readChapters(videoId, duration) {
    const named = chaptersFromInitialData(videoId) ?? chaptersFromMacroMarkers();
    if (named) return named;
    return chaptersFromProgressBar(duration) ?? [];
  }

  function readVideoData() {
    const p = player();
    let response = null;
    try {
      response = p?.getPlayerResponse?.() ?? window.ytInitialPlayerResponse ?? null;
    } catch {
      response = window.ytInitialPlayerResponse ?? null;
    }

    const details = response?.videoDetails ?? {};
    const videoId = details.videoId ?? new URLSearchParams(location.search).get('v') ?? null;

    let duration = Number(details.lengthSeconds);
    if (!Number.isFinite(duration) || duration <= 0) {
      try { duration = Number(p?.getDuration?.()) || 0; } catch { duration = 0; }
    }

    const tracks = (response?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []).map((t) => ({
      baseUrl: t.baseUrl,
      languageCode: t.languageCode,
      name: textOf(t.name),
      kind: t.kind ?? null, // 'asr' for auto-generated
      isTranslatable: Boolean(t.isTranslatable),
    }));

    const thumbnails = details?.thumbnail?.thumbnails ?? [];

    return {
      videoId,
      title: details.title ?? document.title.replace(/ - YouTube$/, ''),
      channel: details.author ?? '',
      duration,
      thumbnail: thumbnails.at(-1)?.url ?? (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : ''),
      isLive: Boolean(details.isLive || details.isLiveContent),
      captionTracks: tracks,
      chapters: readChapters(videoId, duration),
    };
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const message = event.data;
    if (!message || message.source !== CS) return;

    if (message.type === 'GET_VIDEO_DATA') {
      let payload = null;
      let error = null;
      try {
        payload = readVideoData();
      } catch (err) {
        error = String(err?.message ?? err);
      }
      window.postMessage({ source: PAGE, type: 'VIDEO_DATA', requestId: message.requestId, payload, error }, '*');
    }
  });

  // Let the content script know the bridge is live, in case it loaded first.
  window.postMessage({ source: PAGE, type: 'BRIDGE_READY' }, '*');
})();
