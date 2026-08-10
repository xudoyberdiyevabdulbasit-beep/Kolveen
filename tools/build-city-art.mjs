// One-off generator for the default continent artwork in assets/cities/.
//
//   node tools/build-city-art.mjs
//
// Every scene shares the same visual language -- a neon gradient sky, a star
// field, layered silhouettes and a reflecting waterline -- so the seven default
// pictures look like they belong to the same atlas.
import fs from 'node:fs';
import path from 'node:path';

const W = 1280;
const H = 720;
const HORIZON = 520;

const rand = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const stars = (seed, count = 90) => {
  const r = rand(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = (r() * W).toFixed(1);
    const y = (r() * (HORIZON - 90)).toFixed(1);
    const rad = (0.6 + r() * 1.6).toFixed(2);
    const o = (0.25 + r() * 0.6).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${rad}" fill="#eaf6ff" opacity="${o}"/>`;
  }
  return out;
};

/** A box tower with a few lit windows. */
const tower = (x, w, h, seed, fill = 'url(#near)') => {
  const r = rand(seed);
  const y = HORIZON - h;
  let win = '';
  const cols = Math.max(1, Math.floor(w / 14));
  const rows = Math.max(1, Math.floor(h / 20));
  for (let c = 0; c < cols; c++) {
    for (let rw = 0; rw < rows; rw++) {
      if (r() > 0.55) continue;
      const wx = (x + 6 + c * 14).toFixed(1);
      const wy = (y + 12 + rw * 20).toFixed(1);
      win += `<rect x="${wx}" y="${wy}" width="5" height="8" fill="#7ff3ff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
    }
  }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>${win}`;
};

const skyline = (spec, seed, fill) => {
  let out = '';
  spec.forEach(([x, w, h], i) => {
    out += tower(x, w, h, seed + i * 977, fill);
  });
  return out;
};

const ridge = (points, fill, opacity = 1) =>
  `<path d="M${points.map(([x, y]) => `${x} ${y}`).join('L')}L${W} ${H}L0 ${H}Z" fill="${fill}" opacity="${opacity}"/>`;

const water = (tint) => `
  <rect x="0" y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#water)"/>
  <g opacity="0.5">
    ${Array.from({ length: 16 }, (_, i) => {
      const y = HORIZON + 12 + i * 12;
      const w = 120 + ((i * 97) % 420);
      const x = ((i * 211) % (W - w));
      return `<rect x="${x}" y="${y}" width="${w}" height="2" rx="1" fill="${tint}" opacity="${(0.45 - i * 0.02).toFixed(2)}"/>`;
    }).join('')}
  </g>`;

const scene = ({ id, sky, glowColor, sunY = 360, near, far, waterTint, seed, body }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${id}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      ${sky.map((c, i) => `<stop offset="${(i / (sky.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${waterTint}" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#03060f"/>
    </linearGradient>
    <linearGradient id="near" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${near[0]}"/>
      <stop offset="1" stop-color="${near[1]}"/>
    </linearGradient>
    <linearGradient id="far" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${far[0]}"/>
      <stop offset="1" stop-color="${far[1]}"/>
    </linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${glowColor}" stop-opacity="0.95"/>
      <stop offset="0.55" stop-color="${glowColor}" stop-opacity="0.28"/>
      <stop offset="1" stop-color="${glowColor}" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars(seed)}
  <circle cx="${W * 0.66}" cy="${sunY}" r="300" fill="url(#sun)"/>
  <circle cx="${W * 0.66}" cy="${sunY}" r="54" fill="${glowColor}" opacity="0.9" filter="url(#soft)"/>
  ${body}
  <rect width="${W}" height="${H}" fill="none" stroke="#7ff3ff" stroke-opacity="0.12" stroke-width="6"/>
</svg>
`;

const cities = {
  'asia-singapore': scene({
    id: 'Singapore skyline at dusk',
    seed: 11,
    sky: ['#0a0b2e', '#241a5c', '#6f2b7a', '#c04a6a'],
    glowColor: '#ffb27a',
    sunY: 400,
    near: ['#141a3d', '#070a1c'],
    far: ['#1d2450', '#0d1230'],
    waterTint: '#26608f',
    body: `
      ${skyline([[40, 34, 150], [86, 26, 96], [120, 40, 200], [700, 30, 120], [744, 44, 176], [1180, 40, 150], [1228, 30, 108]], 31, 'url(#far)')}
      <!-- Marina Bay Sands: three legs carrying a sky park -->
      <g>
        <rect x="300" y="250" width="46" height="270" fill="url(#near)"/>
        <rect x="382" y="250" width="46" height="270" fill="url(#near)"/>
        <rect x="464" y="250" width="46" height="270" fill="url(#near)"/>
        <path d="M276 252q270 -76 258 -20l0 30q-40 -42 -258 20Z" fill="#20294f"/>
        <path d="M276 252q270 -76 258 -20" fill="none" stroke="#7ff3ff" stroke-opacity="0.55" stroke-width="3"/>
      </g>
      <!-- Gardens by the Bay supertrees -->
      <g stroke="#4bf0c8" stroke-opacity="0.75" fill="none" stroke-width="4">
        <path d="M600 520V352M600 360l-26 26M600 372l28 26M600 392l-22 22"/>
        <path d="M660 520V392M660 398l-20 20M660 412l22 20"/>
        <path d="M552 520V416M552 422l-16 16M552 434l18 16"/>
      </g>
      <g fill="#7ff3ff" opacity="0.8"><circle cx="600" cy="346" r="7"/><circle cx="660" cy="386" r="5"/><circle cx="552" cy="410" r="4"/></g>
      ${skyline([[840, 44, 210], [892, 34, 262], [934, 52, 168], [994, 30, 214], [1032, 40, 132], [1080, 46, 186]], 77)}
      ${water('#8ff0ff')}`,
  }),

  'europe-paris': scene({
    id: 'Paris skyline with the Eiffel Tower',
    seed: 23,
    sky: ['#08102c', '#1b2a63', '#4b3f86', '#d2748a'],
    glowColor: '#ffd39a',
    sunY: 380,
    near: ['#161d3c', '#080b1d'],
    far: ['#222a55', '#101636'],
    waterTint: '#2f5f86',
    body: `
      ${skyline([[0, 60, 70], [70, 90, 58], [180, 70, 82], [980, 80, 64], [1080, 110, 78], [1200, 80, 58]], 41, 'url(#far)')}
      <!-- Eiffel Tower -->
      <g fill="none" stroke="#ffd8a8" stroke-opacity="0.9" stroke-width="5">
        <path d="M540 520C560 430 596 300 620 132"/>
        <path d="M700 520C680 430 644 300 620 132"/>
        <path d="M566 400h108M584 320h72M600 250h40"/>
        <path d="M556 424q64 -34 128 0" stroke-width="7"/>
        <path d="M620 132V96"/>
      </g>
      <g stroke="#ffd8a8" stroke-opacity="0.35" stroke-width="2">
        <path d="M576 470h88M588 440h64"/>
      </g>
      <circle cx="620" cy="88" r="9" fill="#fff3d0" filter="url(#soft)"/>
      ${skyline([[300, 90, 96], [400, 70, 74], [790, 84, 92], [880, 66, 70]], 61)}
      <g fill="url(#near)">
        <path d="M240 520v-90h150v90ZM250 430l50 -44 50 44Z"/>
        <path d="M860 520v-84h130v84ZM870 436l65 -50 65 50Z"/>
      </g>
      ${water('#bcd8ff')}`,
  }),

  'africa-capetown': scene({
    id: 'Cape Town below Table Mountain',
    seed: 37,
    sky: ['#0b1226', '#25325f', '#8a4a4f', '#e79a63'],
    glowColor: '#ffb765',
    sunY: 350,
    near: ['#17203c', '#080c1a'],
    far: ['#243056', '#111938'],
    waterTint: '#1f6f86',
    body: `
      <!-- Table Mountain: the flat top that makes the city unmistakable -->
      ${ridge([[0, 470], [120, 400], [230, 300], [340, 268], [900, 262], [1010, 320], [1120, 402], [1280, 460]], 'url(#far)')}
      ${ridge([[0, 500], [170, 452], [300, 372], [420, 344], [820, 340], [960, 392], [1130, 452], [1280, 496]], '#0f1730', 0.9)}
      <g stroke="#ffd0a0" stroke-opacity="0.25" stroke-width="2" fill="none">
        <path d="M360 300q260 -22 520 -4"/>
      </g>
      ${skyline([[120, 40, 96], [170, 30, 132], [210, 44, 78], [520, 36, 150], [566, 48, 108], [624, 30, 168], [664, 40, 124], [980, 44, 104], [1032, 32, 142], [1074, 40, 86]], 93)}
      ${water('#9de8ff')}`,
  }),

  'north-america-new-york': scene({
    id: 'New York City skyline',
    seed: 53,
    sky: ['#050a20', '#122048', '#3c2d6b', '#a8506f'],
    glowColor: '#ff9f7a',
    sunY: 396,
    near: ['#121a3a', '#060918'],
    far: ['#1e2750', '#0c1230'],
    waterTint: '#255b8a',
    body: `
      ${skyline([[20, 44, 150], [76, 34, 210], [118, 50, 120], [1120, 46, 168], [1176, 36, 122], [1220, 52, 196]], 71, 'url(#far)')}
      ${skyline([[190, 46, 180], [246, 36, 250], [292, 54, 156], [352, 40, 292], [402, 50, 206], [462, 34, 168]], 83)}
      <!-- Empire State Building -->
      <g fill="url(#near)">
        <rect x="596" y="196" width="86" height="324"/>
        <rect x="616" y="140" width="46" height="60"/>
        <rect x="630" y="96" width="18" height="48"/>
      </g>
      <circle cx="639" cy="88" r="8" fill="#8ff6ff" filter="url(#soft)"/>
      <g fill="#7ff3ff" opacity="0.55">
        ${Array.from({ length: 30 }, (_, i) => `<rect x="${606 + (i % 5) * 16}" y="${212 + Math.floor(i / 5) * 30}" width="6" height="10"/>`).join('')}
      </g>
      ${skyline([[720, 50, 214], [780, 38, 288], [826, 52, 176], [886, 44, 236], [942, 34, 158], [986, 48, 196], [1044, 36, 140]], 107)}
      ${water('#9fd9ff')}`,
  }),

  'south-america-rio': scene({
    id: 'Rio de Janeiro with Sugarloaf Mountain',
    seed: 67,
    sky: ['#08122a', '#1d2f66', '#6d3f7e', '#e0705f'],
    glowColor: '#ffc169',
    sunY: 372,
    near: ['#152040', '#070c1c'],
    far: ['#20305c', '#0e1734'],
    waterTint: '#1d6f8f',
    body: `
      <!-- Corcovado on the left, Sugarloaf on the right -->
      ${ridge([[0, 430], [90, 320], [180, 220], [260, 300], [420, 400], [700, 430], [860, 340], [960, 250], [1060, 330], [1180, 420], [1280, 440]], 'url(#far)')}
      <g stroke="#ffe9c9" stroke-opacity="0.9" stroke-width="6" fill="none">
        <path d="M180 214v-58M148 178h64"/>
      </g>
      <circle cx="180" cy="146" r="9" fill="#fff2d6" filter="url(#soft)"/>
      <g stroke="#7ff3ff" stroke-opacity="0.45" stroke-width="2" fill="none">
        <path d="M262 296L900 250"/>
      </g>
      ${skyline([[330, 40, 110], [376, 30, 148], [416, 44, 86], [560, 36, 132], [604, 46, 96], [660, 32, 152], [700, 42, 108], [760, 34, 128]], 131)}
      ${water('#8fe6ff')}`,
  }),

  'oceania-sydney': scene({
    id: 'Sydney Harbour with the Opera House',
    seed: 83,
    sky: ['#061024', '#132a58', '#3d4a8c', '#c86a86'],
    glowColor: '#9fe0ff',
    sunY: 330,
    near: ['#111b3c', '#060a1a'],
    far: ['#1c2a54', '#0b1330'],
    waterTint: '#1d5f92',
    body: `
      ${skyline([[40, 44, 176], [96, 34, 232], [140, 48, 140], [196, 38, 196], [246, 30, 150]], 151, 'url(#far)')}
      <!-- Harbour Bridge -->
      <g fill="none" stroke="#8fb9d6" stroke-width="8" stroke-opacity="0.95">
        <path d="M320 470q180 -210 360 0"/>
      </g>
      <g fill="none" stroke="#8fb9d6" stroke-width="4" stroke-opacity="0.6">
        <path d="M320 470h360M360 452V420M420 442V372M500 438V346M580 442V372M640 452V420"/>
      </g>
      <rect x="304" y="382" width="26" height="138" fill="url(#near)"/>
      <rect x="670" y="382" width="26" height="138" fill="url(#near)"/>
      <!-- Opera House shells -->
      <g fill="#e9f6ff" opacity="0.94">
        <path d="M790 512q10 -104 92 -122q-32 46 -26 122Z"/>
        <path d="M846 512q10 -118 104 -138q-38 54 -30 138Z"/>
        <path d="M912 512q12 -96 96 -114q-32 44 -24 114Z"/>
        <path d="M978 512q10 -74 78 -90q-26 36 -20 90Z"/>
      </g>
      <rect x="770" y="510" width="300" height="12" fill="#a8c6dc"/>
      ${skyline([[1090, 40, 168], [1136, 32, 214], [1176, 46, 132], [1230, 34, 180]], 167)}
      ${water('#a9e6ff')}`,
  }),

  'antarctica-union-glacier': scene({
    id: 'Antarctic ice shelf under the aurora',
    seed: 97,
    sky: ['#01060f', '#062038', '#0c4a5e', '#1d7f7a'],
    glowColor: '#8ffff0',
    sunY: 300,
    near: ['#dff4ff', '#8fbfd8'],
    far: ['#9fc9de', '#5f8fae'],
    waterTint: '#123a52',
    body: `
      <!-- Aurora curtains -->
      <g filter="url(#soft)" opacity="0.7">
        <path d="M0 250q220 -140 420 -40t440 -30 420 60" fill="none" stroke="#57ffc8" stroke-width="26" stroke-opacity="0.35"/>
        <path d="M0 320q260 -120 480 -20t400 -40 400 40" fill="none" stroke="#8f7bff" stroke-width="18" stroke-opacity="0.3"/>
      </g>
      ${ridge([[0, 470], [140, 430], [260, 380], [400, 424], [560, 388], [720, 430], [880, 384], [1040, 428], [1180, 400], [1280, 448]], 'url(#far)')}
      <!-- Icebergs -->
      <g fill="url(#near)">
        <path d="M120 520l70 -96 74 96Z"/>
        <path d="M300 520l112 -150 108 150Z"/>
        <path d="M900 520l88 -112 92 112Z"/>
      </g>
      <!-- Research station: a dome and a mast -->
      <g>
        <path d="M600 520v-34a54 54 0 0 1 108 0v34Z" fill="#16233f"/>
        <path d="M600 486a54 54 0 0 1 108 0" fill="none" stroke="#7ff3ff" stroke-opacity="0.8" stroke-width="4"/>
        <rect x="646" y="498" width="16" height="22" fill="#7ff3ff" opacity="0.55"/>
        <path d="M760 520V430M744 446h32" stroke="#cfe9ff" stroke-opacity="0.8" stroke-width="4" fill="none"/>
      </g>
      ${water('#a8f4ff')}`,
  }),
};

const dir = path.resolve('assets/cities');
fs.mkdirSync(dir, { recursive: true });
for (const [name, svg] of Object.entries(cities)) {
  fs.writeFileSync(path.join(dir, `${name}.svg`), svg);
  console.log('wrote', `assets/cities/${name}.svg`, svg.length, 'bytes');
}
