// The sums behind the Headquarters page (hq.js): the projection, the straightening of the map as it is zoomed, the map files,
// and which pins share a mark. Nothing here touches the page, so tools/embeds.mjs draws the share picture with it and
// tools/hq-check.mjs checks the pins against it.
//
// The world is drawn in the Equal Earth projection (Šavrič, Patterson and Jenny, 2018): countries keep their true relative
// sizes, and it looks like a wall map. Its price is that places far from the middle lean over, Japan most of all. So as the
// reader zooms in, the picture is straightened: one matrix undoes the lean and the squash at the middle of the window. The
// outlines and the pins go through the same matrix, so a pin is always where its place is on the drawn map.

const A1 = 1.340264, A2 = -.081106, A3 = .000893, A4 = .003796, M3 = Math.sqrt(3) / 2, RAD = Math.PI / 180;
export const MIDDLE = 11;      // the longitude down the middle: the cut at the far side then passes between Russia and Alaska
const slope = t => { const q = t * t, s = q * q * q; return A1 + 3 * A2 * q + s * (7 * A3 + 9 * A4 * q); };
const upTo = t => { const q = t * t, s = q * q * q; return t * (A1 + A2 * q + s * (A3 + A4 * q)); };
const across = f => { const t = Math.asin(M3 * Math.sin(f)); return Math.cos(t) / (M3 * slope(t)); };   // x for each radian east

/** A place on the flat map, in units of the Earth's radius, y down. */
export function flat(lon, lat){
  const f = lat * RAD, t = Math.asin(M3 * Math.sin(f));
  return [(lon - MIDDLE) * RAD * Math.cos(t) / (M3 * slope(t)), -upTo(t)];
}
/** The place at a point of the flat map: [longitude from the middle, latitude], in radians, never off the Earth. */
function unflat(x, y){
  let t = Math.max(-1, Math.min(1, -y / A1));
  for (let i = 0; i < 6; i++) t -= (upTo(t) + y) / slope(t);
  t = Math.max(-1.04, Math.min(1.04, t));
  const f = Math.asin(Math.max(-1, Math.min(1, Math.sin(t) / M3))), l = x * M3 * slope(t) / Math.cos(t);
  return [Math.max(-Math.PI, Math.min(Math.PI, l)), Math.max(-1.45, Math.min(1.45, f))];
}
// The edges of the drawn world, with a little room: Antarctica is left out.
const TOP = flat(MIDDLE, 84)[1], FOOT = flat(MIDDLE, -57)[1], SIDE = flat(MIDDLE + 180, 0)[0];
export const WORLD = {x0: -SIDE, x1: SIDE, y0: TOP, y1: FOOT};

// What undoes the projection's lean and squash at a point: [a, b, d] for x' = a x + b y, y' = d y. It keeps areas.
function upright(x, y){
  const [l, f] = unflat(x, y), h = 1e-4, c = Math.cos(f), k = across(f), lean = (across(f + h) - across(f - h)) / (2 * h) * l;
  const rise = (upTo(Math.asin(M3 * Math.sin(f + h))) - upTo(Math.asin(M3 * Math.sin(f - h)))) / (2 * h);
  return [c / k, lean * c / (k * rise), 1 / rise];
}
// How far it is straightened at a scale (pixels for each Earth radius): not at all for the world, wholly for a country.
const LOW = Math.log(500), HIGH = Math.log(1700);
const amount = s => { const t = Math.max(0, Math.min(1, (Math.log(s) - LOW) / (HIGH - LOW))); return t * t * (3 - 2 * t); };
const blend = (u, s) => { const t = amount(s); return [s * (1 + t * (u[0] - 1)), s * t * u[1], s * (1 + t * (u[2] - 1))]; };
/** The matrix the map is drawn with when (x, y) is in the middle of the window at scale s. */
export const matrix = (x, y, s) => blend(upright(x, y), s);
/** The scale at which one pixel is this many metres. */
export const scaleOf = metres => 6371000 / metres;
/** As close as the map goes: 1.2 m a pixel. The two nearest offices that are not at one address, 19 m apart, stand clear there. */
export const NEAREST = scaleOf(1.2);

/** Where the middle of the window must be for the point p to be drawn dx, dy pixels from it. from: a guess to start at. */
export function hold(p, dx, dy, s, from){
  let c = from;
  for (let i = 0; i < 5; i++) { const [a, b, d] = matrix(c[0], c[1], s), y = dy / d; c = [p[0] - (dx - b * y) / a, p[1] - y]; }
  return c;
}
/** The middle and scale that show all the points in a window of w by h pixels, no closer than most. */
export function frame(points, w, h, least, most){
  const mid = v => (Math.min(...v) + Math.max(...v)) / 2;
  let c = [mid(points.map(p => p[0])), mid(points.map(p => p[1]))], s = most;
  for (let i = 0; i < 40; i++) {
    const [a, b, d] = matrix(c[0], c[1], s), X = points.map(p => a * (p[0] - c[0]) + b * (p[1] - c[1])), Y = points.map(p => d * (p[1] - c[1]));
    const y = mid(Y) / d; c = [c[0] + (mid(X) - b * y) / a, c[1] + y];
    const over = Math.max((Math.max(...X) - Math.min(...X)) / w, (Math.max(...Y) - Math.min(...Y)) / h);
    if (over <= 1 && i > 1) break;
    if (over > 1) s /= Math.min(over, 1.5);
    if (s <= least) { s = least; break; }
  }
  return {x: c[0], y: c[1], s};
}

// ---------- The map files (site/world/, made by tools/world-map.mjs) ----------
/** An arc's points on the flat map, as [x, y, x, y ...]. */
function unpack(text, step){
  const out = []; let i = 0, x = 0, y = 0;
  const next = () => { let v = 0, by = 0, c; do { c = text.charCodeAt(i++) - 63; v |= (c & 31) << by; by += 5; } while (c >= 32); return v & 1 ? ~(v >> 1) : v >> 1; };
  while (i < text.length) { x += next(); y += next(); out.push(...flat(x * step, y * step)); }
  return out;
}
const box = lists => { const b = [1e9, 1e9, -1e9, -1e9]; for (const l of lists) for (let i = 0; i < l.length; i += 2) { b[0] = Math.min(b[0], l[i]); b[1] = Math.min(b[1], l[i + 1]); b[2] = Math.max(b[2], l[i]); b[3] = Math.max(b[3], l[i + 1]); } return b; };
const boxed = rings => ({rings, box: box(rings)});
/** A map file ready to draw: rings and lines as lists of points, each country with the box it fills. */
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

/** The lines and names of states, cantons, provinces and the like, by country. across: how wide a usual one is, in flat units. */
export function readRegions(file){
  const arcs = file.arcs.map(a => unpack(a, file.step));
  return file.of.map(c => ({across: c.w * RAD, lines: c.l.map(i => boxed([arcs[i]])), names: c.r.map(([name, lon, lat, w]) => { const [x, y] = flat(lon, lat); return {name: name.toUpperCase().split('').join('\u200a'), x, y, across: w * RAD}; })}));
}
/** Well-known cities, the most important first. from: the scale each is named at. The file counts in web map zooms. */
export const readCities = file => file.cities.map(([name, lon, lat, zoom]) => { const [x, y] = flat(lon, lat); return {name, x, y, from: 256 / (2 * Math.PI) * 2 ** zoom}; });
/** The street-scale cells around the offices, from OpenStreetMap: a cell without a shore is all land. Each is worked out when first drawn. */
export function readStreets(file){
  const {size, step} = file;
  const read = ([i, j], texts) => (texts || []).map(text => {
    const out = []; let k = 0, x = 0, y = 0;
    const next = () => { let v = 0, by = 0, c; do { c = text.charCodeAt(k++) - 63; v |= (c & 31) << by; by += 5; } while (c >= 32); return v & 1 ? ~(v >> 1) : v >> 1; };
    while (k < text.length) { x += next(); y += next(); out.push(...flat(i * size + x * step, j * size + y * step)); }
    return out;
  });
  return file.cells.map(c => {
    const [i, j] = c.at, w = i * size, s = j * size, edge = [...flat(w, s), ...flat(w + size, s), ...flat(w + size, s + size), ...flat(w, s + size)]; let held;
    return {box: box([edge]), edge, get parts(){ return held || (held = Object.fromEntries(['sea', 'water', 'shore', 'border', 'region'].map(n => [n, read(c.at, c[n])]))); }};
  });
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
  const start = [...spots.values()].map(list => ({x: list[0].x, y: list[0].y, u: upright(list[0].x, list[0].y), list}));
  const held = new Map(), STEP = 5, GAP = 2, lands = new Map(); for (const p of pins) lands.set(p.country, (lands.get(p.country) || 0) + 1);
  const at = n => {
    if (held.has(n)) return held.get(n);
    const s = 2 ** (n / STEP);
    let marks = start.map(o => ({x: o.x, y: o.y, m: blend(o.u, s), list: o.list, spots: [o], r: radius(o.list.length)}));
    for (let again = true; again;) {
      again = false;
      marks.sort((a, b) => b.list.length - a.list.length || (a.list[0].name < b.list[0].name ? -1 : 1));
      for (let i = 0; i < marks.length; i++) {
        const a = marks[i]; if (!a.list.length) continue;
        for (let j = i + 1; j < marks.length; j++) {
          const b = marks[j]; if (!b.list.length) continue;
          const y = b.y - a.y, dy = a.m[2] * y, far = a.r + b.r + GAP;
          if (dy > far || dy < -far) continue;
          const dx = a.m[0] * (b.x - a.x) + a.m[1] * y;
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
    const parts = new Set(list.map(deepest)), last = step(NEAREST), least = step(200); let n = last;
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
