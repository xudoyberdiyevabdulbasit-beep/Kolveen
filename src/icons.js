/** Inline SVG icons. Kept as strings so no runtime asset requests are needed. */

const svg = (body, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;

export const icons = {
  pinPlus: svg('<path d="M12 21s6.5-6.1 6.5-10.6A6.5 6.5 0 0 0 5.5 10.4C5.5 14.9 12 21 12 21Z"/><path d="M12 7.6v5.4M9.3 10.3h5.4"/>'),
  trash: svg('<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6.5 7l.9 12.1A1.9 1.9 0 0 0 9.3 21h5.4a1.9 1.9 0 0 0 1.9-1.9L17.5 7"/><path d="M10 11v6M14 11v6"/>'),
  pencil: svg('<path d="M4 20h4.2L20 8.2a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8Z"/><path d="M14.5 5.5 18.5 9.5"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  arrowLeft: svg('<path d="M15 5l-7 7 7 7"/>'),
  arrowRight: svg('<path d="M9 5l7 7-7 7"/>'),
  imagePlus: svg('<path d="M20 13V6.5A1.5 1.5 0 0 0 18.5 5h-13A1.5 1.5 0 0 0 4 6.5v11A1.5 1.5 0 0 0 5.5 19H13"/><path d="M4 15.5 8.5 11l4.5 4.5"/><circle cx="14.8" cy="9" r="1.3"/><path d="M17.5 16.5h5M20 14v5"/>'),
  mapPlus: svg('<path d="M3 6.8 9 4.5l6 2.3 6-2.3v10.2l-6 2.3"/><path d="M9 4.5v10.3M15 6.8v10.4"/><path d="M3 6.8V17l6 2.3"/><path d="M18.5 16.5h5M21 14v5"/>'),
  mapMinus: svg('<path d="M3 6.8 9 4.5l6 2.3 6-2.3v7"/><path d="M9 4.5v10.3M15 6.8V15"/><path d="M3 6.8V17l6 2.3 5-1.9"/><path d="M16.5 18.5h6"/><path d="M17.7 15.5l.6 6M21.3 15.5l-.6 6"/>'),
  globe: svg('<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4"/><path d="M12 3.8c2.6 2.6 2.6 13.8 0 16.4-2.6-2.6-2.6-13.8 0-16.4Z"/>'),
  upload: svg('<path d="M12 16V4.8"/><path d="M7.8 9 12 4.8 16.2 9"/><path d="M4.5 15v3.2A1.8 1.8 0 0 0 6.3 20h11.4a1.8 1.8 0 0 0 1.8-1.8V15"/>'),
  swap: svg('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
  expand: svg('<path d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5"/>'),
};
