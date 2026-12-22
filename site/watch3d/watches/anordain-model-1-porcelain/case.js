// The Model 1's mid-case with its four lugs, from z 0 (the lugs reach down to D.lugFoot) to D.flankTop: one satin flank from
// lug to lug, on each lug a polished top, a bevel that grows from a hairline to the full width of the tip and a round nose, the
// small three-cornered facet at its inner root, the two shoulders the crown sits between, the polished wall the strap turns
// against, the dark inside and the spring bars.
// The lines come from the maker's line drawing through D. What it leaves out was read off mainspring-lug.jpg, -extra-12, -extra-22
// (the root), mainspring-crown-side.jpg (the crown's pocket) and wornwound-lug-closeup.jpg (the bevel).
// One quarter (x > 0, y > 0) is built and mirrored; the crown's side has its own flank and bevel up to the shoulders' end.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { curve } from './dims.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const lerp = (p, q, t) => p.map((v, k) => mix(v, q[k], t)), across = (p, q, n) => span(0, 1, n).map((t) => lerp(p, q, t));

/** A sheet through rows of points, facing `toward`. uv(p, i, j) in mm, u along the grain; shade(p, i, j) a grey for hollows; flat: a plane, whose rows may run to a point. */
function sheet(P, toward, { uv = (p) => [p[1], p[0]], shade = () => 1, flat = false } = {}) {
  const make = (flip) => gridGeo(P.length, P[0].length, (i, j, o) => { [o[0], o[1], o[2]] = P[i][j]; }, (i, j, o) => { const t = uv(P[i][j], i, j); o[0] = t[0] / BRUSH_TILE; o[1] = t[1] / BRUSH_TILE; },
    { flip, color: (i, j, o) => { o[0] = o[1] = o[2] = shade(P[i][j], i, j); } });
  const g = make(false), n = g.attributes.normal;
  let sum = 0; for (let i = 0; i < n.count; i++) sum += n.getX(i) * toward[0] + n.getY(i) * toward[1] + n.getZ(i) * toward[2];
  const out = sum < 0 ? make(true) : g, p = out.attributes.position, a = out.attributes.normal;
  for (let i = 0; i < a.count; i++) {
    if (flat) { a.setXYZ(i, ...toward); continue; }
    const nx = Math.abs(p.getX(i)) < 1e-6 ? 0 : a.getX(i), ny = Math.abs(p.getY(i)) < 1e-6 ? 0 : a.getY(i), l = Math.hypot(nx, ny, a.getZ(i)) || 1;   // no crease where the quarters meet
    a.setXYZ(i, nx / l, ny / l, a.getZ(i) / l);
  }
  return out;
}
/** The same sheet on another corner of the case; the grain runs on across y = 0. */
function mirrored(g, sx, sy) {
  const o = g.clone(), uv = o.attributes.uv, ix = o.index.array;
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sy < 0) for (let i = 0; i < uv.count; i++) uv.setX(i, -uv.getX(i));
  if (sx * sy < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return o;
}

/** Every line of one quarter, from D. NOT IN DIMS figures are for the 38 mm and grow with the case (u). */
function lines(D, S) {
  const u = D.bandR / 18.95, T = D.flankTop, R = D.bandR, circle = (y, r = R) => Math.sqrt(Math.max(0, r * r - y * y));
  const HAIR = 0.05 * u;                                   // NOT IN DIMS: [R] wornwound-lug-closeup.jpg, the bright line along the flank's top
  // The shoulders. NOT IN DIMS, [R] line drawing, side view: the flank's upper edge falls 0.65 below the case's top beside the crown and
  // its foot rises as much (rows y 2.6 to 7.3: 0.65 0.64 0.62 0.59 0.54 0.49 0.41 0.33 0.23 0.05 0); D.guardTop and guardFoot say 1.31.
  const drop = (y) => 0.66 * u * (1 - Math.pow(clamp((y / u - 2) / 5.2, 0, 1), 2.5));
  // D.guard, evened out: what it stands off the case's circle is 1.23 ((7.6 - y) / 5) ^ 2 to 0.03
  const [gy, gx] = D.guard[0], gEnd = 1.027 * D.guard[D.guard.length - 1][0], off = (y) => (gx - circle(gy)) * Math.pow(Math.max(0, gEnd - y) / (gEnd - gy), 2);
  // the flat top's outer line there: NOT IN DIMS, [R] front view, rows y 2 to 3.6: 0.69 0.57 0.44 0.30 0.21 0.10 off the circle
  const flat = (y) => 0.69 * u * Math.pow(clamp((4.3 - y / u) / 2.3, 0, 1.2), 1.3);
  // the crown's pocket, half its width by height. NOT IN DIMS: [R] mainspring-crown-side.jpg; its flare at the foot from the side view
  const POCKET = [[0, 3.25], [0.24, 3.0], [0.38, 2.8], [0.49, 2.6], [0.62, 2.4], [0.9, 2.56], [1.6, 2.84], [2.6, 2.94], [3.6, 2.9], [4.4, 2.74], [4.85, 2.4], [5.17, 2.0]];
  const pocket = (z) => u * curve(POCKET, z * 5.17 / T);

  // the line between the lug's top and its bevel. NOT IN DIMS, [R] line drawing, front view, rows y 12.5 to 19: D.ridgeX runs up to 0.3 inside it below y 18
  const RIDGE = [[9.5, 16.33], [11, 15.27], [12, 14.6], [13, 13.97], [14, 13.42], [15, 12.88], [16, 12.38], [17, 11.94], [18, 11.53], [19, 11.18]];
  const ridgeX = [...RIDGE.map((p) => p.map((v) => v * u)), ...D.ridgeX.filter(([y]) => y > 19.3 * u)];
  const ridge = (y, crown) => { const c = circle(y) - HAIR + (crown ? flat(y) : 0), y0 = ridgeX[0][0]; return y <= y0 ? [c, T] : [curve(ridgeX, y), Math.min(T, curve(D.ridgeZ, y))]; };
  const e0 = D.edgeX[0][0], e1 = D.edgeX[2][0];
  const edge = (y, crown) => [mix(circle(y), curve(D.edgeX, y), smooth((y - e0) / (e1 - e0))) + (crown ? off(y) : 0), Math.min(curve(D.edgeZ, y), T - Math.max(HAIR, crown ? drop(y) : 0))];
  const foot = (y, crown) => (crown && y < 7.3 * u ? drop(y) : Math.min(0, curve(D.underEdge, y)));

  // The nose: a round of 0.75 about the lug's width, touching the top's line, half the length over the lugs, down to the underside.
  // NOT IN DIMS: [R] line drawing, side view, columns at 0.3, 0.6 and 1.0 over the back: y 22.54, 22.90, 23.05
  const rn = 0.75 * u, cy = D.lugToLug / 2 - rn;
  const away = (cz) => { let d = 9; for (let y = cy - 1; y < cy + rn; y += 0.005) d = Math.min(d, Math.hypot(y - cy, curve(D.ridgeZ, y) - cz)); return d; };
  let a = D.lugFoot, b = D.lugFoot + 3 * rn; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (curve(D.ridgeZ, cy) > m && away(m) > rn) a = m; else b = m; }
  const cz = (a + b) / 2; let yT = cy, best = 9;
  for (let y = cy; y < cy + rn; y += 0.002) { const d = Math.hypot(y - cy, curve(D.ridgeZ, y) - cz); if (d < best) { best = d; yT = y; } }
  const t0 = Math.atan2(curve(D.ridgeZ, yT) - cz, yT - cy), t1 = -Math.asin(clamp((cz - D.lugFoot) / rn, 0, 1));
  const nose = (t, inset = 0) => { const w = mix(t0, t1, t); return [cy + (rn - inset) * Math.cos(w), Math.max(D.lugFoot, cz + (rn - inset) * Math.sin(w))]; };
  const yB = nose(1)[0];                                   // where the nose meets the underside; the flank ends a hair short of it

  // The root. A: the inside face's end; B: the short wall's end on the case; C: the facet's far corner.
  // NOT IN DIMS: C, [R] front view, (10.9, 15.6) where the lug's inner line reaches the bezel; D.root has it at (11.75, 15.05)
  const on = ([x, y]) => { const k = R / Math.hypot(x, y); return [x * k, y * k]; };
  const A = D.root[0], B = on(D.root[1]), C = on([10.9, 15.6]), l = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (A[1] - B[1]) / l, ny = -(A[0] - B[0]) / l;   // n: from the short wall into the steel
  // the bright bevel on the inside edge: 0.22 wide and twice as deep at the root, a hairline at the tip. NOT IN DIMS: [R] mainspring-lug.jpg
  const bw = (y) => u * (0.045 + 0.175 * Math.pow(clamp((yT - y) / (yT - A[1]), 0, 1), 1.3)), bd = (y) => 2 * bw(y);
  const wa = 0.2 * u, wb = 0.12 * u, A1 = [A[0] + bw(A[1]), A[1] + (wa - nx * bw(A[1])) / ny], along = wb / ((C[0] - B[0]) * nx + (C[1] - B[1]) * ny), B1 = lerp(B, C, along);
  const top = (y) => curve(D.ridgeZ, y), zB = top(A[1]) - 0.6 * u;       // NOT IN DIMS: [E] the facet's low corner, from the root's heights in the same picture
  const rootX = (y) => { const t = clamp((y - C[1]) / (A1[1] - C[1]), 0, 1); return mix(C[0], A1[0], t) + 0.4 * u * t * (1 - t); };
  const inner = (y) => (y < A1[1] ? rootX(y) : A[0] + bw(y));

  // The wall between the lugs is cut in at its foot for the leather, which is folded round the bar at S.o.barWrap
  const wrap = S.o.barWrap, clear = 0.09, need = (z) => { const h = Math.abs(z - D.barZ); return h < wrap ? D.barY - Math.sqrt(wrap * wrap - h * h) - clear : 99; };
  const cut = Math.max(0, R - Math.min(...span(0, 1, 20).map(need))), high = 1.3 * u, wall = (z) => R - cut * smooth(1.25 * (1 - z / high));
  const room = Math.min(...span(0, T, 200).map((z) => need(z) + clear - wall(z)));
  return { u, T, R, HAIR, circle, drop, off, flat, pocket, ridge, edge, foot, nose, yT, yB, A, B, C, A1, B1, zB, bw, bd, top, inner, wall, cut, room, lean: Math.sin(t0), yr0: ridgeX[0][0] };
}

function quarter(D, L, crown) {
  const { u, T, R, circle } = L, shiny = [], satin = [], dark = [], w0 = 0.66 * u, yEnd = 7.3 * u, X = [1, 0.3, 0], UP = [0, 0, 1];
  // --- how the rows run: up to the tip by y, then round the nose. The flank's edge lags behind so that the bevel's end comes out round
  const ys = [...span(0, yEnd, 18).slice(0, -1), ...span(yEnd, 12 * u, 12).slice(0, -1), ...span(12 * u, L.yT, 40)], eT = L.yB - 0.34 * u, eB = L.yB - 0.03 * u, y1 = 19 * u;
  const late = (y) => (y < y1 ? y : y1 + (eT - y1) * ((y - y1) / (L.yT - y1)));
  const rows = [...ys.map((y) => ({ y, e: late(y), n: null })), ...span(0, 1, 12).slice(1).map((n) => ({ y: 0, e: mix(eT, eB, n), n }))];
  const arcs = new Map(); let run = 0, last = null;        // the grain's own measure along the flank
  for (const y of span(0, eB, 400)) { const x = L.edge(y, crown)[0]; if (last) run += Math.hypot(x - last[0], y - last[1]); last = [x, y]; arcs.set(y, run); }
  const table = [...arcs], sAt = (y) => { const i = clamp(Math.floor(y / eB * 400), 0, 399); return mix(table[i][1], table[i + 1][1], y / eB * 400 - i); };
  /** Where a row of the crown's side starts: at the pocket's wall, at the height z it has there. */
  const start = (y, z) => (crown && y < yEnd ? mix(L.pocket(z), yEnd, y / yEnd) : y);
  const near = (p) => (crown ? 1 - 0.4 * Math.exp(-(((Math.max(0, Math.hypot(p[1], p[2] - D.crownZ) - 2.9 * u)) / (0.5 * u)) ** 2)) : 1);

  // --- the flank, and the bevel over it (on the crown's side the shoulders' upper chamfer is its beginning)
  const ez = (e) => { const z = L.edge(e, crown)[1], t = clamp((e - eT) / (eB - eT), 0, 1); return mix(z, D.lugFoot, t * t); };
  satin.push(sheet(rows.map(({ e }) => span(0, 1, 12).map((f) => { const y = start(e, mix(w0, T - w0, f)); return [L.edge(y, crown)[0], y, mix(L.foot(y, crown), ez(y), f)]; })), X, { uv: (p) => [sAt(p[1]), p[2]], shade: near }));
  const ridgeAt = ({ y, n }) => { if (n === null) return null; const [q, z] = L.nose(n); return [L.ridge(L.yT)[0] + 0.14 * u * n, q, z]; };
  shiny.push(sheet(rows.map((r) => span(0, 1, 6).map((f) => {
    const far = ridgeAt(r), z = T - w0 * (1 - f), ye = start(r.e, z), yr = start(r.y, z);
    const E = [L.edge(ye, crown)[0], ye, ez(ye)], I = far || [L.ridge(yr, crown)[0], yr, L.ridge(yr)[1]];
    const p = lerp(E, I, f), k = 0.14 * u * 4 * f * (1 - f) * (r.n === null ? smooth((r.y - L.yT + 1.2 * u) / (1.2 * u)) : 1 - r.n * r.n);   // the nose is round across as well
    return [p[0] + 0.5 * k, p[1] + 0.85 * k, p[2] + 0.2 * k];
  })), [0.7, 0.2, 0.7], { shade: near }));

  // --- the lug's top: behind the facet it runs in under the bezel; from the root on it is as wide as the lug, and rolls over the nose
  const swell = (I, O, n, h) => span(0, 1, n).map((f) => { const p = lerp(I, O, f); p[2] += h * 4 * f * (1 - f); return p; });
  const yr0 = L.yr0, yC = L.C[1], lug = ys.filter((y) => y > yC + 0.05), root = lug.filter((y) => y < L.A1[1] - 0.05), arm = lug.filter((y) => y > L.A[1] + 0.05);
  const topRow = (y) => {
    const [x, z] = L.ridge(y), hid = Math.min(circle(y, R - 0.06 * u * smooth((yC - y) / (0.6 * u))), x - 0.02);
    return swell([y < yC ? hid : L.inner(y), y, z], [x, y, z], 6, 0.025 * u * smooth((y - yr0) / (yC - yr0)));
  };
  const tip = span(0, 1, 12).slice(1);
  shiny.push(sheet([...[...span(yr0, yC, 24), ...root, L.A1[1], ...arm].map(topRow), ...tip.map((n) => { const [y, z] = L.nose(n), o = ridgeAt({ n }), h = 0.025 * u * (1 - n); return swell([D.lugIn + L.bw(L.yT), y, z], o, 6, 0).map((p, j) => { p[2] += h * 4 * (j / 6) * (1 - j / 6); return p; }); })], [0, 0.4, 1]));

  // --- the inside edge's bevel, and the inside face down to the underside
  const [Ax, Ay] = L.A, tw = L.bw(L.yT), td = L.bd(L.yT) * L.lean, zA = L.top(Ay) - L.bd(Ay);
  const low = [[Ay, zA], ...arm.map((y) => [y, L.top(y) - L.bd(y)]), ...tip.map((n) => L.nose(n, td))];
  const upper = [[L.A1[0], L.A1[1], L.top(L.A1[1])], ...arm.map((y) => [Ax + L.bw(y), y, L.top(y)]), ...tip.map((n) => [Ax + tw, ...L.nose(n)])];
  shiny.push(sheet(low.map(([y, z], i) => [upper[i], [Ax, y, z]]), [-0.8, 0.1, 0.5]));
  shiny.push(sheet(low.map(([y, z], i) => { const q = Math.min(y, low[low.length - 1][0] - 0.06 * u - 1.2 * u * (low.length - 1 - i) / low.length); return across([Ax, y, z], [Ax, q, Math.min(z, L.foot(q))], 3); }), [-1, 0, 0], { flat: true, shade: (p) => mix(0.65, 1, smooth((p[1] - Ay) / (2 * u))) }));

  // --- the root: the facet between the lug's top and the case, the short wall under it with its own bevel
  const f0 = [...span(0, 1, 10)], zC = L.top(yC), chord = (t) => [...lerp(L.B1, L.C, t), mix(L.zB, zC, t)];
  const rim = (t) => { const y = mix(L.A1[1], yC, t); return [L.inner(y), y, L.top(y)]; };
  const lip = (t) => { const p = lerp(rim(t), chord(t), 0.15); p[2] = mix(p[2], rim(t)[2], 0.55 * smooth(t / 0.25)); return p; };   // the thin bright line along the top's edge
  shiny.push(sheet(f0.map((t) => [rim(t), lip(t)]), [-0.2, 0, 1]));
  shiny.push(sheet(f0.map((t) => { const a = lip(t), b = chord(t); return span(0, 1, 4).map((f) => { const p = lerp(a, b, f); p[2] -= 0.2 * u * f * (1 - f) * 4 * t * (1 - t); return p; }); }), [-0.4, 0, 1], { shade: (p, i, j) => mix(1, 0.8, j / 4) }));
  const Bl = [...L.B, L.zB - 0.2 * u], Al = [Ax, Ay, zA], past = lerp(L.A, L.B, 1 + 0.5 * u / Math.hypot(L.A[0] - L.B[0], L.A[1] - L.B[1]));
  shiny.push(sheet([[upper[0], Al], [[...L.B1, L.zB], Bl]], [-0.4, 0.7, 0.6]));
  shiny.push(sheet([L.A, L.B, past].map((p, i) => across([...p, [Al, Bl, Bl][i][2]], [...p, 0], 4)), [-0.5, 0.85, 0], { shade: (p) => mix(0.55, 0.9, smooth(p[2] / (2 * u))) }));
  shiny.push(sheet([[[Ax, Ay, 0], [Ax, circle(Ax, R - 0.5 * u), 0]], [[...past, 0], [past[0], past[1] - 0.4 * u, 0]]], [0, 0, -1], { shade: () => 0.5 }));

  // --- the case's own wall: between the lugs with its foot cut in, flat behind the facet, round again over the lug's top
  const phi = Math.atan2(L.B[0], L.B[1]), EASE = 0.07 * u, zs = [...span(0, 1.3 * u, 8), ...span(1.3 * u, T - EASE, 4).slice(1)];
  const ring = span(0, phi + 0.004, 14).map((a) => [Math.sin(a), Math.cos(a)]);
  shiny.push(sheet(ring.map(([s, c]) => zs.map((z) => [L.wall(z) * s, L.wall(z) * c, z])), [0.2, 1, 0], { shade: (p) => mix(0.7, 1, smooth(p[2] / (1.6 * u))) }));
  const flat = f0.map((t) => lerp(L.B, L.C, t)), arcC = span(yC, yr0, 14).map((y) => [circle(y), y]);
  shiny.push(sheet(flat.map((p, i) => { const t = clamp((f0[i] - 0.03) / 0.97, 0, 1); return across([...p, mix(L.zB, zC, t) - 0.12 * u], [...p, T - EASE], 4); }), [0.5, 0.85, 0], { shade: (p, i, j) => mix(0.72, 1, j / 4) }));
  const roof = (y) => { const [x, z] = L.ridge(y), [ex, h] = L.edge(y); return Math.min(T - EASE, mix(z, h, clamp((circle(y) - x) / (ex - x), 0, 1))) - 0.06 * u; };   // where the bevel or the top meets the wall
  shiny.push(sheet(arcC.map((p) => across([...p, roof(p[1])], [...p, T - EASE], 2)), [0.7, 0.7, 0], { shade: (p, i, j) => mix(0.72, 1, j / 2) }));
  for (const line of [ring.map(([s, c]) => [R * s, R * c]), flat, arcC]) {
    const inn = (d) => (p) => { const k = 1 - d / Math.hypot(...p); return [p[0] * k, p[1] * k]; };
    shiny.push(sheet(line.map((p) => [[...p, T - EASE], [...inn(EASE)(p), T]]), [0.4, 0.5, 0.7]), sheet(line.map((p) => [[...inn(EASE)(p), T], [...inn(0.6 * u)(p), T]]), UP, { shade: (p, i, j) => (j ? 0.35 : 0.8) }));
  }
  // --- the flat top over the flank and the shoulders, up to the bevel
  shiny.push(sheet(span(0, yr0, 24).map((y) => { const q = crown && y < yEnd ? mix(L.pocket(T), yEnd, y / yEnd) : y; return [[circle(q, R - 0.6 * u), q, T], [L.ridge(q, crown)[0], q, T]]; }), UP, { shade: (p, i, j) => (j ? 1 : 0.35) }));

  // --- underneath: the shoulders' lower chamfer, the thin rim round the back, the lugs' satin undersides (two faces, a crease at 17.8)
  const under = (y) => [y, L.foot(y)], KEEP = D.backR + 0.06, ins = (y) => Math.max(Ax, circle(y, KEEP)), yK = Math.sqrt(KEEP * KEEP - Ax * Ax);
  const y10 = D.underEdge[0][0], brk = D.underEdge[D.underEdge.length - 2][0];
  if (crown) shiny.push(sheet(span(0, yEnd, 18).map((y0) => span(0, 1, 3).map((f) => { const y = start(y0, w0 * (1 - f)); return [mix(L.edge(y, true)[0], circle(y) - L.HAIR + L.flat(y), f), y, L.drop(y) * (1 - f)]; })), [0.7, 0, -0.7], { shade: near }));
  shiny.push(sheet(span(0, y10, 24).map((y0) => { const y = crown && y0 < yEnd ? mix(L.pocket(0), yEnd, y0 / yEnd) : y0; return [[circle(y, D.backR - 0.4 * u), y, 0], [crown && y < yEnd ? circle(y) - L.HAIR + L.flat(y) : L.edge(y, crown)[0], y, 0]]; }), [0, 0, -1], { shade: (p, i, j) => (j ? 0.9 : 0.5) }));
  const c = Math.cos(0.12), s = Math.sin(0.12), grain = { uv: (p) => [p[1] * c - p[0] * s, p[1] * s + p[0] * c] };
  const sole = (list, inY = (y) => y) => sheet(list.map((y) => across([ins(inY(y)), inY(y), under(y)[1]], [L.edge(y, false)[0], y, under(y)[1]], 4)), [0, 0, -1], grain);
  satin.push(sole(span(y10, brk, 26)), sole(span(brk, eB, 8), (y) => mix(brk, L.yB, (y - brk) / (eB - brk))));
  const hidden = span(y10, yK, 20);
  shiny.push(sheet(hidden.map((y) => [[circle(y, KEEP), y, 0.03], [circle(y, KEEP), y, L.foot(y)]]), [-0.7, -0.7, 0], { shade: () => 0.5 }));
  dark.push(sheet(hidden.map((y) => [[circle(y, KEEP) + 0.01, y, 0.03], [circle(y, R - 0.5 * u), y, 0.03]]), [0, 0, -1]));   // nothing to see through beside the back's edge
  shiny.push(sheet(span(yK, Ay, 6).map((y) => [[Ax, y, 0.03], [Ax, y, L.foot(y)]]), [-1, 0, 0], { shade: () => 0.6 }));

  // --- the pocket the crown sits in: its wall from the flank and the chamfers in to the floor
  if (crown) {
    const FLOOR = R - 0.29 * u, mouth = [];
    for (const f of span(0, 1, 8)) { const y = start(0, w0 * f); mouth.push([mix(circle(y) - L.HAIR + L.flat(y), L.edge(y, true)[0], f), y, L.drop(y) * f]); }
    for (const f of span(0, 1, 24).slice(1)) { const y = start(0, mix(w0, T - w0, f)); mouth.push([L.edge(y, true)[0], y, mix(L.foot(y, true), ez(y), f)]); }
    for (const f of span(0, 1, 8).slice(1)) { const y = start(0, T - w0 * (1 - f)), E = [L.edge(y, true)[0], ez(y)], I = [L.ridge(y, true)[0], T]; mouth.push([mix(E[0], I[0], f), y, mix(E[1], I[1], f)]); }
    shiny.push(sheet(mouth.map((p) => across(p, [FLOOR, p[1], p[2]], 4)), [0, -1, 0], { shade: (p, i, j) => mix(0.9, 0.3, j / 4) }));
    dark.push(sheet(mouth.map((p) => [[FLOOR, 0, p[2]], [FLOOR, p[1] + 0.05, p[2]]]), [1, 0, 0]));
  }
  return { shiny, satin, dark };
}

export async function buildCase({ F, D, S, report }) {
  const group = new THREE.Group(), L = lines(D, S), all = { shiny: [], satin: [], dark: [] }, { u, T } = L;
  group.name = 'case';
  for (const sx of [1, -1]) {
    const q = quarter(D, L, sx > 0);
    for (const sy of [1, -1]) for (const k of Object.keys(all)) for (const g of q[k]) all[k].push(sx > 0 && sy > 0 ? g : mirrored(g, sx, sy));
  }
  // what keeps the light out: a floor at the case's foot and a ceiling under the dial, both out to the wall, and the wall behind them
  const r0 = D.moveR + 0.12, r1 = L.R - 0.35 * u, zd = D.moveTop - 0.06;
  all.dark.push(lathe([[[r1, 0.04], [r0, 0.04]].reverse(), [[r1, zd], [r0, zd]], [[r0, zd - 0.04], [r1, zd - 0.04]], [[r1, T - 0.05], [r1, 0]], [[r1 + 0.02, 0], [r1 + 0.02, 0.6]]], { segs: 120, shade: () => 1 }));
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  add(merge(all.satin), F.satinAO, 'case satin'); add(merge(all.shiny), F.steelAO, 'case polished'); add(merge(all.dark), F.dark, 'case inside');

  // the spring bars: a tube, stepped down to the thin ends that stand in the lugs
  const r = D.barR, thin = 0.42 * r, half = D.lugIn - 0.35 * u, e = 0.12 * r;    // NOT IN DIMS: [E] the ends
  const side = [[[r - e, half], [r, half - e]], [[r, half - e], [r, 0]]], tip = [[[thin, half + 0.7 * u], [thin, half]], [[thin, half], [r - e, half]]];
  const bar = lathe([...tip, ...side, ...[...side].reverse().map((l) => l.map(([x, z]) => [x, -z]).reverse()), ...[...tip].reverse().map((l) => l.map(([x, z]) => [x, -z]).reverse())].map((l) => l.slice().reverse()), { segs: 28 });
  bar.rotateY(Math.PI / 2);
  for (const s of [1, -1]) add(bar, F.steel, 'spring bar').position.set(0, s * D.barY, D.barZ);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0), box = new THREE.Box3().setFromObject(group);
  const need = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  need(triangles <= 60000, `${triangles} triangles, over 60000`);
  need(Math.abs(box.max.y - D.lugToLug / 2) < 0.03 && Math.abs(box.min.y + D.lugToLug / 2) < 0.03, `the lugs reach y ${box.max.y.toFixed(2)}`);
  need(Math.abs(box.min.z - D.lugFoot) < 0.02 && Math.abs(box.max.z - T) < 0.02, `the case runs from z ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}`);
  need(L.room >= 0.05, `the strap's fold has ${L.room.toFixed(2)} of room at the case's wall`);
  report.case = { triangles, strapRoom: +L.room.toFixed(3), cutIn: +L.cut.toFixed(2) };
  return { group };
}
