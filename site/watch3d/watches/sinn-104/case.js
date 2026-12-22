// The Sinn 104's case: the round mid-case with its polished flank, the thin ring in the gap under the bezel, four lugs, the
// two crown guards, and the screwed crown with its raised S. Hollow inside r 17, with a dark holder ring round the movement.
// Millimetres; the dial faces +Z, 12 o'clock is +Y, the crown is at +X.
// Sizes were read off the maker's side pictures with a millimetre grid laid over them. Those pictures were taken from about
// 0.4 m, so things nearer the camera look larger; where that matters the figure here is the corrected one.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, BRUSH_TILE, gridGeo, lathe, merge, insetPoly, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';

// NOT IN DIMS: the case is a little smaller than D.caseR (20.3). From the front, white shows through the floors of the bezel's
// notches (r 20.05 to 20.1); in the side pictures the case's outline at 12 o'clock is at 19.9 to 20.0, and the flank meets the
// lugs at y 12.6, as a radius of 19.7 would.
const CASE_R = 19.8;
const LOWER = { r: [19.45, 19.72], z: 1.22 };       // [R] the satin part under the flank, down to the screwed back
// NOT IN DIMS: the polished ring in the gap between case and bezel, [R] side pictures: outline at 12 o'clock r 19.6.
const GAP_RING = { r: 19.5, z: [6.4, 6.95] };       // its top runs 0.09 into the bezel's underside
const HOLLOW = 17;

// ---------------------------------------------------------------------------------------------
// Lugs. One lug is a solid cut out of space by flat planes, every edge then rolled over by a small width; that is how the
// real one is ground, and it keeps each face truly flat. Built for the 1 to 2 o'clock corner and mirrored to the others.

const TIP = [0.4845, 0.8749];                       // across the slanted end, from D.lugTipIn and D.lugTipOut
const LUG = {
  // NOT IN DIMS: the top facet falls 0.67 along the lug and 0.375 outward (D's lugTop has 0.71 and 0.49). In the side pictures
  // the facet's inner and outer edges are 1.19 apart in height at y 19.8, over 3.17 mm of width. On the inner edge, where the
  // end link meets it, the two agree within 0.15.
  top: { n: [0.375, 0.67, 1], p: [D.lugGap / 2, 19.8, 4.47] },
  // NOT IN DIMS: between the top facet and the flat side runs a steep facet, 0.32 wide seen from the front and 0.9 tall.
  // `low` is its lower edge on the side plane as [y, z] at two places.
  shoulder: { inset: 0.32, low: [[21.4, 1.45], [13.3, 5.95]] },
  tipZ: 1.45, tipLean: 0.16,                        // [R] the end leans in going down, and above tipZ breaks back by...
  tipInset: 0.25, tipRise: 0.9,                     // [R] ...this much over this height
  under: { slope: 0.6, at: 19.27, z: 1.3 },         // [R] the underside rises towards the case, square to the tip
};

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * What the case and the bezel's steel mirror by day. A STATED TRICK: finish.js's light tent keeps flat faces bright, but round
 * ones came out the same pale grey all over and read as plaster. This is a tent a little darker, with a soft dark patch straight
 * ahead of each side and a bright ring about it, which the round flank and the teeth draw out into the gradients of the maker's
 * pictures. `steep` is the version for the narrow facets round the lugs' tops: dark behind the watch, so that from the front
 * they draw the dark line round the lug that every picture has, and from the side they are as bright as the rest.
 */
export function steelLight(x, y, z, steep = false) {
  const off = (v) => Math.acos(Math.min(1, Math.abs(v))), side = off(x);      // angle from the axis through 3 and 9 o'clock
  let v = 0.56 + 0.2 * smooth(-0.7, 0.5, y) + 0.36 * Math.exp(-(((side - 0.8) / 0.22) ** 2));
  v *= (0.36 + 0.64 * smooth(0.06, 0.42, side)) * (0.62 + 0.38 * smooth(0.05, 0.4, off(y))) * (0.78 + 0.22 * smooth(0, 0.37, off(z)));
  v *= 1 - 0.6 * (1 - smooth(0.03, 0.08, Math.abs(z - 0.3)));
  return steep ? v * (1 - 0.88 * smooth(0.45, 0.78, -z)) : v;
}

/** F.steelAO mirroring steelLight. Returns { mat, dispose }; without a renderer (node) it mirrors what F.steelAO does. */
export function steelFor(F, renderer, steep = false) {
  const mat = F.steelAO.clone();
  mat.name = steep ? 'case steel, steep facets' : 'case steel';
  if (!renderer) return { mat, dispose() { mat.dispose(); } };
  const ball = new THREE.SphereGeometry(10, 128, 64), p = ball.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(steelLight(p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10, steep), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }), scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  mat.envMap = target.texture;
  return { mat, dispose() { target.dispose(); mat.dispose(); } };
}

const plane = (n, p, tag) => { const u = unit(n); return { n: u, c: dot(u, p), tag }; };
/** The plane through three points, facing away from `inside`. */
function planeBy(a, b, c, inside, tag) {
  let n = unit(cross(sub(b, a), sub(c, a)));
  if (dot(n, sub(inside, a)) > 0) n = n.map(v => -v);
  return { n, c: dot(n, a), tag };
}

/** What is left of a convex polygon on the inner side of a plane. */
function clip(poly, q) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = dot(q.n, a) - q.c, db = dot(q.n, b) - q.c;
    if (da <= 1e-9) out.push(a);
    if ((da < -1e-9 && db > 1e-9) || (da > 1e-9 && db < -1e-9)) out.push(add(a, sub(b, a), da / (da - db)));
  }
  return out;
}

/** The face of plane q on the body bounded by `all`, anticlockwise seen from outside. */
function faceOf(q, all) {
  const u = unit(cross(Math.abs(q.n[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], q.n)), v = cross(q.n, u), o = q.n.map(k => k * q.c), S = 90;
  let poly = [[-S, -S], [S, -S], [S, S], [-S, S]].map(([a, b]) => add(add(o, u, a), v, b));
  for (const w of all) { if (w !== q) poly = clip(poly, w); if (poly.length < 3) return []; }
  return poly.filter((p, i) => Math.hypot(...sub(p, poly[(i + 1) % poly.length])) > 1e-6);
}

/**
 * A convex body from its planes, with every edge rolled. roll(tagA, tagB) gives [width, steps] for the edge between two faces.
 * Faces tagged 'hidden' are cut with but not drawn. Returns polygons { tag, pts, nor }; a roll's normals turn from one
 * face's to the other's, so it shines as a round edge.
 */
function solid(planes, roll) {
  const near = (q, p) => Math.abs(dot(q.n, p) - q.c) < 1e-5;
  const faces = planes.map(q => faceOf(q, planes)), rolls = [];
  for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
    const A = planes[i], B = planes[j];
    if (A.tag === 'hidden' || B.tag === 'hidden') continue;
    const on = faces[i].filter(p => near(B, p));
    if (on.length < 2 || Math.hypot(...sub(on[0], on[1])) < 1e-3) continue;
    const [w, steps] = roll(A.tag, B.tag), co = dot(A.n, B.n), th = Math.acos(co), rho = w / (2 * Math.sin(th / 2));
    const edge = { A, B, axis: add(on[0], add(A.n, B.n), -rho / (1 + co)), dir: unit(cross(A.n, B.n)) };
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, n = unit(add(A.n.map(v => v * Math.sin((1 - t) * th)), B.n, Math.sin(t * th)));
      rolls.push({ n, c: dot(n, edge.axis) + rho, edge, tag: A.tag === 'under' && B.tag === 'under' ? 'under' : 'steel' });
    }
  }
  const all = [...planes, ...rolls], out = [];
  for (const q of all) {
    if (q.tag === 'hidden') continue;
    const pts = faceOf(q, all);
    if (pts.length < 3) continue;
    const nor = pts.map((p) => {
      if (!q.edge) return q.n;
      const { A, B, axis, dir } = q.edge;
      if (near(A, p)) return A.n;
      if (near(B, p)) return B.n;
      const others = rolls.filter(r => r.edge !== q.edge && near(r, p));
      if (others.length) return unit([...new Set([A, B, ...others.flatMap(r => [r.edge.A, r.edge.B])])].reduce((s, f) => add(s, f.n), [0, 0, 0]));
      const d = sub(p, axis);
      return unit(add(d, dir, -dot(d, dir)));
    });
    out.push({ tag: q.tag, pts, nor });
  }
  return out;
}

/** Polygons to a geometry, mirrored by sx, sy. Long sides are halved until short, for the shading at the corners of triangles. */
function polysGeo(polys, { sx = 1, sy = 1, shade = () => 1, uv = () => [0, 0], max = 1.2 } = {}) {
  const P = [], N = [], U = [], C = [], flip = sx * sy < 0;
  const put = (p, n) => {
    const s = shade(p, n), t = uv(p);
    P.push(p[0] * sx, p[1] * sy, p[2]); N.push(n[0] * sx, n[1] * sy, n[2]); U.push(t[0], t[1]); C.push(s, s, s);
  };
  const tri = (a, b, c, na, nb, nc) => {
    const l = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(...sub(p, q))), m = Math.max(...l);
    if (m > max) {      // the choice depends only on the side itself, so two triangles that share a side split it alike
      const half = (p, q) => add(p, sub(q, p), 0.5), hn = (p, q) => unit(add(p, q));
      if (l[0] === m) { const h = half(a, b), n = hn(na, nb); tri(a, h, c, na, n, nc); tri(h, b, c, n, nb, nc); }
      else if (l[1] === m) { const h = half(b, c), n = hn(nb, nc); tri(b, h, a, nb, n, na); tri(h, c, a, n, nc, na); }
      else { const h = half(c, a), n = hn(nc, na); tri(c, h, b, nc, n, nb); tri(h, a, b, n, na, nb); }
      return;
    }
    put(a, na); if (flip) { put(c, nc); put(b, nb); } else { put(b, nb); put(c, nc); }
  };
  for (const { pts, nor } of polys) for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1], nor[0], nor[i], nor[i + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex([...Array(P.length / 3).keys()]);
  return g;
}

/** Where the lug's flat side runs into the round flank: the angle from 3 o'clock. */
const [L0, L1] = D.lugOut, sideDir = unit([L0[0] - L1[0], L0[1] - L1[1], 0]), sideN = [sideDir[1], -sideDir[0], 0];
const sideX = (y) => L0[0] + (L1[0] - L0[0]) * (y - L0[1]) / (L1[1] - L0[1]);
const LUG_MEETS = (() => { let y = 15; while (Math.hypot(sideX(y), y) > CASE_R) y -= 0.01; return Math.atan2(y, sideX(y)); })();

function lugPolys() {
  const inside = [12, 18, 2], s = LUG.shoulder, topZ = (x, y) => LUG.top.p[2] - LUG.top.n[0] * (x - LUG.top.p[0]) - LUG.top.n[1] * (y - LUG.top.p[1]);
  const [[ya, za], [yb, zb]] = s.low, xa = sideX(ya) - s.inset;
  const side = plane(sideN, [L0[0], L0[1], 0], 'side');
  const tipA = [L0[0], D.lugTipOut, LUG.tipZ], tipB = [D.lugGap / 2, D.lugTipIn, LUG.tipZ];
  const u = LUG.under, r2 = Math.SQRT1_2;
  const body = solid([
    plane([-1, 0, 0], [D.lugGap / 2, 0, 0], 'inner'),
    side,
    planeBy([sideX(ya), ya, za], [sideX(yb), yb, zb], [xa, ya, topZ(xa, ya)], inside, 'shoulder'),
    plane(LUG.top.n, LUG.top.p, 'top'),
    plane([TIP[0], TIP[1], -LUG.tipLean], tipA, 'tip'),
    planeBy(tipA, tipB, [tipA[0] - TIP[0] * LUG.tipInset, tipA[1] - TIP[1] * LUG.tipInset, LUG.tipZ + LUG.tipRise], inside, 'tipTop'),
    plane([-u.slope * TIP[0], -u.slope * TIP[1], -1], [TIP[0] * u.at, TIP[1] * u.at, u.z], 'under'),
    plane([0, 0, -1], [0, 0, D.lugLowZ], 'under'),
    // The bezel turns in a shallow recess: inside r 20.6 the lug's top falls towards the case.
    plane([-0.55 * r2, -0.55 * r2, 1], [19.7 * r2, 19.7 * r2, 6.1], 'recess'),
    plane([-r2, -r2, 0], [18 * r2, 18 * r2, 0], 'hidden'),
  ], (a, b) => {
    const is = (p, q) => (a === p && b === q) || (a === q && b === p), has = p => a === p || b === p;
    if (a === 'under' && b === 'under') return [1.3, 5];
    if (is('tip', 'under')) return [0.5, 4];
    if (is('side', 'shoulder') || is('tip', 'tipTop')) return [0.26, 2];     // the soft bright ridge in the side pictures
    if (is('side', 'tip') || is('shoulder', 'tipTop')) return [0.28, 3];
    if (has('under')) return [0.2, 2];
    return [0.09, 1];
  });
  // Next to the case the lug's side runs on down to the flank's lower edge.
  const foot = solid([
    side, plane([-1, 0, 0], [13.5, 0, 0], 'hidden'), plane([0, 0, -1], [0, 0, D.flankZ[0]], 'under'),
    plane([0, 1, 0], [0, 14.3, 0], 'hidden'), plane([0, 0, 1], [0, 0, 2.6], 'hidden'), plane([-r2, -r2, 0], [18 * r2, 18 * r2, 0], 'hidden'),
  ], () => [0.12, 1]);
  return [...body, ...foot];
}

const STEEP = ['shoulder', 'tipTop'];

function lugs() {
  const polys = lugPolys(), tops = [], steep = [], steel = [], under = [], rest = p => p.tag !== 'top' && p.tag !== 'under' && !STEEP.includes(p.tag);
  // a little darkness where the facet runs in under the bezel's teeth
  const shade = (p, n) => (n[2] > 0.6 ? 0.8 + 0.2 * smooth(20.3, 21.1, Math.hypot(p[0], p[1])) : 1);
  // the satin underside is brushed round the watch; over a lug's width that is a straight grain along the tip
  const uv = (p) => [(p[0] * TIP[1] - p[1] * TIP[0]) / BRUSH_TILE, (p[0] * TIP[0] + p[1] * TIP[1]) / BRUSH_TILE];
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const o = { sx, sy, shade, uv };
    tops.push(polysGeo(polys.filter(p => p.tag === 'top'), o));
    steep.push(polysGeo(polys.filter(p => STEEP.includes(p.tag)), o));
    steel.push(polysGeo(polys.filter(rest), o));
    under.push(polysGeo(polys.filter(p => p.tag === 'under'), o));
  }
  const pts = polys.flatMap(p => p.pts);
  return { tops, steep, steel, under, reach: Math.max(...pts.map(p => p[1])), low: Math.min(...pts.map(p => p[2])) };
}

// ---------------------------------------------------------------------------------------------
// Crown guards. Seen along X a guard is a rectangle that grows from its flat face down to the case, so each of its sloping
// sides is a hollow curve given as y or z against x. The crown sits in a round recess that cuts the guard's inner side.

const RECESS = 3.3;                                 // [R] both side pictures: 3.26; it shows as the dark ring round the crown
const GUARD = {
  out: [[D.guardX, 4.64], [D.guardX - 0.01, 4.69], [20.9, 4.735], [20.8, 4.785], [20.6, 4.88], [20.2, 5.08], [19.8, 5.31], [19.5, 5.52], [19.25, 5.75], [19.05, 6.0], [18.8, 6.35]],   // [R] front
  top: [[D.guardX, 4.74], [D.guardX - 0.01, 4.79], [20.9, 4.83], [20.75, 4.87], [20.55, 4.97], [20.35, 5.14], [20.15, 5.37], [19.95, 5.61], [19.75, 5.8], [19.4, 5.95], [18.8, 6.02]],   // [R] front and side
  low: [[D.guardX, 1.98], [D.guardX - 0.01, 1.93], [20.9, 1.88], [20.6, 1.7], [20.2, 1.45], [19.8, 1.27], [19.4, 1.2], [18.8, 1.16]],   // [R] side, [E] its curve
};

/** A smooth curve through points [x, v] with x falling, read at x (Catmull-Rom, no overshoot worth naming here). */
function curve(pts) {
  return (x) => {
    let i = 0;
    while (i < pts.length - 2 && x < pts[i + 1][0]) i++;
    const a = pts[i], b = pts[i + 1], h = b[0] - a[0], t = (x - a[0]) / h;
    const m = (j) => (j <= 0 || j >= pts.length - 1 ? (b[1] - a[1]) / h : (pts[j + 1][1] - pts[j - 1][1]) / (pts[j + 1][0] - pts[j - 1][0]));
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m(i + 1);
  };
}

/** A grid surface turned to face `out`, with shading; uv in brushed millimetres along (ua, va). */
function patch(ni, nj, at, out, { shade = () => 1, uv = null } = {}) {
  const p = [0, 0, 0], pos = (i, j, o) => { at(i, j, o); };
  const color = (i, j, o) => { at(i, j, p); o[0] = o[1] = o[2] = shade(p[0], p[1], p[2]); };
  const tex = (i, j, o) => { at(Math.min(i, ni - 1), Math.min(j, nj - 1), p); const t = uv ? uv(p) : [0, 0]; o[0] = t[0]; o[1] = t[1]; };
  let g = gridGeo(ni, nj, pos, tex, { color });
  const n = g.attributes.normal, k = Math.floor(ni / 2) * nj + Math.floor(nj / 2);
  if (n.getX(k) * out[0] + n.getY(k) * out[1] + n.getZ(k) * out[2] < 0) g = gridGeo(ni, nj, pos, tex, { color, flip: true });
  return g;
}

function guards() {
  const yo = curve(GUARD.out), zt = curve(GUARD.top), zl = curve(GUARD.low), zc = D.crownZ, lip = 0.08;
  const xs = [...new Set([...GUARD.out, ...GUARD.top, ...GUARD.low].map(p => p[0]))].sort((a, b) => b - a);
  for (let i = xs.length - 1; i > 0; i--) if (xs[i - 1] - xs[i] > 0.12) xs.splice(i, 0, (xs[i] + xs[i - 1]) / 2);
  const yi = (z, r = RECESS + lip) => Math.sqrt(Math.max(0, r * r - (z - zc) ** 2)), n = xs.length, m = 14;
  // darker where the slopes meet the case, and in the recess
  const shade = (x, y) => 0.45 + 0.55 * smooth(0, 0.5, x - Math.sqrt(CASE_R ** 2 - y * y) + 0.1);
  const steel = [
    patch(2, m, (i, j, o) => { const z = mix(zl(D.guardX), zt(D.guardX), j / (m - 1)); o[0] = D.guardX; o[1] = mix(yi(z), yo(D.guardX), i); o[2] = z; }, [1, 0, 0]),
    patch(n, 6, (i, j, o) => { o[0] = xs[i]; o[1] = yo(xs[i]); o[2] = mix(zl(xs[i]), zt(xs[i]), j / 5); }, [0.4, 1, 0], { shade }),
    patch(n, 8, (i, j, o) => { const z = zt(xs[i]); o[0] = xs[i]; o[1] = mix(yi(z), yo(xs[i]), j / 7); o[2] = z; }, [0.3, 0, 1], { shade }),
  ];
  const under = [patch(n, 8, (i, j, o) => { const z = zl(xs[i]); o[0] = xs[i]; o[1] = mix(yi(z), yo(xs[i]), j / 7); o[2] = z; }, [0.3, 0, -1], { shade, uv: p => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE] })];
  // The recess: walk the guard's inner edge from the case up its lower slope, across the flat face, and down the upper slope.
  const rims = [
    xs.map(x => [x, zl(x)]).reverse(),
    Array.from({ length: 13 }, (_, k) => [D.guardX, mix(zl(D.guardX), zt(D.guardX), k / 12)]),
    xs.map(x => [x, zt(x)]),
  ];
  const put = (o, p) => { o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; };
  for (const rim of rims) {
    const at = (i, x, r) => { const a = Math.asin((rim[i][1] - zc) / (RECESS + lip)); return [x, r * Math.cos(a), zc + r * Math.sin(a)]; };
    steel.push(
      patch(rim.length, 2, (i, j, o) => put(o, j ? at(i, rim[i][0] - lip, RECESS) : at(i, rim[i][0], RECESS + lip)), [1, -1, 0]),
      patch(rim.length, 4, (i, j, o) => put(o, at(i, mix(rim[i][0] - lip, 18.7, j / 3), RECESS)), [0, -1, 0], { shade: x => mix(0.15, 0.4, smooth(19.6, 20.9, x)) }),
    );
  }
  const mirror = (g) => {
    const q = g.clone(), p = q.attributes.position, nn = q.attributes.normal, ix = q.index.array;
    for (let i = 0; i < p.count; i++) { p.setY(i, -p.getY(i)); nn.setY(i, -nn.getY(i)); }
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    return q;
  };
  return { steel: [...steel, ...steel.map(mirror)], under: [...under, ...under.map(mirror)] };
}

// ---------------------------------------------------------------------------------------------
// Crown. Built standing on its axis (+Z out of the case) and laid over to +X at the end.

// NOT IN DIMS: 22 flutes, counted all round the crown on the maker's side picture (every 16.4 degrees); one points at the dial.
const FLUTES = 22;
const CROWN = {
  floor: 2.68, cap: 2.56,                           // [R] the grooves' floors, and the domed cap inside the ring of flutes
  domeR: 3.3, dome: 24.17,                          // [R] front picture: the dome is 2.2 across at 23.35 and 1.05 at 24.0
  relief: 0.16,                                     // [R] with it the S reaches D.crownTip
};
// The S as it stands on the picture (its middle at the crown's), millimetres, right is away from the dial: half its outline,
// from the end of the upper arm round the upper bend and along to the lower arm. The other half is the same, turned round.
const S_HALF = [[1.33, 0.7], [-0.7, 1.07], [-1.02, 1.02], [-1.24, 0.8], [-1.29, 0.5], [-1.18, 0.22], [-0.9, 0.02], [-0.55, -0.13], [-0.15, -0.17],
  [0.1, -0.3], [0.3, -0.48], [0.33, -0.65], [0.2, -0.8], [-0.1, -0.8], [-0.4, -0.66], [-0.62, -0.45], [-0.8, -0.36], [-1.3, -0.34]];

/** Corner cutting that turns the measured points into curves; the ends of the S's arms get only a small round. */
function ease(pts, times) {
  const n = pts.length, sharp = pts.map((q, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = unit([q[0] - a[0], q[1] - a[1], 0]), v = unit([b[0] - q[0], b[1] - q[1], 0]);
    return dot(u, v) < 0.35 ? [u, v] : null;
  });
  let p = pts.flatMap((q, i) => (sharp[i] ? [-0.11, -0.05, 0.05, 0.11].map(d => { const w = sharp[i][d < 0 ? 0 : 1]; return [q[0] + w[0] * d, q[1] + w[1] * d]; }) : [q]));
  for (let k = 0; k < times; k++) {
    const out = [];
    p.forEach((q, i) => {
      const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]];
      out.push([q[0] - u[0] / 4, q[1] - u[1] / 4], [q[0] + v[0] / 4, q[1] + v[1] / 4]);
    });
    p = out;
  }
  return p;
}

const domeAt = (r) => CROWN.dome - CROWN.domeR + Math.sqrt(CROWN.domeR ** 2 - r * r);

function monogram() {
  const k = 0.96;                                   // the picture's scale at the crown's end, which is nearest the camera
  let line = ease([...S_HALF, ...S_HALF.map(([x, y]) => [-x, -y])], 3).map(([x, y]) => [x * k, y * k]);
  if (polyArea(line) < 0) line.reverse();
  // inset and height; the first two rows lie on the dome round the letter and darken towards it, as its foot does on the picture
  const steps = [[-0.05, 0.004], [-0.01, 0.012], [0, 0.03], [0.035, 0.12], [0.08, CROWN.relief]], rings = steps.map(([d]) => (d ? insetPoly(line, d) : line));
  const wall = gridGeo(steps.length, line.length, (i, j, o) => { const [x, y] = rings[i][j]; o[0] = x; o[1] = y; o[2] = domeAt(Math.hypot(x, y)) + steps[i][1]; },
    null, { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = [0.95, 0.3, 0.2, 0.6, 1][i]; } });
  const top = rings[steps.length - 1], P = [], N = [], C = [], idx = [];
  for (const [x, y] of top) {
    P.push(x, y, domeAt(Math.hypot(x, y)) + CROWN.relief);
    N.push(...unit([x, y, Math.sqrt(CROWN.domeR ** 2 - x * x - y * y)])); C.push(1, 1, 1);
  }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(top.map(p => new THREE.Vector2(p[0], p[1])), [])) {
    const w = (top[b][0] - top[a][0]) * (top[c][1] - top[a][1]) - (top[c][0] - top[a][0]) * (top[b][1] - top[a][1]);
    if (w > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  cap.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(top.length * 2), 2));
  cap.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  cap.setIndex(idx);
  return [wall, cap];
}

function crown() {
  // Each flute is two flat sides meeting in a slightly rounded ridge and a slightly rounded groove.
  const across = [0, 0.03, 0.07, 0.14, 0.27, 0.38, 0.44, 0.47, 0.5, 0.53, 0.56, 0.62, 0.73, 0.86, 0.93, 0.97], e = 0.07;
  const h = (u) => Math.sqrt(u * u + e * e) - Math.sqrt((1 - u) ** 2 + e * e);
  const deep = across.map(t => (h(1 - Math.abs(1 - 2 * t)) - h(0)) / (h(1) - h(0)));     // 0 on the ridge, 1 in the groove
  const nj = FLUTES * across.length, phase = Math.PI;                                    // local -X is the dial's side
  const [x0, x1] = [D.crownX[0], D.crownX[1]], tip = D.crownR, f = CROWN.floor;
  // rows as [height, r on the ridges, r in the grooves]
  const runs = [
    [[x0, 1.7, 1.7], [x0, 2.6, 2.6]],
    [[x0, 2.6, 2.6], [x0 + 0.16, 2.76, 2.65], [x0 + 0.32, 2.91, f]],
    [[x0 + 0.32, 2.91, f], [x0 + 0.38, tip, f], [x1 - 0.24, tip, f], [x1 - 0.17, tip - 0.02, f], [x1 - 0.1, tip - 0.08, f - 0.01], [x1 - 0.06, tip - 0.15, f - 0.03]],
    [[x1 - 0.06, tip - 0.15, f - 0.03], [x1, CROWN.cap + 0.05, CROWN.cap + 0.05]],
    [[x1, CROWN.cap + 0.05, CROWN.cap + 0.05], [x1 - 0.03, CROWN.cap, CROWN.cap], [x1 - 0.4, CROWN.cap - 0.01, CROWN.cap - 0.01]],
  ];
  const parts = runs.map((run, k) => gridGeo(run.length, nj, (i, j, o) => {
    const a = phase + (Math.floor(j / across.length) + across[j % across.length]) / FLUTES * TAU, r = mix(run[i][1], run[i][2], deep[j % across.length]);
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = run[i][0];
  }, null, { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = k === 0 ? 0.35 : k === 4 ? 0.25 : k === 3 ? (i ? 0.14 : 0.5) : 1 - 0.42 * deep[j % across.length] ** 2; } }));
  const dome = [];
  for (let i = 0; i <= 16; i++) { const r = (CROWN.cap - 0.02) * Math.cos(i / 16 * Math.PI / 2); dome.push([i === 16 ? 0 : r, domeAt(r)]); }
  parts.push(lathe([dome], { segs: 96, shade: r => 1 - 0.35 * smooth(CROWN.cap - 0.12, CROWN.cap, r) }), ...monogram());
  parts.push(lathe([[[1.95, 19.4], [1.95, x0 + 0.05]]], { segs: 48, shade: () => 0.4 }));       // the tube it screws down on
  return parts.map(g => { g.rotateY(Math.PI / 2); g.translate(0, 0, D.crownZ); return g; });
}

// ---------------------------------------------------------------------------------------------

function midCase() {
  const [z0, z1] = D.flankZ, R = CASE_R;
  // Soft shadow on the flank where it runs into a lug, into the guards' slopes, and behind the crown.
  const shade = (r, z, phi) => {
    const a = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi))), b = Math.min(a, Math.PI - a);
    let s = 0.5 + 0.5 * smooth(0.1, 1.6, Math.abs(b - LUG_MEETS) / DEG);
    if (a < 25 * DEG) {
      s *= 0.62 + 0.38 * smooth(17, 19.5, a / DEG);
      s *= 0.2 + 0.8 * smooth(RECESS - 0.4, RECESS + 0.3, Math.hypot(R * Math.sin(phi), z - D.crownZ));
    }
    return s;
  };
  const flank = [];
  for (let i = 0; i <= 12; i++) flank.push([R, mix(z0 + 0.05, z1 - 0.07, i / 12)]);
  const steel = [
    lathe([
      [[R - 0.07, z0], [R - 0.02, z0 + 0.015], ...flank, [R - 0.02, z1 - 0.02], [R - 0.08, z1]],
    ], { segs: 480, shade }),
    lathe([
      [[R - 0.08, z1], [R - 0.14, z1 + 0.02], [GAP_RING.r + 0.14, z1 + 0.13]],
      [[GAP_RING.r + 0.14, z1 + 0.13], [GAP_RING.r + 0.14, D.caseTop], [GAP_RING.r + 0.1, D.caseTop + 0.04], [GAP_RING.r, GAP_RING.z[0]]],
      [[GAP_RING.r, GAP_RING.z[0]], [GAP_RING.r, GAP_RING.z[1]]],
    ], { segs: 240, shade: (r, z) => (z < D.caseTop - 0.05 ? 0.42 : z > 6.8 ? 0.5 : 0.85) }),
  ];
  // The part under the flank is satin, turned, and runs down to the screwed back in one straight slope.
  const satin = [lathe([
    [[LOWER.r[0], 0], [LOWER.r[1], LOWER.z - 0.04]],
    [[LOWER.r[1], LOWER.z - 0.04], [LOWER.r[1] + 0.02, LOWER.z], [R - 0.07, z0]],
    [[HOLLOW, 0], [LOWER.r[0], 0]],
  ], { segs: 240, shade: (r, z) => (z <= 0.001 && r < LOWER.r[0] - 0.01 ? 0.5 : z > LOWER.z - 0.05 ? 0.55 : 0.95) })];
  // Inside: the wall of the hollow, and the ring that holds the movement. It is dark, and closes the view up to the dial.
  const inside = lathe([
    [[HOLLOW, 5.4], [HOLLOW, 0]],
    [[D.mvtR + 0.05, 1.5], [HOLLOW, 1.5]],
    [[D.mvtR + 0.05, 5.6], [D.mvtR + 0.05, 1.5]],
  ], { segs: 160 });
  return { steel, satin, inside };
}

export function buildCase({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const mid = midCase(), lug = lugs(), guard = guards(), wind = crown();
  // A STATED TRICK: a flat facet mirrors one spot of the room, so a whole lug top is either bright or dark. The room F.steel
  // mirrors is turned for the four lug tops alone, to the angle (found by trying many) that keeps all four bright in every view.
  const topSteel = F.steelAO.clone();
  topSteel.name = 'lug tops';
  topSteel.envMapRotation.set(-2.576, -1.463, 1.634);
  topSteel.envMapIntensity = 0.84;                  // [R] the tops are 200 of 255 on the maker's front picture

  const body = steelFor(F, renderer), edges = steelFor(F, renderer, true);
  const parts = [
    ['mid-case', [...mid.steel, ...lug.steel, ...guard.steel], body.mat],
    ['lug edges', lug.steep, edges.mat],
    ['lug tops', lug.tops, topSteel],
    ['case satin', [...mid.satin, ...lug.under, ...guard.under], M.brushedAO],
    ['movement holder', [mid.inside], M.dark],
    ['crown', wind, body.mat],
  ];
  let triangles = 0;
  for (const [name, list, mat] of parts) {
    const mesh = new THREE.Mesh(merge(list), mat);
    mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
    triangles += mesh.geometry.index.count / 3;
    group.add(mesh);
  }

  const must = (ok, what) => { if (!ok) report.warnings.push(`case: ${what}`); };
  must(Math.abs(2 * lug.reach - D.lugSpan) < 0.12, `the lugs span ${(2 * lug.reach).toFixed(2)}, not ${D.lugSpan}`);
  must(Math.abs(lug.low - D.lugLowZ) < 0.02, `the lugs reach down to ${lug.low.toFixed(2)}, not ${D.lugLowZ}`);
  must(CASE_R < D.caseR + 0.001 && CASE_R > GAP_RING.r, 'the flank, the gap ring and dims.js disagree');
  must(Math.abs(CROWN.dome + CROWN.relief - D.crownTip) < 0.05, 'the crown\'s S does not reach the measured tip');
  must(D.crownR < RECESS - 0.2, 'the crown rubs on its guards');
  must(triangles < 90000, `${triangles} triangles`);
  report.caseBuild = { triangles, meshes: parts.length };
  return { group, dispose() { topSteel.dispose(); body.dispose(); edges.dispose(); } };
}
