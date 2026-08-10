import { uid } from './util.js';
import { CONTINENT_NAMES } from './data/world-map.js';

/**
 * One pinpoint per continent, anchored on a point that is comfortably inland so
 * the marker always sits "on top of" its continent, whatever the zoom level.
 */
const SEEDS = [
  { code: 'AS', lon: 90, lat: 45, city: 'Singapore', art: 'assets/cities/asia-singapore.svg' },
  { code: 'EU', lon: 15, lat: 50, city: 'Paris, France', art: 'assets/cities/europe-paris.svg' },
  { code: 'AF', lon: 20, lat: 5, city: 'Cape Town, South Africa', art: 'assets/cities/africa-capetown.svg' },
  { code: 'NA', lon: -100, lat: 42, city: 'New York City, USA', art: 'assets/cities/north-america-new-york.svg' },
  { code: 'SA', lon: -60, lat: -12, city: 'Rio de Janeiro, Brazil', art: 'assets/cities/south-america-rio.svg' },
  { code: 'OC', lon: 134, lat: -25, city: 'Sydney, Australia', art: 'assets/cities/oceania-sydney.svg' },
  { code: 'AN', lon: 20, lat: -78, city: 'Union Glacier, Antarctica', art: 'assets/cities/antarctica-union-glacier.svg' },
];

export function createDefaultState() {
  const map = {
    id: uid('map'),
    name: 'Earth',
    cover: null,
    createdAt: Date.now(),
    pins: SEEDS.map((seed) => ({
      id: uid('pin'),
      name: CONTINENT_NAMES[seed.code],
      lon: seed.lon,
      lat: seed.lat,
      placed: true,
      createdAt: Date.now(),
      pictures: [{ id: uid('pic'), src: seed.art, caption: seed.city }],
    })),
  };
  return { version: 1, activeMapId: map.id, maps: [map] };
}
