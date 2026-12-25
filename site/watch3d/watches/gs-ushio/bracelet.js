// The Ushio's titanium bracelet: both end links and the seven links of each half, up to pin 7. The clasp takes over there
// (clasp.js). Where the pins and rows lie comes from band.js; the smooth line the whole band follows is kit/knuckle.js's.
//
// How the outside is one smooth sheet: every bar is drawn in the band's own coordinates, s along the line through the pins
// and h outward from it, and bandSkin() bends that onto the wrist. All tops lie at h = UP, so they follow one curve at any
// joint. Only the ends of the bars are shaped: the end towards the clasp rolls over in a wide round, the next bar starts
// right against it, and both slope away from the tip where they meet, which gives the flank its six-sided outline.
// TRICK: each link is ground for its own two joints; a real bracelet's links are all alike.
//
// The half at 12 o'clock is built, the one at 6 is the same metal turned half a turn about Z. No canvas and no material is
// read here: the loop check runs this file in node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { normals2, polyGap, smooth } from '../../kit/link.js';
import { bandLine, checkBand } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, endOuterTop, endTop, lugUnder } from './dims.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, N = B.segments, q = Math.PI / 2;
// NOT IN DIMS: the pins do not lie in the middle of the thickness. On the side-on picture the outer face is 1.8 over the
// first link's pin and the inner one 1.25 under it; on 6 and 7 the split is the same. The total stays band.js's 2.9.
export const UP = 1.7, DOWN = B.thickness - UP;
export const RAISED = 0.09;       // [R] the center row stands a little proud: on the side-on picture its edge shows outside the outer bars
export const EDGE = 0.32;         // [R] the polished edge along a flank's top: 0.37 seen from in front, 0.25 from the side
const EDGE_END = 0.06, EDGE_UNDER = 0.14;   // [R] round the flank's ends it is a thin crisp line; [E] under it
export const SEAM = 0.13;         // [E] two bars of a row stand this far apart at their tips; on the low picture they touch
const CROWN = 8 * Math.PI / 180;  // [E] how much rounder than the band a link's top looks to the light, at each end
const HAIR = 0.08;                // [E] radius of an edge beside a hairline
const LINE = 0.06;                // [R] the cut lines on the links, 1.5 px at 23.6 px/mm
const LINE_END = 0.18;            // [R] on the end link they are wider grooves, 4.7 px
/**
 * The bars' ends, [s from the link's own pin (p: from the next pin), h, corner radius]. NOT IN DIMS: read off links 1, 2, 6
 * and 7 of the side-on picture, turned into the link's own frame; the centre bar's off the back photograph.
 */
export const SHAPE = {
  lug: { top: [-1.4, UP, 0.42, 10], tip: [-1.47, -0.4, 0.5], under: [-0.65, -DOWN, 0.55] },
  clasp: { top: [6.48, UP, 1.2, 16], tip: [6.75, -0.25, 0.55], under: [5.2, -DOWN, 0.55] },
  centreLug: { top: [2.2, UP + RAISED, 0.36], under: [2.13, -DOWN, 0.25] },
  tongue: { under: [-1.1, -DOWN, 0.5], slope: [0.6, -0.95, 0.6], tip: [2.07, -0.15, 0.55], top: [1.8, UP + RAISED, 1.2, 14] },   // from the next pin
  hole: [0.6, 0.46],              // [R] radius of the pin hole on the first link and on the others: 1.22 and 0.92 across
  holed: [0, 3, 4, 5, 6],         // [R] links 1, 4, 5, 6 and 7 of both halves, on both flanks
};

// ---- the band's own coordinates ------------------------------------------------------------------------------------------

/**
 * The band as a sheet: skin(s, h) is the point [y, z] of the 12 o'clock half at s along the pin line from pin 0 and h
 * outward from it. Before pin 0 it runs straight on under the end link; past pin 7 (s = 58.1) it eases onto the clasp's arc
 * within 4 mm, so a clasp whose top lies at h = UP runs on from the last link without a step.
 */
export function bandSkin(S = solveBand()) {
  const { L, head } = S, sN = N * P, k = head.arc / B.head;
  const Lk = { ...L, headHeading: -Math.PI + B.headBend, turns: [...L.turns.slice(0, N - 1), -S.turnEnd] };   // the head is an arc, not the level chord
  const turn0 = B.heading0 - B.turnEnd, line = bandLine(Lk, turn0), start = line(0), end = line(N), EASE = 4;
  const arc = (t) => { const a = head(t / k), n = [-Math.sin(a.th), Math.cos(a.th)]; return { P: a.p, N: n }; }, to = arc(EASE);
  const at = (s) => {
    if (s < 0) return { P: [start.P[0] + s * start.N[1], start.P[1] - s * start.N[0]], N: start.N };
    if (s <= sN) return line(s / P);
    if (s >= sN + EASE) return arc(s - sN);
    const t = (s - sN) / EASE, t2 = t * t, t3 = t2 * t, f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2], d = [6 * t2 - 6 * t, 3 * t2 - 4 * t + 1, 6 * t - 6 * t2, 3 * t2 - 2 * t];
    const a = [end.N[1], -end.N[0]], b = [to.N[1], -to.N[0]], mix = (w, i) => w[0] * end.P[i] + w[1] * EASE * a[i] + w[2] * to.P[i] + w[3] * EASE * b[i];
    const D1 = [mix(d, 0), mix(d, 1)], l = Math.hypot(...D1);
    return { P: [mix(f, 0), mix(f, 1)], N: [-D1[1] / l, D1[0] / l] };
  };
  const skin = (s, h = 0) => { const c = at(s); return [c.P[0] + h * c.N[0], c.P[1] + h * c.N[1]]; };
  return Object.assign(skin, { Lk, turn0, along: (s) => { const n = at(s).N; return [n[1], -n[0]]; } });
}

/** A closed outline from corners [y, z, radius, steps] and plain points [y, z]: each corner rounded, with one more point
 *  just outside each end of its arc, so that the flats beside it stay flat in the light. The point count depends only on the list.
 *  out.round[i]: [radius, first, last] of the arc point i lies on, with the arc's own first and last points; null on a flat. */
export function outline(pts) {
  const n = pts.length, out = [];
  out.round = [];
  pts.forEach((p, i) => {
    const r = p[2] || 0, steps = p[3] || Math.max(3, Math.round(3 + r * 6));
    if (!r) { out.push([p[0], p[1]]); out.round.push(null); return; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2, d = Math.min(r / Math.tan(half), la * 0.9, lb * 0.9), rr = d * Math.tan(half);
    const ml = Math.hypot(ax + bx, ay + by), cx = p[0] + (ax + bx) / ml * rr / Math.sin(half), cy = p[1] + (ay + by) / ml * rr / Math.sin(half);
    const s0 = Math.atan2(p[1] + ay * d - cy, p[0] + ax * d - cx);
    let da = Math.atan2(p[1] + by * d - cy, p[0] + bx * d - cx) - s0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const near = (w) => Math.min(0.04, w * 0.05);
    const arc = [rr, out.length + 1, out.length + 1 + steps];
    out.push([p[0] + ax * (d + near(la)), p[1] + ay * (d + near(la))]);
    for (let k = 0; k <= steps; k++) { const t = s0 + da * k / steps; out.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); }
    out.push([p[0] + bx * (d + near(lb)), p[1] + by * (d + near(lb))]);
    out.round.push(null, ...Array.from({ length: steps + 1 }, () => arc), null);
  });
  return out;
}

const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

/** The side outlines of link k's bars, in the 12 o'clock half's own [y, z]. */
export function barOutlines(skin, k) {
  const s0 = k * P, { lug, clasp, centreLug, tongue } = SHAPE, put = ([s, h, r, n]) => [...skin(s0 + s, h), r, n], next = ([s, h, r, n]) => put([P + s, h, r, n]);
  const run = (a, b, h) => range(a, b, 0.65).map((s) => skin(s0 + s, h));
  return {
    outer: outline([put(lug.under), ...run(lug.under[0] + 0.7, clasp.under[0] - 0.7, -DOWN), put(clasp.under), put(clasp.tip), put(clasp.top),
      ...run(clasp.top[0] - 1, lug.top[0] + 0.8, UP), put(lug.top), put(lug.tip)]),
    centre: outline([put(centreLug.top), put(centreLug.under), ...run(centreLug.under[0] + 0.6, P + tongue.under[0] - 0.7, -DOWN), next(tongue.under), next(tongue.slope), next(tongue.tip), next(tongue.top),
      ...run(P + tongue.top[0] - 1, centreLug.top[0] + 0.7, UP + RAISED)]),
  };
}

// ---- geometry -------------------------------------------------------------------------------------------------------------

export const bins = () => ({ satin: [], roll: [], mirror: [], dark: [] });

function geometry(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  for (const [name, list, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w));
  g.setIndex(idx);
  return g;
}

/** The points that idx uses, and no others, as a geometry of their own. */
function part(pos, nor, uv, col, idx) {
  const used = [...new Set(idx)], to = new Map(used.map((v, i) => [v, i])), take = (a, m) => used.flatMap((v) => a.slice(v * m, v * m + m));
  return geometry(take(pos, 3), take(nor, 3), take(uv, 2), take(col, 3), idx.map((v) => to.get(v)));
}

/** Triangles (a flat list of corners [x, y, z]) with flat faces; the grain runs along Y, also on a face that looks sideways. */
export function tris(list, grey = 1) {
  const pos = [], nor = [], uv = [], col = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < list.length; i += 3) {
    a.set(...list[i]); b.set(...list[i + 1]).sub(a); c.set(...list[i + 2]).sub(a); b.cross(c).normalize();
    for (let k = 0; k < 3; k++) { const p = list[i + k]; pos.push(...p); nor.push(b.x, b.y, b.z); uv.push(p[1] / BRUSH_TILE, p[Math.abs(b.x) > 0.7 ? 2 : 0] / BRUSH_TILE); col.push(grey, grey, grey); }
  }
  return geometry(pos, nor, uv, col, Array.from({ length: list.length }, (_, i) => i));
}

/** A convex outline of [y, z] pushed from x0 to x1: the dark things behind the seams. */
export function prism(poly, x0, x1, grey = 1) {
  const o = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [], v = (x, p) => [x, p[0], p[1]];
  o.forEach((a, i) => { const b = o[(i + 1) % o.length]; t.push(v(x0, a), v(x1, b), v(x1, a), v(x0, a), v(x0, b), v(x1, b)); });
  for (let i = 1; i < o.length - 1; i++) t.push(v(x1, o[0]), v(x1, o[i]), v(x1, o[i + 1]), v(x0, o[0]), v(x0, o[i + 1]), v(x0, o[i]));
  return tris(t, grey);
}
const mirrorX = (poly, x0, x1, grey) => [prism(poly, x0, x1, grey), prism(poly, -x1, -x0, grey)];

/** A closed wall between two lines `lo` and `hi` of [y, z], pushed from x0 to x1 and mirrored: one piece, with no faces inside it. */
function wall(lo, hi, x0, x1) {
  const n = lo.length - 1, v = (x, p) => [x, p[0], p[1]], quad = (t, a, b, c, d) => t.push(a, b, c, a, c, d), out = [];
  const cw = polyArea([lo[0], lo[n], hi[n], hi[0]]) < 0;
  for (const [a, b] of [[x0, x1], [-x1, -x0]]) {
    const t = [], face = (p, r, u, w) => (cw ? quad(t, w, u, r, p) : quad(t, p, r, u, w));
    for (let i = 0; i < n; i++) {
      face(v(b, lo[i]), v(b, lo[i + 1]), v(b, hi[i + 1]), v(b, hi[i])); face(v(a, hi[i]), v(a, hi[i + 1]), v(a, lo[i + 1]), v(a, lo[i]));
      face(v(a, lo[i]), v(a, lo[i + 1]), v(b, lo[i + 1]), v(b, lo[i])); face(v(b, hi[i]), v(b, hi[i + 1]), v(a, hi[i + 1]), v(a, hi[i]));
    }
    face(v(a, lo[n]), v(a, hi[n]), v(b, hi[n]), v(b, lo[n])); face(v(b, lo[0]), v(b, hi[0]), v(a, hi[0]), v(a, lo[0]));
    out.push(tris(t));
  }
  return out;
}

/** A rod along X. */
function rod(r, x0, x1, [y, z], grey = 1, segs = 28) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, segs).rotateZ(q).translate((x0 + x1) / 2, y, z), n = g.attributes.position.count, p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < n; i++) uv.setXY(i, p.getX(i) / BRUSH_TILE, Math.atan2(p.getZ(i) - z, p.getY(i) - y) * r / BRUSH_TILE);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  return g;
}

/**
 * A flank's polished edge at every point of the outline. Along the top it is a quarter round of radius EDGE that runs straight
 * on, and the roll at the bar's end cuts across it: `cut` holds, for a point on that roll, the top's normal and the angle at
 * which the edge comes out of the roll, so the two meet in a crease and no corner is a ball that catches a lamp. Everywhere
 * else the edge is round with radius r: a thin line at the ends, a little wider on the wrist side.
 */
export function flankEdge(prof, nor, round) {
  const wide = (up) => (up > 0.5 ? EDGE : up < -0.93 ? EDGE_UNDER : EDGE_END);
  return prof.map((p, i) => {
    if (!round[i]) return { r: wide(nor[i][1]) };
    const [R, i0, i1] = round[i], from = nor[i0 - 1], to = nor[i1 + 1], top = from[1] > 0.5 ? [from, prof[i0]] : to[1] > 0.5 ? [to, prof[i1]] : null;
    if (top) {
      const [n, o] = top, deep = (o[0] - p[0]) * n[0] + (o[1] - p[1]) * n[1];
      return deep < EDGE * 0.995 ? { r: EDGE, cut: { n, phi: Math.acos(1 - Math.max(0, deep) / EDGE) } } : { r: Math.min(EDGE_END, 0.012 + (deep - EDGE) * 0.4) };
    }
    const reach = (n) => (R - Math.min(R - 0.02, wide(n[1]))) / Math.max(0.02, n[0] * nor[i][0] + n[1] * nor[i][1]);
    return { r: Math.max(0.03, R - Math.min(reach(from), reach(to))) };
  });
}

/**
 * One bar: `prof`, a closed outline of [y, z] running from the lug over the wrist side, pushed from x = xa(y) to xb(y). Its
 * two long edges are rounded by a and b, each a radius or, for a flank, 'flank': a polished edge that changes its width, round
 * a dead flat satin face (`round`: the outline's own list of arcs). All normals are worked out, not blended. grey[i]: light left at point i. grain: [y, z, u], the
 * brushing's distance along the band at a point of the top, so that it runs on from link to link. lean: dx/dy of a flank.
 */
export function bar(out, prof, grey, xa, xb, { a, b, nTop = 3, grain, lean = 0, round }) {
  const n = prof.length, nor = normals2(prof), len = [0], at = (i) => (i + n) % n, F = 5;
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(prof[at(i)][0] - prof[i - 1][0], prof[at(i)][1] - prof[i - 1][1]));
  let ref = 0, best = Infinity;
  prof.forEach((p, i) => { const d = Math.hypot(p[0] - grain[0], p[1] - grain[1]); if (d < best) { best = d; ref = i; } });
  const u0 = grain[2] - (prof[ref][0] - grain[0]), U = (i) => (u0 + len[ref] - len[i]) / BRUSH_TILE;      // over the top the outline runs against Y
  const S = [[a, -1, xa], [b, 1, xb]].map(([e, dir, X]) => {
    const w = e === 'flank' ? flankEdge(prof, nor, round) : prof.map(() => ({ r: e }));
    const dr = w.map((v, i) => { const o = w[at(i - 1)], u = w[at(i + 1)]; return v.cut || o.cut || u.cut ? 0 : (u.r - o.r) / Math.max(1e-6, len[at(i - 1) + 1] - len[at(i - 1)] + len[i + 1] - len[i]); });
    return { e, dir, X, w, dr, n: e === 'flank' ? F : 2 };
  });
  // [R] The brushing stops where a bar rolls over at its ends: the maker's pictures show a polished strip there, black on the
  // side that looks to 6 and white on the side that looks to 12. rolls[i]: the outline from point i to the next is such a strip.
  const rolls = prof.map((_, i) => !!round && !!(round[i] || round[at(i + 1)]) && Math.min(nor[i][1], nor[at(i + 1)][1]) > -0.1);
  // [R] On the front pictures every link runs from light to dark along its own length: its top is ground rounder than this smooth
  // band's. The shape stays the band's; only the light sees the rounder top, CROWN more at each end.
  const tops = prof.flatMap((p, i) => (nor[i][1] > 0.5 && !(round && round[i]) ? [p[0]] : [])), mid = (Math.min(...tops) + Math.max(...tops)) / 2, reach = (Math.max(...tops) - Math.min(...tops)) / 2 || 1;
  const crowned = (i) => { if (!round || round[i] || nor[i][1] <= 0.5) return nor[i]; const t = CROWN * Math.max(-1, Math.min(1, (prof[i][0] - mid) / reach)), c = Math.cos(t), s = Math.sin(t); return [nor[i][0] * c + nor[i][1] * s, nor[i][1] * c - nor[i][0] * s]; };
  const grid = (cols, make, split = false) => {                      // cols + 1 columns over the whole outline
    const pos = [], no = [], uv = [], col = [], idx = [], rolled = [], w = cols + 1;
    for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) { const v = make(at(i), j, i); pos.push(...v.p); no.push(...v.n); uv.push(U(i), v.p[0] / BRUSH_TILE); col.push(v.g, v.g, v.g); }
    for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) { const k = i * w + j; (split && rolls[i] ? rolled : idx).push(k, k + w, k + 1, k + w, k + w + 1, k + 1); }
    if (rolled.length) out.roll.push(part(pos, no, uv, col, rolled));
    return geometry(pos, no, uv, col, idx);
  };
  const edgePoint = (s, i, f) => {                                   // f: 0 at the skin, 1 at the side face
    const { r, cut } = s.w[i], phi = cut ? cut.phi + (q - cut.phi) * f : q * f, c = Math.cos(phi), v = Math.sin(phi), m = cut ? cut.n : nor[i], d = r * ((cut ? Math.cos(cut.phi) : 1) - c);
    const y = prof[i][0] - m[0] * d, z = prof[i][1] - m[1] * d, k = s.dr[i] * ((1 - c) * c + (1 - v) * v), l = Math.hypot(1, k);
    return { p: [s.X(y) - s.dir * r * (1 - v), y, z], n: [s.dir * v / l, (m[0] * c - m[1] * k) / l, (m[1] * c + m[0] * k) / l], phi };
  };
  const [A, Z] = S;
  out.satin.push(grid(nTop, (i, j) => { const p = edgePoint(A, i, 0).p, e = edgePoint(Z, i, 0).p; return { p: [p[0] + (e[0] - p[0]) * j / nTop, p[1], p[2]], n: [0, ...crowned(i)], g: grey[i] }; }, true));
  for (const s of S) {
    const flank = s.e === 'flank';
    out[flank ? 'mirror' : 'satin'].push(grid(s.n, (i, j) => {
      const v = edgePoint(s, i, s.dir > 0 ? j / s.n : 1 - j / s.n);
      return { ...v, g: flank ? 0.55 + 0.45 * grey[i] : grey[i] + (Math.min(grey[i], 0.35) - grey[i]) * Math.sin(v.phi) ** 2 };
    }));
    // the side face, a fan about its middle; the brushing runs along the band
    const ring = prof.map((_, i) => edgePoint(s, i, 1).p), c = [0, 0, 0], l = Math.hypot(1, flank ? lean : 0), pos = [], no = [], uv = [], col = [], idx = [], g = flank ? 1 : 0.35;
    for (const p of ring) { c[1] += p[1] / n; c[2] += p[2] / n; }
    c[0] = s.X(c[1]);
    for (const p of [c, ...ring]) { pos.push(...p); no.push(s.dir / l, flank ? -s.dir * lean / l : 0, 0); uv.push(p[1] / BRUSH_TILE, p[2] / BRUSH_TILE); col.push(g, g, g); }
    for (let i = 0; i < n; i++) idx.push(0, ...(s.dir > 0 ? [1 + i, 1 + at(i + 1)] : [1 + at(i + 1), 1 + i]));
    out.satin.push(geometry(pos, no, uv, col, idx));
  }
}

/** Light left at a height h on the end of a bar that faces its neighbour across a gap; w: how near the end, 0 to 1. */
const seamGrey = (h, w) => 1 - w * 0.86 * smooth((UP - 0.1 - h) / 0.62) * (1 - 0.75 * smooth((-0.35 - h) / (DOWN - 0.35)));

// Engraved figures as pen strokes, one unit high, read left to right: stamped marks are single lines on the real one too.
const curveOf = (cx, cy, rx, ry, a0, a1, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const PEN = {
  1: [0.34, [[0.02, 0.76], [0.28, 1], [0.28, 0]]],
  2: [0.6, [...curveOf(0.3, 0.71, 0.28, 0.29, 165, -35), [0.02, 0], [0.6, 0]]],
  3: [0.56, curveOf(0.27, 0.75, 0.25, 0.25, 150, -90), curveOf(0.27, 0.26, 0.29, 0.26, 90, -150)],
  0: [0.62, curveOf(0.31, 0.5, 0.31, 0.5, 0, 360, 18)],
  A: [0.74, [[0, 0], [0.37, 1], [0.74, 0]], [[0.13, 0.34], [0.61, 0.34]]],
  E: [0.55, [[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.52], [0.5, 0.52]]],
  Y: [0.68, [[0, 1], [0.34, 0.47], [0.68, 1]], [[0.34, 0.47], [0.34, 0]]],
  B: [0.58, [[0, 0.52], [0, 1], ...curveOf(0.3, 0.76, 0.25, 0.24, 90, -90), [0, 0.52], ...curveOf(0.31, 0.26, 0.27, 0.26, 90, -90), [0, 0], [0, 0.52]]],
  C: [0.66, curveOf(0.38, 0.5, 0.38, 0.5, 48, 312, 14)],
  '·': [0.14, [[0.0, 0.5], [0.14, 0.5]]],
};
/** Text in the wrist side of the band, its head towards the case, `high` tall and `wide` long, its foot at s = foot. */
function engrave(out, skin, text, foot, high, wide) {
  const chars = [...text], ink = chars.reduce((w, c) => w + PEN[c][0], 0) * high, gap = (wide - ink) / (chars.length - 1), pen = 0.055, t = [];
  let x = -wide / 2;
  const put = (px, v) => { const [y, z] = skin(foot - v, -DOWN - 0.012); return [px, y, z]; };
  for (const c of chars) {
    for (const line of PEN[c].slice(1)) for (let i = 0; i < line.length - 1; i++) {
      const a = [x + line[i][0] * high, line[i][1] * high], b = [x + line[i + 1][0] * high, line[i + 1][1] * high], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l * pen, (b[1] - a[1]) / l * pen];
      const w = c === '·' ? 1.3 : 1, c1 = put(a[0] - d[0] * 0.5 + d[1] * w, a[1] - d[1] * 0.5 - d[0] * w), c2 = put(b[0] + d[0] * 0.5 + d[1] * w, b[1] + d[1] * 0.5 - d[0] * w), c3 = put(b[0] + d[0] * 0.5 - d[1] * w, b[1] + d[1] * 0.5 + d[0] * w), c4 = put(a[0] - d[0] * 0.5 - d[1] * w, a[1] - d[1] * 0.5 + d[0] * w);
      t.push(c1, c2, c3, c1, c3, c4);
    }
    x += PEN[c][0] * high + gap;
  }
  out.satin.push(tris(t, 0.16));
}

// ---- the links ------------------------------------------------------------------------------------------------------------

function link(out, skin, L, k) {
  const s0 = k * P, h = L.heading[k], pin = L.pins[k], c = Math.cos(h), s = Math.sin(h), o = bins();
  const own = ([y, z]) => [(y - pin[0]) * c + (z - pin[1]) * s, -(y - pin[0]) * s + (z - pin[1]) * c];       // into the link's own frame
  const poly = barOutlines(skin, k), outer = poly.outer.map(own), centre = poly.centre.map(own);
  const half = (y) => bandWidth(s0 + y) / 2, lean = (half(P) - half(0)) / P, inner = rowsAt(bandWidth(s0))[2].x0, cx = rowsAt(bandWidth(s0))[1].x1, cut = B.rowCentre / 2 - B.lineIn;
  const grain = [...own(skin(s0 + P / 2, UP)), s0 + P / 2], { lug, clasp, centreLug, tongue } = SHAPE;
  const shade = (list, from, to) => list.map(([y, z]) => seamGrey(z, Math.max(smooth((from + 0.45 - y) / 0.4), smooth((y - to + 0.45) / 0.4))));
  const gO = shade(outer, lug.top[0], clasp.top[0]), gC = shade(centre, centreLug.top[0], P + tongue.top[0]);
  for (const d of [-1, 1]) {
    bar(o, outer, gO, d > 0 ? () => inner : (y) => -half(y), d > 0 ? half : () => -inner, { a: d > 0 ? HAIR : 'flank', b: d > 0 ? 'flank' : HAIR, grain, lean, round: poly.outer.round });
    if (SHAPE.holed.includes(k)) hole(o, half(0), d, lean, SHAPE.hole[k ? 1 : 0]);
  }
  // the centre bar in three strips: the slits between them are the two cut lines
  for (const [x0, x1, a, b] of [[-cx, -cut - LINE / 2, HAIR, 0.04], [-cut + LINE / 2, cut - LINE / 2, 0.04, 0.04], [cut + LINE / 2, cx, 0.04, HAIR]]) bar(o, centre, gC, () => x0, () => x1, { a, b, nTop: x1 - x0 > 3 ? 3 : 1, grain, round: poly.centre.round });
  const m = new THREE.Matrix4().makeRotationX(h).setPosition(0, ...pin);
  for (const b of Object.keys(o)) out[b].push(...o[b].map((g) => g.applyMatrix4(m)));

  // On the wrist side a link is one plate from side to side (the back photograph): thin covers close the two hairlines there.
  const at = (y, e) => skin(s0 + y, e);
  for (const d of [-1, 1]) {
    const t = [], ys = range(centreLug.under[0] + 0.3, clasp.under[0] - 0.3, 0.6), xs = d > 0 ? [4.76, 5.3] : [-5.3, -4.76];
    for (let i = 0; i < ys.length - 1; i++) { const a = at(ys[i], -DOWN - 0.012), b = at(ys[i + 1], -DOWN - 0.012), v = (x, p) => [x, ...p]; t.push(v(xs[0], a), v(xs[1], b), v(xs[1], a), v(xs[0], a), v(xs[0], b), v(xs[1], b)); }
    out.satin.push(tris(t));
  }
  // dark insides: webs behind the hairlines and the cut lines; dark satin metal across the two seams to the next link
  const web = (from, to, lo, hi, x0, x1) => { const ys = range(from, to, 1.3); out.dark.push(...wall(ys.map((y) => at(y, lo)), ys.map((y) => at(y, hi)), x0, x1)); };
  web(-1.1, 1.0, -0.5, 1.05, 4.98, 5.25); web(0.99, 2.51, -0.49, -0.2, 4.98, 5.25); web(2.5, 6.2, -0.5, 1.05, 4.98, 5.25);
  web(centreLug.top[0] + 0.1, P + 1.3, -0.45, UP - 0.25, cut - 0.2, cut + 0.2); web(P + 1.29, P + 1.75, -0.2, 1.0, cut - 0.2, cut + 0.2);
  out.satin.push(...mirrorX([at(clasp.tip[0] - 0.35, -0.3), at(P + lug.tip[0] + 0.35, -0.3), at(P + lug.tip[0] + 0.35, 0.05), at(clasp.tip[0] - 0.35, 0.05)], 5, bandWidth(s0 + P) / 2 - 0.4, FLOOR));
  seamFloor(out, skin, k + 1);
}
const FLOOR = 0.12;                                      // light left on the metal down in a seam
/** The floor of the seam between a tongue's end and the next centre bar, about pin j. */
const seamFloor = (out, skin, j) => { const s = j * P, a = SHAPE.tongue.tip[0] - 0.35, b = SHAPE.centreLug.under[0] + 0.35; out.satin.push(prism([skin(s + a, -0.2), skin(s + b, -0.2), skin(s + b, 0.15), skin(s + a, 0.15)], -5.05, 5.05, FLOOR)); };

/** A pin hole on a flank at x = at, on side d: dark, with the pin's end down in it. lean: the flank's own slope. */
function hole(out, at, d, lean, r, n = 28) {
  const disc = (r0, r1, up) => { const t = [], p = (rr, a) => [d * (at + lean * rr * Math.cos(a) + up), rr * Math.cos(a), rr * Math.sin(a)]; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n, l = [p(r0, a), p(r1, a), p(r1, b), ...(r0 ? [p(r0, a), p(r1, b), p(r0, b)] : [])]; for (let j = 0; j < l.length; j += 3) t.push(...(d > 0 ? [l[j], l[j + 1], l[j + 2]] : [l[j], l[j + 2], l[j + 1]])); } return t; };
  out.dark.push(tris(disc(0, r, 0.012)));
  out.satin.push(tris(disc(0, r * 0.5, 0.02), 0.22));
}

// ---- the end link, at 12 o'clock in the watch's own axes ------------------------------------------------------------------

const END_X = D.lugGap / 2 - 0.05;                       // half its width, a hair inside the lugs
const IN = 18.6, CLEAR = 18.98, STEP = 0.15;             // it runs 0.3 into the case's wall (r 18.9); below STEP it clears the screwed back
const BACK = 20.1;                                       // NOT IN DIMS: [R] its top ends here (r 20.07 to 20.19 on the low picture), under the bezel
const FRONT = 24.3;                                      // NOT IN DIMS: [R] nose of the rolled outer parts, 24.24 to 24.31 on both sides of the side-on picture
const FOOT = 22.1;                                       // [R] front edge of its underside, 0.3 before the tongue shows
const NOTCH = 8.05;                                      // [R] from here out the underside is cut away about the spring bar
const JOIN = 25.5;                                       // from this y the center's top is eased onto the band's
const underZ = (y) => lugUnder(y) + 0.35;                // [E] its underside, a little above the lugs' lowest line
const onArc = (r, x) => Math.sqrt(r * r - x * x);

/** The outer parts' outline at x. The point count is the same at every x. */
export function endOuter(x, notch = false) {
  const y0 = onArc(CLEAR, x), yi = onArc(IN, x), yb = onArc(BACK, x), zb = endOuterTop(yb), run = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const y = a + (b - a) * i / n; return [y, f(y)]; });
  // under the roll a lip leans back over the first link's end, one seam away from it; on the low picture it shows as a dark ledge
  const lip = [[23.44, -0.25, 0.12], [FRONT - 0.08, 0.19, 0.2]];
  const foot = notch ? [[20.4, underZ(20.4), 0.08], [20.4, 1.95, 0.4], [22.6, 1.95, 0.3], [22.7, 0.1, 0.25], ...lip] : [[FOOT, underZ(FOOT), 0.45], [FOOT + 0.05, 0.1, 0.2], ...lip];
  return outline([[y0, underZ(y0), 0.1], ...run(y0 + 0.4, notch ? 20.2 : 21.1, 4, underZ), ...foot,
    [FRONT, 0.85, 0.5], [FRONT, endOuterTop(FRONT), 1.5, 14], ...run(23.2, yb + 0.35, 14, endOuterTop), [yb, zb, 0.1], [yb, zb - 1.1], [yi, zb - 1.1], [yi, STEP], [y0, STEP]]);
}

const turned = ([y, z], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [y * c - z * s, y * s + z * c]; };

/** The raised centre's outline at x, on to the tongue that holds the first link. */
export function endCentre(skin, x, sink = 0) {
  const y0 = onArc(CLEAR, x), yi = onArc(IN, x), yb = onArc(BACK, x), T = SHAPE.tongue, at = ([s, h, r]) => [...skin(s, h), r];
  const under = (y) => { let s = -3; for (let i = 0; i < 8; i++) s -= (skin(s, -DOWN)[0] - y) / skin.along(s)[0]; return s; };
  const s0 = under(FOOT), s1 = -0.5, e = sink ? 0.22 : 0.1, b = skin(0.9, UP + RAISED), db = turned(skin.along(0.9), -9), m = (endTop(JOIN + 0.01) - endTop(JOIN - 0.01)) / 0.02, g = Math.hypot(1, m), l = Math.hypot(b[0] - JOIN, b[1] - endTop(JOIN));
  // NOT IN DIMS: endTop() passes 2.2 over pin 0 (the side-on picture agrees) and the first link's top 1.7. Its last 2.5 mm fall
  // from one to the other in one round, as the end of the real one rolls down to the gap.
  const ease = Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 9, t2 = t * t, t3 = t2 * t, f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; return [f[0] * JOIN + f[1] * l / g + f[2] * b[0] + f[3] * l * db[0], f[0] * endTop(JOIN) + f[1] * l * m / g + f[2] * b[1] + f[3] * l * db[1]]; });
  const pts = outline([[y0, underZ(y0), e], ...[1, 2, 3, 4].map((i) => { const y = y0 + 0.4 + (21.1 - y0 - 0.4) * i / 4; return [y, underZ(y)]; }), [FOOT, underZ(FOOT), 0.45], [...skin(s0, -DOWN), 0.12],
    skin(s0 + (s1 - s0) * 0.35, -DOWN), skin(s0 + (s1 - s0) * 0.65, -DOWN), at([s1, -DOWN, 0.45]), at([T.slope[0], T.slope[1], T.slope[2]]), at(T.tip), at([T.top[0], UP, 0.7]),
    ...ease, ...Array.from({ length: 15 }, (_, i) => { const y = JOIN - (JOIN - yb - 0.35) * i / 14; return [y, endTop(y)]; }), [yb, endTop(yb), e], [yb, endTop(yb) - 1.4], [yi, endTop(yb) - 1.4], [yi, STEP], [y0, STEP]]);
  if (!sink) return pts;
  const nor = normals2(pts);
  return pts.map((p, i) => [p[0] - nor[i][0] * sink, p[1] - nor[i][1] * sink]);
}

/**
 * A solid whose outline changes with x: poly(x) has the same number of points at every x. ra, rb: radius of the edge at x0
 * and at x1; open: no face there. shade(y, z, x): light left. (After the gs-lake-suwa's.)
 */
function loft(out, poly, x0, x1, { ra = 0, rb = 0, open = [false, false], n = 5, shade = () => 1, faceGrey = 1 } = {}) {
  const cols = [], F = 3, edge = (r, x, dir) => (r ? [...Array.from({ length: F + 1 }, (_, k) => { const t = q * k / F; return { x: x - dir * r * (1 - Math.cos(t)), d: r * (1 - Math.sin(t)), nx: dir * Math.cos(t) }; }), { x: x - dir * (r + 0.05), d: 0, nx: 0 }] : [{ x, d: 0, nx: 0 }]);
  const A = edge(ra, x0, -1), Z = edge(rb, x1, 1).reverse(), xa = A[A.length - 1].x, xb = Z[0].x;
  cols.push(...A, ...Array.from({ length: n - 1 }, (_, k) => ({ x: xa + (xb - xa) * (k + 1) / n, d: 0, nx: 0 })), ...Z);
  const pos = [], nor = [], uv = [], col = [], idx = [], rings = [], e = 0.02, first = poly(x0), m = first.length, len = [0];
  for (let i = 1; i <= m; i++) len.push(len[i - 1] + Math.hypot(first[i % m][0] - first[i - 1][0], first[i % m][1] - first[i - 1][1]));
  for (const c of cols) {
    const lo = Math.max(x0, c.x - e), hi = Math.min(x1, c.x + e), p = poly(c.x), a = poly(lo), b = poly(hi), nn = normals2(p), ring = [];
    for (let i = 0; i <= m; i++) {
      const j = i % m, [ny, nz] = nn[j], y = p[j][0] - ny * c.d, z = p[j][1] - nz * c.d, k = Math.sqrt(1 - c.nx * c.nx);
      const tip = -((b[j][0] - a[j][0]) * ny + (b[j][1] - a[j][1]) * nz) / (hi - lo), l = Math.hypot(c.nx + tip * k, k), g = shade(y, z, c.x);     // the outline's own drift with x leans the normal
      pos.push(c.x, y, z); nor.push((c.nx + tip * k) / l, ny * k / l, nz * k / l); uv.push(len[i] / BRUSH_TILE, c.x / BRUSH_TILE); col.push(g, g, g);
      if (i < m) ring.push([y, z]);
    }
    rings.push(ring);
  }
  // [R] the wide roll at the front of the end link is polished as the links' ends are
  const arcs = first.round || [], up = normals2(first), roll = (i) => [i, (i + 1) % m].every((j) => up[j][1] > -0.1) && [i, (i + 1) % m].some((j) => arcs[j] && arcs[j][0] > 0.6), rolled = [];
  for (let j = 0; j < cols.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; (roll(i) ? rolled : idx).push(a, a + 1, b + 1, a, b + 1, b); }
  out.satin.push(geometry(pos, nor, uv, col, idx));
  if (rolled.length) out.roll.push(part(pos, nor, uv, col, rolled));
  [[rings[0], x0, -1], [rings[rings.length - 1], x1, 1]].forEach(([ring, x, dir], w) => {
    if (open[w]) return;
    const t = [];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const [a, b, c] = [ring[i], ring[j], ring[k]], up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      t.push([x, ...a], ...(up * dir > 0 ? [[x, ...b], [x, ...c]] : [[x, ...c], [x, ...b]]));
    }
    out.satin.push(tris(t, faceGrey));
  });
}

function endLink(out, skin) {
  const cx = B.rowCentre / 2 - 0.02, cut = B.rowCentre / 2 - B.lineIn, g = LINE_END / 2;
  // in the bezel's shade at the back, and darker in the gap before the first link
  const roof = (y, z, x) => (z > 1 ? 0.4 + 0.6 * smooth((Math.hypot(x, y) - 19.7) / 1.1) : 1);
  const shadeO = (y, z, x) => roof(y, z, x) * (y > FOOT ? 1 - 0.55 * smooth((1.7 - z) / 1) : 1);
  const tip = skin(SHAPE.tongue.top[0], 0.4), shadeC = (y, z, x) => roof(y, z, x) * (1 - 0.6 * smooth(1 - (Math.hypot(y - tip[0], z - tip[1]) - 0.35) / 0.8));
  for (const d of [-1, 1]) {
    const put = (poly, a, b, o) => loft(out, poly, d > 0 ? a : -b, d > 0 ? b : -a, { ...o, ra: d > 0 ? o.r[0] : o.r[1], rb: d > 0 ? o.r[1] : o.r[0], open: d > 0 ? o.open : o.open && [...o.open].reverse() });
    put((x) => endOuter(x), cx + 0.04, NOTCH, { r: [HAIR, 0], n: 4, shade: shadeO });
    put((x) => endOuter(x, true), NOTCH, END_X, { r: [0, 0.1], open: [true, false], n: 3, shade: shadeO });
    put((x) => endCentre(skin, x), cut + g, cx, { r: [0.07, HAIR], n: 2, shade: shadeC });
    // the spring bar in its notch, through to the lug's hole, and its collar
    out.mirror.push(rod(0.48, ...(d > 0 ? [NOTCH - 0.1, D.lugGap / 2 + 1.3] : [-D.lugGap / 2 - 1.3, -NOTCH + 0.1]), [D.holeY, D.holeZ]), rod(0.8, ...(d > 0 ? [NOTCH + 0.35, 9.75] : [-9.75, -NOTCH - 0.35]), [D.holeY, D.holeZ]));
  }
  loft(out, (x) => endCentre(skin, x), -cut + g, cut - g, { ra: 0.07, rb: 0.07, n: 10, shade: shadeC });
  loft(out, (x) => endCentre(skin, x, 0.15), -cx + 0.2, cx - 0.2, { n: 6, shade: () => 0.26 });          // the floor of the two grooves
  engrave(out, skin, '123', -0.85, 1.0, 2.0);
  // dark: behind the hairlines beside the centre and beside the lugs, across the gap to the first link's outer bars
  const line = (from, to, f) => range(from, to, 0.7).map((y) => [y, f(y)]);
  out.dark.push(...wall(line(19.2, 23, () => 0.6), line(19.2, 23, (y) => endOuterTop(y) - 0.5), 4.8, 5.3));
  out.dark.push(...wall(line(17.4, 23, () => 2.3), line(17.4, 23, (y) => endOuterTop(y) - 0.45), END_X - 0.2, D.lugGap / 2 + 0.06));
  const c = [(23.42 + FRONT - 0.1) / 2, 0.02 - SEAM / 2], slot = (u, v) => [c[0] + 0.885 * u - 0.465 * v, c[1] + 0.465 * u + 0.885 * v];      // across the seam under the lip
  out.satin.push(...mirrorX([slot(-0.15, -0.3), slot(0.15, -0.3), slot(0.15, 0.3), slot(-0.15, 0.3)], 5, B.widthLug / 2 - 0.12, FLOOR));
  seamFloor(out, skin, 0);
}

// ---- the whole ------------------------------------------------------------------------------------------------------------

function mesh(list, mat, name, shade = true) {
  const m = new THREE.Mesh(merge(list), mat);
  m.name = name; m.castShadow = true; m.receiveShadow = shade;
  return m;
}

export function buildBracelet({ F = {}, report } = {}) {
  const S = solveBand(), { L, summary } = S, bad = S.failures, skin = bandSkin(S);      // summary.failures is the same list
  const lines = Array.from({ length: N }, (_, k) => barOutlines(skin, k)), outer = lines.map((v) => v.outer), centre = lines.map((v) => v.centre);

  // --- checks: one smooth band; the grooves between links no wider than the real ones; nothing of a row touches
  const band = checkBand(skin.Lk, { outer, centre, thickness: B.thickness, turn0: skin.turn0, from: 0.3 });
  bad.push(...band.failures);
  // [R] where one bar rolls over and the next begins, about a fifth of the pitch is not top
  for (const row of ['outer', 'centre']) if (band.seam[row] > 0.24) bad.push(`the grooves of the ${row} row take ${band.seam[row]} of the pitch, over 0.24: the links read as blocks`);
  let least = Infinity, most = 0;
  const gap = (a, b, name) => { const d = polyGap(a, b); least = Math.min(least, d); if (d < 0.08) bad.push(`${name}: only ${d.toFixed(2)} mm apart`); return d; };
  for (let k = 1; k < N; k++) most = Math.max(most, gap(outer[k - 1], outer[k], `outer bars ${k} and ${k + 1}`), gap(centre[k - 1], centre[k], `center bars ${k} and ${k + 1}`));
  most = Math.max(most, gap(endOuter(8), outer[0], 'end link and first outer bar'), gap(endOuter(9, true), outer[0], 'end link and first outer bar, at the notch'), gap(endCentre(skin, 3), centre[0], 'end link and first center bar'));
  if (most > 0.2) bad.push(`two bars of a row stand ${most.toFixed(2)} mm apart, over 0.2: a slot, not a seam`);
  const nose = Math.max(...endOuter(8).map((p) => p[0]));
  if (nose > D.lugTipY + 0.12) bad.push(`the end link's outer part stands ${(nose - D.lugTipY).toFixed(2)} out past the lug tips`);

  const link12 = bins(), end12 = bins();
  for (let k = 0; k < N; k++) link(link12, skin, L, k);
  engrave(link12, skin, 'A0EY·B·C', 6.45, 1.0, 5.75);
  endLink(end12, skin);
  const both = (list) => [...list, ...list.map((g) => g.clone().rotateZ(Math.PI))], group = new THREE.Group();
  // The end links take no shadow: their tops lie along the lamp's rays at 6 o'clock, where a shadow map breaks into bands.
  // The shade under the bezel is in their vertex colors.
  group.add(mesh(both(link12.satin), F.tiSatinAO, 'links'), mesh(both(end12.satin), F.tiSatinAO, 'end links', false),
    mesh(both([...link12.roll, ...end12.roll]), F.tiRoll, 'polished link ends', false), mesh(both([...link12.mirror, ...end12.mirror]), F.tiMirrorAO, 'polished edges', false), mesh(both([...link12.dark, ...end12.dark]), F.dark, 'seams'));

  if (report) {
    let n = 0;
    group.traverse((o) => { if (o.isMesh) n += o.geometry.index.count / 3; });
    report.bracelet = { ...summary, failures: bad, band, gaps: [+least.toFixed(2), +most.toFixed(2)], triangles: n };
    (report.warnings ||= []).push(...bad.map((f) => `bracelet: ${f}`));
  }
  return { group };
}
