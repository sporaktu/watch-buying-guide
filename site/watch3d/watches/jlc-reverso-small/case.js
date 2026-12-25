// The case that turns over: a body with a hardly arched front and back and round shoulders, three gadroons running all round it at each end, the
// window with its sandblasted slope, the plain polished back, and the flat end faces with their sprung ball, two holes and the stud it turns on.
// The outside is one section (dims.js) swept along the length, each point let in by the gadroons' own profile, so every reflection has a true normal.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, rng } from '../../kit/geo.js';
import { D as DIMS, sectionZ } from './dims.js';
import { lifted } from './finish.js';

const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n));

// Read off the front of the Q2608442 (89.9 px a mm) and its crown side (60.6 px a mm in the crown's plane)
const FLAT = DIMS.flatX;            // the broad flat's edge: where the front's mirror begins to turn dark, and the back's thin black line runs
const FRAME_CORNER = 0.12;         // the window's outer corners are nearly sharp, 10 px; its inner ones a little rounder, below
// a round seat is let into the flank under the crown: its radius (2.34 by the front, 2.49 by the side), how far it runs either side of the seam (side: its
// arc breaks off there), and its depth at the seam (front: a hair of daylight at x = 10.24 parts it from the crown)
const RECESS_R = 2.42, RECESS_Z = 1.65, RECESS_DEEP = 0.45;
export const GLASS_CORNER = DIMS.glassCorner;   // the slope's inner corners: 35 px of an enlargement of 168 px a mm
// [E] how the edges are broken, each about as wide as its bright line on the front picture
const BREAK = 0.06, RIDGE_ROUND = 0.09, END_BREAK = 0.05, LIP = 0.05, LIP_DROP = 0.1;
const HOLE_DEEP = 0.7, STUD_OUT = 0.35;  // the stud runs this far past the face: 0.3 into the end wall's groove
/** [E] The crystal's top at x. It is arched across the watch as the front is, from D.glassTop in the middle to D.glassEdge at 3 and 9. The slope's foot lies FOOT under it all round. */
export const crystalZ = (x) => DIMS.glassTop - (DIMS.glassTop - DIMS.glassEdge) * Math.min(1, (x / DIMS.glassX) ** 2);
const FOOT = 0.05;

/** A mesh from pieces with their own normals. A triangle is always wound to face the way its normals point, so nothing can be inside out. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  get triangles() { return this.I.length / 3; }
  point(p, n, uv = [0, 0], shade = 1) {
    const l = Math.hypot(...n) || 1;
    this.P.push(...p); this.N.push(n[0] / l, n[1] / l, n[2] / l); this.U.push(...uv); this.C.push(shade, shade, shade);
    return this.P.length / 3 - 1;
  }
  tri(a, b, c) {
    if (a === b || b === c || a === c) return;
    const p = this.P, n = this.N, v = (i, k) => p[3 * i + k], u = [0, 1, 2].map((k) => v(b, k) - v(a, k)), w = [0, 1, 2].map((k) => v(c, k) - v(a, k));
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...x) < 1e-9) return;
    const way = [0, 1, 2].reduce((s, k) => s + x[k] * (n[3 * a + k] + n[3 * b + k] + n[3 * c + k]), 0);
    if (way > 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }
  /** rows x cols points: at(i, j) gives { p, n, uv?, shade? }, or null where there is no surface. */
  grid(rows, cols, at, { closed = false } = {}) {
    const id = [];
    for (let i = 0; i < rows; i++) { id[i] = []; for (let j = 0; j < cols; j++) { const q = at(i, j); id[i][j] = q ? this.point(q.p, q.n, q.uv, q.shade) : -1; } }
    for (let i = 0; i + 1 < rows; i++) for (let j = 0; j < cols - (closed ? 0 : 1); j++) {
      const k = (j + 1) % cols, a = id[i][j], b = id[i + 1][j], c = id[i + 1][k], d = id[i][k];
      if (Math.min(a, b, c, d) < 0) continue;
      this.tri(a, b, c); this.tri(a, c, d);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    set('position', this.P, 3); set('normal', this.N, 3); set('uv', this.U, 2); set('color', this.C, 3); g.setIndex(this.I);
    return g;
  }
}

/** The front's outline from the middle to the seam: { x, z, nx, nz } by length, the normals' turn evened out so that no reflection jumps where two rows of the table meet; ox, oz: the way it is let in. */
function outline(D) {
  const fine = [], N = 3000;
  let l = 0;
  for (let i = 0; i <= N; i++) { const x = D.halfW * Math.sin((i / N) * Math.PI / 2), z = sectionZ(x); if (i) l += Math.hypot(x - fine[i - 1].x, z - fine[i - 1].z); fine.push({ x, z, l }); }
  const M = 1400, even = [];
  for (let k = 0, i = 0; k <= M; k++) { const s = l * k / M; while (i < N - 1 && fine[i + 1].l < s) i++; const a = fine[i], b = fine[i + 1], t = clamp((s - a.l) / (b.l - a.l || 1)); even.push({ s, x: mix(a.x, b.x, t), z: mix(a.z, b.z, t) }); }
  const raw = even.map((_, i) => { const a = even[Math.max(0, i - 1)], b = even[Math.min(M, i + 1)]; return Math.atan2(b.x - a.x, a.z - b.z); });      // of the normal, from +X towards +Z
  const w = Math.round(0.28 / (l / M));
  even.forEach((q, i) => {
    let sum = 0, of = 0;
    for (let k = -w; k <= w; k++) { const j = i + k, g = (1 + Math.cos(Math.PI * k / (w + 1))) / 2; sum += g * (j < 0 ? Math.PI - raw[-j] : raw[Math.min(M, j)]); of += g; }
    const a = sum / of, flat = a * clamp(q.z / 0.6) ** 0.7;      // at the seam the gadroons are let in level, so that both halves meet there
    q.nx = Math.cos(a); q.nz = Math.sin(a); q.ox = Math.cos(flat); q.oz = Math.sin(flat);
  });
  const by = (key, down) => (v) => { let a = 0, b = M; while (b - a > 1) { const m = (a + b) >> 1; if (down ? even[m][key] > v : even[m][key] < v) a = m; else b = m; } const A = even[a], B = even[b], t = clamp((v - A[key]) / (B[key] - A[key] || 1)), q = {}; for (const k of Object.keys(A)) q[k] = mix(A[k], B[k], t); return q; };
  return { length: l, atS: by('s'), atX: by('x'), atZ: by('z', true) };
}

/** The gadroons' profile along the length, outwards: runs of [y, how deep, ny, n outwards, shade]. on: 'metal' or 'blast'. */
function gadroons(D) {
  const deep = D.grooveDeep, runs = [], B = D.bodyY, shade = (d) => mix(1, 0.3, clamp((d - 0.05) / (deep - 0.05)) ** 0.8);
  runs.push({ on: 'metal', at: span(0, 90, 5).map((a) => { const s = Math.sin(a * DEG), c = Math.cos(a * DEG); return [B - BREAK + BREAK * s, BREAK * (1 - c), s, c, 1]; }) });
  const wall = (y, d, side) => runs.push({ on: 'metal', at: span(0, 1, 2).map((t) => { const q = mix(d, deep, t); return [y, q, side, 0, shade(q)]; }) });
  wall(B, BREAK, 1);
  let from = B, end = 0;
  D.ridges.forEach(([y0, y1], k) => {
    const a = from, last = k === D.ridges.length - 1;
    runs.push({ on: 'blast', at: [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((t) => [mix(a, y0, t), deep, 0, 1, mix(0.38, 0.72, Math.sin(Math.PI * t) ** 0.7)]) });
    // its top: one flat arc, rounded over at both edges
    const r1 = RIDGE_ROUND, r2 = last ? END_BREAK : RIDGE_ROUND, yc = (y0 + y1) / 2, f1 = 13 * DEG, R = (yc - y0 - r1) / Math.sin(f1) + r1, f2 = Math.asin((y1 - r2 - yc) / (R - r2));
    const c1 = R - (R - r1) * Math.cos(f1), c2 = R - (R - r2) * Math.cos(f2), at = [];
    for (const f of span(-Math.PI / 2, -f1, 5)) at.push([y0 + r1 + r1 * Math.sin(f), c1 - r1 * Math.cos(f), Math.sin(f), Math.cos(f), 1]);
    for (const f of span(-f1, f2, 4).slice(1)) at.push([yc + R * Math.sin(f), R - R * Math.cos(f), Math.sin(f), Math.cos(f), 1]);
    for (const f of span(f2, Math.PI / 2, 5).slice(1)) at.push([y1 - r2 + r2 * Math.sin(f), c2 - r2 * Math.cos(f), Math.sin(f), Math.cos(f), 1]);
    wall(y0, c1, -1);
    runs.push({ on: 'metal', at });
    if (last) end = c2; else wall(y1, c2, 1);
    from = y1;
  });
  return { runs, end };
}

/** The sandblasting: fine random dents a fiftieth of a millimetre wide (89.9 px a mm on the maker's front), 5.2 mm to a tile, as a normal map, and the
 *  bright and dark specks they make as a colour map. */
function grain() {
  const n = 256, r = rng(2608442), h = Float32Array.from({ length: n * n }, () => r()), at = (i, j) => h[((j + n) % n) * n + (i + n) % n], d = new Uint8Array(n * n * 4), c = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (at(i - 1, j) - at(i + 1, j)) * 0.42, y = (at(i, j - 1) - at(i, j + 1)) * 0.42, l = Math.hypot(x, y, 1), k = (j * n + i) * 4, v = Math.round(186 + 69 * (0.7 * at(i, j) + 0.3 * at(i + 1, j)));
    d.set([Math.round((x / l * 0.5 + 0.5) * 255), Math.round((y / l * 0.5 + 0.5) * 255), Math.round((1 / l * 0.5 + 0.5) * 255), 255], k); c.set([v, v, v, 255], k);
  }
  return [d, c].map((data, q) => {
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); if (q) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  });
}
const GRAIN = 5.2;

/** A rounded rectangle, anticlockwise from the middle of 3 o'clock: [x, y, nx, ny]. xs: where its long sides carry points, as shares of the straight part. */
export function frame(X, Y, r, xs, steps = 6) {
  const out = [], corner = (sx, sy, a0) => span(a0, a0 + 90, steps).forEach((a) => out.push([sx * (X - r) + r * Math.cos(a * DEG), sy * (Y - r) + r * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)]));
  corner(1, 1, 0); for (const t of [...xs].reverse()) out.push([t * (X - r), Y, 0, 1]);
  corner(-1, 1, 90); corner(-1, -1, 180); for (const t of xs) out.push([t * (X - r), -Y, 0, -1]);
  corner(1, -1, 270);
  return out;
}

export async function buildCase({ F, D, report }) {
  const group = new THREE.Group(); group.name = 'case';
  const flat = new Skin(), metal = new Skin(), blast = new Skin(), ends = new Skin(), dark = new Skin(), steel = new Skin();
  const O = outline(D), G = gadroons(D), SIGNS = [1, -1], half = D.seamW / 2, sF = O.atX(FLAT).s, sR = O.atZ(RECESS_Z).s, sE = O.atZ(half).s, zR = RECESS_Z;
  // the outline's points: few over the flat, dense over the shoulder
  const inX = D.frameX - FRAME_CORNER, share = [0.25, 0.5, 0.75, 0.88], flatX = [0, ...share.map((t) => t * inX), inX, D.frameX, FLAT];
  const flats = flatX.map((x) => O.atX(x)), round = [...span(sF, sR, 17), ...span(sR, sE, 8).slice(1)].map((s) => O.atS(s)), ring = [...flats, ...round.slice(1)];
  const seat = round.findIndex((q) => Math.abs(q.s - sR) < 1e-6);
  const uvOf = (q, y) => [q.s / GRAIN, y / GRAIN], place = (q, d, sx, y, sz) => [sx * (q.x - q.ox * d), y, sz * (q.z - q.oz * d)];

  // --- both ends' gadroons, all round
  for (const sx of SIGNS) for (const sy of SIGNS) for (const sz of SIGNS) {
    for (const { on, at } of G.runs) (on === 'blast' ? blast : metal).grid(ring.length, at.length, (i, j) => {
      const q = ring[i], [y, d, ny, no, shade] = at[j];
      return { p: place(q, d, sx, sy * y, sz), n: [sx * q.nx * no, sy * ny, sz * q.nz * no], uv: uvOf(q, y), shade };
    });
  }
  // --- the body: the shoulders, with the crown's round seat cut into the one at 3
  const Y = D.bodyY - BREAK, seatY = (z) => Math.sqrt(RECESS_R ** 2 - z * z);
  const on = (q, y, sx, sz) => ({ p: place(q, 0, sx, y, sz), n: [sx * q.nx, 0, sz * q.nz], uv: uvOf(q, y) });
  for (const sz of SIGNS) {
    metal.grid(round.length, 2, (i, j) => on(round[i], j ? Y : -Y, -1, sz));
    for (const sy of SIGNS) metal.grid(round.length, 2, (i, j) => on(round[i], sy * (j ? Y : seatY(Math.min(round[i].z, zR))), 1, sz));
    metal.grid(seat + 1, 2, (i, j) => on(round[i], (j ? 1 : -1) * seatY(zR), 1, sz));
    const low = round.slice(seat);
    const sunk = (q) => RECESS_DEEP * (1 - (q.z / zR) ** 2), under = (q, y) => place(q, sunk(q), 1, y, sz);
    for (const sy of SIGNS) metal.grid(low.length, 3, (i, j) => { const q = low[i], y = sy * seatY(q.z); return { p: place(q, sunk(q) * j / 2, 1, y, sz), n: [0, -y, -sz * q.z], uv: [q.s, j], shade: mix(0.6, 0.35, j / 2) }; });
    metal.grid(low.length, 7, (i, j) => { const q = low[i], y = seatY(q.z) * (j / 3 - 1); return { p: under(q, y), n: [q.nx, 0, sz * q.nz], uv: [q.z, y], shade: 0.4 }; });
  }
  // --- the seam: a dark joint behind the two halves' edges, over body, ridges and grooves
  const joint = [0, 0.06, 0.13].map((z) => O.atZ(z)), IN = 0.05;
  for (const sz of SIGNS) {
    for (const sx of SIGNS) for (const sy of SIGNS) for (const { at } of G.runs) dark.grid(3, at.length, (i, j) => ({ p: place(joint[i], at[j][1] + IN, sx, sy * (at[j][0] - at[j][2] * IN), sz), n: [sx, 0, 0] }));
    dark.grid(3, 2, (i, j) => ({ p: place(joint[i], IN, -1, j ? Y : -Y, sz), n: [-1, 0, 0] }));
    for (const sy of SIGNS) dark.grid(3, 2, (i, j) => ({ p: place(joint[i], IN, 1, sy * (j ? Y : seatY(0) - 0.01), sz), n: [1, 0, 0] }));
  }
  dark.grid(2, 2, (i, j) => ({ p: [D.halfW - RECESS_DEEP - IN, (j ? 1 : -1) * seatY(0), i ? 0.13 : -0.13], n: [1, 0, 0] }));

  // --- the plain side, and the front's flat rim round the window
  const all = [...flats.slice(1).reverse().map((q) => [q, -1]), ...flats.map((q) => [q, 1])];
  flat.grid(all.length, 2, (i, j) => on(all[i][0], j ? Y : -Y, all[i][1], -1));
  const f0 = flats[flats.length - 2], f1 = flats[flats.length - 1], over = all.filter(([q]) => q.x <= D.frameX + 1e-6), fy = D.frameY - FRAME_CORNER;
  for (const sx of SIGNS) flat.grid(2, 6, (i, j) => on(i ? f1 : f0, [-Y, -D.frameY, -fy, fy, D.frameY, Y][j], sx, 1));
  for (const sy of SIGNS) flat.grid(over.length, 2, (i, j) => on(over[i][0], sy * (j ? Y : D.frameY), over[i][1], 1));
  const shares = [...share.slice().reverse().map((t) => -t), 0, ...share], outer = frame(D.frameX, D.frameY, FRAME_CORNER, shares), inner = frame(D.glassX, D.glassY, GLASS_CORNER, shares);
  const onFront = ([x, y]) => on(O.atX(Math.abs(x)), y, Math.sign(x) || 1, 1), put = (skin, o) => skin.point(o.p, o.n, o.uv);
  for (const sx of SIGNS) for (const sy of SIGNS) {      // what is left between the window's round corners and its square ones
    const c = put(flat, onFront([sx * D.frameX, sy * D.frameY])), arcs = outer.filter(([x, y]) => sx * x >= inX - 1e-6 && sy * y >= fy - 1e-6).map((q) => put(flat, onFront(q)));
    for (let i = 0; i + 1 < arcs.length; i++) flat.tri(c, arcs[i], arcs[i + 1]);
  }
  // --- the window: a polished lip, the sandblasted slope to the crystal's edge, and the wall down past the dial
  const loop = outer.length, crest = (i) => sectionZ(outer[i][0]), foot = (i) => crystalZ(inner[i][0]) - FOOT, steep = 78 * DEG, low = D.dialTop - D.dialT - 0.1;
  const lip = [...span(0, steep, 4).map((a) => [LIP * Math.sin(a), LIP * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]), [LIP * Math.sin(steep) + (LIP_DROP - LIP * (1 - Math.cos(steep))) / Math.tan(steep), LIP_DROP, Math.sin(steep), Math.cos(steep)]], lipIn = lip[lip.length - 1][0];
  const inward = (i, w) => { const [x, y] = outer[i], [X, Y2] = inner[i], t = w / (D.frameX - D.glassX); return [mix(x, X, t), mix(y, Y2, t)]; };
  metal.grid(lip.length, loop, (i, j) => { const [w, drop, s, c] = lip[i], [x, y] = inward(j, w), [, , nx, ny] = outer[j]; return { p: [x, y, crest(j) - drop], n: [-nx * s, -ny * s, c], uv: [x, y] }; }, { closed: true });
  const run = (j) => { let l = 0; for (let k = 1; k <= j; k++) l += Math.hypot(outer[k][0] - outer[k - 1][0], outer[k][1] - outer[k - 1][1]); return l; }, along = outer.map((_, j) => run(j));
  const slope = (rows, z0, z1, p0, p1, n, shades) => { for (let j = 0; j < loop; j++) { const k = (j + 1) % loop, u = (q) => (q ? along[j] + Math.hypot(outer[k][0] - outer[j][0], outer[k][1] - outer[j][1]) : along[j]) / GRAIN; blast.grid(rows + 1, 2, (i, e) => { const m = e ? k : j, t = i / rows, a = p0(m), b = p1(m), x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(z0(m), z1(m), t); return { p: [x, y, z], n: n(m), uv: [u(e), Math.hypot(b[0] - a[0], b[1] - a[1], z1(m) - z0(m)) * t / GRAIN], shade: mix(...shades, t) }; }); } };
  slope(2, (m) => crest(m) - LIP_DROP, foot, (m) => inward(m, lipIn), (m) => inner[m], (m) => { const fall = crest(m) - LIP_DROP - foot(m), wide = D.frameX - D.glassX - lipIn, [, , nx, ny] = inner[m]; return [-nx * fall, -ny * fall, wide]; }, [1, 0.92]);
  slope(3, foot, () => low, (m) => inner[m], (m) => inner[m], (m) => [-inner[m][2], -inner[m][3], 0], [0.85, 0.3]);
  const mid = dark.point([0, 0, low], [0, 0, 1]), floor = inner.map(([x, y]) => dark.point([x, y, low], [0, 0, 1]));      // behind the dial
  floor.forEach((a, i) => dark.tri(mid, a, floor[(i + 1) % loop]));

  // --- the end faces: flats brushed along the width, the ball near the crown, two holes, the stud at 9
  const rim = [], edge = ring.filter((q) => q.z >= half - 1e-6).map((q) => place(q, G.end, 1, 0, 1)), circle = (x, r, n) => span(0, 360, n).slice(0, -1).map((a) => [x + r * Math.cos(a * DEG), r * Math.sin(a * DEG)]);
  edge.forEach(([x, , z]) => rim.push([x, z])); [...edge].reverse().forEach(([x, , z]) => rim.push([x, -z]));
  edge.slice(1).forEach(([x, , z]) => rim.push([-x, -z])); [...edge].reverse().slice(0, -1).forEach(([x, , z]) => rim.push([-x, z]));
  const socket = D.ballR + 0.05, SINK = 0.04, holes = [circle(D.ballX, socket, 40), ...D.holeX.map((x) => circle(x, D.holeR + SINK, 24))];
  const plan = [rim, ...holes].map((l) => l.map(([x, z]) => new THREE.Vector2(x, z))), faces = THREE.ShapeUtils.triangulateShape(plan[0].slice(), plan.slice(1).map((l) => l.slice())), spots = plan.flat();
  const R = (D.ballR ** 2 + D.ballOut ** 2) / (2 * D.ballOut), wide = Math.asin(D.ballR / R);
  for (const sy of SIGNS) {
    const y = sy * D.halfL, id = spots.map((v) => ends.point([v.x, y, v.y], [0, sy, 0], [v.x / BRUSH_TILE, v.y / BRUSH_TILE]));
    for (const [a, b, c] of faces) ends.tri(id[a], id[b], id[c]);
    const turned = (skin, x, line, n) => skin.grid(line.length, n, (i, j) => { const a = j / n * 2 * Math.PI, [r, out, nr, no, shade] = line[i]; return { p: [x + r * Math.cos(a), y + sy * out, r * Math.sin(a)], n: [nr * Math.cos(a), sy * no, nr * Math.sin(a)], uv: [j / n, i], shade }; }, { closed: true });
    turned(steel, D.ballX, span(wide * 1.03, 0, 9).map((a) => [R * Math.sin(a), D.ballOut - R + R * Math.cos(a), Math.sin(a), Math.cos(a), 1]), 40);
    turned(dark, D.ballX, [[socket, 0, -1, 0, 1], [socket, -0.12, -1, 0, 1]], 40); turned(dark, D.ballX, [[socket, -0.12, 0, 1, 1], [0.5, -0.12, 0, 1, 1]], 40);
    for (const x of D.holeX) {
      turned(metal, x, [[D.holeR + SINK, 0, -1, 1, 1], [D.holeR, -SINK, -1, 1, 1]], 24);
      turned(metal, x, [[D.holeR, -SINK, -1, 0, 0.7], [D.holeR, -HOLE_DEEP, -1, 0, 0.25]], 24);
      turned(dark, x, [[D.holeR, -HOLE_DEEP, 0, 1, 1], [0, -HOLE_DEEP, 0, 1, 1]], 24);
    }
    const s = D.studR, e = 0.06;
    turned(steel, -D.hingeX, [[s, -0.2, 1, 0, 1], [s, STUD_OUT - e, 1, 0, 1]], 28);
    turned(steel, -D.hingeX, span(0, 90, 4).map((a) => [s - e + e * Math.cos(a * DEG), STUD_OUT - e + e * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG), 1]), 28);
    turned(steel, -D.hingeX, [[s - e, STUD_OUT, 0, 1, 1], [0, STUD_OUT, 0, 1, 1]], 28);
  }

  const sand = F.blast.clone(); sand.vertexColors = true; [sand.normalMap, sand.map] = grain(); lifted(sand, 0.24, 0.2);
  let triangles = 0;
  for (const [name, skin, m] of [['case, front rim and plain side', flat, F.flat], ['case, shoulders and gadroons', metal, F.brightAO], ['case, sandblasted', blast, sand], ['case, end faces', ends, F.brushed], ['case, balls and studs', steel, F.steel], ['case, joint and inside', dark, F.dark]]) {
    const o = new THREE.Mesh(skin.geometry(), m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); triangles += skin.triangles;
  }
  if (triangles > 60000) report.warnings.push(`case: ${triangles} triangles, over 60000`);
  if (D.halfL + STUD_OUT > D.wallY + 0.35) report.warnings.push('case: the studs run too deep into the end walls');
  for (let j = 0; j < loop; j++) if (crest(j) - LIP_DROP - foot(j) < 0.1) { report.warnings.push('case: the window\'s slope does not fall'); break; }
  if (D.glassEdge > sectionZ(D.frameX)) report.warnings.push('case: the crystal stands above the front');
  report.case = { triangles, draws: group.children.length };
  return { group };
}
