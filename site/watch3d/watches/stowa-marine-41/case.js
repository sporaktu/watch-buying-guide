// The polished mid-case: the band from z 0 to D.bandTop, its four lugs in one piece with it, the dark wall round the movement and
// the spring bars. One quarter (x > 0, y > 0) is built and mirrored three times.
// How a lug is made, read off maker-front.png, maker-gallery-2.png and -3.png: its top and its underside are turned faces, level along
// every circle about the middle of the watch, and its tip is a piece of a cylinder about that same middle. So one section by radius
// (section() below) describes them. The outer side is an upright wall over the plan outline (outline() below), which leaves the
// band's circle without a step; the inner side is a plane. Every edge is a real round between its two faces.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, curve } from './dims.js';

const mix = (a, b, t) => a + (b - a) * t;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A surface from at(i, j) = { p, n }: place and true normal. It turns itself so that its front is on the normals' side. */
export function sheet(ni, nj, at, opts = {}) {
  const cells = Array.from({ length: ni }, (_, i) => Array.from({ length: nj }, (_, j) => at(i, j)));
  const cols = opts.closedJ ? nj + 1 : nj;
  const make = (flip) => gridGeo(ni, nj, (i, j, o) => { [o[0], o[1], o[2]] = cells[i][j].p; }, (i, j, o) => { const { p } = cells[i][j % nj]; o[0] = p[0] / BRUSH_TILE; o[1] = (p[1] + p[2]) / BRUSH_TILE; }, { ...opts, flip });
  const lay = (g) => {
    const a = g.attributes.normal; let same = 0;
    for (let k = 0; k < a.count; k++) { const { n } = cells[Math.floor(k / cols)][(k % cols) % nj]; same += dot([a.getX(k), a.getY(k), a.getZ(k)], n); a.setXYZ(k, n[0], n[1], n[2]); }
    return same >= 0;
  };
  const g = make(false); if (lay(g)) return g;
  const h = make(true); lay(h); return h;
}

/**
 * A smooth line through `points` ([r, z], anticlockwise round the metal) as n + 1 rows { r, z, nr, nz } with their true normals,
 * closer together where it bends. `soften` evens out the bends.
 */
export function smoothRows(points, n, soften = 6) {
  const N = 480, spline = new THREE.CatmullRomCurve3(points.map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal');
  let q = Array.from({ length: N + 1 }, (_, i) => spline.getPoint(i / N)).map((v) => [v.x, v.y]);
  for (let k = 0; k < soften * soften; k++) q = q.map((p, i) => (i === 0 || i === N ? p : [0, 1].map((c) => (q[i - 1][c] + 2 * p[c] + q[i + 1][c]) / 4)));
  const dir = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(N, i + 1)]; return unit([b[0] - a[0], b[1] - a[1]]); }), len = [0], turn = [0];
  for (let i = 1; i <= N; i++) {
    len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    turn.push(turn[i - 1] + Math.acos(Math.min(1, dir[i][0] * dir[i - 1][0] + dir[i][1] * dir[i - 1][1])));
  }
  const s = q.map((_, i) => len[i] / len[N] + 1.5 * turn[i] / (turn[N] || 1)), rows = [];
  for (let k = 0, i = 0; k <= n; k++) { while (i < N && s[i] < s[N] * k / n - 1e-9) i++; rows.push({ r: q[i][0], z: q[i][1], nr: dir[i][1], nz: -dir[i][0] }); }
  return rows;
}

/** A turned body from such rows. */
export const turned = (rows, segs) => sheet(rows.length, segs, (i, j) => {
  const w = rows[i], a = 2 * Math.PI * j / segs, c = Math.cos(a), s = Math.sin(a); return { p: [w.r * c, w.r * s, w.z], n: [w.nr * c, w.nr * s, w.nz] };
}, { closedJ: true });

/** The same sheet on another corner of the case. */
function mirrored(g, sx, sy) {
  const o = g.clone(), ix = o.index.array;
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sx * sy < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return o;
}

/** A table as a function of its key, evened out over `width`, so that a mirror finish shows no ripples. */
function even(table, from, to, width, N = 900) {
  const h = (to - from) / N, reach = Math.ceil(3 * width / h);
  const raw = (k) => (k < 0 ? 2 * raw(0) - raw(-k) : k > N ? 2 * raw(N) - raw(2 * N - k) : curve(table, from + k * h));
  const v = Array.from({ length: N + 1 }, (_, i) => { let s = 0, w = 0; for (let k = -reach; k <= reach; k++) { const g = Math.exp(-0.5 * (k * h / width) ** 2); s += g * raw(i + k); w += g; } return s / w; });
  return (x) => { const t = Math.min(N - 1e-6, Math.max(0, (x - from) / h)), i = Math.floor(t); return mix(v[i], v[i + 1], t - i); };
}
const slope = (f, x, d = 0.01) => (f(x + d) - f(x - d)) / (2 * d);

// NOT IN DIMS: [R] maker-front.png, the tip is a piece of a circle about the watch's middle: (13.1, 24.1), (12.4, 24.5), (11.4, 25.0)
const TIP = 27.5;                        // read 27.45; with this the rounded tip stands at the maker's 50.2 lug to lug
const TIP_TOP = 26.98;                   // NOT IN DIMS: [R] the same: the dark band of the tip's end face is 0.45 wide in plan
// NOT IN DIMS: the underside by radius, [R] maker-gallery-2 and -3, each with its own camera. They differ by 1.5 at the tip and this
// is their middle, good to about 0.5. D.lugFoot ends 0.55 higher: it took the front picture's outline, which is the top's, for the foot's.
const FOOT = [[20, 0], [20.6, -0.03], [21, -0.22], [21.4, -0.42], [22.17, -0.78], [23.4, -1.3], [24.87, -1.83], [26.1, -2.14], [27.5, -2.28]];
const EDGE = 0.09, INNER_EDGE = 0.17;    // NOT IN DIMS: [R] f-lug.png, the rounds between the top and the outer side, and the top and the inner side

/** The plan outline from 3 o'clock to the lug's tip: radius by angle, angle by radius, and the point with its normal. */
function outline() {
  const past = [13.06, 25], table = [[0, D.bandR], [30 * DEG, D.bandR], [33.5 * DEG, D.bandR + 0.005], ...D.lugOut.map(([y, x]) => [Math.atan2(y, x), Math.hypot(x, y)]), [Math.atan2(past[1], past[0]), Math.hypot(...past)]];
  const end = table[table.length - 1][0], radius = even(table, 0, end, 1.1 * DEG);
  const angle = (r) => { let a = 28 * DEG, b = end; for (let k = 0; k < 44; k++) { const m = (a + b) / 2; if (radius(m) < r) a = m; else b = m; } return (a + b) / 2; };
  const at = (a) => { const r = radius(a), k = slope(radius, a, 0.004), c = Math.cos(a), s = Math.sin(a); return { p: [r * c, r * s], n: unit([k * s + r * c, r * s - k * c, 0]) }; };
  return { radius, angle, at };
}

/** A round of radius `e` where a line going along d0 turns to d1 in corner c, as n + 1 rows; the metal is on the right of the line. */
function corner(c, d0, d1, e, n) {
  const a = unit([-d0[1], d0[0]]), b = unit([-d1[1], d1[0]]), k = e / (1 + a[0] * b[0] + a[1] * b[1]), t0 = Math.atan2(a[1], a[0]), turn = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
  return Array.from({ length: n + 1 }, (_, i) => { const t = t0 + turn * i / n; return { r: c[0] - k * (a[0] + b[0]) + e * Math.cos(t), z: c[1] - k * (a[1] + b[1]) + e * Math.sin(t), nr: Math.cos(t), nz: Math.sin(t) }; });
}

const ON_BAND = 18, ON_LUG = 44;         // rows of the grid along the band and along the lug

/** The section by radius: rows from 3 o'clock along the band and the lug's top to the middle of its end face (T), and as many underneath (U). */
function section(plan) {
  // both tables are held at the band's own heights where the lug leaves it
  const held = (f, z) => { const d = z - f(D.bandR); return (r) => f(r) + d * Math.exp(-(((r - D.bandR) / 0.3) ** 2)); };
  const crease = D.lugTop.filter(([y]) => y > 12.4 && y < 24).map(([y, z]) => [Math.hypot(curve(D.lugOut, y), y), z]);
  const top = held(even([[19.6, D.bandTop], [20.3, D.bandTop], ...crease, [27.6, -0.42]], 19.6, 27.6, 0.3), D.bandTop), foot = held(even(FOOT, 19.6, 27.5, 0.25), 0);
  const E = [TIP_TOP, top(TIP_TOP)], under = [-1, -slope(foot, TIP - 0.2)];
  const heelAt = (r) => { const B = [r, foot(TIP - 0.1)], down = [B[0] - E[0], B[1] - E[1]]; return { down, rows: corner(B, down, under, 0.6, 9) }; };
  const far = (rows) => Math.max(...rows.map((w) => w.r)), { down, rows: heel } = heelAt(2 * TIP - far(heelAt(TIP).rows));      // so that the round itself touches the tip's circle
  const nose = corner(E, [1, slope(top, E[0])], down, 0.12, 5);
  const a = nose[5], b = heel[0], face = (t) => ({ ...a, r: mix(a.r, b.r, t), z: mix(a.z, b.z, t) });
  const root = plan.angle(D.bandR + 0.02);
  const line = (f, up, last) => {
    const q = plan.angle(last - 0.02), band = Array.from({ length: ON_BAND }, (_, i) => ({ a: root * i / ON_BAND, z: up > 0 ? D.bandTop : 0, r: D.bandR, nr: 0, nz: up }));
    return [...band, ...Array.from({ length: ON_LUG + 1 }, (_, i) => { const w = mix(root, q, i / ON_LUG), r = plan.radius(w), n = unit([-up * slope(f, r), up]); return { a: w, r, z: f(r), nr: n[0], nz: n[1] }; })];
  };
  const T = [...line(top, 1, nose[0].r), ...nose, ...[0.14, 0.28, 0.42, 0.5, 0.55].map(face)], U = [...line(foot, -1, heel[9].r), ...heel.reverse(), face(0.55)];
  return { T, U, root };
}

/** The round between two faces that meet in corner C with the normals A and B: `t` 0 on A, 1 on B. */
function bead(C, A, B, e, t) {
  const k = e / (1 + dot(A, B)), n = unit(A.map((v, c) => mix(v, B[c], t)));
  return { p: C.map((v, c) => v - k * (A[c] + B[c]) + e * n[c]), n };
}

/** An upright wall between two rows of corners { C, S, N, e } (place, the wall's normal, the other face's, the round), with the rounds at both. */
function flank(top, low, across, belly) {
  const R = 3, nj = 2 * R + across + 1, fade = (i) => Math.min(1, (top.length - 1 - i) / 5), lean = (w, i, up) => unit([w.S[0], w.S[1], up * belly * fade(i)]);
  return sheet(top.length, nj, (i, j) => {
    const a = top[i], b = low[i], A = lean(a, i, 1), B = lean(b, i, -1);
    if (j < R) return bead(a.C, a.N, A, a.e, j / R);
    if (j > R + across) return bead(b.C, B, b.N, b.e, (j - R - across) / R);
    const p = bead(a.C, a.N, A, a.e, 1).p, q = bead(b.C, B, b.N, b.e, 0).p, t = (j - R) / across, out = belly * fade(i) * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * t * (1 - t);
    return { p: p.map((v, c) => mix(v, q[c], t) + out * a.S[c]), n: unit(A.map((v, c) => mix(v, B[c], t))) };
  });
}

/** Every polished sheet of the quarter x > 0, y > 0. */
function quarter() {
  const plan = outline(), { T, U, root } = section(plan), around = (w, a) => [w.nr * Math.cos(a), w.nr * Math.sin(a), w.nz];
  // a round may not be larger than the nose it runs over, so it grows smaller along the lug's last few rows
  const small = (rows, e) => (w, i) => mix(0.07, e, Math.min(1, Math.max(0, (rows.length - 14 - i) / 6)));
  const outer = (rows) => { const e = small(rows, EDGE); return rows.map((w, i) => { const a = w.a ?? plan.angle(w.r), q = plan.at(a); return { C: [...q.p, w.z], S: q.n, N: around(w, a), e: e(w, i), w }; }); };
  const inner = (rows) => { const e = small(rows, INNER_EDGE); return rows.map((w, i) => { const y = Math.sqrt(w.r ** 2 - D.lugIn ** 2); return { C: [D.lugIn, y, w.z], S: [-1, 0, 0], N: around(w, Math.atan2(y, D.lugIn)), e: e(w, i), w }; }); };
  // the lug's turned faces and its inner wall begin inside the band, under the bezel and over the back
  const within = (up) => ({ r: 20.15, z: up > 0 ? D.bandTop - 0.02 : 0.03, nr: 0, nz: up }), lug = (rows, up) => [within(up), ...rows.slice(ON_BAND)];
  const OT = outer(T), OU = outer(U), IT = inner(lug(T, 1)), IU = inner(lug(U, -1));
  const start = (w) => { const S = [Math.cos(root), Math.sin(root), 0]; return { C: [w.r * S[0], w.r * S[1], w.z], S, N: [0, 0, w.nz], e: EDGE, w }; };
  const face = (In, Out) => sheet(In.length, 9, (i, j) => {
    const p = bead(In[i].C, In[i].S, In[i].N, In[i].e, 1).p, q = bead(Out[i].C, Out[i].S, Out[i].N, Out[i].e, 1).p, t = j / 8;
    const a = mix(Math.atan2(p[1], p[0]), Math.atan2(q[1], q[0]), t), r = mix(Math.hypot(p[0], p[1]), Math.hypot(q[0], q[1]), t);
    return { p: [r * Math.cos(a), r * Math.sin(a), mix(p[2], q[2], t)], n: around(In[i].w, a) };
  });
  // the band's wall from 12 o'clock to just inside the lug
  const arc = (z, up) => Array.from({ length: 19 }, (_, i) => { const a = mix(90, 55, i / 18) * DEG, S = [Math.cos(a), Math.sin(a), 0]; return { C: [D.bandR * S[0], D.bandR * S[1], z], S, N: [0, 0, up], e: EDGE }; });
  return merge([
    flank(OT, OU, 7, 0.05), flank(IT, IU, 5, 0.03), flank(arc(D.bandTop, 1), arc(0, -1), 6, 0.05),
    face(IT, [start(IT[0].w), ...OT.slice(ON_BAND)]), face(IU, [start(IU[0].w), ...OU.slice(ON_BAND)]),
  ]);
}

export function buildCase({ F, report }) {
  const group = new THREE.Group(); group.name = 'case';
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const q = quarter(), rim = D.bandR - EDGE + 0.01;
  const rings = lathe([[[rim, D.bandTop], [D.casingR, D.bandTop]], [[D.casingR, 0], [rim, 0]]], { segs: 180 });
  add(merge([q, mirrored(q, -1, 1), mirrored(q, 1, -1), mirrored(q, -1, -1), rings]), F.steel, 'band and lugs');
  // the wall round the movement, from under the dial to the back
  add(lathe([[[D.casingR, D.bandTop + 0.02], [D.casingR, -0.05]]], { segs: 128 }), F.casing, 'casing wall');
  for (const s of [1, -1]) {
    const bar = new THREE.CylinderGeometry(D.barR, D.barR, 2 * D.lugIn + 0.5, 20, 1); bar.rotateZ(Math.PI / 2); bar.translate(0, s * D.barY, D.barZ);
    add(bar, F.steel, 'spring bar');
  }
  let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.case = { triangles };
  if (triangles > 26000) report.warnings.push(`case: ${triangles} triangles, over 26000`);
  return { group };
}
