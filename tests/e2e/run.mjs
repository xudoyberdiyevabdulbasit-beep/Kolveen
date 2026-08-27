/**
 * End-to-end tests.
 *
 * These drive a real Chromium with the unpacked extension loaded, against a
 * structurally faithful mock of a YouTube watch page served by request
 * interception. That combination matters: the URL really is
 * `https://www.youtube.com/watch?v=…`, so the extension's content script matches
 * and runs exactly as it would in production, but the page underneath is
 * deterministic and offline.
 *
 * Run with `npm run test:e2e`.
 */

import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';

import { TRANSCRIPT_JSON3, WATCH_URL } from './fixtures/data.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const extensionPath = resolve(repo, 'extension');
const shotsDir = resolve(here, 'screenshots');

/* ── A very small test harness ──────────────────────────────────────────── */

const results = [];
let page = null;

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ok    ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error });
    console.log(`  FAIL  ${name}`);
    console.log(`        ${String(error.message).split('\n').join('\n        ')}`);
    const safe = name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    await page?.screenshot({ path: resolve(shotsDir, `failure-${safe}.png`) }).catch(() => {});
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
}

function assertClose(actual, expected, tolerance, message) {
  if (!(Math.abs(actual - expected) <= tolerance)) {
    throw new Error(`${message}\n  expected: ${expected} ±${tolerance}\n  actual:   ${actual}`);
  }
}

/* ── Fixtures served by request interception ───────────────────────────── */

const MINIMAL_PAGE = (title, body) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${title} - YouTube</title></head><body>${body}</body></html>`;

/** A 1×1 transparent PNG, so thumbnails resolve without a network round trip. */
const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

/**
 * Serve the test video. A `<video>` element requests byte ranges, and Chromium
 * aborts playback if it asks for a range and gets a plain 200 back — so this
 * has to answer with a real 206 and a `Content-Range`.
 */
function serveVideo(route, videoBuffer) {
  const range = route.request().headers().range;
  const total = videoBuffer.length;
  if (!range) {
    return route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes', 'Content-Length': String(total) },
      body: videoBuffer,
    });
  }
  const match = /bytes=(\d*)-(\d*)/.exec(range) ?? [];
  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  return route.fulfill({
    status: 206,
    headers: {
      'Content-Type': 'video/webm',
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(end - start + 1),
    },
    body: videoBuffer.subarray(start, end + 1),
  });
}

async function installRoutes(context, { watchHtml, videoBuffer }) {
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const { protocol, hostname, pathname } = url;

    // Never interfere with the extension loading its own resources.
    if (protocol !== 'http:' && protocol !== 'https:') return route.continue();

    if (hostname === 'i.ytimg.com') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL_PNG });
    }
    if (hostname !== 'www.youtube.com' && hostname !== 'm.youtube.com') {
      return route.abort();
    }
    if (pathname === '/watch') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: watchHtml });
    }
    if (pathname === '/kolveen-test.webm') {
      return serveVideo(route, videoBuffer);
    }
    if (pathname === '/api/timedtext') {
      // Kolveen asks for json3 first; answer only that, as YouTube does.
      if (url.searchParams.get('fmt') !== 'json3') return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(TRANSCRIPT_JSON3) });
    }
    if (pathname === '/thumb.jpg') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL_PNG });
    }
    if (pathname.startsWith('/shorts/')) {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: MINIMAL_PAGE('Shorts', '<h1>Shorts</h1>') });
    }
    if (pathname === '/') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: MINIMAL_PAGE('Home', '<h1>Home</h1>') });
    }
    return route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' });
  });
}

/* ── Page helpers ──────────────────────────────────────────────────────── */

const K = '.k-logo';

const showControls = () => page.evaluate(() => window.__kolveenTest.showControls());
const hideControls = () => page.evaluate(() => window.__kolveenTest.hideControls());
const currentTime = () => page.evaluate(() => window.__kolveenTest.currentTime());
const isPaused = () => page.evaluate(() => window.__kolveenTest.paused());
const seek = (t) => page.evaluate((time) => window.__kolveenTest.seek(time), t);
const barClass = () => page.locator('.k-bar').getAttribute('class');
const shot = (name) => page.screenshot({ path: resolve(shotsDir, `${name}.png`) });

/** Click the Jump direction button until it shows the mode we want. */
async function setJumpDirection(emoji) {
  const dir = page.locator('.k-panel .k-dir');
  for (let i = 0; i < 5; i += 1) {
    if ((await dir.innerText()).trim() === emoji) return;
    await dir.click();
    await page.waitForTimeout(120);
  }
  throw new Error(`could not select direction ${emoji}`);
}

async function openWatchPage() {
  await page.goto(WATCH_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__kolveenTest?.duration() > 0, { timeout: 15000 });
  await page.waitForSelector(K, { timeout: 15000 });
  await showControls();
}

/** Open the Kolveen menu, creating the workspace first if needed. */
async function openMenu() {
  await showControls();
  if (await page.locator('.k-menu.is-open').count() === 0) {
    await page.locator(K).click();
    await page.waitForTimeout(250);
  }
}

/** Close any open Kolveen panels, one level at a time. */
async function closeAllPanels() {
  for (let i = 0; i < 6 && (await page.locator('.k-panel').count()) > 0; i += 1) {
    await page.locator('.k-panel .k-head .k-btn').last().click();
    await page.waitForTimeout(150);
  }
}

async function openSearch() {
  await closeAllPanels();
  await openMenu();
  await page.locator('.k-menu').getByRole('button', { name: 'Search', exact: true }).click();
  await page.waitForSelector('.k-panel .k-input', { timeout: 5000 });
}

/**
 * Wait until the transcript has landed and Search can use it. The download
 * starts in the background when the workspace is created, so the first query
 * may legitimately arrive too early.
 */
async function waitForTranscript({ timeout = 25000 } = {}) {
  const deadline = Date.now() + timeout;
  await openSearch();
  const box = page.locator('.k-panel .k-input').first();
  while (Date.now() < deadline) {
    await box.fill('');
    await box.fill('the');
    await page.waitForTimeout(500);
    if ((await page.locator('.k-panel .k-item').count()) > 0) return true;
    await page.waitForTimeout(1000);
  }
  return false;
}

/* ── The suite ─────────────────────────────────────────────────────────── */

async function main() {
  await rm(shotsDir, { recursive: true, force: true });
  await mkdir(shotsDir, { recursive: true });

  const watchHtml = await readFile(resolve(here, 'fixtures/watch.html'), 'utf8');
  const videoBuffer = await readFile(resolve(here, 'fixtures/kolveen-test.webm'));

  const userDataDir = resolve(tmpdir(), `kolveen-e2e-${Date.now()}`);
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: true,
    channel: 'chromium',
    viewport: { width: 1280, height: 860 },
    colorScheme: 'dark',
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
    ],
  });

  await installRoutes(context, { watchHtml, videoBuffer });
  page = context.pages()[0] ?? (await context.newPage());
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(`        [page console] ${msg.text().slice(0, 160)}`);
  });
  page.on('pageerror', (error) => console.log(`        [page error] ${String(error.message).slice(0, 160)}`));

  /* ── Kolveen stays out of the way until there is a video ─────────────── */

  await check('nothing is injected on the YouTube home page', async () => {
    await page.goto('https://www.youtube.com/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    assertEqual(await page.locator(K).count(), 0, 'the K button must not exist off a watch page');
  });

  await check('nothing is injected on Shorts', async () => {
    await page.goto('https://www.youtube.com/shorts/abcdefghijk', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    assertEqual(await page.locator(K).count(), 0, 'Shorts are explicitly excluded');
  });

  /* ── The K button ────────────────────────────────────────────────────── */

  await check('the K button appears on a watch page, inside the player element', async () => {
    await openWatchPage();
    assertEqual(await page.locator(K).count(), 1, 'exactly one K button');
    const insidePlayer = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const host = player?.querySelector('.kolveen-host');
      return Boolean(host && host.shadowRoot?.querySelector('.k-logo'));
    });
    assert(insidePlayer, 'the host must be a descendant of #movie_player, not of body');
    await shot('01-k-button');
  });

  await check('the K button sits in the top-right corner of the player', async () => {
    const geometry = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const logo = player.querySelector('.kolveen-host').shadowRoot.querySelector('.k-logo');
      const p = player.getBoundingClientRect();
      const b = logo.getBoundingClientRect();
      return { fromTop: b.top - p.top, fromRight: p.right - b.right, width: b.width };
    });
    assert(geometry.fromTop >= 0 && geometry.fromTop < 60, `too far from the top: ${geometry.fromTop}`);
    assert(geometry.fromRight >= 0 && geometry.fromRight < 60, `too far from the right: ${geometry.fromRight}`);
    assert(geometry.width > 20, `button is too small: ${geometry.width}`);
  });

  await check('the K button hides and shows with YouTube\'s own controls', async () => {
    await showControls();
    assert((await barClass()).includes('is-visible'), 'should be visible while YouTube controls are up');
    await hideControls();
    await page.waitForTimeout(200);
    assert(!(await barClass()).includes('is-visible'), 'should hide when YouTube autohides its controls');
    await shot('02-hidden-with-controls');
    await showControls();
    await page.waitForTimeout(200);
    assert((await barClass()).includes('is-visible'), 'should come back with the controls');
  });

  await check('the K button stays pinned to the player when the page scrolls', async () => {
    const before = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const logo = player.querySelector('.kolveen-host').shadowRoot.querySelector('.k-logo');
      return player.getBoundingClientRect().top - logo.getBoundingClientRect().top;
    });
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const logo = player.querySelector('.kolveen-host').shadowRoot.querySelector('.k-logo');
      return player.getBoundingClientRect().top - logo.getBoundingClientRect().top;
    });
    assertClose(after, before, 1, 'the offset from the player must not change when scrolling');
    await page.evaluate(() => window.scrollTo(0, 0));
  });

  /* ── Workspace creation ─────────────────────────────────────────────── */

  await check('pressing K on a new video offers a workspace', async () => {
    await showControls();
    await page.locator(K).click();
    await page.waitForSelector('.k-modal', { timeout: 5000 });
    const heading = await page.locator('.k-modal h2').first().innerText();
    assertEqual(heading, 'Do you want to add a Workspace?', 'the first popup asks about the workspace');
    assertEqual(await page.locator('.k-modal .k-thumb').count(), 1, 'the video thumbnail is shown');
    const title = await page.locator('.k-modal .k-title').innerText();
    assert(title.includes('Learning C++'), `the video title is shown, got: ${title}`);
    assertEqual(await page.locator('.k-modal input.k-input').count(), 1, 'a purpose field is offered');
    assertEqual(await page.locator('.k-modal .k-foot .k-btn').count(), 2, 'Cancel and Add');
    await shot('03-workspace-popup');
  });

  await check('Cancel on the first popup does not create a workspace', async () => {
    await page.locator('.k-modal .k-foot').getByRole('button', { name: 'Cancel' }).click();
    await page.waitForTimeout(250);
    assertEqual(await page.locator('.k-modal').count(), 0, 'the popup closed');
    assertEqual(await page.locator('.k-menu.is-open').count(), 0, 'no menu, because there is no workspace');

    // Pressing K again must ask the same question again.
    await page.locator(K).click();
    await page.waitForSelector('.k-modal', { timeout: 5000 });
    const heading = await page.locator('.k-modal h2').first().innerText();
    assertEqual(heading, 'Do you want to add a Workspace?', 'still no workspace, so it asks again');
  });

  await check('Add moves on to the category popup', async () => {
    await page.locator('.k-modal input.k-input').fill('Learning C++ for IOI');
    await page.locator('.k-modal .k-foot').getByRole('button', { name: 'Add' }).click();
    await page.waitForTimeout(400);
    const heading = await page.locator('.k-modal h2').first().innerText();
    assertEqual(heading, 'Choose a category', 'the second popup asks for a category');
    const chips = await page.locator('.k-modal .k-chip').allInnerTexts();
    assert(!chips.includes('Unspecified'), 'Unspecified must not be offered when assigning a category');
    await shot('04-category-popup');
  });

  await check('Cancel on the category popup still creates the workspace, in Unspecified', async () => {
    await page.locator('.k-modal .k-foot').getByRole('button', { name: 'Cancel' }).click();
    await page.waitForTimeout(400);
    assertEqual(await page.locator('.k-modal').count(), 0, 'the popup closed');
    assertEqual(await page.locator('.k-menu.is-open').count(), 1, 'the menu opens, so the workspace exists');
    await shot('05-menu-open');
  });

  await check('the menu shows the six default functions in order', async () => {
    const labels = await page.locator('.k-menu.is-open > *').allInnerTexts();
    const flat = labels.map((t) => t.replace(/\s+/g, ' ').trim());
    assertEqual(flat.length, 6, `six menu entries, got ${JSON.stringify(flat)}`);
    assert(flat[0].includes('←') && flat[0].includes('→'), `first entry is the nav pair, got ${flat[0]}`);
    assertEqual(flat[1], 'Search', 'second is Search');
    assertEqual(flat[2], 'Jump', 'third is Jump');
    assert(flat[3].startsWith('Bookmarks'), 'fourth is Bookmarks');
    assertEqual(flat[4], 'Add Bookmark', 'fifth is Add Bookmark');
    assertEqual(flat[5], 'Settings', 'sixth is Settings');
  });

  await check('the K button is still visible and is the right-most control', async () => {
    const order = await page.evaluate(() => {
      const shadow = document.querySelector('#movie_player .kolveen-host').shadowRoot;
      const bar = shadow.querySelector('.k-bar').getBoundingClientRect();
      const logo = shadow.querySelector('.k-logo').getBoundingClientRect();
      return { barRight: bar.right, logoRight: logo.right };
    });
    assertClose(order.logoRight, order.barRight, 2, 'the K button ends the strip');
  });

  /* ── Transcript and search ──────────────────────────────────────────── */

  await check('the transcript downloads and Search finds matches in it', async () => {
    const ok = await waitForTranscript();
    assert(ok, 'search should return results once the transcript has downloaded');
  });

  await check('Search highlights the match and reports a count', async () => {
    await page.locator('.k-panel .k-input').first().fill('point');
    await page.waitForTimeout(400);
    const count = await page.locator('.k-panel .k-head .k-inline-count').innerText();
    assertEqual(count, '2 results', 'two captions contain "point"');
    const highlights = await page.locator('.k-panel .k-match').allInnerTexts();
    assertEqual(highlights.length, 2, 'each result highlights its match');
    assertEqual(highlights[0].toLowerCase(), 'point', 'only the matched part is highlighted');
    await shot('06-search');
  });

  await check('Search results show the exact timestamp and the chapter', async () => {
    const meta = await page.locator('.k-panel .k-item').first().locator('.k-item-meta').innerText();
    assert(/1:00:00\.25/.test(meta), `the exact timestamp is shown, got: ${meta}`);
    assert(/Pointers/.test(meta), `the chapter name is shown, got: ${meta}`);
  });

  await check('normal search ignores case and punctuation', async () => {
    await page.locator('.k-panel .k-input').first().fill('pointer');
    await page.waitForTimeout(400);
    const count = await page.locator('.k-panel .k-head .k-inline-count').innerText();
    // "I love pointers." and "A Pointer is just an address."
    assertEqual(count, '2 results', 'case and the trailing full stop are ignored');
  });

  await check('clicking a search result seeks there and keeps playing', async () => {
    await seek(60);
    await page.locator('.k-panel .k-input').first().fill('everything for today');
    await page.waitForTimeout(400);
    await page.locator('.k-panel .k-item').first().click();
    await page.waitForTimeout(400);
    assertClose(await currentTime(), 5400, 1.5, 'seeks to the caption timestamp');
    assertEqual(await isPaused(), false, 'search jumps do not pause by default');
  });

  /* ── Bookmarks ──────────────────────────────────────────────────────── */

  await check('Add Bookmark shows the moment Kolveen worked out for itself', async () => {
    await page.locator('.k-panel .k-head .k-btn').last().click(); // close search
    await seek(3600.25);
    await page.waitForTimeout(300);
    await openMenu();
    await page.getByRole('button', { name: 'Add Bookmark' }).click();
    await page.waitForSelector('.k-modal', { timeout: 5000 });

    const body = await page.locator('.k-modal .k-body').innerText();
    assert(/1:00:00\.\d\d/.test(body), `exact timestamp with decimals, got: ${body}`);
    assert(/Chapter 3 — Pointers/.test(body), `chapter number and name, got: ${body}`);
    assert(/1:00:00/.test(body), 'time remaining');
    assert(/I love pointers\./.test(body), `the subtitle at that instant, got: ${body}`);
    assertEqual(await page.locator('.k-modal').getByRole('button', { name: '+ Add Note' }).count(), 1, 'an Add Note button');
    await shot('07-add-bookmark');
  });

  await check('the note field appears inside the same popup and grows', async () => {
    await page.locator('.k-modal').getByRole('button', { name: '+ Add Note' }).click();
    await page.waitForTimeout(200);
    const textarea = page.locator('.k-modal textarea.k-textarea');
    assertEqual(await textarea.count(), 1, 'the note input is inside the Add Bookmark popup');
    const oneLine = await textarea.evaluate((el) => el.getBoundingClientRect().height);
    await textarea.fill('one\ntwo\nthree');
    await page.waitForTimeout(150);
    const threeLines = await textarea.evaluate((el) => el.getBoundingClientRect().height);
    assert(threeLines > oneLine, `the note grows with the text (${oneLine} → ${threeLines})`);

    await textarea.fill('one\ntwo\nthree\nfour\nfive\nsix\nseven\neight');
    await page.waitForTimeout(150);
    const manyLines = await textarea.evaluate((el) => el.getBoundingClientRect().height);
    const scrolls = await textarea.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
    assertClose(manyLines, threeLines, threeLines * 0.6, 'growth stops around four lines');
    assert(scrolls, 'past four lines it scrolls instead of growing');
    await textarea.fill('The part about pointers');
  });

  await check('the bookmark is saved and listed', async () => {
    await page.locator('.k-modal input.k-input').first().fill('Pointers start here');
    await page.locator('.k-modal .k-foot').getByRole('button', { name: 'Add Bookmark' }).click();
    await page.waitForTimeout(500);
    assertEqual(await page.locator('.k-modal').count(), 0, 'the popup closed');

    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).click();
    await page.waitForSelector('.k-panel', { timeout: 5000 });
    const text = await page.locator('.k-panel').innerText();
    assert(/Pointers start here/.test(text), `the bookmark is listed, got: ${text}`);
    assert(/1:00:00\.\d\d/.test(text), 'with its exact timestamp');
    assert(/Pointers/.test(text), 'with its chapter name');
    assert(/I love pointers\./.test(text), 'with its subtitle');
    await shot('08-bookmarks');
  });

  await check('the bookmark count shows on the menu button', async () => {
    await page.locator('.k-panel .k-head .k-btn').last().click();
    await page.waitForTimeout(200);
    const label = await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).innerText();
    assertEqual(label, 'Bookmarks (1)', 'the menu shows how many bookmarks there are');
  });

  /* ── Back and forward ───────────────────────────────────────────────── */

  await check('clicking a bookmark seeks to the exact time and pauses', async () => {
    await seek(1000);
    await page.waitForTimeout(200);
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).click();
    await page.waitForSelector('.k-panel .k-item-main', { timeout: 5000 });
    await page.locator('.k-panel .k-item-main').first().click();
    await page.waitForTimeout(500);
    assertClose(await currentTime(), 3600.25, 1.5, 'seeks to the saved moment');
    assertEqual(await isPaused(), true, 'bookmarks pause by default');
  });

  await check('← returns to the position left before the bookmark jump', async () => {
    await page.locator('.k-menu').getByRole('button', { name: '←' }).click();
    await page.waitForTimeout(400);
    assertClose(await currentTime(), 1000, 1.5, 'back to where the user was watching');
  });

  await check('→ goes forward to the live position, not to the bookmark', async () => {
    // Simulate the user having watched on from the bookmark before pressing ←.
    await seek(1000);
    await page.waitForTimeout(150);
    await page.locator('.k-panel .k-item-main').first().click();   // jump to 3600.25
    await page.waitForTimeout(400);
    await seek(3610);                                              // "watch" ten seconds
    await page.waitForTimeout(200);
    await page.locator('.k-menu').getByRole('button', { name: '←' }).click();
    await page.waitForTimeout(400);
    assertClose(await currentTime(), 1000, 1.5, '← returns to the pre-jump position');

    await page.locator('.k-menu').getByRole('button', { name: '→' }).click();
    await page.waitForTimeout(400);
    const forward = await currentTime();
    assertClose(forward, 3610, 1.5, '→ goes to the position they were actually watching from');
    assert(Math.abs(forward - 3600.25) > 5, '→ must not return to the bookmark itself');
  });

  await check('ordinary playback skips do not create history entries', async () => {
    // Drain the history, then skip around the way YouTube's own controls do.
    let guard = 0;
    while (await page.locator('.k-menu').getByRole('button', { name: '←' }).isEnabled() && guard++ < 20) {
      await page.locator('.k-menu').getByRole('button', { name: '←' }).click();
      await page.waitForTimeout(150);
    }
    await seek(100); await page.waitForTimeout(120);
    await seek(110); await page.waitForTimeout(120);
    await seek(230); await page.waitForTimeout(120);
    const canGoBack = await page.locator('.k-menu').getByRole('button', { name: '←' }).isEnabled();
    assertEqual(canGoBack, false, 'plain seeking must leave the history untouched');
  });

  /* ── Jump ───────────────────────────────────────────────────────────── */

  await check('Jump shows hours, minutes and seconds for a two-hour video', async () => {
    await page.locator('.k-panel .k-head .k-btn').last().click().catch(() => {});
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Jump' }).click();
    await page.waitForSelector('.k-panel .k-jump-units', { timeout: 5000 });
    const placeholders = await page.locator('.k-panel .k-jump-unit input').evaluateAll(
      (nodes) => nodes.map((n) => n.placeholder),
    );
    assertEqual(placeholders.join(''), 'hms', 'a 2-hour video gets h, m and s — no day input');
    await shot('09-jump');
  });

  await check('the direction button cycles through the four modes', async () => {
    const dir = page.locator('.k-panel .k-dir');
    const seen = [];
    for (let i = 0; i < 5; i += 1) {
      seen.push((await dir.innerText()).trim());
      await dir.click();
      await page.waitForTimeout(120);
    }
    assertEqual(seen.join(' '), '⬆️ ➡️ ⬇️ ⬅️ ⬆️', 'up, right, down, left, and back to up');
  });

  await check('Jump in absolute mode goes to the exact time and pauses', async () => {
    await setJumpDirection('⬆️');
    await seek(60);
    const inputs = page.locator('.k-panel .k-jump-unit input');
    await inputs.nth(0).fill('1');
    await inputs.nth(1).fill('30');
    await inputs.nth(2).fill('15.5');
    await page.waitForTimeout(200);
    const preview = await page.locator('.k-panel .k-note.is-good').innerText();
    assert(/1:30:15\.50/.test(preview), `the preview shows the destination, got: ${preview}`);
    await page.locator('.k-panel').getByRole('button', { name: 'Jump', exact: true }).click();
    await page.waitForTimeout(500);
    assertClose(await currentTime(), 5415.5, 1.5, 'jumped to 1:30:15.5');
    assertEqual(await isPaused(), true, 'Jump pauses by default');
  });

  await check('smart time input converts values outside their normal range', async () => {
    await setJumpDirection('⬆️');
    const inputs = page.locator('.k-panel .k-jump-unit input');
    await inputs.nth(0).fill('');
    await inputs.nth(1).fill('100');
    await inputs.nth(2).fill('');
    await page.waitForTimeout(250);
    const preview = await page.locator('.k-panel .k-note.is-good').innerText();
    assert(/1:40:00/.test(preview), `100 minutes should read as 1:40:00, got: ${preview}`);
  });

  await check('Jump clamps to the end of the video instead of overshooting', async () => {
    await setJumpDirection('⬆️');
    const inputs = page.locator('.k-panel .k-jump-unit input');
    await inputs.nth(0).fill('99');
    await inputs.nth(1).fill('');
    await page.waitForTimeout(250);
    const preview = await page.locator('.k-panel .k-note.is-good').innerText();
    assert(/end of video/.test(preview), `the preview warns about clamping, got: ${preview}`);
    await page.locator('.k-panel').getByRole('button', { name: 'Jump', exact: true }).click();
    await page.waitForTimeout(500);
    assertClose(await currentTime(), 7200, 2, 'stops at the exact end');
  });

  /* ── Settings ───────────────────────────────────────────────────────── */

  await check('Settings offers its five sections', async () => {
    await page.locator('.k-panel .k-head .k-btn').last().click();
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForSelector('.k-panel .k-menu-list', { timeout: 5000 });
    const sections = await page.locator('.k-panel .k-menu-list strong').allInnerTexts();
    assertEqual(sections.join(' | '), 'Other Workspaces | Functionalities | Remaining Functions | Displacement | Appearance',
      'the five settings sections');
    await shot('10-settings');
  });

  await check('Appearance switches Kolveen to a light theme', async () => {
    await page.locator('.k-panel').getByRole('button', { name: 'Appearance' }).click();
    await page.waitForTimeout(300);
    await page.locator('.k-panel').getByRole('button', { name: 'Light' }).click();
    await page.waitForTimeout(300);
    const theme = await page.evaluate(() =>
      document.querySelector('#movie_player .kolveen-host').shadowRoot.querySelector('.k-layer').dataset.theme);
    assertEqual(theme, 'light', 'the layer switched to the light theme');
    await shot('11-light-theme');
  });

  await check('closing a settings sub-panel returns to Settings', async () => {
    await page.locator('.k-panel .k-head .k-btn').last().click();
    await page.waitForTimeout(300);
    const title = await page.locator('.k-panel .k-head h2').innerText();
    assertEqual(title, 'Settings', 'the Settings panel is underneath');
    // Put the theme back so later screenshots match the rest.
    await page.locator('.k-panel').getByRole('button', { name: 'Appearance' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Dark' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel .k-head .k-btn').last().click();
    await page.waitForTimeout(250);
  });

  await check('Functionalities shows the Jump measurement pills, green for enabled', async () => {
    await page.locator('.k-panel').getByRole('button', { name: 'Functionalities' }).click();
    await page.waitForSelector('.k-unit-pill', { timeout: 5000 });
    const pills = await page.locator('.k-unit-pill').evaluateAll((nodes) =>
      nodes.map((n) => ({ unit: n.textContent.trim(), on: n.classList.contains('is-on') })));
    assertEqual(JSON.stringify(pills), JSON.stringify([
      { unit: 'd', on: false }, { unit: 'h', on: true }, { unit: 'm', on: true }, { unit: 's', on: true },
    ]), 'a 2-hour video shows h, m, s in green and d in grey');
    await shot('12-functionalities');
  });

  await check('pinning the day unit on adds it to Jump', async () => {
    await page.locator('.k-unit-pill').first().click();
    await page.waitForTimeout(400);
    const on = await page.locator('.k-unit-pill').first().evaluate((n) => n.classList.contains('is-on'));
    assertEqual(on, true, 'the d pill turned green');

    await page.locator('.k-panel .k-head .k-btn').last().click(); // back to Settings
    await page.waitForTimeout(200);
    await page.locator('.k-panel .k-head .k-btn').last().click(); // close Settings
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Jump' }).click();
    await page.waitForSelector('.k-panel .k-jump-units', { timeout: 5000 });
    const placeholders = await page.locator('.k-panel .k-jump-unit input').evaluateAll((n) => n.map((x) => x.placeholder));
    assertEqual(placeholders.join(''), 'dhms', 'Jump now shows the day input too');
  });

  await check('Displacement lists the menu and the remaining functions', async () => {
    await page.locator('.k-panel .k-head .k-btn').last().click();
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Displacement' }).click();
    await page.waitForSelector('.k-dropzone', { timeout: 5000 });

    const zones = page.locator('.k-dropzone');
    const menuItems = await zones.nth(0).locator('.k-drag').allInnerTexts();
    const remainingItems = await zones.nth(1).locator('.k-drag').allInnerTexts();
    assertEqual(menuItems.length, 6, 'six functions in the menu');
    assert(remainingItems.some((t) => t.includes('Last Watched')), 'Last Watched starts outside the menu');
    assert(remainingItems.some((t) => t.includes('Quick History')), 'Quick History starts outside the menu');
    assert(remainingItems.some((t) => t.includes('Repeat')), 'Repeat Video starts outside the menu');
    assert(remainingItems.some((t) => t.includes('Perfect Search')), 'Perfect Search starts outside the menu');
    await shot('13-displacement');
  });

  await check('Settings is pinned and cannot be dragged out of the menu', async () => {
    const pinned = await page.locator('.k-dropzone').nth(0).locator('.k-drag.is-fixed, .k-drag:has(.k-pin)').allInnerTexts();
    assert(pinned.some((t) => t.includes('Settings')), 'Settings is marked as pinned');
  });


  await check('dragging a function from Remaining Functions into the menu adds it', async () => {
    const zones = page.locator('.k-dropzone');
    const lastWatched = zones.nth(1).locator('.k-drag', { hasText: 'Last Watched' });
    await lastWatched.dragTo(zones.nth(0));
    await page.waitForTimeout(500);

    const menuItems = await zones.nth(0).locator('.k-drag').allInnerTexts();
    assert(menuItems.some((t) => t.includes('Last Watched')), `Last Watched moved into the menu, got ${JSON.stringify(menuItems)}`);
    const remainingItems = await zones.nth(1).locator('.k-drag').allInnerTexts();
    assert(!remainingItems.some((t) => t.includes('Last Watched')), 'and left Remaining Functions');
    await shot('16-displacement-after-drag');
  });

  await check('the real menu picks up the new function', async () => {
    await closeAllPanels();
    await openMenu();
    const labels = await page.locator('.k-menu.is-open > *').allInnerTexts();
    assert(labels.some((t) => /Last Watched: \d/.test(t)),
      `the menu shows Last Watched with its timestamp, got ${JSON.stringify(labels)}`);
  });

  await check('dragging it back out removes it from the menu again', async () => {
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Displacement' }).click();
    await page.waitForSelector('.k-dropzone', { timeout: 5000 });

    const zones = page.locator('.k-dropzone');
    await zones.nth(0).locator('.k-drag', { hasText: 'Last Watched' }).dragTo(zones.nth(1));
    await page.waitForTimeout(500);
    const menuItems = await zones.nth(0).locator('.k-drag').allInnerTexts();
    assert(!menuItems.some((t) => t.includes('Last Watched')), 'back out of the menu');
  });

  await check('Settings refuses to be dragged out of the menu', async () => {
    const zones = page.locator('.k-dropzone');
    await zones.nth(0).locator('.k-drag', { hasText: 'Settings' }).dragTo(zones.nth(1));
    await page.waitForTimeout(500);

    const menuItems = await zones.nth(0).locator('.k-drag').allInnerTexts();
    const remainingItems = await zones.nth(1).locator('.k-drag').allInnerTexts();
    assert(menuItems.some((t) => t.includes('Settings')), 'Settings is still in the menu');
    assert(!remainingItems.some((t) => t.includes('Settings')), 'and did not land in Remaining Functions');
  });

  await check('reordering within the menu changes the real menu order', async () => {
    const zones = page.locator('.k-dropzone');
    const before = await zones.nth(0).locator('.k-drag').allInnerTexts();
    // Drag Settings to the front of the strip.
    await zones.nth(0).locator('.k-drag', { hasText: 'Settings' }).dragTo(
      zones.nth(0).locator('.k-drag').first(), { targetPosition: { x: 2, y: 8 } },
    );
    await page.waitForTimeout(500);
    const after = await zones.nth(0).locator('.k-drag').allInnerTexts();
    assert(after[0].includes('Settings'), `Settings moved to the front, was ${JSON.stringify(before)}, now ${JSON.stringify(after)}`);

    await closeAllPanels();
    await openMenu();
    const labels = await page.locator('.k-menu.is-open > *').allInnerTexts();
    assertEqual(labels[0].trim(), 'Settings', 'the live menu reordered too');

    // Put it back, so later assertions see the documented default order.
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Displacement' }).click();
    await page.waitForSelector('.k-dropzone', { timeout: 5000 });
    await page.locator('.k-panel').getByRole('button', { name: 'Reset to defaults' }).click();
    await page.waitForTimeout(500);
    await closeAllPanels();
  });

  /* ── Perfect Search ─────────────────────────────────────────────────── */

  await check('Perfect Search narrows the results to exact whole words', async () => {
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Functionalities' }).click();
    await page.waitForSelector('.k-switch', { timeout: 5000 });
    await page.locator('.k-toggle-row', { hasText: 'Perfect Search' }).locator('.k-switch').click();
    await page.waitForTimeout(400);
    await closeAllPanels();

    await openSearch();
    const box = page.locator('.k-panel .k-input').first();
    await box.fill('pointer');
    await page.waitForTimeout(500);
    const strict = await page.locator('.k-panel .k-item').count();
    assertEqual(strict, 0, '"pointer" matches neither "pointers." nor "Pointer" exactly');

    await box.fill('pointers');
    await page.waitForTimeout(500);
    assertEqual(await page.locator('.k-panel .k-item').count(), 1, 'but "pointers" matches exactly once');
    await shot('17-perfect-search');
  });

  await check('Perfect Search rejects a partial word that normal search accepts', async () => {
    const box = page.locator('.k-panel .k-input').first();
    await box.fill('p');
    await page.waitForTimeout(500);
    assertEqual(await page.locator('.k-panel .k-item').count(), 0, 'a single letter is not a whole word');
  });

  await check('turning Perfect Search off restores forgiving matching', async () => {
    await closeAllPanels();
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Functionalities' }).click();
    await page.waitForSelector('.k-switch', { timeout: 5000 });
    await page.locator('.k-toggle-row', { hasText: 'Perfect Search' }).locator('.k-switch').click();
    await page.waitForTimeout(400);
    await closeAllPanels();

    await openSearch();
    await page.locator('.k-panel .k-input').first().fill('pointer');
    await page.waitForTimeout(500);
    assertEqual(await page.locator('.k-panel .k-item').count(), 2, 'both captions match again');
    await closeAllPanels();
  });

  /* ── Insta Bookmark ─────────────────────────────────────────────────── */

  await check('Insta Bookmark saves immediately with no popup to fill in', async () => {
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Functionalities' }).click();
    await page.waitForSelector('.k-switch', { timeout: 5000 });
    await page.locator('.k-toggle-row', { hasText: 'Insta Bookmark' }).locator('.k-switch').click();
    await page.waitForTimeout(400);
    await closeAllPanels();

    await seek(1234.5);
    await page.waitForTimeout(250);
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Add Bookmark' }).click();
    await page.waitForTimeout(600);

    const confirmation = await page.locator('.k-modal h2').first().innerText().catch(() => '');
    assertEqual(confirmation, 'Bookmark saved', 'a brief confirmation, not a form');
    await page.waitForTimeout(1800); // it dismisses itself
    assertEqual(await page.locator('.k-modal').count(), 0, 'and gets out of the way');

    const label = await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).innerText();
    assertEqual(label, 'Bookmarks (2)', 'the bookmark was really saved');
  });

  await check('the Insta bookmark landed in Unspecified with an automatic name', async () => {
    await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).click();
    await page.waitForSelector('.k-panel .k-expand', { timeout: 5000 });
    await page.locator('.k-panel .k-chip', { hasText: 'Unspecified' }).click();
    await page.waitForTimeout(400);
    const text = await page.locator('.k-panel').innerText();
    assert(/Bookmark 2/.test(text), `automatically named, got: ${text}`);
    assert(/20:34\.\d\d/.test(text), 'saved at the current position');
    await closeAllPanels();

    // Put the setting back.
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Functionalities' }).click();
    await page.waitForSelector('.k-switch', { timeout: 5000 });
    await page.locator('.k-toggle-row', { hasText: 'Insta Bookmark' }).locator('.k-switch').click();
    await page.waitForTimeout(300);
    await closeAllPanels();
  });

  /* ── Deletion asks first ────────────────────────────────────────────── */

  await check('deleting a bookmark asks for confirmation and Cancel keeps it', async () => {
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).click();
    await page.waitForSelector('.k-panel .k-expand', { timeout: 5000 });
    await page.locator('.k-panel').getByRole('button', { name: 'Delete' }).first().click();
    await page.waitForSelector('.k-modal', { timeout: 5000 });
    const message = await page.locator('.k-modal .k-body').innerText();
    assert(/Are you sure/.test(message), `it asks first, got: ${message}`);
    await shot('18-delete-confirmation');

    await page.locator('.k-modal .k-foot').getByRole('button', { name: 'Cancel' }).click();
    await page.waitForTimeout(400);
    assertEqual(await page.locator('.k-panel .k-expand').count(), 2, 'nothing was deleted');
  });

  await check('confirming the deletion removes the bookmark', async () => {
    await page.locator('.k-panel').getByRole('button', { name: 'Delete' }).first().click();
    await page.waitForSelector('.k-modal', { timeout: 5000 });
    await page.locator('.k-modal .k-foot').getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(600);
    assertEqual(await page.locator('.k-panel .k-expand').count(), 1, 'one bookmark left');
    await closeAllPanels();
    await openMenu();
    const label = await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).innerText();
    assertEqual(label, 'Bookmarks (1)', 'the count came down');
  });


  /* ── Theater mode and fullscreen ────────────────────────────────────── */

  await check('the K button stays top-right in theater mode', async () => {
    await closeAllPanels();
    await page.locator('#theater').click();
    await page.waitForTimeout(500);
    await showControls();

    const geometry = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const logo = player.querySelector('.kolveen-host').shadowRoot.querySelector('.k-logo');
      const p = player.getBoundingClientRect();
      const b = logo.getBoundingClientRect();
      return { playerWidth: p.width, fromTop: b.top - p.top, fromRight: p.right - b.right, size: b.width };
    });
    assert(geometry.playerWidth > 1200, `the player really did get wider: ${geometry.playerWidth}`);
    assert(geometry.fromTop >= 0 && geometry.fromTop < 70, `still near the top: ${geometry.fromTop}`);
    assert(geometry.fromRight >= 0 && geometry.fromRight < 70, `still near the right: ${geometry.fromRight}`);
    await shot('19-theater-mode');
    await page.locator('#theater').click();
    await page.waitForTimeout(400);
  });

  await check('the K button survives real fullscreen and stays top-right', async () => {
    await closeAllPanels();
    await page.locator('#fullscreen').click();
    await page.waitForTimeout(800);

    const state = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const host = player.querySelector('.kolveen-host');
      const logo = host?.shadowRoot?.querySelector('.k-logo');
      const p = player.getBoundingClientRect();
      const b = logo?.getBoundingClientRect();
      return {
        fullscreenIsPlayer: document.fullscreenElement === player,
        hostStillInsidePlayer: Boolean(host && player.contains(host)),
        buttonExists: Boolean(logo),
        fromTop: b ? b.top - p.top : null,
        fromRight: b ? p.right - b.right : null,
        size: b ? b.width : null,
        playerHeight: p.height,
      };
    });

    assert(state.fullscreenIsPlayer, 'the player really is the fullscreen element');
    assert(state.hostStillInsidePlayer, 'Kolveen is still inside it, so it was promoted too');
    assert(state.buttonExists, 'the K button is still rendered');
    assert(state.fromTop >= 0 && state.fromTop < 80, `still near the top: ${state.fromTop}`);
    assert(state.fromRight >= 0 && state.fromRight < 80, `still near the right: ${state.fromRight}`);
    // The scale is derived from the player height, so a taller player means a
    // bigger button rather than a postage stamp.
    assert(state.size > 34, `the button scaled up with the player: ${state.size}px at ${state.playerHeight}px tall`);
    await shot('20-fullscreen');
  });

  await check('the menu and panels still work in fullscreen', async () => {
    await showControls();
    await openMenu();
    await page.locator('.k-menu').getByRole('button', { name: 'Jump' }).click();
    await page.waitForSelector('.k-panel .k-jump-units', { timeout: 5000 });
    const inside = await page.evaluate(() => {
      const player = document.querySelector('#movie_player');
      const panel = player.querySelector('.kolveen-host').shadowRoot.querySelector('.k-panel');
      const p = player.getBoundingClientRect();
      const r = panel.getBoundingClientRect();
      return r.right <= p.right + 1 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1;
    });
    assert(inside, 'the panel is fully inside the fullscreen player, not cut off');
    await shot('21-fullscreen-panel');
    await closeAllPanels();
    // Leave fullscreen for the remaining tests. Headless Chromium does not act
    // on the Escape key here, so ask the document directly.
    await page.evaluate(() => document.exitFullscreen?.());
    await page.waitForFunction(() => document.fullscreenElement === null, { timeout: 5000 });
    await page.waitForTimeout(400);
  });

  /* ── Persistence and teardown ───────────────────────────────────────── */

  await check('clicking outside the player packs Kolveen away', async () => {
    await page.locator('#outside-target').click();
    await page.waitForTimeout(400);
    assertEqual(await page.locator('.k-panel').count(), 0, 'panels close');
    assertEqual(await page.locator('.k-menu.is-open').count(), 0, 'the menu closes');
    assert(!(await barClass()).includes('is-visible'), 'the K button hides with YouTube\'s controls');
  });

  await check('the workspace and its bookmarks survive a reload', async () => {
    await openWatchPage();
    await page.locator(K).click();
    await page.waitForTimeout(500);
    assertEqual(await page.locator('.k-modal').count(), 0, 'no workspace popup — the workspace already exists');
    assertEqual(await page.locator('.k-menu.is-open').count(), 1, 'the menu opens straight away');
    const label = await page.locator('.k-menu').getByRole('button', { name: /^Bookmarks/ }).innerText();
    assertEqual(label, 'Bookmarks (1)', 'the bookmark is still there');
  });

  await check('Other Workspaces excludes the workspace you are already in', async () => {
    await page.locator('.k-menu').getByRole('button', { name: 'Settings' }).click();
    await page.waitForTimeout(250);
    await page.locator('.k-panel').getByRole('button', { name: 'Other Workspaces' }).click();
    await page.waitForTimeout(400);
    const text = await page.locator('.k-panel').innerText();
    assert(/only workspace so far/i.test(text), `the active workspace is excluded, got: ${text}`);
    await shot('14-other-workspaces');
  });

  await check('the extension action popup renders', async () => {
    const [background] = context.serviceWorkers();
    const extensionId = background ? new URL(background.url()).host : null;
    assert(extensionId, 'the service worker should be running');
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.waitForSelector('#stats dt', { timeout: 5000 });
    const rows = await popup.locator('#stats dt').allInnerTexts();
    assert(rows.includes('Workspaces'), 'the popup lists workspace stats');
    await popup.screenshot({ path: resolve(shotsDir, '15-action-popup.png') });
    await popup.close();
  });

  await context.close();

  /* ── Report ─────────────────────────────────────────────────────────── */

  const failed = results.filter((r) => !r.ok);
  console.log(`\n  ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    console.log('\n  Failures:');
    for (const f of failed) console.log(`   - ${f.name}`);
    process.exit(1);
  }
  console.log(`  screenshots in ${shotsDir}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
