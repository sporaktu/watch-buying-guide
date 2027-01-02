#!/usr/bin/env node
// A watch taken apart (site/watch3d/kit/apart.js): are its parts the maker's own list, do they fit together, and is each of them there once, whichever
// way they are laid out? Plain node, no browser, a few seconds.
//
//   node tools/apart-check.mjs [--list]      --list prints each line of the maker's list with the part that stands for it, as a table
//
// It fails when
//   1. a line of the maker's list has no part, a part has no line, or the number of pieces is not the list's;
//   2. a part's shape is not closed, or a face lost some of itself when it was cut into triangles;
//   3. two parts of the assembled movement stand in one another by more than TOL (what touches by design may by a little more, and is named below);
//   4. the watch's own rotor weight, turned any way, comes nearer than AIR to what is under it;
//   5. a part has no name, is missing from a layout that should show it, is shown in one that should not, or is there twice;
//   6. two parts lie over one another on the table or when all is apart, or a part on the table is not on it.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), W = path.join(ROOT, 'site/watch3d');
const PITCH = 0.025, TOL = 0.05, AIR = 0.03;      // mm: between two lines of sight, how far parts may stand in one another, and the least air under the rotor

// The maker's list of components of each calibre that is taken apart: [number, pieces]. `without`: its lines that the version in the watch does not have.
const LISTS = {
  'farer-resolute-iii': {
    calibre: 'g101',
    lines: [['1', 1], ['2.1', 1], ['2.2', 1], ['2.3', 1], ['2.4', 1], ['2.5', 2], ['3.1', 1], ['3.2', 1], ['4', 1], ['5', 1], ['6.1', 1], ['6.2', 1], ['6.3', 1], ['6.4', 1], ['6.5', 1], ['6.6', 1], ['6.7', 5],
      ['7.1', 1], ['7.2', 1], ['7.3', 1], ['7.4', 1], ['8', 1], ['9', 1], ['10', 1], ['11', 1], ['12', 1], ['13', 1], ['14.1', 1], ['14.2', 1], ['15.1', 1], ['15.2', 1], ['16.1', 1], ['16.2', 1], ['16.3', 2],
      ['17.1', 1], ['17.2', 1], ['17.3', 1], ['17.4', 1], ['18', 7], ['19.1', 1], ['19.2.1', 1], ['19.2.2', 1], ['19.2.3', 1], ['19.2.4', 1], ['19.2.5', 1], ['20', 1], ['21.1', 1], ['21.2', 2], ['22.1', 1], ['22.2', 1],
      ['22.3', 1], ['24.1', 1], ['24.2', 5], ['25-2.1', 1], ['25-2.2', 1], ['26', 3], ['27.1', 1], ['27.2', 2], ['27.3', 2]],
    without: { 22.4: 'date', 22.5: 'date', 22.6: '24 hour hand', 22.7: '24 hour hand', 22.8: 'date', 22.9: 'date', 23: 'date' },
    // parts that press on one another or are in mesh, and may overlap by as much, mm
    touch: { '3.1+3.2': 0.1, '3.2+4': 0.1, '3.1+11': 0.1, '16.1+16.2': 0.1 },
    weight: '25-2.1', bearing: ['25-2.2', '26'],      // what turns over the movement, and what comes off with it
  },
  'farer-pembroke-iii': {
    calibre: 'sw221',
    lines: [['1', 1], ['1-1', 1], ['1-2', 2], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['10', 1], ['11', 1], ['12', 1], ['13', 1], ['14', 1], ['15', 1], ['16', 1], ['17', 1], ['18', 1], ['19', 1], ['20', 1],
      ['21', 1], ['22', 1], ['23', 1], ['24-1', 1], ['24-2', 1], ['24-3', 1], ['24-4', 1], ['24-5', 1], ['24-6', 1], ['25', 1], ['26', 1], ['27', 1], ['28', 1], ['29', 1], ['30', 1], ['31-1', 1], ['31-2', 1], ['32', 1], ['33', 1], ['34', 1],
      ['35', 1], ['36', 1], ['37', 1], ['38', 1], ['39', 1], ['40', 1], ['41', 1], ['42', 1], ['43', 1], ['44', 1], ['45', 1], ['46', 1], ['47', 1], ['100', 2], ['101', 7], ['102', 1], ['103', 1], ['104', 1], ['105', 2], ['106', 1], ['107', 1]],
    without: {}, touch: { '3+4': 0.1, '2+4': 0.1, '2+3': 0.1 }, weight: '31-1', bearing: ['31-2', '106'],
  },
  // Rolex publishes no list of parts: these are the ones photographs of two strip-downs show, with the screws counted there
  'datejust-41-126300': {
    calibre: '3235',
    lines: [['3230-201', 1], ['3230-204', 1], ['3230-205', 1], ['3230-250', 1], ['3235-0915', 1], ['3235-100', 1], ['3235-105', 1], ['3235-110', 1], ['3235-120', 1], ['3235-125', 1], ['3235-140', 1], ['3235-210', 1],
      ['3235-220', 1], ['3235-230', 1], ['3235-2557', 1], ['3235-260', 1], ['3235-305', 1], ['3235-310', 1], ['3235-311', 1], ['3235-330', 1], ['3235-340', 1], ['3235-360', 1], ['3235-410', 1], ['3235-421', 1],
      ['3235-432', 1], ['3235-450', 1], ['3235-540', 2], ['3235-570', 1], ['3235-614', 1], ['3235-95019', 1], ['auto-large', 1], ['auto-lower-bridge', 1], ['auto-small-gold', 1], ['balance-stop', 1],
      ['barrel-arbor', 1], ['barrel-cover', 1], ['black-pinion', 1], ['bridge-nut', 1], ['calendar-plate', 1], ['cannon-pinion', 1], ['click-arm', 1], ['click-plate', 1], ['cross-cam', 1], ['date-driver', 1],
      ['date-hook-spring', 1], ['date-lever', 1], ['date-plate-upper', 1], ['date-spring-long', 1], ['date-spring-plate', 1], ['hairspring', 1], ['hour-wheel', 1], ['keyless-cover', 1], ['pallet-bridge', 1],
      ['ring-gear', 1], ['rotor-nut', 1], ['screw-auto-lower', 3], ['screw-auto-upper', 2], ['screw-balance', 2], ['screw-barrel', 3], ['screw-calendar', 5], ['screw-centre', 2], ['screw-click', 2],
      ['screw-crown', 1], ['screw-date-large', 2], ['screw-date-small', 2], ['screw-datewheel', 1], ['screw-jumper', 1], ['screw-keyless', 2], ['screw-pallet', 2], ['screw-ratchet', 1], ['screw-train', 3],
      ['setting-idler', 1], ['small-gold', 1], ['star-black', 1], ['star-click', 1], ['star-grey', 1], ['winding-idler', 1], ['yellow-holed', 1], ['yoke', 1]],
    without: {}, touch: { '3230-201+3230-204': 0.1, '3230-201+3230-205': 0.1 }, weight: '3235-570', bearing: ['rotor-nut'],
    drives: ['auto-small-gold', 3.2],      // the wheel the rotor's own teeth are in mesh with, out to their tips, mm
  },
  'datejust-36-126233': 'datejust-41-126300',      // the same calibre, in the same way
  // Tudor publishes none either. Read on a strip-down of the MT5652, which has an hour hand of its own in place of the day: what only that one needs is left out, the day ring is put in
  'tudor-royal-gold': {
    calibre: 'mt5633',
    lines: [['auto-bridge', 1], ['auto-cover', 1], ['balance-bridge', 1], ['balance-wheel', 1], ['barrel-arbor', 1], ['barrel-bridge', 1], ['barrel-cover', 1], ['barrel-drum', 1], ['cannon-pinion', 1], ['centre-bridge', 1], ['centre-wheel', 1],
      ['click-spring', 1], ['crown-wheel', 1], ['date-bridge', 1], ['date-clips', 3], ['date-driver', 1], ['date-intermediate', 1], ['date-lever', 1], ['date-platform', 1], ['date-ring', 1], ['day-ring', 1], ['edge-lever-a', 1],
      ['edge-lever-b', 1], ['escape-wheel', 1], ['fork-spring', 1], ['hairspring', 1], ['height-nut', 1], ['hour-wheel', 1], ['keyless-cover', 1], ['long-pinions', 2], ['main-plate', 1], ['mainspring', 1], ['minute-wheel', 1],
      ['pallet-bridge', 1], ['pallet-fork', 1], ['ratchet', 1], ['reduction-1', 1], ['reduction-2', 1], ['reversers', 2], ['rotor', 1], ['rotor-screw', 1], ['screw-auto', 2], ['screw-balance', 2], ['screw-barrel', 3],
      ['screw-centre', 2], ['screw-click', 1], ['screw-clips', 3], ['screw-crown', 1], ['screw-date-bridge', 3], ['screw-date-driver', 1], ['screw-fork', 1], ['screw-keyless', 2], ['screw-pallet', 2], ['screw-platform', 2],
      ['screw-ratchet', 1], ['screw-train', 3], ['seconds-wheel', 1], ['setting-lever', 1], ['setting-wheel-large', 1], ['setting-wheel-minute', 1], ['setting-wheel-small', 1], ['shock-lower', 1], ['shock-upper', 1], ['stem', 1],
      ['stem-pinion', 1], ['stem-pinion-hub', 1], ['stud-holder', 1], ['third-wheel', 1], ['train-bridge', 1], ['wheel-bush', 1], ['winding-pinion-upright', 1]],
    without: {}, touch: { 'stem+stem-pinion': 0.1, 'stem+stem-pinion-hub': 0.1, 'stem-pinion-hub+wheel-bush': 0.15 }, weight: 'rotor', bearing: ['rotor-screw'], drives: ['reduction-1', 3.07],
  },
};

const faults = [], bad = (t) => faults.push(t), { makeRenderer } = await import('./bake/node-page.mjs');
const T = await import(path.join(W, 'vendor/three.module.js')), S = await import('./bake/shapes.js'), { solidsOf, placeOf } = await import(path.join(W, 'kit/solids.js')), { makeMaterials } = await import(path.join(W, 'kit/materials.js'));
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), key = (a, b) => `${a}+${b}`;

/** What of each line of sight along z lies inside a piece: for a grid cell, the heights at which the line goes in and comes out. */
function within(geometries, m) {
  const tris = [], v = V(), box = new T.Box3();
  for (const g of geometries) { const P = g.getAttribute('position'), I = g.index; for (let i = 0; i < I.count; i++) { v.fromBufferAttribute(P, I.getX(i)).applyMatrix4(m); box.expandByPoint(v); tris.push(v.x, v.y, v.z); } }
  const off = 0.000713, x0 = Math.floor(box.min.x / PITCH), y0 = Math.floor(box.min.y / PITCH), nx = Math.ceil(box.max.x / PITCH) - x0 + 1, ny = Math.ceil(box.max.y / PITCH) - y0 + 1;
  const many = new Uint32Array(nx * ny + 1), walk = (put) => {
    for (let t = 0; t < tris.length; t += 9) {
      const ax = tris[t] / PITCH - x0 - off, ay = tris[t + 1] / PITCH - y0 - off * 1.7, bx = tris[t + 3] / PITCH - x0 - off, by = tris[t + 4] / PITCH - y0 - off * 1.7, cx = tris[t + 6] / PITCH - x0 - off, cy = tris[t + 7] / PITCH - y0 - off * 1.7;
      const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(d) < 1e-12) continue;
      const lx = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), hx = Math.min(nx - 1, Math.floor(Math.max(ax, bx, cx))), ly = Math.max(0, Math.ceil(Math.min(ay, by, cy))), hy = Math.min(ny - 1, Math.floor(Math.max(ay, by, cy)));
      for (let j = ly; j <= hy; j++) for (let i = lx; i <= hx; i++) {
        const a = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / d, b = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / d; if (a < 0 || b < 0 || a + b > 1) continue;
        put(j * nx + i, tris[t + 2] + a * (tris[t + 5] - tris[t + 2]) + b * (tris[t + 8] - tris[t + 2]), d > 0 ? -1 : 1);
      }
    }
  };
  walk((c) => many[c + 1]++); for (let i = 0; i < nx * ny; i++) many[i + 1] += many[i];
  const z = new Float32Array(many[nx * ny]), s = new Int8Array(z.length), at = many.slice(); walk((c, h, w) => { const k = at[c]++; z[k] = h; s[k] = w; });
  // from the lowest up: a face that looks down lets the line in, one that looks up lets it out
  const from = new Uint32Array(nx * ny + 1), spans = []; let open = 0;
  for (let c = 0; c < nx * ny; c++) {
    from[c] = spans.length; const n = many[c + 1] - many[c]; if (!n) continue;
    const k = Array.from({ length: n }, (_, i) => many[c] + i).sort((a, b) => z[a] - z[b]); let deep = 0, start = 0;
    for (const i of k) { const was = deep; deep += s[i]; if (was <= 0 && deep > 0) start = z[i]; else if (was > 0 && deep <= 0 && z[i] - start > 1e-4) spans.push(start, z[i]); }
    if (deep) open++;
  }
  from[nx * ny] = spans.length; return { box, x0, y0, nx, ny, from, spans, open };
}
/** How far two pieces stand in one another: the side of the largest cube that fits in what they share, to a grid line; a graze along a wall, however high, counts as little as it is wide. */
const STEPS = [0.05, 0.075, 0.1, 0.15, 0.2, 0.3, 0.5, 1];
function clash(a, b, up = 0) {      // up: how much higher b is than where its spans say
  const x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x0 + a.nx, b.x0 + b.nx), y0 = Math.max(a.y0, b.y0), y1 = Math.min(a.y0 + a.ny, b.y0 + b.ny); if (x1 - x0 < 2 || y1 - y0 < 2) return null;
  const n = x1 - x0, sides = STEPS.map(() => [new Uint16Array(n + 1), new Uint16Array(n + 1)]); let worst = null;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y - a.y0) * a.nx + x - a.x0, j = (y - b.y0) * b.nx + x - b.x0, c = x - x0 + 1; let h = 0;
      for (let p = a.from[i]; p < a.from[i + 1]; p += 2) for (let q = b.from[j]; q < b.from[j + 1]; q += 2) h = Math.max(h, Math.min(a.spans[p + 1], b.spans[q + 1] + up) - Math.max(a.spans[p], b.spans[q] + up));
      STEPS.forEach((t, k) => { const [now, was] = sides[k]; now[c] = h >= t - 1e-6 ? 1 + Math.min(now[c - 1], was[c], was[c - 1]) : 0; const d = Math.min(h, (now[c] - 1) * PITCH); if (d > (worst ? worst.h : 0)) worst = { h: Math.min(d, (STEPS[k + 1] || 9) - 1e-6), x: x * PITCH, y: y * PITCH }; });
    }
    for (const s of sides) { s.reverse(); s[0].fill(0); }
  }
  return worst;
}

for (const [id, own] of Object.entries(LISTS)) {
  const L = typeof own === 'string' ? LISTS[own] : own;
  const { PARTS } = await import(path.join(W, 'calibres', `${L.calibre}.js`)), mine = new Map(PARTS.map((p) => [p.n, p])), t0 = performance.now();
  // ---- 1. the maker's list
  if (mine.size !== PARTS.length) bad(`${id}: a number is there twice in ${L.calibre}.js`);
  for (const [n, k] of L.lines) { const p = mine.get(n); if (!p) bad(`${id}: ${n} of the maker's list has no part`); else if (p.at.length !== k) bad(`${id}: ${n} ${p.name}: ${p.at.length} pieces, the maker's list has ${k}`); }
  for (const p of PARTS) if (!L.lines.some(([n]) => n === p.n)) bad(`${id}: ${p.n} ${p.name} is not in the maker's list`);
  for (const p of PARTS) for (const k of ['name', 'kit', 'side', 'step', 'form', 'height', 'place']) if (p[k] === undefined || p[k] === '') bad(`${id}: ${p.n} says nothing of its ${k}`);
  if (new Set(PARTS.map((p) => p.step)).size !== PARTS.length) bad(`${id}: two parts have the same turn in taking apart`);
  // ---- 2. and 3. their shapes, and whether they fit
  const pieces = [];
  for (const p of PARTS) {
    const { shapes, lost } = solidsOf(p); if (lost > 0.001) bad(`${id}: ${p.n} ${p.name} lost ${lost.toFixed(3)} mm² of its faces`);
    p.at.forEach((at, i) => { const w = within(Object.values(shapes), placeOf(at, p.axis)); pieces.push({ p, i, w }); if (w.open > 0.002 * w.nx * w.ny) bad(`${id}: ${p.n} ${p.name} is not closed (${w.open} of ${w.nx * w.ny} lines of sight end inside it)`); });
  }
  const close = [];
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
    const a = pieces[i], b = pieces[j]; if (Math.min(a.w.box.max.z, b.w.box.max.z) - Math.max(a.w.box.min.z, b.w.box.min.z) < TOL / 2) continue;
    const c = clash(a.w, b.w); if (!c || c.h < TOL / 2) continue;
    const may = Math.max(TOL, L.touch[key(a.p.n, b.p.n)] || L.touch[key(b.p.n, a.p.n)] || 0), line = `${a.p.n} ${a.p.name} and ${b.p.n} ${b.p.name}: ${c.h.toFixed(3)} mm at ${c.x.toFixed(2)}, ${c.y.toFixed(2)}`;
    close.push([c.h, line]); if (c.h > may) bad(`${id}: these stand in one another: ${line}`);
  }
  // ---- 4. to 6. the watch taken apart
  const mod = await import(path.join(W, 'watches', id, 'index.js')), built = await S.buildAt(mod, S.versionsOf(mod.about)[0], { makeMaterials, renderer: makeRenderer(), camera: new T.PerspectiveCamera(), frozen: true });
  for (const w of built.report.warnings || []) if (!/^dial: the (print|date scale)/.test(w)) bad(`${id}: ${w}`);      // node's canvases draw nothing, so the print cannot be read back
  const api = await built.apart.make((p) => import(path.join(W, 'kit', p)), async () => {}), camera = new T.PerspectiveCamera(); camera.position.set(0, 0, 150); built.apart.show(true);
  for (const i of api.items) if (!i.name) bad(`${id}: a part has no name`);
  if (new Set(api.items.map((i) => i.n || i.name)).size !== api.items.length) bad(`${id}: two parts have the same number or name`);
  for (const i of api.items) if (!/^Shape (from|estimated)/.test(i.sure || '') || /undefined/.test(i.sure)) bad(`${id}: the card of ${i.n || i.name} does not say how sure its shape is`);
  const ofCalibre = api.items.filter((i) => i.calibre), count = L.lines.reduce((s, [, k]) => s + k, 0);
  if (ofCalibre.length !== L.lines.length || ofCalibre.reduce((s, i) => s + i.pieces.length, 0) !== count) bad(`${id}: the layouts have ${ofCalibre.length} parts of the calibre in ${ofCalibre.reduce((s, i) => s + i.pieces.length, 0)} pieces, not ${L.lines.length} in ${count}`);
  const pose = (way, amount = 1) => { api.setWay(way, true); api.setAmount(amount); if (way === 'table') api.lay(1.2); built.tick(S.moment(), 0, camera); return api.pieces.filter((p) => p.shown); };
  for (const [way, want, lines] of [['exploded', api.items, 1], ['exploded', api.items, 2], ['exploded', api.items, 3], ['table', api.items], ['movement', ofCalibre]]) {
    if (lines) api.fold(lines, [0.85, 0.42, -0.5]);
    const shown = pose(way), set = new Set(shown.map((p) => p.item || p.it || p)), need = want.reduce((s, i) => s + i.pieces.length, 0), as = lines > 1 ? `exploded in ${lines} lines` : way;
    if (shown.length !== need) bad(`${id}: ${as} shows ${shown.length} pieces, not ${need}`); if (way !== 'movement' && set.size !== api.items.length) bad(`${id}: ${as} shows ${set.size} parts, not ${api.items.length}`);
    if (way === 'movement') continue;
    const B = shown.map((p) => [p.item, api.boxOf(p), p]), drawn = (k) => pieces.find((q) => q.p.n === B[k][0].n && q.i === B[k][2].i), went = (k) => B[k][2].node.position.z - B[k][2].home.p.z, line = (k) => api.lineOf(B[k][0]);
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (way === 'table' || B[i][0] !== B[j][0]) {
      const c = B[i][1].clone().intersect(B[j][1]); if (c.isEmpty() || Math.min(...c.getSize(V()).toArray()) <= 0.01) continue;
      // two parts of the movement side by side, one in the bay of another, or in lines beside one another: the shapes are looked at, not their boxes
      const a = drawn(i), b = drawn(j), by = line(i) && line(j) && line(i) !== line(j) && line(j).to.clone().sub(line(i).to);
      if (way === 'exploded' && by) { const d = by.length(), far = (k, s) => Math.max(...B[k][2].hull().map((v) => s * v.clone().applyMatrix4(B[k][2].node.matrix).dot(by) / d)); if (far(i, 1) < -far(j, -1)) continue; }
      if (way === 'exploded' && !by && a && b && a.p.side !== 2 && b.p.side !== 2 && !clash(a.w, b.w, went(i) - went(j))) continue;      // the calibre's own heights run the other way
      bad(`${id}: ${as}: ${B[i][0].name} and ${B[j][0].name} lie over one another`);
    }
    if (way === 'table') for (const [i, b] of B) if (Math.abs(b.min.z) > 0.02) bad(`${id}: ${i.name} is ${b.min.z.toFixed(2)} mm off the table`);
  }
  // the weight, turned all the way round: the lowest it comes at each distance from the middle, over the highest of what is under it there
  pose('movement'); const low = new Float32Array(260).fill(Infinity), high = new Float32Array(260).fill(-Infinity), v = V(); let least = Infinity, where = 0;
  for (const i of ofCalibre) if (!L.bearing.includes(i.n)) for (const p of i.pieces) {
    const turns = i.n === L.weight, from = L.drives?.[0] === i.n ? L.drives[1] * 20 : 0, put = (g, m) => { const P = g.getAttribute('position'), I = g.index, n = I ? I.count : P.count, q = [V(), V(), V()]; for (let k = 0; k < n; k += 3) { for (let c = 0; c < 3; c++) q[c].fromBufferAttribute(P, I ? I.getX(k + c) : k + c).applyMatrix4(m);
      for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) { v.copy(q[0]).multiplyScalar(1 - (a + b) / 6).addScaledVector(q[1], a / 6).addScaledVector(q[2], b / 6); const r = Math.min(259, Math.floor(Math.hypot(v.x, v.y) * 20)), h = -v.z; if (turns) low[r] = Math.min(low[r], h); else if (r >= from) high[r] = Math.max(high[r], h); } } };
    if (p.object) { p.object.updateWorldMatrix(true, true); p.object.traverse((o) => { if (o.isMesh) put(o.geometry, o.matrixWorld); }); } else for (const [g] of p.solids) put(g, p.at);
  }
  if (process.env.AIR) for (let r = +process.env.AIR * 20 - 12; r < +process.env.AIR * 20 + 16; r++) console.log((r / 20).toFixed(2), low[r].toFixed(2), high[r].toFixed(2));
  for (let r = 0; r < 260; r++) if (low[r] - high[r] < least) { least = low[r] - high[r]; where = r / 20; }
  if (!(least > AIR)) bad(`${id}: the rotor weight has ${least.toFixed(3)} mm of air at ${where.toFixed(1)} mm from its middle`);
  const words = { drawing: 'drawing', stated: 'stated', measured: 'measured', estimate: 'estimate' };
  if (process.argv.includes('--list')) {
    console.log(`| Maker's number | Part | Pieces | Outline | Height | Place |\n| --- | --- | --- | --- | --- | --- |`);
    for (const [n] of L.lines) { const p = mine.get(n); if (p) console.log(`| ${n} | ${p.name} | ${p.at.length} | ${words[p.form] || p.form} | ${words[p.height] || p.height} | ${words[p.place] || p.place} |`); }
    for (const [n, why] of Object.entries(L.without)) console.log(`| ${n} | not in this version (${why}) | | | | |`);
  }
  for (const [, l] of close.sort((a, b) => b[0] - a[0]).slice(0, 6)) console.log(`  closest: ${l}`);
  console.log(`${id}: ${PARTS.length} parts of the calibre in ${pieces.length} pieces and ${api.items.length - ofCalibre.length} of the watch, ${least.toFixed(2)} mm of air under the rotor weight; ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
for (const f of faults) console.error(f);
console.log(faults.length ? `apart check: ${faults.length} faults` : 'apart check: good'); process.exit(faults.length ? 1 : 0);
