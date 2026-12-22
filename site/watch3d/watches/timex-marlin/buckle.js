// The strap's polished steel pin buckle: one smooth frame whose slim arms rise from the pivot to a broad front bar with a strongly bowed outer edge,
// a round notch cut into the bar's inner edge, TIMEX cut into its face with the tops towards the bowed edge, and a round tang that comes up
// through the leather and arches over into the notch.
//
// Worked in the buckle's own millimetres from its pivot bar, which lies in the fold of the short piece at S.uP: x across, a along the strap
// towards 6 o'clock, h out from the wrist. The frame is one closed skin of sections, each reaching from the inner outline to the outer one.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, merge } from '../../kit/geo.js';
import { smooth } from './band.js';
import { timex } from './lettering.js';

// "flat" is work/strapflat.png enlarged to 60 px a mm (the frame is 1190 px, 19.8 mm, wide), "macro" work/buckle.png at 70 px a mm along the bar,
// "open" work/h3.png at 22.9 px a mm, "side" timeandtide-2 at 72 px a mm
const WIDE = 10, OPEN = 8.75;           // half the frame (the brief: 20.0). NOT IN DIMS: flat, open: the arms are 1.2 to 1.5 wide
const END = 1.35;                       // NOT IN DIMS: flat: the arms end this far behind the pivot, 1205 less 1120 px
const BOW = { x: 9.2, a: 15 };          // the bowed edge passes S.o.frame1 in the middle and this point at the corners
const CORNER = 2.2, INNER = 1.1;        // NOT IN DIMS: flat: the corners' radii outside and inside
const NOTCH = 1.1, NOTCH_TO = 13.5;     // NOT IN DIMS: macro: the notch is 170 px, 2.3 mm, wide; flat: it reaches 1.0 to 1.4 past the bar's inner edge
const TANG = 0.92;                      // NOT IN DIMS: macro 130 px, open 40 px: the tang is 1.8 wide
const WORD = { w: 10.7, cap: 1.55, a: 15.0, weight: 0.2, stretch: 1.3 };     // NOT IN DIMS: flat: 643 by 90 px, its middle 2.9 from the bowed edge; the letters are 1.3 times as wide as the dial's
const ARM = 1.05, THICK = 1.85, AIR = 0.05;                                  // side: an arm is 2.3 high at the pivot; [E] the bar's thickness

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A closed or open skin wound so that its normal at (i, j) faces `out`. */
function skin(ni, nj, pos, uv, out, i, j, closed = false) {
  const g = gridGeo(ni, nj, pos, uv, { closedJ: closed }), k = (i * (closed ? nj + 1 : nj) + j) * 3;
  return dot(g.attributes.normal.array.slice(k, k + 3), out) < 0 ? gridGeo(ni, nj, pos, uv, { closedJ: closed, flip: true }) : g;
}
/** n + 1 points spread evenly along a polyline. */
function spread(line, n) {
  const run = [0]; line.forEach((q, i) => { if (i) run.push(run[i - 1] + Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1])); });
  return range(0, run[run.length - 1], n).map((d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const t = (d - run[i - 1]) / (run[i] - run[i - 1]); return [mix(line[i - 1][0], line[i][0], t), mix(line[i - 1][1], line[i][1], t)]; });
}
const bend = (x, a, r, from, to, n = 24) => range(from, to, n).map((w) => [x + r * Math.cos(w * DEG), a + r * Math.sin(w * DEG)]);

export async function buildBuckle({ M, F, S, report }) {
  const o = S.o, group = new THREE.Group(), own = []; group.name = 'buckle';
  const q = S.loop(S.uP), at = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];                // the same for a direction
  const over = (a) => S.lift(S.sP - a) + S.faces(S.sP - a).top, below = (a) => S.lift(S.sP - a) - S.faces(S.sP - a).under;      // the long piece's two faces at a

  // ---------------------------------------------------------------- the two outlines, from the arm's end to the middle, in matching numbers of points
  const F0 = o.frame0, F1 = o.frame1, Rb = (BOW.x ** 2 + (F1 - BOW.a) ** 2) / (2 * (F1 - BOW.a)), ca = F1 - Rb;                          // the bow's radius and centre
  const cx = WIDE - CORNER, cy = ca + Math.sqrt((Rb - CORNER) ** 2 - cx ** 2), turn = Math.atan2(cy - ca, cx) / DEG;                       // the corner's centre, tangent to side and bow
  const bow = (x0, x1) => range(x0, x1, 40).map((x) => [x, ca + Math.sqrt(Rb ** 2 - x * x)]), xb = Rb * Math.cos(turn * DEG), mouth = 0.34;
  const CAP = 1.0, arm = F0 - INNER, legs = [
    [spread([[OPEN, -END + CAP], [OPEN, arm]], 16), spread([[WIDE, -END + CAP], [WIDE, arm + 0.6]], 16)],
    [spread(bend(OPEN - INNER, F0 - INNER, INNER, 0, 90), 14), spread([[WIDE, arm + 0.6], [WIDE, cy], ...bend(cx, cy, CORNER, 0, turn).slice(1)], 14)],
    [spread([[OPEN - INNER, F0], [NOTCH + mouth, F0]], 14), spread(bow(xb, 2.4), 14)],
    [spread([...bend(NOTCH + mouth, F0 + mouth, mouth, 270, 180, 10), ...bend(0, NOTCH_TO - NOTCH, NOTCH, 0, 90, 30)], 30), spread(bow(2.4, 0), 30)],
  ];
  const right = []; legs.forEach(([i, e], n) => i.forEach((p, k) => { if (k || !n) right.push({ I: p, E: e[k], bar: smooth((e[k][1] - 7) / 6.5), far: smooth((e[k][0] - 3) / 7) }); }));
  const away = (list, key) => list.forEach((p, i) => { const a = list[Math.max(0, i - 1)][key], b = i < list.length - 1 ? list[i + 1][key] : [-a[0], a[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p[`n${key}`] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });      // unit normal, to the right of the way: outwards
  away(right, 'I'); away(right, 'E');

  // ---------------------------------------------------------------- heights: the arms climb straight, the bar's face is a shallow arch that falls towards its bowed edge
  const rest = Math.max(...range(F0, F1, 12).map(over)) + AIR, peak = rest + THICK, climb = (peak - ARM) / F0;
  const hi = (a) => (a < F0 ? ARM + climb * a : peak + climb * (a - F0) - 0.047 * (a - F0) ** 2), lo = (a) => -ARM + (rest + ARM) * Math.sin(Math.PI / 2 * Math.min(1, Math.max(0, a / F0)));
  // one section, as [share of the width, distance in from the inner or outer outline, how far down from the face or up from the foot]
  const A = range(0, 90, 6), NT = 12;
  const ring = (p) => {
    const ri = mix(mix(0.5, 0.26, p.bar), 0.15, smooth((2.6 - p.I[0]) / 0.9)), rw = Math.min(mix(0.62, mix(0.95, 1.55, p.far), p.bar), Math.hypot(p.E[0] - p.I[0], p.E[1] - p.I[1]) - ri - 0.08), rd = Math.min(mix(0.62, mix(0.78, 1.1, p.far), p.bar), rw * 1.05), rl = 0.28, out = [];
    const put = (side, d, drop, foot) => { const [P, n] = side ? [p.E, p.nE] : [p.I, p.nI], k = side ? -1 : 1; out.push([P[0] + n[0] * d * k, P[1] + n[1] * d * k, drop, foot]); };
    for (const w of [...A].reverse()) put(0, ri * (1 - Math.sin(w * DEG)), ri * (1 - Math.cos(w * DEG)), 0);
    const a = [p.I[0] + p.nI[0] * ri, p.I[1] + p.nI[1] * ri], b = [p.E[0] - p.nE[0] * rw, p.E[1] - p.nE[1] * rw];
    for (const t of range(0, 1, NT).slice(1, -1)) out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), 0, 0]);
    for (const w of A) put(1, rw * (1 - Math.sin(w * DEG)), rd * (1 - Math.cos(w * DEG)), 0);
    for (const w of A) put(1, rl * (1 - Math.cos(w * DEG)), rl * (1 - Math.sin(w * DEG)), 1);
    for (const t of [0.25, 0.5, 0.75]) out.push([mix(p.E[0] - p.nE[0] * rl, p.I[0] + p.nI[0] * rl, t), mix(p.E[1] - p.nE[1] * rl, p.I[1] + p.nI[1] * rl, t), 0, 1]);
    for (const w of A) put(0, rl * (1 - Math.sin(w * DEG)), rl * (1 - Math.cos(w * DEG)), 1);
    return out.map(([x, y, d, foot]) => [x, y, foot ? lo(y) + d : hi(y) - d]);
  };
  // the arm's end is rounded in every direction: its first section, drawn in towards its middle
  const first = right[0], caps = range(0, 90, 9).slice(0, -1).map((w) => { const k = Math.max(0.02, Math.sin(w * DEG)), a = -END + CAP * (1 - Math.cos(w * DEG)), r = ring(first), dy = a - first.I[1], my = (hi(first.I[1]) + lo(first.I[1])) / 2, mx = (OPEN + WIDE) / 2; return r.map(([x, y, h]) => [mx + (x - mx) * k, y + dy, my + (h - my) * k]); });
  const side = [...caps, ...right.map(ring)], all = [...side, ...side.slice(0, -1).reverse().map((r) => r.map(([x, y, h]) => [-x, y, h]))], NR = all[0].length, iMid = caps.length + 40;
  const metal = [skin(all.length, NR, (i, j, t) => at(...all[i][j], t), null, way(0, 0, 1), iMid, A.length + (NT >> 1), true)];

  { // the bar's face is one smooth arch: its true normals, whatever way the sections fan out round the notch
    const n = metal[0].attributes.normal; all.forEach((r, i) => { if (i >= caps.length && i < all.length - caps.length) for (let j = A.length - 1; j < A.length + NT; j++) { const a = r[j][1], s = (hi(a + 0.01) - hi(a - 0.01)) / 0.02, l = Math.hypot(1, s), v = way(0, -s / l, 1 / l); n.setXYZ(i * (NR + 1) + j, ...v); } });
  }

  // ---------------------------------------------------------------- the pivot bar, and the dark holes in the arms
  metal.push(skin(2, 32, (i, j, t) => { const w = TAU * j / 32; at((i ? 1 : -1) * (OPEN + 0.3), o.pivotR * Math.cos(w), o.pivotR * Math.sin(w), t); }, null, way(0, 1, 0), 0, 0, true));
  const holes = [], disc = (list, r, lift) => { for (const e of [1, -1]) list.push(skin(3, 28, (i, j, t) => { const w = TAU * j / 28, c = r * Math.max(0.001, i / 2); at(e * (WIDE + lift), c * Math.cos(w), c * Math.sin(w) - 0.12, t); }, null, [e, 0, 0], 1, 3, true)); };
  disc(holes, 0.5, 0.012);                                                                         // macro: a small dark hole, nothing bright in it

  // ---------------------------------------------------------------- the tang: an eye round the pivot, under the long piece, up through the hole in use, over into the notch
  const H = S.sP - S.holeS[o.inUse], face = hi(NOTCH_TO), HT = 0.42;
  const keys = [[0.5, 0], [1.6, 0.12], [3.2, 0.2], [5, Math.min(0.1, below(5) - HT - 0.12)], [H - 1.7, below(H - 1.7) - HT - 0.1], [H - 0.75, below(H - 0.2) - 0.28], [H - 0.12, 0.55], [H + 0.18, over(H) - 0.35], [H + 0.75, face - 0.35], [H + 1.75, face + 0.12], [H + 2.9, face + 0.16], [NOTCH_TO - 1.0, face - 0.02], [NOTCH_TO - 0.72, face - 0.1]];
  const spine = []; keys.slice(0, -1).forEach((_, i) => { const P = [-1, 0, 1, 2].map((d) => keys[Math.min(keys.length - 1, Math.max(0, i + d))]), T = P.map((_, k) => k); for (let k = 1; k < 4; k++) T[k] = T[k - 1] + Math.max(0.05, Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])) ** 0.5; for (const f of range(0, 1, 7).slice(0, -1)) { const t = mix(T[1], T[2], f), l = (a, b, i0, i1) => [0, 1].map((c) => (a[c] * (T[i1] - t) + b[c] * (t - T[i0])) / (T[i1] - T[i0])), a1 = l(P[0], P[1], 0, 1), a2 = l(P[1], P[2], 1, 2), a3 = l(P[2], P[3], 2, 3); spine.push(l(l(a1, a2, 0, 2), l(a2, a3, 1, 3), 1, 2)); } });
  spine.push(keys[keys.length - 1]);
  const slope = spine.map((_, i) => { const b = spine[Math.min(spine.length - 1, i + 1)], c = spine[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]); return [(b[0] - c[0]) / l, (b[1] - c[1]) / l]; });
  const N1 = spine.length - 1, nib = [...spine.map((_, i) => [i, 0, 1]), ...range(0, 90, 10).slice(1).map((w) => [N1, Math.sin(w * DEG), Math.max(0.015, Math.cos(w * DEG))])], NS = 26;
  const round = range(0, TAU, NS).map((w) => [Math.cos(w), Math.sin(w)].map((c) => Math.sign(c) * Math.abs(c) ** 0.82));
  const wide = (a) => mix(0.74, TANG, smooth((a - H - 0.2) / 1.3));                             // it squeezes through the 1.7 mm hole
  metal.push(skin(nib.length, NS, (i, j, t) => { const [n, s, c] = nib[i], [v, w] = round[j], y = spine[n][0], W = wide(y), h = w * HT * c ** 0.7, d = s * W * 0.9; at(v * W * c, y + slope[n][0] * d - slope[n][1] * h, spine[n][1] + slope[n][1] * d + slope[n][0] * h, t); }, null, way(0, -slope[30][1], slope[30][0]), 30, NS / 4 | 0, true));
  const eye = [[-0.8, 0.7], [-0.86, 0.95], [-0.8, 1.1], [-0.65, 1.17], [0.65, 1.17], [0.8, 1.1], [0.86, 0.95], [0.8, 0.7]];
  metal.push(skin(eye.length, 32, (i, j, t) => { const w = TAU * j / 32; at(eye[i][0], eye[i][1] * Math.cos(w), eye[i][1] * Math.sin(w), t); }, null, way(0, 1, 0), 3, 0, true));

  // under the leather tang and eye stand in the dark: seen through a hole they must not shine
  const dim = (g, hidden) => { const n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(n.count * 3).fill(1); for (let i = 0; i < n.count; i++) { const a = (p.getY(i) - q.P[0]) * q.T[0] + (p.getZ(i) - q.P[1]) * q.T[1]; if (a < hidden && n.getY(i) * q.N[0] + n.getZ(i) * q.N[1] > -0.2) c.fill(0.08, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
  dim(metal[metal.length - 2], H - 0.5); dim(metal[metal.length - 1], 9);

  // ---------------------------------------------------------------- TIMEX, on a sheet of its own that follows the bar's face
  const px = 90, hx = 5.7, ha = 1.05, cw = Math.round(2 * hx * px), ch = Math.round(2 * ha * px), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.fillStyle = '#000'; c2.fillRect(0, 0, cw, ch); c2.fillStyle = '#fff'; c2.filter = 'blur(1.3px)'; c2.setTransform(px * WORD.stretch, 0, 0, -px, cw / 2, ch / 2);
  timex(c2, WORD.cap, { weight: WORD.weight, width: WORD.w / WORD.stretch });
  const ink = c2.getImageData(0, 0, cw, ch).data, v = (i, j) => ink[(Math.min(ch - 1, Math.max(0, j)) * cw + Math.min(cw - 1, Math.max(0, i))) * 4] / 255, col = new Uint8Array(cw * ch * 4), nrm = new Uint8Array(cw * ch * 4);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const e = ((ch - 1 - j) * cw + i) * 4, a = (v(i + 1, j) - v(i - 1, j)) * 3.6, b = (v(i, j - 1) - v(i, j + 1)) * 3.6, speck = ((((j * cw + i) * 2654435761) >>> 0) / 4294967296 - 0.5) * 0.16, l = Math.hypot(a + speck, b - speck, 1);
    nrm[e] = 127.5 + 127 * (a + speck) / l; nrm[e + 1] = 127.5 + 127 * (b - speck) / l; nrm[e + 2] = 127.5 + 127 / l; nrm[e + 3] = 255; col[e] = col[e + 1] = col[e + 2] = 255 - 130 * Math.min(1, Math.hypot(a, b) / 1.6); col[e + 3] = Math.min(255, v(i, j) * 440);
  }
  const tex = (data, srgb) => { const t = new THREE.DataTexture(data, cw, ch); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; own.push(t); return t; };
  const cut = F.engraved.clone(); own.push(cut); Object.assign(cut, { map: tex(col, true), normalMap: tex(nrm), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const hand = Math.sign(q.T[0] * q.N[1] - q.T[1] * q.N[0]) || 1;                                 // seen from outside with the bowed edge up, x runs to the right when this is 1
  const word = skin(33, 9, (i, j, t) => { const a = WORD.a + ha * (j / 4 - 1); at(hand * hx * (i / 16 - 1), a, hi(a) + 0.012, t); }, (i, j, t) => { t[0] = i / 32; t[1] = j / 8; }, way(0, 0, 1), 16, 4);

  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  for (const g of metal) if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  add(merge(metal), F.steelAO, 'buckle-frame'); add(merge(holes), F.dark, 'buckle-holes').castShadow = false;
  const w = add(word, cut, 'buckle-word'); w.castShadow = false; w.renderOrder = 2;
  let triangles = 0; group.traverse((m) => { if (!m.isMesh) return; triangles += m.geometry.index.count / 3; const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { report.warnings.push(`buckle: ${m.name} has a point that is no number`); break; } });
  const low = Math.min(...spine.map((p) => p[1])) - HT; if (low < below(H) - 0.95) report.warnings.push(`buckle: the tang hangs ${low.toFixed(2)} under the bar`);
  report.buckle = { triangles, wide: 2 * WIDE, long: +(F1 + END).toFixed(2), high: +peak.toFixed(2), tangLow: +low.toFixed(2) };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
