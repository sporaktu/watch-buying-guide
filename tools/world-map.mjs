// Makes site/world/world.json, the small map of the whole world that the site draws.
// A border shared by two countries is stored once and both use it, so neighbours
// never leave gaps. Longitudes west of -169 have 360 added.
//
// Source: Natural Earth, public domain, https://www.naturalearthdata.com/
// Usage: node tools/world-map.mjs <folder with the Natural Earth geojson files>
// Needs: ne_50m_admin_0_countries and ne_50m_lakes (both .geojson).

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
function simplifyAll(rings, arcs, step, toleranceFor, notes) {
  const grid = arcs.map(a => toGrid(a.points, step));
  const factor = arcs.map(() => 1);
  const run = i => simplify(grid[i], step, p => toleranceFor(p[0] * step, p[1] * step, arcs[i]) * factor[i]);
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

// ---------- one map ----------

function build(name, { countries, lakes, step, tolerance, smallest, keepAll, lakeWanted }) {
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
  const done = simplifyAll(rings, arcs, step, tolerance, notes);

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
        const simple = simplifyAll(ring, own, step, tolerance, notes);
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
}

function save(name, json, what) {
  writeFileSync(join(output, `${name}.json`), json);
  console.log(`${name}.json: ${Buffer.byteLength(json)} bytes, ${gzipSync(json, { level: 9 }).length} gzipped, ${what}`);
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
