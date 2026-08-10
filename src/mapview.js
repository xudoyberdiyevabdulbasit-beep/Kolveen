import { el, clamp } from './util.js';
import { getState, subscribe, activeMap, movePin } from './state.js';
import {
  MAP_WIDTH,
  MAP_HEIGHT,
  LAT_TOP,
  LAT_BOTTOM,
  CONTINENT_PATHS,
  project,
  unproject,
} from './data/world-map.js';

const MIN_ZOOM = 1;
const MAX_ZOOM = 9;
const ZOOM_STEP = 1.4;
const DRAG_THRESHOLD = 4;
const TOOL_HIT_RADIUS = 34;

/**
 * The map view owns three things:
 *   1. the generated SVG world (one `<path>` per continent),
 *   2. the view transform (offset + zoom) shared by the map and the pin layer,
 *   3. all pointer gestures: panning, wheel zoom, pin dragging and tool drops.
 *
 * Pins live in a separate, unscaled layer. Their screen position is derived from
 * the very same transform as the map, so they stay glued to their coordinates
 * while never growing or shrinking with the zoom.
 */
export function createMapView({ viewport, canvas, pinLayer }) {
  const view = { zoom: 1, ox: 0, oy: 0 };
  let fitScale = 1;
  const pinNodes = new Map();
  const listeners = { activate: [], view: [], toolDrop: [] };
  let pinDrag = null;
  let toolDrag = null;

  /* ------------------------------------------------------------- geometry -- */

  const rect = () => viewport.getBoundingClientRect();
  const scale = () => fitScale * view.zoom;

  function computeFit() {
    const box = rect();
    fitScale = Math.min(box.width / MAP_WIDTH, box.height / MAP_HEIGHT) || 1;
  }

  function clampOffsets() {
    const box = rect();
    const width = MAP_WIDTH * scale();
    const height = MAP_HEIGHT * scale();
    view.ox = width <= box.width ? (box.width - width) / 2 : clamp(view.ox, box.width - width, 0);
    view.oy = height <= box.height ? (box.height - height) / 2 : clamp(view.oy, box.height - height, 0);
  }

  /** Map-space point -> viewport-local pixels. */
  const toScreen = (point) => ({ x: view.ox + point.x * scale(), y: view.oy + point.y * scale() });

  /** Viewport-local pixels -> longitude / latitude. */
  const toLonLat = (x, y) => unproject((x - view.ox) / scale(), (y - view.oy) / scale());

  function apply() {
    canvas.style.transform = `translate3d(${view.ox}px, ${view.oy}px, 0) scale(${scale()})`;
    layoutPins();
    listeners.view.forEach((fn) => fn());
  }

  function zoomAt(factor, cx, cy) {
    const before = scale();
    view.zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const after = scale();
    if (after === before) {
      clampOffsets();
      apply();
      return;
    }
    view.ox = cx - (cx - view.ox) * (after / before);
    view.oy = cy - (cy - view.oy) * (after / before);
    clampOffsets();
    apply();
  }

  /* ----------------------------------------------------------------- world -- */

  function buildWorld() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'worldmap');
    svg.setAttribute('viewBox', `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`);
    svg.setAttribute('width', MAP_WIDTH);
    svg.setAttribute('height', MAP_HEIGHT);

    const grid = document.createElementNS(svgNS, 'g');
    grid.setAttribute('class', 'worldmap__grid');
    for (let lon = -180; lon <= 180; lon += 20) {
      const x = project(lon, 0).x.toFixed(1);
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', x);
      line.setAttribute('x2', x);
      line.setAttribute('y1', 0);
      line.setAttribute('y2', MAP_HEIGHT);
      if (lon === 0) line.setAttribute('class', 'is-major');
      grid.append(line);
    }
    for (let lat = LAT_TOP; lat >= LAT_BOTTOM; lat -= 15) {
      const y = project(0, lat).y.toFixed(1);
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      line.setAttribute('x1', 0);
      line.setAttribute('x2', MAP_WIDTH);
      if (lat === 0) line.setAttribute('class', 'is-major');
      grid.append(line);
    }
    svg.append(grid);

    const land = document.createElementNS(svgNS, 'g');
    land.setAttribute('class', 'worldmap__land');
    for (const [code, d] of Object.entries(CONTINENT_PATHS)) {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('class', 'continent');
      path.setAttribute('data-continent', code);
      path.setAttribute('d', d);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      land.append(path);
    }
    svg.append(land);
    canvas.style.width = `${MAP_WIDTH}px`;
    canvas.style.height = `${MAP_HEIGHT}px`;
    canvas.append(svg);
  }

  /* ------------------------------------------------------------------ pins -- */

  function pinElement(pin) {
    const node = el('button', 'pin', {
      type: 'button',
      title: pin.name,
      'aria-label': pin.name,
      dataset: { pinId: pin.id },
      html: `
        <span class="pin__halo"></span>
        <svg class="pin__glyph" viewBox="0 0 24 34" aria-hidden="true">
          <path class="pin__body" d="M12 32.5C12 32.5 21.6 20.3 21.6 12.6A9.6 9.6 0 0 0 2.4 12.6C2.4 20.3 12 32.5 12 32.5Z"/>
          <circle class="pin__eye" cx="12" cy="12.4" r="3.5"/>
        </svg>`,
    });
    node.addEventListener('pointerdown', (event) => onPinPointerDown(event, pin));
    node.addEventListener('contextmenu', (event) => event.preventDefault());
    return node;
  }

  function renderPins() {
    const pins = activeMap().pins;
    const seen = new Set();
    for (const pin of pins) {
      seen.add(pin.id);
      let node = pinNodes.get(pin.id);
      if (!node) {
        node = pinElement(pin);
        pinNodes.set(pin.id, node);
        pinLayer.append(node);
      }
      node.title = pin.name;
      node.setAttribute('aria-label', pin.name);
      node.dataset.placed = pin.placed ? 'yes' : 'no';
    }
    for (const [id, node] of pinNodes) {
      if (seen.has(id)) continue;
      node.remove();
      pinNodes.delete(id);
    }
    layoutPins();
  }

  function layoutPins() {
    const box = rect();
    for (const pin of activeMap().pins) {
      const node = pinNodes.get(pin.id);
      if (!node) continue;
      const point = toScreen(project(pin.lon, pin.lat));
      // A pin whose place on the map has been scrolled out of sight must vanish
      // with it -- the pin belongs to the map, not to the screen.
      const visible = point.x >= -24 && point.x <= box.width + 24 && point.y >= -44 && point.y <= box.height + 24;
      node.hidden = !visible;
      node.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
    }
  }

  /* -------------------------------------------------------------- gestures -- */

  function onPinPointerDown(event, pin) {
    if (event.button !== 0 || toolDrag) return;
    event.stopPropagation();
    const node = pinNodes.get(pin.id);
    const box = rect();
    pinDrag = {
      pin,
      node,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      box,
    };
    node.setPointerCapture(event.pointerId);
    node.addEventListener('pointermove', onPinPointerMove);
    node.addEventListener('pointerup', onPinPointerUp);
    node.addEventListener('pointercancel', onPinPointerUp);
  }

  function onPinPointerMove(event) {
    if (!pinDrag || event.pointerId !== pinDrag.pointerId) return;
    const dx = event.clientX - pinDrag.startX;
    const dy = event.clientY - pinDrag.startY;
    if (!pinDrag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!pinDrag.moved) {
      pinDrag.moved = true;
      pinDrag.node.classList.add('is-dragging');
      viewport.classList.add('is-pin-dragging');
    }
    const x = event.clientX - pinDrag.box.left;
    const y = event.clientY - pinDrag.box.top;
    const { lon, lat } = toLonLat(x, y);
    pinDrag.next = { lon: clamp(lon, -180, 180), lat: clamp(lat, LAT_BOTTOM, LAT_TOP) };
    const point = toScreen(project(pinDrag.next.lon, pinDrag.next.lat));
    pinDrag.node.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
  }

  function onPinPointerUp(event) {
    if (!pinDrag || event.pointerId !== pinDrag.pointerId) return;
    const { pin, node, moved, next } = pinDrag;
    node.releasePointerCapture?.(event.pointerId);
    node.removeEventListener('pointermove', onPinPointerMove);
    node.removeEventListener('pointerup', onPinPointerUp);
    node.removeEventListener('pointercancel', onPinPointerUp);
    node.classList.remove('is-dragging');
    viewport.classList.remove('is-pin-dragging');
    pinDrag = null;
    if (moved && next) {
      movePin(pin.id, next.lon, next.lat);
    } else if (event.type === 'pointerup') {
      listeners.activate.forEach((fn) => fn(pin));
    }
  }

  let pan = null;
  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || toolDrag || pinDrag) return;
    pan = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      ox: view.ox,
      oy: view.oy,
      moved: false,
    };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-panning');
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!pan || event.pointerId !== pan.pointerId) return;
    const dx = event.clientX - pan.startX;
    const dy = event.clientY - pan.startY;
    if (!pan.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    pan.moved = true;
    view.ox = pan.ox + dx;
    view.oy = pan.oy + dy;
    clampOffsets();
    apply();
  });

  const endPan = (event) => {
    if (!pan || event.pointerId !== pan.pointerId) return;
    viewport.releasePointerCapture?.(event.pointerId);
    viewport.classList.remove('is-panning');
    pan = null;
  };
  viewport.addEventListener('pointerup', endPan);
  viewport.addEventListener('pointercancel', endPan);

  viewport.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const box = rect();
      zoomAt(event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, event.clientX - box.left, event.clientY - box.top);
    },
    { passive: false },
  );

  /* ------------------------------------------------------------ tool drags -- */

  function pinAt(clientX, clientY) {
    const box = rect();
    let best = null;
    let bestDistance = TOOL_HIT_RADIUS;
    for (const pin of activeMap().pins) {
      const node = pinNodes.get(pin.id);
      if (!node || node.hidden) continue;
      const point = toScreen(project(pin.lon, pin.lat));
      // Measure against the head of the marker rather than its tip.
      const distance = Math.hypot(clientX - (box.left + point.x), clientY - (box.top + point.y - 12));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = pin;
      }
    }
    return best;
  }

  function startToolDrag(kind, event, iconHtml, { onCancel } = {}) {
    if (toolDrag || event.button !== 0) return;
    event.preventDefault();
    const ghost = el('div', `tool-ghost tool-ghost--${kind}`, { html: iconHtml });
    document.body.appendChild(ghost);
    document.body.classList.add('is-tool-dragging');
    toolDrag = { kind, ghost, target: null, pointerId: event.pointerId, onCancel };
    moveToolGhost(event.clientX, event.clientY);
    window.addEventListener('pointermove', onToolMove);
    window.addEventListener('pointerup', onToolUp);
    window.addEventListener('keydown', onToolKey, true);
  }

  function moveToolGhost(x, y) {
    toolDrag.ghost.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function highlight(pin) {
    if (toolDrag.target?.id === pin?.id) return;
    if (toolDrag.target) pinNodes.get(toolDrag.target.id)?.classList.remove('is-target-delete', 'is-target-edit');
    toolDrag.target = pin;
    if (pin) pinNodes.get(pin.id)?.classList.add(toolDrag.kind === 'delete' ? 'is-target-delete' : 'is-target-edit');
  }

  function onToolMove(event) {
    if (!toolDrag) return;
    moveToolGhost(event.clientX, event.clientY);
    highlight(pinAt(event.clientX, event.clientY));
  }

  function onToolKey(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      finishToolDrag(false);
    }
  }

  function onToolUp() {
    finishToolDrag(true);
  }

  function finishToolDrag(commit) {
    if (!toolDrag) return;
    const { kind, target, ghost, onCancel } = toolDrag;
    highlight(null);
    ghost.remove();
    document.body.classList.remove('is-tool-dragging');
    window.removeEventListener('pointermove', onToolMove);
    window.removeEventListener('pointerup', onToolUp);
    window.removeEventListener('keydown', onToolKey, true);
    toolDrag = null;
    if (commit && target) listeners.toolDrop.forEach((fn) => fn(kind, target));
    else if (commit) onCancel?.();
  }

  /* ------------------------------------------------------------------- api -- */

  function resetView() {
    view.zoom = 1;
    computeFit();
    clampOffsets();
    apply();
  }

  buildWorld();
  computeFit();
  clampOffsets();
  renderPins();
  apply();

  let lastMapId = getState().activeMapId;
  subscribe(() => {
    if (getState().activeMapId !== lastMapId) {
      lastMapId = getState().activeMapId;
      for (const [, node] of pinNodes) node.remove();
      pinNodes.clear();
      resetView();
    }
    renderPins();
  });

  window.addEventListener('resize', () => {
    const previousZoom = view.zoom;
    computeFit();
    view.zoom = previousZoom;
    clampOffsets();
    apply();
  });

  return {
    /** Page coordinates of a pin's anchor, or null when it is off-screen. */
    pinAnchor(pinId) {
      const node = pinNodes.get(pinId);
      const pin = activeMap().pins.find((item) => item.id === pinId);
      if (!node || node.hidden || !pin) return null;
      const box = rect();
      const point = toScreen(project(pin.lon, pin.lat));
      return { x: box.left + point.x, y: box.top + point.y, viewportRect: box };
    },
    /** Longitude / latitude at the middle of what the user is looking at. */
    centerLonLat() {
      const box = rect();
      return toLonLat(box.width / 2, box.height / 2);
    },
    zoomBy(factor) {
      const box = rect();
      zoomAt(factor, box.width / 2, box.height / 2);
    },
    zoomStep: ZOOM_STEP,
    zoomLevel: () => view.zoom,
    startToolDrag,
    onPinActivate(fn) {
      listeners.activate.push(fn);
    },
    onViewChange(fn) {
      listeners.view.push(fn);
    },
    onToolDrop(fn) {
      listeners.toolDrop.push(fn);
    },
  };
}
