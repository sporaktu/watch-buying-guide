// What hangs on the sides and the top: hood insert and its outlets, cowl, wipers, fender vents, trail sights, side markers, mirrors,
// door handles, fuel door, sills, steps, mud flaps, antenna. x back, y up, z to the driver's side; places read off Ford's pictures [R].
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, roundBox, geometry } from '../shapes.js';
import { panel, knots, jamb, mirrorZ } from '../panel.js';
import { roundPoly, gridGeo } from '../../watch3d/kit/geo.js';
import { Bag, drape, dense, box, circle, stand, ready } from '../bag.js';
import { word } from '../letters.js';
import { mark } from '../marks.js';
import { vOfFender, fair, VENT } from './body.js';
import { corner } from './front.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), { smooth, lerp } = D;
/** A moulded pod: one outline [x, y] carried from z0 to z1, rounded over at both ends, and shaped on the way by `at(t) -> [sx, sy, dx, dy]`. */
export function pod(P, z0, z1, { r = 14, r0 = r, n = 5, mid = 6, corner = 12, at = () => [1, 1, 0, 0], steps = 5 } = {}) {
  n = fewer(n, 2); mid = fewer(mid, 2); steps = fewer(steps, 2);
  const L = roundPoly(P, corner, steps), c = [0, 1].map(k => (Math.min(...L.map(p => p[k])) + Math.max(...L.map(p => p[k]))) / 2), h = [0, 1].map(k => (Math.max(...L.map(p => p[k])) - Math.min(...L.map(p => p[k]))) / 2), rows = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; rows.push([z0 + r0 * (1 - Math.sin(a)), r0 * (1 - Math.cos(a))]); } rows.reverse(); rows.reverse();
  const R = []; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; R.push([z0 + r0 * (1 - Math.cos(a)), r0 * (1 - Math.sin(a))]); } for (let i = 1; i < mid; i++) R.push([lerp(z0 + r0, z1 - r, i / mid), 0]); for (let i = n; i >= 0; i--) { const a = Math.PI / 2 * i / n; R.push([z1 - r * (1 - Math.cos(a)), r * (1 - Math.sin(a))]); }
  const pos = [], idx = [], m = L.length;
  for (const [z, d] of R) { const [sx, sy, dx, dy] = at((z - z0) / (z1 - z0)); for (const p of L) pos.push(c[0] + (p[0] - c[0]) * sx * (1 - d / h[0]) + dx, c[1] + (p[1] - c[1]) * sy * (1 - d / h[1]) + dy, z); }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, b, b + m, a, b + m, a + m); }
  for (const e of [0, R.length - 1]) { const [sx, sy, dx, dy] = at(e ? 1 : 0), k = pos.length / 3; pos.push(c[0] + dx, c[1] + dy, R[e][0]); void sx; void sy; for (let j = 0; j < m; j++) { const a = e * m + j, b = e * m + (j + 1) % m; if (e) idx.push(k, a, b); else idx.push(k, b, a); } }
  const area = L.reduce((s, p, i) => { const q = L[(i + 1) % m]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------------------------------------ hood insert, cowl, wipers
const hoodAt = (x, z, o) => D.hood(D.uOfHood(x, z), D.HOOD.z - z, o);
const step = (a, b, x) => smooth(a, b, x);
/** The insert's skin, u = x, w across (seen from above, w = -z). The step beside the middle plate runs at an angle, so w is stretched to keep that step at w = 382. */
const fan = (u) => lerp(366, 398, (u + 122) / 550) / 382;
const insert = (u, w, o) => {
  const k = fan(u), z = -w * k, a = Math.abs(w); hoodAt(u, z, o);
  const scoop = step(-130, -14, u) * (1 - step(-14, 60, u)) * (1 - step(205, 262, a)) * step(20, 60, a);
  o[1] += 7.5 - 4.5 * step(380.5, 383.5, a) - 7 * step(470, 520, a) * step(170, 235, u) + 7 * scoop; return o;
};
const inW = (P) => P.map(([x, z, r = 0]) => [x, -z / fan(x), r]);
/** The four side outlets [R]: [x, z] of the front edge's outer and inner end. */
const LOUVRE = [[[257, 471], [165, 392]], [[188, 479], [90, 391]], [[130, 482], [23, 385]], [[68, 487], [-49, 379]]];
function buildTop(B, note) {
  const o = inW([...[...D.INSERT], ...[...D.INSERT].reverse().map(([x, z, r]) => [x, -z, r])]);
  const back = [540, 480, 400, 300, 200, 100, 0].map(z => [D.hoodBack(z / D.HOOD.z) + 3, z]), edge = [...back, ...[...back].reverse().slice(1).map(([x, z]) => [x, -z])].map(([x, z]) => [x, z]);
  const outer = inW([...edge.map(([x, z]) => [x, -z]).map(([x, z]) => [x, z, 0]), ...D.INSERT.slice(1), ...[...D.INSERT].reverse().slice(0, -1).map(([x, z, r]) => [x, -z, r])]);
  const both = (P) => [P, P.map(([x, z, r]) => [x, -z, r]).reverse()], mouth = [[-14, 49, 2], [-14, 226, 2], [316, 260, 2], [150, 27, 6]], field = [[-66, 376, 5], [52, 488, 5], [104, 486, 4], [110, 480, 4], [312, 466, 5], [214, 393, 5]].map(([x, z, r]) => [x, Math.max(z, 386 * fan(x) + 5), r]);
  const wide = [[-66, 385, 5], [54, 489, 5], [318, 468, 5], [216, 399, 5]]; void field;
  const holes = [...both(mouth), ...both(wide)].map(P => inW(P));
  B.add(panel({ surf: insert, outline: outer, holes, ku: knots(-170, 460, 22, [[-14, 26, 6]]), kv: knots(-562, 562, 30, [[382, 3, 5], [-382, 3, 5], [235, 40, 6], [-235, 40, 6], [40, 30, 5], [-40, 30, 5], [495, 28, 6], [-495, 28, 6]]), gap: 2, roll: 2.2, flange: 34, corner: 0, note }), 'trim');
  B.add(jamb({ surf: (u, v, q) => hoodAt(u, -v, q), line: [...o.map(([x, w]) => [x, w * fan(x)])], wide: 60, deep: 13, step: 30 }), 'dark');
  const hexes = (u0, u1, v0, v1, w, h) => { const H = []; for (let i = 0; u0 + (i + 1) * w * 0.8 <= u1; i++) for (let j = 0; j < 2; j++) { const x = u0 + (i + 0.6) * w * 0.8, y = v0 + (j + 0.5) * h + (i & 1 ? h * 0.25 : -h * 0.25), t = 0.42; if (y - h * 0.4 < v0 + 1 || y + h * 0.4 > v1 - 1) continue; H.push([[-t, 0], [-t * 0.55, -t], [t * 0.55, -t], [t, 0], [t * 0.55, t], [-t * 0.55, t]].map(([a, b]) => [x + a * w * 0.86, y + b * h * 0.84, 0])); } return H; };
  for (const s of [1, -1]) {
    const flip = (P) => s > 0 ? P : P.map(([x, z, r]) => [x, -z, r]).reverse(), lay = (P) => inW(flip(P));
    // the front outlet: a floor that climbs from its mouth to the skin, and honeycomb across the mouth
    const floor = (u, w, o2) => { insert(u, w, o2); const t = Math.max(0, Math.min(1, (u + 14) / 318)); insert(Math.max(u, 60), w, o2); o2[0] = u; hoodAt(u, -w * fan(u), o2); o2[1] += 5.5 - 31 * (1 - t); return o2; };
    B.add(drape(plate(dense(lay([[-22, 40, 0], [-22, 236, 0], [324, 268, 0], [160, 18, 0]]), 26), 1.5, { e: 0.3, corner: 0, n: 1 }), floor), 'trim');
    const q = [0, 0, 0], face = (u, v, o2) => { insert(-20, -u / fan(-20), q); o2[0] = -9 + (28 - v) * 0.2; o2[1] = q[1] - 30 + v; o2[2] = u; return o2; };
    B.add(drape(plate(dense(box(s > 0 ? 46 : -229, s > 0 ? 229 : -46, 0, 27, 0), 40), 1.2, { e: 0.4, corner: 0, n: 1 }), (u, v, o2) => { face(u, v, o2); o2[0] += 1; return o2; }, -1), 'dark');
    B.add(drape(plate(box(s > 0 ? 46 : -229, s > 0 ? 229 : -46, 0, 27, 0), 5, { e: 1, corner: 0, n: 1, holes: hexes(s > 0 ? 46 : -229, s > 0 ? 229 : -46, 0, 27, 34, 20) }), (u, v, o2) => { face(u, v, o2); o2[0] += 2; return o2; }, -1), 'trim');
    // the side outlets: four wedges, each climbing to the back, with the dark opening behind its raised edge [R]
    const pit = (u, w, o2) => { insert(u, w, o2); o2[1] -= 26; return o2; };
    B.add(drape(plate(dense(lay([[-80, 378, 0], [50, 497, 0], [330, 476, 0], [216, 390, 0]]), 40), 1, { e: 0.3, corner: 0, n: 1 }), pit), 'dark');
    for (const [r, f] of LOUVRE) {
      const len = 49, at = (t, d) => [lerp(f[0], r[0], t) + d - 4, lerp(Math.max(f[1], 386), r[1], t)], foot = (x, z) => { const t = (z - f[1]) / (r[1] - f[1]); return lerp(f[0], r[0], t) - 4; };
      const ramp = (u, w, o2) => { insert(u, w, o2); const t = Math.max(0, Math.min(1, (u - foot(u, Math.abs(w * fan(u)))) / len)); o2[1] += lerp(-7, 9, t); return o2; };
      B.add(drape(plate(dense(lay([at(-0.03, 0), at(1.02, 0), at(1.02, len), at(-0.03, len)].map(p => [...p, 0])), 12), 11, { e: 1.6, corner: 0, n: 2 }), (u, w, o2) => { ramp(u, w, o2); o2[1] -= 11; return o2; }), 'trim');
      const under = lay([at(-0.03, 4), at(1.02, 4), at(1.02, len - 9), at(-0.03, len - 9)].map(p => [...p, 0])); B.add(drape(plate(dense(under, 24), 18, { e: 0.4, corner: 0, n: 1 }), (u, w, o2) => { ramp(u, w, o2); o2[1] -= 26; return o2; }), 'dark');
    }
    // RAPTOR in its border, read from its own side
    const put = (list, m) => { for (const W of list) { W.rotateZ(s > 0 ? -0.07 : Math.PI + 0.07).translate(337, s > 0 ? -509 / fan(337) : 509 / fan(337), 0); B.add(drape(W, insert), m); } }, S = 17.6;
    put(mark('BORDER', { size: S, t: 3.4, e: 1, y: -S / 2, z: 0.2, like: 'RAPTOR' }), 'trim'); put(mark('RAPTOR', { size: S, t: 5.6, e: 0.9, y: -S / 2, z: 0.2 }), 'face');
  }
  // the cowl: from the hood's back edge down into a trough and up to the glass
  const a = [0, 0, 0], g = [0, 0, 0], sx = (z) => { D.shield(Math.max(-760, Math.min(760, z)), 893, g); return g[0]; };
  const cowl = (u, v, o2) => { const z = -v, x0 = D.hoodBack(Math.min(1, Math.abs(z) / D.HOOD.z)) + 4, x1 = Math.min(sx(z), 742) + 12, t = u / 200; hoodAt(x0 - 14, Math.max(-740, Math.min(740, z)), a); o2[0] = lerp(x0, x1, t); o2[1] = lerp(a[1] - 5, 902, t) - 17 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * smooth(780, 660, Math.abs(z)); o2[2] = z; return o2; };
  B.add(panel({ surf: cowl, outline: box(0, 200, -778, 778, 0), ku: knots(0, 200, 24), kv: knots(-778, 778, 40), gap: 0, roll: 2, flange: 10, corner: 0, note }), 'trim');
  B.add(drape(plate(dense([[10, -338, 6], [100, -322, 10], [100, 322, 10], [10, 338, 6]], 40), 0.8, { e: 0.3, corner: 0, n: 1 }), cowl), 'dark');
  for (let i = -58; i <= 58; i++) { const z = i * 5.6; B.add(drape(plate([[12, z - 1.5, 0], [97, z * 0.965 - 1.5, 0], [97, z * 0.965 + 1.5, 0], [12, z + 1.5, 0]], 4, { e: 1.3, corner: 0, n: 1 }), cowl), 'trim'); }
  // the caps at both ends: a seam, a ribbed pad and its bolt [R]
  for (const s of [1, -1]) {
    B.add(drape(plate(dense(box(4, 176, s > 0 ? 668 : -670.5, s > 0 ? 670.5 : -668, 0), 30), 0.7, { e: 0.2, corner: 0, n: 1 }), cowl), 'dark');
    for (const [c, w] of [[632, 58], [714, 70]]) { for (let k = -6; k <= 6; k++) { const z = s * c + k * w / 13; B.add(drape(plate(dense(box(58, 132, z - 1.3, z + 1.3, 0), 30), 1.8, { e: 0.8, corner: 0, n: 1 }), cowl), 'trim'); } B.add(stand(plate(circle(0, 0, 12, 24), 2.4, { e: 1, corner: 0, n: 2 }), cowl, 96, s * c), 'gloss'); B.add(stand(bolt(7, 5, { sides: 24, socket: 3.6 }), cowl, 96, s * c), 'satin'); }
  }
  for (const z of [290, -290]) B.add(stand(plate(box(-9, 9, -7, 7, 4), 9, { e: 3, corner: 4 }), cowl, 62, z), 'trim');
  // wipers: [pivot x, z, blade from z, to z]
  const glass = (u, v, o2) => D.shield(u, v, o2);
  for (const [px, pz, z0, z1] of [[540, 530, 372, -72], [494, -162, -368, -716]]) {
    const at = (z, h, v = 958) => { glass(z, v, a); return V3(a[0] - 0.84 * h, a[1] + 0.54 * h, a[2]); }, zm = lerp(z0, z1, 0.5), blade = Array.from({ length: 13 }, (_, i) => { const t = i / 12, z = lerp(z0, z1, t); return at(z, 9, 956 + 8 * Math.sin(Math.PI * t)); });
    B.add(sweep([[-3, -2], [3, -2], [4, 3], [1.6, 9], [-1.6, 9], [-4, 3]], blade, { up: [0, 1, 0] }), 'satin'); B.add(sweep([[-1, -10], [1, -10], [1.6, -2], [-1.6, -2]], blade, { up: [0, 1, 0] }), 'rubber'); cowl(100, -pz, a); const y0 = a[1];
    B.add(plate(circle(0, 0, 19, 32), 24, { e: 4, corner: 0, n: 3 }).rotateX(-Math.PI / 2).translate(px, y0 + 2, pz), 'trim'); B.add(plate(circle(0, 0, 14, 28), 30, { e: 3, corner: 0, n: 3 }).rotateX(-Math.PI / 2).translate(px, y0 + 2, pz), 'satin');
    const end = at(zm, 22, 962), P0 = V3(px, y0 + 24, pz), P1 = V3(px + 3, y0 + 31, lerp(pz, zm, 0.12)), P2 = V3(lerp(px, end.x, 0.4) + 4, lerp(y0 + 34, end.y, 0.35) + 5, lerp(pz, zm, 0.36));
    B.add(sweep(roundPoly([[-11, -3, 2], [11, -3, 2], [9, 5, 3], [-9, 5, 3]], 2, 3), [P0, P1, P2, P2.clone().lerp(end, 0.5), end], { up: [0, 1, 0], smooth: true, scale: (t) => 1.25 - 0.6 * t }), 'satin'); B.add(roundBox(20, 13, 58, 4, 3).translate(...at(zm, 14, 961).toArray()), 'satin');
  }
  // hidden dark under all of it
  B.add(roundBox(560, 6, 1080, 2, 1).translate(140, 830, 0), 'dark');
}

// ------------------------------------------------------------------------------------------------ on the front fenders
function buildFender(B, note) {
  // vent panel: four blades, each rising to the back and dropping off behind [R]
  const fender = D.fender, line = (k, v) => 46 + 78.4 * k + (v - 760) * -0.8 - 0.8 * (760 - VENT.foot) * 0;
  const shear = (v) => { const t = (VENT.top - v) / (VENT.top - VENT.foot); return 78 * (t < 0 ? 0.12 * t : 0.12 * t + 0.88 * t * t) + 5 * Math.max(0, 1 - 4 * Math.max(0, t)) ** 2; };                              // the blades lean: laid out upright, then slanted, so that each edge runs along the mesh
  const slot = (k, v) => 46 + 78.4 * k + shear(v);
  const vent = (u, v, o) => {
    fender(u, v, o); const s = (u - slot(0, v)) / 78.4, live = smooth(VENT.foot - 4, VENT.foot + 14, v) * (1 - smooth(VENT.top - 12, VENT.top + 6, v)); let h = 1.5;
    if (s < 0) h += 6 * live * Math.max(0, 1 + s / 0.94); else if (s < 3) { const f = s - Math.floor(s); h += live * (f < 0.05 ? lerp(6, -7, f / 0.05) : lerp(-7, 6, (f - 0.05) / 0.95)); } else h += live * (s < 3.05 ? lerp(6, -7, (s - 3) / 0.05) : -7 * (1 - smooth(3.05, 3.75, s)));
    o[2] += h; return o;
  };
  void line; const lean = (a, v, o) => vent(a + shear(v), v, o), upright = (P) => P.map(([u, v, ...r]) => [u - shear(v), v, ...r]), at = [0, 1, 2, 3].map(k => 46 + 78.4 * k);
  B.both(panel({ surf: lean, outline: upright(dense(roundPoly(VENT.outline(), 0, 4).map(([x, y]) => [x, y, 0]), 7)), ku: knots(-130, 460, 14, at.map(a => [a + 2, 4, 6])), kv: knots(690, 852, 15), gap: 0.9, roll: 1.2, flange: 12, corner: 0, note }), 'paint');
  B.both(jamb({ surf: fender, line: [...VENT.edge, VENT.edge[0]].slice(0, -1), wide: 20, deep: 5, step: 30 }), 'paint');
  for (let k = 0; k < 4; k++) {
    const f = VENT.foot + 12, t = VENT.top - 10, m = (f + t) / 2, hole = [[at[k] + 1.1, f, 0], [at[k] + 5.4, f + 12, 0], [at[k] + 7.6, m, 0], [at[k] + 6.4, t - 14, 0], [at[k] + 1.9, t, 0], [at[k] + 1.1, t - 3, 0]];      // the slit in the step's own wall
    B.both(drape(plate(dense(hole, 12), 0.7, { e: 0.2, corner: 0, n: 1 }), lean), 'dark');
  }
  // trail sights: a bar with an eye that stands on the seam between fender and hood
  const T = (x) => D.fenderTop(x), under = [-318, -360, -420, -480, -530, -575, -615, -640].map(x => [x, T(x) - 5, 0]), over = [[-652, T(-650) + 2, 4], [-640, 754, 12], [-592, 803, 30], [-540, 855, 40], [-502, 887, 26], [-471, 894, 16], [-316, 900, 4], [-309, 878, 4]];
  B.both(plate([...under, ...over].reverse(), 25, { e: 3.5, corner: 0, n: 3, back: true, holes: [[[-394, 880, 3], [-344, 883, 3], [-344, 892.5, 3], [-394, 891, 3]]] }).translate(0, 0, 733), 'trim');
  for (const [x, y] of [[-408, 884], [-328, 887]]) for (const k of [0, 1]) { const g = plate(circle(0, 0, 6.2, 24), 1.2, { e: 0.5, corner: 0, n: 1 }), h = bolt(4.4, 2.2, { sides: 24, socket: 2.4 }); for (const [q, m] of [[g, 'gloss'], [h, 'satin']]) B.both(k ? q.translate(x, y, 757.6) : q.rotateY(Math.PI).translate(x, y, 733.4), m); }
  // amber side marker: a clear lens in a black rim, let into the back of the lamp frame [R]
  const M = (k) => dense([[-22 + k, 528 + k, 4], [6 - k, 524 + k, 6], [13 - k, 540 + k, 6], [15 - k, 604, 0], [12 - k, 668 - k, 6], [5 - k, 684 - k, 6], [-22 + k, 684 - k, 4]], 12), on = (g, m) => B.both(drape(g, corner), m);
  on(plate(M(0), 9, { e: 2.5, corner: 0, n: 3 }).translate(0, 0, -3), 'gloss'); on(plate(M(5), 1.5, { e: 0.4, corner: 0, n: 1 }).translate(0, 0, 5.6), 'marker');
  for (let y = 536; y < 674; y += 4.4) if (Math.abs(y + 2 - 606) > 9) on(plate(dense([[-15, y, 0], [7, y, 0], [7, y + 3.8, 0], [-15, y + 3.8, 0]], 12), 2.2, { e: 1.5, corner: 0, n: 2 }).translate(0, 0, 6.2), 'marker');
  on(plate(dense([[-15, 599, 2], [8, 599, 2], [8, 613, 2], [-15, 613, 2]], 12), 2.6, { e: 1, corner: 0, n: 2 }).translate(0, 0, 6.2), 'amber'); on(plate(M(4), 4, { e: 3, corner: 0, n: 3 }).translate(0, 0, 6.2), 'lens');
}

// ------------------------------------------------------------------------------------------------ mirrors, handles, fuel door
function buildDoors(B, H, note) {
  // cover between fender, hood and door, on which the mirror's arm stands
  const v = (x, y) => vOfFender(x, y), top = D.FENDER_END;
  B.both(panel({ surf: D.fender, outline: [[486, top], [504, v(504, 897) , 6], [562, v(562, 892), 10], [604, v(604, 852), 10], [719, v(700, 853)], [719, top]], ku: knots(480, 724, 12), kv: knots(v(600, 850) - 4, top, 12), gap: 1.5, roll: 2, flange: 16, lift: 3, corner: 0, note }), 'trim');
  // the arm: a deep moulding that sweeps back and out, with the joint where the head folds [R]
  B.both(sweep(roundPoly([[-25, -22, 7], [20, -22, 9], [25, 22, 12], [-19, 27, 12]], 6, 4), [V3(592, 890, 748), V3(618, 902, 800), V3(660, 918, 850), V3(720, 932, 884), V3(776, 940, 908)], { up: [0, 1, 0], smooth: true, scale: (t) => 1.2 - 0.12 * t }), 'trim');
  B.both(roundBox(130, 24, 92, 9, 3).translate(620, 893, 780), 'trim');
  B.both(pod([[732, 906, 10], [732, 972, 14], [806, 974, 14], [812, 904, 10]], 872, 912, { r: 5, r0: 5, n: 3, mid: 2, corner: 10 }), 'trim');
  // head: flat back with a rim round the glass, chamfers round a flat front, the top's inner corner cut away [R]
  const P = [[752, 912, 20], [748, 944, 30], [748, 1006, 30], [766, 1050, 30], [798, 1072, 24], [842, 1076, 7], [848, 1010, 30], [846, 908, 7], [820, 895, 16], [774, 895, 20]];
  const back = (t) => (t - 0.5) * 118, mir = pod(P, 878, 1090, { r: 17, r0: 24, corner: 12, n: 6, mid: 10, at: (t) => { const c = smooth(0.42, 0, t), d = smooth(0.8, 1, t); return [1 - 0.06 * c - 0.05 * d, 1 - 0.16 * c - 0.04 * d, back(t), -13 * c]; } }); B.both(mir, 'trim');
  const turn = Math.PI / 2 + Math.atan(118 / 212), oval = [[-93, -73, 24], [93, -73, 24], [93, 66, 26], [-52, 66, 44], [-93, 30, 34]], set = (g, x = 846) => g.rotateY(turn).translate(x, 984, 986);
  B.both(set(plate(oval.map(([x, y, r]) => [x * 1.07, y * 1.09, r + 6]), 9, { e: 4, corner: 10, n: 4, steps: 8, holes: [oval.map(([x, y, r]) => [x * 0.97, y * 0.965, r])] })), 'trim');
  B.both(set(plate(oval, 3, { e: 1.2, corner: 10, n: 2, steps: 8 }), 847), 'sideview');
  // turn lamp: a wide clear lens across the front's outer half and round the corner, 102 by 28 mm [R]; ribs in it, and a small amber field behind them
  { const L = roundPoly([[744, 977, 0], [811.5, 1091, 20], [862, 1091, 0]], 20, 8), run = [0]; for (let i = 1; i < L.length; i++) run.push(run[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const lamp = (u, v, o) => { let i = 1; while (i < L.length - 1 && run[i] < u) i++; const t = (u - run[i - 1]) / (run[i] - run[i - 1]); o[0] = lerp(L[i - 1][0], L[i][0], t); o[1] = v; o[2] = lerp(L[i - 1][1], L[i][1], t); return o; }, lay = (P, t, h, o, m) => B.both(drape(plate(dense(P, 6), t, o).translate(0, 0, h), lamp), m);
    const field = (u0, u1, y0, y1, h, m) => { const n = fewer(18, 8), g = gridGeo(n + 1, 2, (i, j, o) => { lamp(lerp(u0, u1, i / n), j ? y1 : y0, o); const q = [0, 0, 0], r = [0, 0, 0], u = lerp(u0, u1, i / n); lamp(u - 1, y0, q); lamp(u + 1, y0, r); const l = Math.hypot(r[0] - q[0], r[2] - q[2]); o[0] -= (r[2] - q[2]) / l * h; o[2] += (r[0] - q[0]) / l * h; }, (i, j, o) => { o[0] = i; o[1] = j; }); B.both(g, m); };
    lay([[8, 974, 6], [150, 972, 7], [150, 1003, 7], [8, 1005, 6]], 6, -4, { e: 2.4, corner: 0, n: 3 }, 'gloss'); field(9, 149, 974, 1003, 2.6, 'gloss'); field(12, 146, 977.5, 1000, 3.4, 'frost');
    lay([[44, 984.5, 2], [92, 984, 2], [92, 994, 2], [44, 994.5, 2]], 1.2, 4.2, { e: 0.5, corner: 0, n: 1 }, 'marker');
    for (let u = 14; u < 144; u += fewer(34) > 20 ? 3.6 : 9) lay([[u, 979.5, 0], [u + 2, 979.5, 0], [u + 2, 998.5, 0], [u, 998.5, 0]], 2, 5.4, { e: 0.9, corner: 0, n: 1 }, 'lens');
    lay([[10, 976, 5], [148, 974, 6], [148, 1001, 6], [10, 1003, 5]], 8, 3.4, { e: 4, corner: 0, n: 4 }, 'lens'); }
  // handles: a wedge-ended bar bridging the scoop [R]
  const flat = (u, w, o) => { o[0] = u; o[1] = w; o[2] = lerp(D.sideZ(1250, w), D.sideZ(1950, w), Math.max(0, Math.min(1, (u - 1250) / 700))); return o; };
  D.HANDLES.forEach((h, i) => {
    const O = [[-133, 676, 12], [-60, 678, 0], [60, 684, 0], [133, 688, 12], [133, 738, 10], [84, 738, 6], [76, 731, 6], [-133, 733, 12]].map(([x, y, r]) => [h + 6 + x, y, r]), S = roundPoly(O, 0, 5);
    H.both(drape(plate(dense(S, 40).map(q => [q[0], q[1], 0]), 28, { e: 9, corner: 0, n: 5 }), flat), 'trim');
    H.both(drape(plate(dense(S.map(([x, y]) => [h + 6 + (x - h - 6) * 1.012, 707 + (y - 707) * 1.05, 0]), 40), 0.8, { e: 0.3, corner: 0, n: 1 }), flat), 'dark');
    if (!i) { H.both(stand(plate(circle(0, 0, 9, 32), 1, { e: 0.4, corner: 0, n: 1, holes: [circle(0, 0, 7.8, 32)] }), flat, h + 116, 713, 1, 28), 'gloss'); H.both(stand(plate(circle(0, 0, 7.6, 32), 0.6, { e: 0.3, corner: 0, n: 1 }), flat, h + 116, 713, 1, 28), 'satin'); }
  });
}

// ------------------------------------------------------------------------------------------------ sills, steps, flaps, antenna
function buildLow(B, S, note) {
  const low = (u, v, o) => { const y = Math.max(v, 124), z = D.sideZ(Math.min(u, 2300), y); o[0] = u; o[1] = v; o[2] = z - 5 - 0.35 * (y - v) - 0.004 * (y - v) ** 2; return o; };
  B.both(panel({ surf: low, outline: [[702, 88], [2386, 88], [2386, 122], [702, 122]], ku: knots(670, 2400, 90), kv: knots(86, 124, 8), gap: 0, roll: 5, flange: 30, corner: 0, note }), 'paint');
  const x0 = 700, x1 = 2386, zAt = (x) => lerp(912, 872, smooth(1200, 2500, x)), path = (dz, y, a = x0, b = x1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(a, b, i / n); return V3(x, y, zAt(x) + dz); });
  B.both(sweep(roundPoly([[0, 24, 5], [0, 92, 5], [52, 92, 4], [52, 24, 4]], 4, 3).map(([a, y]) => [a, y]), path(-24, 0), { up: [0, 1, 0] }), 'trim');
  for (const x of [712, 1000, 1400, 1700, 2000, 2384]) B.both(place2(bolt(6.5, 4, { sides: 6 }), x, 74, zAt(x) - 24), 'gloss');
  // the step: one moulding, high at its ends and at the bracket, with two sunk treads and rows of oval holes right through it [R]
  const sunk = (x) => smooth(742, 790, x) * (1 - smooth(1036, 1072, x)) + smooth(1206, 1256, x) * (1 - smooth(2110, 2170, x));
  const board = (u, v, o) => { const t = v / 130, d = sunk(u) * smooth(8, 24, v) * (1 - smooth(88, 112, v)); o[0] = u; o[1] = lerp(-19, 17, t) - 6 * smooth(26, 0, v) - 13 * d; o[2] = zAt(u) + 38 - v; return o; };
  const ovals = []; for (const [a, b] of [[806, 1024], [1276, 2092]]) for (let j = 0; j < 3; j++) for (let x = a + (j & 1) * 19; x < b; x += 38) ovals.push([[x - 11, 27 + j * 21 - 6, 6], [x + 11, 27 + j * 21 - 6, 6], [x + 11, 27 + j * 21 + 6, 6], [x - 11, 27 + j * 21 + 6, 6]]);
  S.both(panel({ surf: board, outline: [[704, 0, 34], [2446, 0, 70], [2446, 138, 6], [704, 138, 6]], holes: ovals, ku: knots(700, 2450, 60, [[766, 30, 6], [1054, 24, 5], [1231, 30, 6], [2140, 36, 6]]), kv: knots(-2, 140, 24, [[14, 14, 6], [100, 14, 6]]), gap: 0, roll: 2, rollSteps: 1, flange: 15, side: -1, back: detail.k > 0.5, corner: 0, steps: detail.k < 0.5 ? 1 : 3, note }), 'coarse');
  for (const s of [1, -1]) { const W = word('RAPTOR', { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], size: 13, rise: 1.2, sink: 0.4, mid: true, wide: 1.5, weight: 0.24, gap: 0.42 }); if (s < 0) { W.scale(-1, 1, 1); ready(W); const ix = W.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } W.translate(1420, 100, 0); const g = drape(W, board, -1); S.add(s > 0 ? g : mirrorZ(g), 'coarse'); }
  // its clamps on the rail, two bolts in each
  for (const c of [1138, 2316]) { S.both(plate([[c - 78, 26, 8], [c + 78, 26, 8], [c + 58, 62, 16], [c - 58, 62, 16]], 5, { e: 2, corner: 8, n: 2 }).translate(0, 0, zAt(c) - 24), 'satin'); for (const x of [c - 44, c + 44]) { S.both(place2(plate(circle(0, 0, 11, 24), 2, { e: 0.8, corner: 0, n: 1 }), x, 44, zAt(c) - 19), 'gloss'); S.both(place2(bolt(7, 5, { sides: 6 }), x, 44, zAt(c) - 18), 'steel'); } }
  for (const [x, v] of [[2240, 40], [2392, 40], [2300, 88]]) S.both(stand(bolt(5, 2.6, { sides: 24, socket: 2.6 }), board, x, v, -1), 'gloss');
  // black shroud from the cowl up to the glass
  B.add(panel({ surf: D.shield, outline: [[-708, 884, 0], [708, 884, 0], [700, 953, 26], [-700, 953, 26]], ku: knots(-710, 710, 60), kv: knots(880, 956, 24), gap: 0, roll: 2, flange: 8, lift: 3, corner: 0, note }), 'gloss');
  // the black band at the foot of the glass, higher towards the pillars, and BRONCO in white in front of the driver [R]
  const band = [[-690, 946, 0], [690, 946, 0], [668, 1066, 40], [630, 1040, 60], [430, 1004, 60], [0, 996, 0], [-430, 1004, 60], [-630, 1040, 60], [-668, 1066, 40]], glassy = (u, v, o) => D.shield(u, v, o);
  B.add(panel({ surf: glassy, outline: band, ku: knots(-700, 700, 40), kv: knots(940, 1070, 20), gap: 0, roll: 0.6, flange: 2, lift: -7.4, corner: 0, note }), 'gloss');
  for (const W of mark('BRONCO', { size: 14, t: 0.35, e: 0.1, n: 1, x: 470, y: 975 })) B.add(drape(W, glassy).translate(3.6, -1.6, 0), 'white');
  { const W = word('EST 1966', { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], size: 5, rise: 0.35, sink: 0, mid: true, wide: 0.9, weight: 0.14, gap: 0.9 }).translate(470, 965, 0); B.add(drape(W, glassy).translate(3.6, -1.6, 0), 'white'); }
  // antenna, on the passenger's side of the cowl
  B.add(tube([[562, 880, -674], [570, 1000, -676], [584, 1690, -680]], 2.1, { r: 20, n: 7 }), 'gloss'); B.add(tube([[561, 860, -674], [564, 925, -674]], 8, { n: 14 }), 'trim');
}
const place2 = (g, x, y, z) => g.translate(x, y, z);
/** A solid between an inner and an outer z that both follow the truck's side, its outline given in x and y. */
function prismY(P, z0, z1) { const g = plate(P, 1, { e: 0.12, corner: 6, n: 2, steps: 3, back: true }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = p.getZ(i), k = (y + 14) / 74; p.setZ(i, lerp(z0(x), lerp(z1(x), z0(x) + 24, Math.max(0, k)), t)); } g.computeVertexNormals(); return g; }

export function buildSide(M, { note = () => {} } = {}) { const B = new Bag(M, 'side'), H = new Bag(M, 'door-handles'), S = new Bag(M, 'step'), say = (n) => (s) => note(`${n}: ${s}`); buildTop(B, say('hood insert')); buildFender(B, say('vents')); buildDoors(B, H, say('doors')); buildLow(B, S, say('sills')); void fair; const G = B.done(); G.add(H.done(), S.done()); return G; }
