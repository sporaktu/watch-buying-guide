// The integrated three-row bracelet: both halves, from the first pin inside the end of the case to the last links
// before the seam. The loop and where every piece sits are band.js's (solveBand and its layout); nothing here places
// a link by its own arithmetic.
//
// Who builds what. This file: for every segment of both halves (the layout's segments, head links included) the two
// outer links, the polished prism between them, the retention plate and its two screws underneath, the flank screws
// of the removable links, and the centre block on each pin (block k is centred on pin k, at the block's own
// heading); and at each end of the case the end piece screwed on underneath. clasp.js: the one centre
// block on the seam (the layout's block with seam: true) with its emblem, the seam's pin, the bridge under it, the
// two blades with their hinges and pivots, the catch and the two push buttons.
//
// How one segment is made (JLC's front picture at 73 px/mm, Time+Tide's and Monochrome's close-ups):
//   - Each OUTER LINK is one pitch long and tapers with the bracelet (w0 at its pin, w1 at the next). Its top is
//     brushed along the bracelet. Three polished cuts: a 45 degree bevel along the outer edge; at the end nearer the
//     case a flat triangular facet that falls towards the joint, 1 mm long at the outer edge and next to nothing at
//     the inner one, mitred into the bevel (JLC's "V-shaped bevels"); and a fine chamfer round the V notch in the
//     inner edge that takes the prism's point.
//   - The PRISM is two flat mirror facets meeting in a ridge that runs across the bracelet from point to point. The
//     points reach BAND.prismTip into the outer rows. Each facet is one plane, so the ridge is level right out to the
//     points (see the note on prismDrop below).
//   - The CENTRE BLOCK is brushed along the bracelet, with a polished chamfer across each end.
//   - Underneath: links chamfered at their ends, leaning back below the pin line (BAND.relief) so the joints can
//     turn; across the middle of each segment the oblong retention plate that holds the prism, with a slotted screw
//     near each end (SJX: "two screws a plate").
//   - Hidden steel so that no daylight shows through a hairline: a pin across the full width at each joint, a spine
//     along the centre row through the blocks and the prism, and a web in each gap between two rows. All are inside
//     the links and painted near black; they are only ever seen down a gap.
//
// Everything is built as flat facets with their own normals (a facet is one mirror), in millimetres, in a frame with
// x across the bracelet, y along it from the piece's pin and z out of its top. Brushed faces carry UVs with U along
// the bracelet, so the grain runs along it. Each piece is then moved to its pin and turned to its heading, and one
// half is merged into two geometries (brushed, polished); the other half is the same two, turned half a turn about
// the watch's axis: four draw calls. Loads and builds in node (no canvas, no document): tools/watch3d-loopcheck.mjs
// runs buildBracelet there and reads report.bracelet.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { D, caseUnderAt, caseEnd } from './dims.js';

/** The written figures (band.js's own object, so a trial that changes one changes the loop that is built). */
export const BRACELET = BAND;

// Estimates of this file (not in band.js), from the pictures named above.
export const LINK = {
  facetOuter: 1.0,     // the V facet's length along the link at the outer edge (70 px at 73 px/mm)...
  facetInner: 0.14,    // ...and at the inner edge
  notchGap: 0.07,      // clearance between the prism's point and the notch
  notchBevel: 0.2,     // the polished chamfer round the notch: its two small mirror facets
  ridgeDrop: 0.04,     // the prism's ridge sits this far under the brushed tops
  blockBevel: 0.5,     // the polished chamfer across each end of a centre block: this long, and as deep as the
                       // prism's long edges lie (BAND.prismDrop), so chamfer and facet meet across the hairline
  under: 0.32,         // chamfer of the links' ends and outer edges on the wrist side
  plateHalf: 6.9,      // the retention plate: 13.8 across the bracelet (JLC's picture of the back, pink gold model)...
  plateW: 0.85,        // ...half its width along the bracelet...
  plateProud: 0.12,    // ...and how far it stands out of the underside
  plateScrewR: 0.55,
  flankScrewFrom: 1.25, // a flank screw sits this far from the end of its link that is nearer the clasp (Monochrome's side view)
  flankScrews: 6,      // the last links of each half that could carry them; the one at the seam does not, so five do
  pinR: 0.45,
  endPieceY0: 18.65,   // the end piece under each end of the case: from just outside the case back...
  endPieceY1: 19.9,    // ...to where the first centre block's underside takes over
  endPieceHalfX: 5.2,
  endPieceProud: 0.12,
  endScrewR: 0.75,
};

const T = BRUSH_TILE;

// ---------------------------------------------------------------------------------------------------------------
// Facet soup: triangles with their own normals, UVs and a grey (1 on open faces, darker on faces down a hairline).
// A "kit" is one soup per finish.
const newSoup = () => ({ p: [], n: [], u: [], c: [] });
export const newKit = () => ({ brushed: newSoup(), polished: newSoup() });

/**
 * One triangle, anticlockwise seen from outside. grain 'y': brushed along the bracelet; 'x': across it.
 * normals: three unit normals for a rounded surface; without them the facet is flat.
 */
export function tri(S, a, b, c, shade = 1, grain = 'y', normals = null) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz);
  if (l < 1e-10) return;
  nx /= l; ny /= l; nz /= l;
  const pts = [a, b, c];
  for (let k = 0; k < 3; k++) {
    const q = pts[k], m = normals ? normals[k] : null;
    S.p.push(q[0], q[1], q[2]);
    if (m) S.n.push(m[0], m[1], m[2]); else S.n.push(nx, ny, nz);
    if (grain === 'x') S.u.push(q[0] / T, (q[1] + q[2]) / T);
    else if (Math.abs(ny) > 0.9) S.u.push(q[2] / T, q[0] / T);   // an end face: U must still change across it
    else S.u.push(q[1] / T, (q[0] + q[2]) / T);
    S.c.push(shade, shade, shade);
  }
}

const spec = (s, i) => (typeof s === 'function' ? s(i) : Array.isArray(s) ? s[i] : s);

/** A flat cap over a ring ([x, y, z], anticlockwise seen from +z), with holes. up: it faces +z. */
export function cap(K, ring, up, f, map = null, holes = []) {
  const v2 = (r) => r.map(p => new THREE.Vector2(p[0], p[1]));
  const all = ring.concat(...holes);
  const faces = THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2));
  const P = map ? all.map(map) : all;
  for (const [a, b, c] of faces) {
    const A = all[a], B = all[b], C = all[c];
    const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (ccw === up) tri(K[f.m], P[a], P[b], P[c], f.s, f.g); else tri(K[f.m], P[a], P[c], P[b], f.s, f.g);
  }
}

/**
 * A solid as a stack of rings, listed from the top down; every ring has the same number of points [x, y, z],
 * anticlockwise seen from +z. bands[r] is the finish of the faces between ring r and ring r + 1: one { m, s, g }
 * (finish, grey, grain), a list or a function of the edge's index, or null for none. top and bottom are the caps'
 * finishes. map moves every point into place (it must not mirror).
 */
export function stack(K, rings, bands, top = null, bottom = null, map = null) {
  const R = map ? rings.map(r => r.map(map)) : rings, n = R[0].length;
  for (let r = 0; r + 1 < R.length; r++) {
    const A = R[r], B = R[r + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, f = spec(bands[r], i);
      if (!f) continue;
      tri(K[f.m], B[i], B[j], A[j], f.s, f.g); tri(K[f.m], B[i], A[j], A[i], f.s, f.g);
    }
  }
  if (top) cap(K, rings[0], true, top, map);
  if (bottom) cap(K, rings[rings.length - 1], false, bottom, map);
}

const rect = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

/** A plain box, one finish and grey. */
export function box(K, x0, x1, y0, y1, z0, z1, f) {
  stack(K, [rect(x0, x1, y0, y1, z1), rect(x0, x1, y0, y1, z0)], [f], f, f);
}

/** A round bar along x from x0 to x1 about (y, z), smooth round its girth. */
export function cylX(S, x0, x1, y, z, r, shade = 1, n = 16, ends = true) {
  const pt = (x, t) => [x, y + r * Math.cos(t), z + r * Math.sin(t)], nr = (t) => [0, Math.cos(t), Math.sin(t)];
  for (let i = 0; i < n; i++) {
    const t0 = 2 * Math.PI * i / n, t1 = 2 * Math.PI * (i + 1) / n;
    tri(S, pt(x0, t0), pt(x0, t1), pt(x1, t1), shade, 'x', [nr(t0), nr(t1), nr(t1)]);
    tri(S, pt(x0, t0), pt(x1, t1), pt(x1, t0), shade, 'x', [nr(t0), nr(t1), nr(t0)]);
    if (ends) {
      tri(S, [x1, y, z], pt(x1, t0), pt(x1, t1), shade, 'x');
      tri(S, [x0, y, z], pt(x0, t1), pt(x0, t0), shade, 'x');
    }
  }
}

/**
 * A slotted screw head standing `proud` of a face: two polished half-moons with a chamfered rim, and the dark floor
 * of the slot between them. c is the centre on the face, (e1, e2, n) a right-handed frame with n out of the face.
 */
export function screw(K, c, e1, e2, n, r, proud = 0.1, turn = 0, slot = 0.17) {
  const map = (p) => [c[0] + e1[0] * p[0] + e2[0] * p[1] + n[0] * p[2], c[1] + e1[1] * p[0] + e2[1] * p[1] + n[1] * p[2], c[2] + e1[2] * p[0] + e2[2] * p[1] + n[2] * p[2]];
  const a0 = Math.asin(slot / 2 / r), N = 8, ch = Math.min(0.06, r * 0.12);
  for (const side of [0, Math.PI]) {
    const moon = [];
    for (let i = 0; i <= N; i++) { const t = turn + side + a0 + (Math.PI - 2 * a0) * i / N; moon.push([r * Math.cos(t), r * Math.sin(t)]); }
    const top = insetPoly(moon, ch);
    const at = (poly, h) => poly.map(p => [p[0], p[1], h]);
    stack(K, [at(top, proud), at(moon, proud - ch), at(moon, -0.06)],
      [{ m: 'polished', s: 1 }, (i) => ({ m: 'polished', s: i === N ? 0.25 : 0.85 })], { m: 'polished', s: 1 }, null, map);
  }
  const floor = [];
  for (let i = 0; i < 12; i++) { const t = 2 * Math.PI * i / 12; floor.push([r * 0.97 * Math.cos(t), r * 0.97 * Math.sin(t), proud - 0.09]); }
  cap(K, floor, true, { m: 'polished', s: 0.16 }, map);
}

/** Append soup b to soup a, after fn has moved each point and turned each normal (fn(p, isNormal) -> [x, y, z]). */
function append(a, b, fn = null) {
  for (let i = 0; i < b.p.length; i += 3) {
    const p = [b.p[i], b.p[i + 1], b.p[i + 2]], n = [b.n[i], b.n[i + 1], b.n[i + 2]];
    const q = fn ? fn(p, false) : p, m = fn ? fn(n, true) : n;
    a.p.push(q[0], q[1], q[2]); a.n.push(m[0], m[1], m[2]);
  }
  a.u.push(...b.u); a.c.push(...b.c);
}

/** The same kit mirrored in x (left for right): the triangles are turned over so they still face out. */
function mirrored(K) {
  const out = newKit();
  for (const m of Object.keys(K)) {
    const s = K[m], o = out[m];
    for (let t = 0; t < s.p.length / 9; t++) {
      for (const k of [0, 2, 1]) {
        const i = (t * 3 + k) * 3, j = (t * 3 + k) * 2;
        o.p.push(-s.p[i], s.p[i + 1], s.p[i + 2]); o.n.push(-s.n[i], s.n[i + 1], s.n[i + 2]);
        o.u.push(s.u[j], s.u[j + 1]); o.c.push(s.c[i], s.c[i + 1], s.c[i + 2]);
      }
    }
  }
  return out;
}

export function addKit(K, other, fn = null) { for (const m of Object.keys(other)) append(K[m], other[m], fn); }

export function toGeo(S) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3));
  return g;
}

export function kitMeshes(K, M, name) {
  const out = [];
  for (const [m, mat] of [['brushed', M.brushedAO], ['polished', M.polishedAO]]) {
    if (!K[m].p.length) continue;
    const mesh = new THREE.Mesh(toGeo(K[m]), mat);
    mesh.name = `${name}, ${m}`; mesh.castShadow = true; mesh.receiveShadow = true;
    out.push(mesh);
  }
  return out;
}

const BR = (s = 1, g = 'y') => ({ m: 'brushed', s, g });
const PO = (s = 1) => ({ m: 'polished', s });
const HIDDEN = BR(0.05);   // steel that is only ever seen down a hairline

// ---------------------------------------------------------------------------------------------------------------
// The pieces.

/** The right-hand outer link of a segment, w0 wide at its pin (y = 0) and w1 at the next (y = pitch). */
function outerLink(K, w0, w1, B = BAND) {
  const P = B.pitch, UP = B.thicknessUp, DOWN = B.thicknessDown, bev = B.edgeBevel;
  const c = B.rowCentre / 2, xi = rowsAt(w0, B)[2].x0, e0 = B.endGap / 2, e1 = P - B.endGap / 2;
  const xo = (y) => (w0 + (w1 - w0) * y / P) / 2;
  // the outer edge, its direction and the way in from it
  const dl = Math.hypot(xo(e1) - xo(e0), e1 - e0), d = [(xo(e1) - xo(e0)) / dl, (e1 - e0) / dl], inn = [-d[1], d[0]];
  const offs = (y) => { const t = (y - e0 - bev * inn[1]) / d[1]; return [xo(e0) + bev * inn[0] + t * d[0], y]; };
  // the notch for the prism's point: parallel to the point's two edges, notchGap clear of them
  const h = B.prismLen / 2, tip = B.prismTip, Lt = Math.hypot(tip, h);
  const notch = (gap) => {
    const t = (xi - c - gap * h / Lt) / (tip / Lt);
    return { y: h + gap * tip / Lt - t * h / Lt, x: c + gap * h / Lt + ((h + gap * tip / Lt) / (h / Lt)) * tip / Lt };
  };
  const n0 = notch(LINK.notchGap), n1 = notch(LINK.notchGap + LINK.notchBevel), ym = P / 2;
  // the full outline: near inner, near outer, far outer, far inner, then the notch (far side, point, near side)
  const S = [[xi, e0], [xo(e0), e0], [xo(e1), e1], [xi, e1], [xi, ym + n0.y], [n0.x, ym], [xi, ym - n0.y]];
  // the brushed top: inside the bevel, the V facet and the notch's chamfer
  const t1 = offs(e0 + LINK.facetOuter), t2 = offs(e1);
  const Tp = [[xi, e0 + LINK.facetInner], t1, t2, [xi, e1], [xi, ym + n1.y], [n1.x, ym], [xi, ym - n1.y]];
  // The V facet is one plane through its upper edge (on the top) and the bevel's lower corner: that fixes how far it
  // has fallen at the inner corner.
  const ex = Tp[1][0] - Tp[0][0], ey = Tp[1][1] - Tp[0][1], el = Math.hypot(ex, ey), m = [ey / el, -ex / el];
  const dist = (p) => (p[0] - Tp[0][0]) * m[0] + (p[1] - Tp[0][1]) * m[1];
  const drop0 = bev * dist(S[0]) / dist(S[1]);
  const zs = [UP - drop0, UP - bev, UP - bev, UP, UP - LINK.notchBevel, UP - LINK.notchBevel, UP - LINK.notchBevel];
  // below the pin line the ends lean back, and the wrist-side edges are chamfered
  const rb = LINK.under, zb = -DOWN + rb, lean = Math.tan(B.relief) * (DOWN - rb);
  const lower = (a, r) => [[xi, e0 + a], [xo(e0 + a) - r, e0 + a], [xo(e1 - a) - r, e1 - a], [xi, e1 - a], S[4], S[5], S[6]];
  const at = (ring, z) => ring.map((p, i) => [p[0], p[1], Array.isArray(z) ? z[i] : z]);
  const gap = 0.38, wall = [BR(gap), BR(1), BR(gap), BR(0.33), BR(0.5), BR(0.5), BR(0.33)];
  stack(K,
    [at(Tp, UP), at(S, zs), at(S, 0), at(lower(lean, 0), zb), at(lower(lean + rb, rb), -DOWN)],
    [[PO(), PO(), BR(gap), BR(0.33), PO(), PO(), BR(0.33)], wall, wall, [BR(0.75), BR(1), BR(0.75), BR(0.33), BR(0.5), BR(0.5), BR(0.33)]],
    BR(1), BR(1));
  return { xi, xo, e0, e1 };
}

/** The prism across the middle of a segment: two mirror facets and the ridge between them. */
function prism(K, B = BAND) {
  const c = B.rowCentre / 2, h = B.prismLen / 2, a = c + B.prismTip, ym = B.pitch / 2;
  const zr = B.thicknessUp - LINK.ridgeDrop, zl = B.thicknessUp - B.prismDrop, zb = -B.thicknessDown + 0.03;
  const pts = [[-c, ym - h, zl], [c, ym - h, zl], [a, ym, zr], [c, ym + h, zl], [-c, ym + h, zl], [-a, ym, zr]];
  tri(K.polished, pts[0], pts[1], pts[2]); tri(K.polished, pts[0], pts[2], pts[5]);
  tri(K.polished, pts[5], pts[2], pts[3]); tri(K.polished, pts[5], pts[3], pts[4]);
  stack(K, [pts, pts.map(p => [p[0], p[1], zb])], [PO(0.45)], null, BR(0.6));
}

/**
 * A centre block about its own pin (the origin): brushed top and underside, a polished chamfer across each end.
 * emblem: an outline ([x, y], anticlockwise) engraved in the top as a fine groove, for the block on the seam.
 */
export function blockSolid(K, B = BAND, emblem = null) {
  const UP = B.thicknessUp, DOWN = B.thicknessDown, hx = rowsAt(B.widthClasp, B)[1].x1, hy = B.blockLen / 2;
  const rb = LINK.under, lean = Math.tan(B.relief) * (DOWN - rb);
  const r = (y, z) => rect(-hx, hx, -y, y, z);
  const ends = (a, b) => [a, b, a, b];   // edges 0 and 2 are the two ends, 1 and 3 the sides in the row gaps
  const top = r(hy - LINK.blockBevel, UP);
  stack(K,
    [top, r(hy, UP - B.prismDrop), r(hy, 0), r(hy - lean, -DOWN + rb), r(hy - lean - rb, -DOWN)],
    [ends(PO(), BR(0.33)), ends(BR(0.42), BR(0.33)), ends(BR(0.42), BR(0.33)), ends(BR(0.75), BR(0.33))],
    emblem ? null : BR(1), BR(1));
  if (emblem) {
    // engraved as the real one is: a fine groove round the outline, the steel inside it left at the top's height
    const depth = 0.07, groove = 0.1, inner = insetPoly(emblem, groove);
    const at = (r, z) => r.map(p => [p[0], p[1], z]);
    const O1 = at(emblem, UP), O0 = at(emblem, UP - depth), I1 = at(inner, UP), I0 = at(inner, UP - depth), n = emblem.length;
    cap(K, top, true, BR(1), null, [O1]);
    cap(K, O0, true, BR(0.3), null, [I0]);
    cap(K, I1, true, BR(1));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(K.polished, O0[j], O0[i], O1[i], 0.6); tri(K.polished, O0[j], O1[i], O1[j], 0.6);   // facing in
      tri(K.polished, I0[i], I0[j], I1[j], 0.6); tri(K.polished, I0[i], I1[j], I1[i], 0.6);   // facing out
    }
  }
  return { hx, hy };
}

/** The retention plate under a segment and its two screws. They face the wrist, so the frame is turned over. */
function retentionPlate(K, half, seed, B = BAND) {
  const ym = B.pitch / 2, z0 = -B.thicknessDown, hw = LINK.plateW, L = half - hw, N = 8, ch = 0.08;
  const outline = [];
  for (let i = 0; i <= N; i++) { const t = -Math.PI / 2 + Math.PI * i / N; outline.push([L + hw * Math.cos(t), hw * Math.sin(t)]); }
  for (let i = 0; i <= N; i++) { const t = Math.PI / 2 + Math.PI * i / N; outline.push([-L + hw * Math.cos(t), hw * Math.sin(t)]); }
  const map = (p) => [p[0], ym - p[1], z0 - p[2]];
  const at = (poly, hgt) => poly.map(p => [p[0], p[1], hgt]);
  stack(K, [at(insetPoly(outline, ch), LINK.plateProud), at(outline, LINK.plateProud - ch), at(outline, -0.2)],
    [PO(), BR(0.8, 'x')], BR(1, 'x'), null, map);
  for (const s of [-1, 1]) {
    screw(K, [s * (L - 0.45), ym, z0 - LINK.plateProud], [1, 0, 0], [0, -1, 0], [0, 0, -1], LINK.plateScrewR, 0.07, 0.6 + seed * 1.7 + s * 0.9);
  }
}

/** Everything of one segment but its centre block: { brushed, polished } soups in the segment's frame. */
function segmentKit(seg, total, B = BAND) {
  const K = newKit(), P = B.pitch, right = newKit();
  const o = outerLink(right, seg.w0, seg.w1, B);
  const xMid = o.xo(P / 2);
  // the flank screw of a removable link, near the end towards the clasp
  // (not the link at the seam: the clasp's push button is on its flank)
  if (seg.k >= total - LINK.flankScrews && seg.k < total - 1 && Math.abs(seg.w0 - seg.w1) < 1e-6) {
    screw(right, [o.xo(P), P - LINK.flankScrewFrom, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0], B.screwR, 0.1, 0.5 + seg.k * 1.3);
  }
  addKit(K, right); addKit(K, mirrored(right));
  prism(K, B);
  retentionPlate(K, Math.min(LINK.plateHalf, xMid - 1.2), seg.k, B);
  // hidden steel: the web in each row gap, the spine along the centre row, the pin at this segment's joint
  const c = B.rowCentre / 2;
  for (const s of [-1, 1]) box(K, s * c + (s < 0 ? -0.1 : -0.04), s * c + (s < 0 ? 0.04 : 0.1), 0.15, P - 0.15, -B.thicknessDown + 0.4, B.thicknessUp - B.prismDrop - 0.06, HIDDEN);
  box(K, -c + 0.5, c - 0.5, 0, P, -0.3, 0.3, HIDDEN);
  if (seg.k > 0) cylX(K.brushed, -seg.w0 / 2 + 0.45, seg.w0 / 2 - 0.45, 0, 0, LINK.pinR, 0.22, 12);
  // Segment 0 butts on the end of the case with a small gap (band.js checks it): a tongue from each outer link runs
  // on inside the case, so the gap is not a slit to see through.
  else for (const s of [-1, 1]) box(K, Math.min(s * (c + 0.6), s * (seg.w0 / 2 - 0.7)), Math.max(s * (c + 0.6), s * (seg.w0 / 2 - 0.7)), -0.7, 0.6, -1.2, 0.5, HIDDEN);
  return K;
}

/**
 * The end piece under one end of the case, in the watch's own frame (12 o'clock end): a small block that closes the
 * notch from below, its underside 0.12 proud of the case's, held by one slotted screw. Its inner edge follows the
 * round case back, just outside it.
 */
function endPiece(K) {
  const hx = LINK.endPieceHalfX, y0 = LINK.endPieceY0, y1 = LINK.endPieceY1, pr = LINK.endPieceProud;
  // its underside is one plane through the case's underside at its two ends
  const za = caseUnderAt(y0) - pr, zb = caseUnderAt(y1) - pr, slope = (zb - za) / (y1 - y0);
  const zAt = (y) => za + (y - y0) * slope;
  const R = Math.hypot(0, y0), a = Math.asin(hx / R), N = 8, plan = [];
  for (let i = 0; i <= N; i++) { const t = -a + 2 * a * i / N; plan.push([R * Math.sin(t), R * Math.cos(t)]); }   // inner edge, -x to +x
  plan.push([hx, y1], [-hx, y1]);
  // Seen from below (it faces -z): turn the frame over about y so the ring is anticlockwise from outside.
  const ring = plan.map(p => [-p[0], p[1]]).reverse();
  const map = (p) => [-p[0], p[1], -p[2]];
  const at = (poly, lift) => poly.map(p => [p[0], p[1], -(zAt(p[1]) + lift)]);
  stack(K, [at(insetPoly(ring, 0.1), 0), at(ring, 0.1), at(ring, 1.0)], [PO(), BR(0.8)], BR(1), null, map);
  const l = Math.hypot(1, slope), n = [0, slope / l, -1 / l], e2 = [0, -1 / l, -slope / l];   // out of its underside
  const ys = (y0 + y1) / 2 + 0.05;
  screw(K, [0, ys, zAt(ys)], [1, 0, 0], e2, n, LINK.endScrewR, 0.08, 0.35);
  return { za, zb, zAt };
}

const count = (K) => (K.brushed.p.length + K.polished.p.length) / 9;

export async function buildBracelet({ M, F = {}, renderer = null, frozen = false, report = null } = {}) {
  const group = new THREE.Group();
  group.name = 'bracelet';
  // The loop first, and its figures into the report before anything is modelled: the loop check reads them.
  let solved = null;
  const failures = [];
  try { solved = solveBand(); failures.push(...solved.failures); } catch (e) { failures.push(String((e && e.message) || e)); }
  if (report) report.bracelet = solved ? { ...solved.summary, failures } : { failures };
  if (!solved) { reportLoop(report, 'bracelet', failures); return { group }; }
  const { layout, L } = solved, B = BAND, own = [];
  const segs = layout.segments, blocks = layout.blocks.filter(b => !b.seam);

  // --- this file's own checks ---
  const E = caseEnd(), b0 = layout.blocks[0], hxBlock = rowsAt(B.widthLug, B)[1].x1;
  if (hxBlock > D.notchHalfX - 0.05) own.push(`the first centre block is ${(2 * hxBlock).toFixed(2)} wide, too wide for the notch (${2 * D.notchHalfX})`);
  const topIn = b0.pin[0] - (B.blockLen / 2 - LINK.blockBevel) * Math.cos(b0.heading) - B.thicknessUp * Math.sin(b0.heading);
  if (topIn < D.notchY + 0.1) own.push(`the first centre block's brushed top starts at y ${topIn.toFixed(2)}, inside the wall of the notch at ${D.notchY}`);
  if (b0.pin[0] + (B.blockLen / 2) * Math.cos(b0.heading) < D.caseEndY) own.push('the first centre block does not reach out of the notch');
  segs.forEach((s) => {
    if (s.w1 > s.w0 + 1e-9) own.push(`link ${s.k + 1} widens towards the clasp`);
    const room = rowsAt(Math.min(s.w0, s.w1), B)[2];
    if (room.x1 - room.x0 < B.prismTip + LINK.notchGap + LINK.notchBevel + B.edgeBevel + 0.3) own.push(`link ${s.k + 1}'s outer row is too narrow for the prism's point and the bevel`);
  });
  if (segs.length && Math.abs(segs[0].w0 / 2 - D.caseEndX) > 0.02) own.push(`the first link is ${segs[0].w0.toFixed(2)} wide, not the ${2 * D.caseEndX} of the end of the case`);
  if (segs.length && Math.abs(segs[0].heading - Math.atan2(E.dir[1], E.dir[0])) > 0.006) own.push('the first link does not leave square to the end face of the case');
  if (LINK.endPieceY0 < D.backR + 0.02) own.push('the end piece runs under the case back');
  if (LINK.endPieceY0 > D.notchY - 0.2 || LINK.endPieceHalfX > D.notchHalfX) own.push('the end piece does not overlap the underside of the case inside the notch');

  // --- geometry: one half, every piece moved to its pin and turned to its heading, merged by finish; the other
  // half is the same two geometries turned half a turn about the watch's axis ---
  const placed = (pin, heading) => {
    const c = Math.cos(heading), s = Math.sin(heading);
    return (p, isNormal) => [p[0], p[1] * c - p[2] * s + (isNormal ? 0 : pin[0]), p[1] * s + p[2] * c + (isNormal ? 0 : pin[1])];
  };
  const block = newKit();
  blockSolid(block, B);
  const kits = new Map();
  const keyOf = (s) => `${s.w0.toFixed(4)}|${s.w1.toFixed(4)}|${s.k === 0}|${s.k >= segs.length - LINK.flankScrews ? s.k : -1}`;   // the screws' slots are turned differently
  const H = newKit();
  endPiece(H);
  for (const s of segs) {
    const key = keyOf(s);
    if (!kits.has(key)) kits.set(key, segmentKit(s, segs.length, B));
    addKit(H, kits.get(key), placed(s.pin, s.heading));
  }
  // block k is centred on pin k, at the mean heading of the two segments it joins
  for (const b of blocks) addKit(H, block, placed(b.pin, b.heading));
  const meshes = kitMeshes(H, M, 'links');
  const triangles = 2 * count(H);
  let draws = 0;
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? "bracelet, 12 o'clock half" : "bracelet, 6 o'clock half";
    half.rotation.z = h * Math.PI;
    for (const m of meshes) {
      const c = h === 0 ? m : new THREE.Mesh(m.geometry, m.material);
      c.name = m.name; c.castShadow = c.receiveShadow = true;
      half.add(c); draws++;
    }
    group.add(half);
  }
  if (report) Object.assign(report.bracelet, { triangles, drawCalls: draws, sharedLinkShapes: kits.size });
  if (triangles > 120000) own.push(`${triangles} triangles, more than its share`);
  failures.push(...own);
  reportLoop(report, 'bracelet', failures);
  return { group, loop: L, layout };
}
