// Makes the map files the site draws, all in site/world/:
//   world.json    the whole world, small
//   near.json     outlines for zooming in
//   regions.json  first-level borders (states, provinces, cantons), region names and label points
//   cities.json   the well-known cities, for the world and continent views
//   places.json   further towns and cities, for closer views
// A border shared by two countries (or two regions) is stored once and both use
// it, so neighbours never leave gaps. Longitudes west of -169 have 360 added.
//
// Source: Natural Earth, public domain, https://www.naturalearthdata.com/
// Usage: node tools/world-map.mjs <folder with the Natural Earth geojson files>
// Needs: ne_50m_admin_0_countries, ne_50m_lakes, ne_10m_admin_0_countries,
// ne_10m_lakes, ne_10m_lakes_europe (the supplement with most Swiss lakes),
// ne_10m_admin_1_states_provinces, ne_10m_admin_1_label_points and
// ne_10m_populated_places (all .geojson). City names follow site/data/brands.json.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

if (!process.argv[2]) {
  console.error('usage: node tools/world-map.mjs <folder with the Natural Earth geojson files>');
  process.exit(1);
}
const input = resolve(process.argv[2]);
const output = resolve(dirname(fileURLToPath(import.meta.url)), '../site/world');
const read = name => JSON.parse(readFileSync(join(input, `${name}.geojson`), 'utf8')).features;

const CUT = -169;            // the map is cut here, not at 180
const SEAM = 180e6;          // the source's own cut, in millionths of a degree
const DENSE = 3;             // longest segment left on the curved page, in degrees
const RAD = Math.PI / 180;

// Places the simplified outlines must keep on the same side as the source does.
const ANCHORS = [
  [7.246, 47.137], [6.143, 46.204], [6.749, 47.056], [13.78, 50.85], [8.70, 48.89],
  [139.75, 35.68], [138.11, 36.04], [114.06, 22.54], [114.17, 22.32], [-75, 43],
  [12.55, 55.68], [103.82, 1.35], [174.76, -36.87], [-0.12, 51.5], [37.6, 55.75],
];

// ---------- where is a place, and how fine must it be ----------

const inBox = (x, y, [w, s, e, n]) => x >= w && x <= e && y >= s && y <= n;
const SWISS = [5.5, 45.5, 11, 48.2];
const FINEST = [SWISS, [113.5, 22.1, 114.6, 22.9]];
const JAPAN = [[129.3, 30, 146, 45.8], [122.9, 24, 131.5, 30]];
const FINE = [
  [5.8, 47.2, 15.1, 55.1],   // Germany
  ...JAPAN,
  [3, 43, 8.3, 50.2],        // eastern France
  [6.6, 44, 13.9, 47.1],     // northern Italy
  [9.5, 46.3, 17.2, 49.1],   // Austria
  [2.5, 49.4, 7.3, 53.6],    // Benelux
  [8, 54.5, 15.3, 57.8],     // Denmark
  [103.5, 1.1, 104.1, 1.5],  // Singapore
];
const MIDDLE = [
  [-11, 35.9, 26, 72], [-25, 63, -13, 67],        // western and northern Europe, Iceland
  [20, 34.5, 28.5, 41.5], [26, 43.5, 45, 72],     // Greece, eastern Europe
  [14, 35.7, 15, 36.1],                           // Malta
  [125.5, 33, 129.3, 38.7], [119.9, 21.8, 122.1, 25.4],  // South Korea, Taiwan
];
const COARSE = [
  [-125, 32.3, -104, 49.5], [-104, 29.3, -99, 49.5],  // USA lower 48
  [-99, 26, -94, 49.5], [-94, 24, -66, 49.5],
  [-133, 48, -90, 55], [-90, 41.5, -52, 55],      // southern Canada
  [112, -44, 154, -10], [166, -48, 179, -34],     // Australia, New Zealand
  [68, 6, 97.5, 35.7],                            // India
];
const CHINA_COAST = [[116, 22, 123, 41], [108, 18, 116, 24]];

const ELSEWHERE = 0.22;

const SOUTH_CHINA = [111, 21, 117, 24];

// The tolerance of the box a point is in.
function boxTolerance(x, y, coast) {
  if (FINEST.some(b => inBox(x, y, b))) return 0.0025;
  if (FINE.some(b => inBox(x, y, b))) return 0.006;
  if (inBox(x, y, SOUTH_CHINA)) return 0.008;
  if (MIDDLE.some(b => inBox(x, y, b))) return 0.015;
  if (COARSE.some(b => inBox(x, y, b))) return 0.03;
  if (coast && CHINA_COAST.some(b => inBox(x, y, b))) return 0.03;
  return ELSEWHERE;
}
// Outside a box the tolerance grows with the distance from it, so that the
// outline does not turn coarse all at once at its edge.
const GRADE = 0.01;          // degrees of tolerance per degree of distance
const GRADED = [
  ...FINEST.map(b => [b, 0.0025]), ...FINE.map(b => [b, 0.006]), [SOUTH_CHINA, 0.008],
  ...MIDDLE.map(b => [b, 0.015]), ...COARSE.map(b => [b, 0.03]),
];
function nearTolerance(x, y, coast) {
  let t = boxTolerance(x, y, coast);
  for (const [[w, s, e, n], value] of GRADED) {
    const away = Math.hypot(Math.max(w - x, 0, x - e) * Math.cos(y * RAD), Math.max(s - y, 0, y - n));
    t = Math.min(t, value + GRADE * away);
  }
  return t;
}

// The boxes above are drawn tight to save bytes, so the USA's lower 48 and the
// European countries also get a floor wherever their own outline runs.
const LOWER48 = [-125, 24, -66, 49.5];
const EUROPE = [-25, 34.5, 45, 72];
const USA_COAST = 0.015;
const GB_COAST = 0.008;
function floor(x, y, owner, european, coast) {
  // the coasts of the lower 48 and of Great Britain are drawn a little finer
  if (owner === 'USA' && inBox(x, y, LOWER48)) return coast ? USA_COAST : 0.03;
  if (owner === 'GBR' && coast && inBox(x, y, EUROPE)) return GB_COAST;
  if (european.has(owner) && inBox(x, y, EUROPE)) return 0.015;
  return Infinity;
}
function nearSmallest(x, y, owner, european) {
  const t = Math.min(boxTolerance(x, y, true), floor(x, y, owner, european));
  if (t === 0.0025) return 0.00003;
  if (JAPAN.some(b => inBox(x, y, b))) return 0.001;
  if (t === 0.006) return 0.0002;
  if (t === 0.008) return 0.0004;
  return t === ELSEWHERE ? 0.05 : 0.01;
}

// ---------- rings ----------

// Source ring to integers in millionths of a degree, without the closing point.
function clean(ring, shift) {
  const out = [];
  for (const [lon, lat] of ring) {
    let x = Math.round(lon * 1e6) + shift;
    if (Math.abs(x - SEAM) < 100) x = SEAM;
    const y = Math.round(lat * 1e6);
    const last = out[out.length - 1];
    if (!last || last[0] !== x || last[1] !== y) out.push([x, y]);
  }
  while (out.length > 1 && String(out[0]) === String(out[out.length - 1])) out.pop();
  return out;
}

function polygons(geometry) {
  const list = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return list.map(rings => {
    const mean = rings[0].reduce((sum, p) => sum + p[0], 0) / rings[0].length;
    const shift = mean < CUT ? 360e6 : 0;
    return rings.map(r => clean(r, shift)).filter(r => r.length >= 3);
  });
}

// Area in square degrees, longitude narrowed by cos(latitude).
function area(ring) {
  let sum = 0, lat = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    sum += (a[0] / 1e6) * (b[1] / 1e6) - (b[0] / 1e6) * (a[1] / 1e6);
    lat += a[1] / 1e6;
  }
  return Math.abs(sum / 2) * Math.cos(lat / ring.length * RAD);
}
const centre = ring => {
  let x = 0, y = 0;
  for (const p of ring) { x += p[0]; y += p[1]; }
  return [x / ring.length / 1e6, y / ring.length / 1e6];
};

const onSeam = (a, b) => a[0] === SEAM && b[0] === SEAM;

// Joins the two halves of a country that the source cut along 180: edges that
// both halves have along the cut cancel out, and the rest is walked into rings.
function mergeSeam(rings) {
  const touching = rings.filter(r => r.some((p, i) => onSeam(p, r[(i + 1) % r.length])));
  if (touching.length < 2) return rings;
  // the two halves do not always agree on a latitude to the last digit
  const lats = [];
  for (const p of touching.flat().filter(p => p[0] === SEAM).sort((a, b) => a[1] - b[1])) {
    const last = lats[lats.length - 1];
    if (last !== undefined && p[1] - last < 1000) p[1] = last; else lats.push(p[1]);
  }
  const edges = new Map();
  const add = (a, b) => {
    const ka = String(a), kb = String(b), key = ka < kb ? `${ka} ${kb}` : `${kb} ${ka}`;
    if (edges.has(key)) edges.delete(key); else edges.set(key, [a, b]);
  };
  for (const ring of touching) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      if (!onSeam(a, b)) return add(a, b);
      const between = lats.filter(y => y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1]));
      if (a[1] > b[1]) between.reverse();
      const chain = [a, ...between.map(y => [SEAM, y]), b];
      for (let k = 1; k < chain.length; k++) add(chain[k - 1], chain[k]);
    });
  }
  const links = new Map();
  for (const [key, [a, b]] of edges) {
    for (const p of [a, b]) {
      if (!links.has(String(p))) links.set(String(p), []);
      links.get(String(p)).push({ key, to: p === a ? b : a });
    }
  }
  const used = new Set();
  const merged = [];
  for (const [key, [start, second]] of edges) {
    if (used.has(key)) continue;
    used.add(key);
    const ring = [start];
    let at = second;
    while (String(at) !== String(start)) {
      ring.push(at);
      const next = links.get(String(at)).find(l => !used.has(l.key));
      if (!next) throw new Error(`open ring at the 180 cut near ${at}`);
      used.add(next.key);
      at = next.to;
    }
    merged.push(ring);
  }
  return [...rings.filter(r => !touching.includes(r)), ...merged];
}

// ---------- topology ----------

// Splits rings where neighbours part ways, so that a shared line is one arc.
// rings: [{ owner, points }] -> arcs: [{ points, owners }], ring.refs: [arc or ~arc]
function topology(rings) {
  const near = new Map();
  const junctions = new Set();
  for (const { points } of rings) {
    points.forEach((p, i) => {
      const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
      const key = String(p);
      const pair = [String(a), String(b)].sort().join(' ');
      if (!near.has(key)) near.set(key, pair);
      else if (near.get(key) !== pair) junctions.add(key);
      // where a ring joins or leaves the 180 cut
      if (onSeam(a, p) !== onSeam(p, b)) junctions.add(key);
    });
  }
  const arcs = [];
  const seen = new Map();
  const take = (points, owner) => {
    const forward = points.join(' '), backward = [...points].reverse().join(' ');
    let ref = seen.get(forward);
    if (ref === undefined && seen.has(backward)) ref = ~seen.get(backward);
    if (ref === undefined) {
      ref = arcs.length;
      seen.set(forward, ref);
      arcs.push({ points, owners: [] });
    }
    arcs[ref < 0 ? ~ref : ref].owners.push(owner);
    return ref;
  };
  for (const ring of rings) {
    const { points, owner } = ring;
    let cuts = points.map((p, i) => junctions.has(String(p)) ? i : -1).filter(i => i >= 0);
    if (!cuts.length) {
      // a free ring starts at its lowest point and runs one set way, so that an
      // enclave and the hole around it come out as the same arc
      let low = 0;
      points.forEach((p, i) => {
        if (p[0] < points[low][0] || (p[0] === points[low][0] && p[1] < points[low][1])) low = i;
      });
      cuts = [low];
    }
    ring.refs = cuts.map((from, n) => {
      const to = cuts[(n + 1) % cuts.length];
      const arc = [points[from]];
      let i = from;
      do { i = (i + 1) % points.length; arc.push(points[i]); } while (i !== to);
      return take(arc, owner);
    });
  }
  return arcs;
}

// ---------- simplifying ----------

function insidePolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

// Douglas-Peucker on grid points, with its own tolerance at every point. A
// stretch is also split while an anchor lies between it and the straight line.
function simplify(points, step, tolerance) {
  const n = points.length;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [];
  if (String(points[0]) === String(points[n - 1]) && n > 3) {
    let far = 0, best = -1;
    points.forEach((p, i) => {
      const d = (p[0] - points[0][0]) ** 2 + (p[1] - points[0][1]) ** 2;
      if (d > best) { best = d; far = i; }
    });
    keep[far] = 1;
    stack.push([0, far], [far, n - 1]);
  } else stack.push([0, n - 1]);
  while (stack.length) {
    const [i, j] = stack.pop();
    if (j - i < 2) continue;
    const a = points[i], b = points[j];
    const k = Math.cos((a[1] + b[1]) / 2 * step * RAD);
    const dx = (b[0] - a[0]) * k, dy = b[1] - a[1], length = dx * dx + dy * dy;
    let worst = -1, at = i + 1;
    for (let m = i + 1; m < j; m++) {
      const px = (points[m][0] - a[0]) * k, py = points[m][1] - a[1];
      const t = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0;
      const ratio = Math.hypot(px - t * dx, py - t * dy) * step / tolerance(points[m]);
      if (ratio > worst) { worst = ratio; at = m; }
    }
    let split = worst > 1;
    if (!split && worst > 0) {
      let part;
      split = ANCHORS.some(([lon, lat]) => {
        const x = (lon < CUT ? lon + 360 : lon) / step, y = lat / step;
        if (Math.abs(x - a[0]) > 5 / step || Math.abs(y - a[1]) > 5 / step) return false;
        part ??= points.slice(i, j + 1);
        return insidePolygon(x, y, part);
      });
    }
    if (split) {
      keep[at] = 1;
      stack.push([i, at], [at, j]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function toGrid(points, step) {
  const out = [];
  for (const [x, y] of points) {
    const p = [Math.round(x / 1e6 / step), Math.round(y / 1e6 / step)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  if (out.length === 1) out.push([...out[0]]);
  return out;
}

function ringPoints(refs, arcs) {
  const out = [];
  for (const ref of refs) {
    const points = ref < 0 ? [...arcs[~ref]].reverse() : arcs[ref];
    out.push(...points.slice(0, -1));
  }
  return out;
}

// At least three corners (four points once closed) that enclose something.
function sound(points) {
  if (new Set(points.map(String)).size < 3) return false;
  let sum = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    sum += a[0] * b[1] - b[0] * a[1];
  });
  return sum !== 0;
}

// Simplifies every arc once, then loosens the grip on any ring that collapsed.
// Rings marked `must` are kept whatever it takes; others may be given up.
function simplifyAll(rings, arcs, step, toleranceFor, notes, method = simplify) {
  const grid = arcs.map(a => toGrid(a.points, step));
  const factor = arcs.map(() => 1);
  const run = i => method(grid[i], step, p => toleranceFor(p[0] * step, p[1] * step, arcs[i]) * factor[i]);
  const done = arcs.map((_, i) => run(i));
  for (const ring of rings) {
    const ids = ring.refs.map(r => r < 0 ? ~r : r);
    for (let round = 0; round < 4 && !sound(ringPoints(ring.refs, done)); round++) {
      for (const i of ids) {
        factor[i] = round === 3 ? 0 : factor[i] / 4;
        done[i] = run(i);
      }
    }
    if (sound(ringPoints(ring.refs, done)) || !ring.must) continue;
    // smaller than the grid: give it the smallest shape the grid can hold
    notes.push(ring.owner);
    if (ids.length === 1) {
      const [x, y] = done[ids[0]][0];
      done[ids[0]] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]];
    } else {
      for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1]]) {
        const points = done[ids[0]];
        const [a, b] = points;
        const trial = [a, [a[0] + dx, a[1] + dy], b, ...points.slice(2)];
        done[ids[0]] = trial;
        if (sound(ringPoints(ring.refs, done))) break;
        done[ids[0]] = points;
      }
    }
  }
  return done;
}

function densify(points, step) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const k = Math.cos((a[1] + b[1]) / 2 * step * RAD);
    const parts = Math.ceil(Math.max(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0]) * k) * step / DENSE - 1e-9);
    for (let n = 1; n < parts; n++) {
      out.push([Math.round(a[0] + (b[0] - a[0]) * n / parts), Math.round(a[1] + (b[1] - a[1]) * n / parts)]);
    }
    out.push(b);
  }
  return out;
}

function encode(points) {
  let out = '', px = 0, py = 0;
  const put = value => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
  };
  for (const [x, y] of points) {
    put(x - px);
    put(y - py);
    px = x;
    py = y;
  }
  return out;
}

// ---------- simplifying the close-up map ----------

// Visvalingam: drops the point that makes the smallest triangle with its two
// neighbours, so long thin needles (the far ends of inlets) go first. A point
// stays once its triangle reaches three times the square of the tolerance there.
function thin(points, step, tolerance, pins) {
  const n = points.length;
  const prev = points.map((_, i) => i - 1), next = points.map((_, i) => i + 1);
  const gone = new Uint8Array(n), version = new Uint32Array(n);
  const least = String(points[0]) === String(points[n - 1]) ? 5 : 2;
  const heap = [];
  const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const push = item => {
    let i = heap.push(item) - 1;
    while (i && less(item, heap[(i - 1) >> 1])) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; }
    heap[i] = item;
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (let c = 1; c < heap.length; c = 2 * i + 1) {
        if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++;
        if (!less(heap[c], last)) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return top;
  };
  const rate = i => {
    const a = points[prev[i]], p = points[i], b = points[next[i]];
    const k = Math.cos(p[1] * step * RAD);
    const size = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (b[0] - a[0]) * (p[1] - a[1])) / 2 * k * step * step;
    const limit = 3 * tolerance(p) ** 2;
    const score = limit ? size / limit : Infinity;
    if (score < 1) push([score, i, ++version[i]]);
    else ++version[i];
  };
  for (let i = 1; i < n - 1; i++) rate(i);
  let left = n;
  while (heap.length && left > least) {
    const [, i, v] = pop();
    if (gone[i] || v !== version[i]) continue;
    const a = prev[i], b = next[i];
    const corners = [points[a], points[i], points[b]];
    const holds = ANCHORS.some(([lon, lat]) =>
      insidePolygon((lon < CUT ? lon + 360 : lon) / step, lat / step, corners));
    if (holds || pins?.has(String(points[i]))) continue;
    gone[i] = 1;
    left--;
    next[a] = b;
    prev[b] = a;
    if (a > 0) rate(a);
    if (b < n - 1) rate(b);
  }
  return points.filter((_, i) => !gone[i]);
}

// ---------- one map ----------

function build(name, { countries, lakes, pins, step, tolerance, smallest, keepAll, lakeWanted, method = simplify }) {
  const notes = [];
  const lands = new Map();
  for (const { properties: p, geometry } of countries) {
    if (p.ADM0_A3 === 'ATA') continue;
    if (!lands.has(p.ADM0_A3)) lands.set(p.ADM0_A3, { p, rings: [] });
    lands.get(p.ADM0_A3).rings.push(...polygons(geometry).flat());
  }
  for (const land of lands.values()) land.rings = mergeSeam(land.rings);

  // which points more than one country uses, to spare shared rings from dropping
  const users = new Map();
  for (const [code, { rings }] of lands) {
    for (const p of rings.flat()) {
      const key = String(p), first = users.get(key);
      if (first === undefined) users.set(key, code);
      else if (first !== code) users.set(key, null);
    }
  }

  const rings = [];
  for (const [code, { rings: own }] of lands) {
    const sizes = own.map(area);
    const largest = sizes.indexOf(Math.max(...sizes));
    own.forEach((points, i) => {
      const shared = points.filter(p => users.get(String(p)) === null).length > 1;
      const must = i === largest || keepAll.includes(code);
      if (!must && !shared && sizes[i] < smallest(...centre(points), code)) return;
      rings.push({ owner: code, points, must });
    });
  }
  const arcs = topology(rings);
  const done = simplifyAll(rings, arcs, step, tolerance, notes,
    (points, step, limit) => method(points, step, limit, pins));

  const kept = rings.filter(r => sound(ringPoints(r.refs, done)));
  const out = [];
  const add = points => {
    out.push(encode(densify(points, step)));
    return out.length - 1;
  };
  const index = new Map();
  const use = ref => {
    const i = ref < 0 ? ~ref : ref;
    if (!index.has(i)) index.set(i, add(done[i]));
    return ref < 0 ? ~index.get(i) : index.get(i);
  };
  const owners = arcs.map(() => []);
  for (const ring of kept) for (const r of ring.refs) owners[r < 0 ? ~r : r].push(ring.owner);

  const land = [...lands].map(([code, { p }]) => {
    const r = kept.filter(ring => ring.owner === code).map(ring => ring.refs.map(use));
    if (!r.length) throw new Error(`${name}: ${code} has no ring left`);
    const x = p.LABEL_X < CUT ? p.LABEL_X + 360 : p.LABEL_X;
    return { n: p.NAME, a: code, at: [Math.round(x * 10) / 10, Math.round(p.LABEL_Y * 10) / 10], r };
  });

  const coast = [], border = [];
  for (const [i, n] of index) {
    if (arcs[i].points.every(p => p[0] === SEAM)) continue;   // the source's cut: never stroked
    if (owners[i].length === 1) coast.push(n);
    else if (owners[i].length === 2 && owners[i][0] !== owners[i][1]) border.push(n);
    else throw new Error(`${name}: an arc is used by ${owners[i].join(', ')}`);
  }

  // lakes: every ring is its own closed arc
  const water = [];
  for (const { properties: p, geometry } of lakes) {
    for (const rings of polygons(geometry)) {
      if (!lakeWanted(p, rings[0])) continue;
      rings.forEach((points, i) => {
        if (i && area(points) < smallest(...centre(points))) return;
        const ring = [{ owner: p.name, points, must: i === 0 }];
        const own = topology(ring);
        // Swiss lakes are narrow and few points long, so hardly any are dropped
        const simple = simplifyAll(ring, own, step, (x, y, arc) =>
          step < 0.01 && inBox(x, y, SWISS) ? 0.001 : tolerance(x, y, arc), notes, method);
        if (!sound(ringPoints(ring[0].refs, simple))) return;
        water.push(ring[0].refs.map(r => r < 0 ? ~add(simple[~r]) : add(simple[r])));
      });
    }
  }

  const list = items => items.map(i => JSON.stringify(i)).join(',\n');
  const json = `{"step":${step},\n"arcs":[\n${list(out)}],\n"land":[\n${list(land)}],\n` +
    `"coast":${JSON.stringify(coast)},\n"border":${JSON.stringify(border)},\n` +
    `"lakes":${JSON.stringify(water)},\n"inner":[]}\n`;
  save(name, json, `${out.length} arcs, ${land.length} countries, ${water.length} lake rings`);
  if (notes.length) console.log(`  smaller than the grid, drawn at its smallest: ${[...new Set(notes)].join(', ')}`);
  // the points the drawn outlines have, on the grid
  return { land, vertices: new Set([...index.keys()].flatMap(i => done[i].map(String))) };
}

function save(name, json, what) {
  writeFileSync(join(output, `${name}.json`), json);
  console.log(`${name}.json: ${Buffer.byteLength(json)} bytes, ${gzipSync(json, { level: 9 }).length} gzipped, ${what}`);
}

// ---------- regions: the first level inside a country ----------

// The countries whose first-level units mean something to a reader. Left out:
// very small countries, those divided into tiny municipalities (SVN, LVA, MKD,
// MLT, AZE, MDA, UGA), and those whose units in the source have since been
// abolished (KEN, MAR, NPL).
const WITH_REGIONS = ('AFG AGO ALB ARE ARG ARM AUS AUT BDI BEL BEN BFA BGD BGR BIH BLR BLZ BOL BRA BTN BWA CAF CAN ' +
  'CHE CHL CHN CIV CMR COD COG COL CRI CUB CZE DEU DJI DNK DOM DZA ECU EGY ERI ESP EST ETH FIN FJI FRA GAB GBR GEO ' +
  'GHA GIN GNB GNQ GRC GTM GUY HND HRV HTI HUN IDN IND IRL IRN IRQ ISL ISR ITA JOR JPN KAZ KGZ KHM KOR LAO LBR LBY ' +
  'LKA LSO LTU MDG MEX MLI MMR MNG MOZ MRT MWI MYS NAM NER NGA NIC NLD NOR NZL OMN PAK PAN PER PHL PNG POL PRK PRT ' +
  'PRY ROU RUS RWA SAU SDN SDS SEN SLB SLE SLV SOM SRB SUR SVK SWE SYR TCD TGO THA TJK TKM TUN TUR TWN TZA UKR URY ' +
  'USA UZB VEN VNM YEM ZAF ZMB ZWE').split(' ');

// Where the source goes finer than a reader expects: the field (or table) that
// gives the larger region a unit is part of.
const table = text => Object.fromEntries(text.split(';').map(pair => pair.split('=')));
const HU_COUNTY = table('Érd=Pest;Gyôr=Győr-Moson-Sopron;Sopron=Győr-Moson-Sopron;Szombathely=Vas;Zalaegerszeg=Zala;' +
  'Nagykanizsa=Zala;Veszprém=Veszprém;Székesfehérvár=Fejér;Dunaújváros=Fejér;Tatabánya=Komárom-Esztergom;' +
  'Kaposvár=Somogy;Pécs=Baranya;Szekszárd=Tolna;Kecskemét=Bács-Kiskun;Szeged=Csongrád-Csanád;Hódmezôvásárhely=Csongrád-Csanád;' +
  'Békéscsaba=Békés;Debrecen=Hajdú-Bihar;Nyíregyháza=Szabolcs-Szatmár-Bereg;Miskolc=Borsod-Abaúj-Zemplén;Eger=Heves;' +
  'Salgótarján=Nógrád;Szolnok=Jász-Nagykun-Szolnok');
const FR = table('Bretagne=Brittany;Normandie=Normandy;Corse=Corsica;Guyane française=French Guiana');
const IT = table("Valle d'Aosta=Aosta Valley;Piemonte=Piedmont;Lombardia=Lombardy;Toscana=Tuscany;Sicily=Sicily;Sardegna=Sardinia");
const ES = table('Foral de Navarra=Navarre;País Vasco=Basque Country;Aragón=Aragon;Cataluña=Catalonia;' +
  'Andalucía=Andalusia;Castilla y León=Castile and León;Valenciana=Valencia;Canary Is.=Canary Islands;' +
  'Islas Baleares=Balearic Islands');
const PH = table('Autonomous Region in Muslim Mindanao (ARMM)=Muslim Mindanao;Davao (Region XI)=Davao;' +
  'Zamboanga Peninsula (Region IX)=Zamboanga Peninsula;MIMAROPA (Region IV-B)=Mimaropa;Dinagat Islands (Region XIII)=Caraga;' +
  'Northern Mindanao (Region X)=Northern Mindanao;SOCCSKSARGEN (Region XII)=Soccsksargen;Eastern Visayas (Region VIII)=Eastern Visayas;' +
  'Central Luzon (Region III)=Central Luzon;CALABARZON (Region IV-A)=Calabarzon;Bicol (Region V)=Bicol;' +
  'National Capital Region=Metro Manila;Ilocos (Region I)=Ilocos;Cagayan Valley (Region II)=Cagayan Valley;' +
  'Central Visayas (Region VII)=Central Visayas;Western Visayas (Region VI)=Western Visayas;' +
  'Cordillera Administrative Region (CAR)=Cordillera');
const DISSOLVE = {
  GBR: p => p.geonunit,
  FRA: p => FR[p.region] ?? p.region,
  ITA: p => IT[p.region] ?? p.region,
  ESP: p => ES[p.region] ?? p.region,
  PHL: p => PH[p.region],
  BIH: p => p.geonunit === 'Republic Srpska' ? 'Republika Srpska' : 'Federation of Bosnia and Herzegovina',
  BFA: p => p.region,
  GIN: p => p.region,
  LKA: p => LK[p.region],
  IRL: p => /Dublin|Fingal|Rathdown/.test(p.name) ? 'Dublin' : p.name.replace(/^(North|South) /, ''),
  HUN: p => p.type_en === 'Urban county' ? HU_COUNTY[p.name] : p.name_en,
};
// Units that are drawn but not named: outlying specks and buffer zones.
const unnamed = p => /Neutral Zone|UNDOF|Jervis Bay|Macquarie|Lord Howe/.test(`${p.name} ${p.note ?? ''}`) ||
  (p.adm0_a3 === 'NZL' && (!p.type_en || p.type_en === 'Special Island Authority')) ||
  (p.adm0_a3 === 'NLD' && p.type_en === 'Special Municipality') || p.type_en === 'Federal Dependency';

// Names as a map would print them.
// Names a map would print where the source has something else, keyed by the
// source's own name or its English one. An empty name leaves the region unnamed.
const RENAME = {
  IRL: table('Laoighis=Laois'),
  HRV: table('Primorje-Gorski=Primorje-Gorski Kotar'),
  BEL: table('Brussels Capital=Brussels'),
  CAF: table('Nana-Grébizi Economic=Nana-Grébizi'),
  CHE: table('Zürich=Zurich'),
  CHL: table('Magellan and the Chilean Antarctic=Magallanes'),
  CHN: table('Paracel Islands='),
  COL: table('Archipelago of Saint Andréws=San Andrés and Providencia'),
  CZE: table('Central Bohemian=Central Bohemia;South Bohemian=South Bohemia;South Moravian=South Moravia;Moravian-Silesian=Moravia-Silesia;Plzeň-=Plzeň'),
  DEU: table('Free Hanseatic Bremen=Bremen'),
  DNK: table('Hovedstaden=Capital Region'),
  GRC: table('Centre Macedonia=Central Macedonia;Thessalia=Thessaly;East Macedonia and Thrace=Eastern Macedonia and Thrace;West Greece=Western Greece'),
  BTN: table('Geylegphug=Sarpang'),
  EGY: table('Al Sharqia=Sharqia'),
  ISL: table('Austurland=Eastern;Capital=Capital Region'),
  KAZ: table('Nur-Sultan=Astana'),
  KHM: table('Kam=Kampong Speu'),
  MDG: table('Analanjirofo=Analanjirofo;Atsinanana=Atsinanana;Alaotra-Mangoro=Alaotra-Mangoro;Analamanga=Analamanga;Bongolava=Bongolava;Vakinankaratra=Vakinankaratra;Itasy=Itasy'),
  MEX: table('Distrito Federal=Mexico City;México=State of Mexico'),
  BRA: table('Distrito Federal=Federal District'),
  GUY: table('Essequibo Islands-West Demerara=Essequibo Islands-West Demerara'),
  MLI: table('Sikasso=Sikasso'),
  NOR: table('Bouvet Island='),
  PAN: table('Bocas del Toro=Bocas del Toro;Ngöbe Buglé=Ngäbe-Buglé;Emberá-Wounaan Comarca=Emberá-Wounaan'),
  PER: table('Cusco Departament=Cusco;Huanuco=Huánuco'),
  PNG: table('of Bougainville=Bougainville'),
  POL: table('Masovian=Masovia;Lower Silesian=Lower Silesia;Lesser Poland=Lesser Poland;Silesian=Silesia;Pomeranian=Pomerania;West Pomeranian=West Pomerania;Warmian-Masurian=Warmia-Masuria;Kuyavian-Pomeranian=Kuyavia-Pomerania;Podlaskie=Podlasie;Podkarpackie=Subcarpathia'),
  RUS: table('Gorno-Altay=Altai Republic;Altay=Altai Krai;Moskovskaya=Moscow Oblast;Jewish=Jewish Autonomous Oblast;Autonomous Republic of Crimea=Crimea'),
  SDN: table('West Soudan=West Darfur'),
  TJK: table('Leninabad=Sughd;Tadzhikistan Territories=Republican Subordination'),
  TWN: table('Taichung City=Taichung'),
  UKR: table('Odessa=Odesa'),
  USA: table('District of Columbia=District of Columbia'),
  VEN: table('Merida=Mérida;Tachira=Táchira;Capital=Capital District'),
  VNM: table('Đông Nam Bộ=Đồng Nai;Northeast Vietnam=Bắc Kạn;Red River Delta=Hưng Yên'),
  BDI: table('Bujumbura Mairie=Bujumbura'),
  DOM: table('Nacional=National District'),
  FRA: table("Provence-Alpes-Côte-d'Azur=Provence-Alpes-Côte d'Azur"),
};
// Sri Lanka's provinces come transliterated.
const LK = table('Basnāhira paḷāta=Western;Madhyama paḷāta=Central;Dakuṇu paḷāta=Southern;Uturu paḷāta=Northern;' +
  'Næ̆gĕnahira paḷāta=Eastern;Vayamba paḷāta=North Western;Uturumæ̆da paḷāta=North Central;Ūva paḷāta=Uva;' +
  'Sabaragamuva paḷāta=Sabaragamuwa');
const KEEP_FULL = /^(Mexico State|State of Mexico|Free State|Federal District|Capital District|Northern Territory|Autonomous)/;
function plainName(name) {
  if (KEEP_FULL.test(name)) return name;
  const out = name
    .replace(/^(Province|Canton|State|Prefecture|Governorate|Region|Department|Emirate|County|District|Voivodeship) (of )?/i, '')
    .replace(/ (Prefecture|Province|Canton|State|Governorate|Region|Department|County|District|Voivodeship|Oblast)$/i, '');
  return out.length > 1 && !/^(of|the) /i.test(out) && !/^(Northern|Southern|Eastern|Western|Central|North|South|East|West|Capital|Upper|Lower|Autonomous)$/i.test(out)
    ? out : name;
}

// Cancels the edges two units of a region share and walks the rest into rings.
function outlineOf(rings) {
  const edges = new Map();
  for (const ring of rings) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], ka = String(a), kb = String(b);
      const key = ka < kb ? `${ka} ${kb}` : `${kb} ${ka}`;
      if (edges.has(key)) edges.delete(key); else edges.set(key, [a, b]);
    });
  }
  const links = new Map();
  for (const [key, [a, b]] of edges) {
    for (const [p, to] of [[a, b], [b, a]]) {
      if (!links.has(String(p))) links.set(String(p), []);
      links.get(String(p)).push({ key, to });
    }
  }
  const used = new Set(), out = [];
  for (const [key, [start, second]] of edges) {
    if (used.has(key)) continue;
    used.add(key);
    const ring = [start];
    let at = second;
    while (String(at) !== String(start)) {
      ring.push(at);
      const next = links.get(String(at)).find(l => !used.has(l.key));
      if (!next) break;
      used.add(next.key);
      at = next.to;
    }
    if (ring.length > 2) out.push(ring);
  }
  return out;
}

const insideAll = (x, y, rings) => rings.reduce((inside, ring) => inside !== insidePolygon(x, y, ring), false);

// The point inside the largest ring that is furthest from any edge. A point
// given (in degrees) is kept instead unless it sits near an edge by comparison.
function widestPoint(rings, given) {
  const main = rings.reduce((a, b) => area(b) > area(a) ? b : a);
  const xs = main.map(p => p[0]), ys = main.map(p => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const k = Math.cos((box[1] + box[3]) / 2e6 * RAD);
  const near = rings.filter(r => r === main || insidePolygon(r[0][0], r[0][1], main)).map(r => {
    const every = Math.ceil(r.length / 3000);
    return r.filter((_, i) => i % every === 0);
  });
  const distance = (x, y) => {
    let best = Infinity;
    for (const ring of near) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const ax = (ring[j][0] - x) * k, ay = ring[j][1] - y, dx = (ring[i][0] - ring[j][0]) * k, dy = ring[i][1] - ring[j][1];
        const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
        best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
      }
    }
    return insideAll(x, y, near) ? best : -best;
  };
  const cell = (x, y, hx, hy) => {
    const d = distance(x, y);
    return { x, y, hx, hy, d, most: d + Math.hypot(hx * k, hy) };
  };
  const hx = (box[2] - box[0]) / 16, hy = (box[3] - box[1]) / 16;
  const queue = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) queue.push(cell(box[0] + (2 * i + 1) * hx, box[1] + (2 * j + 1) * hy, hx, hy));
  let best = queue.reduce((a, b) => b.d > a.d ? b : a);
  const enough = Math.max(box[2] - box[0], box[3] - box[1]) / 200;
  while (queue.length) {
    queue.sort((a, b) => a.most - b.most);
    const c = queue.pop();
    if (c.most <= best.d + enough) break;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const half = cell(c.x + sx * c.hx / 2, c.y + sy * c.hy / 2, c.hx / 2, c.hy / 2);
      if (half.d > best.d) best = half;
      queue.push(half);
    }
  }
  if (given && distance(given[0] * 1e6, given[1] * 1e6) >= 0.1 * best.d) return given;
  return [best.x / 1e6, best.y / 1e6];
}

const STEP = 0.002;
const SNAP = 0.05;           // furthest a line's end is moved to meet the outline, in degrees
const REACH = 0.25;          // furthest it is carried on to meet it, where the two sources differ more

// Region lines and names from the source, before simplifying, and the points the
// country outlines of near.json must keep so that the lines meet them.
function gatherRegions(states, labels, countries) {
  // the source has a label point for every part of a unit that is in pieces
  const labelAt = new Map();
  for (const { properties: p, geometry } of labels) {
    if (!labelAt.has(p.adm1_code)) labelAt.set(p.adm1_code, []);
    labelAt.get(p.adm1_code).push(geometry.coordinates);
  }
  const units = states.filter(f => WITH_REGIONS.includes(f.properties.adm0_a3)).map(({ properties: p, geometry }) => {
    const code = p.adm0_a3;
    const larger = DISSOLVE[code]?.(p);
    if (DISSOLVE[code] && !larger) throw new Error(`regions: no larger region for ${code} ${p.name}`);
    return {
      p, code, larger, key: `${code}|${larger ?? `${p.name}|${p.type_en}`}`,
      polygons: polygons(geometry),
    };
  });

  const parts = units.flatMap((u, i) => u.polygons.flat().map(points => ({ owner: i, points })));
  const outline = new Set();
  let lines = [];
  for (const { points, owners } of topology(parts)) {
    const [a, b] = owners.map(i => units[i]);
    if (!b || a.code !== b.code) {
      for (const p of points) outline.add(String(p));
    } else if (owners.length === 2 && a.key !== b.key && !points.every(p => p[0] === SEAM)) {
      lines.push({ code: a.code, points });
    }
  }

  // joins the pieces that meet nowhere but each other, away from the outline
  const ends = new Map();
  const at = (line, end) => `${line.code} ${end ? line.points[line.points.length - 1] : line.points[0]}`;
  const note = (line, end) => {
    const key = at(line, end);
    if (!ends.has(key)) ends.set(key, []);
    ends.get(key).push(line);
  };
  for (const line of lines) { note(line, 0); note(line, 1); }
  for (const [key, list] of ends) {
    if (list.length !== 2 || list[0] === list[1] || outline.has(key.slice(4))) continue;
    const [a, b] = list;
    const node = key.slice(4);
    const head = String(a.points[a.points.length - 1]) === node ? a.points : [...a.points].reverse();
    const tail = String(b.points[0]) === node ? b.points : [...b.points].reverse();
    a.points = [...head, ...tail.slice(1)];
    b.gone = true;
    for (const end of [0, 1]) {
      const other = ends.get(at(a, end));
      if (other?.includes(b)) other[other.indexOf(b)] = a;
    }
  }
  lines = lines.filter(line => !line.gone);

  // ends on the outline move to the nearest point of the country outline used by near.json
  const corners = new Map();
  for (const { properties: p, geometry } of countries) {
    if (!corners.has(p.ADM0_A3)) corners.set(p.ADM0_A3, new Map());
    const cells = corners.get(p.ADM0_A3);
    for (const q of polygons(geometry).flat(2)) {
      const key = `${Math.floor(q[0] / 1e5)},${Math.floor(q[1] / 1e5)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(q);
    }
  }
  const pins = new Set();
  const snap = { exact: 0, moved: 0, carried: 0, far: [] };
  for (const line of lines) {
    line.onOutline = [];
    for (const end of [0, 1]) {
      const p = line.points[end ? line.points.length - 1 : 0];
      if (!outline.has(String(p))) continue;
      const k = Math.cos(p[1] / 1e6 * RAD);
      let best = null, far = Infinity;
      for (let i = -5; i <= 5; i++) {
        for (let j = -3; j <= 3; j++) {
          for (const q of corners.get(line.code)?.get(`${Math.floor(p[0] / 1e5) + i},${Math.floor(p[1] / 1e5) + j}`) ?? []) {
            const d = Math.hypot((q[0] - p[0]) * k, q[1] - p[1]) / 1e6;
            if (d < far) { far = d; best = q; }
          }
        }
      }
      if (far > REACH) { snap.far.push(`${line.code} ${p[0] / 1e6},${p[1] / 1e6}`); continue; }
      if (process.env.ENDS && far > 0) console.error(JSON.stringify([line.code, p[0] / 1e6, p[1] / 1e6, best[0] / 1e6, best[1] / 1e6, far]));
      line.points = [...line.points];
      if (far > SNAP) {
        snap.carried++;
        if (end) line.points.push(best); else line.points.unshift(best);
      } else {
        if (far === 0) snap.exact++; else snap.moved++;
        line.points[end ? line.points.length - 1 : 0] = best;
      }
      const key = String(toGrid([best], STEP)[0]);
      pins.add(key);
      line.onOutline.push(key);
    }
  }
  console.log(`region line ends on the outline: ${snap.exact} exact, ${snap.moved} moved to it, ${snap.carried} carried on to it, ${snap.far.length} further than ${REACH} degrees`);
  if (snap.far.length) console.log(`  ${snap.far.join('; ')}`);
  return { units, lines, pins, labelAt };
}

function writeRegions({ units, lines, labelAt }, { land, vertices }, european) {
  const arcs = [], of = [];
  const unnamedList = [], placed = [];
  let lost = 0, total = 0;
  const country = new Map(land.map(l => [l.a, l.n]));
  for (const code of WITH_REGIONS) {
    if (!country.has(code)) throw new Error(`regions: ${code} is not in near.json`);
    const l = [];
    for (const line of lines.filter(x => x.code === code)) {
      // an island too small for near.json takes its lines with it
      if (line.onOutline.some(key => !vertices.has(key))) { lost++; continue; }
      const points = thin(toGrid(line.points, STEP), STEP, ([x, y]) => code === 'USA' ? 0.03 :
        Math.min(0.06, nearTolerance(x * STEP, y * STEP, false), floor(x * STEP, y * STEP, code, european, false)));
      if (points.length === 2 && String(points[0]) === String(points[1])) continue;
      l.push(arcs.length);
      arcs.push(encode(densify(points, STEP)));
    }
    const regions = new Map();
    for (const u of units.filter(x => x.code === code)) {
      if (unnamed(u.p)) { unnamedList.push(`${code} ${u.p.name}`); continue; }
      if (!regions.has(u.key)) regions.set(u.key, []);
      regions.get(u.key).push(u);
    }
    const r = [...regions.values()].map(list => {
      const [u] = list;
      const size = list.reduce((sum, x) => sum + x.polygons.reduce((s, [outer, ...holes]) =>
        s + (outer ? area(outer) - holes.reduce((h, ring) => h + area(ring), 0) : 0), 0), 0);
      let name = u.larger ? RENAME[code]?.[u.larger] ?? u.larger :
        RENAME[code]?.[u.p.name] ?? RENAME[code]?.[u.p.name_en] ?? plainName(u.p.name_en || u.p.name || '');
      // American maps print Japanese names without the long marks
      if (code === 'JPN') name = name.normalize('NFD').replace(/\u0304/g, '').normalize('NFC');
      if (!name) return null;
      const rings = list.flatMap(x => x.polygons.flat());
      // the source's own point on the largest part, else the widest point inside it
      let at = null;
      if (!u.larger && list.length === 1) {
        const main = u.polygons.reduce((a, b) => area(b[0]) > area(a[0]) ? b : a);
        at = (labelAt.get(u.p.adm1_code) ?? []).map(([x, y]) => [x < CUT ? x + 360 : x, y])
          .find(([x, y]) => insideAll(x * 1e6, y * 1e6, main));
      }
      const chosen = widestPoint(u.larger || list.length > 1 ? outlineOf(rings) : rings, at);
      if (!u.larger && list.length === 1 && chosen !== at) placed.push(`${code} ${name}`);
      at = chosen;
      return { size, row: [name, Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100, Math.max(0.01, Math.round(Math.sqrt(size) * 100) / 100)] };
    }).filter(Boolean).sort((a, b) => b.size - a.size)
      // a city that is its own region beside one of the same name: the city's label says it
      .filter((x, i, all) => all.findIndex(y => y.row[0] === x.row[0]) === i);
    const sizes = r.map(x => x.size).sort((a, b) => a - b);
    const median = (sizes[(sizes.length - 1) >> 1] + sizes[sizes.length >> 1]) / 2;
    total += r.length;
    of.push({ c: country.get(code), w: Math.round(Math.sqrt(median) * 100) / 100, l, r: r.map(x => x.row) });
  }
  of.sort((a, b) => a.c.localeCompare(b.c, 'en'));
  const list = items => items.map(i => JSON.stringify(i)).join(',\n');
  save('regions', `{"step":${STEP},\n"arcs":[\n${list(arcs)}],\n"of":[\n${list(of)}]}\n`,
    `${of.length} countries, ${arcs.length} lines, ${total} region names`);
  if (lost) console.log(`  ${lost} lines left out with islands too small to draw`);
  console.log(`  not named: ${unnamedList.join(', ')}`);
  console.log(`  source label point missing or near an edge, placed by the tool: ${placed.join(', ') || 'none'}`);
}

// ---------- cities and places ----------

const EVERYTHING = 'CHE DEU AUT LIE JPN GBR FRA ITA NLD BEL DNK'.split(' ');
const PLACE_ZOOM = 6.1;      // the rest of the world goes this far
const CITY_COUNT = 150;
// Capitals of the G20 and cities anybody would look for, whatever their zoom in the source.
const WANTED = ('Buenos Aires,Canberra,Brasília,Ottawa,Beijing,Paris,Berlin,New Delhi,Jakarta,Rome,Tokyo,Mexico City,Moscow,' +
  'Riyadh,Pretoria,Seoul,Ankara,London,Washington,Brussels,Addis Ababa,Cairo,Lagos,Nairobi,Johannesburg,Cape Town,' +
  'New York,Los Angeles,Chicago,San Francisco,Boston,Miami,Toronto,Montreal,Vancouver,São Paulo,Rio de Janeiro,Lima,' +
  'Bogota,Santiago,Madrid,Barcelona,Lisbon,Dublin,Amsterdam,Copenhagen,Oslo,Stockholm,Helsinki,Warsaw,Prague,Vienna,' +
  'Budapest,Athens,Istanbul,Kyiv,Zurich,Geneva,Munich,Milan,Frankfurt,Hamburg,Dubai,Mecca,Jerusalem,Tehran,Baghdad,' +
  'Mumbai,Delhi,Kolkata,Bengaluru,Chennai,Karachi,Dhaka,Bangkok,Singapore,Kuala Lumpur,Hong Kong,Shanghai,Shenzhen,' +
  'Guangzhou,Manila,Ho Chi Minh City,Hanoi,Taipei,Osaka,Sydney,Melbourne,Auckland,Honolulu,Havana,Caracas,Casablanca,' +
  'Algiers,Accra,Kinshasa,Dar es Salaam,Luanda,Dakar').split(',');
// Far-off stations and settlements the source shows early because nothing is near them.
const OUTPOSTS = /Station|Base$|^(Prudhoe Bay|Naujaat|Tiksi|Nome|Churchill|Prince Rupert|Valdivia|Magadan|Hotan|Surgut|Port Vila|Qiqihar|Baotou|Trujillo|Punta Arenas|Antofagasta|Fairbanks|Juneau|Whitehorse|Yellowknife|Tromsø|Cayenne|Darwin|Murmansk)$/;
// Where neither of the source's two names is the usual English one.
const SPELL = table('Zürich=Zurich;Sankt Gallen=St. Gallen;Luzern=Lucerne;Genève=Geneva;Köln=Cologne;München=Munich;' +
  'Kraków=Krakow;Nur-Sultan=Astana;Makkah=Mecca;Xian=Xi\'an;Ürümqi=Urumqi;Shenyeng=Shenyang;Bogota=Bogotá;' +
  'Washington,  D.C.=Washington;Washington, D.C.=Washington;New York City=New York;St.  Petersburg=St. Petersburg;Saint Petersburg=St. Petersburg');

const bare = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/^biel\/bienne$/, 'biel');
const km = (a, b) => 111.2 * Math.hypot((a.lon - b.lon) * Math.cos((a.lat + b.lat) / 2 * RAD), a.lat - b.lat);

function cityName({ NAME, NAME_EN, ADM0_A3 }) {
  const english = NAME_EN && !/[,(]|Municipality|District|Prefecture/.test(NAME_EN) &&
    !(NAME_EN === `${NAME} City` && !/^(Mexico|Kuwait|Panama|Guatemala)$/.test(NAME)) ? NAME_EN : NAME;
  const name = SPELL[english] ?? SPELL[NAME] ?? english;
  // American maps print Japanese names without the long marks
  return ADM0_A3 === 'JPN' ? name.normalize('NFD').replace(/\u0304/g, '').normalize('NFC') : name;
}

function writePlaces() {
  const hq = JSON.parse(readFileSync(join(output, '../data/brands.json'), 'utf8')).hq;
  const offices = Object.values(hq).filter(o => o && o.city);
  const all = read('ne_10m_populated_places').map(({ properties: p, geometry }) => ({
    name: cityName(p), ne: p, lon: geometry.coordinates[0], lat: geometry.coordinates[1],
    zoom: p.MIN_ZOOM, capital: p.ADM0CAP === 1 ? 1 : 0,
  })).filter(c => c.ne.ADM0_A3 !== 'ATA');
  all.sort((a, b) => a.zoom - b.zoom || a.ne.SCALERANK - b.ne.SCALERANK || b.ne.POP_MAX - a.ne.POP_MAX || a.name.localeCompare(b.name, 'en'));

  // the spelling of data/brands.json, for the same city
  const matched = new Set();
  for (const office of offices) {
    const there = { lon: office.lon, lat: office.lat };
    for (const c of all) {
      if ([c.name, c.ne.NAME, c.ne.NAME_EN].some(n => n && bare(n) === bare(office.city)) && km(c, there) < 20) {
        c.name = office.city;
        matched.add(office.city);
      }
    }
  }

  const kept = [];
  for (const c of all) if (!kept.some(k => k.name === c.name && km(k, c) < 10)) kept.push(c);

  const chosen = new Set();
  for (const name of WANTED) {
    // the most important place of that name
    const found = kept.find(c => bare(c.name) === bare(name));
    if (!found) throw new Error(`cities: ${name} is not in the source`);
    chosen.add(found);
  }
  for (const c of kept) {
    if (chosen.size >= CITY_COUNT) break;
    if (!OUTPOSTS.test(c.ne.NAME)) chosen.add(c);
  }
  const cities = kept.filter(c => chosen.has(c));
  const places = kept.filter(c => !chosen.has(c) && (c.zoom <= PLACE_ZOOM || EVERYTHING.includes(c.ne.ADM0_A3)));
  for (const [file, list, fine] of [['cities', cities, 100], ['places', places, 1000]]) {
    const rows = list.map(c => {
      const lon = c.lon < CUT ? c.lon + 360 : c.lon;
      return JSON.stringify([c.name, Math.round(lon * fine) / fine, Math.round(c.lat * fine) / fine, Math.round(c.zoom * 10) / 10, c.capital]);
    });
    save(file, `{"cities":[\n${rows.join(',\n')}]}\n`, `${rows.length} places`);
  }
  console.log(`cities of data/brands.json not in the source: ${[...new Set(offices.map(o => o.city))].filter(n => !matched.has(n)).join(', ')}`);
}

mkdirSync(output, { recursive: true });

build('world', {
  countries: read('ne_50m_admin_0_countries'),
  lakes: read('ne_50m_lakes'),
  step: 0.02,
  tolerance: () => 0.13,
  smallest: () => 0.1,
  keepAll: ['HKG', 'SGP', 'MLT', 'MUS', 'BHR'],
  lakeWanted: (p, ring) => area(ring) > 0.6,
});

const countries10 = read('ne_10m_admin_0_countries');
const european = new Set(['CYP', 'CYN', ...countries10.filter(f => f.properties.CONTINENT === 'Europe')
  .map(f => f.properties.ADM0_A3)]);

// Lakes near Switzerland that only the European supplement has.
const lakes10 = read('ne_10m_lakes');
const known = lakes10.flatMap(f => polygons(f.geometry).map(rings => rings[0]));
const swissLakes = read('ne_10m_lakes_europe').filter(({ geometry }) => geometry &&
  polygons(geometry).some(([outer]) => outer.some(q => inBox(q[0] / 1e6, q[1] / 1e6, SWISS)) &&
    !known.some(other => insidePolygon(...centre(outer).map(v => v * 1e6), other))));

const regions = gatherRegions(read('ne_10m_admin_1_states_provinces'), read('ne_10m_admin_1_label_points'), countries10);

const near = build('near', {
  countries: countries10,
  method: thin,
  lakes: [...lakes10, ...swissLakes],
  pins: regions.pins,
  step: 0.002,
  tolerance: (x, y, arc) => Math.min(nearTolerance(x, y, arc.owners.length === 1),
    ...arc.owners.map(owner => floor(x, y, owner, european, arc.owners.length === 1))),
  smallest: (x, y, owner) => nearSmallest(x, y, owner, european),
  keepAll: [],
  lakeWanted: (p, ring) =>
    ring.some(q => inBox(q[0] / 1e6, q[1] / 1e6, SWISS)) || /\bbiwa\b/i.test(p.name ?? '') || area(ring) > 0.1,
});

writeRegions(regions, near, european);
writePlaces();
