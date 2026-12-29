// What hangs on the sides and the top: hood insert and its outlets, cowl, wipers, fender vents, trail sights, side markers, mirrors,
// door handles, fuel door, sills, steps, mud flaps, antenna. x back, y up, z to the driver's side; places read off Ford's pictures [R].
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, tube, bolt, roundBox, geometry } from '../shapes.js';
import { panel, knots, jamb } from '../panel.js';
import { roundPoly } from '../../watch3d/kit/geo.js';
import { Bag, drape, dense, box, circle, stand } from '../bag.js';
import { word } from '../letters.js';
import { vOfFender, fair, VENT } from './body.js';
import * as D from './dims.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), { smooth, lerp } = D;
/** A moulded pod: one outline [x, y] carried from z0 to z1, rounded over at both ends, and shaped on the way by `at(t) -> [sx, sy, dx, dy]`. */
export function pod(P, z0, z1, { r = 14, r0 = r, n = 5, mid = 6, corner = 12, at = () => [1, 1, 0, 0], steps = 5 } = {}) {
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
/** The insert's skin, u = x, v = -z: it follows the hood, with two outlets that open to the back and a wedge between them. */
const insert = (u, v, o) => {
  const z = -v, a = Math.abs(z); hoodAt(u, z, o);
  const wedge = 1 - step(-9, 9, a - lerp(49, 25, Math.max(0, Math.min(1, (u + 14) / 169)))) * 1, side = 1 - step(-14, 14, a - lerp(226, 262, Math.max(0, Math.min(1, (u + 14) / 330))));
  const drop = u < -14 ? 0 : step(-14, -9, u) * (1 - step(-9, 330, u) ** 1), rise = 7 * step(-120, -20, u) * (1 - step(-14, -9, u)) * side;
  o[1] += 3 + 4.5 * (1 - step(lerp(366, 398, (u + 122) / 550) - 3, lerp(366, 398, (u + 122) / 550) + 3, a)) + rise - 27 * drop * side * (1 - wedge * 0.96) + 4 * wedge * step(-60, -14, u) * (1 - step(120, 175, u));
  return o;
};
function buildTop(B, note) {
  const o = [...D.INSERT.map(([x, z, r]) => [x, -z, r]), ...[...D.INSERT].reverse()].map(([x, v, r]) => [x, v, r]);
  const back = [540, 480, 400, 300, 200, 100, 0].map(z => [D.hoodBack(z / D.HOOD.z) + 3, z]), edge = [...back.map(([x, z]) => [x, z]), ...[...back].reverse().slice(1).map(([x, z]) => [x, -z])];
  B.add(panel({ surf: insert, outline: [...edge.map(p => [...p, 0]), ...D.INSERT.slice(1).map(([x, z, r]) => [x, -z, r]), ...[...D.INSERT].reverse().slice(0, -1)], ku: knots(-170, 460, 16, [[-11.5, 6, 6]]), kv: knots(-562, 562, 30, [[244, 36, 16], [-244, 36, 16], [37, 24, 14], [-37, 24, 14], [382, 24, 9], [-382, 24, 9]]), gap: 2, roll: 4, flange: 16, corner: 0, note }), 'trim');
  B.add(jamb({ surf: (u, v, q) => hoodAt(u, -v, q), line: o, wide: 60, deep: 13, step: 30 }), 'dark');
  // honeycomb in the two outlets
  const hexes = (u0, u1, v0, v1, w, h) => { const H = []; for (let i = 0; u0 + (i + 1) * w * 0.8 <= u1; i++) for (let j = 0; j < 2; j++) { const x = u0 + (i + 0.6) * w * 0.8, y = v0 + (j + 0.5) * h + (i & 1 ? h * 0.25 : -h * 0.25), t = 0.42; if (y - h * 0.4 < v0 + 1 || y + h * 0.4 > v1 - 1) continue; H.push([[-t, 0], [-t * 0.55, -t], [t * 0.55, -t], [t, 0], [t * 0.55, t], [-t * 0.55, t]].map(([a, b]) => [x + a * w * 0.86, y + b * h * 0.84, 0])); } return H; };
  for (const s of [1, -1]) {
    const q = [0, 0, 0], face = (u, v, o2) => { insert(-20, -u, q); o2[0] = -11 + (28 - v) * 0.25; o2[1] = q[1] - 28 + v; o2[2] = u; return o2; };
    B.add(drape(plate(dense(box(s > 0 ? 54 : -221, s > 0 ? 221 : -54, 1, 27), 40), 1.2, { e: 0.4, corner: 0, n: 1 }), (u, v, o2) => { face(u, v, o2); o2[0] += 1; return o2; }, -1), 'dark');
    B.add(drape(plate(box(s > 0 ? 54 : -221, s > 0 ? 221 : -54, 1, 27), 5, { e: 1, corner: 0, n: 1, holes: hexes(s > 0 ? 54 : -221, s > 0 ? 221 : -54, 1, 27, 34, 20) }), (u, v, o2) => { face(u, v, o2); o2[0] += 2; return o2; }, -1), 'trim');
    // the four slots at each side, each with a blade over its front edge [R]
    for (const [r, f] of [[[257, 471], [165, 392]], [[188, 479], [90, 391]], [[130, 482], [23, 385]], [[68, 487], [-49, 379]]]) {
      const w = 30, P = [[r[0] - w * 0.3, r[1]], [r[0] + w * 0.5, r[1] - 4], [f[0] + w * 0.75, f[1] + 2], [f[0] + w * 0.1, f[1] + 2]].map(([x, z]) => [x, -s * z, 5]); if (s < 0) P.reverse();
      B.add(drape(plate(dense(P, 40), 0.9, { e: 0.4, corner: 3, n: 1 }), insert), 'dark');
      const L = [[r[0] - w * 0.75, r[1] + 1], [r[0] - w * 0.1, r[1] + 1], [f[0] + w * 0.25, f[1]], [f[0] - w * 0.5, f[1]]].map(([x, z]) => [x, -s * z, 4]); if (s < 0) L.reverse(); B.add(drape(plate(dense(L, 40), 8, { e: 4, corner: 3, n: 3 }), insert), 'trim');
      for (const t of [0.3, 0.62]) { const x = lerp(f[0], r[0], t) + 12, z = lerp(f[1], r[1], t); B.add(drape(plate([[x - 14, -s * z - 2, 0], [x + 12, -s * z - 2, 0], [x + 12, -s * z + 2, 0], [x - 14, -s * z + 2, 0]], 3, { e: 1, corner: 0, n: 1 }), insert), 'trim'); }
    }
    // RAPTOR, read from its own side
    const W = word('RAPTOR', { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], size: 25, rise: 2.4, sink: 0.6, mid: true, wide: 1.35, weight: 0.24, gap: 0.42 }), k = 4 * Math.PI / 180;
    { const p = W.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) * 0.12); }
    W.rotateZ(s > 0 ? -k : Math.PI + k).translate(340 , s > 0 ? -521 : 521, 0); B.add(drape(W, insert), 'grey');
  }
  // the cowl: from the hood's back edge down into a trough and up to the glass
  const a = [0, 0, 0], g = [0, 0, 0], sx = (z) => { D.shield(Math.max(-760, Math.min(760, z)), 893, g); return g[0]; };
  const cowl = (u, v, o2) => { const z = -v, x0 = D.hoodBack(Math.min(1, Math.abs(z) / D.HOOD.z)) + 4, x1 = Math.min(sx(z), 742) + 12, t = u / 200; hoodAt(x0 - 14, Math.max(-740, Math.min(740, z)), a); o2[0] = lerp(x0, x1, t); o2[1] = lerp(a[1] - 5, 902, t) - 17 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * smooth(780, 660, Math.abs(z)); o2[2] = z; return o2; };
  B.add(panel({ surf: cowl, outline: box(0, 200, -778, 778, 0), ku: knots(0, 200, 24), kv: knots(-778, 778, 40), gap: 0, roll: 2, flange: 10, corner: 0, note }), 'trim');
  for (let i = -62; i <= 62; i++) { const z = i * 6.4, n = Math.abs(z) < 332 ? 1 : 0; if (n) B.add(drape(plate([[14, z - 1.5, 0], [104, z - 1.5, 0], [104, z + 1.5, 0], [14, z + 1.5, 0]], 2.6, { e: 1, corner: 0, n: 1 }), cowl), 'gloss'); }
  for (const u of [30, 48, 66, 84]) B.add(drape(plate(dense(box(u - 1, u + 1, -332, 332), 40), 3, { e: 0.8, corner: 0, n: 1 }), cowl), 'gloss');
  for (const z of [290, -290]) B.add(stand(plate(box(-9, 9, -7, 7, 4), 9, { e: 3, corner: 4 }), cowl, 62, z), 'trim');
  // wipers: [pivot x, z, blade from z, to z]
  const glass = (u, v, o2) => D.shield(u, v, o2);
  for (const [px, pz, z0, z1] of [[540, 530, 372, -72], [494, -162, -368, -716]]) {
    const at = (z, h, v = 958) => { glass(z, v, a); return V3(a[0] - 0.84 * h, a[1] + 0.54 * h, a[2]); }, zm = lerp(z0, z1, 0.5), blade = Array.from({ length: 13 }, (_, i) => { const t = i / 12, z = lerp(z0, z1, t); return at(z, 9, 956 + 8 * Math.sin(Math.PI * t)); });
    B.add(sweep([[-3, -7], [3, -7], [5, 0], [2.5, 7], [-2.5, 7], [-5, 0]], blade, { up: [0, 1, 0] }), 'gloss'); cowl(100, -pz, a); const y0 = a[1];
    const lathe1 = plate(circle(0, 0, 17, 24), 26, { e: 5, corner: 0, n: 3 }).rotateX(-Math.PI / 2).translate(px, y0 + 2, pz); B.add(lathe1, 'trim');
    B.add(tube([[px, y0 + 22, pz], [px + 6, y0 + 34, lerp(pz, zm, 0.3)], at(zm, 24, 962).toArray()], 6.5, { r: 60, n: 10 }), 'gloss'); B.add(roundBox(22, 12, 44, 4, 2).translate(...at(zm, 15, 961).toArray()), 'gloss');
  }
  // hidden dark under all of it
  B.add(roundBox(560, 6, 1080, 2, 1).translate(140, 830, 0), 'dark');
}

// ------------------------------------------------------------------------------------------------ on the front fenders
function buildFender(B, note) {
  // vent panel: four blades, each rising to the back and dropping off behind [R]
  const fender = D.fender, line = (k, v) => 46 + 78.4 * k + (v - 760) * -0.8 - 0.8 * (760 - VENT.foot) * 0;
  const shear = (v) => 72 * (VENT.top - v) / (VENT.top - VENT.foot);                              // the blades lean: laid out upright, then slanted, so that each edge runs along the mesh
  const slot = (k, v) => 46 + 78.4 * k + 72 * (VENT.top - v) / (VENT.top - VENT.foot);
  const vent = (u, v, o) => {
    fender(u, v, o); const s = (u - slot(0, v)) / 78.4, live = smooth(VENT.foot - 4, VENT.foot + 14, v) * (1 - smooth(VENT.top - 12, VENT.top + 6, v)); let h = 1.5;
    if (s < 0) h += 4.5 * live * Math.max(0, 1 + s / 0.94); else if (s < 3) { const f = s - Math.floor(s); h += live * (f < 0.06 ? lerp(4.5, -3.5, f / 0.06) : lerp(-3.5, 4.5, (f - 0.06) / 0.94)); } else h += live * (s < 3.06 ? lerp(4.5, -3.5, (s - 3) / 0.06) : -3.5 * (1 - smooth(3.06, 3.7, s)));
    o[2] += h; return o;
  };
  void line; const lean = (a, v, o) => vent(a + shear(v), v, o), upright = (P) => P.map(([u, v, ...r]) => [u - shear(v), v, ...r]), at = [0, 1, 2, 3].map(k => 46 + 78.4 * k);
  B.both(panel({ surf: lean, outline: upright(VENT.outline()), ku: knots(-130, 460, 14, at.map(a => [a + 2.35, 4.5, 6])), kv: knots(690, 852, 15), gap: 0.9, roll: 1.2, flange: 12, corner: 0, note }), 'paint');
  B.both(jamb({ surf: fender, line: [...VENT.edge, VENT.edge[0]].slice(0, -1), wide: 22, deep: 12, step: 30 }), 'dark');
  for (let k = 0; k < 4; k++) {
    const f = VENT.foot + 5, t = VENT.top - 6, w = 5.5, hole = [[at[k] + 4.6, f, 0], [at[k] + 4.6 + w, f, 0], [at[k] + 6.6, t, 0], [at[k] + 4.6, t, 0]];
    B.both(drape(plate(dense(hole, 16), 0.9, { e: 0.3, corner: 0, n: 1 }), lean), 'dark');
    B.both(drape(plate(dense(upright([[slot(k, f) - 54, f - 5, 0], [slot(k, f) - 0.5, f - 5, 0], [slot(k, f + 17) - 0.5, f + 17, 0]]), 14), 1.2, { e: 0.4, corner: 0, n: 1 }), lean), 'dark');
  }
  // trail sights: a bar with an eye that stands on the seam between fender and hood
  const T = (x) => D.fenderTop(x), under = [-318, -360, -420, -480, -530, -575, -615, -640].map(x => [x, T(x) - 5, 0]), over = [[-652, T(-650) + 2, 4], [-640, 754, 12], [-592, 803, 30], [-540, 855, 40], [-502, 887, 26], [-471, 894, 16], [-316, 900, 4], [-309, 878, 4]];
  B.both(plate([...under, ...over].reverse(), 25, { e: 3.5, corner: 0, n: 3, back: true, holes: [[[-398, 880, 3], [-338, 883, 3], [-338, 893, 3], [-398, 892, 3]]] }).translate(0, 0, 733), 'trim');
  // amber side marker on the corner, just behind the lamp frame
  const p = [0, 0, 0], uOf = (x) => { let lo = D.NOSE.x - D.NOSE.len, hi = D.NOSE.x; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; D.fender(m, 610, p); if (p[0] < x) lo = m; else hi = m; } return lo; }, m0 = uOf(-601), m1 = uOf(-566);
  B.both(drape(plate(dense([[m0 - 4, 528, 6], [m1, 534, 10], [m1 + 3, 600, 6], [m1, 682, 12], [m0 - 4, 688, 6]], 14), 5, { e: 2, corner: 0, n: 2 }), fender), 'gloss');
  B.both(drape(plate(dense([[m0 + 3, 546, 4], [m1 - 11, 550, 6], [m1 - 9, 600, 6], [m1 - 11, 666, 6], [m0 + 3, 670, 4]], 14), 8, { e: 3, corner: 0, n: 3 }), fender), 'marker'); B.both(drape(plate(dense([[m0 + 6, 601, 2], [m1 - 13, 601, 2], [m1 - 13, 611, 2], [m0 + 6, 611, 2]], 14), 10, { e: 2, corner: 0, n: 2 }), fender), 'amber');
}

// ------------------------------------------------------------------------------------------------ mirrors, handles, fuel door
function buildDoors(B, note) {
  // cover between fender, hood and door, on which the mirror's arm stands
  const v = (x, y) => vOfFender(x, y), top = D.FENDER_END;
  B.both(panel({ surf: D.fender, outline: [[486, top], [504, v(504, 897) , 6], [562, v(562, 892), 10], [604, v(604, 852), 10], [719, v(700, 853)], [719, top]], ku: knots(480, 724, 24), kv: knots(v(600, 850) - 4, top, 12), gap: 1.5, roll: 3, flange: 16, lift: 3, corner: 0, note }), 'trim');
  // the arm sweeps back and out
  B.both(sweep(roundPoly([[-16, -14, 6], [14, -14, 8], [18, 12, 10], [-12, 16, 10]], 6, 3), [V3(585, 893, 756), V3(612, 903, 800), V3(655, 914, 856), V3(712, 922, 904), V3(772, 927, 944), V3(810, 929, 968)], { up: [0, 1, 0], scale: (t) => 1.45 - 0.35 * t }), 'trim');
  B.both(roundBox(120, 26, 90, 9, 3).translate(620, 896, 782), 'trim');
  // housing: flat back with the glass in it, a round front, the top's inner corner cut away [R]
  const P = [[748, 914, 24], [748, 1008, 30], [764, 1048, 34], [794, 1070, 26], [838, 1074, 10], [844, 1010, 30], [842, 912, 12], [822, 899, 18], [772, 899, 24]];
  const mir = pod(P, 868, 1090, { r: 20, r0: 26, corner: 12, n: 6, mid: 8, at: (t) => { const c = smooth(0.32, 0, t); return [1 - 0.05 * c, 1 - 0.13 * c, (t - 0.5) * 118, -11 * c]; } }); B.both(mir, 'trim');
  const glass = plate([[-96, -74, 22], [96, -74, 22], [96, 60, 24], [-60, 60, 40], [-96, 34, 30]].map(([x, y, r]) => [x, y, r]), 3, { e: 1.5, corner: 10 }); B.both(glass.rotateY(Math.PI / 2 + Math.atan(118 / 222)).translate(844, 986, 982), 'chrome');
  B.both(plate([[826, 990, 4], [894, 988, 4], [894, 1008, 5], [826, 1012, 5]], 7, { e: 3, corner: 4, n: 3 }).translate(0, 0, 1086), 'gloss'); B.both(plate([[838, 993, 3], [892, 991, 3], [892, 1005, 4], [838, 1008, 4]], 9, { e: 4, corner: 3, n: 3 }).translate(0, 0, 1086), 'lamp');
  // handles: a bar bridging the scoop
  const flat = (u, w, o) => { o[0] = u; o[1] = w; o[2] = lerp(D.sideZ(1250, w), D.sideZ(1950, w), Math.max(0, Math.min(1, (u - 1250) / 700))); return o; };
  D.HANDLES.forEach((h, i) => {
    const s = 0, O = [[-133, 681, 6], [-76, 681, 4], [-66, 688, 5], [60, 688, 5], [70, 681, 4], [133, 681, 6], [133, 734, 7], [-133, 734, 7]].map(([x, y, r]) => [h + 6 + x + s, y, r]);
    B.both(drape(plate(dense(O, 60).map(q => q), 22, { e: 7, corner: 0, n: 4 }), flat), 'trim');
    B.both(drape(plate(dense(O.map(([x, y]) => [h + 6 + (x - h - 6) * 1.02, 708 + (y - 708) * 1.08, 0]), 60), 0.8, { e: 0.3, corner: 0, n: 1 }), flat), 'dark');
    if (!i) { B.add(stand(plate(circle(0, 0, 9.5, 24), 2.6, { e: 1.2, corner: 0, n: 2 }), flat, h + 98, 709, 1, 22), 'chrome'); }
    B.both(stand(plate(circle(0, 0, 6, 18), 0.7, { e: 0.3, corner: 0, n: 1 }), flat, h - 80, 708, 1, 22), 'gloss');
  });
  // fuel door, on the driver's side only
  { const O = [[3252, 744, 26], [3432, 738, 26], [3436, 846, 26], [3252, 854, 26]], q = roundPoly(O, 20, 5); B.add(drape(plate(q, 0.35, { e: 0.1, corner: 0, n: 1, holes: [q.map(([x, y]) => [3343 + (x - 3343) * 0.965, 796 + (y - 796) * 0.945])] }), D.shell), 'dark'); }
}

// ------------------------------------------------------------------------------------------------ sills, steps, flaps, antenna
function buildLow(B, note) {
  const low = (u, v, o) => { const y = Math.max(v, 124), z = D.sideZ(Math.min(u, 2300), y); o[0] = u; o[1] = v; o[2] = z - 5 - 0.35 * (y - v) - 0.004 * (y - v) ** 2; return o; };
  B.both(panel({ surf: low, outline: [[672, 88], [2396, 88], [2396, 122], [672, 122]], ku: knots(670, 2400, 90), kv: knots(86, 124, 8), gap: 0, roll: 5, flange: 30, corner: 0, note }), 'paint');
  const x0 = 672, x1 = 2392, zAt = (x) => lerp(912, 872, smooth(1200, 2500, x)), path = (dz, y, a = x0, b = x1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(a, b, i / n); return V3(x, y, zAt(x) + dz); });
  B.both(sweep(roundPoly([[0, 24, 5], [0, 92, 5], [52, 92, 4], [52, 24, 4]], 4, 3).map(([a, y]) => [a, y]), path(-24, 0), { up: [0, 1, 0] }), 'trim');
  for (const x of [708, 772, 1650, 1690, 1740, 2300, 2352]) B.both(place2(bolt(6.5, 4, { sides: 6 }), x, 56, zAt(x) - 24), 'gloss');
  // the step: a board that slopes out and down from the rail, on three brackets, with a grip pattern
  const sec = roundPoly([[-36, -22, 6], [-38, -36, 7], [-20, -45, 7], [92, -30, 6], [92, 8, 6], [60, 12, 6]], 5, 4);
  B.both(sweep(sec, path(0, 0, 704, 2446, 14), { up: [0, 1, 0] }), 'trim');
  const board = (u, v, o) => { const t = v / 100; o[0] = u; o[1] = lerp(-20.5, 12.5, t); o[2] = zAt(u) + lerp(35, -60, t); return o; };
  for (const [a, b] of [[812, 1604], [1890, 2300]]) { B.both(drape(plate(dense([[a, 8], [b, 8], [b - 26, 92], [a + 26, 92]], 60), 3, { e: 1.2, corner: 0, n: 1 }), board), 'grey'); for (let x = a + 36; x < b - 30; x += 27) for (let j = 0; j < 3; j++) B.both(drape(plate([[-9, -3.6, 3.4], [9, -3.6, 3.4], [9, 3.6, 3.4], [-9, 3.6, 3.4]].map(([p, q, r]) => [x + (j & 1) * 13.5 + p, 26 + j * 24 + q, r]), 4.4, { e: 1.1, corner: 3, n: 1, steps: 2 }), board), 'trim'); }
  for (const [a, b, c, d] of [[716, 800, 700, 860], [1662, 1830, 1610, 1885], [2310, 2392, 2280, 2420]]) B.both(prismY([[a, 60], [b, 60], [d, -14], [c, -14]], (x) => zAt(x) - 30, (x) => zAt(x) + 22), 'trim');
  // liners that close the wheel arches off behind the flares
  { const A = [[545, 212, 6], [600, 212, 6], [668, 176, 10], [690, 150, 10], [700, 92, 6], [676, 16, 12], [622, 10, 12], [588, 80, 40]]; B.both(plate(A, 92, { e: 8, corner: 8, n: 3, back: true }).translate(0, 0, 880), 'trim'); }
  { const g = plate([[-66, 104, 12], [62, 104, 18], [54, 366, 6], [-74, 352, 6]], 12, { e: 4, corner: 8, n: 3, back: true }).rotateY(-Math.PI / 2 + 0.12), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (366 - p.getY(i)) * 0.27); g.computeVertexNormals(); B.both(g.translate(3452, 0, 1000), 'trim'); }
  // black shroud from the cowl up to the glass
  B.add(panel({ surf: D.shield, outline: [[-708, 884, 0], [708, 884, 0], [700, 953, 26], [-700, 953, 26]], ku: knots(-710, 710, 60), kv: knots(880, 956, 24), gap: 0, roll: 2, flange: 8, lift: 3, corner: 0, note }), 'gloss');
  // antenna, on the passenger's side of the cowl
  B.add(tube([[562, 880, -674], [570, 1000, -676], [584, 1690, -680]], 2.1, { r: 20, n: 7 }), 'gloss'); B.add(tube([[561, 860, -674], [564, 925, -674]], 8, { n: 14 }), 'trim');
}
const place2 = (g, x, y, z) => g.translate(x, y, z);
/** A solid between an inner and an outer z that both follow the truck's side, its outline given in x and y. */
function prismY(P, z0, z1) { const g = plate(P, 1, { e: 0.12, corner: 6, n: 2, steps: 3, back: true }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = p.getZ(i), k = (y + 14) / 74; p.setZ(i, lerp(z0(x), lerp(z1(x), z0(x) + 24, Math.max(0, k)), t)); } g.computeVertexNormals(); return g; }

export function buildSide(M, { note = () => {} } = {}) { const B = new Bag(M, 'side'), say = (n) => (s) => note(`${n}: ${s}`); buildTop(B, say('hood insert')); buildFender(B, say('vents')); buildDoors(B, say('doors')); buildLow(B, say('sills')); void fair; return B.done(); }
