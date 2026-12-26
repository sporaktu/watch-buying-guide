// The detailed map under the pins of the Headquarters page: streets, buildings, parks, water and names, drawn by MapLibre GL JS
// from OpenStreetMap's data. hq.js loads this once its pins are up, and keeps its own outline of the world in place of it when
// it can't be had.
//
// It is a picture under the pins and nothing more: hq.js has the pointer, the keys and the pins, says where the map should be,
// and says which rectangles are taken by its pins and names, so that no name of the map is written there.
//
// The drawing rules started from OpenFreeMap's Positron style (site/maplibre/LICENSE-style.txt) and are cut down to what a
// reader needs to find a street. The colors are in hq.css, light and dark.
import { SITE_BASE } from './util.js';
import { TILES } from './map-source.js';
import { WORLD, unflat, zoomAt } from './hq-geo.js';

const LIBRARY = SITE_BASE + 'maplibre/6.23.1/';
const BOOK = ['Jost'], STRONG = ['Jost Medium', 'Jost'];      // MapLibre takes the weight from the first name

// ---------- What is drawn, from the ground up ----------
const zoom = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
const grow = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];      // a road's width doubles as the ground does
const is = (key, ...of) => ['match', ['get', key], of, true, false];
// English where OpenStreetMap has it, else the local name. A script MapLibre can't set (Arabic, Hebrew) goes to its Latin form.
const NAME = ['coalesce', ['get', 'name:en'], ['case', ['is-supported-script', ['coalesce', ['get', 'name'], '']], ['get', 'name'], ['get', 'name:latin']]];

// A town's name stands in the middle of the town; where pins have taken that, over or under them, further off as the streets show.
// The towns with offices are named beside their pins until zoom NAMED, by the page: there the map's own name gives way instead.
export const NAMED = 10;
const beside = (...ems) => ['literal', ['center', [0, 0], ...ems.flatMap(n => ['bottom', [0, -n], 'top', [0, n]])]];
const aside = towns => { const by = (...ems) => towns.length ? ['match', NAME, towns, beside(), beside(...ems)] : beside(...ems); return ['step', ['zoom'], by(1.2), 9, by(1.2, 2.4), NAMED, beside(1.2, 2.4, 3.6), 11, beside(1.2, 2.4, 3.6, 5, 7)]; };

/** The map's rules in these colors. towns: the names of those the page writes itself. */
export function styleOf(c, towns = []){
  const ASIDE = aside(towns);
  const layer = (id, type, from, more) => ({id, type, source: 'osm', 'source-layer': from, ...more});
  const road = (id, from, classes, colour, width, more = {}) => layer(id, 'line', 'transportation', {minzoom: from,
    filter: ['all', is('class', ...classes), ['==', ['geometry-type'], 'LineString'], ...(more.filter ? [more.filter] : [])],
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': colour, 'line-width': width, 'line-opacity': ['match', ['get', 'brunnel'], 'tunnel', .45, 1], ...more.paint}});
  const name = (id, from, layout, paint, more) => layer(id, 'symbol', from, {...more,
    layout: {'text-field': NAME, 'text-font': BOOK, 'text-max-width': 8, 'text-padding': 4, ...layout}, paint: {'text-color': c.name, 'text-halo-color': c.land, 'text-halo-width': 1.6, ...paint}});
  const along = {'symbol-placement': 'line', 'text-rotation-alignment': 'map', 'text-letter-spacing': .02, 'symbol-spacing': 320, 'text-padding': 6};
  const rank = ['coalesce', ['get', 'rank'], 20];
  return {
    version: 8,
    sources: {osm: {type: 'vector', url: new URL(TILES, location.href).href}, taken: {type: 'geojson', data: none}},
    layers: [
      {id: 'land', type: 'background', paint: {'background-color': c.land}},
      layer('ice', 'fill', 'landcover', {filter: is('class', 'ice'), paint: {'fill-color': c.ice}}),
      layer('built-up', 'fill', 'landuse', {minzoom: 5, maxzoom: 14, filter: is('class', 'residential'), paint: {'fill-color': c.town, 'fill-opacity': zoom(5, .5, 9, 1, 12, 1, 14, 0)}}),
      layer('wood', 'fill', 'landcover', {minzoom: 7, filter: is('class', 'wood'), paint: {'fill-color': c.wood, 'fill-opacity': zoom(7, 0, 10, 1), 'fill-antialias': false}}),
      layer('green', 'fill', 'landcover', {minzoom: 10, filter: ['all', is('class', 'grass'), is('subclass', 'park', 'garden', 'golf_course', 'recreation_ground', 'village_green')], paint: {'fill-color': c.park, 'fill-opacity': zoom(10, 0, 12, 1)}}),
      layer('graves', 'fill', 'landuse', {minzoom: 12, filter: is('class', 'cemetery'), paint: {'fill-color': c.park}}),
      layer('water', 'fill', 'water', {filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: {'fill-color': c.sea}}),
      layer('river', 'line', 'waterway', {minzoom: 8, filter: ['!=', ['get', 'brunnel'], 'tunnel'], layout: {'line-cap': 'round'}, paint: {'line-color': c.sea, 'line-width': ['match', ['get', 'class'], 'river', 1.6, .9]}}),
      layer('pier', 'fill', 'transportation', {minzoom: 13, filter: ['all', ['==', ['geometry-type'], 'Polygon'], is('class', 'pier')], paint: {'fill-color': c.land}}),
      layer('runway', 'line', 'aeroway', {minzoom: 10, filter: is('class', 'runway', 'taxiway'), paint: {'line-color': c.minor, 'line-width': ['match', ['get', 'class'], 'runway', 4, 1.5]}}),
      layer('building', 'fill', 'building', {minzoom: 13, paint: {'fill-color': c.building, 'fill-outline-color': c.wall, 'fill-opacity': zoom(13, 0, 15, 1)}}),
      road('path', 15, ['path'], c.minor, grow(15, .8, 19, 3), {paint: {'line-dasharray': [2, 1.6]}}),
      road('lane', 14, ['service', 'track'], c.minor, grow(14, .5, 18, 7)),
      road('street', 12, ['minor'], c.minor, grow(12, .4, 14, 1.6, 18, 15), {paint: {'line-opacity': zoom(12, .5, 13.5, 1)}}),
      road('rail', 10, ['rail', 'transit'], c.rail, grow(10, .6, 18, 2.4), {filter: ['!', ['has', 'service']]}),
      road('road', 9, ['tertiary', 'secondary'], c.major, grow(9, .4, 12, 1.4, 18, 17)),
      road('main', 7, ['primary', 'trunk'], c.major, grow(7, .5, 11, 1.7, 18, 20)),
      road('motorway', 5, ['motorway'], c.motorway, grow(5, .4, 9, 1.6, 18, 22)),
      layer('region', 'line', 'boundary', {minzoom: 5, filter: ['all', ['>=', ['get', 'admin_level'], 3], ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: {'line-color': c.region, 'line-width': zoom(5, .6, 12, 1.4), 'line-dasharray': [4, 2]}}),
      layer('border', 'line', 'boundary', {filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1]], layout: {'line-join': 'round', 'line-cap': 'round'}, paint: {'line-color': c.border, 'line-width': zoom(1, .6, 5, 1.2, 12, 2.2)}}),
      layer('border-in-dispute', 'line', 'boundary', {filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['==', ['get', 'disputed'], 1]], paint: {'line-color': c.border, 'line-width': zoom(1, .6, 5, 1.2, 12, 2.2), 'line-dasharray': [2, 2]}}),

      // The names. Those further down the list take their room first.
      name('number', 'housenumber', {'text-field': ['get', 'housenumber'], 'text-size': 10.5, 'text-padding': 2}, {'text-color': c.quiet}, {minzoom: 17}),
      name('path-name', 'transportation_name', {...along, 'text-size': 11.5}, {'text-color': c.quiet}, {minzoom: 16.5, filter: is('class', 'path')}),
      name('street-name', 'transportation_name', {...along, 'text-size': zoom(14, 11.5, 18, 14)}, {}, {minzoom: 14.5, filter: is('class', 'minor', 'service', 'track')}),
      name('road-name', 'transportation_name', {...along, 'text-size': zoom(12, 11.5, 18, 15)}, {}, {minzoom: 13, filter: is('class', 'primary', 'secondary', 'tertiary', 'trunk')}),
      name('river-name', 'waterway', {...along, 'text-size': 12, 'text-letter-spacing': .08}, {'text-color': c.deep, 'text-halo-color': c.sea}, {minzoom: 11}),
      name('water-name-long', 'water_name', {...along, 'text-size': 13, 'text-letter-spacing': .12}, {'text-color': c.deep, 'text-halo-color': c.sea}, {filter: ['==', ['geometry-type'], 'LineString']}),
      name('water-name', 'water_name', {'text-size': zoom(1, 11, 8, 13), 'text-letter-spacing': .12, 'text-max-width': 6}, {'text-color': c.deep, 'text-halo-color': c.sea}, {filter: ['all', ['==', ['geometry-type'], 'Point'], ['step', ['zoom'], ['==', ['get', 'class'], 'ocean'], 2, true, 13, ['!=', ['get', 'class'], 'lake']]]}),      // near by, every fountain is a lake
      name('quarter', 'place', {'text-size': zoom(11, 11, 16, 13), 'text-letter-spacing': .06, 'symbol-sort-key': rank}, {'text-color': c.quiet}, {minzoom: 11.5, maxzoom: 17, filter: ['any', ['==', ['get', 'class'], 'suburb'], ['all', is('class', 'quarter', 'neighbourhood'), ['>=', ['zoom'], 14]]]}),
      name('village', 'place', {'text-size': zoom(9, 11.5, 14, 14), 'text-variable-anchor-offset': ASIDE, 'symbol-sort-key': rank}, {'text-color': c.quiet}, {minzoom: 10, maxzoom: 16, filter: ['any', ['==', ['get', 'class'], 'village'], ['all', ['==', ['get', 'class'], 'hamlet'], ['>=', ['zoom'], 13]]]}),
      name('state', 'place', {'text-size': zoom(4, 10, 8, 12), 'text-letter-spacing': .14, 'text-transform': 'uppercase', 'symbol-sort-key': rank}, {'text-color': c.quiet}, {minzoom: 5.5, maxzoom: 8, filter: is('class', 'state', 'province')}),
      name('town', 'place', {'text-size': zoom(7, 12, 14, 16), 'text-variable-anchor-offset': ASIDE, 'symbol-sort-key': rank}, {}, {minzoom: 7, maxzoom: 15, filter: ['==', ['get', 'class'], 'town']}),
      name('city', 'place', {'text-size': zoom(3, 12, 7, 14, 12, 17), 'text-variable-anchor-offset': ASIDE, 'symbol-sort-key': rank}, {}, {minzoom: 3, maxzoom: 14, filter: ['all', ['==', ['get', 'class'], 'city'], ['<=', rank, ['step', ['zoom'], 3, 4, 5, 5, 7, 6, 20]]]}),
      name('country', 'place', {'text-font': STRONG, 'text-size': ['interpolate', ['linear'], ['zoom'], 1, ['match', ['get', 'rank'], [1, 2], 11.5, 10.5], 5, ['match', ['get', 'rank'], [1, 2], 17, 13]], 'text-letter-spacing': .03, 'text-max-width': 6, 'symbol-sort-key': rank}, {}, {minzoom: 1, maxzoom: 7.5, filter: ['==', ['get', 'class'], 'country']}),
      // What the pins and their names cover: clear pictures of the same size, which MapLibre keeps its names away from.
      {id: 'taken', type: 'symbol', source: 'taken', layout: {'icon-image': ['get', 'clear'], 'icon-offset': ['get', 'off'], 'icon-allow-overlap': true, 'icon-padding': 0, 'symbol-z-order': 'source'}},
    ],
  };
}
const none = {type: 'FeatureCollection', features: []};

/** Whether this browser can draw it at all. */
export function able(){
  try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const lose = g.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); return true; } catch { return false; }
}

/** Puts the map in box, at view. tell is called with 'ready' once there is something to see, 'slow' when nothing has come for
 * a while, and 'failed' when there is no map to be had: the browser can't, or the library or the tiles don't come. */
export async function mapUnder(box, view, colours, towns, tell){
  let map = null, over = false, ready = false, came = 0, missed = 0;
  const end = why => { if (over) return; over = true; clearTimeout(wait); if (map) try { map.remove(); } catch { /* it never got going */ } map = null; box.replaceChildren(); console.warn('The detailed map: ' + why); tell('failed'); };
  const wait = setTimeout(() => { if (!ready && !over) tell('slow'); }, 9000);
  // Past 180 degrees the world goes on, so that Siberia isn't cut off. In a very wide window that would show America twice, once
  // without its pins: there the map ends in open sea.
  const wraps = v => box.clientWidth / v.s < WORLD.x1 - WORLD.x0 + .01, copies = v => { if (map.getRenderWorldCopies() !== wraps(v)) map.setRenderWorldCopies(wraps(v)); };
  const show = v => { if (!map) return; const [lng, lat] = unflat(v.x, v.y); copies(v); map.jumpTo({center: [lng, lat], zoom: zoomAt(v.s)}); map.redraw(); };
  const it = {
    /** Moves the map and draws it at once, so that the pins drawn next are never a frame ahead of the ground. */
    show,
    /** The rectangles the pins and their names take: [longitude, latitude, across, down, width, height], the middle in pixels from the place. */
    keepOff(list){
      const s = map && map.getSource('taken'); if (!s) return;
      s.setData({type: 'FeatureCollection', features: list.map(([lng, lat, x, y, w, h]) => ({type: 'Feature', geometry: {type: 'Point', coordinates: [lng, lat]}, properties: {clear: `clear-${Math.ceil(w / 8) * 8}-${Math.ceil(h / 4) * 4}`, off: [x, y]}}))});
    },
    colour(c){ if (map) map.setStyle(styleOf(c, towns)); },
    size(){ if (map) map.resize(); },
    remove(){ over = true; clearTimeout(wait); if (map) map.remove(); map = null; box.replaceChildren(); },
    get map(){ return map; },
  };
  try {
    if (!able()) throw new Error('this browser has no WebGL2');
    const lib = await import(`${LIBRARY}maplibre-gl.js`);
    // The names are drawn with whatever Jost is loaded by then: both of its files, for Neuchâtel and for Kraków.
    await Promise.all(['a', '\u0101'].map(t => document.fonts.load('400 16px Jost', t))).catch(() => {});
    if (over) return it;
    lib.setWorkerUrl(new URL(`${LIBRARY}maplibre-gl-worker.js`, location.href).href);
    const [lng, lat] = unflat(view.x, view.y);
    map = new lib.Map({container: box, style: styleOf(colours, towns), center: [lng, lat], zoom: zoomAt(view.s), interactive: false, attributionControl: false,
      renderWorldCopies: wraps(view), transformConstrain: (at, zoom) => ({center: at, zoom}), minZoom: -2, maxZoom: 22, trackResize: false, pixelRatio: Math.min(2, devicePixelRatio || 1), fadeDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200});
    map.setMissingStyleImageResolver(id => { const [, w, h] = /^clear-(\d+)-(\d+)$/.exec(id) || []; if (w && map && !map.hasImage(id)) map.addImage(id, {width: +w, height: +h, data: new Uint8Array(w * h * 4)}); });
    const up = () => { if (ready || over) return; ready = true; clearTimeout(wait); tell('ready'); };
    map.on('load', up);
    // The first tile is in: the rest have a moment to join it before the map is shown.
    map.on('sourcedata', e => { if (e.sourceId === 'osm' && e.tile && e.tile.state === 'loaded') { missed = 0; if (!came++) setTimeout(up, 1500); } });
    map.on('error', e => {
      if (e.sourceId !== 'osm') { console.warn(e.error); return; }
      // Without the list of tiles there is no map. A tile alone can fail; many, with none in between, mean the connection is gone.
      if (!e.tile || ++missed >= 6 || !came && missed >= 2) end(e.error && e.error.message || 'the tiles did not come');
    });
    map.on('webglcontextlost', () => setTimeout(() => { if (map && map.getCanvas().getContext('webgl2').isContextLost()) end('the graphics card let go of it'); }, 2000));
  } catch (e) { end(e.message); }
  return it;
}
