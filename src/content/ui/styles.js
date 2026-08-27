/**
 * Kolveen's stylesheet, as a string injected into the shadow root.
 *
 * Living in a shadow root means none of YouTube's CSS reaches these rules and
 * none of these rules leak out — which matters, because YouTube ships global
 * `button { … }` resets that would otherwise flatten the whole menu.
 *
 * Sizes are expressed against a `--k-scale` custom property. Fullscreen makes
 * the player several times larger, and a control sized in fixed pixels would
 * look like a postage stamp; scaling one variable keeps the proportions right.
 */

export const STYLES = /* css */ `
:host {
  all: initial;
}

.k-layer {
  --k-scale: 1;
  --k-radius: calc(10px * var(--k-scale));
  --k-gap: calc(6px * var(--k-scale));
  --k-font: calc(13px * var(--k-scale));
  --k-font-sm: calc(11px * var(--k-scale));
  --k-btn: calc(30px * var(--k-scale));

  --k-bg: rgba(18, 18, 20, 0.92);
  --k-bg-solid: #17171a;
  --k-bg-raised: rgba(255, 255, 255, 0.07);
  --k-bg-hover: rgba(255, 255, 255, 0.14);
  --k-border: rgba(255, 255, 255, 0.14);
  --k-text: #f1f1f1;
  --k-text-dim: #a8a8ad;
  --k-accent: #ff5c39;
  --k-accent-text: #ffffff;
  --k-match: #ffd76a;
  --k-good: #38c172;
  --k-bad: #e3524a;
  --k-shadow: 0 calc(8px * var(--k-scale)) calc(28px * var(--k-scale)) rgba(0, 0, 0, 0.55);

  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2147483000;
  font-family: "YouTube Sans", Roboto, system-ui, -apple-system, sans-serif;
  font-size: var(--k-font);
  color: var(--k-text);
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

.k-layer[data-theme="light"] {
  --k-bg: rgba(252, 252, 253, 0.95);
  --k-bg-solid: #ffffff;
  --k-bg-raised: rgba(0, 0, 0, 0.05);
  --k-bg-hover: rgba(0, 0, 0, 0.1);
  --k-border: rgba(0, 0, 0, 0.14);
  --k-text: #16161a;
  --k-text-dim: #61616b;
  --k-match: #8a5a00;
  --k-shadow: 0 calc(8px * var(--k-scale)) calc(28px * var(--k-scale)) rgba(0, 0, 0, 0.25);
}

.k-layer * { box-sizing: border-box; }

/* ── The bar: menu + K button, pinned to the player's top right ─────────── */

.k-bar {
  position: absolute;
  top: calc(12px * var(--k-scale));
  right: calc(12px * var(--k-scale));
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  pointer-events: auto;
  opacity: 0;
  transform: translateY(calc(-6px * var(--k-scale)));
  transition: opacity 160ms ease, transform 160ms ease;
}

.k-bar.is-visible {
  opacity: 1;
  transform: none;
}

.k-bar:not(.is-visible) { pointer-events: none; }

/* The menu slides out of the K button. The K button sits at the right end, so
   the strip grows leftwards while the animation still emanates from K. */
.k-menu {
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  padding: calc(4px * var(--k-scale));
  border-radius: var(--k-radius);
  background: var(--k-bg);
  border: 1px solid var(--k-border);
  box-shadow: var(--k-shadow);
  backdrop-filter: blur(calc(10px * var(--k-scale)));
  transform-origin: right center;
  transform: scaleX(0.2) translateX(calc(12px * var(--k-scale)));
  opacity: 0;
  pointer-events: none;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease;
}

.k-menu.is-open {
  transform: none;
  opacity: 1;
  pointer-events: auto;
}

.k-menu.is-open > * { animation: k-fade-in 200ms ease both; }

@keyframes k-fade-in { from { opacity: 0; } to { opacity: 1; } }

/* ── Buttons ────────────────────────────────────────────────────────────── */

.k-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--k-text);
  font: inherit;
  font-size: var(--k-font);
  height: var(--k-btn);
  padding: 0 calc(10px * var(--k-scale));
  border-radius: calc(var(--k-radius) - calc(3px * var(--k-scale)));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(5px * var(--k-scale));
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, opacity 120ms ease;
}

.k-btn:hover:not(:disabled) { background: var(--k-bg-hover); }
.k-btn:focus-visible { outline: 2px solid var(--k-accent); outline-offset: 1px; }
.k-btn:disabled { opacity: 0.38; cursor: default; }

.k-btn.is-primary {
  background: var(--k-accent);
  color: var(--k-accent-text);
  font-weight: 600;
}
.k-btn.is-primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--k-accent); }

.k-btn.is-ghost { background: var(--k-bg-raised); }
.k-btn.is-danger { color: var(--k-bad); }
.k-btn.is-icon { width: var(--k-btn); padding: 0; }
.k-btn.is-active { background: var(--k-accent); color: var(--k-accent-text); }

/* The K button itself. */
.k-logo {
  width: var(--k-btn);
  height: var(--k-btn);
  padding: 0;
  border-radius: 50%;
  background: var(--k-bg);
  border: 1px solid var(--k-border);
  box-shadow: var(--k-shadow);
  backdrop-filter: blur(calc(10px * var(--k-scale)));
  font-weight: 800;
  font-size: calc(15px * var(--k-scale));
  letter-spacing: 0;
  color: var(--k-text);
}
.k-logo:hover { background: var(--k-bg-hover); }
.k-logo.is-open { background: var(--k-accent); color: var(--k-accent-text); border-color: transparent; }

.k-nav-group { display: inline-flex; gap: calc(2px * var(--k-scale)); }

/* ── Panels ─────────────────────────────────────────────────────────────── */

.k-panels {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.k-panel {
  position: absolute;
  top: calc(52px * var(--k-scale));
  right: calc(12px * var(--k-scale));
  width: min(calc(400px * var(--k-scale)), calc(100% - calc(24px * var(--k-scale))));
  max-height: calc(100% - calc(76px * var(--k-scale)));
  display: flex;
  flex-direction: column;
  background: var(--k-bg);
  border: 1px solid var(--k-border);
  border-radius: var(--k-radius);
  box-shadow: var(--k-shadow);
  backdrop-filter: blur(calc(14px * var(--k-scale)));
  pointer-events: auto;
  overflow: hidden;
  animation: k-panel-in 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.k-panel.is-wide { width: min(calc(520px * var(--k-scale)), calc(100% - calc(24px * var(--k-scale)))); }

@keyframes k-panel-in {
  from { opacity: 0; transform: translateY(calc(-8px * var(--k-scale))) scale(0.98); }
  to { opacity: 1; transform: none; }
}

/* Modal dialogs (workspace creation, confirmations) are centred in the player. */
.k-modal-scrim {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.55);
  pointer-events: auto;
  animation: k-fade-in 140ms ease both;
  padding: calc(16px * var(--k-scale));
}

.k-modal {
  width: min(calc(420px * var(--k-scale)), 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--k-bg-solid);
  border: 1px solid var(--k-border);
  border-radius: calc(var(--k-radius) + calc(4px * var(--k-scale)));
  box-shadow: var(--k-shadow);
  overflow: hidden;
  animation: k-panel-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.k-head {
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  padding: calc(10px * var(--k-scale)) calc(12px * var(--k-scale));
  border-bottom: 1px solid var(--k-border);
  flex: 0 0 auto;
}

.k-head h2 {
  margin: 0;
  font-size: var(--k-font);
  font-weight: 600;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.k-body {
  padding: calc(12px * var(--k-scale));
  overflow-y: auto;
  overscroll-behavior: contain;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(10px * var(--k-scale));
}

.k-body.is-flush { padding: 0; gap: 0; }

.k-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--k-gap);
  padding: calc(10px * var(--k-scale)) calc(12px * var(--k-scale));
  border-top: 1px solid var(--k-border);
  flex: 0 0 auto;
}

.k-foot.is-split { justify-content: space-between; }

/* ── Form controls ──────────────────────────────────────────────────────── */

.k-field { display: flex; flex-direction: column; gap: calc(4px * var(--k-scale)); }

.k-label {
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 600;
}

.k-input, .k-textarea {
  appearance: none;
  width: 100%;
  font: inherit;
  font-size: var(--k-font);
  color: var(--k-text);
  background: var(--k-bg-raised);
  border: 1px solid var(--k-border);
  border-radius: calc(var(--k-radius) - calc(4px * var(--k-scale)));
  padding: calc(7px * var(--k-scale)) calc(9px * var(--k-scale));
}
.k-input::placeholder, .k-textarea::placeholder { color: var(--k-text-dim); }
.k-input:focus, .k-textarea:focus { outline: none; border-color: var(--k-accent); }

/* The note field grows to four lines, then scrolls. */
.k-textarea {
  resize: none;
  line-height: 1.5;
  max-height: calc(1.5em * 4 + calc(16px * var(--k-scale)));
  overflow-y: auto;
}

.k-row { display: flex; align-items: center; gap: var(--k-gap); }
.k-row.is-wrap { flex-wrap: wrap; }
.k-spacer { flex: 1; }

.k-note { font-size: var(--k-font-sm); color: var(--k-text-dim); }
.k-note.is-bad { color: var(--k-bad); }
.k-note.is-good { color: var(--k-good); }

/* ── Video identity block ───────────────────────────────────────────────── */

.k-video { display: flex; flex-direction: column; gap: calc(8px * var(--k-scale)); }

.k-thumb {
  width: 100%;
  aspect-ratio: 16 / 9;
  /* Capped so a tall modal still fits inside a short player. */
  max-height: calc(150px * var(--k-scale));
  object-fit: cover;
  border-radius: calc(var(--k-radius) - calc(2px * var(--k-scale)));
  background: var(--k-bg-raised);
  display: block;
}

.k-title {
  font-weight: 600;
  font-size: var(--k-font);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ── Chip lists (categories) ────────────────────────────────────────────── */

.k-chips {
  display: flex;
  flex-wrap: wrap;
  gap: calc(5px * var(--k-scale));
  max-height: calc(112px * var(--k-scale));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: calc(2px * var(--k-scale));
}

.k-chip {
  appearance: none;
  font: inherit;
  font-size: var(--k-font-sm);
  padding: calc(4px * var(--k-scale)) calc(9px * var(--k-scale));
  border-radius: 999px;
  border: 1px solid var(--k-border);
  background: var(--k-bg-raised);
  color: var(--k-text);
  cursor: pointer;
  white-space: nowrap;
}
.k-chip:hover { background: var(--k-bg-hover); }
.k-chip.is-selected { background: var(--k-accent); color: var(--k-accent-text); border-color: transparent; }
.k-chip.is-muted { color: var(--k-text-dim); font-style: italic; }

/* ── Lists (search results, bookmarks, workspaces) ──────────────────────── */

.k-list { display: flex; flex-direction: column; }

.k-item {
  display: flex;
  gap: calc(9px * var(--k-scale));
  padding: calc(9px * var(--k-scale)) calc(12px * var(--k-scale));
  border-bottom: 1px solid var(--k-border);
  cursor: pointer;
  text-align: left;
  background: transparent;
  border-left: 0; border-right: 0; border-top: 0;
  font: inherit;
  color: inherit;
  width: 100%;
}
.k-item:hover { background: var(--k-bg-raised); }
.k-item:last-child { border-bottom: none; }

.k-item-num {
  flex: 0 0 auto;
  min-width: calc(26px * var(--k-scale));
  font-variant-numeric: tabular-nums;
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  padding-top: calc(2px * var(--k-scale));
}

.k-item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: calc(3px * var(--k-scale)); }
.k-item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: calc(8px * var(--k-scale));
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  font-variant-numeric: tabular-nums;
}
.k-item-text { overflow-wrap: anywhere; }
.k-item-actions { flex: 0 0 auto; display: flex; align-items: flex-start; gap: calc(2px * var(--k-scale)); }

.k-match { color: var(--k-match); font-weight: 700; }

.k-time { font-variant-numeric: tabular-nums; }

.k-empty {
  padding: calc(24px * var(--k-scale)) calc(16px * var(--k-scale));
  text-align: center;
  color: var(--k-text-dim);
  font-size: var(--k-font-sm);
}

/* ── Expandable rows ────────────────────────────────────────────────────── */

.k-expand {
  display: flex;
  flex-direction: column;
  border-bottom: 1px solid var(--k-border);
}
.k-expand:last-child { border-bottom: none; }

.k-expand-head {
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  padding: calc(9px * var(--k-scale)) calc(12px * var(--k-scale));
}
.k-expand-head:hover { background: var(--k-bg-raised); }

.k-expand-open {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--k-text-dim);
  cursor: pointer;
  font-size: var(--k-font);
  width: calc(22px * var(--k-scale));
  height: calc(22px * var(--k-scale));
  border-radius: 50%;
  display: grid;
  place-items: center;
  transition: transform 140ms ease;
}
.k-expand-open:hover { background: var(--k-bg-hover); color: var(--k-text); }
.k-expand.is-open .k-expand-open { transform: rotate(180deg); }

.k-expand-body {
  padding: 0 calc(12px * var(--k-scale)) calc(12px * var(--k-scale));
  display: flex;
  flex-direction: column;
  gap: calc(7px * var(--k-scale));
  font-size: var(--k-font-sm);
}

.k-kv { display: flex; gap: calc(8px * var(--k-scale)); align-items: baseline; }
.k-kv dt { color: var(--k-text-dim); flex: 0 0 calc(112px * var(--k-scale)); }
.k-kv dd { margin: 0; flex: 1; min-width: 0; overflow-wrap: anywhere; }

/* ── Progress ───────────────────────────────────────────────────────────── */

.k-progress {
  height: calc(8px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-bg-raised);
  overflow: hidden;
  border: 1px solid var(--k-border);
}
.k-progress > i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--k-good), #7ad9a1);
}

.k-chapter-bar { display: flex; gap: calc(2px * var(--k-scale)); flex-wrap: wrap; }
.k-chapter-pip {
  width: calc(14px * var(--k-scale));
  height: calc(6px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-bad);
}
.k-chapter-pip.is-done { background: var(--k-good); }

/* ── Jump ───────────────────────────────────────────────────────────────── */

.k-jump-row { display: flex; align-items: center; gap: var(--k-gap); }
.k-jump-units { display: flex; gap: calc(4px * var(--k-scale)); flex: 1; min-width: 0; }
.k-jump-unit { flex: 1; min-width: calc(44px * var(--k-scale)); }
.k-jump-unit .k-input { text-align: center; font-variant-numeric: tabular-nums; }
.k-dir { font-size: calc(15px * var(--k-scale)); }

/* ── Toggles ────────────────────────────────────────────────────────────── */

.k-toggle-row {
  display: flex;
  align-items: center;
  gap: calc(10px * var(--k-scale));
  padding: calc(8px * var(--k-scale)) 0;
}
.k-toggle-row .k-toggle-text { flex: 1; min-width: 0; }
.k-toggle-row .k-toggle-text strong { display: block; font-weight: 600; }

.k-switch {
  appearance: none;
  flex: 0 0 auto;
  width: calc(38px * var(--k-scale));
  height: calc(21px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-bg-hover);
  border: 1px solid var(--k-border);
  position: relative;
  cursor: pointer;
  transition: background 140ms ease;
}
.k-switch::after {
  content: "";
  position: absolute;
  top: calc(2px * var(--k-scale));
  left: calc(2px * var(--k-scale));
  width: calc(15px * var(--k-scale));
  height: calc(15px * var(--k-scale));
  border-radius: 50%;
  background: var(--k-text);
  transition: transform 140ms ease;
}
.k-switch[aria-checked="true"] { background: var(--k-accent); border-color: transparent; }
.k-switch[aria-checked="true"]::after { transform: translateX(calc(17px * var(--k-scale))); background: #fff; }
.k-switch:disabled { opacity: 0.4; cursor: default; }

.k-badge {
  font-size: calc(9px * var(--k-scale));
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 700;
  padding: calc(2px * var(--k-scale)) calc(6px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-accent);
  color: var(--k-accent-text);
}

/* ── Unit pills (Jump measurements: green on, grey off) ─────────────────── */

.k-unit-pill {
  appearance: none;
  font: inherit;
  font-weight: 700;
  width: calc(34px * var(--k-scale));
  height: calc(30px * var(--k-scale));
  border-radius: calc(var(--k-radius) - calc(4px * var(--k-scale)));
  border: 1px solid var(--k-border);
  background: var(--k-bg-raised);
  color: var(--k-text-dim);
  cursor: pointer;
}
.k-unit-pill.is-on { background: var(--k-good); color: #06240f; border-color: transparent; }

/* ── Displacement drag and drop ─────────────────────────────────────────── */

.k-dropzone {
  display: flex;
  flex-wrap: wrap;
  gap: calc(5px * var(--k-scale));
  min-height: calc(46px * var(--k-scale));
  padding: calc(7px * var(--k-scale));
  border: 1px dashed var(--k-border);
  border-radius: calc(var(--k-radius) - calc(2px * var(--k-scale)));
  background: var(--k-bg-raised);
  align-content: flex-start;
}
.k-dropzone.is-over { border-color: var(--k-accent); background: var(--k-bg-hover); }

.k-drag {
  display: inline-flex;
  align-items: center;
  gap: calc(5px * var(--k-scale));
  padding: calc(5px * var(--k-scale)) calc(9px * var(--k-scale));
  border-radius: 999px;
  border: 1px solid var(--k-border);
  background: var(--k-bg-solid);
  font-size: var(--k-font-sm);
  cursor: grab;
  user-select: none;
}
.k-drag.is-dragging { opacity: 0.4; }
.k-drag.is-fixed { cursor: grab; }
.k-drag .k-pin { color: var(--k-text-dim); font-size: calc(9px * var(--k-scale)); }

/* ── Misc ───────────────────────────────────────────────────────────────── */

.k-scroll { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
.k-divider { height: 1px; background: var(--k-border); margin: calc(2px * var(--k-scale)) 0; }
.k-section { display: flex; flex-direction: column; gap: calc(7px * var(--k-scale)); }
.k-section > h3 {
  margin: 0;
  font-size: var(--k-font-sm);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--k-text-dim);
  font-weight: 700;
}

.k-menu-list { display: flex; flex-direction: column; }
.k-menu-list .k-btn { justify-content: flex-start; width: 100%; height: auto; padding: calc(9px * var(--k-scale)) calc(12px * var(--k-scale)); border-radius: 0; }

.k-inline-count {
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  font-variant-numeric: tabular-nums;
}
`;
