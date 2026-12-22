// The strap's polished steel pin buckle, after strap_5836_group_braungray (from straight above) and tw_11 (closed, on a wrist): one smooth
// frame whose arms rise from the pivot to a broad front bar, the bar's face falling away towards its front edge, NOMOS cut into that face, a
// deep round-ended notch for the tang in its inner edge, and a slim tang that comes up through the leather and arches over into the notch.
//
// Worked in the buckle's own millimetres from its pivot bar, which lies in the fold of the short piece at S.uP: x across, a along the strap
// towards 6 o'clock, h out from the wrist. The frame is one closed skin: a row of rounded sections from arm end to arm end.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, merge } from '../../kit/geo.js';
import { smooth } from './band.js';
import { nomos } from './lettering.js';
import { solveStrap } from './band.js';
import { sheet } from './strap.js';

// NOT IN DIMS: read on flat at 19.5 px a mm for a strap 15.87 wide at the buckle, and scaled to this one (16.4). Distances run from the pivot at 967 px
const FLAT = {
  back: 1.85, front: 14.36,        // the arms' ends (1003 px; worn: 1.7 to 2.0 behind the hole in the arm) and the front edge (687 px): 16.2 over all
  bar: 11.4,                       // where the bar's face begins (745 px)
  inner: 8.18, outer: 9.6, end: 9.33,              // half the opening (1020 px at 62.4 a mm), half the frame at its widest (19.2) and at the arms' ends (18.7)
  corner: 2.3, cornerIn: 0.8, bow: 0.5,            // the corners' radii; how far the front edge bows
  notch: 0.93, notchTo: 12.75,                     // half the notch's width (1.85) and where it ends (718 px)
  tang: 0.44,                                      // half the tang's width (0.88)
  cap: 1.12, word: 13.45,                          // the letters' height (M 2.0 and O 1.11 wide; foreshortened to 0.83) and their middle (696 to 712 px)
};
const LOW = 2.0, FRONT = 1.0, ARM = 1.12;          // [E] the bar's thickness at its inner and its front edge; half an arm's height (worn: about 2.3)
const DEEP = 0.85, THICK = 0.36;                   // [E] the notch's depth; half the tang's thickness

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t;

export async function buildBuckle({ M, F, D, S: given, report }) {
  const S = solveStrap(D), o = S.o, k = o.end / 15.87, Z = Object.fromEntries(Object.entries(FLAT).map(([n, v]) => [n, v * k]));
  if (Math.abs(given.uP - S.uP) > 1e-6) report.warnings.push('buckle: it does not stand where band.js has its pivot');
  const group = new THREE.Group(); group.name = 'buckle';
  const q = S.loop(S.uP), at = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];              // the same for a direction
  const lie = (a) => S.lift(S.sP - a) + S.faces(S.sP - a).top;                                 // the long piece's outside at a, under the bar

  // ---------------------------------------------------------------- the frame: sections from the opening's edge I to the outside E
  const rest = Math.max(...range(Z.bar, Z.front, 8).map(lie)) + 0.03, climb = (a) => 1 - Math.max(0, 1 - (a + Z.back) / (Z.bar + Z.back)) ** 1.4, rise = (a) => (climb(a) - climb(0)) / (1 - climb(0));
  const lo = (a) => mix(-ARM, rest, rise(a)), hi = (a) => mix(ARM, rest + LOW, rise(a));
  const bowed = (x, a) => a - Z.bow * (x / Z.outer) ** 2 * smooth((a - 6) / (Z.front - 6));
  const half = [], put = (I, E, d = 0, flat = 1) => half.push({ I: [I[0], bowed(...I)], E: [E[0], bowed(...E)], d, flat });
  const side = (a) => mix(Z.end, Z.outer, smooth((a + Z.back) / (Z.front - Z.corner + Z.back))), EASE = 0.42;
  put([Z.inner, -Z.back], [side(-Z.back), -Z.back], EASE, 0.02); put([Z.inner, -Z.back], [side(-Z.back), -Z.back], EASE, 0.6);
  for (const w of range(0, 90, 5)) { const a = -Z.back + EASE * (1 - Math.cos(w * DEG)); put([Z.inner, a], [side(a), a], EASE * (1 - Math.sin(w * DEG))); }      // the arm's end, rounded all round
  const WALL = [0.06, 0.04, 0.02, 0, -0.02, -0.04, -0.06];                                      // the notch's wall, on lines of the skin's own grid
  const a0 = -Z.back + EASE, aI = Z.bar - Z.cornerIn, aE = Z.front - Z.corner, xI = Z.inner - Z.cornerIn, xE = Z.outer - Z.corner, STRAIGHT = 6;
  for (const t of range(0, 1, 18).slice(1)) { const a = mix(a0, aE, t); put([Z.inner, mix(a0, aI, t)], [side(a), a]); }
  for (const w of range(0, 90, 14).slice(1)) { const c = 1 - Math.cos(w * DEG), s = Math.sin(w * DEG); put([Z.inner - Z.cornerIn * c, aI + Z.cornerIn * s], [Z.outer - Z.corner * c, aE + Z.corner * s]); }
  for (const t of range(0, 1, 5).slice(1)) put([mix(xI, STRAIGHT, t), Z.bar], [mix(xE, STRAIGHT, t), Z.front]);
  for (const x of [...range(STRAIGHT, 1.4, 9).slice(1), 1.2, ...WALL.map((d) => Z.notch + d), ...range(90, 0, 16).slice(1).map((w) => (Z.notch - 0.06) * Math.sin(w * DEG))]) put([x, Z.bar], [x, Z.front]);
  const st = [...half, ...half.slice(0, -1).reverse().map((p) => ({ ...p, I: [-p.I[0], p.I[1]], E: [-p.E[0], p.E[1]] }))];
  /** How far the notch goes down at (x, a): a slot with a round end, its wall 0.1 wide. */
  const notch = (x, a) => { const c = Z.notchTo - Z.notch, d = Z.notch - Math.hypot(x, Math.max(0, a - c)); return DEEP * smooth(d / 0.1 + 0.5); };
  /** The face of the bar, at f of the way from its inner edge to its front one: a slope that steepens. */
  const fall = (f, l) => (LOW - FRONT) * Math.min(1, l / (Z.front - Z.bar)) * (0.45 * f + 0.55 * f * f);
  // one section: along it v from 0 (I) to 1 (E), up it w from 0 to 1, the corners rounded
  const RI = 0.2, RE = 0.45, section = (l, x) => {
    const p = [], arc = (cx, cz, r, from) => { for (const w of range(from, from + 90, 6)) p.push([cx + r * Math.cos(w * DEG), cz + r * Math.sin(w * DEG)]); };
    arc(l - RE, RE, RE, -90); p.push([l, LOW * 0.45], [l, LOW * 0.6]); arc(l - RE, LOW - RE, RE, 0);
    const wall = WALL.map((d) => Z.notchTo - Z.notch - Z.bar + d / 2 + Math.sqrt(Math.max(0, (Z.notch + d) ** 2 - x * x)));
    for (const v of [...range(l - RE, wall[0], 12).slice(1), ...wall.slice(1), ...range(wall[6], RI, 12).slice(1, -1)]) p.push([v, LOW]);
    arc(RI, LOW - RI, RI, 90); for (const t of [0.75, 0.5, 0.25]) p.push([0, LOW * t]); arc(RI, RI, RI, 180); for (const t of range(0, 1, 6).slice(1, -1)) p.push([mix(RI, l - RE, t), 0]);
    return p; };
  const rows = st.map((p) => { const l = Math.hypot(p.E[0] - p.I[0], p.E[1] - p.I[1]), am = (p.I[1] + p.E[1]) / 2; return { ...p, l, ring: section(l, p.I[0]), lo: lo(am), hi: hi(am) }; });
  const skin = (p, [v, w]) => {
    const g = mix(p.d, p.l - p.d, v / p.l), x = p.I[0] + (p.E[0] - p.I[0]) * g / p.l, a = p.I[1] + (p.E[1] - p.I[1]) * g / p.l, tall = p.hi - p.lo - fall(v / p.l, p.l), cut = Math.abs(p.I[0]) < 1.4 ? notch(x, a) : 0;
    return [x, a, p.lo + mix(p.d, (tall - p.d) - cut, w / LOW)];
  };
  const middle = (p) => [(p.I[0] + p.E[0]) / 2, (p.I[1] + p.E[1]) / 2, (p.lo + p.hi) / 2];
  const NR = rows[0].ring.length, metal = [sheet(rows.length, NR + 1, (i, j, t) => { const p = rows[i], c = skin(p, p.ring[j % NR]), m = middle(p); at(...c.map((v, n) => mix(m[n], v, p.flat)), t); }, null, [0, 0, 0])];
  { // the skin's seam lies on the wrist side: give its two edges one normal, and turn it out if it was wound inwards
    let g = metal[0]; const n = g.attributes.normal, i = rows.length >> 1, j = 24, c = i * (NR + 1) + j, u = way(0, 0, 1);
    if (n.getX(c) * u[0] + n.getY(c) * u[1] + n.getZ(c) * u[2] < 0) { const x = g.index.array; for (let e = 0; e < x.length; e += 3) [x[e + 1], x[e + 2]] = [x[e + 2], x[e + 1]]; for (let e = 0; e < n.array.length; e++) n.array[e] *= -1; }
    for (let r = 0; r < rows.length; r++) { const a = r * (NR + 1), b = a + NR, v = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(...v) || 1; for (const e of [a, b]) n.setXYZ(e, v[0] / l, v[1] / l, v[2] / l); }
  }

  // ---------------------------------------------------------------- the pivot bar, and its ends in the arms' holes
  metal.push(sheet(2, 33, (i, j, t) => { const w = TAU * j / 32; at((i ? 1 : -1) * (Z.inner + 0.3), o.pivotR * Math.cos(w), o.pivotR * Math.sin(w), t); }, null, way(0, -1, 0)));
  const holes = [], disc = (list, x, r, lift) => { for (const e of [1, -1]) list.push(sheet(3, 33, (i, j, t) => { const w = TAU * j / 32, c = r * i / 2; at(e * (x + lift), c * Math.cos(w), c * Math.sin(w), t); }, null, [e, 0, 0])); };
  const flank = side(0) - 0.001; disc(holes, flank, 0.6, 0.012); disc(metal, flank, 0.4, 0.024);                // worn: a dark hole 1.2 across; the bar's end in it [E]

  // ---------------------------------------------------------------- the tang: round the pivot, under the long piece, up through the hole in use and over into the notch
  const HOLE = S.sP - S.holeS[o.inUse], tip = Z.notchTo - 0.24, floor = (a) => rest + LOW - fall((a - Z.bar) / (Z.front - Z.bar), 9) - DEEP, below = (a) => S.lift(S.sP - a) - S.faces(S.sP - a).under - THICK - 0.12;
  const keys = [[0.4, 0.1], [1.6, -0.02], [4, Math.min(-0.12, below(4.4))], [HOLE - 1.4, Math.min(-0.45, below(HOLE - 1.4))], [HOLE - 0.55, -0.12], [HOLE - 0.02, 0.95], [HOLE + 0.42, lie(HOLE) + 0.35], [HOLE + 1.25, floor(tip) + 0.86], [HOLE + 2.3, floor(tip) + 0.98], [Z.bar + 0.25, floor(tip) + THICK + 0.24], [tip - Z.tang, floor(tip) + THICK + 0.06]];
  const spine = [];
  keys.slice(0, -1).forEach((_, i) => { const P = [-1, 0, 1, 2].map((d) => keys[Math.min(keys.length - 1, Math.max(0, i + d))]); for (const t of range(0, 1, 8).slice(0, -1)) spine.push([0, 1].map((c) => 0.5 * (2 * P[1][c] + (P[2][c] - P[0][c]) * t + (2 * P[0][c] - 5 * P[1][c] + 4 * P[2][c] - P[3][c]) * t * t + (3 * P[1][c] - P[0][c] - 3 * P[2][c] + P[3][c]) * t ** 3))); });
  spine.push(keys[keys.length - 1]);
  const slope = spine.map((_, i) => { const b = spine[Math.min(spine.length - 1, i + 1)], c = spine[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]); return [(b[0] - c[0]) / l, (b[1] - c[1]) / l]; });
  // its nose: half round seen from above, rounded down at its end; its section a rectangle with full corners
  const base = spine.length - 1, line = [...spine.map((_, i) => [i, 0, 1]), ...range(0, 90, 12).slice(1).map((w) => [base, Math.sin(w * DEG), Math.max(0.02, Math.cos(w * DEG))])], NS = 28;
  const ring = range(0, TAU, NS).map((w) => [Math.cos(w), Math.sin(w)].map((c) => Math.sign(c) * Math.abs(c) ** 0.62));
  metal.push(sheet(line.length, NS + 1, (i, j, t) => { const [n, s, c] = line[i], [v, w] = ring[j % NS], h = w * THICK * Math.min(1, c ** 0.5), d = s * Z.tang; at(v * Z.tang * c, spine[n][0] + slope[n][0] * d - slope[n][1] * h, spine[n][1] + slope[n][1] * d + slope[n][0] * h, t); }, null, [0, 0, 0]));
  { const g = metal[metal.length - 1], n = g.attributes.normal, i = 60, j = NS / 4, c = i * (NS + 1) + j, u = way(0, -slope[i][1], slope[i][0]); if (n.getX(c) * u[0] + n.getY(c) * u[1] + n.getZ(c) * u[2] < 0) { const x = g.index.array; for (let e = 0; e < x.length; e += 3) [x[e + 1], x[e + 2]] = [x[e + 2], x[e + 1]]; for (let e = 0; e < n.array.length; e++) n.array[e] *= -1; } }
  const collar = [[-Z.tang, o.pivotR - 0.05], [-Z.tang, o.pivotR + 0.36], [-Z.tang + 0.1, o.pivotR + 0.46], [Z.tang - 0.1, o.pivotR + 0.46], [Z.tang, o.pivotR + 0.36], [Z.tang, o.pivotR - 0.05]];
  collar.slice(1).forEach((c, i) => metal.push(sheet(33, 2, (n, j, t) => { const w = TAU * n / 32, [x, r] = j ? c : collar[i]; at(x, r * Math.cos(w), r * Math.sin(w), t); }, null, way((c[0] + collar[i][0]) * 2, c[1] === collar[i][1] ? -1 : -0.3, 0))));

  // ---------------------------------------------------------------- NOMOS, its tops towards the front edge, on a skin that follows the bar's face
  const px = 110, half2 = { x: 5.8, a: 0.72 }, wide = Math.round(2 * half2.x * px), high = Math.round(2 * half2.a * px), cv = () => { const c = document.createElement('canvas'); c.width = wide; c.height = high; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [, x] = cv(); x.fillStyle = '#000'; x.fillRect(0, 0, wide, high); x.fillStyle = '#fff'; x.filter = 'blur(1.6px)'; x.setTransform(px, 0, 0, -px, wide / 2, high / 2); nomos(x, Z.cap, { weight: 0.15 });
  const ink = x.getImageData(0, 0, wide, high).data, v = (i, j) => ink[(Math.min(high - 1, Math.max(0, j)) * wide + Math.min(wide - 1, Math.max(0, i))) * 4] / 255;
  const [cc, cx] = cv(), [nc, nx] = cv(), col = cx.createImageData(wide, high), nrm = nx.createImageData(wide, high);
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const e = (j * wide + i) * 4, a = (v(i + 1, j) - v(i - 1, j)) / 2 * px * 0.075, b = (v(i, j - 1) - v(i, j + 1)) / 2 * px * 0.075, l = Math.hypot(a, b, 1), t = v(i, j);
    nrm.data.set([(a / l * 0.5 + 0.5) * 255, (b / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], e); col.data.set([255, 255, 255, Math.min(255, t * 420)], e);
  }
  cx.putImageData(col, 0, 0); nx.putImageData(nrm, 0, 0);
  const map = new THREE.CanvasTexture(cc), normalMap = new THREE.CanvasTexture(nc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = M.maxAniso;
  const cut = F.engraved.clone(); Object.assign(cut, { map, normalMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const right = Math.sign(q.N[1] * q.T[0] - q.N[0] * q.T[1]);                                  // seen from outside with the front edge up, x runs to the right when this is 1
  const face = (X, A) => { const b0 = bowed(X, Z.bar), b1 = bowed(X, Z.front), l = b1 - b0, f = (A - b0) / l, am = (b0 + b1) / 2; return hi(am) - fall(f, l); };
  const word = sheet(41, 13, (i, j, t) => { const X = right * half2.x * (i / 20 - 1), A = bowed(X, Z.word + half2.a * 0.93 * (j / 6 - 1)); at(X, A, face(X, A) + 0.012, t); }, (i, j, t) => { t[0] = i / 40; t[1] = j / 12; }, way(0, 0.3, 1));

  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  add(merge(metal), F.steel, 'buckle-frame'); add(merge(holes), F.dark, 'buckle-holes');
  const w = add(word, cut, 'buckle-word'); w.castShadow = false; w.renderOrder = 2;
  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.buckle = { triangles, wide: +(2 * Z.outer).toFixed(2), long: +(Z.front + Z.back).toFixed(2), high: +(rest + LOW).toFixed(2) };
  return { group };
}
