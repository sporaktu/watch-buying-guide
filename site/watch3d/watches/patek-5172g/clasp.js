// The white gold fold-over clasp, closed. What shows is the round cover: a softly convex ring holding a pierced Calatrava cross, which touches it
// only at the tips of its four arms. An ear runs down past the strap's edge on each side of the ring to the cross pin; under the leather lie the two
// folded blades. In the order the metal runs: the short piece's bar at P, the long blade (next to the wrist), the fold's hinge, the short blade back
// on top of it (next to the leather), and the pin in the ears, whose blade carries the peg that stands up through the strap's hole. The short blade's
// round catch snaps into the long blade's round hole and shows there from the wrist side.
//
// Frame: (a, x, o): a along the strap's closed curve from P (u = S.uP + a), x across, o out from the curve; at() puts it into the watch's axes.
// Sources: "macro" maker-001-clasp-01 and maker-010-clasp-01, turned front on through the cross's four tips (6.55 mm from its middle: from the ring,
// 1.43 of them, and the 16 mm strap beside it); "open" deployant-2019-5172g-oblique-left and Monochrome's picture of the open clasp. [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, insetPoly, polyArea } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { smooth } from './band.js';

const TIP = 6.55;                       // NOT IN DIMS: macro: from the cross's middle to the tip of an arm
const RING = { sit: 0.03, crest: 1.75, z0: 0.35, z1: 1.35 };   // NOT IN DIMS: [E] macro: the ring's height over the leather and where the cross hangs in it
const PIN = { o: 0.62, r: 0.5, hole: 0.64 };                    // NOT IN DIMS: [E] the pin's height over the curve; macro: its hole in the ear is 1.3 across
const EAR = { in: 8.22, out: 9.12, top: 3.7, end: 1.15 };       // NOT IN DIMS: macro: the ear's half length under the ring and its round end; its thickness [E]
const LONG = { o0: -0.85, o1: 0.07, half: 5.6, tongue: 2.1 }, SHORT = { o0: 0.17, o1: 1.12, half: 5.2 };   // NOT IN DIMS: [E] the two blades
const CATCH = { back: 7, r: 2.55 };     // NOT IN DIMS: open: the round catch, 0.45 of the blade's width across, near the fold
const EYE = { a: 14.2, x: -3.5, r: 0.55 };   // NOT IN DIMS: open: the small hole near the 9 o'clock edge, 13 to 15 on from the catch
const PEG = 0.78;                       // NOT IN DIMS: [E] the peg in the strap's hole (its radius; the hole's is 0.95)

const mix = (a, b, t) => a + (b - a) * t, range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

// One half of the arm that points up, read off the two macros (their mean, left and right): from the tip to where the next arm begins, in tip radii.
// A null starts a corner; between corners the line is smooth.
const ARM = [
  [[0, 1], [0.036, 0.982], [0.07, 0.945], [0.095, 0.9], [0.104, 0.85], [0.098, 0.795], [0.082, 0.745], [0.069, 0.7], [0.069, 0.675], [0.08, 0.66], [0.098, 0.656], [0.122, 0.664], [0.155, 0.685], [0.2, 0.714], [0.245, 0.73],
    [0.29, 0.724], [0.33, 0.701], [0.36, 0.662], [0.375, 0.61], [0.373, 0.558], [0.356, 0.508], [0.326, 0.458], [0.287, 0.41], [0.247, 0.37], [0.216, 0.334], [0.2, 0.3], [0.19, 0.268], [0.166, 0.246], [0.142, 0.262], [0.135, 0.295],
    [0.143, 0.338], [0.163, 0.382], [0.184, 0.428], [0.196, 0.475], [0.194, 0.516], [0.175, 0.546], [0.142, 0.558], [0.106, 0.55], [0.078, 0.524], [0.063, 0.48], [0.0595, 0.42]],
  [[0.0595, 0.42], [0.0595, 0.25], [0.0595, 0.085]], [[0.0595, 0.085], [0.063, 0.069], [0.0665, 0.0665]],
];
const spline = (p, per) => {
  const out = [], at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < per; k++) { const t = k / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); }
  return out;
};
/** The Calatrava cross's outline, anticlockwise, its four tips `size` from the middle. strap.js stamps the same one into the lining. */
export function calatrava(size, per = 3) {
  const half = ARM.flatMap((run, i) => spline(run, i === 1 ? 1 : i === 2 ? 2 : per)); half.push(ARM[2][2]);
  const arm = [...half.slice(1).reverse(), ...half.map(([x, y]) => [-x, y])].slice(0, -1), out = [];    // from the corner at the arm's right to the one at its left
  for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; for (const [x, y] of arm) out.push([(x * c - y * s) * size, (x * s + y * c) * size]); }
  const clean = out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > size * 1e-4; });
  return polyArea(clean) < 0 ? clean.reverse() : clean;
}

/** Grids with given normals, gathered into one geometry. at(i, j) -> [point, normal, uv?]; each grid is wound the way its normals point. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.I = []; }
  grid(ni, nj, at) {
    const P = this.P, N = this.N, k0 = P.length / 3; let vote = 0; const quads = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const [p, n, u] = at(i, j); P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); this.U.push(u ? u[0] : p[0] / 9, u ? u[1] : (p[1] + p[2]) / 9); }
    const area = (a, b, c) => { const v = (k, m) => P[k * 3 + m]; const ux = v(b, 0) - v(a, 0), uy = v(b, 1) - v(a, 1), uz = v(b, 2) - v(a, 2), wx = v(c, 0) - v(a, 0), wy = v(c, 1) - v(a, 1), wz = v(c, 2) - v(a, 2); return [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; };
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
      const a = k0 + i * nj + j, b = a + nj, c = b + 1, d = a + 1;
      for (const t of [[a, b, d], [b, c, d]]) { const g = area(...t); if (Math.hypot(...g) < 1e-9) continue; quads.push(t); for (const k of t) vote += g[0] * N[k * 3] + g[1] * N[k * 3 + 1] + g[2] * N[k * 3 + 2]; }
    }
    for (const [a, b, c] of quads) if (vote > 0) this.I.push(a, b, c); else this.I.push(a, c, b);
    return this;
  }
  add(g, m) { if (m) g.applyMatrix4(m); const k0 = this.P.length / 3, p = g.attributes; for (const v of p.position.array) this.P.push(v); for (const v of p.normal.array) this.N.push(v); for (const v of p.uv.array) this.U.push(v); if (g.index) for (const v of g.index.array) this.I.push(v + k0); else for (let i = 0; i < p.position.count; i++) this.I.push(i + k0); return this; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); return g; }
}

export async function buildClasp({ F, S, report }) {
  const group = new THREE.Group(), o = S.o, own = [], bright = new Skin(), flats = new Skin(), cut = new Skin(), dark = new Skin();
  const at = (a, x, h) => { const q = S.loop(S.uP + a); return [x, q.P[0] + q.N[0] * h, q.P[1] + q.N[1] * h]; };
  const way = (a, x, t, n) => { const q = S.loop(S.uP + a); return unit([x, q.T[0] * t + q.N[0] * n, q.T[1] * t + q.N[1] * n]); };
  /** A matrix with its z along +-N (or along x) at a point of the frame. */
  const stand = (a, x, h, z = 'up') => { const q = S.loop(S.uP + a), X = new THREE.Vector3(1, 0, 0), T = new THREE.Vector3(0, ...q.T), N = new THREE.Vector3(0, ...q.N), m = new THREE.Matrix4(); if (z === 'up') m.makeBasis(X, T, N); else if (z === 'down') m.makeBasis(X.clone().negate(), T, N.clone().negate()); else m.makeBasis(T, N, X); return m.setPosition(...at(a, x, h)); };
  const fold = o.claspLen, seat = S.lift(S.sP - o.pinAt) + S.faces(S.sP - o.pinAt).top - RING.sit;      // the cover's underside, a hair into the leather

  // ---------------------------------------------------------------- the round cover
  const rm = (o.ringR + o.ringIn) / 2 - 0.02, crown = range(-90, 78, 26).map((d) => { const c = Math.sin(d * DEG), s = Math.cos(d * DEG); return [rm - 0.03 + (o.ringR - rm + 0.03) * -Math.sign(c) * Math.abs(c) ** 0.9 * (c < 0 ? 1 : 0.93), 0.42 + (RING.crest - 0.42) * Math.abs(s) ** 0.9]; });
  const land = [o.ringIn + 0.16, crown[crown.length - 1][1]];
  const ring = lathe([[[o.ringIn, 0], [o.ringR - 0.22, 0]], [[o.ringR - 0.22, 0], [o.ringR - 0.07, 0.06], [o.ringR - 0.01, 0.2], ...crown], [crown[crown.length - 1], land, [o.ringIn + 0.03, land[1] - 0.05]], [[o.ringIn + 0.03, land[1] - 0.05], [o.ringIn, land[1] - 0.1], [o.ringIn, 0]]], { segs: 144 });
  const cover = stand(o.pinAt, 0, seat); bright.add(ring, cover);

  // the cross: a flat polished face with its edges just broken, and square-cut sides left as cut
  const line = calatrava(TIP), top = insetPoly(line, 0.05), n = line.length, V = (p, z) => new THREE.Vector3(p[0], p[1], z).applyMatrix4(cover).toArray(), W = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(cover).toArray();
  const out = line.map((p, i) => { const a = line[(i + n - 1) % n], b = line[(i + 1) % n]; return unit([b[1] - a[1], a[0] - b[0]]); });
  const domed = (p) => W(p[0] / 48, p[1] / 48, 1);           // a hand-polished flat is never quite one: without this it mirrors one single tone
  cut.grid(n + 1, 2, (i, j) => { const p = line[i % n], e = out[i % n]; return [V(p, j ? RING.z1 - 0.05 : RING.z0), W(e[0], e[1], 0)]; });
  bright.grid(n + 1, 2, (i, j) => { const p = (j ? top : line)[i % n], e = out[i % n], d = j ? 0.35 : 0.9; return [V(p, RING.z1 - (j ? 0 : 0.05)), W(e[0] * d, e[1] * d, 1)]; });
  const plate = (skin, poly, z, dir) => { const k0 = skin.P.length / 3; for (const p of poly) { skin.P.push(...V(p, z)); skin.N.push(...(dir > 0 ? domed(p) : W(0, 0, -1))); skin.U.push(p[0] / 9, p[1] / 9); } for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(...p)), [])) { const A = poly[a], B = poly[b], C = poly[c], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0; skin.I.push(k0 + a, ...(ccw === dir > 0 ? [k0 + b, k0 + c] : [k0 + c, k0 + b])); } };
  plate(flats, top, RING.z1, 1); plate(cut, line, RING.z0, -1);

  // ---------------------------------------------------------------- the two ears and the cross pin
  const high = seat + 0.32, drop = high - PIN.o;
  // the ear's outline round the pin: how far it reaches in the direction w (0 along the strap, 90 up to the ring)
  // round the pin at its low end, and from where a straight side touches that round, along the side up to the ring
  const slant = Math.hypot(drop, EAR.top), touch = Math.atan2(drop, EAR.top) - Math.acos(EAR.end / slant);
  const reach = (w) => { let v = ((w % TAU) + TAU) % TAU; if (v > 1.5 * Math.PI) v -= TAU; if (v > Math.PI / 2) v = Math.PI - v; const c = Math.cos(v - touch); return v <= touch ? EAR.end : Math.min(c > 1e-6 ? EAR.end / c : 99, v > 1e-6 ? drop / Math.sin(v) : 99); };
  const TN = 145, turn = Array.from({ length: TN }, (_, i) => i * 2.5 * DEG), corner = Math.atan2(drop, EAR.top); for (const w of [corner, Math.PI - corner]) { const i = turn.reduce((b, v, k) => (Math.abs(v - w) < Math.abs(turn[b] - w) ? k : b), 0); turn[i] = w; }
  for (const e of [1, -1]) {
    // the outer face follows the ring's round wall at the top and is flat at the pin
    const face = (a, h) => { const k = smooth((h - PIN.o - 1.0) / (seat - PIN.o - 0.8)), r = Math.sqrt(Math.max(1, (o.ringR - 0.05) ** 2 - a * a)); return mix(EAR.out, Math.min(r, EAR.out + 0.1), k); };
    const spot = (w, d) => [d * Math.cos(w), PIN.o + d * Math.sin(w)], put = (a, h, x) => at(o.pinAt + a, e * x, h), B = 0.14;
    const nf = (a, h) => { const s = 0.05, da = (face(a + s, h) - face(a - s, h)) / (2 * s), dh = (face(a, h + s) - face(a, h - s)) / (2 * s); return way(o.pinAt + a, e, -da, -dh); };
    const rim = (w) => { const s = 0.01, p = spot(w - s, reach(w - s)), q = spot(w + s, reach(w + s)); return unit([q[1] - p[1], p[0] - q[0]]); };
    const ds = Array.from({ length: 11 }, (_, i) => i / 10);
    bright.grid(TN, ds.length, (i, j) => { const w = turn[i], [a, h] = spot(w, mix(PIN.hole + 0.12, reach(w) - B, ds[j])); return [put(a, h, face(a, h)), nf(a, h)]; });
    bright.grid(TN, 5, (i, j) => { const w = turn[i], g = j * 22.5 * DEG, r = rim(w), [a, h] = spot(w, reach(w) - B + B * Math.sin(g)), f = nf(a, h), s = way(o.pinAt, 0, r[0], r[1]); return [put(a, h, face(...spot(w, reach(w) - B)) - B * (1 - Math.cos(g))), unit(f.map((v, k) => v * Math.cos(g) + s[k] * Math.sin(g)))]; });
    bright.grid(TN, 2, (i, j) => { const w = turn[i], r = rim(w), [a, h] = spot(w, reach(w)); return [put(a, h, j ? EAR.in : face(...spot(w, reach(w) - B)) - B), way(o.pinAt, 0, r[0], r[1])]; });
    bright.grid(TN, 2, (i, j) => { const [a, h] = spot(turn[i], j ? PIN.hole : reach(turn[i])); return [put(a, h, EAR.in), way(o.pinAt + a, -e, 0, 0)]; });
    // the hole: its rim bevelled, the pin's domed end just inside
    bright.grid(TN, 2, (i, j) => { const w = turn[i], [a, h] = spot(w, j ? PIN.hole : PIN.hole + 0.12); return [put(a, h, face(a, h) - (j ? 0.12 : 0)), way(o.pinAt, e * 0.7, -0.7 * Math.cos(w), -0.7 * Math.sin(w))]; });
    dark.grid(TN, 2, (i, j) => { const w = turn[i], [a, h] = spot(w, PIN.hole); return [put(a, h, j ? EAR.in : EAR.out - 0.12), way(o.pinAt, 0, -Math.cos(w), -Math.sin(w))]; });
  }
  /** A bar across the strap with softly domed ends. */
  const bar = (a, h, r, x0, x1, dome = 0.18) => { const L = x1 - x0; bright.add(lathe([[[0.001, 0], [r * 0.55, dome * 0.22], [r * 0.85, dome * 0.62], [r, dome]], [[r, dome], [r, L - dome]], [[r, L - dome], [r * 0.85, L - dome * 0.62], [r * 0.55, L - dome * 0.22], [0.001, L]]], { segs: 32 }), stand(a, x0, h, 'side')); };
  bar(o.pinAt, PIN.o, PIN.r, -EAR.out + 0.2, EAR.out - 0.2);
  bar(0, 0, o.pivotR, -7.92, 7.92);

  // ---------------------------------------------------------------- the blades
  /** A blade between a0 and a1 along the curve, half(a) wide, from o0 to o1, with round holes [{ a, x, r, long }] cut through. */
  const blade = (a0, a1, half, o0, o1, holes) => {
    const B = 0.13, st = new Set([...range(a0, 9, Math.max(1, Math.round((9 - a0) / 0.35))).filter((a) => a >= a0), ...range(a0, a1, Math.round((a1 - a0) / 0.8)).filter((a) => a > 9.3 || a === a0)].filter((a) => !holes.some((h) => Math.abs(a - h.a) < h.r + (h.long || 0) + 0.25)));
    for (const h of holes) for (const d of range(0, 180, 20)) { const c = -Math.cos(d * DEG) * h.r; st.add(h.a + c + (c < -1e-9 ? -1 : 1) * (h.long || 0)); if (h.long && Math.abs(c) < 1e-9) st.add(h.a - h.long); }
    const A = [...st].sort((p, q) => p - q), m = A.length, holeAt = (a) => holes.find((h) => Math.abs(a - h.a) <= h.r + (h.long || 0) + 1e-9);
    const gap = (a) => { const h = holeAt(a); if (!h) return 0; const d = Math.max(0, Math.abs(a - h.a) - (h.long || 0)); return Math.sqrt(Math.max(0, h.r ** 2 - d * d)); };
    const mid = (a) => { const s = [...holes].sort((p, q) => p.a - q.a); if (!s.length) return 0; const h = holeAt(a); if (h) return h.x; let i = s.findIndex((q) => q.a > a); if (i === 0) return s[0].x * smooth((a - a0 - 2) / (s[0].a - s[0].r - a0 - 2.5)); if (i < 0) return s[s.length - 1].x; const p = s[i - 1], q = s[i], l = p.a + p.r + (p.long || 0), r = q.a - q.r - (q.long || 0); return mix(p.x, q.x, (a - l) / (r - l)); };
    for (const [h, d] of [[o1, 1], [o0, -1]]) for (const e of [1, -1]) flats.grid(m, 5, (i, j) => { const a = A[i], x = mix(mid(a) + e * gap(a), e * (half(a) - B), j / 4); return [at(a, x, h), way(a, 0.22 * x / half(a), 0, d)]; });
    const lean = (a) => { const s = (half(Math.min(a1, a + 0.1)) - half(Math.max(a0, a - 0.1))) / 0.2, l = Math.hypot(1, s); return [1 / l, -s / l]; };
    for (const e of [1, -1]) bright.grid(m, 8, (i, j) => { const a = A[i], up = j < 4, g = (up ? j : 7 - j) * 30 * DEG, [nx, nt] = lean(a); return [at(a, e * (half(a) - B + B * Math.sin(g)), up ? o1 - B + B * Math.cos(g) : o0 + B - B * Math.cos(g)), way(a, e * nx * Math.sin(g), nt * Math.sin(g), (up ? 1 : -1) * Math.cos(g))]; });
    for (const [a, d] of [[a0, -1], [a1, 1]]) bright.grid(2, 5, (i, j) => [at(a, mix(-half(a) + B, half(a) - B, j / 4), i ? o1 : o0), way(a, 0, d, 0)]);
    for (const h of holes) { const g = 41; bright.grid(g, 2, (i, j) => { const w = TAU * i / (g - 1), c = Math.cos(w), s = Math.sin(w), a = h.a + c * h.r + (h.long ? Math.sign(Math.abs(c) < 1e-9 ? 0 : c) * h.long : 0); return [at(a, h.x + s * h.r, j ? o1 : o0), way(a, -s, -c, 0)]; }); }
  };
  const holeA = fold - CATCH.back;
  // the long blade: a tongue through the notch in the leather at P, then its full width, its corners cropped at the fold
  const wideL = (a) => (mix(LONG.tongue, LONG.half, smooth((a - 2.6) / 5.4))) - 1.1 * smooth((a - fold + 2.4) / 1.6), wideS = (a) => mix(3.2, SHORT.half, smooth((a - o.pinAt - 0.2) / 2)) - 0.7 * smooth((a - fold + 2.4) / 1.6);
  blade(0.55, fold - 0.45, wideL, LONG.o0, LONG.o1, [{ a: EYE.a, x: EYE.x, r: EYE.r }, { a: holeA, x: 0, r: CATCH.r }]);
  blade(o.pinAt + 0.25, fold - 0.45, wideS, SHORT.o0, SHORT.o1, []);
  dark.grid(2, 25, (i, j) => { const w = TAU * j / 24; return [at(EYE.a + i * 0.7 * Math.cos(w), EYE.x + i * 0.7 * Math.sin(w), SHORT.o0 - 0.05), way(EYE.a, 0, 0, -1)]; });
  /** A knuckle round a pin, its ends broken. */
  const knuckle = (a, h, r, x0, x1) => { const L = x1 - x0, b = 0.09; bright.add(lathe([[[0.001, 0], [r - b, 0]], [[r - b, 0], [r, b]], [[r, b], [r, L - b]], [[r, L - b], [r - b, L]], [[r - b, L], [0.001, L]]], { segs: 40 }), stand(a, x0, h, 'side')); };
  knuckle(0, 0, 0.98, -LONG.tongue, LONG.tongue); knuckle(o.pinAt, PIN.o, 0.54, -7.7, 7.7);
  const fr = (SHORT.o1 - LONG.o0) / 2, fo = (SHORT.o1 + LONG.o0) / 2, fh = LONG.half - 1.1;
  knuckle(fold, fo, fr, -fh, -fh * 0.42); knuckle(fold, fo, fr, -fh * 0.42 + 0.05, fh * 0.42 - 0.05); knuckle(fold, fo, fr, fh * 0.42, fh);
  // the peg through the strap's hole
  bright.add(lathe([[[PEG, 0], [PEG, 1.55], [PEG * 0.92, 1.75], [PEG * 0.7, 1.88], [PEG * 0.35, 1.95], [0.001, 1.97]]], { segs: 32 }), stand(o.pinAt, 0, SHORT.o1 - 0.1));
  // the catch in the long blade's round hole, seen from the wrist: a domed button in a ring split into six
  const under = stand(holeA, 0, SHORT.o0 + 0.02, 'down'), deep = SHORT.o0 + 0.02 - LONG.o0 - 0.1;
  bright.add(lathe([[[0.92, 0], [0.92, deep - 0.12], [0.8, deep - 0.03], [0.55, deep + 0.03], [0.28, deep + 0.06], [0.001, deep + 0.07]]], { segs: 40 }), under);
  bright.add(lathe([[[1.42, 0], [1.42, deep - 0.3]], [[1.42, deep - 0.3], [1.12, deep - 0.3]], [[1.12, deep - 0.3], [1.12, 0]]], { segs: 48 }), under);
  for (let k = 0; k < 6; k++) bright.add(lathe([[[2.3, 0], [2.3, deep - 0.1], [2.22, deep]], [[2.22, deep], [1.72, deep]], [[1.72, deep], [1.64, deep - 0.08], [1.64, 0]]], { segs: 10, phi0: (k * 60 + 5) * DEG, phiLen: 50 * DEG }), under);
  for (let k = 0; k < 12; k++) { const w = ((k >> 1) * 60 + (k & 1 ? 55 : 5)) * DEG, c = Math.cos(w), s = Math.sin(w), d = k & 1 ? 1 : -1, q = (r, z) => new THREE.Vector3(r * c, r * s, z).applyMatrix4(under).toArray(); bright.grid(2, 2, (i, j) => [q(i ? 2.28 : 1.66, j ? deep - 0.03 : 0), new THREE.Vector3(-s * d, c * d, 0).transformDirection(under).toArray()]); }
  dark.grid(2, 33, (i, j) => { const w = TAU * j / 32, r = i * CATCH.r; return [new THREE.Vector3(r * Math.cos(w), r * Math.sin(w), 0.03).applyMatrix4(under).toArray(), new THREE.Vector3(0, 0, 1).transformDirection(under).toArray()]; });

  // ---------------------------------------------------------------- the maker's name, cut into the long blade's outer face: the leather and the short blade hide it while the clasp is closed
  const EN = { a: 17.5, long: 17, wide: 6 }, px = 48, cv = document.createElement('canvas'); cv.width = EN.long * px; cv.height = EN.wide * px;
  const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.fillStyle = '#000'; c2.fillRect(0, 0, cv.width, cv.height); c2.fillStyle = '#fff';
  c2.setTransform(px, 0, 0, -px, cv.width / 2, cv.height / 2 - 0.95 * px); letters(c2, 'PATEK PHILIPPE', 1.35, { weight: 500, fit: 14.6 }); c2.setTransform(px, 0, 0, -px, cv.width / 2, cv.height / 2 + 1.15 * px); letters(c2, 'GENEVE', 1.0, { weight: 500, fit: 5.6 });
  const ink = c2.getImageData(0, 0, cv.width, cv.height).data, wd = cv.width, hg = cv.height, tone = new Uint8Array(wd * hg * 4), val = (i, j) => ink[(Math.min(hg - 1, Math.max(0, j)) * wd + Math.min(wd - 1, Math.max(0, i))) * 4] / 255;
  for (let j = 0; j < hg; j++) for (let i = 0; i < wd; i++) { const e = ((hg - 1 - j) * wd + i) * 4, v = val(i, j), lit = 0.5 + 0.5 * Math.max(-1, Math.min(1, val(i + 2, j + 2) - val(i - 2, j - 2))); tone[e] = tone[e + 1] = tone[e + 2] = 40 + 60 * lit; tone[e + 3] = 215 * v; }
  const tex = new THREE.DataTexture(tone, wd, hg); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
  const letter = new Skin().grid(25, 5, (i, j) => { const a = EN.a + EN.long * (i / 24 - 0.5), x = -EN.wide * (j / 4 - 0.5); return [at(a, x, LONG.o1 + 0.02), way(a, 0, 0, 1), [i / 24, j / 4]]; });
  const cutInk = new THREE.MeshStandardMaterial({ name: 'engraving', map: tex, transparent: true, depthWrite: false, metalness: 0.6, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); own.push(tex, cutInk);

  // the large flat faces: the same gold, its polish a touch softer, so that they carry the room's light as a gradient
  const broad = F.gold.clone(); broad.name = 'white gold, broad faces'; broad.roughness = 0.2; own.push(broad);
  let triangles = 0;   // only the first two throw a shadow: the rest lies within it
  for (const [skin, mat, name] of [[bright, F.gold, 'clasp, polished'], [flats, broad, 'clasp, faces'], [cut, F.goldSatin, 'clasp, cross sides'], [dark, F.dark, 'clasp, shadows'], [letter, cutInk, 'clasp, engraving']]) {
    const m = new THREE.Mesh(skin.geometry(), mat); m.name = name; m.castShadow = /polished|faces/.test(name); m.receiveShadow = true; group.add(m); triangles += m.geometry.index.count / 3;
    if (!skin.P.every(Number.isFinite) || !skin.N.every(Number.isFinite)) report.warnings.push(`clasp: ${name} has a point that is no number`);
  }
  // the pin stands in the strap's hole, the cover on its leather, the blades clear of each other and no deeper than the lining
  const need = (ok, text) => { if (!ok) report.warnings.push(`clasp: ${text}`); }, lining = S.faces(S.sP).under;
  need(Math.abs(S.holeS[o.inUse] - (S.sP - o.pinAt)) < 0.1, 'its peg misses the hole');
  need(-LONG.o0 <= lining + 0.6 && fr - fo <= lining + 0.6, 'the blades lie deeper than the lining');
  need(SHORT.o0 - LONG.o1 >= 0.05 && SHORT.o1 < o.bladeTop, 'the blades run into each other or into the leather');
  need(EAR.in > S.width(S.sP - o.pinAt) / 2 + 0.05, 'the ears run into the strap');
  report.clasp = { triangles, seat: +seat.toFixed(2), outer: +(seat + RING.crest).toFixed(2), cross: line.length };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
