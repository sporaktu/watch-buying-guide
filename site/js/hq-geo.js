// The sums behind the Headquarters page (hq.js): the projection, the small outline of the world, and which pins share a mark.
// Nothing here touches the page, so tools/embeds.mjs draws the share picture with it and tools/hq-check.mjs checks the pins
// against it.
//
// Everything is in the projection web maps use (Web Mercator), so a pin stands on the same spot whether the detailed map
// (hq-map.js) is under it or the outline. A place is [x, y] in units of the Earth's radius, y down; a scale is how many pixels
// one unit is.

const RAD = Math.PI / 180;
export const MIDDLE = 11;      // the longitude the outline is drawn round: its cut then passes between Russia and Alaska

/** A place on the flat map. */
export const flat = (lon, lat) => [lon * RAD, -Math.asinh(Math.tan(lat * RAD))];
/** The place at a point of the flat map: [longitude, latitude]. */
export const unflat = (x, y) => [x / RAD, Math.atan(Math.sinh(-y)) / RAD];
/** One turn round the Earth: the map repeats after it. */
export const TURN = 2 * Math.PI;
// As far as the map goes: from the edge of the tiles in the north to the Antarctic coast, and past 180 degrees to Alaska in the
// east. No office is between 180 and 129 degrees west, so none is ever in sight twice.
export const WORLD = {x0: -Math.PI, x1: 231 * RAD, y0: flat(0, 85)[1], y1: flat(0, -68)[1]};

// Web maps count in zooms: at zoom 0 the world is 512 pixels wide, and each zoom doubles it.
export const scaleAt = zoom => 512 / TURN * 2 ** zoom;
export const zoomAt = scale => Math.log2(scale * TURN / 512);
/** How many metres a pixel is at a scale, at a height y of the flat map: the projection stretches the north and the south. */
export const metres = (scale, y) => 6371000 / (scale * Math.cosh(y));
/** As close as the map goes: house numbers would be readable. Offices 20 m apart stand clear from two zooms further out. */
export const NEAREST = scaleAt(18);

/** The middle and scale that show all the points in a window of w by h pixels, no closer than most. */
export function frame(points, w, h, least, most){
  const X = points.map(p => p[0]), Y = points.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  return {x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.max(least, Math.min(most, w / (x1 - x0 || 1e-12), h / (y1 - y0 || 1e-12)))};
}

// ---------- The outline of the world (site/world/world.json, made by tools/world-map.mjs) ----------
/** An arc's points on the flat map, as [x, y, x, y ...]. */
function unpack(text, step){
  const out = []; let i = 0, x = 0, y = 0;
  const next = () => { let v = 0, by = 0, c; do { c = text.charCodeAt(i++) - 63; v |= (c & 31) << by; by += 5; } while (c >= 32); return v & 1 ? ~(v >> 1) : v >> 1; };
  while (i < text.length) { x += next(); y += next(); out.push(...flat(x * step, y * step)); }
  return out;
}
const box = lists => { const b = [1e9, 1e9, -1e9, -1e9]; for (const l of lists) for (let i = 0; i < l.length; i += 2) { b[0] = Math.min(b[0], l[i]); b[1] = Math.min(b[1], l[i + 1]); b[2] = Math.max(b[2], l[i]); b[3] = Math.max(b[3], l[i + 1]); } return b; };
const boxed = rings => ({rings, box: box(rings)});
/** The outline ready to draw: rings and lines as lists of points, each country with the box it fills. */
export function readMap(file){
  const arcs = file.arcs.map(a => unpack(a, file.step));
  const ring = ids => {
    const out = [];
    for (const id of ids) {
      const a = arcs[id < 0 ? ~id : id], n = a.length / 2;
      for (let k = out.length ? 1 : 0; k < n; k++) { const j = id < 0 ? n - 1 - k : k; out.push(a[2 * j], a[2 * j + 1]); }
    }
    return out;
  };
  return {
    land: file.land.map(c => ({name: c.n, at: flat(...c.at), ...boxed(c.r.map(ring))})),
    lakes: file.lakes.map(l => boxed([ring(l)])),
    coast: file.coast.map(i => boxed([arcs[i]])), border: file.border.map(i => boxed([arcs[i]])), inner: file.inner.map(i => boxed([arcs[i]])),
  };
}

// ---------- The pins ----------
/** The brands with a known head office, from data/brands.json. One without is left out. A row that holds several brands has an
 * office for each: the others are listed under their own names, with the row they belong to. */
export function pinsOf(B){
  const rows = new Map(B.tiers.flatMap(t => t.rows.map(r => [r[0], r])));
  return Object.entries(B.hq || {}).map(([name, q]) => {
    const row = rows.get(q && q.row || name);
    if (!row || !q.city || !q.country || !Number.isFinite(q.lat) || !Number.isFinite(q.lon)) return null;
    // The row's own office is its first brand's.
    const shared = !q.row && Object.values(B.hq).some(o => o && o.row === name);
    const [x, y] = flat(q.lon < MIDDLE - 180 ? q.lon + 360 : q.lon, q.lat);
    // [known, value, cred, cool, ...]: the last three of these are all 0 for a brand not rated yet, and it has no dot on the Brand map.
    const rated = (B.ratings && B.ratings[row[0]] || []).slice(1, 4).some(n => n > 0);
    const status = B.status && B.status[row[0]] || null, was = B.was && B.was[row[0]] || '';
    return {rated, status, was, name: shared ? name.split(/,\s*|\s+and\s+/)[0] : name, row: row[0], price: row[3] || '', city: q.city, place: q.city + '|' + q.country, region: q.region || '', country: q.country, where: q.city === q.country ? q.city : `${q.city}, ${q.country}`, note: q.note || '', exact: q.precise === 'address', lat: q.lat, lon: q.lon, x, y};
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'en', {sensitivity: 'base'}));
}
/** How large a mark is, in pixels from its middle: a dot for one brand, a disc with a number for more. */
export const radius = n => n < 2 ? 5.5 : Math.min(16.5, 8.6 + .5 * Math.sqrt(n));

/** Which pins share a mark. Marks never overlap: where two would, the larger takes the smaller in and stays where it was, on the
 * place most of its brands are. So a mark is always at a real address, and never at a middle point where nothing is. */
export function clusterer(pins){
  const spots = new Map();
  for (const p of pins) { const k = p.lat + ',' + p.lon, o = spots.get(k); if (o) o.push(p); else spots.set(k, [p]); }
  const start = [...spots.values()].map(list => ({x: list[0].x, y: list[0].y, list}));
  const held = new Map(), STEP = 5, GAP = 2, lands = new Map(); for (const p of pins) lands.set(p.country, (lands.get(p.country) || 0) + 1);
  const at = n => {
    if (held.has(n)) return held.get(n);
    const s = 2 ** (n / STEP);
    let marks = start.map(o => ({x: o.x, y: o.y, list: o.list, spots: [o], r: radius(o.list.length)}));
    for (let again = true; again;) {
      again = false;
      marks.sort((a, b) => b.list.length - a.list.length || (a.list[0].name < b.list[0].name ? -1 : 1));
      for (let i = 0; i < marks.length; i++) {
        const a = marks[i]; if (!a.list.length) continue;
        for (let j = i + 1; j < marks.length; j++) {
          const b = marks[j]; if (!b.list.length) continue;
          const dy = (b.y - a.y) * s, far = a.r + b.r + GAP;
          if (dy > far || dy < -far) continue;
          const dx = (b.x - a.x) * s;
          if (dx * dx + dy * dy >= far * far) continue;
          a.list = a.list.concat(b.list); a.spots = a.spots.concat(b.spots); a.r = radius(a.list.length); b.list = []; again = true;
        }
      }
      marks = marks.filter(m => m.list.length);
    }
    for (const m of marks) {
      // The town most of a mark's brands are in, which names it, and how many towns it stands for.
      const towns = new Map(); for (const p of m.list) towns.set(p.place, (towns.get(p.place) || 0) + 1);
      m.towns = towns.size; [m.place] = [...towns].sort((a, b) => b[1] - a[1])[0]; [m.town, m.land] = m.place.split('|');
      // Its name on the map: the town, or the country when the mark gathers up most of one.
      const own = m.list.filter(p => p.country === m.land).length, town = m.list.filter(p => p.place === m.place).length;
      m.label = town < m.list.length * .4 && own > m.list.length * .8 && own > lands.get(m.land) / 2 ? m.land : m.town;
    }
    held.set(n, marks);
    return marks;
  };
  // The marks at a scale. They are worked out in steps, each for the smallest scale it serves, so none overlap in between.
  const step = s => Math.floor(Math.log2(s) * STEP + 1e-6), marksAt = s => at(step(s));
  // The marks no zoom can split: brands at one address, or in one town center.
  let last = null;
  const deepest = p => { last = last || new Map(marksAt(NEAREST).flatMap(m => m.list.map(q => [q, m]))); return last.get(p); };
  /** Whether these brands stay under one mark however near the map goes. */
  marksAt.whole = list => { const d = deepest(list[0]); return list.every(p => deepest(p) === d); };
  /** The least scale at which these brands are split as far as they can be. */
  marksAt.split = list => {
    const parts = new Set(list.map(deepest)), last = step(NEAREST), least = step(40); let n = last;
    const apart = n => at(n).filter(m => m.list.some(p => parts.has(deepest(p)) && list.includes(p))).length >= parts.size;
    while (n > least && apart(n - 1)) n--;
    return n === last ? NEAREST : 2 ** (n / STEP);
  };
  return marksAt;
}

/** Where the pins of a mark that can't be split stand when it is opened: on a ring round it, half on each side, their heights evenly
 * apart so each has room for its name. Returns {r, at: [[dx, dy, side], ...]} for n pins, gap pixels apart. */
export function fan(n, gap){
  const left = Math.floor(n / 2), right = n - left, tall = (Math.max(left, right) - 1) * gap / 2, r = Math.max(44, tall + 16);
  const side = (count, sign) => Array.from({length: count}, (_, i) => { const dy = (i - (count - 1) / 2) * gap; return [sign * Math.sqrt(r * r - dy * dy), dy, sign]; });
  return {r, at: [...side(left, -1), ...side(right, 1)]};
}
