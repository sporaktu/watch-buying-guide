// The signed steel pin buckle, off ww-gen3-four-watches-straps.jpg (three of the four buckles lie face up; the measures are off the first,
// 30 px a mm in work/buckle-crop.png, its strap taken as 16.3 wide). A plain squared frame: a flat front bar 2.2 wide, arms that start at 1 mm
// there and widen a little towards the pivot, near-sharp corners in the opening, a shallow seat in the bar for the tang's end, a flat tang
// bent once, and 'Studio / Underd\u03b8g' cut small into the bar at its left. The flat top is satin, the rest polished.
//
// Worked in the buckle's own millimetres from its pivot bar, which lies in the fold of the short piece at S.uP: x across, a along the
// strap towards 6 o'clock (the front bar from S.o.frame0 to frame1), h out from the wrist. The frame is a row of stations from arm end to
// arm end; every face of it is a sheet of its own, so that its edges stay crisp.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { smooth } from './band.js';
import { write, widthOf } from './lettering.js';

// NOT IN DIMS: [R] unless marked, all from the picture above
const ARM = 1.3, FRONT = 1.0;                        // an arm's width at the pivot, and just before the front bar
const CORNER = { in: 0.22, out: 0.7 };               // the corners' radii, in the opening and outside
const SEAT = { half: 1.05, long: 1.35, deep: 0.5 };  // the cut for the tang; its depth [E]
const TEXT = { wide: 4.6, left: 1.15, base: [1.27, 0.42] };   // the second word's length, the lines' start from the frame's corner, their baselines up from the opening
const PLAY = 0.2, BEVEL = 0.13;                      // [E] room between the strap and an arm; the broken edges
const EYE = 1.45, PLATE = 1.5;                       // [E] the arms' rounded ends, and the front bar's thickness
const TANG = { half: 0.62, thick: 0.52 };            // the picture's tang is 0.75 half wide; this is what passes a hole of 0.72 radius without cutting the leather. Its thickness [E]
const CUT = 0.05;                                    // [E] how deep the letters are

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t;

/** gridGeo wound to face the way `out` points at its middle. */
function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = ((ni >> 1) * nj + (nj >> 1)) * 3, n = g.attributes.normal.array;
  if (n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] >= 0) return g;
  g.dispose(); return gridGeo(ni, nj, pos, uv, { flip: true });
}

export function buildBuckle({ M, F, S, report }) {
  const o = S.o, group = new THREE.Group(), q = S.loop(S.uP);
  const at = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];              // the same for a direction
  const lie = (a) => S.lift(S.sP - a) + S.faces(S.sP - a).top;                                 // the long piece's outside at a

  // ---------------------------------------------------------------- the frame's stations, arm end to the middle of the bar
  const IN = o.end / 2 + PLAY, A1 = o.frame0, B1 = o.frame1, rest = Math.max(lie(A1), lie(B1)) + 0.03, topH = rest + PLATE;
  const lo = (a) => mix(-EYE, rest, smooth((a - 0.4) / (A1 - 1.2))), hi = (a) => mix(EYE, topH, smooth(a / (A1 - 0.4)));
  const half = [], put = (I, E, cap = 1) => half.push({ I, E, cap, h0: lo(E[1]), h1: hi(E[1]) });
  for (const w of range(6, 90, 10)) put([IN, -EYE * Math.cos(w * DEG)], [IN + ARM, -EYE * Math.cos(w * DEG)], Math.sin(w * DEG));
  const straight = B1 - CORNER.out;
  for (const t of range(0, 1, 20).slice(1)) put([IN, t * (A1 - CORNER.in)], [IN + mix(ARM, FRONT, t), t * straight]);
  for (const w of range(0, 90, 10).slice(1)) { const c = Math.cos(w * DEG), s = Math.sin(w * DEG); put([IN - CORNER.in * (1 - c), A1 - CORNER.in * (1 - s)], [IN + FRONT - CORNER.out * (1 - c), straight + CORNER.out * s]); }
  const xb = IN + FRONT - CORNER.out, xi = IN - CORNER.in;
  for (const t of range(0, 1, 10).slice(1)) put([mix(xi, SEAT.half, t), A1], [mix(xb, SEAT.half, t), B1]);
  for (const t of range(0, 1, 14).slice(1)) { const x = SEAT.half * Math.cos(Math.PI / 2 * t); put([x, A1], [x, B1]); }
  const st = [...half, ...half.slice(0, -1).reverse().map((p) => ({ ...p, I: [-p.I[0], p.I[1]], E: [-p.E[0], p.E[1]] }))];
  /** The seat for the tang: how far it reaches at x, and its depth at (x, a). */
  const seatTo = (x) => A1 + SEAT.long * Math.max(0, 1 - Math.abs(x / SEAT.half) ** 4) ** 0.5;
  const seat = (x, a) => SEAT.deep * Math.sqrt(Math.max(0, 1 - Math.abs(x / SEAT.half) ** 4 - ((a - A1) / SEAT.long) ** 4));
  for (const p of st) {
    const d = [p.E[0] - p.I[0], p.E[1] - p.I[1]], l = Math.hypot(...d), b = BEVEL * p.cap, f = (k) => [p.I[0] + d[0] * k, p.I[1] + d[1] * k], m = (p.h0 + p.h1) / 2;
    const front = Math.abs(p.I[0]) < SEAT.half + 0.01 && p.I[1] === A1, edge = front ? Math.max(A1 + b, seatTo(p.I[0])) : 0;
    Object.assign(p, { b, l, i: front ? f((edge - A1) / d[1]) : f(b / l), e: f(1 - b / l), lo: m + (p.h0 - m) * p.cap, hi: m + (p.h1 - m) * p.cap, front });
    p.sill = p.hi - Math.max(b, front ? seat(p.I[0], A1) : 0);
  }
  const metal = [], satin = [], n = st.length;
  const face = (list, cols, pos, out, uv = null) => list.push(sheet(n, cols, (i, j, t) => { const [x, a, h] = pos(st[i], j); at(x, a, h, t); }, uv && ((i, j, t) => { const [x, a] = pos(st[i], j); t[0] = x / BRUSH_TILE; t[1] = a / BRUSH_TILE; }), out));
  const between = (P, Q, t) => [mix(P[0], Q[0], t), mix(P[1], Q[1], t)];
  face(satin, 5, (p, j) => [...between(p.i, p.e, j / 4), p.hi], way(0, 0, 1), true);
  face(metal, 2, (p, j) => (j ? [...p.E, p.hi - p.b] : [...p.e, p.hi]), way(0, 1, 1));
  face(metal, 2, (p, j) => [...p.E, j ? p.lo + p.b : p.hi - p.b], way(0, 1, 0));
  face(metal, 2, (p, j) => (j ? [...p.e, p.lo] : [...p.E, p.lo + p.b]), way(0, 1, -1));
  face(metal, 4, (p, j) => [...between(p.e, between(p.I, p.E, p.b / p.l), j / 3), p.lo], way(0, 0, -1));
  face(metal, 2, (p, j) => (j ? [...p.I, p.lo + p.b] : [...between(p.I, p.E, p.b / p.l), p.lo]), way(0, -1, -1));
  face(metal, 2, (p, j) => [...p.I, j ? p.sill : p.lo + p.b], way(0, -1, 0));
  // the inner bevel, which the seat interrupts: there it is the seat's own floor
  const NC = 10;
  face(metal, NC + 1, (p, j) => { const g = 1 - (1 - j / NC) ** 1.6, c = between(p.I, p.i, g); return [...c, p.front && seat(p.I[0], A1) > p.b ? p.hi - Math.max(seat(c[0], c[1]), p.b * (1 - g)) : mix(p.sill, p.hi, g)]; }, way(0, -0.3, 1));

  // ---------------------------------------------------------------- the pivot bar through both arms, and its ends
  metal.push(sheet(2, 33, (i, j, t) => { const w = TAU * j / 32; at((i ? 1 : -1) * (IN + 0.3), o.pivotR * Math.cos(w), o.pivotR * Math.sin(w), t); }, null, way(0, -1, 0)));
  const ends = [];
  for (const k of [1, -1]) {
    const spin = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(k, 0, 0)), t = [0, 0, 0]; at(k * (IN + ARM), 0, 0, t);
    for (const [list, run] of [[metal, [[[0.5, 0.06], [0.44, 0.1], [0, 0.1]]]], [ends, [[[0.62, 0.012], [0.5, 0.012]]]]]) { const g = lathe(run, { segs: 32 }); g.applyQuaternion(spin); g.translate(...t); list.push(g); }
  }

  // ---------------------------------------------------------------- the tang: round the bar, up through the hole in use, over the leather, into its seat
  const th = TANG.thick / 2, H = S.holeAt, floor = (a) => topH - seat(0, a), over = (a, air) => [a, lie(a) + th + air];
  // the hole's own axis in these coordinates: the tang goes straight through along it
  const hole = S.longLine(S.holeS[o.used]), wall = S.faces(S.holeS[o.used]), axis = (z) => { const d = [hole.P[0] + hole.N[0] * z - q.P[0], hole.P[1] + hole.N[1] * z - q.P[1]]; return [d[0] * q.T[0] + d[1] * q.T[1], d[0] * q.N[0] + d[1] * q.N[1]]; };
  const out = axis(wall.top + 0.3), bend = out[0] + 0.95;
  const keys = [[0.3, o.pivotR + 0.25], [1.3, 0.68], axis(-wall.under - 0.25), axis(-0.5), axis(0.4), out, over(bend, 0.24), [mix(bend, A1, 0.6), Math.max(lie(mix(bend, A1, 0.6)) + th + 0.4, topH + 0.75)], [A1 - 0.5, floor(A1) + th + 0.24], [A1 + 0.62, floor(A1 + 0.62) + th + 0.03]];
  const spine = [];
  keys.slice(0, -1).forEach((_, i) => { const P = [-1, 0, 1, 2].map((d) => keys[Math.min(keys.length - 1, Math.max(0, i + d))]); for (let k = 0; k < 9; k++) { const t = k / 9; spine.push([0, 1].map((c) => 0.5 * (2 * P[1][c] + (P[2][c] - P[0][c]) * t + (2 * P[0][c] - 5 * P[1][c] + 4 * P[2][c] - P[3][c]) * t * t + (3 * P[1][c] - P[0][c] - 3 * P[2][c] + P[3][c]) * t ** 3))); } });
  spine.push(keys[keys.length - 1]);
  for (let n = 0; n < 28; n++) { const was = spine.map((p) => p.slice()); for (let i = 1; i < spine.length - 1; i++) for (const c of [0, 1]) spine[i][c] = (was[i - 1][c] + 2 * was[i][c] + was[i + 1][c]) / 4; }      // no bend tighter than the steel is thick
  const slope = spine.map((_, i) => { const b = spine[Math.min(spine.length - 1, i + 1)], c = spine[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]); return [(b[0] - c[0]) / l, (b[1] - c[1]) / l]; });
  // checks: through the hole it stays inside it, and past it it clears the leather
  for (const [i, [a, h]] of spine.entries()) if (a > out[0] + 0.6 && a < A1 && h - th * slope[i][0] < lie(a) - 0.01) { report.warnings.push(`buckle: the tang cuts the leather at ${a.toFixed(1)}`); break; }
  // its end: cut square with softly rounded corners, and thinned
  const tip = range(0, 90, 8).slice(1).map((w) => [Math.sin(w * DEG), 1 - 0.42 * (1 - Math.cos(w * DEG))]), base = spine.length - 1, rows = [...spine.map((_, i) => [i, 0, 1]), ...tip.map(([s, c]) => [base, s, c])];
  const tang = (row, side, v) => { const [i, s, c] = row, w = TANG.half * c * side, h = v * th * (1 - 0.45 * s * (v > 0)), d = s * 0.3; return [w, spine[i][0] + slope[i][0] * d - slope[i][1] * h, spine[i][1] + slope[i][1] * d + slope[i][0] * h]; };
  const e = 0.13 / TANG.half, g = 0.13 / th, ring = [[-1 + e, 1], [1 - e, 1], [1, 1 - g], [1, -1 + g], [1 - e, -1], [-1 + e, -1], [-1, -1 + g], [-1, 1 - g]], mid = rows.length >> 1;
  ring.forEach((c, k) => { const d = ring[(k + 1) % 8], m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], up = slope[mid], x = Math.abs(m[0]) > 0.9 ? m[0] : 0, v = Math.abs(m[1]) > 0.6 ? m[1] : 0;
    metal.push(sheet(rows.length, 3, (i, j, t) => at(...tang(rows[i], mix(c[0], d[0], j / 2), mix(c[1], d[1], j / 2)), t), null, way(x, -up[1] * v, up[0] * v))); });
  metal.push(sheet(2, 2, (i, j, t) => at(...tang(rows[rows.length - 1], i ? 1 - e : -1 + e, j ? 1 : -1), t), null, way(0, 1, 0)));
  const collar = [[-TANG.half + 0.01, o.pivotR - 0.05], [-TANG.half, o.pivotR + 0.55], [-TANG.half + 0.12, o.pivotR + 0.66], [TANG.half - 0.12, o.pivotR + 0.66], [TANG.half, o.pivotR + 0.55], [TANG.half - 0.01, o.pivotR - 0.05]];
  collar.slice(1).forEach((c, k) => metal.push(sheet(33, 2, (i, j, t) => { const w = TAU * i / 32, [x, r] = j ? c : collar[k]; at(x, r * Math.cos(w), r * Math.sin(w), t); }, null, way((c[0] + collar[k][0]) * 2, -(c[1] === collar[k][1] ? 1 : 0.3), 0))));

  // ---------------------------------------------------------------- the name, cut into the bar: the letters' floor, and their walls as slopes
  const own = [], add = (list, mat, name) => { const geo = merge(list); for (const p of list) if (p !== geo) p.dispose(); const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  // seen from outside with the front bar up, x runs to the right when this is 1
  const right = Math.sign(q.N[1] * q.T[0] - q.N[0] * q.T[1]);
  if (typeof document !== 'undefined') {
    const px = 170, W = TEXT.wide + 0.4, H = B1 - A1 - 2 * BEVEL, wide = Math.round(W * px), high = Math.round(H * px), cv = () => { const c = document.createElement('canvas'); c.width = wide; c.height = high; return [c, c.getContext('2d', { willReadFrequently: true })]; };
    const [, x] = cv(), cap = TEXT.wide / widthOf('Underd\u03b8g', { cap: 1, bold: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, wide, high); x.fillStyle = '#fff'; x.setTransform(px, 0, 0, -px, 0.2 * px, high); x.filter = 'blur(1.5px)';
    for (const [i, word] of ['Studio', 'Underd\u03b8g'].entries()) write(x, word, { cap, bold: true, align: 'left', at: [0, TEXT.base[i] - BEVEL] });
    const ink = x.getImageData(0, 0, wide, high).data, v = (i, j) => ink[(Math.min(high - 1, Math.max(0, j)) * wide + Math.min(wide - 1, Math.max(0, i))) * 4] / 255;
    const [cc, cx] = cv(), [nc, nx] = cv(), col = cx.createImageData(wide, high), nrm = nx.createImageData(wide, high);
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
      const k = (j * wide + i) * 4, a = (v(i + 1, j) - v(i - 1, j)) / 2 * px * CUT, b = (v(i, j - 1) - v(i, j + 1)) / 2 * px * CUT, l = Math.hypot(a, b, 1), t = v(i, j);
      nrm.data.set([(a / l * 0.5 + 0.5) * 255, (b / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], k); col.data.set([128, 129, 132, Math.min(255, t * 330)], k);
    }
    cx.putImageData(col, 0, 0); nx.putImageData(nrm, 0, 0);
    const map = new THREE.CanvasTexture(cc), normalMap = new THREE.CanvasTexture(nc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = M.maxAniso;
    const cut = new THREE.MeshStandardMaterial({ map, normalMap, metalness: 0.75, roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    own.push(map, normalMap, cut);
    const x0 = -(IN + FRONT) + TEXT.left - 0.2, name = add([sheet(2, 2, (i, j, t) => at(right * (x0 + W * i), A1 + BEVEL + H * j, topH + 0.006, t), (i, j, t) => { t[0] = i; t[1] = j; }, way(0, 0, 1))], cut, 'buckle, engraved name');
    name.castShadow = false; name.renderOrder = 2;
  }
  add(satin, F.satin, 'buckle, satin top'); add(metal, F.steel, 'buckle, frame, bar and tang'); add(ends, F.dark, 'buckle, seams round the bar\'s ends');
  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.buckle = { triangles };
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
