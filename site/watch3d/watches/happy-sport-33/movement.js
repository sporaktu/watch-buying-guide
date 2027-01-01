// Chopard's calibre 09.01-C as the sapphire back shows it: the striped bridges with their matte slopes and dark blue lettering, the outer plates with
// their screws and pins, the gilt three-armed balance under its cock and regulator, and the striped rotor on its ball bearing.
// Where everything lies: movement-parts.js, traced on Chopard's picture. The finishes: movement-finish.js. This file gives the outlines their heights.
// Built facing +z in a group turned half a turn about y, so x is right and y up as the back shows it; heights Z are the world's -z.
// [M] 3.65 thick (D.moveTop to D.moveLow), 25,200 an hour, 27 jewels, three-armed balance, flat spring. [E] every height: the pictures are all taken
// from straight behind, so only their order is known, by what covers what.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { plate, jewel, screw, hairspring, beat, rotorSwing, ringPts } from '../../kit/finishes.js';
import { D } from './dims.js';
import { CHOPARD } from './marks.js';
import { makeCalibre } from './movement-finish.js';
import * as P from './movement-parts.js';

const Z = { base: -D.moveTop, floor: -0.6, deep: -0.15, balance: 0.26, plate: 0.46, cock: 0.62, reg: 0.92, bridge: 0.96, under: 1.12, face: 1.44, rim: 1.49, disc: 1.5 };
const RIM_UNDER = 0.8, AMPLITUDE = 4.5;                 // the rotor's heavy rim hangs lower, over the outer plates only; the balance's swing either way, radians [E]
const HZ = 3.5, OUT = 10.6;                             // [M]; as D.moveR
// [R] the stones' linear colour from the middle to the edge, at even steps: the bridge's jewel, the rotor's, the balance's
const STONES = { train: [[0.05, 0.006, 0.04], [0.04, 0.003, 0.026], [0.045, 0.004, 0.032], [0.12, 0.012, 0.09]], hub: [[0.05, 0.012, 0.09], [0.035, 0.008, 0.055], [0.05, 0.012, 0.08], [0.1, 0.024, 0.15]], shock: [[0.09, 0.006, 0.045], [0.25, 0.013, 0.085], [0.13, 0.011, 0.065], [0.085, 0.014, 0.07]] };

const ccw = (l) => (polyArea(l) < 0 ? l.slice().reverse() : l), circle = (at, r, n = 40) => ringPts(r, n, at[0], at[1]);
const buffer = (p, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
/** Plain triangles with the attributes every material here reads. fin: see movement-finish.js; tint: a stone's colour. */
function loose(g, fin = [1, 0, 0], tint = null) {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count, all = (v) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(v, i * 3); return new THREE.BufferAttribute(a, 3); };
  for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k);
  o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); o.setAttribute('fin', all(fin)); if (tint) { const { colors, at, r } = tint, q = o.attributes.position, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = Math.min(0.9999, Math.hypot(q.getX(i) - at[0], q.getY(i) - at[1]) / r) * (colors.length - 1), k = Math.floor(t); for (let c = 0; c < 3; c++) a[i * 3 + c] = colors[k][c] + (colors[k + 1][c] - colors[k][c]) * (t - k); } o.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  return o;
}
/** A flat face at height z: a loop with holes in it. */
function face(outline, holes, z) {
  const v = [outline, ...holes].map((l) => l.map((p) => new THREE.Vector2(p[0], p[1]))), all = [outline, ...holes].flat(), p = [], n = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) { const A = all[a], B = all[b], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0; for (const q of up ? [A, B, C] : [A, C, B]) { p.push(q[0], q[1], z); n.push(0, 0, 1); } }
  return buffer(p, n);
}
/** A band round a loop, from (inset, height, lean of the normal in degrees) to another. inside: the loop is a hole. Smooth along curves. */
function skirt(loop, a, b, inside = false) {
  const l = inside ? ccw(loop).slice().reverse() : ccw(loop), n = l.length, A = a[0] ? insetPoly(l, a[0]) : l, B = b[0] ? insetPoly(l, b[0]) : l, p = [], nn = [];
  const out = l.map((q, i) => { const r = l[(i + 1) % n], d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / d, (q[0] - r[0]) / d]; });
  const soft = (u, v) => { if (u[0] * v[0] + u[1] * v[1] < 0.7) return u; const d = Math.hypot(u[0] + v[0], u[1] + v[1]); return [(u[0] + v[0]) / d, (u[1] + v[1]) / d]; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, na = soft(out[i], out[(i + n - 1) % n]), nb = soft(out[i], out[j]), put = (q, [, z, lean], m) => { p.push(q[0], q[1], z); nn.push(m[0] * Math.cos(lean * DEG), m[1] * Math.cos(lean * DEG), Math.sin(lean * DEG)); };
    put(A[i], a, na); put(A[j], a, nb); put(B[j], b, nb); put(A[i], a, na); put(B[j], b, nb); put(B[i], b, na);
  }
  return buffer(p, nn);
}
/** A turned part about `at`: [[radius, z], ...] from the middle outward, its faces up and out. */
function turned(at, profile, segs = 40) { const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), segs); g.rotateX(Math.PI / 2); const q = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < q.count; i++) if (Math.hypot(q.getX(i), q.getY(i)) < 1e-4) n.setXYZ(i, 0, 0, 1); g.translate(at[0], at[1], 0); return g; }
/** The strip between two open lines, each [points, height]. */
function ribbon([one, z0], [two, z1], n = 40) {
  const at = (l, t) => { const len = [0]; for (let i = 1; i < l.length; i++) len.push(len[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const d = t * len[len.length - 1]; let i = 1; while (i < l.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k]; };
  const make = (flip) => gridGeo(2, n + 1, (i, j, o) => { const [x, y] = at(i ? two : one, j / n); o[0] = x; o[1] = y; o[2] = i ? z1 : z0; }, null, { flip }), g = make(false);
  return g.attributes.normal.getZ(n >> 1) < 0 ? make(true) : g;
}
/** Closed runs as shapes { outer, holes }, whichever way each was drawn. */
function nested(runs) {
  const holds = (a, [x, y]) => { let c = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) c = !c; return c; };
  const depth = runs.map((r, i) => runs.filter((s, j) => j !== i && holds(s, r[0])).length);
  return runs.flatMap((r, i) => (depth[i] % 2 ? [] : [{ outer: r, holes: runs.filter((s, j) => depth[j] === depth[i] + 1 && holds(r, s[0])) }]));
}
/** Ink standing a hair proud of a face at z, its edge rounded over e. */
const inked = ({ outer, holes }, z, e) => { const o = ccw(outer), h = holes.map((q) => ccw(q).slice().reverse()); return [face(insetPoly(o, e), h.map((q) => insetPoly(q, e)), z + 0.024), skirt(o, [0, z + 0.004, 12], [e, z + 0.024, 70]), ...holes.map((q) => skirt(q, [0, z + 0.004, 12], [e, z + 0.024, 70], true))]; };

function buildMovement({ F, frozen = false, report }) {
  const group = new THREE.Group(), mv = new THREE.Group(), S = makeCalibre(F); group.name = 'back movement'; mv.name = 'calibre 09.01-C'; mv.rotation.y = Math.PI; group.add(mv);
  /** Parts gathered by finish; bag.into(group) makes one mesh of each. */
  const gather = () => { const bags = {}; return { add(key, gs, fin, tint) { for (const g of [].concat(gs)) (bags[key] ||= []).push(loose(g, fin, tint)); }, into(to, name) { for (const [k, list] of Object.entries(bags)) { const m = new THREE.Mesh(merge(list), S[k]); m.name = `${name} ${k}`; m.receiveShadow = true; to.add(m); } } }; };
  const still = gather(), { add } = still;
  const slab = (key, outline, z0, z1, { holes = [], bevel = 0.05, holeBevel = 0.03, fin, to = still } = {}) => { const g = plate(outline, { holes, z0, z1, bevel, holeBevel }); to.add(key, g.top, fin); to.add('edge', g.edge); };
  /** A dark hairline just outside a loop, where it stands over what lies beneath: every picture draws one. */
  const line = (loop, z, w = 0.045, to = still) => to.add('dark', face(insetPoly(ccw(loop), -w), [insetPoly(ccw(loop), 0.08)], z));

  // ---- small parts let into a face at height z
  const setScrew = (s, z, R, up = 0.03, to = still) => { const g = screw(s.at, s.r, z - 0.3, z + up, s.deg, { slot: 0.15, bevel: 0.035 }); to.add('flat', g.head); to.add('grey', g.slot); for (const e of [-1, 1]) { const a = s.deg * DEG, h = s.r * 0.94, o = e * 0.082, w = 0.013; to.add('dark', face([[-h, o - w], [h, o - w], [h, o + w], [-h, o + w]].map(([x, y]) => [s.at[0] + x * Math.cos(a) - y * Math.sin(a), s.at[1] + x * Math.sin(a) + y * Math.cos(a)]), [], z + up + 0.003)); }
    if (R) to.add('dark', turned(s.at, [[s.r * 0.9, z - 0.14], [R + 0.01, z - 0.13]], 32)); return circle(s.at, R || s.r); };
  const setJewel = (s, z, tint, R, up = 0, to = still) => { const j = jewel(s.at, s.r, z + up, { pivot: false, segs: 32 }); to.add('stone', [j.stone, turned(s.at, [[0, z + up - s.r * 0.2], [s.r * 0.2, z + up - s.r * 0.24]], 16)], undefined, { colors: tint, at: s.at, r: s.r }); to.add('edge', turned(s.at, [[s.r * 0.98, z - 0.14], [R - 0.02, z - 0.03], [R + 0.032, z + 0.002]], 36)); return circle(s.at, R); };
  const setPin = (s, z) => { const R = s.r + 0.09; add('edge', [turned(s.at, [[0, z + 0.05], [s.r * 0.45, z + 0.035], [s.r * 0.8, z - 0.02], [s.r, z - 0.1], [s.r, z - 0.3]], 28), turned(s.at, [[s.r + 0.03, z - 0.1], [R + 0.032, z + 0.002]], 28)]); add('dark', turned(s.at, [[0, z - 0.2], [s.r + 0.06, z - 0.08]], 28)); return circle(s.at, R, 28); };

  // ---- the bridges, their slopes and lettering
  const bridges = { main: Z.bridge, cock: Z.cock, side: Z.bridge }, holes = { main: [setJewel(P.JEWEL, Z.bridge, STONES.train, 0.445, 0.05)], cock: [], side: [] };
  P.HIDDEN.jewels.forEach((j, i) => holes[i < 2 ? 'main' : 'side'].push(setJewel(j, Z.bridge, STONES.train, j.r + 0.03, 0.03)));
  P.HIDDEN.screws.forEach((s, i) => holes[i < 2 ? 'main' : 'side'].push(setScrew(s, Z.bridge, s.r + 0.06, 0.02)));
  for (const [name, z] of Object.entries(bridges)) {
    const { top, inner, outer } = P.BRIDGES[name], low = z - (name === 'cock' ? 0.09 : 0.14);
    slab('striped', top, name === 'cock' ? 0.42 : Z.deep, z, { holes: holes[name], bevel: 0.04, fin: P.STRIPES[name] });
    add('matte', ribbon([inner, z - 0.035], [outer, low]), [{ main: 0.92, cock: 0.72, side: 0.7 }[name], 0, 1]);
    add('edge', ribbon([outer, low], [outer.map(([x, y]) => { const r = Math.hypot(x, y); return [x * (1 + 0.012 / r), y * (1 + 0.012 / r)]; }), 0]));
    for (const [a, b, next] of [[inner[0], outer[0], inner[1]], [inner[inner.length - 1], outer[outer.length - 1], inner[inner.length - 2]]]) {      // the slope's two ends, each a wall that faces away from it
      const e = b.map((v) => v * (1 + 0.012 / Math.hypot(...b))), q = [[...a, z - 0.035], [...e, low], [...e, 0], [...a, 0]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [(b[1] - a[1]) / d, (a[0] - b[0]) / d, 0], s = m[0] * (a[0] - next[0]) + m[1] * (a[1] - next[1]) > 0 ? 1 : -1, order = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      add('edge', buffer(order.flatMap((i) => q[i]), order.flatMap(() => m.map((v) => v * s))));
    }
    add('dark', ribbon([outer, Z.plate + 0.03], [outer.map(([x, y]) => { const r = Math.hypot(x, y); return [x * (1 + 0.04 / r), y * (1 + 0.04 / r)]; }), Z.plate + 0.03]));
  }
  for (const w of [...P.WORDS.seen, ...P.WORDS.inferred]) add('ink', inked({ outer: w[0], holes: w.slice(1) }, Z.bridge, 0.03));
  {
    const { minus, plus, ticks } = P.REG.marks, bar = ([a, b], w) => { const [p, q] = [P.mm(a), P.mm(b)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w / 2, (q[0] - p[0]) / l * w / 2]; return ccw([[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]]); };
    for (const b of [bar(minus, 0.115), bar(plus.slice(0, 2), 0.07), bar(plus.slice(2), 0.07), ...ticks.map((t) => bar(t, 0.055))]) add('dark', face(b, [], Z.cock + 0.012));
    add('flat', face(bar(minus, 0.05), [], Z.cock + 0.02));
  }

  // ---- the outer plates with their screws and pins; [E] a plain ring under the rotor joins them up
  const under = [...P.arcMm(9.3, 181, 359.5), ...P.arcMm(8.25, 359.5, 181)];
  slab('matte', under, Z.deep, Z.plate - 0.02);
  for (const [name, o] of Object.entries(P.PLATES)) slab('matte', o, Z.deep, Z.plate, { holes: P.PINS.filter((_, i) => ['left', 'top', 'top', 'right'][i] === name).map((p) => setPin(p, Z.plate)), bevel: 0.045 });
  for (const s of P.SCREWS) { setScrew(s, Z.plate - 0.02); add('grey', turned(s.at, [[s.r * 0.9, Z.plate - 0.16], [s.r + 0.17, Z.plate - 0.15]], 36)); add('dark', turned(s.at, [[s.r * 0.95, Z.plate - 0.13], [s.r + 0.045, Z.plate - 0.12]], 36)); }
  setScrew(P.LOWSCREW, Z.plate - 0.35);
  for (const s of Object.values(P.POSTS)) { const z = s === P.POSTS.lever ? 0.05 : Z.plate - 0.3; add('flat', turned(s.at, [[0, z], [s.r - 0.03, z - 0.005], [s.r, z - 0.04], [s.r, z - 0.4]], 28)); add('dark', turned(s.at, [[s.r, z - 0.12], [s.r + 0.07, z - 0.11]], 28)); }
  {
    const s = P.BIGSCREW, g = screw(s.at, s.r, 0, Z.plate + 0.12, s.deg, { slot: 0.13, bevel: 0.1 });      // polished black, its edge well rounded
    add('edge', g.head); add('grey', g.slot); add('dark', turned(s.at, [[0.4, Z.plate - 0.2], [0.86, Z.plate - 0.19]], 48));
    const w = P.WHEEL, tooth = [[-0.5, -1], [-0.42, -0.55], [-0.37, -0.3], [-0.28, -0.1], [-0.12, 0], [0.12, 0], [0.28, -0.1], [0.37, -0.3], [0.42, -0.55]], t = plate(Array.from({ length: w.teeth * tooth.length }, (_, i) => { const [u, v] = tooth[i % tooth.length], a = (Math.floor(i / tooth.length) + u + w.phase) * TAU / w.teeth, q = w.r + v * w.depth; return [q * Math.cos(a), q * Math.sin(a)]; }), { z0: 0, z1: 0.16, bevel: 0 }); for (const q of [t.top, t.edge]) { q.translate(w.at[0], w.at[1], 0); add('gold', q); }
    slab('matte', P.SLIT.plate, Z.floor, 0.1, { fin: [1.1, 0, 0] }); slab('matte', P.SLIT.arm, Z.floor, 0.0, { fin: [0.62, 0, 0] }); slab('flat', P.SLIT.bar, Z.floor, 0.12, { bevel: 0.02 }); slab('matte', P.SLIT.low, Z.floor, 0.08, { fin: [1.05, 0, 0] });
  }

  // ---- the mainplate far down, the ring that holds the movement in the case, and black under the gaps between the bridges
  add('matte', turned([0, 0], [[0, Z.floor], [9.35, Z.floor]], 96), [0.86, 0, 0]);
  add('matte', turned([0, 0], [[9.02, 0.02], [9.5, 0.1], [9.52, 0.24], [OUT, 0.28]], 128), [0.12, 1, 0]);
  add('matte', turned([0, 0], [[9.42, 0.08], [9.45, 0.125], [9.48, 0.09]], 128), [0.3, 1, 0]);
  add('matte', turned([0, 0], [[9.3, Z.floor - 0.01], [9.3, 0.055]], 96), [0.2, 1, 0]);      // the well's wall, seen past the balance from a low angle
  add('dark', [turned([0, 0], [[OUT, 0.28], [OUT, Z.base]], 72), new THREE.CircleGeometry(OUT, 72).rotateY(Math.PI).translate(0, 0, Z.base)]);
  add('dark', turned([0, 0], [[0, Z.deep - 0.02], [4.9, Z.deep - 0.01]], 64)); add('dark', face([...P.arcMm(9.05, 128, 186), ...P.arcMm(6.5, 186, 128)], [], Z.deep + 0.03));
  add('dark', face(P.trace([[1380, 1960, 1], [1480, 1905, 1], [1570, 1880, 1], [1590, 1960, 1], [1640, 2060, 1], [1750, 2090, 1], [1760, 2140, 1], [1620, 2140, 1], [1500, 2020, 1], [1400, 2040, 1]]), [], 0.06));
  add('matte', ribbon([P.trace([[1561, 1890, 1], [1566, 1935, 1], [1577, 1985, 1], [1600, 2045, 1], [1636, 2092, 1]], { closed: false }), 0.32], [P.trace([[1580, 1890, 1], [1586, 1935, 1], [1597, 1985, 1], [1616, 2040, 1], [1650, 2086, 1]], { closed: false }), 0.32]), [0.62, 0, 0]);
  { const q = P.DEPTH; slab('matte', q.step, -1, Z.floor + 0.05, { fin: [0.92, 0, 0], bevel: 0.03 }); add('matte', face(ccw(q.groove), [], Z.floor + 0.012), [0.7, 0, 0]); add('dark', ribbon([q.step.slice(0, 40).filter((_, i, l) => i < l.length && Math.hypot(...l[i]) < 9.05 && l[i][1] > 4.55), Z.floor + 0.056], [q.step.slice(0, 40).filter((_, i, l) => Math.hypot(...l[i]) < 9.05 && l[i][1] > 4.55).map(([x, y]) => [x, y + 0.035]), Z.floor + 0.056], 30));
    slab('matte', q.dark, Z.floor, -0.28, { fin: [0.13, 0, 0], bevel: 0.03 }); slab('flat', q.block, -0.3, -0.1, { bevel: 0.05 }); slab('matte', q.post, -0.3, -0.16, { bevel: 0.03 }); }

  // ---- the regulator on the cock: the polished arm, the two-step ring, the fork with the stud's gilt block, and the gilt setting of the balance's jewel
  const R = P.REG, B = P.BALANCE;
  {
    const top = Z.reg, c = R.at;
    line(R.arm, Z.cock + 0.02, 0.07);
    slab('flat', R.arm, Z.cock, top - 0.03, { holes: [R.round, R.window], bevel: 0.05 }); slab('flat', R.fork, Z.cock - 0.1, top - 0.04, { holes: [R.dark], bevel: 0.04 }); slab('flat', R.point, Z.cock, top - 0.05, { bevel: 0.03 });
    add('matte', face(insetPoly(ccw(R.round), -0.05), [], Z.cock + 0.13), [1.02, 0, 0]); add('dark', face(insetPoly(ccw(R.round), -0.05), [insetPoly(ccw(R.round), 0.035)], Z.cock + 0.135)); add('matte', face(insetPoly(ccw(R.window), -0.05), [], Z.cock + 0.05), [0.9, 0, 0]); add('dark', face(insetPoly(ccw(R.dark), -0.05), [], Z.cock - 0.06));
    setScrew(R.screw, top - 0.02, 0, 0.04); add('dark', turned(R.screw.at, [[0.5, Z.cock + 0.14], [0.625, Z.cock + 0.145]], 40));
    const [r0, r1, r2] = R.ring;
    add('flat', [turned(c, [[r0 + 0.03, top], [r1 - 0.04, top]], 90), turned(c, [[r1 + 0.03, top - 0.1], [r2 - 0.03, top - 0.1]], 90)]);
    add('edge', [turned(c, [[r1 - 0.04, top], [r1 - 0.01, top - 0.025], [r1, top - 0.1]], 90), turned(c, [[r2 - 0.03, top - 0.1], [r2, top - 0.13], [r2, 0.4]], 90), turned(c, [[r0, top - 0.14], [r0 + 0.005, top - 0.02], [r0 + 0.03, top]], 90)]);
    add('dark', [turned(c, [[r1 - 0.01, top - 0.096], [r1 + 0.03, top - 0.094]], 90), turned(c, [[r2 - 0.02, Z.cock + 0.015], [r2 + 0.05, Z.cock + 0.016]], 90)]);
    // the gilt plate, its slot and two gaps; the jewel in its well; the lyre spring over it, three waves of wire
    const well = 0.5, z = top + 0.02, slot = R.slots[0].map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]), k = Math.max(d, well + 0.13) / d; return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]; });
    const gilt = plate(circle(c, R.gold - 0.015, 72), { holes: [circle(c, well, 44), slot], z0: top - 0.2, z1: z, bevel: 0.03, holeBevel: 0.035 }); add('gold', [gilt.top, gilt.edge]);
    for (const g of R.gaps) { const inside = ccw(g).map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]), k = Math.min(1, (R.gold - 0.02) / d); return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]; }); add('dark', face(insetPoly(inside, -0.03), [], z + 0.004)); add('matte', face(inside, [], z + 0.01), [1, 0, 0]); }
    add('grey', turned(c, [[0.3, z - 0.17], [well + 0.02, z - 0.15]], 40)); add('gold', face(insetPoly(ccw(slot), -0.04), [], z - 0.12), [0.45, 0, 0]);
    setJewel({ at: c, r: R.stone }, z - 0.08, STONES.shock, R.stone + 0.035, 0.03);
    const wire = (e) => Array.from({ length: 96 }, (_, i) => { const a = TAU * i / 96, w = Math.cos(3 * (a - Math.PI / 2)), r = 0.475 - 0.145 * w + e; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
    const lyre = plate(wire(0.05), { holes: [wire(-0.05)], z0: z - 0.03, z1: z + 0.035, bevel: 0.02 }); add('gold', [lyre.top, lyre.edge]);
    const block = plate(R.block, { holes: [circle(R.pin.at, R.pin.r, 24)], z0: Z.cock, z1: top + 0.06, bevel: 0.035 }); add('gold', [block.top, block.edge, turned(R.pin.at, [[0, top - 0.02], [R.pin.r * 0.6, top - 0.05], [R.pin.r * 1.05, top - 0.12]], 20)]);
  }

  // ---- the balance: a plain rim, three arms that widen into it, and the flat spring under the cock
  const turning = gather(), balance = new THREE.Group(), hub = 0.42; balance.name = 'balance'; balance.position.set(B.at[0], B.at[1], 0);
  {
    const r1 = B.r - B.rim, at = B.arms.map((d) => d * DEG).sort((a, b) => a - b), w = B.armW, f = B.fillet, lean = Math.asin((w + f) / (r1 - f)), run = (r1 - f) * Math.cos(lean), near = Math.sqrt((hub * 1.25) ** 2 - w * w);
    // the window between two arms, seen from arm a: out along its side, round a corner of radius f to the rim, along the rim, and the same back
    const side = (a, s) => { const put = ([x, y]) => [x * Math.cos(a) - s * y * Math.sin(a), x * Math.sin(a) + s * y * Math.cos(a)], o = [[near, w], [near + (run - near) * 0.5, w]]; for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + (Math.PI / 2 + lean) * i / 12; o.push([run + f * Math.cos(t), w + f + f * Math.sin(t)]); } return o.map(put); };
    const gaps = at.map((a, k) => { const b = k < 2 ? at[k + 1] : at[0] + TAU, n = Math.ceil((b - a - 2 * lean) / 0.05), h = side(a, 1); for (let i = 1; i < n; i++) { const t = a + lean + (b - a - 2 * lean) * i / n; h.push([r1 * Math.cos(t), r1 * Math.sin(t)]); } return [...h, ...side(b, -1).reverse()]; });
    const spokes = plate(ringPts(B.r - 0.1, 96), { holes: gaps, z0: Z.balance - 0.22, z1: Z.balance - 0.09, bevel: 0.02, holeBevel: 0.035 }), rim = plate(ringPts(B.r, 128), { holes: [ringPts(r1 + 0.035, 112)], z0: Z.balance - 0.42, z1: Z.balance, bevel: 0.05, holeBevel: 0.03 });
    turning.add('gold', [spokes.top, spokes.edge]); turning.add('gold', [rim.top, rim.edge], [1.22, 0, 0]);
    for (const [deg, len] of B.notches) { const half = len / 2 / r1 * 180 / Math.PI; turning.add('gold', face([...P.arcMm(r1 + 0.2, deg - half, deg + half, 2), ...P.arcMm(r1 + 0.03, deg + half, deg - half, 2)], [], Z.balance + 0.008), [0.1, 0, 0]); }
    turning.into(balance, 'balance');
  }
  const spring = hairspring({ r0: 0.4, r1: 1.84, turns: 10, width: 0.03, height: 0.1, z: Z.balance + 0.02, color: 0x8d9095 }); spring.position.set(R.at[0], R.at[1], 0); spring.rotation.z = 28 * DEG;
  { const e = R.end, off = e.map((p, i) => { const a = e[Math.max(0, i - 1)], b = e[Math.min(e.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * 0.035, p[1] + (b[0] - a[0]) / l * 0.035]; }); add('dark', ribbon([e, Z.balance + 0.12], [off, Z.balance + 0.12], 50)); }
  mv.add(balance, spring);
  for (const [a, b] of [[1600, 1655], [1660, 1770]]) add('dark', face(ccw([[a, 2078], [b, 2078], [b, 2140], [a, 2140]].map(P.mm)), [], Z.balance + 0.06));      // [R] the gap under the cock is black but for one glint of the balance

  // ---- the rotor: its striped face, the rim's two slopes, the script, the bearing
  const Q = P.ROTOR, H = Q.hub, rotor = new THREE.Group(), balls = new THREE.Group(), r = gather(); rotor.name = 'rotor'; balls.name = 'rotor balls';
  {
    const deg = ([x, y]) => Math.atan2(y, x) / DEG, a0 = deg(Q.left) - 360, a1 = deg(Q.right), first = Q.edge[0], last = Q.edge[Q.edge.length - 1];
    const body = [...Q.edge, ...P.arcMm(Q.face + 0.04, deg(last) - 0.6, deg(first) - 360 + 0.6, 2.5)];
    slab('striped', body, Z.under, Z.face, { holes: [ringPts(H.shade, 96)], bevel: 0.035, holeBevel: 0.02, fin: P.STRIPES.rotor, to: r });
    line(body, Z.under + 0.01, 0.028, r);
    // the rim as rings between its two ends: [radius, z] from inside the face over the crest and down the outer wall, then back underneath
    const sweep = (sec) => gridGeo(sec.length, 151, (i, j, o) => { const t = (a0 + (a1 - a0) * j / 150) * DEG; o[0] = sec[i][0] * Math.cos(t); o[1] = sec[i][0] * Math.sin(t); o[2] = sec[i][1]; }, null);
    r.add('matte', sweep([[Q.face, Z.face - 0.02], [Q.rimIn, Z.rim]]), [0.95, 0, 2]); r.add('matte', sweep([[Q.rimIn, Z.rim], [Q.r - 0.03, Z.rim - 0.035]]), [1, 0, 3]);
    r.add('edge', [sweep([[Q.r - 0.03, Z.rim - 0.035], [Q.r, Z.rim - 0.07]]), sweep([[Q.r, Z.rim - 0.07], [Q.r, RIM_UNDER]]), sweep([[Q.r, RIM_UNDER], [Q.face - 0.1, RIM_UNDER]]), sweep([[Q.face - 0.1, RIM_UNDER], [Q.face - 0.1, Z.under]])]);
    const sec = [[Q.face - 0.1, RIM_UNDER], [Q.r, RIM_UNDER], [Q.r, Z.rim - 0.07], [Q.r - 0.03, Z.rim - 0.035], [Q.rimIn, Z.rim], [Q.face, Z.face - 0.02], [Q.face - 0.1, Z.face - 0.04]], p = [], n = [];
    for (const [a, s] of [[a0 * DEG, 1], [a1 * DEG, -1]]) for (const tri of THREE.ShapeUtils.triangulateShape(sec.map((q) => new THREE.Vector2(...q)), [])) {      // the two end faces, turned away from the metal
      const out = [Math.sin(a) * s, -Math.cos(a) * s, 0], v = tri.map((i) => [sec[i][0] * Math.cos(a), sec[i][0] * Math.sin(a), sec[i][1]]), e = [0, 1, 2].map((i) => v[1][i] - v[0][i]), g = [0, 1, 2].map((i) => v[2][i] - v[0][i]);
      const faces = (e[1] * g[2] - e[2] * g[1]) * out[0] + (e[2] * g[0] - e[0] * g[2]) * out[1]; for (const q of faces > 0 ? v : [v[0], v[2], v[1]]) { p.push(...q); n.push(...out); }
    }
    r.add('edge', buffer(p, n));
    const { k, turn, at } = Q.script, c = Math.cos(turn * DEG), s = Math.sin(turn * DEG), runs = CHOPARD.map((l) => Array.from({ length: l.length / 2 }, (_, i) => [at[0] + k * (l[i * 2] * c - l[i * 2 + 1] * s), at[1] + k * (l[i * 2] * s + l[i * 2 + 1] * c)]));
    for (const shape of nested(runs)) r.add('ink', inked(shape, Z.face, 0.026));
    // the bearing's outer race: a dark ring, a ring cut with fine teeth, two polished steps
    const o = [0, 0], z = Z.disc, [t0, t1] = [H.ring, H.teeth];
    r.add('dark', turned(o, [[H.teeth - 0.02, Z.face - 0.1], [H.shade + 0.01, Z.face - 0.09]], 96));
    r.add('turned', [turned(o, [[H.inner + 0.03, z], [H.line - 0.02, z]], 96), turned(o, [[H.line + 0.02, z - 0.02], [t0 - 0.05, z - 0.02]], 96), turned(o, [[t0, z - 0.06], [t1 - 0.02, z - 0.06]], 128)]);
    r.add('edge', [turned(o, [[H.inner, z - 0.3], [H.inner, z - 0.03], [H.inner + 0.03, z]], 96), turned(o, [[H.line - 0.02, z], [H.line, z - 0.03], [H.line + 0.02, z - 0.02]], 96), turned(o, [[t0 - 0.05, z - 0.02], [t0 - 0.02, z - 0.03], [t0, z - 0.06]], 96), turned(o, [[t1 - 0.02, z - 0.06], [t1, z - 0.08], [t1, Z.face - 0.1]], 128)]);
    for (let i = 0; i < H.count; i++) { const a = 6.3 + 360 * i / H.count, u = P.arcMm(t1 - 0.005, a - 0.9, a + 0.75, 1), v = P.arcMm(t1 - 0.085, a + 0.25, a - 0.35, 1); r.add('dark', face([...u, ...v], [], z - 0.052)); }
    r.into(rotor, 'rotor');
    const beads = gather(); for (let i = 0; i < H.balls; i++) { const g = new THREE.SphereGeometry(0.085, 12, 8), a = (H.ball0 + 360 * i / H.balls) * DEG, m = (H.disc + H.inner) / 2; g.translate(m * Math.cos(a), m * Math.sin(a), z - 0.12); beads.add('edge', g); } beads.into(balls, 'rotor balls');
    // [E] the middle stands still: a jewel in it can only carry a wheel's pivot, so the disc and its three screws hold the bearing to the bridge
    const sinks = H.screws.map((q) => circle(q.at, H.sink, 36)), disc = plate(ringPts(H.disc, 96), { holes: [ringPts(H.set, 40), ...sinks], z0: Z.bridge - 0.1, z1: z, bevel: 0.025, holeBevel: 0.03 }); add('sun', disc.top); add('edge', disc.edge);
    add('dark', turned(o, [[H.disc - 0.02, z - 0.2], [H.inner - 0.01, z - 0.19]], 96));
    for (const q of H.screws) setScrew({ at: q.at, r: H.screwR, deg: q.deg }, z, H.sink, 0.015);
    setJewel({ at: o, r: H.stone }, z, STONES.hub, H.set + 0.005, 0.07);
  }
  mv.add(rotor, balls);
  const fixed = new THREE.Group(); fixed.name = 'movement still'; still.into(fixed, 'movement'); mv.add(fixed);

  // ---- the checks: what turns passes over what stands still, all the way round, and nothing leaves its room
  const span = (o, test) => { let lo = 1e9, hi = -1e9, far = 0; o.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const q = Math.hypot(a.getX(i), a.getY(i)), z = a.getZ(i); if (!Number.isFinite(q + z)) { lo = -99; continue; } if (!test(q)) continue; lo = Math.min(lo, z); hi = Math.max(hi, z); far = Math.max(far, q); } }); return { lo, hi, far }; };
  const warn = (t) => report?.warnings?.push(`movement: ${t}`), need = (ok, t) => { if (!ok) warn(t); }, whole = span(mv, () => true), turns = P.ROTOR.face - 0.12;
  const low = span(fixed, (q) => q > H.inner + 0.02 && q < turns), wide = span(fixed, (q) => q >= turns), face0 = span(rotor, (q) => q > H.inner + 0.02 && q < turns), rim0 = span(rotor, (q) => q >= turns), spin = span(balance, () => true);
  need(face0.lo - low.hi >= 0.08, `a part ${low.hi.toFixed(2)} high is in the way of the rotor, which hangs at ${face0.lo.toFixed(2)}`);
  need(rim0.lo - wide.hi >= 0.08, `a part ${wide.hi.toFixed(2)} high is in the way of the rotor's rim, which hangs at ${rim0.lo.toFixed(2)}`);
  need(spin.hi < 0.4 && spin.lo > Z.floor + 0.05, 'the balance touches the cock or the plate');
  need(rim0.far < D.backRingR - 0.15, `the rotor reaches ${rim0.far.toFixed(2)}, the back's ring stands at ${D.backRingR}`);
  need(whole.hi < 1.75 && span(rotor, (q) => q > H.shade).hi < 1.6 && whole.hi < -D.backGlassUp - 0.15, `it stands ${whole.hi.toFixed(2)} high, too near the glass`);
  need(whole.lo >= -D.moveTop - 1e-6, `it goes up to ${(-whole.lo).toFixed(2)}, into the dial's room`);

  // ---- the motion: the balance keeps the clock's time; the rotor hangs from its axis and swings back. Frozen, both stand as in Chopard's picture
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 26, drag: 1.4, rotor, clear: 326, bare: [] });
  const tick = (date, dt, camera) => { const a = frozen ? 0 : AMPLITUDE * beat(date, HZ).swing; balance.rotation.z = a; spring.userData.wind(a); rotor.rotation.z = hang.step(dt, camera, mv, frozen); balls.rotation.z = rotor.rotation.z / 2; };
  return { group, tick, dispose() { S.dispose(); spring.material.dispose(); } };
}
export default { buildMovement };
