// The end links: polished, lying on the lugs' own slope, each with a fixed centre bar (band.js: centre[0]) in its cut-out.
// Drawn for 12 o'clock; 6 o'clock is the same with y negated.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly } from '../../kit/geo.js';
import { mesher } from './solids.js';
import { D, topZ } from './dims.js';
import { BAND, solveBand, profiles } from './band.js';

const HALF = D.lugInX - 0.05, Y0 = 19.55, Y1 = D.lugTipY - 0.045;   // [R]
const CUT_X = 5.3, CUT_Y = 21.05;                                    // [R] the cut-out for the centre bar
const UNDER = 0.03, EDGE = 0.07, ROLL = 0.04;                        // [E] depth under the lug's fall; polished break; half the crease's roll
const FOOT = [[Y0, -1.05], [20.0, -1.38], [20.5, -1.58], [D.lugFootY, -1.66]], HEEL = 0.36;   // [E] underside, just inside the lug's
const BAR_EDGE = 0.115, BAR_BOW = 2.5 * Math.PI / 180;               // [E] the centre bar's rounded long edges and the lean of its normals: bracelet.js's EDGE and BOW
const te = (y) => topZ(y) - UNDER;

/** B, face: as in bracelet.js. */
export function endLinks(add, { B = BAND, face = 'polishedAO' } = {}) {
  const bar = profiles(solveBand(), B).centre[0];
  for (const sy of [1, -1]) { const m = mesher(); m.set(new THREE.Matrix4(), [0.31 * sy, 0.2]); link(m, sy, bar, face); for (const [k, g] of Object.entries(m.geometries())) add(k, g); }
}

function link(m, sy, bar, face) {
  const at = (x, y, z, s = 1) => [x, sy * y, z, s], to = (x, y, z) => [x, sy * y, z], P = 'polishedAO';
  const a = D.creaseY - ROLL, b = D.creaseY + ROLL;
  // The outline seen from the front, anticlockwise, and the same drawn in by the break.
  const loop = [[-HALF, Y0], [HALF, Y0], [HALF, a], [HALF, b], [HALF, Y1], [CUT_X, Y1], [CUT_X, CUT_Y], [-CUT_X, CUT_Y], [-CUT_X, Y1], [-HALF, Y1], [-HALF, b], [-HALF, a]];
  const inn = insetPoly(loop, EDGE), hi = ([x, y]) => at(x, y, te(y)), lo = ([x, y]) => at(x, y, te(y) - EDGE);
  m.poly(face, [0, 1, 2, 11].map(i => hi(inn[i])), [0, 0, 1]);
  m.strip(P, [hi(inn[11]), hi(inn[2])], [hi(inn[10]), hi(inn[3])], to(0, 0.4, 1));
  m.poly(face, [3, 4, 5, 6, 7, 8, 9, 10].map(i => hi(inn[i])), to(0, Math.sin(D.fall), Math.cos(D.fall)));
  loop.forEach((p, i) => {
    const j = (i + 1) % loop.length, q = loop[j], n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n);
    m.strip(P, [hi(inn[i]), hi(inn[j])], [lo(p), lo(q)], to(n[0] / l, n[1] / l, 1));
  });
  // Sides. shade: shut in near the top of a joint, open towards the wrist.
  const shade = (z) => 0.25 + 0.45 * Math.min(1, Math.max(0, (0.8 - z) / 2)), w = (x, y, z) => at(x, y, z, shade(z));
  const heel = [[Y1, HEEL], [D.lugFootY, FOOT[3][1]]];
  for (const s of [-1, 1]) {
    m.poly(P, [[Y0, te(Y0) - EDGE], [a, te(a) - EDGE], [b, te(b) - EDGE], [Y1, te(Y1) - EDGE], ...heel, ...FOOT.slice(0, 3).reverse()].map(([y, z]) => w(s * HALF, y, z)), [s, 0, 0]);
    const cz = heel[1][1] + (HEEL - heel[1][1]) * (CUT_Y - D.lugFootY) / (Y1 - D.lugFootY);
    m.poly(P, [[CUT_Y, te(CUT_Y) - EDGE], [Y1, te(Y1) - EDGE], [Y1, HEEL], [CUT_Y, cz]].map(([y, z]) => w(s * CUT_X, y, z)), [-s, 0, 0]);
    const leg = [s * CUT_X, s * HALF];
    m.poly(P, [[Y1, te(Y1) - EDGE], [Y1, HEEL]].flatMap(([y, z], i) => (i ? [...leg].reverse() : leg).map(x => at(x, y, z, 0.7))), to(0, 1, 0));
    m.poly('brushedAO', heel.flatMap(([y, z], i) => (i ? [...leg].reverse() : leg).map(x => at(x, y, z, 0.7))), to(0, 0.72, -0.7));
    // Dark behind the hairlines: beside the centre bar, and across the joint between the lug's end and the first outer bar.
    m.poly('shadow', [[5.0, 21.0, 1.2], [5.45, 21.0, 1.2], [5.45, 23.3, -0.75], [5.0, 23.3, -0.75]].map(([x, y, z]) => at(s * x, y, z)), to(0, 0.6, 0.8));
    const slab = [[22.46, -0.1], [23.22, 0], [22.73, -0.58], [21.71, -0.87]];
    slab.forEach((p, i) => { const q = slab[(i + 1) % 4]; m.poly('shadow', [[5.35, p], [10.55, p], [10.55, q], [5.35, q]].map(([x, r]) => at(s * x, ...r)), to(0, p[1] - q[1], q[0] - p[0]).map((v, k) => (k === 1 ? -v : v))); });
    m.poly('shadow', slab.map(r => at(s * 10.55, ...r)), [s, 0, 0]);
  }
  // Behind the bar's head: a bright ledge a little way down, then the dark wall. In front, the wall behind the strip.
  const z0 = te(CUT_Y) - EDGE, X = CUT_X, across = (y0, z0_, y1, z1, s, out, name = P) => m.poly(name, [at(-X, y0, z0_, s), at(X, y0, z0_, s), at(X, y1, z1, s), at(-X, y1, z1, s)], out);
  across(CUT_Y, z0, CUT_Y, z0 - 0.14, 0.4, to(0, 1, 0));
  across(CUT_Y, z0 - 0.14, CUT_Y + 0.09, z0 - 0.2, 1, to(0, 0.5, 1));
  across(CUT_Y + 0.09, z0 - 0.2, CUT_Y, FOOT[3][1], 1, to(0, 1, 0), 'shadow');
  m.poly(P, [at(-HALF, Y0, te(Y0) - EDGE, 0.2), at(HALF, Y0, te(Y0) - EDGE, 0.2), at(HALF, Y0, FOOT[0][1], 0.3), at(-HALF, Y0, FOOT[0][1], 0.3)], to(0, -1, 0));
  const under = [...FOOT, [CUT_Y, FOOT[3][1]]];
  m.strip('brushedAO', under.map(([y, z]) => at(-HALF, y, z, 0.7)), under.map(([y, z]) => at(HALF, y, z, 0.7)), to(0, -0.3, -1));

  // The fixed centre bar: its side view pushed across the band, made as bracelet.js makes the other centre bars.
  const poly = [...bar.poly], area = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area < 0) poly.reverse();
  const n = poly.length, nor = poly.map((_, i) => { const p = poly[(i + n - 1) % n], q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  const B = BAND.centreHalf, flat = B - BAR_EDGE, nx = 6, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = poly[i], q = poly[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6) continue;
    const e = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], foot = l > 1 && e[0] < 0 && e[1] < 0, end = l > 0.6 && !foot && Math.abs(e[1]) < 0.7, c = e[1] > 0.3 && !end ? 1 : 0.5;
    // smooth round the top and the corners, flat on the ends and the foot
    const nr = (k) => (!end && !foot && nor[k][0] * e[0] + nor[k][1] * e[1] > 0.86 ? nor[k] : e), a0 = nr(i), a1 = nr(j), bow = end || foot ? 0 : Math.sin(BAR_BOW);
    for (let k = 0; k < nx; k++) {
      const [x0, x1] = [k, k + 1].map(v => -flat + 2 * flat * v / nx);
      m.face(foot ? 'brushedAO' : !end && l > 0.3 ? face : P, [at(x0, ...p, c), at(x1, ...p, c), at(x1, ...q, c), at(x0, ...q, c)], [to(bow * x0 / flat, ...a0), to(bow * x1 / flat, ...a0), to(bow * x1 / flat, ...a1), to(bow * x0 / flat, ...a1)]);
    }
    const F = [0, 30, 60, 90].map(v => v * Math.PI / 180), pt = (o, v, f) => { const d = BAR_EDGE * (1 - Math.cos(f)); return [flat + BAR_EDGE * Math.sin(f), o[0] - v[0] * d, o[1] - v[1] * d]; };
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const cs = [[p, i, a0, F[k]], [p, i, a0, F[k + 1]], [q, j, a1, F[k + 1]], [q, j, a1, F[k]]];
      m.face(P, cs.map(([o, w, , f]) => { const v = pt(o, nor[w], f); return at(s * v[0], v[1], v[2], c * (1 - 0.35 * Math.sin(f))); }), cs.map(([, , v, f]) => unit(to(s * Math.sin(f), v[0] * Math.cos(f), v[1] * Math.cos(f)))));
    }
  }
  for (const s of [-1, 1]) m.poly(P, poly.map((o, i) => at(s * B, o[0] - nor[i][0] * BAR_EDGE, o[1] - nor[i][1] * BAR_EDGE, 0.3)), [s, 0, 0]);
}
