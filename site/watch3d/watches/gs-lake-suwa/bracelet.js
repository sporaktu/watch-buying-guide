// The Evolution 9 bracelet: both end links and the seven links of each half, up to pin 7. The clasp holds pin 7
// (clasp.js). Where every pin and row lies comes from band.js; the side profiles are the kit's (kit/knuckle.js).
//
// Frames. A link is drawn with its own pin at the origin, +Y along the band, +Z outward from the wrist. The end link is
// drawn in the watch's own axes at 12 o'clock. The 6 o'clock half is the same steel turned half a turn about Z.
//
// The centre bars are three strips side by side: the hairlines between them are the two engraved lines. Inside all the
// steel run dark cores and rods, so that no seam lets the page through.
// TRICK: every link's top is ground for its own two joints, so the band is exactly smooth; real links are all alike.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { normals2, piece, polyGap, roundCorners, sideBright, sideHair } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, bandWidth, pitchOf, rowsAt, solveBand, wholeLinks } from './band.js';
import { D, endOuterTop, endTop, lugTop, lugUnder } from './dims.js';
export { BAND as BRACELET } from './band.js';

const R = BAND.thickness / 2, GAP = BAND.endGap, q = Math.PI / 2;
export const EDGE = 0.2;          // [R] the thin polished edge between a brushed top and a flank
export const FLANK = 0.07;        // [E] how far a polished flank stands out in its middle
const LINE = 0.05;                // [E] width of the engraved lines on the links
const LINE_END = 0.13;            // [R] and on the end link, where they are plain grooves
const HAIR = 0.09;                // [E] radius of an edge beside a hairline
export const HOLE_R = 0.4;        // [R] pin hole, 14 px at 36 px/mm on side-levelled.png
export const HEAD_R = 0.56;       // [R] slotted screw head
const SCREWED = 3;                // [R] links from pin 3 on are the removable ones, with screws

// ---- shared with clasp.js ------------------------------------------------------------------------------------------------

export function mesh(geo, mat, name, shade = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = shade;
  return m;
}
/** Lists of geometry by finish: brushed (vertex shade), edge (polished), dark. */
export const bins = () => ({ brushed: [], edge: [], dark: [] });
/** Gives a geometry the four attributes and the index that all parts here have, so that they merge. */
export function dress(g, grey = 1) {
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}
export const box = (x0, x1, y0, y1, z0, z1) => dress(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
/** A rod along X. */
export const rod = (r, x0, x1, y = 0, z = 0, segs = 28) => dress(new THREE.CylinderGeometry(r, r, x1 - x0, segs).rotateZ(q).translate((x0 + x1) / 2, y, z));

function geometry(P, N, U, C, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}

/**
 * A solid whose side profile may change with x: poly(x) is the closed anticlockwise [y, z] outline there, always with the
 * same number of points. a, b: the sides at x0 and x1, { r: edge radius, bright: polished edge and face, dome, open: no
 * face }. kind(i): 'edge' where the skin between points i and i + 1 is polished. shade(y, z, x): grey of the skin.
 */
export function loft(out, poly, x0, x1, { a = {}, b = {}, n = 5, kind = null, shade = null, crown = 0 } = {}) {
  const cols = [], F = 4, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
  const side = (s, x, dir) => {
    const l = [];
    if (s.r) { for (let k = 0; k <= F; k++) { const t = q * k / F; l.push({ x: x - dir * s.r * (1 - Math.cos(t)), d: s.r * (1 - Math.sin(t)), nx: dir * Math.cos(t), bright: s.bright }); } l.push({ x: x - dir * (s.r + 0.05), d: 0, nx: 0 }); } else l.push({ x, d: 0, nx: 0 });
    return l;
  };
  const A = side(a, x0, -1), Z = side(b, x1, 1).reverse(), xa = A[A.length - 1].x, xb = Z[0].x;
  cols.push(...A);
  for (let k = 1; k < n; k++) cols.push({ x: xa + (xb - xa) * k / n, d: 0, nx: 0 });
  cols.push(...Z);
  const m = poly(mid).length, P = [], N = [], ring = [];
  const h = 0.02, dp = (x) => poly(Math.min(x1, Math.max(x0, x)));
  let len = null;
  for (const c of cols) {
    const p = poly(c.x), nor = normals2(p), lo = dp(c.x - h), hi = dp(c.x + h), w = Math.min(x1, c.x + h) - Math.max(x0, c.x - h), f = (c.x - mid) / half;
    if (!len) { len = [0]; for (let i = 1; i <= m; i++) len.push(len[i - 1] + Math.hypot(p[i % m][0] - p[i - 1][0], p[i % m][1] - p[i - 1][1])); }
    ring.push(p.map((v, i) => {
      const d = c.d + crown * f * f, [ny, nz] = nor[i];
      // how far the outline moves outwards per mm of x tips the normal back along x
      const tip = -((hi[i][0] - lo[i][0]) * ny + (hi[i][1] - lo[i][1]) * nz) / w + 2 * crown * f / half, s = Math.sqrt(1 - c.nx * c.nx), l = Math.hypot(c.nx + tip * s, s);
      return { p: [c.x, v[0] - ny * d, v[1] - nz * d], n: [(c.nx + tip * s) / l, ny * s / l, nz * s / l] };
    }));
  }
  const skin = (want) => {
    const P2 = [], N2 = [], U = [], C = [], I = [], seen = new Map();
    const put = (i, j) => {
      const key = i * 1000 + j; if (seen.has(key)) return seen.get(key);
      const v = ring[j][i % m], g = shade ? shade(v.p[1], v.p[2], v.p[0]) : 1, k = P2.length / 3;
      P2.push(...v.p); N2.push(...v.n); U.push(len[i] / BRUSH_TILE, v.p[0] / BRUSH_TILE); C.push(g, g, g); seen.set(key, k); return k;
    };
    for (let j = 0; j < cols.length - 1; j++) for (let i = 0; i < m; i++) {
      const bright = (cols[j].bright && cols[j + 1].x - cols[j].x < 1 && (cols[j].nx || cols[j + 1].nx)) || (cols[j + 1].bright && cols[j + 1].nx) || (kind && kind(i) === 'edge');
      if (!!bright !== want) continue;
      const p = put(i, j), s = put(i + 1, j), t = put(i + 1, j + 1), u = put(i, j + 1);
      I.push(p, s, t, p, t, u);
    }
    return I.length ? geometry(P2, N2, U, C, I) : null;
  };
  const br = skin(false), ed = skin(true);
  if (br) out.brushed.push(br);
  if (ed) out.edge.push(ed);
  // the two side faces
  for (const [s, j, dir] of [[a, 0, -1], [b, cols.length - 1, 1]]) {
    if (s.open) continue;
    const pts = ring[j].map(v => v.p), x = pts[0][0], P2 = [], N2 = [], U = [], C = [], I = [], g = s.bright ? 1 : s.grey ?? 0.35;
    const add = (y, z, xx, ny = 0, nz = 0) => { const l = Math.hypot(1, ny, nz); P2.push(xx, y, z); N2.push(dir / l, ny / l, nz / l); U.push(y / BRUSH_TILE, z / BRUSH_TILE); C.push(g, g, g); };
    if (s.dome) {
      let cy = 0, cz = 0; for (const p of pts) { cy += p[1] / m; cz += p[2] / m; }
      const G = [1, 0.7, 0.35];
      for (const t of G) for (const p of pts) { const ry = p[1] - cy, rz = p[2] - cz, L = ry * ry + rz * rz || 1; add(cy + ry * t, cz + rz * t, x + dir * s.dome * (1 - t * t), 2 * s.dome * t * ry / L, 2 * s.dome * t * rz / L); }
      add(cy, cz, x + dir * s.dome);
      for (let i = 0; i < m; i++) { const k = (i + 1) % m; for (let r = 0; r < 2; r++) { const e = r * m + i, f = r * m + k, e2 = e + m, f2 = f + m; if (dir > 0) I.push(e, f, f2, e, f2, e2); else I.push(e, f2, f, e, e2, f2); } if (dir > 0) I.push(2 * m + i, 2 * m + k, 3 * m); else I.push(2 * m + k, 2 * m + i, 3 * m); }
    } else {
      for (const p of pts) add(p[1], p[2], x);
      for (const [i, k, l] of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[1], p[2])), [])) {
        const area = (pts[k][1] - pts[i][1]) * (pts[l][2] - pts[i][2]) - (pts[l][1] - pts[i][1]) * (pts[k][2] - pts[i][2]);
        if ((area > 0) === (dir > 0)) I.push(i, k, l); else I.push(i, l, k);
      }
    }
    (s.bright ? out.edge : out.brushed).push(geometry(P2, N2, U, C, I));
  }
}

const disc = (r0, r1, x0, x1, dir, segs = 28) => {   // a flat or sloping ring round the X axis, facing dir
  const P = [], N = [], I = [], l = Math.hypot(r1 - r0, x1 - x0) || 1, nx = Math.abs(r1 - r0) / l, nr = (x0 - x1) * dir / l;
  for (let i = 0; i <= segs; i++) { const a = 2 * Math.PI * i / segs, c = Math.cos(a), s = Math.sin(a); P.push(x0 * dir, r0 * c, r0 * s, x1 * dir, r1 * c, r1 * s); N.push(dir * nx, nr * c * dir, nr * s * dir, dir * nx, nr * c * dir, nr * s * dir); }
  for (let i = 0; i < segs; i++) { const a = 2 * i; if (dir > 0) I.push(a, a + 1, a + 3, a, a + 3, a + 2); else I.push(a, a + 3, a + 1, a, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return dress(g);
};
/** A pin hole (or, with `slot` given in radians, a slotted screw head) on a flank at x, facing dir, about (y, z). */
export function pinEnd(out, x, dir, y, z, slot = null) {
  const put = (g) => g.translate(x, y, z), r = slot === null ? HOLE_R : HEAD_R;
  out.dark.push(put(disc(0, r + (slot === null ? 0 : 0.09), 0.012, 0.012, dir)));
  out.edge.push(put(disc(r + (slot === null ? 0 : 0.09), r + (slot === null ? 0.05 : 0.13), 0.012, 0.004, dir)));   // its bright rim
  if (slot === null) { out.edge.push(put(disc(0, 0.13, 0.03, 0.02, dir, 16))); return; }   // the pin's end, down the hole
  out.edge.push(put(disc(0, r - 0.06, 0.035, 0.035, dir)), put(disc(r - 0.06, r, 0.035, 0.014, dir)));
  out.dark.push(put(dress(new THREE.BoxGeometry(0.016, 2 * r - 0.06, 0.17).rotateX(slot).translate(dir * 0.034, 0, 0))));
}

// ---- the links ---------------------------------------------------------------------------------------------------------

/** One link's three rows. c: its profiles; p: its pitch; s: distance of its pin from pin 0; w0, w1: width at its two pins. */
function link(out, c, p, s, w0, w1, end) {
  const w = (y) => w0 + (w1 - w0) * y / p, rows = rowsAt(w0), ce = rows[1], line = BAND.rowCentre / 2 - BAND.lineIn;
  const ref = (f) => [p / 2, f(p / 2), s + p / 2];
  // darker down the end faces and rounds, where a neighbour stands close
  const shade = (prof, from, to) => prof.map(([y, z]) => { const e = Math.max(0, Math.max(from + 0.5 - y, y - to + 0.5)) / 0.5; return 1 - 0.55 * Math.min(1, e) * Math.min(1, Math.max(0, (R + 0.1 - Math.abs(z)) / 0.9)); });
  const sideFace = sideBright(EDGE, FLANK, { n: 4, rings: 2 }), hair = sideHair(HAIR), fine = { ...sideHair(0.05), n: 1 };
  const add = (g) => { out.brushed.push(...g.skin); out.edge.push(...g.polished.filter((_, i) => g.open[i])); out.brushed.push(...g.polished.filter((_, i) => !g.open[i])); };
  for (const dir of [-1, 1]) {
    const inner = rows[2].x0, xa = dir < 0 ? (y) => -w(y) / 2 : () => inner, xb = dir < 0 ? () => -inner : (y) => w(y) / 2;
    const g = piece(c.outer, shade(c.outer, -R, c.sF), xa, xb, { a: dir < 0 ? sideFace : hair, b: dir > 0 ? sideFace : hair, crown: dir < 0 ? [0.07, 0.02] : [0.02, 0.07], nTop: 3, uRef: ref(c.top) });
    add({ ...g, open: [dir < 0, dir > 0] });
    if (end) { const x = dir * (w0 / 2 + g.faceAt(dir, 0, 0)); pinEnd(out, x, dir, 0, 0, end(dir)); }
  }
  for (const [x0, x1, a, b, crown] of [[ce.x0, -line - LINE / 2, hair, fine, [0.03, 0]], [-line + LINE / 2, line - LINE / 2, fine, fine, 0.02], [line + LINE / 2, ce.x1, fine, hair, [0, 0.03]]]) {
    add({ ...piece(c.centre, shade(c.centre, c.sT, p + R), () => x0, () => x1, { a, b, crown, nTop: x1 - x0 > 5 ? 4 : 2, uRef: ref(c.top) }), open: [false, false] });
  }
  // dark insides: a core through all rows, one along the centre, and a tongue across each slit
  const X = w1 / 2 - 0.45, cx = BAND.rowCentre / 2;
  out.dark.push(box(-X, X, R + GAP + 0.2, p - R - GAP - 0.2, -0.95, 0.95), box(-cx + 0.2, cx - 0.2, R + GAP + 0.2, p, -1.0, 1.0));
  out.dark.push(box(-cx - 0.3, cx + 0.3, R - 0.45, R + GAP + 0.5, -0.3, 0.3));
  for (const d of [-1, 1]) { const l = [d * (cx - 0.3), d * X].sort((m, n) => m - n); out.dark.push(box(l[0], l[1], p - R - GAP - 0.5, p - R + 0.45, -0.3, 0.3)); }
}

// ---- the end link, at 12 o'clock in the watch's own axes ------------------------------------------------------------------

const PIN = BAND.pin0, TO_LUG = 10.95;
// NOT IN DIMS: the outer parts' top. endOuterTop() stands 1.2 to 1.5 above the lug's inner edge (4.65 against 3.32 at y 19.5);
// on Time+Tide's side macro the two run parallel with a step of about a third of a mm (20 px at 42 px/mm), and the
// centre's side wall is then 1.5 high near the case, as it is there (65 px). The lower of the two lines is used.
const outerZ = (y) => Math.min(endOuterTop(y), lugTop(TO_LUG, y) + 0.33);
const underZ = (y) => lugUnder(y) + 0.4;                 // [E] its plain underside, a little above the lugs' lowest line
const FRONT = 23.7;                                      // [R] front of the outer parts, a little behind the lug tips
const IN = 18.45, CLEAR = 19.06, STEP = 0.15;            // it runs this deep into the case wall; below STEP it clears the back's ring
const BACK = 19.12;                                      // [E] back edge of the raised centre: its wall shows before the case
const NOTCH = 9.35;                                      // [R] from here out the underside is cut away about the spring bar

const line = (f, y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n; return [y, f(y)]; });
const at = (r, x) => Math.sqrt(r * r - x * x);

/** The outer parts' outline at x. Point count never changes. */
function outerPoly(x, notch) {
  const y0 = at(CLEAR, x), yi = at(IN, x), c = R + GAP, a0 = Math.acos((FRONT - PIN[0]) / c), a1 = 155 * Math.PI / 180, pts = [];
  const foot = [PIN[0] + c * Math.cos(a1), PIN[1] + c * Math.sin(a1)], join = (y) => underZ(y) + (foot[1] - underZ(foot[0])) * Math.max(0, (y - 21.9) / (foot[0] - 21.9));
  pts.push([y0, underZ(y0), 0.12, 3]);
  if (notch) pts.push(...line(underZ, y0 + 0.4, 20.45, 4), [20.5, underZ(20.5)], [20.5, 0.05], [22.02, 0.05], [22.02, join(22.02)]);
  else pts.push(...line(underZ, y0 + 0.4, 20.45, 4), [20.5, underZ(20.5)], [21, underZ(21)], [21.5, underZ(21.5)], [22.02, join(22.02)]);
  const N = 10; for (let i = 0; i <= N; i++) { const t = a1 + (a0 - a1) * i / N; pts.push([PIN[0] + c * Math.cos(t), PIN[1] + c * Math.sin(t)]); }
  const lipFrom = pts.length;
  pts.push([FRONT, PIN[1] + c * Math.sin(a0) + 0.35], [FRONT, outerZ(FRONT), 0.95, 9]);
  pts.push([22.72, outerZ(22.72)], ...line(outerZ, 22.6, yi, 16), [yi, STEP], [y0, STEP]);
  return { pts: roundCorners(pts), lipFrom };
}

/** The raised centre's outline at x, ending in the round about pin 0 that the first link turns on. */
function centrePoly(x) {
  const y0 = at(CLEAR, x), yi = at(IN, x), yb = at(BACK, x), h = (BAND.turnEnd + BAND.heading0) / 2, nrm = [-Math.sin(h), Math.cos(h)], dir = [Math.cos(h), Math.sin(h)], pts = [];
  const low = [PIN[0] - nrm[0] * R, PIN[1] - nrm[1] * R], high = [PIN[0] + nrm[0] * R, PIN[1] + nrm[1] * R], corner = [21.45, 0];
  const t = (low[0] - corner[0]) / dir[0]; corner[1] = low[1] - dir[1] * t;
  pts.push([y0, underZ(y0), 0.12, 3], ...line(underZ, y0 + 0.4, 20.9, 6), [corner[0], corner[1], 0.25, 4]);
  for (let i = 1; i <= 4; i++) pts.push([corner[0] + (low[0] - corner[0]) * i / 5, corner[1] + (low[1] - corner[1]) * i / 5]);
  for (let i = 0; i <= 18; i++) { const a = h - q + Math.PI * i / 18; pts.push([PIN[0] + R * Math.cos(a), PIN[1] + R * Math.sin(a)]); }
  // NOT IN DIMS: endTop() passes 1.84 from pin 0, not the link's 1.7. Its last 1.6 mm are eased onto the round.
  const y1 = 23.85, m1 = (endTop(y1 + 0.01) - endTop(y1 - 0.01)) / 0.02, g = Math.hypot(1, m1), L = Math.hypot(high[0] - y1, high[1] - endTop(y1));
  for (let i = 1; i <= 8; i++) {
    const u = 1 - i / 8, a = 2 * u ** 3 - 3 * u * u + 1, b = u ** 3 - 2 * u * u + u, c = -2 * u ** 3 + 3 * u * u, d = u ** 3 - u * u;
    pts.push([a * y1 + b * L / g + c * high[0] + d * L * dir[0], a * endTop(y1) + b * L * m1 / g + c * high[1] + d * L * dir[1]]);
  }
  pts.push(...line(endTop, y1 - 0.4, yb + 0.35, 14), [yb, endTop(yb), 0.13, 3], [yb, outerZ(Math.max(yb, 16)) - 0.35], [yi, outerZ(Math.max(yb, 16)) - 0.35], [yi, STEP], [y0, STEP]);
  return roundCorners(pts);
}

function endLink(out) {
  const cx = BAND.rowCentre / 2, cl = cx - BAND.lineIn, lip = outerPoly(8, false), fold = lip.pts.findIndex(p => p[0] > FRONT - 1e-6 && p[1] > PIN[1] + R + GAP);
  const top = lip.pts.findIndex((p, i) => i > fold && p[0] < 22.75);
  const hidden = (y, z, x) => 0.45 + 0.55 * Math.min(1, Math.max(0, (Math.hypot(x, y) - 18.95) / 0.8));   // in the shade of the bezel
  const kind = (i) => (i >= fold - 1 && i < top - 1 ? 'edge' : '');
  for (const d of [-1, 1]) {
    const span = (a, b) => (d > 0 ? [a, b] : [-b, -a]), ends = (a, b) => (d > 0 ? { a, b } : { a: b, b: a });
    loft(out, (x) => outerPoly(x, false).pts, ...span(cx + 0.06, NOTCH), { ...ends({ r: 0.09 }, { r: 0 }), n: 5, kind, shade: hidden });
    loft(out, (x) => outerPoly(x, true).pts, ...span(NOTCH, TO_LUG), { ...ends({ r: 0, open: true }, { r: 0.12 }), n: 3, kind, shade: hidden });
    // the spring bar in its notch, with its little collar
    out.edge.push(rod(0.36, ...span(NOTCH - 0.1, 11.05), D.holeY, D.holeZ), rod(0.58, ...span(10.1, 10.45), D.holeY, D.holeZ));
    out.dark.push(box(...span(cx - 0.4, 11.12), 17.5, 20.4, 0.5, 2.2), box(...span(10.6, 11.12), 15.8, 18, 0.5, 2.4));   // across both hairlines, into the lug
    loft(out, centrePoly, ...span(cl + LINE_END / 2, cx - 0.02), { ...ends({ r: 0.09 }, { r: 0.1 }), n: 2, shade: hidden });
  }
  loft(out, centrePoly, -cl + LINE_END / 2, cl - LINE_END / 2, { a: { r: 0.09 }, b: { r: 0.09 }, n: 12, shade: hidden });
  // a core a little under the skin is the floor of the two grooves: steel in shade
  loft(out, (x) => { const p = centrePoly(x), m = normals2(p); return p.map((v, i) => [v[0] - m[i][0] * 0.13, v[1] - m[i][1] * 0.13]); }, -cx + 0.25, cx - 0.25, { n: 8, shade: () => 0.3 });
  // "117" pressed into the underside of the tab, its head towards the case, read from the wrist side
  const h = (BAND.turnEnd + BAND.heading0) / 2, stroke = (x0, u0, x1, u1) => { const l = Math.hypot(x1 - x0, u1 - u0); return dress(new THREE.BoxGeometry(l + 0.1, 0.13, 0.016).rotateZ(Math.atan2(u1 - u0, x1 - x0)).translate((x0 + x1) / 2, (u0 + u1) / 2, 0)); };
  // seen from the wrist with the head of the figures towards the case, x runs from left to right
  const T = 1.0, marks = [stroke(-0.8, 0, -0.8, -T), stroke(-0.8, -T, -0.97, -T + 0.2), stroke(-0.1, 0, -0.1, -T), stroke(-0.1, -T, -0.27, -T + 0.2), stroke(0.42, -T, 1.0, -T), stroke(1.0, -T, 0.62, 0)];
  for (const g of marks) out.stamp.push(g.translate(0, -0.15, -R).rotateX(h).translate(0, PIN[0], PIN[1]));
}

// ---- the whole ----------------------------------------------------------------------------------------------------------

/** Side profiles of all seven links of a half, each ground for its own joints. */
export function profiles(L, follow = 1) {
  const n = BAND.segments, whole = wholeLinks(L), turn0 = BAND.heading0 - BAND.turnEnd, bends = linkBends(whole, turn0, { follow });
  bends.push({ bendA: Math.abs(L.turns[n - 1]), bendB: Math.abs(L.turns[n]) });
  // the corners of a crisp end: smaller outside than against the wrist, as on the macro
  const c = bends.map((b, k) => knuckleLink({ pitch: pitchOf(k), r: R, gap: GAP, ...b, lipTop: 0.42, lipUnder: 0.65, step: 0.75, nArc: 14, nLip: 4 }));
  return { c, whole, turn0 };
}

export function buildBracelet({ M, F = {}, report }) {
  const { L, failures, summary } = solveBand(), { c, whole, turn0 } = profiles(L), N = L.heading.length;
  const lay = (which) => c.map((p, k) => placeLink(L, k, p[which])), outer = lay('outer'), centre = lay('centre');
  const band = checkBand(whole, { outer: outer.slice(0, -1), centre: centre.slice(0, -1), thickness: BAND.thickness, turn0 });
  failures.push(...band.failures);
  // neighbours of a row, and the end link against the first link, must not touch
  let least = Infinity;
  const near = (a, b, name) => { const g = polyGap(a, b); least = Math.min(least, g); if (g < 0.08) failures.push(`${name}: only ${g.toFixed(3)} mm apart`); };
  for (let k = 1; k < N; k++) { near(outer[k - 1], outer[k], `outer bars ${k - 1} and ${k}`); near(centre[k - 1], centre[k], `centre bars ${k - 1} and ${k}`); }
  near(outerPoly(8, false).pts, outer[0], 'end link and first outer bar'); near(centrePoly(3), centre[0], 'end link and first centre bar');
  report.bracelet = { ...summary, failures, band, leastGap: +least.toFixed(3) };
  reportLoop(report, 'bracelet', failures);

  const all = { ...bins(), stamp: [], ends: [] };
  for (const half of [1, -1]) {
    const o = { ...bins(), stamp: [], ends: [] };
    endLink(o);
    o.ends = o.brushed; o.brushed = [];
    o.dark.push(rod(1.45, -BAND.widthLug / 2 + 0.5, BAND.widthLug / 2 - 0.5, ...L.pins[0]));
    for (let k = 0; k < N; k++) {
      const l = bins(), p = pitchOf(k);
      // screws show on the 9 o'clock side of both halves, plain holes on the other; no pin end on links 1 and 2
      const end = k === 0 ? () => null : k >= SCREWED ? (dir) => (dir * half < 0 ? 0.5 + k * 1.1 : null) : null;
      link(l, c[k], p, L.s[k], bandWidth(L.s[k]), bandWidth(L.s[k] + p), end);
      if (k < N - 1) l.dark.push(rod(1.45, -bandWidth(L.s[k + 1]) / 2 + 0.45, bandWidth(L.s[k + 1]) / 2 - 0.45, p));
      const m = new THREE.Matrix4().makeRotationX(L.heading[k]).setPosition(0, ...L.pins[k]);
      for (const b of Object.keys(l)) o[b].push(...l[b].map(g => g.applyMatrix4(m)));
    }
    for (const b of Object.keys(o)) all[b].push(...o[b].map(g => (half < 0 ? g.rotateZ(Math.PI) : g)));
  }
  // The end links' tops lie almost along the main lamp's rays at 6 o'clock, where a shadow map breaks into bands: they take
  // none, and the shade under the bezel is painted (endLink).
  const group = new THREE.Group();
  group.add(mesh(merge(all.brushed), M.brushedAO, 'links'), mesh(merge(all.ends), M.brushedAO, 'end links', false), mesh(merge(all.edge), F.flank, 'polished flanks', false), mesh(merge(all.dark), M.gasket, 'seams'), mesh(merge(all.stamp), M.dark, 'end link number'));
  return { group };
}

