// The calibre 9R65 as it shows through the back: Spring Drive, 30 jewels, self-winding. Built as parts: the striped bridge
// with its raised outer arc, the glide wheel under its cock, the jewels in their gold settings, the ratchet wheel with its
// click, the going train's plate, the coil, the ball bearing and the rotor.
//
// Where the figures come from: Worn & Wound's straight picture of the back (40 px/mm), turned so that 12 is up and the
// crown is on the left. Two more pictures were laid on it by their screws and jewels, and the maker's picture of the bare
// calibre gave the side the rotor hides there. All x, y below are millimetres from the rotor's pivot in THAT view.
//
// Everything is laid out facing +Z in a group turned half a turn about Y, so a height here is minus the watch's z.
// Spring Drive has no balance and no hairspring. Its glide wheel runs one way, eight turns a second.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, arc, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { makeFinishes, wheel, jewel, screw, ringPts, gearOutline, crossings, centred, rotorSwing } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { NAME, GS_FLARED, markShapes, plainArc } from './letters.js';

// --- heights, from the striped bridge's face (0) towards the reader. NOT IN DIMS: only D.bridgeZ and D.rotorZ are; the
// steps between the layers are estimates that keep the order seen on the pictures
const FACE = -D.bridgeZ;
const Z = {
  arc: FACE + 0.35, cock: FACE - 0.32, pocket: FACE - 0.36, under: FACE - 0.5,
  crownWheel: FACE - 0.55, click: FACE - 0.6, band: FACE - 0.74, ratchet: FACE - 0.78, lobe: FACE - 0.95, ledge: FACE - 1.12,
  base: FACE - 1.45, floor: FACE - 1.7,
  rotor: -D.rotorZ, rotorUnder: -D.rotorZ - 0.73, hub: -D.rotorZ + 0.15,
};
// NOT IN DIMS: stripes, by the strongest period across the pictures: 25 degrees and 2.46 on the bridge (two pictures agree),
// 24.5 and 2.48 on the rotor when it hangs straight down
const STRIPE = { bridge: [25, 2.46, 1.46], rotor: [24.5, 2.48, 1.06] };     // degrees, width, where one ridge lies
const J1 = [-1.84, 9.27], J2 = [-2.46, 6.17], J3 = [-3.65, -3.28], RATCHET = [1.05, -7.07], CROWN_WHEEL = [5.7, -5.2], TRAIN = [10.87, -4.1];
const REST = 0;     // the rotor hangs towards 6 o'clock

// ------------------------------------------------------------------------------------------------- outlines

const polar = (r, deg) => [r * Math.cos(deg * DEG), r * Math.sin(deg * DEG)];
const arcDeg = (r, a, b, n = Math.max(2, Math.ceil(Math.abs(b - a) / 2.5))) => arc(0, 0, r, a * DEG, b * DEG, n);

/** A closed smooth line through points read off a picture. A point with a third entry is a sharp corner. */
function through(P, step = 0.13) {
  const n = P.length, out = [], d = (a, b) => [b[0] - a[0], b[1] - a[1]], unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const lean = (i, ahead) => {
    const p = P[i], a = d(P[(i + n - 1) % n], p), b = d(p, P[(i + 1) % n]);
    if (p[2]) return unit(ahead ? b : a);
    const la = Math.hypot(...a), lb = Math.hypot(...b);        // the tangent of the circle through three points
    return unit([a[0] / (la * la) + b[0] / (lb * lb), a[1] / (la * la) + b[1] / (lb * lb)]);
  };
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (p[2] && q[2]) { out.push([p[0], p[1]]); continue; }
    const m0 = lean(i, true), m1 = lean((i + 1) % n, false), k = Math.max(2, Math.ceil(l / step));
    for (let s = 0; s < k; s++) {
      const t = s / k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = (t3 - 2 * t2 + t) * l, h2 = 3 * t2 - 2 * t3, h3 = (t3 - t2) * l;
      out.push([h0 * p[0] + h1 * m0[0] + h2 * q[0] + h3 * m1[0], h0 * p[1] + h1 * m0[1] + h2 * q[1] + h3 * m1[1]]);
    }
  }
  return out;
}
/** Round off a closed line's corners: points `step` apart, each drawn towards its neighbours, over and over. */
function soft(P, step = 0.1, passes = 10) {
  let q = [];
  P.forEach((p, i) => { const b = P[(i + 1) % P.length], k = Math.max(1, Math.round(Math.hypot(b[0] - p[0], b[1] - p[1]) / step)); for (let s = 0; s < k; s++) q.push([p[0] + (b[0] - p[0]) * s / k, p[1] + (b[1] - p[1]) * s / k]); });
  for (let n = 0; n < passes; n++) q = q.map((p, i) => { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  return q;
}
const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
const mirrored = (p) => p.map(([x, y, c]) => [-x, y, c]).reverse();

const geo = (P, N, U) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
};

/**
 * A plate with diamond-cut edges: a flat top at z1, then one FLAT facet all round, `bevel` wide seen from above and `drop`
 * deep, then a wall down to z0. The kit's plate() rolls its edge over softly; this movement's edges are cut mirrors.
 * The outline and the holes are given as they were read: the edge of the flat top. Returns { top, edge }.
 */
function cut(outline, { holes = [], z0, z1, bevel = 0.3, drop = bevel * 0.8, holeBevel = bevel, holeDrop = holeBevel * 0.8 }) {
  const loops = [ccw(outline), ...holes.map((h) => ccw(h))], P = [], N = [], U = [], EP = [], EN = [], EU = [];
  const flat = loops.flat(), V = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(loops[0]), loops.slice(1).map(V))) {
    const A = flat[a], B = flat[b], C = flat[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const v of up ? [A, B, C] : [A, C, B]) { P.push(v[0], v[1], z1); N.push(0, 0, 1); U.push(v[0], v[1]); }
  }
  loops.forEach((loop, li) => {
    const n = loop.length, s = li ? -1 : 1, w = li ? holeBevel : bevel, dz = Math.min(li ? holeDrop : drop, z1 - z0);
    const foot = w > 0 ? insetPoly(loop, -s * w) : loop;
    const face = loop.map((p, i) => { const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [s * (q[1] - p[1]) / l, -s * (q[0] - p[0]) / l]; });
    const at = (e, o) => { const a = face[e], b = face[(o + n) % n]; if (a[0] * b[0] + a[1] * b[1] < 0.86) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    const len = Math.hypot(w, dz) || 1, rows = w > 0 ? [[loop, z1, foot, z1 - dz, dz / len, w / len]] : [];
    if (z1 - dz > z0 || !(w > 0)) rows.push([foot, w > 0 ? z1 - dz : z1, foot, z0, 1, 0]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = at(i, i - 1), nb = at(i, i + 1);
      for (const [hi, zh, lo, zl, side, up] of rows) {
        const q = [[lo[i], zl, na], [lo[j], zl, nb], [hi[j], zh, nb], [hi[i], zh, na]];
        for (const k of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const [p, z, m] = q[k]; EP.push(p[0], p[1], z); EN.push(m[0] * side, m[1] * side, up); EU.push(p[0], p[1]); }
      }
    }
  });
  return { top: geo(P, N, U), edge: geo(EP, EN, EU), loops };
}

// ------------------------------------------------------------------------------------------------- letters

/** Stands in for a canvas: letters.js draws its strokes on it and they come out as lines in millimetres. */
export function strokePen() {
  let m = [1, 0, 0, 1, 0, 0], path = []; const kept = [], strokes = [];
  const put = (x, y) => path.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
  return {
    strokes, lineWidth: 1,
    save() { kept.push(m); }, restore() { m = kept.pop(); },
    translate(x, y) { m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; },
    beginPath() { path = []; }, moveTo: put, lineTo: put,
    stroke() {
      // a point given twice (a line running into a curve) has no direction and would swell the stroke; at a sharp turn
      // (N, M, A) a new stroke starts, each a little longer, or the legs would thin out towards the tip
      const w = this.lineWidth, p = path.filter((q, i) => !i || Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) > 1e-4);
      const to = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] + (b[0] - a[0]) / l * d, b[1] + (b[1] - a[1]) / l * d]; };
      let from = 0;
      const cutAt = (i, end) => { if (i <= from) return; const q = p.slice(from, i + 1); if (from) q[0] = to(q[1], q[0], w * 0.18); if (!end) q[q.length - 1] = to(q[q.length - 2], q[q.length - 1], w * 0.18); strokes.push({ p: q, w }); from = i; };
      for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1]; if (((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.hypot(c[0] - b[0], c[1] - b[1]) < -0.2) cutAt(i, false); }
      cutAt(p.length - 1, true);
    },
  };
}
/** Strokes as engraved grooves: two walls that lean in to the middle, so each letter catches the light as a cut does. */
export function grooves(strokes, z, lean = 0.45) {
  const P = [], N = [], U = [], c = Math.cos(lean), s = Math.sin(lean);
  strokes.forEach(({ p, w }, k) => {
    const zz = z + (k % 4) * 0.002, n = p.length;       // strokes that cross do not lie in one plane
    const dir = p.map((a, i) => { const b = p[Math.min(i + 1, n - 1)], e = p[Math.max(i - 1, 0)], u = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; };
      const f = i < n - 1 ? u(a, b) : u(e, a), g = i > 0 ? u(e, a) : f, x = f[0] + g[0], y = f[1] + g[1], l = Math.hypot(x, y) || 1, half = Math.max(0.55, (f[0] * x + f[1] * y) / l);
      return [-y / l, x / l, w / 2 / half]; });
    for (let i = 0; i < n - 1; i++) for (const side of [1, -1]) {
      const a = p[i], b = p[i + 1], A = dir[i], B = dir[i + 1], ao = [a[0] + side * A[0] * A[2], a[1] + side * A[1] * A[2]], bo = [b[0] + side * B[0] * B[2], b[1] + side * B[1] * B[2]];
      const q = side > 0 ? [[a, A], [b, B], [bo, B], [a, A], [bo, B], [ao, A]] : [[b, B], [a, A], [ao, A], [b, B], [ao, A], [bo, B]];
      for (const [v, m] of q) { P.push(v[0], v[1], zz); N.push(-side * m[0] * s, -side * m[1] * s, c); U.push(v[0], v[1]); }
    }
  });
  return geo(P, N, U);
}
/** One letter at each angle, tops towards the pivot, as all the words on this movement stand. */
function ringWord(pen, list, r, cap, weight) {
  for (const [ch, deg] of list) {
    if (ch !== 'a') { plainArc(pen, ch, r, deg, cap, { weight, inward: true }); continue; }
    pen.save(); pen.translate(...polar(r, deg)); pen.rotate(deg * DEG + Math.PI / 2); pen.translate(-0.32 * cap, -cap / 2);
    pen.lineWidth = weight * cap;                       // the calibre's own A has a flat top
    for (const path of [[[0.04, 0], [0.16, 0.93], [0.48, 0.93], [0.6, 0]], [[0.1, 0.36], [0.54, 0.36]]]) { pen.beginPath(); path.forEach(([x, y]) => pen.lineTo(x * cap, y * cap)); pen.stroke(); }
    pen.restore();
  }
}
/** Spread a word's letters evenly between two angles. */
const even = (word, a, b) => [...word].map((ch, i) => [ch, a + (b - a) * i / (word.length - 1)]).filter((c) => c[0] !== ' ');

// ------------------------------------------------------------------------------------------------- the build

export async function buildMovement({ F, frozen, report }) {
  const group = new THREE.Group(), works = new THREE.Group();
  group.name = 'movement'; works.name = 'works'; works.rotation.y = Math.PI; group.add(works);
  const K = makeFinishes({ polished: F.steel });
  // the kit's finishes in this watch's metal and room
  const metal = (m, k = 0.8) => { if (F.room) m.envMap = F.room; m.envMapIntensity = k; return m; };
  /** finish.js takes the lamps' warm tint off its metals in a shader hook. A clone or a kit finish has to be given it again. */
  const toneAs = (m, from) => {
    const first = m.onBeforeCompile, key = m.customProgramCacheKey, kit = !!m.userData.finish;
    m.onBeforeCompile = (s, renderer) => { if (kit) first.call(m, s, renderer); from.onBeforeCompile(s, renderer); };
    m.customProgramCacheKey = () => (kit ? key.call(m) + ' ' : '') + from.customProgramCacheKey(); return m;
  };
  const striped = ([deg, width, at]) => metal(K.stripes({ width, angle: deg * DEG, dish: 0.27, color: COL.plate, roughness: 0.22, relief: 0.05, tone: 0.1, centre: [-Math.sin(deg * DEG) * at, Math.cos(deg * DEG) * at] }));
  // the cut edges: a trace of plain reflection under the mirror, so that one turned to a dark corner is grey and not black
  const facet = toneAs(F.steel.clone(), F.steel); facet.metalness = 0.82;
  // sampled on the pictures: the two stones in gold settings are a darker, bluer red than F.jewel
  const ruby = F.jewel.clone(); ruby.color.set(0x8a2c50); ruby.vertexColors = true;
  // a softer gloss: in the display case every lamp drew its own white speck on the stones
  const stone = F.jewel.clone(); for (const j of [ruby, stone]) { j.roughness = 0.3; j.clearcoat = 0.7; j.clearcoatRoughness = 0.22; }
  const mats = {
    stripes: striped(STRIPE.bridge),
    arc: metal(K.circular({ width: 2.9, r0: 10.1, dish: 0.05, color: COL.plate, roughness: 0.24, relief: 0.06, tone: 0.12 })),
    cock: metal(K.brushed({ angle: -57 * DEG, fine: 0.07, color: 0xc4c1ba, relief: 0.14, tone: 0.26 })),
    plates: metal(K.brushed({ angle: -48 * DEG, fine: 0.05, color: 0xb3b1ab, relief: 0.08, tone: 0.18 }), 0.7),
    base: metal(K.brushed({ angle: 40 * DEG, fine: 0.06, color: 0x4c4a46, relief: 0.07, tone: 0.16 }), 0.6),
    sun: metal(K.sunburst({ rays: 700, ownCentre: true, color: COL.plate })),
    // what lies flat faces the reader and would mirror the dark behind him: it is satin on the watch too
    flats: metal(K.grain({ color: 0xd3d4d5, roughness: 0.27, relief: 0.05, fine: 0.05 })), ruby,
    steel: facet, gold: F.gold, jewel: stone, dark: F.dark,
    copper: metal(new THREE.MeshPhysicalMaterial({ color: 0xc8704a, metalness: 1, roughness: 0.34 })),
  };
  const still = {}, loose = (g) => (g.index ? g.toNonIndexed() : g);
  /** Part a steel piece into its flat faces and the rest. */
  const parted = (g) => {
    const s = loose(g), n = s.attributes.normal.array, t = n.length / 9, out = [[], []];
    for (let i = 0; i < t; i++) out[(n[9 * i + 2] + n[9 * i + 5] + n[9 * i + 8]) / 3 > 0.95 ? 0 : 1].push(i);
    return out.map((list) => geo(...['position', 'normal', 'uv'].map((k) => { const a = s.attributes[k], w = a.itemSize * 3; return list.flatMap((i) => Array.from(a.array.subarray(i * w, i * w + w))); })));
  };
  const put = (name, ...list) => {
    if (name !== 'steel') { (still[name] ||= []).push(...list.map(loose)); return; }
    for (const g of list) { const [flat, rest] = parted(g); (still.flats ||= []).push(flat); (still.steel ||= []).push(rest); }
  };
  const plate = (name, outline, opt) => { const p = cut(outline, opt); put(name, p.top); put('steel', p.edge); return p; };
  const slotted = (at, r, z1, deg, tall = 0.35) => { const s = screw(at, r, z1 - tall, z1, deg, { slot: 0.09, bevel: 0.05 }); put('steel', s.head); put('dark', s.slot); };
  const turned = (name, at, z, runs, segs = 48) => put(name, lathe(runs, { segs }).translate(at[0], at[1], z));
  const pin = (at, r, z) => turned('steel', at, z, [[[r, -0.3], [r, -0.04]], [[r, -0.04], [r - 0.05, 0], [r * 0.4, 0.015], [0, 0.02]]], 24);

  // --- the ground: the main plate's body, its dark rim, and the plate under everything
  put('dark', lathe([[[0, -D.movementTopZ], [14.9, -D.movementTopZ]], [[14.9, -D.movementTopZ], [14.9, Z.floor]], [[14.9, Z.floor], [0, Z.floor]]], { segs: 96 }));
  const ground = cut(ringPts(14.85, 144), { z0: Z.floor - 0.1, z1: Z.base, bevel: 0 }); put('base', ground.top); put('dark', ground.edge);

  // --- the striped bridge with its two windows, two countersunk jewels and the bearing's bore
  const pocket = through([[-5.83, 6.0], [-5.58, 6.5], [-5.0, 6.8], [-3.6, 6.9], [-3.17, 7.28], [-2.5, 7.46], [-1.83, 7.28], [-1.4, 6.92], [-0.6, 6.7], [0.02, 6.33], [0.2, 5.75], [-0.17, 5.12], [-1, 4.75], [-1.83, 4.42], [-2.67, 3.9], [-3.33, 3.32], [-4, 3.13], [-4.67, 3.5], [-5.4, 4.5], [-5.78, 5.3]]);
  const kidney = through([[-8.58, -4.06], [-8.3, -3.43], [-7.8, -3.1], [-7.1, -2.98], [-6.4, -2.52], [-5.9, -2.52], [-5.3, -2.98], [-4.7, -3.64], [-4.22, -4.26], [-4.2, -4.9], [-4.7, -5.44], [-5.5, -5.7], [-6.57, -5.6], [-7.6, -5.17], [-8.36, -4.6]]);
  const J4 = [5.35, -4.85], P4 = [4.44, -3.0], S1 = [-7.15, -2.35], S2 = [4.37, 1.37];
  const bridge = cut(through([
    [5.85, -6.05, 1], [6.4, -5.0], [7.0, -3.4], [8.3, -0.55], [8.9, 0.3], [9.55, 0.8, 1], [11.35, 1.5, 1],
    ...arcDeg(11.5, 9, 81, 24).map((p, i, a) => (i === 0 || i === a.length - 1 ? [...p, 1] : p)),
    [1.42, 10.35, 1], [1.38, 9.75], [1, 9.1], [0.17, 8.4], [-1.1, 7.98], [-2.67, 7.9], [-4, 8.1], [-5.33, 8.86, 1],
    ...arcDeg(11.5, 126, 222, 34).map((p, i, a) => (i === 0 || i === a.length - 1 ? [...p, 1] : p)),
    [-6.7, -7.7, 1], [-6.05, -7.35, 1], [-5.74, -6.85], [-5.1, -6.6], [-4.14, -6.02], [-3.1, -5.48], [-1.78, -5.08], [0, -4.92], [1.5, -4.94], [3.2, -5.24], [4.6, -5.66]]),
  { holes: [pocket, kidney, ringPts(4.02, 72), ringPts(0.82, 32, ...J3), ringPts(0.76, 32, ...J4), ringPts(0.74, 32, ...P4), ringPts(0.56, 24, ...S1), ringPts(0.34, 20, ...S2)],
    z0: Z.under, z1: FACE, bevel: 0.34, drop: 0.3, holeBevel: 0, holeDrop: 0 });
  put('stripes', bridge.top); put('steel', bridge.edge);
  // each hole's own facet: the windows' are the widest on the watch
  const rimCut = (loop, w, drop) => { const c = ccw(loop), foot = insetPoly(c, w), n = c.length, P = [], N = [], U = [], len = Math.hypot(w, drop);
    const nn = c.map((_, i) => { const a = c[(i + n - 1) % n], b = c[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n;
      for (const [hi, zh, lo, zl, side, up] of [[c, FACE, foot, FACE - drop, drop / len, w / len], [foot, FACE - drop, foot, Z.under - 0.25, 1, 0]]) {
        const q = [[lo[i], zl, nn[i]], [lo[j], zl, nn[j]], [hi[j], zh, nn[j]], [hi[i], zh, nn[i]]];
        for (const k of [0, 2, 1, 0, 3, 2]) { const [v, z, m] = q[k]; P.push(v[0], v[1], z); N.push(m[0] * side, m[1] * side, up); U.push(v[0], v[1]); } } }
    put('steel', geo(P, N, U)); return foot; };
  const wells = [rimCut(pocket, 0.44, 0.34), rimCut(kidney, 0.42, 0.34)];
  rimCut(ringPts(4.02, 72), 0.12, 0.1);
  for (const [at, r, w] of [[J3, 0.82, 0.24], [J4, 0.76, 0.2], [P4, 0.74, 0.2], [S1, 0.56, 0.12], [S2, 0.34, 0.06]]) rimCut(ringPts(r, 32, ...at), w, w);

  // --- the raised arc along its outside: two pieces, parted by the glide wheel's pocket
  const A = [-9.54, 7.35], B = [-6.98, -8.93], S3 = [11.65, 2.17], H = [-11.24, 1.61];
  const inner = 10.4, seat = (at, r) => ringPts(r + 0.22, 36, ...at);
  plate('arc', through([
    [...polar(12.4, 124.6), 1], ...arcDeg(12.4, 127, 136.5, 5), [...polar(12.45, 137.5), 1], [...polar(13.0, 138.6), 1], ...arcDeg(13.0, 140, 145, 3), [...polar(13.0, 146.4), 1], [...polar(12.45, 147.5), 1],
    ...arcDeg(12.4, 149, 212, 24), ...arcDeg(12.25, 216, 230, 5), [-7.1, -10.05, 1], [-6.05, -9.85, 1], [-5.72, -9.05, 1], [-6.2, -8.0], ...arcDeg(inner, 226, 125, 40), [...polar(inner, 122.4), 1]]),
  { holes: [seat(A, 0.8), seat(B, 0.77), ringPts(0.55, 32, ...H)], z0: FACE - 0.2, z1: Z.arc, bevel: 0.32, drop: 0.36, holeBevel: 0.18, holeDrop: 0.16 });
  plate('arc', through([
    [...polar(12.95, 5.6), 1], ...arcDeg(12.95, 8, 83, 32), [...polar(12.95, 85.8), 1], [0.78, 12.3], [1.12, 11.7], [1.1, 11.2], [1.62, 10.4, 1], ...arcDeg(10.45, 79, 8, 30), [10.42, 1.0, 1]]),
  { holes: [seat(S3, 0.74)], z0: FACE - 0.2, z1: Z.arc, bevel: 0.3, drop: 0.36, holeBevel: 0.18, holeDrop: 0.16 });
  slotted(A, 0.79, Z.arc - 0.03, 94); slotted(B, 0.76, Z.arc - 0.03, 98); slotted(S3, 0.73, Z.arc - 0.03, 80);
  put('dark', new THREE.CircleGeometry(0.6, 28).toNonIndexed().translate(H[0], H[1], FACE + 0.02));

  // --- the ball bearing the rotor turns on
  turned('steel', [0, 0], FACE, [
    [[3.93, -0.35], [3.93, 0.02]], [[3.93, 0.02], [3.86, 0.1], [3.6, 0.13]], [[3.6, 0.13], [3.48, 0.02]], [[3.48, 0.02], [3.4, 0.02]], [[3.4, 0.02], [3.36, 0.1]],
    [[3.36, 0.1], [3.12, 0.1]], [[3.12, 0.1], [3.1, 0.07], [3.08, 0.1]], [[3.08, 0.1], [2.62, 0.1]], [[2.62, 0.1], [2.54, 0.02], [2.54, -0.3]],
    [[2.3, -0.3], [2.3, 0.14]], [[2.3, 0.14], [2.22, 0.2], [1.6, 0.2]], [[1.55, 0.2], [1.55, 0.7]]], 120);
  put('dark', lathe([[[2.6, FACE - 0.22], [2.2, FACE - 0.22]]], { segs: 48 }));
  for (let i = 0; i < 14; i++) { const p = polar(2.42, i * 360 / 14 + 8); put('steel', new THREE.SphereGeometry(0.15, 10, 8).translate(p[0], p[1], FACE - 0.12)); }

  // --- jewels. Two sit in gold settings held by a gold clip, three in polished steel rings
  const goldJewel = (at, z, turn) => {
    // a turned cup, the stone domed in it, and a flat gold spring bent round three sides of the stone to hold it
    turned('gold', at, z, [[[0.95, -0.3], [0.95, 0.03]], [[0.95, 0.03], [0.93, 0.07], [0.87, 0.09], [0.81, 0.07]], [[0.81, 0.07], [0.79, -0.1]], [[0.79, -0.1], [0.6, -0.16], [0.5, -0.2]]], 56);
    const c = Math.cos(turn * DEG), s = Math.sin(turn * DEG); let line = [[-0.83, 0.0], [-0.64, 0.03], [-0.55, 0.2], [-0.38, 0.47], [-0.18, 0.56], [0.12, 0.52], [0.4, 0.4], [0.53, 0.2], [0.55, -0.05], [0.48, -0.22], [0.53, -0.4], [0.66, -0.52]];
    for (let k = 0; k < 2; k++) line = line.flatMap((p, i) => i === line.length - 1 ? [p] : [i ? [0.75 * p[0] + 0.25 * line[i + 1][0], 0.75 * p[1] + 0.25 * line[i + 1][1]] : p, [0.25 * p[0] + 0.75 * line[i + 1][0], 0.25 * p[1] + 0.75 * line[i + 1][1]]]);      // bent wire has no corners
    const side = (q) => line.map((p, i) => { const e = line[Math.max(i - 1, 0)], f = line[Math.min(i + 1, line.length - 1)], l = Math.hypot(f[0] - e[0], f[1] - e[1]), x = p[0] - q * (f[1] - e[1]) / l, y = p[1] + q * (f[0] - e[0]) / l; return [at[0] + x * c - y * s, at[1] + x * s + y * c]; });
    const spring = cut([...side(0.03), ...side(-0.03).reverse()], { z0: z - 0.18, z1: z + 0.04, bevel: 0.012 }); put('gold', spring.top, spring.edge);
    const stone = lathe([[[0.56, -0.19], [0.5, -0.11], [0.38, -0.05], [0.22, -0.015], [0.1, -0.01]], [[0.1, -0.01], [0.07, -0.05], [0, -0.06]]], { segs: 40 }).toNonIndexed().translate(at[0], at[1], z);
    const p = stone.attributes.position, tint = []; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - at[0], p.getY(i) - at[1]), v = d < 0.085 ? 0.18 : d < 0.3 ? 0.5 + d : 1.15 - 1.3 * (d - 0.3); tint.push(v, v, v * 1.05); }
    stone.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); put('ruby', stone);
  };
  goldJewel(J1, Z.cock + 0.02, 0); goldJewel(J2, Z.pocket + 0.02, -62);
  const plainJewel = (at, r, z, ring = 0.12) => { const j = jewel(at, r, z, { chaton: ring, segs: 28 }); put('jewel', j.stone); put('steel', j.pivot, j.chaton); };
  plainJewel(J3, 0.43, FACE - 0.16, 0.14); plainJewel(J4, 0.43, FACE - 0.2, 0.12);
  pin(P4, 0.5, FACE - 0.05); pin(S1, 0.36, FACE - 0.12); pin(S2, 0.22, FACE - 0.03);
  turned('dark', S1, FACE - 0.1, [[[0.16, 0.005], [0, 0.005]]], 16);

  // --- the glide wheel's cock and the lobe in the second window: straight grain, bright edges
  plate('cock', through([[-6.95, 11.35, 1], [-6.15, 11.3, 1], [-5.5, 10.42], [-4.67, 9.75], [-3.95, 9.47], [-3.5, 9.5], [-3.26, 9.92], [-2.72, 10.5], [-1.84, 10.76], [-0.9, 10.45], [-0.36, 9.5], [-0.42, 8.7], [-0.6, 7.9, 1], [-4.2, 7.8, 1], [-5.7, 8.8], [-6.7, 10.2]]),
    { holes: [ringPts(0.96, 40, ...J1)], z0: Z.cock - 0.35, z1: Z.cock, bevel: 0.07, holeBevel: 0 });
  plate('cock', through([[-4.02, 6.6], [-4.04, 5.9], [-3.75, 5.2], [-3.2, 4.72], [-2.5, 4.45], [-2.0, 4.0, 1], [0.6, 4.4, 1], [0.6, 7.6, 1], [-3.6, 7.7, 1]]),
    { holes: [ringPts(0.96, 40, ...J2)], z0: Z.pocket - 0.35, z1: Z.pocket, bevel: 0.07, holeBevel: 0 });
  const geared = (at, z1, o, name = 'gold') => { const w = wheel({ z0: -0.18, z1: 0, bevel: 0.04, ...o }); for (const g of [w.top, w.edge]) g.translate(at[0], at[1], z1); if (name === 'gold') put('gold', w.top, w.edge); else { put(name, w.top); put('steel', w.edge); } };
  geared(J2, Z.pocket - 0.42, { r: 2.95, teeth: 80, depth: 0.2, rim: 0.62, hub: 1.0, spokes: 5, spokeW: 0.5, phase: 0.3 });
  geared([-6.95, -2.35], FACE - 0.72, { r: 1.75, teeth: 33, depth: 0.26, rim: 0.4, hub: 0.6, spokes: 0 }, 'steel');
  geared([-3.55, -5.3], FACE - 0.8, { r: 1.55, teeth: 30, depth: 0.24, spokes: 0 }, 'steel');
  slotted([-6.5, -5.1], 0.6, FACE - 0.95, 20, 0.2);

  // --- the ratchet wheel on the barrel, its click, and the wheel beside it
  const sun = (p, at) => { for (const g of [p.top, p.edge]) g.translate(at[0], at[1], 0); (still.sun ||= []).push(centred(p.top, at)); put('steel', p.edge); };
  // NOT IN DIMS: about 71 teeth, by the period along the part of the rim that two pictures show
  sun(cut(gearOutline(4.45, 71, 0.27), { holes: [ringPts(1.24, 40)], z0: Z.ratchet - 0.24, z1: Z.ratchet, bevel: 0, holeBevel: 0.06 }), RATCHET);
  sun(cut(gearOutline(2.55, 58, 0.16), { holes: [ringPts(0.4, 24)], z0: Z.crownWheel - 0.14, z1: Z.crownWheel, bevel: 0, holeBevel: 0.05 }), CROWN_WHEEL);
  slotted(RATCHET, 1.05, Z.ratchet + 0.04, 62); put('dark', new THREE.CircleGeometry(1.3, 32).toNonIndexed().translate(RATCHET[0], RATCHET[1], Z.ratchet - 0.2));
  plate('steel', through([[-5.78, -7.7], [-5.68, -8.35], [-5.3, -8.75], [-4.85, -8.87], [-4.42, -9.12], [-4.08, -9.6], [-3.82, -9.55], [-3.87, -8.85], [-3.76, -8.15], [-3.52, -7.55], [-2.96, -7.27, 1], [-3.37, -7.08, 1], [-3.42, -6.3], [-3.4, -5.4, 1], [-5.0, -6.0, 1], [-5.55, -7.0]], 0.15),
    { z0: Z.click - 0.22, z1: Z.click, bevel: 0.06 });
  slotted([-4.93, -7.88], 0.78, Z.click + 0.07, 72, 0.2);
  plate('plates', [[-6.6, -6.2], [-1.0, -4.6], [-1.0, -8.9], [-2.4, -9.32], [-4.5, -10.15], [-5.6, -10.1], [-6.8, -8.6]], { z0: Z.base - 0.1, z1: Z.ledge, bevel: 0.05 });

  // --- the band from the last screw down past the bridge, the going train's plate, and the wheel under it
  plate('plates', through([[12.6, 0.62, 1], [10.95, 0.2], [10.05, -0.55], [9.5, -1.6], [9.45, -2.9], [9.6, -3.7], [9.45, -4.7], [8.7, -6.4, 1], [6.9, -7.2, 1], [7.6, -2.5, 1], [8.2, 1.4, 1], [12.0, 1.6, 1]]),
    { z0: Z.band - 0.3, z1: Z.band, bevel: 0.14 });
  plate('plates', through([[9.6, 0.3, 1], [10.4, 0.1], [10.9, -0.4], [11.15, -1.15], [11.2, -1.65], [12.2, -2.05], [12.8, -2.95], [12.96, -4], [12.55, -5.1], [11.9, -5.9], [11.4, -7.2, 1], [8.4, -8, 1], [8.4, -2, 1]]),
    { z0: Z.lobe - 0.2, z1: Z.lobe, bevel: 0.07 });
  for (const at of [[10.2, -1.2], TRAIN, [10.3, -6.6]]) plainJewel(at, 0.33, Z.lobe + 0.03, 0.05);
  for (const at of [[10.4, -2.1], [12.2, -3.95], [10.5, -5.75]]) pin(at, 0.28, Z.lobe + 0.02);
  geared([11.75, 1.15], Z.lobe - 0.02, { r: 1.5, teeth: 24, depth: 0.24, spokes: 0 }, 'plates');    // only its teeth show, below the screw
  plainJewel([11.15, 0.1], 0.3, Z.lobe + 0.12, 0.05);
  geared(TRAIN, Z.lobe - 0.2, { r: 2.6, teeth: 58, depth: 0.2, rim: 0.5, spokes: 0 }, 'plates');

  // --- behind the glide wheel: the stator's plates, a screw, and the coil that feeds the regulator
  plate('plates', through([[-6.6, 11.6, 1], [-4.9, 10.4, 1], [-3.35, 12.2, 1], [-3.5, 14.1, 1], [-7.2, 12.7, 1]]), { z0: Z.floor, z1: FACE - 0.95, bevel: 0.08 });
  plate('plates', through([[-3.05, 12.1, 1], [-2.2, 11.6, 1], [0.6, 11.9, 1], [1.4, 13.4, 1], [1.3, 14.5, 1], [-3.1, 14.2, 1]]), { z0: Z.floor, z1: FACE - 0.98, bevel: 0.08 });
  slotted([-0.05, 13.45], 0.64, FACE - 0.9, 40, 0.15);
  const wound = []; for (let i = 0; i <= 150; i++) { const t = i / 150; wound.push([0.56 + 0.035 * Math.abs(Math.sin(t * Math.PI * 37)), t * 7.0 - 3.5]); }
  put('copper', lathe([wound], { segs: 20 }).rotateX(Math.PI / 2).rotateZ(56.5 * DEG).translate(...polar(13.75, 56.5), FACE - 1.05));

  // --- words. Gold in the grooves of two of them, the maker's name plain
  const goldPen = strokePen(), plain = strokePen();
  ringWord(goldPen, [['T', 21.9], ['H', 27.4], ['I', 31.2], ['R', 34.8], ['T', 39.6], ['Y', 44.4], ['J', 51.9], ['E', 56.0], ['W', 60.9], ['E', 65.6], ['L', 70.0], ['S', 74.4]], 11.65, 0.9, 0.15);
  ringWord(goldPen, even('9R65a JaPaN', 15.6, 74.4), 9.0, 0.95, 0.15);
  ringWord(plain, even('SEIKO', 151.4, 164.4), 11.55, 0.8, 0.14);
  ringWord(plain, [...even('TIME', 179.2, 190.0), ...even('CORP', 196.8, 207.2), ['.', 210], ['2', 215.8]], 11.35, 0.8, 0.14);
  const onArc = (k) => Math.hypot(...k.p[0]) > 10.3;
  put('gold', grooves(goldPen.strokes.filter(onArc), Z.arc + 0.012), grooves(goldPen.strokes.filter((k) => !onArc(k)), FACE + 0.012));
  put('steel', grooves(plain.strokes, Z.arc + 0.012, 0.6));

  for (const [name, list] of Object.entries(still)) { const m = new THREE.Mesh(merge(list), mats[name]); m.name = `movement ${name}`; works.add(m); }

  // soft shade where one plate stands over another: a dark fringe under the edges, nothing at its far side
  const dusk = new THREE.MeshBasicMaterial({ color: 0x050506, transparent: true, vertexColors: true, depthWrite: false });
  const fringe = (loops, z, w, a0) => {
    const P = [], C = [], I = [];
    for (const [loop, out] of loops) {
      const c = ccw(loop), n = c.length, k = P.length / 3;
      let far = c;                                       // in small steps, eased each time: one long step folds over in a tight corner
      for (let q = 0; q < 8; q++) { far = insetPoly(far, -out * w / 8); far = far.map((p, i) => { const e = far[(i + n - 1) % n], f = far[(i + 1) % n]; return [(e[0] + 2 * p[0] + f[0]) / 4, (e[1] + 2 * p[1] + f[1]) / 4]; }); }
      for (let i = 0; i < n; i++) { P.push(c[i][0], c[i][1], z, far[i][0], far[i][1], z); C.push(1, 1, 1, a0, 1, 1, 1, 0); const a = k + 2 * i, b = k + 2 * ((i + 1) % n); if (out > 0) I.push(a, a + 1, b + 1, a, b + 1, b); else I.push(a, b + 1, a + 1, a, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v, i) => +(i % 3 === 2)), 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, dusk); m.renderOrder = 2; return m;
  };
  works.add(Object.assign(fringe([[insetPoly(bridge.loops[0], -0.34), 1], ...wells.map((w) => [w, -1])], Z.under - 0.03, 0.55, 0.7), { name: 'movement dusk' }));

  // --- the glide wheel: a gold ring on three arms. At eight turns a second the arms are a shimmer, so they thin out while it runs
  const glide = new THREE.Group(); glide.name = 'glide wheel'; glide.position.set(J1[0], J1[1], FACE - 0.72); works.add(glide);
  const rim = cut(ringPts(2.88, 96), { holes: [ringPts(2.42, 80)], z0: -0.3, z1: 0, bevel: 0.07, holeBevel: 0.05 });
  const ringGold = metal(K.circular({ width: 0.42, r0: 2.42, dish: 0.12, color: COL.gold, roughness: 0.25, relief: 0.07, tone: 0.12 }));
  glide.add(new THREE.Mesh(rim.top, ringGold), new THREE.Mesh(rim.edge, F.gold));
  const armMat = F.gold.clone(), arms = cut(ringPts(2.47, 72), { holes: crossings(0.6, 2.4, 3, 0.5, { phase: 42 * DEG, steps: 14 }).map((h) => ccw(h)), z0: -0.2, z1: -0.06, bevel: 0, holeBevel: 0.03 });
  if (!frozen) { armMat.transparent = true; armMat.opacity = 0.4; armMat.depthWrite = false; }
  glide.add(new THREE.Mesh(merge([arms.top, arms.edge]), armMat));

  // --- the rotor, drawn hanging straight down
  const rotor = new THREE.Group(); rotor.name = 'rotor'; works.add(rotor);
  const half = [[12.5, -0.34, 1], [11.9, -0.34], [11.2, -0.44], [10.5, -0.78], [9.95, -1.3], [9.6, -1.68], [9.2, -1.76], [8.6, -1.5, 1], [1.75, 1.42, 1]];
  const top = 12.5, right = half, left = mirrored(half);
  const outline = through([...right, [0.95, 1.72], [0, 1.84], [-0.95, 1.72], ...left, ...arcDeg(top, 181.6, 358.4, 60).slice(1, -1)]);
  const fin = [[1.48, -2.1], [1.62, -1.76], [2.1, -1.7], [2.95, -1.82], [5.2, -2.42], [7.2, -3.12], [8.0, -3.55], [8.3, -4.0], [8.05, -4.55], [7.2, -5.28], [5.7, -5.92], [4.1, -6.26], [3.72, -6.12], [3.5, -5.55], [2.95, -4.75], [2.2, -4.12], [1.62, -3.85], [1.48, -3.5]];
  const finR = soft(through(fin)), finL = soft(through(mirrored(fin)));
  const RIVET = [[0, -11.8], [11.38, -2.06], [-11.38, -2.06]];
  const body = cut(outline, { holes: [finR, finL, ringPts(1.78, 48)], z0: Z.rotorUnder, z1: Z.rotor, bevel: 0.13, drop: 0.13 });
  const rot = { stripes: [body.top], steel: [body.edge], rim: [], hub: [], dark: [], ink: [] };
  const sector = (r0, r1) => [...arcDeg(r1, 181, 359, 72), ...arcDeg(r0, 359, 181, 60)];
  const heavy = cut(sector(12.62, D.rotorR - 0.12), { z0: Z.rotorUnder, z1: Z.rotor - 0.08, bevel: 0.1 }), skirt = cut(sector(13.45, D.rotorR - 0.12), { z0: FACE - 0.5, z1: Z.rotorUnder + 0.1, bevel: 0.1 });
  rot.rim.push(heavy.top, heavy.edge, skirt.top, skirt.edge);
  for (const at of RIVET) rot.steel.push(loose(lathe([[[0.47, 0], [0.45, 0.012]], [[0.45, 0.012], [0, 0.013]]], { segs: 28 }).translate(at[0], at[1], Z.rotor + 0.012)));
  // the hub: a turned disc with three screws' ends and the pivot in it
  const ends = [92, 211, 332].map((a) => polar(1.17, a));
  const hub = cut(ringPts(1.6, 72), { holes: [ringPts(0.34, 24), ...ends.map((p) => ringPts(0.27, 20, ...p))], z0: Z.rotorUnder - 0.2, z1: Z.hub, bevel: 0.1, holeBevel: 0.05 });
  rot.hub.push(hub.top); rot.steel.push(hub.edge);
  rot.dark.push(loose(new THREE.CircleGeometry(1.5, 32).translate(0, 0, Z.hub - 0.12)), loose(lathe([[[1.8, Z.rotor - 0.12], [1.6, Z.rotor - 0.12]]], { segs: 48 })));
  for (const [p, r] of [[[0, 0], 0.26], ...ends.map((e) => [e, 0.19])]) rot.steel.push(loose(lathe([[[r, -0.12], [r, -0.03]], [[r, -0.03], [r * 0.75, 0.01], [r * 0.3, 0.015]], [[r * 0.3, 0.015], [0, -0.03]]], { segs: 20 }).translate(p[0], p[1], Z.hub - 0.03)));
  // GS over Grand Seiko, cut in and filled dark blue: the fill's edge leans inwards, as the wall of a groove does
  for (const [mark, w, y] of [[GS_FLARED, 3.3, -6.93], [NAME, 11.45, -9.52]]) {
    const g = new THREE.ExtrudeGeometry(markShapes(mark, w / 100, 0, y), { depth: 0.004, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: 1, curveSegments: 1 });
    const n = g.attributes.normal, p = g.attributes.position;
    for (let i = 0; i < n.count; i++) if (n.getZ(i) < 0.98) { const l = Math.hypot(n.getX(i), n.getY(i)) || 1; n.setXYZ(i, -n.getX(i) / l * 0.6, -n.getY(i) / l * 0.6, 0.8); }
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(0, p.getZ(i)) + Z.rotor + 0.003);
    rot.ink.push(loose(g));
  }
  // NOT IN finish.js: the ink sampled on the pictures is (18, 18, 37), darker than F.engraved
  const ink = F.engraved.clone(); ink.color.set(0x14183c);
  const flat = [], cutEdge = []; for (const g of rot.steel) { const [f, e] = parted(g); flat.push(f); cutEdge.push(e); }
  rot.flats = flat; rot.steel = cutEdge;
  const rotMats = { flats: mats.flats, stripes: striped(STRIPE.rotor), steel: facet, rim: metal(K.grain({ color: 0x96989a, roughness: 0.36, fine: 0.05 }), 0.7), hub: metal(K.grain({ color: COL.plate, roughness: 0.2, relief: 0.1 })), dark: F.dark, ink };
  for (const x of new Set([...Object.values(mats), ...Object.values(rotMats)])) if (x.userData.finish) toneAs(x, F.plate);
  for (const [name, list] of Object.entries(rot)) { const m = new THREE.Mesh(merge(list.map(loose)), rotMats[name]); m.name = `rotor ${name}`; rotor.add(m); }
  rotor.add(Object.assign(fringe([[outline, 1], [finR, -1], [finL, -1]], Z.rotorUnder - 0.04, 0.4, 0.45), { name: 'rotor dusk' }));
  rotor.rotation.z = REST;

  if (!(Z.rotorUnder - Z.arc >= 0.15)) report.warnings.push('movement: the rotor touches the arc bridge');
  if (D.rotorR + 0.1 > 14.9) report.warnings.push('movement: the rotor touches the back\'s wall');

  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 34, drag: 1.5, rotor, clear: 11 });
  return {
    group,
    spin(v) { if (!frozen) hang.kick(v); },   // index.js calls this when the back is pressed; keep it
    tick(date, dt, camera) {
      rotor.rotation.z = hang.step(dt, camera, works, frozen);
      if (frozen) return;
      glide.rotation.z = -TAU * ((date.getTime() % 125) / 125);
    },
    dispose() { for (const m of [...Object.values(mats), ...Object.values(rotMats), dusk, armMat, ringGold]) if (!Object.values(F).includes(m)) m.dispose(); },
  };
}
