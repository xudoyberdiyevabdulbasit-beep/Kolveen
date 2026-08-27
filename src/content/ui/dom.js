/**
 * A very small DOM helper.
 *
 * Kolveen's UI lives inside a shadow root on a page that aggressively rewrites
 * itself, so it is built imperatively rather than from HTML strings. That also
 * means no user-supplied text is ever parsed as markup — video titles, notes and
 * caption text are always assigned through `textContent`.
 */

/**
 * @param {string} tag  e.g. `button.k-btn.is-primary`
 * @param {object} [props] `{ text, html?: never, attrs, on, style, children }`
 */
export function el(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const node = document.createElement(name || 'div');
  if (classes.length) node.className = classes.join(' ');

  const { text, attrs, on, style, dataset } = props;
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    node.setAttribute(k, v === true ? '' : String(v));
  }
  if (dataset) for (const [k, v] of Object.entries(dataset)) node.dataset[k] = String(v);
  if (style) Object.assign(node.style, style);
  if (on) for (const [event, handler] of Object.entries(on)) node.addEventListener(event, handler);

  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.firstChild.remove();
  return node;
}

/** Focus without letting YouTube's keyboard shortcuts steal the keystrokes. */
export function focusSoon(node) {
  if (!node) return;
  requestAnimationFrame(() => node.focus?.({ preventScroll: true }));
}

/**
 * Stop keydown/keypress from reaching YouTube.
 *
 * YouTube binds single-key shortcuts on the document — `k` toggles playback,
 * `f` goes fullscreen, the arrows skip. Without this, typing "for loop" into
 * Kolveen's search box would pause the video and jump it around.
 */
export function isolateKeys(node) {
  const stop = (event) => {
    if (event.key === 'Escape') return; // Escape should still bubble to close panels.
    event.stopPropagation();
  };
  for (const type of ['keydown', 'keyup', 'keypress']) node.addEventListener(type, stop);
  return node;
}
