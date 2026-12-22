// The strap's polished steel pin buckle, after ref/strap/btd-signed-buckle.jpg: a frame that widens towards its front bar, the
// bar swelling in the middle to a round bulge with the maker's emblem engraved on it, a thumb-nail cut for the tang on the
// inside of the bar, and a flat tang bent in an S. The eyes and the pin's ends come from ref/strap/strap-page-dsc02597.
//
// Worked in the buckle's own millimetres from its pivot bar, which lies in the fold of the short piece at S.uP: x across, a
// along the strap towards 6 o'clock (the front bar at S.o.frame0 to frame1), h out from the wrist. The frame is a row of
// stations from arm end to arm end; every face of it is a sheet of its own, so that its edges stay crisp.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { smooth } from './strapband.js';
import { sheet } from './strap.js';

// NOT IN DIMS, [R] from the signed buckle's picture at 28 px a mm along its front bar, unless marked [E]; all for a strap
// 16 mm wide at the buckle, and scaled with it
const SIZES = {
  arm: 1.9, front: 2.4,                              // an arm's width at the pivot, and at the front bar
  bulge: { out: 1.7, r: 2.35, fillet: 0.9 },         // how far the bulge stands out of the bar, its radius and that of the hollows beside it
  corner: { in: 0.35, out: 2 },                      // the opening's corners are nearly sharp
  nail: { half: 1.25, long: 1.1, deep: 0.7 },        // the cut for the tang; its depth [E]
  emblem: 1.1,                                       // its ring's radius
};
const BAR = 0.78;                                    // the bar's share of frame0 to frame1
const PLAY = 0.3, BEVEL = 0.16;                      // [E] room between the strap's end and an arm; the broken edges
const EYE = 1.5, PLATE = 1.6;                        // [E] the eyes' radius round the pin, and the front bar's thickness

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t;

export async function buildBuckle({ M, F, S, report }) {
  const wide = S.o.end / 16, by = (v) => (typeof v === 'number' ? v * wide : Object.fromEntries(Object.entries(v).map(([n, c]) => [n, c * wide])));
  const [ARM, FRONT, BULGE, CORNER, NAIL, EMBLEM] = [SIZES.arm, SIZES.front, SIZES.bulge, SIZES.corner, SIZES.nail, SIZES.emblem].map(by);
  const o = S.o, TANG = { half: Math.min(0.78 * wide, o.holeR - 0.07), thick: 0.72 };           // [E] narrower than the picture's 0.9, to pass the hole
  const group = new THREE.Group(); group.name = 'clasp';
  const q = S.loop(S.uP), at = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];              // the same for a direction
  const lie = (a) => S.lift(S.sP - a) + S.faces(S.sP - a).top;                                 // the long piece's outside at a

  // ---------------------------------------------------------------- the frame's stations, arm end to the middle of the bar
  const IN = o.end / 2 + PLAY, A1 = o.frame0, B1 = A1 + BAR * (o.frame1 - o.frame0), rest = lie(A1 + 0.4) + 0.02, topH = rest + PLATE;
  const lo = (a) => mix(-EYE, rest, smooth((a - 0.4) / (A1 - 1.2))), hi = (a) => mix(EYE, topH, smooth(a / (A1 - 0.4)));
  const half = [], put = (I, E, cap = 1) => half.push({ I, E, cap, h0: lo(E[1]), h1: hi(E[1]) });
  for (const w of range(4, 90, 10)) put([IN, -EYE * Math.cos(w * DEG)], [IN + ARM, -EYE * Math.cos(w * DEG)], Math.sin(w * DEG));
  const straight = B1 - CORNER.out;
  for (const t of range(0, 1, 18).slice(1)) put([IN, t * (A1 - CORNER.in)], [IN + mix(ARM, FRONT, smooth(t)), t * straight]);
  for (const w of range(0, 90, 12).slice(1)) { const c = Math.cos(w * DEG), s = Math.sin(w * DEG); put([IN - CORNER.in * (1 - c), A1 - CORNER.in * (1 - s)], [IN + FRONT - CORNER.out * (1 - c), straight + CORNER.out * s]); }
  // along the bar, over the fillet and round the bulge
  const cb = B1 + BULGE.out - BULGE.r, far = BULGE.r + BULGE.fillet, xf = Math.sqrt(far ** 2 - (B1 + BULGE.fillet - cb) ** 2), join = Math.atan2(xf, B1 + BULGE.fillet - cb);
  const xb = IN + FRONT - CORNER.out, xi = IN - CORNER.in, turn = 40 * DEG, xm = 2.7;
  for (const t of range(0, 1, 8).slice(1)) put([mix(xi, xm, t), A1], [mix(xb, xf, t), B1]);
  for (const t of range(0, 1, 9).slice(1)) put([mix(xm, 1.9, t), A1], [xf - BULGE.fillet * Math.sin(t * join), B1 + BULGE.fillet * (1 - Math.cos(t * join))]);
  for (const t of range(0, 1, 9).slice(1)) { const w = mix(join, turn, t); put([mix(1.9, NAIL.half, t), A1], [BULGE.r * Math.sin(w), cb + BULGE.r * Math.cos(w)]); }
  for (const t of range(0, 1, 14).slice(1)) { const w = turn * (1 - t); put([NAIL.half * Math.sin(Math.PI / 2 * (1 - t)), A1], [BULGE.r * Math.sin(w), cb + BULGE.r * Math.cos(w)]); }
  const st = [...half, ...half.slice(0, -1).reverse().map((p) => ({ ...p, I: [-p.I[0], p.I[1]], E: [-p.E[0], p.E[1]] }))];
  /** Depth of the thumb-nail cut at (x, a), and how far it reaches at x. */
  const nailTo = (x) => A1 + NAIL.long * Math.sqrt(Math.max(0, 1 - (x / NAIL.half) ** 2));
  const nail = (x, a) => NAIL.deep * Math.sqrt(Math.max(0, 1 - (x / NAIL.half) ** 2 - ((a - A1) / NAIL.long) ** 2));
  // each station's corners: bevelled points in from the opening's edge and from the outside
  for (const p of st) {
    const d = [p.E[0] - p.I[0], p.E[1] - p.I[1]], l = Math.hypot(...d), b = BEVEL * p.cap, f = (k) => [p.I[0] + d[0] * k, p.I[1] + d[1] * k], m = (p.h0 + p.h1) / 2;
    const front = Math.abs(p.I[0]) < NAIL.half + 0.01 && p.I[1] === A1, edge = front ? Math.max(A1 + b, nailTo(p.I[0])) : 0;
    Object.assign(p, { b, i: front ? f((edge - A1) / d[1]) : f(b / l), e: f(1 - b / l), lo: m + (p.h0 - m) * p.cap, hi: m + (p.h1 - m) * p.cap, front });
    p.sill = p.hi - Math.max(b, front ? nail(p.I[0], A1) : 0);
  }
  const metal = [], n = st.length, mid = n >> 1, face = (cols, pos, out, uv = null) => metal.push(sheet(n, cols, (i, j, t) => { const [x, a, h] = pos(st[i], j); at(x, a, h, t); }, uv, out));
  const between = (P, Q, t) => [mix(P[0], Q[0], t), mix(P[1], Q[1], t)];
  face(7, (p, j) => [...between(p.i, p.e, j / 6), p.hi], way(0, 0, 1));
  face(2, (p, j) => (j ? [...p.E, p.hi - p.b] : [...p.e, p.hi]), way(0, 1, 1));
  face(2, (p, j) => [...p.E, j ? p.lo + p.b : p.hi - p.b], way(0, 1, 0));
  face(2, (p, j) => (j ? [...p.e, p.lo] : [...p.E, p.lo + p.b]), way(0, 1, -1));
  face(4, (p, j) => { const f = p.b / Math.hypot(p.E[0] - p.I[0], p.E[1] - p.I[1]); return [...between(p.e, between(p.I, p.E, f), j / 3), p.lo]; }, way(0, 0, -1));
  face(2, (p, j) => { const f = p.b / Math.hypot(p.E[0] - p.I[0], p.E[1] - p.I[1]); return j ? [...p.I, p.lo + p.b] : [...between(p.I, p.E, f), p.lo]; }, way(0, -1, -1));
  face(2, (p, j) => [...p.I, j ? p.sill : p.lo + p.b], way(0, -1, 0));
  // the inner bevel, which the thumb-nail cut interrupts: there it runs down to the cut's floor
  const NC = 10;
  face(NC + 1, (p, j) => { const g = 1 - (1 - j / NC) ** 1.6, c = between(p.I, p.i, g); return [...c, p.front && nail(p.I[0], A1) > p.b ? p.hi - Math.max(nail(c[0], c[1]), p.b * (1 - g)) : mix(p.sill, p.hi, g)]; }, way(0, -0.3, 1));

  // ---------------------------------------------------------------- the pin through both eyes, and the ends of its spring bar
  metal.push(sheet(2, 33, (i, j, t) => { const w = TAU * j / 32; at((i ? 1 : -1) * (IN + 0.3), o.pivotR * Math.cos(w), o.pivotR * Math.sin(w), t); }, null, way(0, -1, 0)));
  const ends = [];
  for (const k of [1, -1]) {
    const spin = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(k, 0, 0)), t = [0, 0, 0]; at(k * (IN + ARM), 0, 0, t);
    for (const [list, run] of [[metal, [[[0.52, 0], [0.46, 0.04], [0.38, 0.04]], [[0.38, 0.04], [0.36, 0.012]]]], [ends, [[[0.38, 0.014], [0, 0.014]]]]]) { const g = lathe(run, { segs: 32 }); g.applyQuaternion(spin); g.translate(...t); list.push(g); }
  }

  // ---------------------------------------------------------------- the tang: round the pin, up through the hole in use, over the leather and into the cut
  const th = TANG.thick / 2, H = o.holeAt, floor = (a) => topH - nail(0, a);
  const keys = [[0.25, o.pivotR + 0.33], [1.05, 1.2], [H - 0.1, (lie(H) + S.lift(S.sP - H) - S.faces(S.sP - H).under) / 2], [H + 0.75, lie(H + 0.75) + 0.42], [H + 1.75, lie(H + 1.75) + 1.05], [A1 - 1.3, floor(A1) + 1.12], [A1 - 0.4, floor(A1) + th + 0.16], [A1 + 0.2, floor(A1 + 0.2) + th + 0.03]];
  const spine = [];
  keys.slice(0, -1).forEach((_, i) => { const P = [-1, 0, 1, 2].map((d) => keys[Math.min(keys.length - 1, Math.max(0, i + d))]); for (let k = 0; k < 9; k++) { const t = k / 9; spine.push([0, 1].map((c) => 0.5 * (2 * P[1][c] + (P[2][c] - P[0][c]) * t + (2 * P[0][c] - 5 * P[1][c] + 4 * P[2][c] - P[3][c]) * t * t + (3 * P[1][c] - P[0][c] - 3 * P[2][c] + P[3][c]) * t ** 3))); } });
  spine.push(keys[keys.length - 1]);
  const slope = spine.map((_, i) => { const b = spine[Math.min(spine.length - 1, i + 1)], c = spine[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]); return [(b[0] - c[0]) / l, (b[1] - c[1]) / l]; });
  // the nose: half round seen from above, and rounded down towards its end
  const nose = range(0, 90, 10).slice(1).map((w) => [Math.sin(w * DEG), Math.cos(w * DEG)]), base = spine.length - 1, rows = [...spine.map((_, i) => [i, 0, 1]), ...nose.map(([s, c]) => [base, s, Math.max(0.03, c)])];
  const tang = (row, side, v) => { const [i, s, c] = row, w = TANG.half * c * side, h = v * th * (1 - 0.35 * s * (v > 0)), d = s * TANG.half; return [w, spine[i][0] + slope[i][0] * d - slope[i][1] * h, spine[i][1] + slope[i][1] * d + slope[i][0] * h]; };
  const e = 0.14 / TANG.half, g = 0.14 / th, ring = [[-1 + e, 1], [1 - e, 1], [1, 1 - g], [1, -1 + g], [1 - e, -1], [-1 + e, -1], [-1, -1 + g], [-1, 1 - g]], look = 40;
  ring.forEach((c, k) => { const d = ring[(k + 1) % 8], m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], up = slope[look], out = way(Math.abs(m[0]) > 0.9 ? m[0] : 0, -up[1] * (Math.abs(m[1]) > 0.6 ? m[1] : 0), up[0] * (Math.abs(m[1]) > 0.6 ? m[1] : 0));
    metal.push(sheet(rows.length, 3, (i, j, t) => { const v = tang(rows[i], mix(c[0], d[0], j / 2), mix(c[1], d[1], j / 2)); at(...v, t); }, null, out)); });
  const collar = [[-TANG.half + 0.01, o.pivotR - 0.05], [-TANG.half, o.pivotR + 0.55], [-TANG.half + 0.12, o.pivotR + 0.66], [TANG.half - 0.12, o.pivotR + 0.66], [TANG.half, o.pivotR + 0.55], [TANG.half - 0.01, o.pivotR - 0.05]];
  collar.slice(1).forEach((c, k) => metal.push(sheet(33, 2, (i, j, t) => { const w = TAU * i / 32, [x, r] = j ? c : collar[k]; at(x, r * Math.cos(w), r * Math.sin(w), t); }, null, way((c[0] + collar[k][0]) * 2, -(c[1] === collar[k][1] ? 1 : 0.3), 0))));

  // ---------------------------------------------------------------- the emblem: a capital A standing across a thin ring, its feet towards the tang
  const px = 150, size = Math.round(2.7 * EMBLEM * px), cv = () => { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [, x] = cv(), poly = (...pts) => { x.beginPath(); pts.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fill(); };
  x.fillStyle = '#000'; x.fillRect(0, 0, size, size); x.fillStyle = x.strokeStyle = '#fff'; x.filter = 'blur(1.2px)';
  x.setTransform(EMBLEM * px, 0, 0, -EMBLEM * px, size / 2, size / 2); x.lineWidth = 0.07; x.beginPath(); x.arc(0, 0, 0.965, 0, TAU); x.stroke();
  poly([-0.05, 0.96], [0.03, 0.72], [-0.6, -1.05], [-0.7, -1.05]); poly([-0.05, 0.96], [0.06, 0.96], [0.8, -1.05], [0.55, -1.05], [-0.09, 0.8]);
  for (const [a, b] of [[-0.88, -0.42], [0.36, 1.0]]) poly([a, -1.1], [b, -1.1], [b, -1.04], [a, -1.04]);
  const ink = x.getImageData(0, 0, size, size).data, v = (i, j) => ink[(Math.min(size - 1, Math.max(0, j)) * size + Math.min(size - 1, Math.max(0, i))) * 4] / 255;
  const [cc, cx] = cv(), [nc, nx] = cv(), col = cx.createImageData(size, size), nrm = nx.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4, a = (v(i + 1, j) - v(i - 1, j)) / 2 * px * 0.03, b = (v(i, j - 1) - v(i, j + 1)) / 2 * px * 0.03, l = Math.hypot(a, b, 1), t = v(i, j);
    nrm.data.set([(a / l * 0.5 + 0.5) * 255, (b / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], k); col.data.set([175, 177, 180, Math.min(255, t * 330)], k);
  }
  cx.putImageData(col, 0, 0); nx.putImageData(nrm, 0, 0);
  const map = new THREE.CanvasTexture(cc), normalMap = new THREE.CanvasTexture(nc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = M.maxAniso;
  const cut = new THREE.MeshStandardMaterial({ map, normalMap, metalness: 0.7, roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // seen from outside with 6 o'clock up, x runs to the right when this is 1
  const right = Math.sign(q.N[1] * q.T[0] - q.N[0] * q.T[1]), side = size / px / 2, ac = A1 + NAIL.long + 0.22 + EMBLEM;
  const skin = sheet(2, 2, (i, j, t) => at(right * side * (2 * i - 1), ac + side * (2 * j - 1), topH + 0.006, t), (i, j, t) => { t[0] = i; t[1] = j; }, way(0, 0, 1));

  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  add(merge(metal), F.steel, 'buckle-frame'); add(merge(ends), F.dark, 'buckle-pin-ends');
  const e2 = add(skin, cut, 'buckle-emblem'); e2.castShadow = false; e2.renderOrder = 2;
  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.buckle = { triangles };
  return { group };
}
