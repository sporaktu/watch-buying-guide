// The two crown guards at 3 o'clock and the crown. Pictures: A Blog to Watch 16, Monochrome 6, crops/crown1.png, crops/f3.png.
import * as THREE from '../../vendor/three.module.js';
import { lathe, bevelPlate } from '../../kit/geo.js';
import { mesher } from './solids.js';
import { D, flankX } from './dims.js';
import { emblem } from './logo.js';
import { grain, range } from './case.js';

// A guard's top is one sloping plane, so its edge falls slowly at first and then fast as the hollow side runs out: that is
// the curve the side picture shows. Its foot is a plane the same way.
const X0 = flankX(D.guardY0), slope = (a, b) => (x) => a + (b - a) * (x - X0) / (D.guardRidgeX - X0);
const topAt = slope(D.caseZ1 - 0.01, D.guardTopZ), footAt = slope(0.15, D.guardFootZ);
const BEND = [17.9, 7.9];             // [R] the hollow side's control point, set on the maker's front picture
const BEVEL0 = 0.08, BEVEL1 = 0.5, BEVEL2 = 0.6;   // [R] width of the polished bevel at the joint, the ridge and the crown's end
const RIDGE = 0.09, FOOT = 0.09;      // [R] half the bright line down the ridge; [E] break along the foot
const JOINT = 0.03;                   // [E] half the dark joint; the block stands as much proud of the flank

function guard(sy, add) {
  const m = mesher(), skin = mesher(), to = (x, y, z) => [x, sy * y, z];
  const A = [X0 + JOINT, D.guardY0 - JOINT], R = [D.guardRidgeX, D.guardRidgeY], E = [D.guardEndX, D.guardEndY];
  const unit = (a) => { const l = Math.hypot(...a); return a.map(v => v / l); }, out = (t) => [-t[1], t[0]];   // the way runs from the joint to the crown (y falls), outward is +x
  const bez = (t) => [0, 1].map(k => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * BEND[k] + t * t * R[k]);
  const dir = (t) => unit([0, 1].map(k => 2 * (1 - t) * (BEND[k] - A[k]) + 2 * t * (R[k] - BEND[k])));
  const fd = unit([E[0] - R[0], E[1] - R[1]]), fn = out(fd), rn = out(dir(1));
  // Mitre at the ridge: one inner corner for both sides.
  const mit = unit([rn[0] + fn[0], rn[1] + fn[1]]), k = 1 / (mit[0] * fn[0] + mit[1] * fn[1]), t1 = 1 - RIDGE / 5;
  const sweep = range(0, 1, 22).map(t => { const s = t === 1 ? t1 : t, w = BEVEL0 + (BEVEL1 - BEVEL0) * t ** 1.4; return { p: bez(s), n: t === 1 ? mit.map(v => v * k) : out(dir(s)), w }; });
  const last = sweep[sweep.length - 1]; last.q = [0, 1].map(i => R[i] - mit[i] * k * BEVEL1);
  const F0 = { p: [R[0] + fd[0] * RIDGE, R[1] + fd[1] * RIDGE], n: fn, w: BEVEL1, q: last.q }, F1 = { p: E, n: fn, w: BEVEL2, q: [E[0] - BEVEL2 / fn[0], E[1]] };
  const runs = [sweep, [last, F0], [F0, F1]];
  const inn = (o) => { const q = o.q || [o.p[0] - o.n[0] * o.w, o.p[1] - o.n[1] * o.w]; return to(q[0], q[1], topAt(q[0])); };
  const lip = (o) => to(o.p[0], o.p[1], topAt(o.p[0]) - o.w * 0.85), heel = (o) => to(o.p[0], o.p[1], footAt(o.p[0]) + FOOT);
  const heelIn = (o) => { const f = o.q ? FOOT * k : FOOT, n = o.q && o !== F1 ? mit : o.n; return to(o.p[0] - n[0] * f, o.p[1] - n[1] * f, footAt(o.p[0] - n[0] * f)); };
  runs.forEach((run, i) => {
    const facing = (z) => (_, q) => to((run[q].n[0] + run[q + 1].n[0]) / 2, (run[q].n[1] + run[q + 1].n[1]) / 2, z);
    m.strip('bright', run.map(inn), run.map(lip), facing(1));
    (i === 1 ? m : skin).strip(i === 1 ? 'polished' : 'brushed', run.map(lip), run.map(heel), facing(0));
    m.strip('polished', run.map(heel), run.map(heelIn), facing(-1));
  });
  const rim = [...sweep, F0, F1].filter((o, i, a) => !i || o.q !== a[i - 1].q || !o.q), back = range(D.guardEndY, A[1], 10), bx = (y) => flankX(y) - 0.03;
  m.poly('brushed', [...rim.map(inn), ...back.map(y => to(bx(y), y, topAt(bx(y))))], [0.27, 0, 0.96], 1);
  m.poly('brushed', [...[...sweep, F0, F1].map(heelIn), ...back.map(y => to(bx(y), y, footAt(bx(y))))], [0.1, 0, -1], 1);
  // The end towards the crown, in its shade, and the small end at the joint.
  const x = bx(E[1]), c = heelIn(F1), sh = (p, s) => [p[0], sy * E[1], p[2], s];
  m.poly('brushedAO', [sh([x, 0, topAt(x)], 0.15), sh(inn(F1), 0.5), sh(lip(F1), 0.8), sh(heel(F1), 0.8), sh(c, 0.7), sh([x, 0, footAt(x)], 0.15)], [0, -sy, 0], 2);
  m.poly('shadow', [to(X0 - 0.05, A[1], topAt(A[0])), lip(sweep[0]), heel(sweep[0]), to(X0 - 0.05, A[1], footAt(A[0]))], [0, sy, 0], 2);
  // The joint: a fine dark line on the flank.
  const jy = [D.guardY0 - JOINT * 2, D.guardY0 + JOINT];
  m.strip('shadow', jy.map(y => to(flankX(y) + 0.012, y, D.caseZ1 - 0.02)), jy.map(y => to(flankX(y) + 0.012, y, 0.1)), [1, 0, 0]);
  add('brushed', grain(skin.geometries().brushed, (_, y, z) => [y * 1.35, z], [0.3 + 0.2 * sy, 0.17]));
  for (const [name, g] of Object.entries(m.geometries())) add(name, g);
}
export function guards(add) { guard(1, add); guard(-1, add); }

// The crown along its axis, x from the middle of the watch. Overall sizes in dims.js.
const TOOTH0 = 19.85, TOOTH1 = 21.95;             // [R] the teeth (crops/f3.png)
const FLOOR = 2.7, END = 0.12;                    // [R] between the teeth (crops/crown1.png, 0.86 of the radius); [E] the bevel on their ends
const CONE = [[2.62, 21.97], [2.13, 22.54]];      // [R] 0.86 and 0.69 of the radius
const DISC = 2.07, DISC_X = 22.36, H_TALL = 2.7;  // [R], depth [E]; the H [R]
// Half a tooth, [across, radius]: a narrow flat, a small bevel, and a side that slopes to a thin valley. [R] A Blog to Watch 13, unrolled: 16 teeth,
// the flat two fifths of the pitch and the valley a tenth.
const HALF = [[0.22, D.crownR], [0.26, D.crownR - 0.04], [0.46, FLOOR]];
const BLOCK = 0.78;                               // [R] the H's blocks stand apart: each this share of its place

export function crown(add) {
  // Built about +Z with +Y up, then turned: +Z to +X (out of the case), +Y to +Z (towards the dial), so the H stands with the dial up.
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(0, 0, D.crownZ);
  const m = mesher(); m.set(M);
  const n = D.crownTeeth, step = 2 * Math.PI / n;
  const ring = (z, f) => Array.from({ length: n }, (_, i) => i).flatMap(i => {
    const a = i * step, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], r = (q) => FLOOR + (q - FLOOR) * f;
    const half = HALF.map(([w, q]) => [w, r(q)]), g = a + step / 2;
    return [...half.slice().reverse().map(([w, q]) => [-w, q]), ...half].map(([w, q]) => [u[0] * q + v[0] * w, u[1] * q + v[1] * w, z]).concat([[FLOOR * Math.cos(g), FLOOR * Math.sin(g), z]]);
  });
  const shut = (l) => [...l, l[0]], radial = (z) => (p) => { const l = Math.hypot(p[0], p[1]); return [p[0] / l, p[1] / l, z]; };
  const rows = [ring(TOOTH0, 0.55), ring(TOOTH0 + END, 1), ring(TOOTH1 - END, 1), ring(TOOTH1, 0.55)].map(shut);
  rows.slice(1).forEach((r, i) => m.strip('spark', rows[i], r, radial([-0.8, 0, 0.8][i]), { crease: 26 }));
  const round = (r, z) => (p) => { const l = Math.hypot(p[0], p[1]); return [p[0] / l * r, p[1] / l * r, z]; };
  m.strip('spark', rows[3], rows[3].map(round(CONE[0][0] - 0.05, TOOTH1)), [0, 0, 1]);
  m.strip('spark', rows[0], rows[0].map(round(2.2, TOOTH0)), [0, 0, -1]);
  for (const [k, g] of Object.entries(m.geometries())) add(k, g);
  const put = (k, g) => add(k, g.applyMatrix4(M));
  put('shadow', lathe([[[2.68, TOOTH1 + 0.012], [2.55, TOOTH1 + 0.012]]], { segs: 96 }));   // the fine line at the cone's foot
  put('polished', lathe([[[CONE[0][0], TOOTH1 - 0.03], CONE[0]], [...CONE], [CONE[1], [DISC, CONE[1][1] + 0.02]], [[DISC, CONE[1][1] + 0.02], [DISC, DISC_X - 0.02]]], { segs: 120 }));
  put('polished', lathe([[[2.35, 18.2], [2.35, TOOTH0 + 0.05]]], { segs: 72 }));             // the tube
  const disc = lathe([[[DISC + 0.01, DISC_X], [1, DISC_X], [0, DISC_X]]], { segs: 72 });
  put('spark', disc);   // a dark mirror or bright by angle, as the photos show it; the H is satin, so it stays bright
  for (const o of emblem(H_TALL)) {
    const [cx, cy] = [0, 1].map((k) => (Math.min(...o.map((q) => q[k])) + Math.max(...o.map((q) => q[k]))) / 2);
    put('frost', bevelPlate(o.map(([x, y]) => [cx + (x - cx) * BLOCK, cy + (y - cy) * BLOCK]), DISC_X - 0.02, D.crownX1, 0.08));
  }
}
