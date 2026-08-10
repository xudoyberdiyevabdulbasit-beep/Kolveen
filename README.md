# Kolveen Atlas

A futuristic, interactive world map that fills the screen. Drop pinpoints on it,
give each one a name and a stack of pictures, and keep as many separate maps as
you like. Everything lives in your browser's `localStorage` — there is no server
and no account.

![Kolveen Atlas](docs/screenshot-atlas.png)

## Run it

The app is plain HTML, CSS and ES modules, but browsers refuse to load modules
from a `file://` address, so serve the folder over HTTP:

```bash
npm start          # → http://localhost:8000
# or: python3 -m http.server 8000
```

## What you can do

**Pinpoints**

- Click a pinpoint to open its bubble. The bubble's tail always points back at
  the pin: pins in the top-right get a tail on top pointing right, pins in the
  bottom-left get a tail underneath pointing left, and so on.
- Click the pinpoint again, press <kbd>Esc</kbd>, or click anywhere outside the
  bubble to close it.
- Click a picture to blow it up almost fullscreen; the ✕ in its top-right corner
  (or <kbd>Esc</kbd>) brings you back.
- The bubble has ✕ in the top-right and *add picture* in the top-left. Drop a
  file on the dialog or pick one from your files.
- With more than one picture, ← and → appear on both flanks of the bubble.
- Right-click a picture for *change* / *add* / *delete*.

**The three pin tools above the map**

| Tool | How it works |
| --- | --- |
| Add pinpoint | Asks for a name and a picture, then drops an **orange** pin in the middle of the view. Hold it with the left mouse button to drag it — it turns **pink** while moving and **blue** once you let go, from then on behaving like any other pin. |
| Delete pinpoint | Drag the bin onto a pin. Pins turn **red** under it; release and a confirmation names the pin, with *Cancel* and *Delete*. |
| Edit pinpoint | Drag the pencil onto a pin. Pins turn **yellow** under it; release to rename it and manage its pictures. |

**The map controls under the map**

- `−` / `+` zoom. Pins stay glued to their own coordinates, and a pin whose
  place has scrolled out of view disappears with it.
- Drag the map with the mouse (or use the scroll wheel to zoom) exactly like an
  online map.
- *Add full map* creates another world with its own pinpoints; *delete map*
  removes the one you are looking at after telling you how many pinpoints it
  holds; ← and → flip between maps.

## Check that it still works

```bash
npm start &
pip install playwright pillow && playwright install chromium
python3 tools/smoke-test.py
```

The script drives a real browser through every feature above — popup tails,
zoom stickiness, the three pin tools with their colour changes, picture
management and `localStorage` persistence — and prints a `PASS` line per check.

## How it is built

```
index.html            markup shell only
styles/main.css       the whole theme
src/app.js            wires the toolbars to the map view
src/mapview.js        SVG world, view transform, panning, zooming, pin drags
src/popup.js          the bubble and its tail geometry
src/gallery.js        picture viewer (arrows, lightbox, right-click menu)
src/dialogs.js        add / edit / delete dialogs for pins and maps
src/state.js          the single store, persisted to localStorage
src/data/world-map.js generated map geometry (do not edit by hand)
tools/                generators for the map geometry and the default artwork
```

The world outline is generated once from
[world-atlas](https://github.com/topojson/world-atlas) (Natural Earth, public
domain) into an equirectangular SVG, so longitude and latitude map linearly onto
the map's x and y. Regenerate with:

```bash
npm install
npm run build:world   # src/data/world-map.js
npm run build:art     # assets/cities/*.svg
```

The seven default pictures are procedurally drawn neon skylines rather than
photographs, so the atlas works with no network access at all. Replace them with
your own pictures at any time — that is what the *add* and *change* actions are
for.

Uploaded pictures are resized to 1600px on the long edge and stored as data URLs
inside `localStorage`. Browsers give a page only a few megabytes there, so if you
add dozens of photos the app will tell you the drawer is full.
