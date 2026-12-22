// Mid-case of the Sinn 903 Ti II Jubilaeum: a plain satin flank that runs without a seam into four lugs, the lugs' two
// polished faces, the polished cove below the flank, the screw-down crown with its raised S, the two pushers, the spring
// bars, and the dark walls that keep light out from behind the dial. Millimetres; +Z faces the viewer, 12 is +Y.
//
// The lugs were read off Sinn's own side render with a grid laid over it. That picture is in perspective: the
// near bezel edge and the far one put the camera's axis at z 8.4 and the lug tips (48.5 apart) put the camera 570 mm
// off, so a point at x is drawn 570 / (570 - x) too large about that axis; every height below is after that correction.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';

const T = 1 / BRUSH_TILE, INNER = D.lugGap / 2, ROOT = 7.8;   // the lug's outer edge leaves the flank's circle at |y| ROOT, by a tangent

// The lug's top is not level across. It leans outward by some 20 degrees and ends in a second, steeper
// polished facet before the satin begins (the side render shows both as bands, the front render shows the facet as the dark strip
// along the lug). dims.lugTop runs between the two edges. Heights by |y|:
const TOP_IN = [[10.6, 4.9], [15.6, 4.9], [16.6, 4.78], [17.85, 4.34], [18.63, 4.0], [19.6, 3.52], [20.6, 2.98], [21.58, 2.44], [22.56, 1.8], [23.54, 1.08], [24.25, 0.52]];   // at x = 11
const TOP_OUT = [[10.6, 4.9], [12.6, 4.78], [13.6, 4.62], [14.6, 4.42], [15.57, 4.1], [16.57, 3.68], [17.57, 3.27], [18.54, 2.85], [19.52, 2.4], [20.5, 1.93], [21.47, 1.42], [22.45, 0.88], [23.2, 0.5]];
const SATIN = [[10.6, 4.9], [11.7, 4.74], [12.9, 4.46], [13.6, 4.22], [14.6, 3.84], [15.57, 3.45], [16.57, 3.07], [17.54, 2.65], [18.5, 2.2], [19.5, 1.74], [20.5, 1.2], [21.45, 0.57], [22.4, -0.1], [22.8, -0.38]];
// The underside lies up to 0.8 below dims.lugUnder in the middle of the lug, and runs level by the tip.
const UNDER = [[10.6, 0], [11.7, -0.01], [12.6, -0.12], [13.6, -0.36], [14.6, -0.63], [15.6, -0.92], [16.6, -1.26], [17.5, -1.65], [18.5, -2.07], [19.5, -2.47], [20.47, -2.88], [21.44, -3.28], [22.1, -3.47], [22.8, -3.5]];
const TIP_UNDER = -3.5;
// The lug from above, x by |y|: the edge between its two polished faces, and the satin's. Read on all four
// lugs of Sinn's front render (and the satin's on the back render too), each picture scaled by its own lug tips, 48.5 apart. Against
// dims.lugOuterX the satin edge is up to 0.35 further out by the bezel and 0.1 further in at the tip.
const EDGE_TOP = [[ROOT, 18.25], [9.2, 17.6], [10.6, 16.93], [12, 16.25], [13, 15.78], [14.2, 15.29], [15.4, 14.85], [16.6, 14.51], [17.8, 14.21], [19, 13.98], [20.2, 13.78], [21.4, 13.6], [22.6, 13.42], [24.25, 13.2]];
const EDGE_OUT = [[ROOT, 18.25], [9.2, 17.66], [10.6, 17.08], [12.5, 16.35], [14.4, 15.74], [15.2, 15.47], [16, 15.23], [16.8, 15.02], [17.6, 14.85], [18.4, 14.67], [19.2, 14.53], [20, 14.42], [20.8, 14.3], [21.6, 14.21], [22.4, 14.14], [24.25, 14.02]];

const CROWN_R = D.crownR, TEETH = D.crownTeeth;
const TOOTH = 0.2;           // depth of a tooth, side render
const PUSHER_DEG = D.pusherDeg, CAP0 = D.pusherCap0, CAP1 = D.pusherCap1, STEM_R = D.pusherStemR;
const EDGE = 0.06;           // the bright broken edge round a lug's end face
const BACK_R = 19.3;         // the lugs reach in to here below the flank; the case back's edge stands at 19.15

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** A smooth line through [y, z] points, held level past its ends. */
function line(P) {
  const slope = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (y) => {
    if (y <= P[0][0]) return P[0][1];
    if (y >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0;
    while (y > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (y - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * slope[i + 1];
  };
}
const topIn = line(TOP_IN), topOut = line(TOP_OUT), satinTop = line(SATIN), under = line(UNDER);
const flankX = (y) => Math.sqrt(Math.max(0, D.bandR * D.bandR - y * y)), from = (f) => (y) => (y < ROOT ? flankX(y) : f(y));
const topX = from(line(EDGE_TOP)), footX = from(line(EDGE_OUT));

// ---------------------------------------------------------------- surfaces

/**
 * A surface through rows of points, P[i][j]. `toward(p)` says roughly which way it faces; normals come from the points
 * unless `normal(p)` gives them, `uv(p, i, j)` is in mm with u along the grain, `shade(p)` is a grey for the corners.
 */
function patch(P, toward, { uv = (p) => [p[1], p[0]], normal = null, shade = null } = {}) {
  const n = P.length, m = P[0].length, pos = [], nor = [], tex = [], col = [], idx = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const at = (i, j) => P[clamp(i, 0, n - 1)][clamp(j, 0, m - 1)];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = P[i][j], f = toward(p);
    let v = normal ? normal(p) : null;
    // where a row shrinks to a point there is nothing to measure: step along the rows until there is
    for (let k = i, d = i > n / 2 ? -1 : 1; !v && k >= 0 && k < n; k += d) {
      const c = cross(sub(at(k + 1, j), at(k - 1, j)), sub(at(k, j + 1), at(k, j - 1)));
      if (Math.hypot(...c) > 1e-5) v = c;
    }
    v = v || f;
    const l = (Math.hypot(...v) || 1) * (v[0] * f[0] + v[1] * f[1] + v[2] * f[2] < 0 ? -1 : 1), t = uv(p, i, j), s = shade ? shade(p) : 1;
    pos.push(...p); nor.push(v[0] / l, v[1] / l, v[2] / l); tex.push(t[0] * T, t[1] * T); col.push(s, s, s);
  }
  const face = (a, b, c) => {
    const A = pos.slice(3 * a, 3 * a + 3), x = cross(sub(pos.slice(3 * b, 3 * b + 3), A), sub(pos.slice(3 * c, 3 * c + 3), A));
    if (Math.hypot(...x) < 1e-9) return;
    let s = 0;
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) s += x[k] * nor[3 * q + k];
    if (s > 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; face(a, b, b + 1); face(a, b + 1, a + 1); }
  return geo(pos, nor, tex, col, idx);
}
function geo(pos, nor, tex, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** A flat face given as a convex loop of points, all with one normal. */
function flat(loop, n, uv, shade = 1) {
  const pos = [], nor = [], tex = [], col = [], idx = [];
  for (const p of loop) { const t = uv(p); pos.push(...p); nor.push(...n); tex.push(t[0] * T, t[1] * T); col.push(shade, shade, shade); }
  const [a, b, c] = loop, e = [0, 1, 2].map(k => b[k] - a[k]), f = [0, 1, 2].map(k => c[k] - a[k]);
  const way = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
  for (let i = 1; i < loop.length - 1; i++) if (way > 0) idx.push(0, i, i + 1); else idx.push(0, i + 1, i);
  return geo(pos, nor, tex, col, idx);
}
/** The same surface mirrored left to right (sx -1), top to bottom (sy -1), or both. The grain runs on across y = 0. */
function mirrored(g, sx, sy) {
  const o = g.clone(), uv = o.attributes.uv;
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sy < 0) for (let i = 0; i < uv.count; i++) uv.setX(i, -uv.getX(i));
  if (sx * sy < 0) { const ix = o.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return o;
}
/** A turned part with the vertex colours the shaded materials need. */
const turned = (runs, shade = () => 1, segs = 72) => lathe(runs, { segs, shade });

// ---------------------------------------------------------------- the body

/** One quarter of the body, x > 0 and y > 0. `crownSide` darkens the flank round the crown and the pusher. */
function quarter(crownSide) {
  const slant = (D.lugTipY - D.lugCornerY) / (footX(D.lugCornerY) - INNER), cut = EDGE * Math.hypot(1, slant);
  // where an edge x(y) runs into the end's slanted plane, the plane moved back by `back`
  const meets = (x, back) => { let a = 20, b = D.lugTipY; for (let i = 0; i < 40; i++) { const y = (a + b) / 2; if (y < D.lugTipY - back - slant * (x(y) - INNER)) a = y; else b = y; } return (a + b) / 2; };
  const yi1 = D.lugTipY - cut, yo1 = meets(topX, cut), yb1 = meets(footX, cut);
  const to = (y1) => (t) => mix(ROOT, y1, t), yi = to(yi1), yo = to(yo1), yb = to(yb1);   // one t for all three edges
  const innerX = (y) => Math.max(INNER, Math.sqrt(Math.max(0, 17.2 * 17.2 - y * y)));     // under the bezel the top ends short of the inside
  const ts = span(0, 1, 40), polished = [], satin = [], dark = [];

  // the two polished faces, and the thin bright edge along the gap between the lugs
  const I = ts.map(t => { const y = yi(t), x = innerX(y); return [x + (x > INNER ? 0 : EDGE), y, topIn(y)]; });
  const O = ts.map(t => [topX(yo(t)), yo(t), topOut(yo(t))]);
  const B = ts.map(t => [footX(yb(t)), yb(t), satinTop(yb(t))]);
  const across = (a, b, n) => span(0, 1, n).map(f => a.map((v, k) => mix(v, b[k], f)));
  polished.push(patch(I.map((p, i) => across(p, O[i], 6)), () => [0.2, 0.3, 1]));
  polished.push(patch(O.map((p, i) => across(p, B[i], 2)), () => [0.7, 0.3, 0.7]));
  const rim = ts.filter(t => yi(t) >= 15.9).map(yi);
  polished.push(patch(rim.map(y => [[INNER + EDGE, y, topIn(y)], [INNER, y, topIn(y) - EDGE]]), () => [-0.7, 0.2, 0.7]));

  // the satin skin, one sheet from 3 o'clock to the tip; its grain stays level all the way
  const skin = [...span(0, Math.asin(ROOT / D.bandR) / DEG, 20).slice(0, -1).map(a => ({ x: D.bandR * Math.cos(a * DEG), y: D.bandR * Math.sin(a * DEG), a: D.bandTop, b: 0 })),
    ...ts.map(t => { const y = yb(t); return { x: footX(y), y, a: satinTop(y), b: under(y) }; })];
  let run = 0;
  const along = skin.map((p, i) => (run += i ? Math.hypot(p.x - skin[i - 1].x, p.y - skin[i - 1].y) : 0));
  const planNormal = (p) => {
    const y = p[1];
    if (y < ROOT - 0.8) return [p[0], y, 0];
    const h = 0.45, a = Math.max(0, y - h), b = Math.min(y + h, yb1), s = (footX(b) - footX(a)) / (b - a);
    return [1, -s, 0];
  };
  const sPusher = D.bandR * PUSHER_DEG * DEG;
  const contact = (d, r, w) => (d < r ? 1 : Math.exp(-(((d - r) / w) ** 2)));
  const near = (s, z) => (crownSide ? 1 - 0.62 * contact(Math.hypot(s - sPusher, z - D.pusherZ), 1.6, 0.75) - 0.45 * contact(Math.hypot(s, z - D.crownZ), 2.6, 0.7) : 1);
  const skinRows = skin.map(p => span(0, 1, 12).map(f => [p.x, p.y, mix(p.a, p.b, f)]));
  const sAt = new Map(skinRows.map((r, i) => [r, along[i]]));
  const byPoint = new Map(); for (const r of skinRows) for (const p of r) byPoint.set(p, sAt.get(r));
  satin.push(patch(skinRows, (p) => [p[0], p[1] * 0.3, 0], { uv: (p, i) => [along[i], p[2]], normal: planNormal, shade: (p) => near(byPoint.get(p), p[2]) }));

  // inner face of the lug, and its underside from the case back's edge out; that grain lies aslant
  const foot = (y) => under(yb(clamp((y - ROOT) / (yi1 - ROOT), 0, 1)));
  satin.push(patch(rim.map(y => span(topIn(y) - EDGE, foot(y), 4).map(z => [INNER, y, z])), () => [-1, 0, 0], { uv: (p) => [p[1], p[2]], normal: () => [-1, 0, 0] }));
  const backX = (y) => Math.max(INNER, Math.sqrt(Math.max(0, BACK_R * BACK_R - y * y))), c = Math.cos(35 * DEG), s = Math.sin(35 * DEG);
  satin.push(patch(ts.map((t, i) => across([backX(yi(t)), yi(t), B[i] && under(yb(t))], [B[i][0], B[i][1], under(yb(t))], 5)), () => [0, 0, -1], { uv: (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c] }));
  const wall = ts.map(yi).filter(y => y < 15.95);
  dark.push(patch(wall.map(y => [[backX(y), y, foot(y)], [backX(y), y, 0.05]]), (p) => [-p[0], -p[1], 0]));

  // the upright end, cut at a slant, satin with a thin bright edge all round
  const k = Math.hypot(1, slant), n = [slant / k, 1 / k, 0], on = ([u, z]) => [INNER + u / k, D.lugTipY - slant * u / k, z];
  const last = ts.length - 1, body = [[INNER, yi1, topIn(yi1)], O[last], B[last], [B[last][0], B[last][1], TIP_UNDER], [INNER, yi1, TIP_UNDER]];
  let loop = body.map(p => [(p[0] - INNER) * k, p[2]]);
  const ccw = polyArea(loop) > 0;
  loop = ccw ? insetPoly(loop, EDGE) : insetPoly(loop.slice().reverse(), EDGE).reverse();
  const end = loop.map(on);
  satin.push(flat(end, n, (p) => [(p[0] - INNER) * k, p[2]]));
  const mid = [0, 1, 2].map(q => end.reduce((a, p) => a + p[q] / end.length, 0));
  body.forEach((p, i) => {
    const q = body[(i + 1) % body.length], a = end[i], b = end[(i + 1) % body.length], h = [0, 1, 2].map(e => (p[e] + q[e]) / 2 - mid[e]);
    polished.push(patch([[p, a], [q, b]], () => [h[0] / 2 + n[0], h[1] / 2 + n[1], h[2] / 2]));
  });
  return { polished, satin, dark };
}

function body(F, solid) {
  const all = { polished: [], satin: [], dark: [] };
  for (const sx of [1, -1]) {
    const q = quarter(sx > 0);
    for (const sy of [1, -1]) for (const key of Object.keys(all)) for (const g of q[key]) all[key].push(sx > 0 && sy > 0 ? g : mirrored(g, sx, sy));
  }
  const R = D.bandR - 0.005, a0 = Math.asin(10.9 / D.bandR), arc = Math.PI - 2 * a0;
  // the flank between the lugs, at 12 and at 6, and its top edge under the bezel
  for (const phi0 of [a0, a0 + Math.PI]) all.satin.push(lathe([[[R, 0], [R, D.bandTop - 0.01]]], { segs: 60, phi0, phiLen: arc, shade: () => 1 }));
  all.satin.push(turned([[[R, D.bandTop - 0.01], [19.4, D.bandTop - 0.01]]], () => 0.6, 180));
  // the polished cove: hollow, 0.14 deep, from the flank's foot in to where the case back begins
  const cove = span(0, 1, 8).map(t => { const b = 0.14 * 4 * t * (1 - t), l = Math.hypot(D.bandR - D.underR, D.underZ), nx = -D.underZ / l, nz = (D.bandR - D.underR) / l; return [mix(D.underR, D.bandR, t) - b * nx, mix(D.underZ, 0, t) + b * nz]; });
  all.polished.push(turned([cove], (r) => mix(0.55, 1, clamp((r - D.underR) / 0.5, 0, 1)), 240));
  // what keeps light out: a floor, a gap wall under the bezel, the top, a ceiling lip behind the dial's rim, the inside wall
  const IN = 17;
  all.dark.push(turned([
    [[IN, D.underZ + 0.02], [D.underR + 0.1, D.underZ + 0.02]],
    [[19.55, D.bandTop - 0.1], [19.55, D.bezelZ0 + 0.2]],
    [[19.5, D.bandTop - 0.04], [IN, D.bandTop - 0.04]],
    [[15.8, 5.52], [IN, 5.52]], [[IN, 5.6], [15.8, 5.6]], [[15.8, 5.6], [15.8, 5.52]],
    [[IN, 5.55], [IN, D.underZ]],
  ], () => 1, 120));
  return [solid(merge(all.satin), F.tiSatinAO, 'case satin'), solid(merge(all.polished), F.tiPolishedAO, 'case polished'), solid(merge(all.dark), F.dark, 'case inside')];
}

// The crown's S, drawn over Sinn's side render in mm about its middle, u away from the bezel and v towards 12 (emblem.js
// has the wordmark's pen stroke; this one is a drawn letter: its free ends widen inwards by a step and reach as far as its
// rounds). It is the same turned by half a turn. Returned as [towards 12, towards the crystal], the crown's own axes.
// Its two sides carry the same number of points, so that point i faces point n - 1 - i across the stroke.
function letterS() {
  const arc = (u, v, r, a, b) => span(a, b, 12).map(d => [u + r * Math.cos(d * DEG), v + r * Math.sin(d * DEG)]);
  const cut = (a, b, n) => span(0, 1, n).slice(1, -1).map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t)]);
  const C = [0.78, -0.29], E = [0.485, -0.65], end = [0.485, -1.475], a0 = [-1.06, 1.475], a1 = [-1.085, -0.835], a2 = [0.115, -0.835], a3 = [0.19, 0.325], a4 = [0.78, 0.325];
  const side = [a0, ...cut(a0, a1, 8), ...arc(-0.485, -0.835, 0.6, 180, 360), ...cut(a2, a3, 8), ...arc(0.485, 0.325, 0.295, 180, 0), ...cut(a4, C, 3), C, ...cut(C, E, 2), E, ...cut(E, end, 3), end];
  return [...side, ...side.map(([u, v]) => [-u, -v])].map(([u, v]) => [v, -u]);
}

// ---------------------------------------------------------------- crown (built along +Z, z being the distance from the axis)

function crown(F, solid) {
  const g = new THREE.Group(), pos = [], nor = [], tex = [], col = [], idx = [];
  g.name = 'crown';
  const R = CROWN_R, V = R - TOOTH, step = TAU / TEETH, zEnd = D.crownX1, zBack = 20.28;   // [R] zBack: the teeth's back ends, 45 degree cuts from here
  const quad = (p, shade, out, ns = null) => {      // flat, unless its corners bring normals of their own
    const e = [0, 1, 2].map(k => p[1][k] - p[0][k]), f = [0, 1, 2].map(k => p[2][k] - p[0][k]), o = pos.length / 3;
    let v = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...v), way = v[0] * out[0] + v[1] * out[1] + v[2] * out[2] < 0 ? -1 : 1;
    v = v.map(x => x / l * way);
    p.forEach((q, i) => { pos.push(...q); nor.push(...(ns ? ns[i] : v)); tex.push(q[2] * T, q[0] * T); col.push(shade[i], shade[i], shade[i]); });
    if (way > 0) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  };
  // the teeth's outline: low, straight flanked, with a round crest and a sharp valley; a valley stands towards the dial's side
  const outline = [], ROUND = 1.25, PER = 6, wave = (k) => { const t = 2 * k / PER - 1; return [t, V + TOOTH * (1 - Math.abs(t) ** ROUND)]; };
  for (let i = 0; i < TEETH; i++) for (let k = 0; k < PER; k++) { const [t, r] = wave(k); outline.push([Math.PI / 2 + (i + 0.5 + t / 2) * step, r]); }
  // the surface's direction at a sample, and leaning towards the crown's end by `up`
  const lean = (a, k, up) => { const [t, r] = wave(k), g = TOOTH * ROUND * Math.abs(t) ** (ROUND - 1) * Math.sign(t) * 2 / step / r, x = Math.cos(a) - Math.sin(a) * g, y = Math.sin(a) + Math.cos(a) * g, l = Math.hypot(x, y, up); return [x / l, y / l, up / l]; };
  const P = ([a, r], z) => [r * Math.cos(a), r * Math.sin(a), z], back = (r) => zBack + r - V, dim = (r) => mix(0.5, 1, (r - V) / TOOTH);
  const lip = insetPoly(outline.map(p => P(p, 0)), 0.09), n = outline.length;
  outline.forEach((p, i) => {
    const j = (i + 1) % n, q = outline[j], a = (p[0] + q[0]) / 2 + (j ? 0 : Math.PI), out = [Math.cos(a), Math.sin(a), 0], s = [dim(p[1]), dim(q[1])], k = i % PER, A = q[0] + (j ? 0 : TAU), n0 = lean(p[0], k, 0), n1 = lean(A, k + 1, 0), m0 = lean(p[0], k, 1), m1 = lean(A, k + 1, 1);
    quad([P(p, back(p[1])), P(q, back(q[1])), P(q, zEnd - 0.09), P(p, zEnd - 0.09)], [s[0], s[1], s[1], s[0]], out, [n0, n1, n1, n0]);
    quad([P(p, zEnd - 0.09), P(q, zEnd - 0.09), [...lip[j].slice(0, 2), zEnd], [...lip[i].slice(0, 2), zEnd]], [1, 1, 1, 1], [out[0], out[1], 1], [m0, m1, m1, m0]);
    const c = (e) => { const h = Math.hypot(lip[e][0], lip[e][1]); return [lip[e][0] / h * 2.55, lip[e][1] / h * 2.55, zEnd - 0.14]; };
    quad([[...lip[i].slice(0, 2), zEnd], [...lip[j].slice(0, 2), zEnd], c(j), c(i)], [0.16, 0.16, 0.05, 0.05], [0, 0, 1]);
    const inn = (o) => [2.3 * Math.cos(o[0]), 2.3 * Math.sin(o[0]), zBack - 0.02];
    quad([P(p, back(p[1])), P(q, back(q[1])), inn(q), inn(p)], [0.8, 0.8, 0.4, 0.4], [0, 0, -1]);
  });
  const teeth = geo(pos, nor, tex, col, idx);

  // the cap: a dome over a short upright edge; crownCapX is the top of the S, which stands 0.09 over it in the middle and 0.22 at its ends
  const top = D.crownCapX - 0.09, r1 = 2.55, z1 = zEnd + 0.03, sag = top - z1, ball = (r1 * r1 + sag * sag) / (2 * sag);
  const dome = (r) => top - ball + Math.sqrt(ball * ball - r * r);
  const poly = letterS(), seg = (x, y, a, b) => { const ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1); return Math.hypot(x - a[0] - t * ux, y - a[1] - t * uy); };
  const clear = (x, y) => poly.reduce((d, p, i) => Math.min(d, seg(x, y, p, poly[(i + 1) % poly.length])), 9);
  const cap = lathe([[[2.575, zEnd - 0.2], [2.575, zEnd - 0.02]], [[2.575, zEnd - 0.02], [r1, z1]], span(r1, 0, 34).map(r => [r, dome(r)])],
    { segs: 120, shade: (r, z, phi) => mix(0.3, 1, clamp(clear(r * Math.cos(phi), r * Math.sin(phi)) / 0.2, 0, 1)) });
  // the S: nearly flat on top and satin, so that it stands off the mirror under it; a broad polished bevel and a wall
  const big = 8, crest = (x, y) => D.crownCapX - big + Math.sqrt(big * big - x * x - y * y);
  const lay = (p, h) => [p[0], p[1], dome(Math.hypot(p[0], p[1])) + h], face = insetPoly(poly, 0.12), S = [], on = (p, down) => [p[0], p[1], crest(p[0], p[1]) - down];
  const sTop = patch(face.slice(0, face.length / 2).map((p, i) => { const q = face[face.length - 1 - i]; return [0, 0.5, 1].map(f => on([mix(p[0], q[0], f), mix(p[1], q[1], f)], 0)); }), () => [0, 0, 1],
    { normal: (p) => [p[0], p[1], Math.sqrt(big * big - p[0] * p[0] - p[1] * p[1])], uv: (p) => [p[0], p[1]] });
  poly.forEach((p, i) => {
    const j = (i + 1) % poly.length, q = poly[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], uv = (v) => [v[0], v[1]];
    S.push(flat([lay(p, -0.03), lay(q, -0.03), on(q, 0.08), on(p, 0.08)], [n[0], n[1], 0], uv, 0.4), flat([on(p, 0.08), on(q, 0.08), on(face[j], 0), on(face[i], 0)], [n[0] * 0.555, n[1] * 0.555, 0.832], uv));
  });
  const neck = turned([[[2.0, 19.5], [2.0, zBack]]], () => 0.45, 48);
  g.add(solid(merge([teeth, cap, ...S, neck]), F.tiPolishedAO, 'crown'), solid(sTop, F.tiSatinAO, 'crown S'));
  // local +Z points along the watch's +X and local +Y to the crystal, so the S is upright with the dial up, as in Sinn's side render
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  g.position.set(0, 0, D.crownZ);
  return g;
}

// ---------------------------------------------------------------- pushers (built the same way)

function pusher(F, solid, sign) {
  const frame = new THREE.Group(), cap = new THREE.Group(), a = sign * PUSHER_DEG * DEG;
  frame.name = sign > 0 ? 'pusher start' : 'pusher reset'; cap.name = `${frame.name} cap`;
  const R = D.pusherCapR, z0 = CAP0, z1 = CAP1, c = 0.1;
  cap.add(solid(turned([
    [[STEM_R, 19.0], [STEM_R, z0 - 0.9], [STEM_R, z0 + 0.12]],
    [[STEM_R, z0 + 0.12], [R - 0.14, z0]], [[R - 0.14, z0], [R, z0 + 0.14]], [[R, z0 + 0.14], [R, z1 - c]],
    [[R, z1 - c], [R - c, z1]], span(R - c, 0, 12).map(r => [r, z1 + 0.014 * (1 - (r / (R - c)) ** 2)]),
  ], (r, z) => (z > z0 + 0.13 || r > STEM_R + 0.01 ? (z < z0 + 0.13 ? 0.55 : 1) : mix(0.45, 0.95, clamp((z0 - z) / 0.6, 0, 1)))), F.tiPolishedAO, cap.name));
  // the small rim it slides in
  frame.add(cap, solid(turned([[[1.8, 19.2], [1.8, 20.24]], [[1.8, 20.24], [1.72, 20.32]], [[1.72, 20.32], [STEM_R + 0.05, 20.32]], [[STEM_R + 0.05, 20.32], [STEM_R + 0.05, 19.9]]],
    (r) => (r > 1.75 ? 0.8 : 0.45)), F.tiPolishedAO, `${frame.name} rim`));
  frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(a), Math.sin(a), 0)));
  frame.position.set(0, 0, D.pusherZ);
  return { frame, cap, at: 0, to: 0 };
}

// ---------------------------------------------------------------- the whole

export function buildCase({ F, chrono, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const solid = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  group.add(...body(F, solid), crown(F, solid));

  const bar = turned([[[D.barR, -INNER - 0.15], [D.barR, INNER + 0.15]]], () => 1, 32);
  bar.rotateY(Math.PI / 2);
  for (const s of [1, -1]) { const o = solid(bar, F.tiPolishedAO, 'spring bar'); o.position.set(0, s * D.barY, D.barZ); group.add(o); }

  const pushers = [pusher(F, solid, 1), pusher(F, solid, -1)];
  const press = pushers.map((p, i) => {
    group.add(p.frame);
    const move = (to) => { p.to = to; if (frozen) { p.at = to; p.cap.position.z = -to * D.pusherTravel; } };
    return { object: p.cap, down() { move(1); if (i) chrono.reset(); else chrono.startStop(); }, up() { move(0); } };
  });
  const tick = (date, dt) => {
    if (frozen) return;
    for (const p of pushers) if (p.at !== p.to) { const d = dt / 0.06; p.at = p.to > p.at ? Math.min(p.to, p.at + d) : Math.max(p.to, p.at - d); p.cap.position.z = -p.at * D.pusherTravel; }
  };

  let triangles = 0;
  group.traverse(o => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  const box = new THREE.Box3().setFromObject(group), warn = (ok, text) => { if (!ok && report) report.warnings.push(`case: ${text}`); };
  warn(triangles <= 70000, `${triangles} triangles, over 70,000`);
  warn(Math.abs(box.max.y - D.lugTipY) < 0.05 && Math.abs(box.min.y + D.lugTipY) < 0.05, `the lug tips are at y ${box.max.y.toFixed(2)}`);
  warn(Math.abs(box.max.x - D.crownCapX) < 0.06, `the crown reaches x ${box.max.x.toFixed(2)}, not ${D.crownCapX}`);
  if (report) report.case = { triangles, teeth: TEETH };
  return { group, press, tick };
}
