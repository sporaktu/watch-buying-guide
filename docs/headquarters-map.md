# The Headquarters page's map

`/headquarters/` shows every brand's head office on a street map. This is how the map is put together, and what to change to get it from another server.

## The layers

1. **The detailed map** (`site/js/hq-map.js`): land, water, parks, buildings, streets, borders and names, drawn by [MapLibre GL JS](https://maplibre.org/) from OpenStreetMap's data. It is a picture only. It takes no clicks and has no controls of its own.
2. **The pins** (`site/js/hq.js`): one canvas above it with the pins, their names and an opened dot's fan. The pointer, the keys, the list, the search and the card all belong to this layer.
3. **The outline** (`site/world/world.json`): coasts, borders and lakes, coarse and small. The canvas draws it until the detailed map has come, and whenever it can't be had.

Both grounds use the same projection (Web Mercator, `site/js/hq-geo.js`), so a pin is in the same spot on either. The map is moved and drawn in the same frame as the pins.

The page tells MapLibre which rectangles its pins and names take up (the `taken` layer), and MapLibre writes its own names elsewhere. Up to zoom 10 the page names a town with offices beside its dot, and the map's own name for that town gives way. Nearer than that the map names the towns.

## When the detailed map can't be had

The pins stay, on the outline, and one line says the detailed map didn't load. That covers:

- a browser without WebGL2, or a graphics card that drops the page
- the library not loading
- the tile server refusing, or a blocker stopping it, at the start or later
- no answer for 9 seconds: the line then says the map is slow to load, and goes when the map comes. A request that never ends isn't tried again until the page is reloaded

It is tried again when the connection returns, and while the map is used, at most twice a minute. Past zoom 7.5 the outline is too coarse to be right, so there the pins stand on plain ground.

## The library

`site/maplibre/6.23.1/` is MapLibre GL JS 6.23.1 as published, BSD-3-Clause, with two changes: the files end in `.js`, and the last line, which names a source map we don't serve, is gone. Its style sheet isn't used; the one rule the map needs is in `site/hq.css`.

The page asks for it after the pins are drawn, and no other page asks for it. It is left out of `site/data/shell.json`, so a first visit doesn't download it for offline use. The service worker keeps it after it has been used once. The service worker never keeps tiles; the browser's own cache does.

To update it, put the new `dist/maplibre-gl.mjs`, `dist/maplibre-gl-worker.mjs` and `LICENSE.txt` in a folder named for the version, make the same two changes, change `LIBRARY` in `site/js/hq-map.js`, delete the old folder, and run `node tools/hq-check.mjs`.

## Where the map comes from

`TILES` in `site/js/map-source.js` is the only address: a TileJSON file, today OpenFreeMap's `https://tiles.openfreemap.org/planet`. There is no address for letters or symbols. The names are drawn in the site's own typeface and the style has no icons.

### Another server with the same kind of tiles

It must serve vector tiles in the [OpenMapTiles schema](https://openmaptiles.org/schema/) and a TileJSON file, both with an `Access-Control-Allow-Origin` header unless they are on this site's own address.

1. Set `TILES` in `site/js/map-source.js`.
2. Put the server's origin in `connect-src` in place of `https://tiles.openfreemap.org`:
   - in the policy at the top of `site/headquarters/index.html`
   - in the `/headquarters/*` and `/maplibre/*` rules of `cloudflare/_headers`

   If the tiles are at another host than the TileJSON file, both need to be there. If they are on this site's own address, `'self'` is enough.
3. Change the credit in `site/headquarters/index.html` if the new server isn't OpenFreeMap. OpenStreetMap and OpenMapTiles stay, because the data and the schema are theirs.
4. Run `node tools/data.mjs --check`, which fails while the setting and the policies disagree, then `node tools/hq-check.mjs`. The check's own list of credit links needs the same change as step 3.

### A PMTiles file

One file with the whole map, read in pieces, for example from Cloudflare R2. This isn't built yet. It needs one more small library and a few lines:

1. Put `dist/pmtiles.js` from the [pmtiles](https://www.npmjs.com/package/pmtiles) package (BSD-3-Clause, about 8 KB compressed; 4.5.0 was looked at) in `site/maplibre/`, with its license. The package's ES module build imports another package by name, so use this one.
2. In `mapUnder()` in `site/js/hq-map.js`, before `new lib.Map`, load that file with a script tag, then `lib.addProtocol('pmtiles', new pmtiles.Protocol().tile)`.
3. Set `TILES` to `pmtiles://https://<host>/<file>.pmtiles`. In `styleOf()` pass it as it is, not through `new URL()`.
4. Change the policies as above, using `https://<host>`. The check in `tools/data.mjs` reads the host with `new URL()`, so have it drop the `pmtiles://` first.
5. The host must answer range requests and allow the `Range` header from this site.

The file must be in the OpenMapTiles schema. Protomaps' own daily builds use a different one, and the drawing rules wouldn't fit them.

## OpenFreeMap's terms, as read on 25 December 2026

Terms of 19 December 2026, privacy page of 17 December 2026. It is free, with no key, no sign-up, no request limit and no cookies, and commercial use is allowed. It is offered as it is, may stop without notice, and promises no uptime. Automated collection of its data isn't allowed, apart from small downloads for offline use, so the checks use the six tiles in `tools/hq-tiles/`. Only `node tools/hq-check.mjs --only time` asks the real server, for about what one reader would.

## The look

The drawing rules began as OpenFreeMap's Positron style (`site/maplibre/LICENSE-style.txt`) and were rewritten and cut down. The colors are the `--hq-…` values at the top of `site/hq.css`, light and dark. Names are in English where OpenStreetMap has an English name, otherwise the local one.
