// The rubber strap's pin buckle, satin titanium: an arched frame, the raised plate on its outer bar with Tudor's shield
// engraved, and the tang, bent like a flat S, which comes out through a hole of the strap and lies in the plate's notch.
//
// Built in the buckle's own frame and placed on the strap's path from strap.js: x across, a along the strap from the
// pivot P towards 6 o'clock, o outward from the wrist, mm. The path is straight there, so the buckle is rigid.
// Plan sizes are read off Tudor's square-on picture (ref/r2-rubber-strap-full-length-front-ablogtowatch.jpg, 33.9 px/mm);
// heights off ref/r2-rubber-strap-keeper-pin-buckle-fratello.jpg, where the same parts give the scale, so they are rougher.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, roundPoly, insetPoly } from '../../kit/geo.js';
import { Skin, STRAP, solveStrap } from './strap.js';

// NOT IN DIMS: every figure here, mm
const B = {
  half: 11.6, halfEnd: 11.4, halfBar: 11.38,   // [R] half width of the frame: half way, at the arms' ends, at the bar
  open: 8.99,                 // [R] half width of the opening
  armEnd: -1.9,               // [R] round ends of the arms
  bar0: 11.77, bar1: 17.05, bar1Side: 16.55,   // [R] the outer bar: inner edge, outer edge in the middle and by the corners
  corner: 1.85,               // [R]
  armR: 1.1,                  // [E] rounding of the arms' ends seen from the side
  pivotTop: 1.5, pivotLow: -1.05,              // [E] the arm is this high at the pivot...
  rise: 0.8,                  // [E] ...where it leans up at this slope, straightens and arches over...
  barThick: 1.9, tilt: -0.05,                  // [E] ...to this thickness at the bar, which slopes down a little to its edge
  barAir: 0.08,               // the bar rests on the strap
  bevel: 0.1,
  holeR: 0.42,                // [R] pin hole in each arm
  plateHalf: 5.1, plate0: 11.98, plate1: 19.0, plateSide: 18.75, plateUp: 0.5, plateR: 0.75,   // [R] plan, [E] how far it stands up
  notchHalf: 1.24, notch1: 14.2, notchR: 0.45,                                                 // [R]
  tangHalf: 1.1, tangTip: 13.9, tangThick: 1.0, tangTipThick: 0.85, tangLow: 0.4,              // [R] plan, [E] thickness
  bend: 5.4,                  // [R] the S-bend takes this length: dark from a 10.7 to 5.3 in Tudor's picture
  barrelR: 1.1,               // [R] the tang's round end shows to a -1.0
  sunk: 0.14, lean: 0.07,     // [E] depth of the engraving, and how far its walls lean in
};

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const slope = (f, a) => (f(a + 0.002) - f(a - 0.002)) / 0.004;

/** The shield, [R] off the square-on picture: outline, two small windows and the field below. [x, a], point to the watch. */
function shield() {
  const curve = (p, q, r, n) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, k = 1 - t; return [k * k * p[0] + 2 * k * t * q[0] + t * t * r[0], k * k * p[1] + 2 * k * t * q[1] + t * t * r[1]]; });
  const side = (x, top, waist, foot) => [[x, top], [x, waist], ...curve([x, waist], [x * 0.98, mix(waist, foot, 0.55)], [0, foot], 9)];
  const right = side(1.56, 18.41, 16.6, 14.51);
  const scoop = [...curve([-1.56, 18.41], [-0.8, 17.55], [0, 18.32], 8), ...curve([0, 18.32], [0.8, 17.55], [1.56, 18.41], 8).slice(0, -1)];
  const mirror = (l) => l.map(([x, a]) => [-x, a]);
  const f = side(1.14, 16.62, 16.3, 14.92);
  const field = [...f, ...mirror(f).reverse().slice(1)];
  const box = (s) => [[s * 0.16, 16.9], [s * 1.16, 16.9], [s * 1.16, 17.63], [s * 0.16, 17.63]];
  return { outline: [...right, ...mirror(right).reverse().slice(1), ...scoop], islands: [box(1), box(-1), field] };
}

/** Everything as numbers, with the checks. Pure maths. */
export function solveBuckle(S) {
  const k = S.buckle, long = S.long, bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const T = long.thick(STRAP.tipStart) / 2;                       // half the long piece's thickness by the buckle
  const strapTop = k.lift + T, strapLow = k.lift - T;
  // the bar's underside is a straight slope that rests on the strap at one place
  let low0 = -Infinity;
  for (let a = B.bar0; a <= B.bar1; a += 0.05) low0 = Math.max(low0, strapTop + B.barAir - B.tilt * (a - B.bar0));
  const arch = (end, bar) => (a) => {
    if (a >= B.bar0) return bar + B.tilt * (a - B.bar0);
    if (a <= 0) return end + B.rise * a;
    const t = a / B.bar0, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * end + (t3 - 2 * t2 + t) * B.bar0 * B.rise + (3 * t2 - 2 * t3) * bar + (t3 - t2) * B.bar0 * B.tilt;
  };
  const roundEnd = (a) => { const d = B.armEnd + B.armR - a; return d > 0 ? B.armR - Math.sqrt(Math.max(0, B.armR ** 2 - d * d)) : 0; };
  const rawTop = arch(B.pivotTop, low0 + B.barThick), rawLow = arch(B.pivotLow, low0);
  const top = (a) => rawTop(a) - roundEnd(a), low = (a) => rawLow(a) + roundEnd(a);
  const plateTop = (a) => rawTop(Math.max(a, B.bar0)) + B.plateUp;

  // the tang: low by the pivot, up through the hole, and on to the bar's top face in the notch
  const thick = (a) => mix(B.tangThick, B.tangTipThick, smooth((a - 9) / 3));
  const rest = (a) => rawTop(Math.max(a, B.bar0)) + 0.015 + thick(a) / 2 * Math.hypot(1, B.tilt);
  const line = (mid) => (a) => mix(B.tangLow, rest(a), smooth((a - mid) / B.bend + 0.5));
  let m0 = 6, m1 = 10;
  for (let i = 0; i < 40; i++) { const m = (m0 + m1) / 2; if (line(m)(STRAP.tangAt) > k.lift) m0 = m; else m1 = m; }
  const tang = line((m0 + m1) / 2), stand = (a) => thick(a) / 2 * Math.hypot(1, slope(tang, a));
  const tangTop = (a) => tang(a) + stand(a), tangLow = (a) => tang(a) - stand(a);

  // --- checks ---
  let gap = Infinity, arm = Infinity, press = 0, notch = Infinity;
  for (let a = B.bar0; a <= B.bar1; a += 0.1) gap = Math.min(gap, low(a) - strapTop);
  for (let a = B.armEnd; a <= B.bar0; a += 0.2) { const u = k.uP + a; if (u < STRAP.shortEnd) arm = Math.min(arm, B.open - S.short.width(u) / 2); arm = Math.min(arm, B.open - long.width(k.sAt(a)) / 2); }
  need(gap >= 0.05 && gap < 0.15, `the bar is ${gap.toFixed(3)} off the strap, not resting on it`);
  need(arm >= 0.05, `the arms are ${arm.toFixed(3)} from the strap's edges, under 0.05`);
  // where the tang goes through the strap it must stay in its hole; the rubber may be pressed by up to 0.2
  const reach = (STRAP.holeL + STRAP.holeStretch) / 2;
  for (let a = STRAP.tangAt - 3; a < STRAP.tangAt + 3; a += 0.02) for (const f of [tangTop, tangLow]) if (Math.abs(f(a) - k.lift) < T) press = Math.max(press, Math.abs(a - STRAP.tangAt) - reach);
  need(press < 0.2, `the tang runs ${press.toFixed(2)} into the end of its hole`);
  for (let a = 0; a < STRAP.tangAt - 3; a += 0.1) notch = Math.min(notch, strapLow - tangTop(a));
  need(notch >= 0.05, `the tang is ${notch.toFixed(3)} under the strap by the pivot`);
  need(tangLow(B.tangTip) - rawTop(B.tangTip) > 0.005 && tangLow(B.tangTip) - rawTop(B.tangTip) < 0.06, 'the tang does not rest on the bar');
  need(B.tangTip < B.notch1 - 0.05 && B.tangHalf < B.notchHalf, 'the tang does not fit the notch');
  need(2 * B.tangHalf < STRAP.holeW && 2 * B.tangHalf < STRAP.slotW, 'the tang is wider than its hole or its slot');
  const summary = { barGap: +gap.toFixed(3), armClear: +arm.toFixed(3), tangPress: +press.toFixed(3), tangUnderStrap: +notch.toFixed(3), barTop: +top(B.bar0).toFixed(2), plateTop: +plateTop(B.bar0).toFixed(2) };
  return { top, low, plateTop, tang, tangTop, tangLow, failures: bad, summary };
}

/** The round of a flat part: bevelled top and bottom edges and the wall between, along a closed outline of [x, a]. */
function rim(skin, put, outline, top, low, { bevel = B.bevel, skip = null, grey = () => 1 } = {}) {
  const n = outline.length, inner = insetPoly(outline, bevel), dir = [];
  for (let i = 0; i < n; i++) { const p = outline[i], q = outline[(i + 1) % n], m = Math.hypot(q[0] - p[0], q[1] - p[1]); if (m < 1e-7) throw new Error(`buckle: two points of an outline fall together at ${p}`); dir.push([(q[1] - p[1]) / m, -(q[0] - p[0]) / m]); }
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, own = dir[i];
    const at = (j, other) => { const d = dir[other]; return d[0] * own[0] + d[1] * own[1] > 0.75 ? [own[0] + d[0], own[1] + d[1]] : own; };
    const N = [at(i, (i + n - 1) % n), at(k, k)].map(v => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; });
    const end = Math.abs(own[1]) > 0.7;
    const row = (pts, h, up, g) => [i, k].map((j, e) => put(pts[j][0], pts[j][1], h(pts[j][1]), [N[e][0] * (up ? 0.7 : 1), N[e][1] * (up ? 0.7 : 1) - up * 0.7 * slope(up > 0 ? top : low, pts[j][1]) * Math.abs(up), up * 0.7], g, end && !up));
    skin.grid([row(inner, top, 1), row(outline, a => top(a) - bevel, 1)]);
    skin.grid([row(outline, a => low(a) + bevel, -1), row(inner, low, -1)]);
    if (!skip || !skip(i)) skin.grid([row(outline, a => top(a) - bevel, 0, grey(outline[i])), row(outline, a => low(a) + bevel, 0, grey(outline[i]) * 0.8)]);
  }
  return inner;
}

export function buildBuckle({ F, report }) {
  const S = solveStrap(), K = solveBuckle(S), P = S.buckle.at(0), group = new THREE.Group();
  group.name = 'buckle';
  report.warnings.push(...K.failures.map(f => `buckle: ${f}`));
  const metal = new Skin(), floor = new Skin();
  /** A point (x, a, o) with a normal given the same way; the grain runs along the strap, or across it on an `end` face. */
  const putter = (skin) => (x, a, o, n, grey = 1, end = false) => skin.v(
    [x, P.y + P.ty * a + P.ny * o, P.z + P.tz * a + P.nz * o], [n[0], n[1] * P.ty + n[2] * P.ny, n[1] * P.tz + n[2] * P.nz],
    (end ? x : a) / BRUSH_TILE, (end || Math.abs(n[0]) > 0.8 ? o + 20 : x) / BRUSH_TILE, grey);
  const put = putter(metal);
  const up = (f) => (x, a, grey) => put(x, a, f(a), [0, -slope(f, a), 1], grey), down = (f) => (x, a, grey) => put(x, a, f(a), [0, slope(f, a), -1], grey);

  // --- the frame: two boundary lines of the right half with matching points, from the arm's end round to the middle ---
  {
    const O = [], I = [], side = (a) => (a < 7 ? mix(B.half, B.halfEnd, ((7 - a) / 8.9) ** 2) : mix(B.half, B.halfBar, ((a - 7) / 8) ** 2));
    const holeA = 0.62, as = [-1.9, -1.86, -1.76, -1.6, -1.38, -1.12, -0.8, -holeA, holeA];
    for (let i = 1; i <= 14; i++) as.push(mix(holeA, B.bar0 - 0.15, i / 14));
    for (const a of as) { O.push([side(a), a]); I.push([B.open, a]); }
    const edge = (x) => mix(B.bar1, B.bar1Side, (x / 10) ** 2);
    const round = roundPoly([[side(12), 12], [B.halfBar, edge(B.halfBar), B.corner], [5, edge(5)]], 0, 10).slice(1, -1), nc = round.length;
    round.forEach((p, i) => { const q = (i + 1) / nc * Math.PI / 2; O.push(p); I.push([B.open - 0.15 + 0.15 * Math.cos(q), B.bar0 - 0.15 + 0.15 * Math.sin(q)]); });
    for (let i = 1; i <= 8; i++) { const x = mix(round.at(-1)[0], 0, i / 8); O.push([x, edge(x)]); I.push([mix(B.open - 0.15, 0, i / 8), B.bar0]); }
    const n = O.length, flip = (l) => l.map(([x, a]) => [-x, a]);
    // once round, anticlockwise in (x, a): up the right outside, down the left, and back along the opening
    const closed = [...O, ...flip(O).reverse().slice(1), ...flip(I), ...I.slice().reverse().slice(1)];
    const first = 2 * n - 1, isHole = (i) => i === 7 || i === first - 2 - 7;
    const inner = rim(metal, put, closed, K.top, K.low, { skip: isHole });
    const Oi = [inner.slice(0, n), inner.slice(n - 1, first).reverse()], Ii = [[...inner.slice(first + n).reverse(), inner[first + n - 1]], inner.slice(first, first + n)];
    for (const h of [0, 1]) for (const make of [up(K.top), down(K.low)]) metal.grid(Oi[h].map((p, i) => { const q = Ii[h][i]; return [0, 0.33, 0.67, 1].map(t => make(mix(q[0], p[0], t), mix(q[1], p[1], t))); }));
    // the pin hole in each arm's outside, with the pivot pin's end a little way in
    const ring = Array.from({ length: 24 }, (_, i) => [B.holeR * Math.cos(i / 12 * Math.PI), B.holeR * Math.sin(i / 12 * Math.PI)]), b = B.bevel;
    for (const sg of [-1, 1]) {
      const x = side(0);
      metal.fill([[-holeA, K.low(-holeA) + b], [holeA, K.low(holeA) + b], [holeA, K.top(holeA) - b], [-holeA, K.top(-holeA) - b]], [ring], ([a, o]) => put(sg * side(a), a, o, [sg, 0, 0]));
      const r = [0, 1].map(d => { const l = ring.map(([a, o]) => put(sg * (x - d * 0.45), a, o, [0, -a, -o], d ? 0.08 : 0.4)); return [...l, l[0]]; });
      metal.grid(r);
      metal.fill(ring, [], ([a, o]) => put(sg * (x - 0.3), a * 0.86, o * 0.86, [sg, 0, 0], 0.7));
      metal.fill(ring, [], ([a, o]) => put(sg * (x - 0.45), a, o, [sg, 0, 0], 0.08));
    }
  }

  // --- the plate, with the shield cut into it ---
  {
    const half = [[B.plateHalf + 0.05, B.plate0, 0.12], [B.plateHalf - 0.05, B.plateSide, B.plateR]], arcTop = [];
    for (let i = 1; i < 8; i++) { const x = mix(B.plateHalf - 0.9, -B.plateHalf + 0.9, i / 8); arcTop.push([x, mix(B.plate1, B.plateSide, (x / B.plateHalf) ** 2), 0]); }
    const flip = (l) => l.map(([x, a, r]) => [-x, a, r]).reverse(), nh = B.notchHalf;
    const outline = roundPoly([...half, ...arcTop, ...flip(half), [-nh, B.plate0, 0.1], [-nh, B.notch1, B.notchR], [nh, B.notch1, B.notchR], [nh, B.plate0, 0.1]], 0, 7);
    const low = (a) => K.low(Math.max(a, B.bar0)) + 0.02;          // its foot shows past the bar's outer edge
    const notch = (p) => (Math.abs(p[0]) < B.notchHalf + 0.05 && p[1] < B.notch1 + 0.05 ? 0.25 : 1);
    const inner = rim(metal, put, outline, K.plateTop, low, { bevel: 0.12, grey: notch });
    // shade in the corner where the plate stands on the bar
    for (const s of [-1, 1]) metal.grid(Array.from({ length: 7 }, (_, i) => mix(B.bar0 + 0.12, B.bar1 - 0.35, i / 6)).map(a => [[0, 0.2], [0.1, 0.45], [0.3, 1]].map(([d, g]) => put(s * (B.plateHalf - 0.02 + d), a, K.top(a) + 0.02, [0, -B.tilt, 1], g))));
    metal.fill([[-B.notchHalf, B.bar0 + 0.12], [B.notchHalf, B.bar0 + 0.12], [B.notchHalf, B.notch1], [-B.notchHalf, B.notch1]], [], ([x, a]) => put(x, a, K.top(a) + 0.003, [0, -B.tilt, 1], 0.25));
    const { outline: mark, islands } = shield(), t = K.plateTop, d = (a) => t(a) - B.sunk;
    metal.fill(inner, [mark], ([x, a]) => up(t)(x, a));
    metal.fill(inner, [], ([x, a]) => down(low)(x, a));
    for (const i of islands) metal.fill(i, [], ([x, a]) => up(t)(x, a));
    const mat = putter(floor);
    const foot = (line, turn) => insetPoly(line, turn * B.lean);
    const wind = (l) => (l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? l : l.slice().reverse());
    const cut = wind(mark), stand = islands.map(wind);
    floor.fill(foot(cut, 1), stand.map(i => foot(i, -1)), ([x, a]) => mat(x, a, d(a), [0, -B.tilt, 1]));
    for (const [line, turn] of [[cut, 1], ...stand.map(i => [i, -1])]) {
      const low = foot(line, turn);
      line.forEach((p, i) => {
        const j = (i + 1) % line.length, q = line[j], m = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) * turn / m, (q[0] - p[0]) * turn / m, 0.5];
        metal.grid([[put(p[0], p[1], t(p[1]), n, 0.5), put(q[0], q[1], t(q[1]), n, 0.5)], [put(...low[i], d(low[i][1]), n, 0.15), put(...low[j], d(low[j][1]), n, 0.15)]]);
      });
    }
  }

  // --- the tang and its round end about the pivot pin ---
  {
    const as = [0.4];
    for (let i = 1; i <= 34; i++) as.push(mix(0.4, B.tangTip - 0.5, i / 34));
    const right = [...as.map(a => [B.tangHalf, a]), ...roundPoly([[B.tangHalf, 10], [B.tangHalf, B.tangTip, 0.4], [0, B.tangTip + 0.03]], 0, 6).slice(1, -1), [0.35, B.tangTip + 0.02]];
    const closed = [...right, ...right.map(([x, a]) => [-x, a]).reverse()], n = right.length;
    // dark where it stands in the strap
    const deep = (a) => mix(0.45, 1, smooth(Math.abs(a - STRAP.tangAt + 0.4) / 1.6));
    const inner = rim(metal, put, closed, K.tangTop, K.tangLow);
    for (const make of [up(K.tangTop), down(K.tangLow)]) metal.grid(right.map((_, i) => { const p = inner[i], q = inner[2 * n - 1 - i]; return [make(q[0], q[1], deep(q[1])), make(p[0], p[1], deep(p[1]))]; }));
    const barrel = (r, x0, x1, grey, segs = 28) => {
      const ring = (x, k, nx) => { const l = []; for (let i = 0; i <= segs; i++) { const t = i / segs * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); l.push(put(x, r * k * c, r * k * s, [nx, c * (nx ? 0.6 : 1), s * (nx ? 0.6 : 1)], grey)); } return l; };
      metal.grid([ring(x0 + 0.08, 1, 0), ring(x1 - 0.08, 1, 0)]);
      metal.grid([ring(x0, 0.92, -1), ring(x0 + 0.08, 1, -1)]); metal.grid([ring(x1 - 0.08, 1, 1), ring(x1, 0.92, 1)]);
      for (const [x, s] of [[x0, -1], [x1, 1]]) metal.fill(Array.from({ length: segs }, (_, i) => [r * 0.92 * Math.cos(i / segs * 2 * Math.PI), r * 0.92 * Math.sin(i / segs * 2 * Math.PI)]), [], ([a, h]) => put(x, a, h, [s, 0, 0], grey));
    };
    barrel(B.barrelR, -B.tangHalf, B.tangHalf, 1);
    barrel(0.6, -B.open - 0.1, B.open + 0.1, 0.6, 14);
  }

  const add = (skin, material, name) => { const m = new THREE.Mesh(skin.geometry(), material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); };
  add(metal, F.tiAO, 'buckle-metal');
  add(floor, F.blast, 'buckle-engraving');
  const triangles = metal.triangles + floor.triangles;
  if (triangles > 20000) report.warnings.push(`buckle: ${triangles} triangles, over 20,000`);
  report.buckle = { triangles, ...K.summary };
  return { group };
}
