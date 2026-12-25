// The Ushio's titanium bracelet: both end links and the seven links of each half, up to pin 7. The clasp takes over there
// (clasp.js). Where the pins and rows lie comes from band.js; the smooth line the whole band follows is kit/knuckle.js's.
//
// How the outside is one smooth sheet: every bar is drawn in the band's own coordinates, s along the line through the pins
// and h outward from it, and bandSkin() bends that onto the wrist. All tops lie at h = UP, so they follow one curve at any
// joint. Only the ends of the bars are shaped: a crisp corner outside, a face that slopes to a tip, a slope to the inside,
// which gives the flank its six-sided outline.
// TRICK: each link is ground for its own two joints; a real bracelet's links are all alike.
//
// The half at 12 o'clock is built, the one at 6 is the same metal turned half a turn about Z. No canvas and no material is
// read here: the loop check runs this file in node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { normals2, polyGap, smooth, strip, sweep } from '../../kit/link.js';
import { bandLine, checkBand } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, endOuterTop, endTop, lugUnder } from './dims.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, N = B.segments, q = Math.PI / 2;
// NOT IN DIMS: the pins do not lie in the middle of the thickness. On the side-on picture the outer face is 1.8 over the
// first link's pin and the inner one 1.25 under it; on 6 and 7 the split is the same. The total stays band.js's 2.9.
export const UP = 1.7, DOWN = B.thickness - UP;
export const RAISED = 0.09;       // [R] the center row stands a little proud: on the side-on picture its edge shows outside the outer bars
export const EDGE = 0.32;         // [R] the polished edge round a flank: 0.37 seen from in front, 0.25 from the side
const HAIR = 0.08;                // [E] radius of an edge beside a hairline
const LINE = 0.06;                // [R] the cut lines on the links, 1.5 px at 23.6 px/mm
const LINE_END = 0.18;            // [R] on the end link they are wider grooves, 4.7 px
/**
 * The bars' ends, [s from the link's own pin (p: from the next pin), h, corner radius]. NOT IN DIMS: read off links 1, 2, 6
 * and 7 of the side-on picture, turned into the link's own frame; the centre bar's off the back photograph.
 */
export const SHAPE = {
  lug: { top: [-1.35, UP, 0.38], tip: [-1.45, -0.45, 0.45], under: [-0.65, -DOWN, 0.5] },
  clasp: { top: [6.1, UP, 0.62], tip: [6.35, -0.35, 0.5], under: [5.1, -DOWN, 0.5] },
  centreLug: { top: [2.25, UP + RAISED, 0.32], under: [2.15, -DOWN, 0.25] },
  tongue: { under: [-1.1, -DOWN, 0.5], slope: [0.4, -0.95, 0.6], tip: [1.6, -0.1, 0.5], top: [1.5, UP + RAISED, 0.62] },   // from the next pin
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
 *  just outside each end of its arc, so that the flats beside it stay flat in the light. The point count depends only on the list. */
export function outline(pts) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const r = p[2] || 0, steps = p[3] || Math.max(3, Math.round(3 + r * 6));
    if (!r) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2, d = Math.min(r / Math.tan(half), la * 0.9, lb * 0.9), rr = d * Math.tan(half);
    const ml = Math.hypot(ax + bx, ay + by), cx = p[0] + (ax + bx) / ml * rr / Math.sin(half), cy = p[1] + (ay + by) / ml * rr / Math.sin(half);
    const s0 = Math.atan2(p[1] + ay * d - cy, p[0] + ax * d - cx);
    let da = Math.atan2(p[1] + by * d - cy, p[0] + bx * d - cx) - s0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const near = (w) => Math.min(0.04, w * 0.05);
    out.push([p[0] + ax * (d + near(la)), p[1] + ay * (d + near(la))]);
    for (let k = 0; k <= steps; k++) { const t = s0 + da * k / steps; out.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); }
    out.push([p[0] + bx * (d + near(lb)), p[1] + by * (d + near(lb))]);
  });
  return out;
}

const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

/** The side outlines of link k's bars, in the 12 o'clock half's own [y, z]. */
export function barOutlines(skin, k) {
  const s0 = k * P, { lug, clasp, centreLug, tongue } = SHAPE, put = ([s, h, r]) => [...skin(s0 + s, h), r], next = ([s, h, r]) => put([P + s, h, r]);
  const run = (a, b, h) => range(a, b, 0.65).map((s) => skin(s0 + s, h));
  return {
    outer: outline([put(lug.under), ...run(lug.under[0] + 0.7, clasp.under[0] - 0.7, -DOWN), put(clasp.under), put(clasp.tip), put(clasp.top),
      ...run(clasp.top[0] - 1, lug.top[0] + 0.8, UP), put(lug.top), put(lug.tip)]),
    centre: outline([put(centreLug.top), put(centreLug.under), ...run(centreLug.under[0] + 0.6, P + tongue.under[0] - 0.7, -DOWN), next(tongue.under), next(tongue.slope), next(tongue.tip), next(tongue.top),
      ...run(P + tongue.top[0] - 1, centreLug.top[0] + 0.7, UP + RAISED)]),
  };
}

// ---- geometry -------------------------------------------------------------------------------------------------------------

export const bins = () => ({ satin: [], mirror: [], dark: [] });

function geometry(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  for (const [name, list, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w));
  g.setIndex(idx);
  return g;
}

/** Triangles (a flat list of corners [x, y, z]) with flat faces; the grain runs along Y. */
export function tris(list, grey = 1) {
  const pos = [], nor = [], uv = [], col = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < list.length; i += 3) {
    a.set(...list[i]); b.set(...list[i + 1]).sub(a); c.set(...list[i + 2]).sub(a); b.cross(c).normalize();
    for (let k = 0; k < 3; k++) { const p = list[i + k]; pos.push(...p); nor.push(b.x, b.y, b.z); uv.push(p[1] / BRUSH_TILE, p[0] / BRUSH_TILE); col.push(grey, grey, grey); }
  }
  return geometry(pos, nor, uv, col, Array.from({ length: list.length }, (_, i) => i));
}

/** A convex outline of [y, z] pushed from x0 to x1: the dark things behind the seams. */
export function prism(poly, x0, x1) {
  const o = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [], v = (x, p) => [x, p[0], p[1]];
  o.forEach((a, i) => { const b = o[(i + 1) % o.length]; t.push(v(x0, a), v(x1, b), v(x1, a), v(x0, a), v(x0, b), v(x1, b)); });
  for (let i = 1; i < o.length - 1; i++) t.push(v(x1, o[0]), v(x1, o[i]), v(x1, o[i + 1]), v(x0, o[0]), v(x0, o[i + 1]), v(x0, o[i]));
  return tris(t);
}
const mirrorX = (poly, x0, x1) => [prism(poly, x0, x1), prism(poly, -x1, -x0)];

/** A rod along X. */
function rod(r, x0, x1, [y, z], grey = 1, segs = 28) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, segs).rotateZ(q).translate((x0 + x1) / 2, y, z), n = g.attributes.position.count, p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < n; i++) uv.setXY(i, p.getX(i) / BRUSH_TILE, Math.atan2(p.getZ(i) - z, p.getY(i) - y) * r / BRUSH_TILE);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  return g;
}

/** A side of a bar that is the bracelet's own: a polished edge round a dead flat satin flank. */
const FLANK = { r: EDGE, n: 5, rings: 1, dome: 0, flank: true };
const side = (r, n = 2) => ({ r, n, rings: 1, dome: 0 });

/**
 * One bar: `prof` swept from x = xa(y) to xb(y). grey[i]: light left at profile point i. grain: [y, z, u], the brushing's
 * distance along the band at a point of the top, so that it runs on from link to link. lean: slope dx/dy of the outer side.
 */
export function bar(out, prof, grey, xa, xb, { a, b, crown = 0, nTop = 3, grain, lean = 0 }) {
  const G = sweep(prof, xa, xb, { a, b, crown, nTop }), n = G.n, len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(prof[i % n][0] - prof[i - 1][0], prof[i % n][1] - prof[i - 1][1]));
  let ref = 0, best = Infinity;
  prof.forEach((p, i) => { const d = Math.hypot(p[0] - grain[0], p[1] - grain[1]); if (d < best) { best = d; ref = i; } });
  const A0 = a.rings + 1, A1 = A0 + a.n, B0 = A1 + nTop + 2, B1 = B0 + b.n, last = B1 + b.rings + 1;
  const u0 = grain[2] - (prof[ref][0] - grain[0]);                    // over the top the outline runs against Y
  const uv = (i, j, x, t) => { t[0] = (u0 + len[ref] - len[i]) / BRUSH_TILE; t[1] = x / BRUSH_TILE; };
  const flat = (i, j, x, t) => { const o = (i * G.m + j) * 3; t[0] = G.P[o + 1] / BRUSH_TILE; t[1] = G.P[o + 2] / BRUSH_TILE; };
  const skinGrey = (i, j) => { const k = G.kinds[j], g = grey[i % n]; return k.fil ? g + (Math.min(g, 0.35) - g) * Math.sin(k.phi) ** 2 : g; };
  out.satin.push(strip(G, a.flank ? A1 : A0, b.flank ? B0 : B1, uv, skinGrey));
  for (const [s, dir, j0, j1, e0, e1] of [[a, -1, 0, A0, A0, A1], [b, 1, B1, last, B0, B1]]) {
    const face = strip(G, j0, j1, flat, () => (s.flank ? 1 : 0.35)), nor = face.attributes.normal, l = Math.hypot(1, s.flank ? lean : 0);
    for (let i = 0; i < nor.count; i++) nor.setXYZ(i, dir / l, s.flank ? -lean / l : 0, 0);      // true flat
    out.satin.push(face);
    if (s.flank) out.mirror.push(strip(G, e0, e1, uv, (i) => 0.6 + 0.4 * grey[i % n]));
  }
}

/** Light left at a height h on the end of a bar that faces its neighbour across a gap; w: how near the end, 0 to 1. */
const seamGrey = (h, w) => 1 - w * 0.62 * smooth((UP - 0.1 - h) / 0.75) * (1 - 0.75 * smooth((-0.35 - h) / (DOWN - 0.35)));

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
  const gO = shade(outer, lug.top[0], clasp.top[0]), gC = shade(centre, centreLug.top[0], P + tongue.top[0]), hair = side(HAIR), fine = side(0.04, 1);
  for (const d of [-1, 1]) {
    bar(o, outer, gO, d > 0 ? () => inner : (y) => -half(y), d > 0 ? half : () => -inner, { a: d > 0 ? hair : FLANK, b: d > 0 ? FLANK : hair, crown: d > 0 ? [0, 0.02] : [0.02, 0], grain, lean: d * lean });
    if (SHAPE.holed.includes(k)) hole(o, half(0), d, lean, SHAPE.hole[k ? 1 : 0]);
  }
  // the centre bar in three strips: the slits between them are the two cut lines
  for (const [x0, x1, a, b] of [[-cx, -cut - LINE / 2, hair, fine], [-cut + LINE / 2, cut - LINE / 2, fine, fine], [cut + LINE / 2, cx, fine, hair]]) bar(o, centre, gC, () => x0, () => x1, { a, b, nTop: x1 - x0 > 3 ? 3 : 1, grain });
  const m = new THREE.Matrix4().makeRotationX(h).setPosition(0, ...pin);
  for (const b of Object.keys(o)) out[b].push(...o[b].map((g) => g.applyMatrix4(m)));

  // On the wrist side a link is one plate from side to side (the back photograph): thin covers close the two hairlines there.
  const at = (y, e) => skin(s0 + y, e);
  for (const d of [-1, 1]) {
    const t = [], ys = range(centreLug.under[0] + 0.3, clasp.under[0] - 0.3, 0.6), xs = d > 0 ? [4.76, 5.3] : [-5.3, -4.76];
    for (let i = 0; i < ys.length - 1; i++) { const a = at(ys[i], -DOWN - 0.012), b = at(ys[i + 1], -DOWN - 0.012), v = (x, p) => [x, ...p]; t.push(v(xs[0], a), v(xs[1], b), v(xs[1], a), v(xs[0], a), v(xs[0], b), v(xs[1], b)); }
    out.satin.push(tris(t));
  }
  // dark insides: webs behind the hairlines and the cut lines, planks across the two gaps to the next link
  const web = (from, to, lo, hi, x0, x1) => { const ys = range(from, to, 1.3); for (let i = 0; i < ys.length - 1; i++) out.dark.push(...mirrorX([at(ys[i], lo), at(ys[i + 1], lo), at(ys[i + 1], hi), at(ys[i], hi)], x0, x1)); };
  web(-0.95, 5.75, -0.55, 1.15, 4.8, 5.25);
  web(centreLug.top[0] + 0.25, P + 0.9, -0.6, UP - 0.25, cut - 0.2, cut + 0.2);
  web(P - 0.6, P + 1.1, -0.5, 1.1, 4.8, 4.95);
  const w = bandWidth(s0 + P) / 2 - 0.45;
  out.dark.push(...mirrorX([at(clasp.top[0] - 0.4, -0.2), at(P + lug.top[0] + 0.45, -0.2), at(P + lug.top[0] + 0.45, 0.45), at(clasp.top[0] - 0.4, 0.45)], 5.12, w));
  gapPlank(out, skin, k + 1);
}
/** The dark plank between a tongue's end and the next centre bar, about pin j. */
const gapPlank = (out, skin, j) => { const s = j * P, a = SHAPE.tongue.top[0] - 0.4, b = SHAPE.centreLug.top[0] + 0.4; out.dark.push(prism([skin(s + a, -0.3), skin(s + b, -0.3), skin(s + b, 0.5), skin(s + a, 0.5)], -4.9, 4.9)); };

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
  const foot = notch ? [[20.4, underZ(20.4), 0.08], [20.4, 1.95, 0.4], [22.5, 1.95, 0.5], [23.7, 0.75, 0.3]] : [[FOOT, underZ(FOOT), 0.7], [FOOT + 0.05, 0.3, 0.25], [23.0, 0.27], [23.6, 0.25, 0.3]];
  return outline([[y0, underZ(y0), 0.1], ...run(y0 + 0.4, notch ? 20.2 : 21.1, 4, underZ), ...foot,
    [FRONT, 0.95, 0.5], [FRONT, endOuterTop(FRONT), 1.5, 14], ...run(23.2, yb + 0.35, 14, endOuterTop), [yb, zb, 0.1], [yb, zb - 1.1], [yi, zb - 1.1], [yi, STEP], [y0, STEP]]);
}

const turned = ([y, z], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [y * c - z * s, y * s + z * c]; };

/** The raised centre's outline at x, on to the tongue that holds the first link. */
export function endCentre(skin, x, sink = 0) {
  const y0 = onArc(CLEAR, x), yi = onArc(IN, x), yb = onArc(BACK, x), T = SHAPE.tongue, at = ([s, h, r]) => [...skin(s, h), r];
  const under = (y) => { let s = -3; for (let i = 0; i < 8; i++) s -= (skin(s, -DOWN)[0] - y) / skin.along(s)[0]; return s; };
  const s0 = under(FOOT), s1 = -0.5, b = skin(0.9, UP + RAISED), db = turned(skin.along(0.9), -9), m = (endTop(JOIN + 0.01) - endTop(JOIN - 0.01)) / 0.02, g = Math.hypot(1, m), l = Math.hypot(b[0] - JOIN, b[1] - endTop(JOIN));
  // NOT IN DIMS: endTop() passes 2.2 over pin 0 (the side-on picture agrees) and the first link's top 1.7. Its last 2.5 mm fall
  // from one to the other in one round, as the end of the real one rolls down to the gap.
  const ease = Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 9, t2 = t * t, t3 = t2 * t, f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; return [f[0] * JOIN + f[1] * l / g + f[2] * b[0] + f[3] * l * db[0], f[0] * endTop(JOIN) + f[1] * l * m / g + f[2] * b[1] + f[3] * l * db[1]]; });
  const pts = outline([[y0, underZ(y0), 0.1], ...[1, 2, 3, 4].map((i) => { const y = y0 + 0.4 + (21.1 - y0 - 0.4) * i / 4; return [y, underZ(y)]; }), [FOOT, underZ(FOOT), 0.7], [...skin(s0, -DOWN), 0.15],
    skin(s0 + (s1 - s0) * 0.35, -DOWN), skin(s0 + (s1 - s0) * 0.65, -DOWN), at([s1, -DOWN, 0.45]), at([T.slope[0], T.slope[1], T.slope[2]]), at(T.tip), at([T.top[0], UP, 0.7]),
    ...ease, ...Array.from({ length: 15 }, (_, i) => { const y = JOIN - (JOIN - yb - 0.35) * i / 14; return [y, endTop(y)]; }), [yb, endTop(yb), 0.1], [yb, endTop(yb) - 1.4], [yi, endTop(yb) - 1.4], [yi, STEP], [y0, STEP]]);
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
  for (let j = 0; j < cols.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  out.satin.push(geometry(pos, nor, uv, col, idx));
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
  const ys = range(17.4, 23, 0.9), top = (y) => endOuterTop(y);
  for (let i = 0; i < ys.length - 1; i++) {
    const [a, b] = [ys[i], ys[i + 1]];
    if (a > 18.8) out.dark.push(...mirrorX([[a, 0.6], [b, 0.6], [b, top(b) - 0.5], [a, top(a) - 0.5]], 4.8, 5.3));
    out.dark.push(...mirrorX([[a, a > 19.5 ? 2.3 : 0.4], [b, a > 19.5 ? 2.3 : 0.4], [b, top(b) - 0.45], [a, top(a) - 0.45]], END_X - 0.2, D.lugGap / 2 + 0.06));
  }
  out.dark.push(...mirrorX([[23.4, 1.7], [23.7, 1.15], skin(-0.75, -0.1), skin(-0.85, 0.75)], 5.12, B.widthLug / 2 - 0.45));
  out.dark.push(...mirrorX([skin(-0.9, -0.5), skin(1.1, -0.5), skin(1.1, 1.1), skin(-0.9, 1.1)], 4.8, 4.95));
  gapPlank(out, skin, 0);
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
  // [R] outer bars stand 0.85 to 1.0 apart at the outside and their edges are rounded: a fifth of the pitch is not top
  for (const row of ['outer', 'centre']) if (band.seam[row] > 0.24) bad.push(`the grooves of the ${row} row take ${band.seam[row]} of the pitch, over 0.24: the links read as blocks`);
  let least = Infinity, most = 0;
  const gap = (a, b, name) => { const d = polyGap(a, b); least = Math.min(least, d); if (d < 0.2) bad.push(`${name}: only ${d.toFixed(2)} mm apart`); return d; };
  for (let k = 1; k < N; k++) most = Math.max(most, gap(outer[k - 1], outer[k], `outer bars ${k} and ${k + 1}`), gap(centre[k - 1], centre[k], `center bars ${k} and ${k + 1}`));
  gap(endOuter(8), outer[0], 'end link and first outer bar'); gap(endOuter(9, true), outer[0], 'end link and first outer bar, at the notch'); gap(endCentre(skin, 3), centre[0], 'end link and first center bar');
  if (most > 0.8) bad.push(`two bars of a row stand ${most.toFixed(2)} mm apart, over 0.8`);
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
    mesh(both([...link12.mirror, ...end12.mirror]), F.tiMirrorAO, 'polished edges', false), mesh(both([...link12.dark, ...end12.dark]), F.dark, 'seams'));

  if (report) {
    let n = 0;
    group.traverse((o) => { if (o.isMesh) n += o.geometry.index.count / 3; });
    report.bracelet = { ...summary, failures: bad, band, gaps: [+least.toFixed(2), +most.toFixed(2)], triangles: n };
    (report.warnings ||= []).push(...bad.map((f) => `bracelet: ${f}`));
  }
  return { group };
}
