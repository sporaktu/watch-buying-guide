// The Oyster bracelet's links and its two end links. The loop itself is band.js's (solveBand); the clasp, from pin 9 of
// one half to pin 9 of the other, is clasp.js's.
//
// A "segment" is the rigid body between two neighbouring pins. Even segments carry the pair of brushed outer links, odd
// segments the polished centre link; every link is two pitches long and overhangs each of its pins by RHO, so in each
// row the links lie end to end with the gap over the middle of the segment in between.
//
// Seen from the side a link is a flat-topped lozenge. Above the pin line its end is a square face under a round corner;
// below it the end is an arc about the pin for RELIEF, then a flat facet tangent to that arc. That is exactly the shape
// which stays behind the middle of the gap however far the joint turns, up to RELIEF, so two links in a row cannot meet.
//
// Each link is built in its own frame (+Y along the segment, +Z outward), turned to its heading, moved to its pin, and
// merged with the others of its finish: one geometry a finish for a half, drawn twice (the second half is the first
// turned half a turn about Z). So the links are not separate objects; the pose is baked.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, lathe, merge, rng } from '../../kit/geo.js';
import { BAND, RHO, ROW_FINISH, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
const LEN = P + 2 * RHO;    // a link, end to end

// Sizes only this file uses, mm.
const RELIEF = 23 * DEG;    // a joint may turn this far before two links of a row would touch (the loop's most is 21.6)
const R_TOP = 1.15;         // the round corner at each end of a link's top, seen from the side
const R_FOOT = 0.5;         // where the relief facet runs into the underside
const CROWN_ALONG = 0.09;   // the top is this much lower at a link's ends than in its middle
const CROWN_OUTER = 0.045, CROWN_CENTRE = 0.10;   // and at its two long edges: brushed outer links, polished centre links
const EDGE_OUTER = 0.34;    // radius of the polished edge between an outer link's top and the bracelet's side
const EDGE_HAIR = 0.10;     // radius of an edge beside the hairline between two rows
const DOME = 0.10;          // the polished side face stands this far out in its middle: a flat one mirrors one patch
const HAIR_GREY = 0.3;      // shade of a face down in a hairline
// The dark fillers are thicker than the slots they shut, so their faces are inside the steel on both sides: the bar
// in each gap between two links of a row (an end is never further than 0.041 behind the gap's own face between
// BAR_V0 and BAR_V1, however the joint is turned, and its crown and round edge draw it back 0.2 more at the row's
// edges; its top is at the pin line, well down the slot), and the sheet in each hairline, a link's outline drawn in.
const BAR_T = 0.64, BAR_V0 = -0.45, BAR_V1 = 0;
const BAR_EDGE = 0.15;      // a bar stops this far inside the bracelet's polished side
const PLATE_IN = 0.28, PLATE_T = B.rowGap + 0.04;
const LUG_HAIR = [-0.012, 0.047];                    // the sheet between a shoulder and the lug beside it, from the shoulder's side
const PATCH_U = 0.5, PATCH_V0 = -0.8, PATCH_V1 = 0.45;   // the patch that joins two such sheets: half length, depth
const SCREW_R = 0.8, PIN_END_R = 0.55, SCREW_LINKS = 3;   // slotted heads on the last outer pairs before the clasp
// The end link (estimates of this file):
const WALL_R = 19.35;       // LEAD: the round case wall between the lugs, as case.js has it (the brief said about 19.45)
const END_IN_T = 17.6, END_IN_S = 15.9;   // the tongue and the shoulders run in to these y, inside that wall
const END_FLOOR = 0.14;     // the end link's underside sits this far above the lugs' undersides
const KNUCKLE = 1.1;        // steel under the first pin (a link has DOWN there): keeps the end link's hang small
const R_SHOULDER = 0.9, R_HEEL = 0.4;     // round corners of a shoulder's outer face: at its top, at its foot

const NEAR_X = 0.05, NEAR_G = 0.975;   // the extra column beside a round edge: mm on the skin, share of the way out on a side face

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** Grey for a point in a groove `w` mm wide: how much of the room it still sees. For the AO materials. */
const occl = (w) => 0.12 + 0.88 * smooth((w - 0.1) / 1.4);
const softmin = (a, b, e = 1e-4) => 0.5 * (a + b - Math.sqrt((a - b) * (a - b) + e));

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}

// ---------------------------------------------------------------------------------------------------------------
// Profiles: closed polygons of [y, z], anticlockwise seen from +X.

/** Round the corners of a closed polygon of [y, z, radius, steps]; a point with no radius is kept as it is. */
function roundCorners(pts) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] || 0, steps = p[3] || 8;
    if (r <= 0) { out.push([p[0], p[1]]); continue; }
    let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    ax /= la; ay /= la; bx /= lb; by /= lb;
    const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2;
    const d = Math.min(r / Math.tan(half), la * 0.95, lb * 0.95), rr = d * Math.tan(half);
    const mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my);
    const cx = p[0] + (mx / ml) * (rr / Math.sin(half)), cy = p[1] + (my / ml) * (rr / Math.sin(half));
    const s0 = Math.atan2(p[1] + ay * d - cy, p[0] + ax * d - cx);
    let da = Math.atan2(p[1] + by * d - cy, p[0] + bx * d - cx) - s0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= steps; k++) { const t = s0 + da * (k / steps); out.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); }
  }
  return out;
}

/**
 * Cut long edges into pieces no longer than `max`, with one more point `near` inside each end: a flat that meets a
 * curve needs a point close to the join, or the curve's normals bleed across the flat and it shades like a pillow.
 */
function densify(poly, max = 0.4, near = 0.05) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-5) continue;   // a doubled point
    out.push([a[0], a[1]]);
    if (l <= 3 * near) continue;
    const fs = [near / l, 1 - near / l], m = Math.ceil(l / max);
    for (let k = 1; k < m; k++) fs.push(k / m);
    fs.sort((p, q) => p - q);
    let last = 0;
    for (const f of fs) {
      if ((f - last) * l < 0.6 * near || (1 - f) * l < 0.6 * near) continue;
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      last = f;
    }
  }
  return out;
}

/** Outward normals of a closed anticlockwise polygon whose points are unevenly spaced: the nearer neighbour counts more. */
function normals2(poly) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], p = poly[i], b = poly[(i + 1) % n];
    const h0 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1e-9, h1 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1e-9;
    const ty = (b[0] - p[0]) * (h0 / h1) + (p[0] - a[0]) * (h1 / h0), tz = (b[1] - p[1]) * (h0 / h1) + (p[1] - a[1]) * (h1 / h0);
    const l = Math.hypot(ty, tz) || 1;
    out.push([tz / l, -ty / l]);
  }
  return out;
}

const insetPoly = (poly, d) => { const nor = normals2(poly); return poly.map((p, i) => [p[0] - nor[i][0] * d, p[1] - nor[i][1] * d]); };

/** Side profile of a link, pins at (0, 0) and (P, 0), outside face up. */
function linkProfile(relief = RELIEF) {
  const ca = Math.cos(relief), sa = Math.sin(relief), na = 6;
  const footU = RHO * ca - ((DOWN - RHO * sa) / ca) * sa;   // where the facet would meet the underside, from the pin
  const pts = [[-footU, -DOWN, R_FOOT, 6], [P + footU, -DOWN, R_FOOT, 6]];
  for (let i = 0; i <= na; i++) { const t = -relief * (1 - i / na); pts.push([P + RHO * Math.cos(t), RHO * Math.sin(t)]); }
  pts.push([P + RHO, UP, R_TOP, 14], [-RHO, UP, R_TOP, 14]);
  for (let i = 0; i <= na; i++) { const t = Math.PI + relief * (i / na); pts.push([RHO * Math.cos(t), RHO * Math.sin(t)]); }
  const poly = densify(roundCorners(pts));
  // the slight crown along the top: a smooth change, so it leaves no crease where the corners begin
  for (const p of poly) p[1] -= CROWN_ALONG * ((p[0] - P / 2) / (LEN / 2)) ** 2 * smooth(p[1] / 0.5);
  return poly;
}

// ---------------------------------------------------------------------------------------------------------------
// The surface of a piece: a profile swept across a width, as one grid, so the normals run on from the top over each
// edge into the side face.

/**
 * prof: the side profile. xa(y), xb(y): the piece's two sides. a, b: each side's { r: edge radius, n: steps round it,
 * rings: steps across the side face, dome: how far the face stands out }. crown: sag of the skin at the two edges.
 * Returns the grid { P, N, rows, m, kinds, n } with columns from the middle of side a's face to the middle of side b's.
 */
function sweep(prof, xa, xb, { a, b, crown = 0, nTop = 6 }) {
  const n = prof.length, nor = normals2(prof), kinds = [];
  // One more column close beside each round edge, on the skin and on the side face: without it the edge's normals
  // bleed a millimetre into the flat beside it.
  for (let k = 0; k < a.rings; k++) kinds.push({ cap: -1, g: k / a.rings });
  kinds.push({ cap: -1, g: NEAR_G });
  for (let k = 0; k <= a.n; k++) kinds.push({ fil: -1, phi: (Math.PI / 2) * (1 - k / a.n) });
  kinds.push({ t: 0, near: -1 });
  for (let k = 1; k < nTop; k++) kinds.push({ t: k / nTop });
  kinds.push({ t: 1, near: 1 });
  for (let k = 0; k <= b.n; k++) kinds.push({ fil: 1, phi: (Math.PI / 2) * (k / b.n) });
  kinds.push({ cap: 1, g: NEAR_G });
  for (let k = b.rings - 1; k >= 0; k--) kinds.push({ cap: 1, g: k / b.rings });
  const m = kinds.length, rows = n + 1;
  const ringOf = (e) => prof.map((p, i) => [p[0] - nor[i][0] * (e.r + crown), p[1] - nor[i][1] * (e.r + crown)]);
  const centreOf = (r) => { let y = 0, z = 0; for (const p of r) { y += p[0] / n; z += p[1] / n; } return [y, z]; };
  const ringA = ringOf(a), ringB = ringOf(b), cA = centreOf(ringA), cB = centreOf(ringB);
  const Pn = new Float32Array(rows * m * 3), N = new Float32Array(rows * m * 3);
  for (let i = 0; i < rows; i++) {
    const ii = i % n, y0 = prof[ii][0], z0 = prof[ii][1], A = xa(y0), Bx = xb(y0), half = (Bx - A) / 2, mid = (A + Bx) / 2;
    for (let j = 0; j < m; j++) {
      const q = kinds[j], o = (i * m + j) * 3;
      let x, y, z;
      if (q.cap) {
        const r = q.cap < 0 ? ringA[ii] : ringB[ii], c = q.cap < 0 ? cA : cB, e = q.cap < 0 ? a : b;
        y = c[0] + (r[0] - c[0]) * q.g; z = c[1] + (r[1] - c[1]) * q.g;
        x = (q.cap < 0 ? xa(y) : xb(y)) + q.cap * (e.dome || 0) * (1 - q.g * q.g);
      } else {
        let d = 0;
        if (q.fil) {
          const r = q.fil < 0 ? a.r : b.r, s = r * (1 - Math.sin(q.phi));
          x = q.fil < 0 ? A + s : Bx - s; d = r * (1 - Math.cos(q.phi));
        } else {
          const fa = -1 + a.r / half, fb = 1 - b.r / half;
          x = mid + half * (fa + (fb - fa) * q.t) - (q.near || 0) * NEAR_X;
        }
        const f = (x - mid) / half;
        d += crown * f * f;
        y = y0 - nor[ii][0] * d; z = z0 - nor[ii][1] * d;
      }
      Pn[o] = x; Pn[o + 1] = y; Pn[o + 2] = z;
    }
  }
  // normals: dP/di x dP/dj, each a difference in which the nearer neighbour counts more
  const d0 = [0, 0, 0], d1 = [0, 0, 0], ti = [0, 0, 0], tj = [0, 0, 0];
  const diff = (k0, k, k1, out) => {
    let h0 = 0, h1 = 0;
    for (let c = 0; c < 3; c++) { d0[c] = Pn[k + c] - Pn[k0 + c]; d1[c] = Pn[k1 + c] - Pn[k + c]; h0 += d0[c] * d0[c]; h1 += d1[c] * d1[c]; }
    h0 = Math.sqrt(h0); h1 = Math.sqrt(h1);
    const w0 = h0 < 1e-9 ? 0 : h1 < 1e-9 ? 1 : h1 / h0, w1 = h1 < 1e-9 ? 0 : h0 < 1e-9 ? 1 : h0 / h1;
    for (let c = 0; c < 3; c++) out[c] = d0[c] * w0 + d1[c] * w1;
  };
  for (let i = 0; i < rows; i++) {
    const ii = i % n, im = (ii + n - 1) % n, ip = (ii + 1) % n;
    for (let j = 0; j < m; j++) {
      const k = (i * m + j) * 3, q = kinds[j];
      diff((im * m + j) * 3, (ii * m + j) * 3, (ip * m + j) * 3, ti);
      diff((ii * m + Math.max(j - 1, 0)) * 3, (ii * m + j) * 3, (ii * m + Math.min(j + 1, m - 1)) * 3, tj);
      let nx = ti[1] * tj[2] - ti[2] * tj[1], ny = ti[2] * tj[0] - ti[0] * tj[2], nz = ti[0] * tj[1] - ti[1] * tj[0];
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-9 || (q.cap && q.g === 0)) { nx = q.cap || 0; ny = 0; nz = q.cap ? 0 : 1; } else { nx /= l; ny /= l; nz /= l; }
      N[k] = nx; N[k + 1] = ny; N[k + 2] = nz;
    }
  }
  return { P: Pn, N, rows, m, n, kinds };
}

/** Columns j0..j1 (and rows i0..i1) of a swept grid as a geometry. uv(i, j, x, out) and grey(i, j) are asked for every vertex. */
function strip(G, j0, j1, uv, grey, i0 = 0, i1 = G.rows - 1) {
  const w = j1 - j0 + 1, h = i1 - i0 + 1, count = h * w;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), tex = new Float32Array(count * 2), col = new Float32Array(count * 3);
  const t2 = [0, 0], idx = [];
  for (let i = i0; i <= i1; i++) {
    for (let jj = 0; jj < w; jj++) {
      const k = (i - i0) * w + jj, s = (i * G.m + j0 + jj) * 3;
      for (let c = 0; c < 3; c++) { pos[k * 3 + c] = G.P[s + c]; nor[k * 3 + c] = G.N[s + c]; }
      uv(i, j0 + jj, G.P[s], t2); tex[k * 2] = t2[0]; tex[k * 2 + 1] = t2[1];
      col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = grey(i, j0 + jj);
      if (i < i1 && jj < w - 1) { const a = k, b = k + w, c = k + w + 1, d = k + 1; idx.push(a, b, d, b, c, d); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(tex, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/**
 * One piece of steel: `prof` swept from xa to xb. shade[i] is the grey of profile point i on the skin. A side marked
 * `bright` is the bracelet's own edge: its round edge and side face are polished and domed, whatever the skin's
 * finish; the other sides face a hairline and are in shade. With `satinUnder`, the direction [y, z] that is down
 * for this piece, the part of the skin that faces the wrist is given apart, as `under` (a polished centre link is
 * satin underneath). Returns { skin, under, polished }.
 */
function piece(prof, shade, xa, xb, { a, b, crown, nTop, uOff = 0, satinUnder = null }) {
  const G = sweep(prof, xa, xb, { a, b, crown, nTop }), n = G.n, kinds = G.kinds;
  const len = [0];
  for (let i = 1; i <= n; i++) { const p = prof[i - 1], q = prof[i % n]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const jA0 = a.rings + 1, jA1 = jA0 + a.n, jB0 = jA1 + nTop + 2, jB1 = jB0 + b.n, last = jB1 + b.rings + 1;
  const sA = a.bright ? jA1 - 1 : jA0, sB = b.bright ? jB0 + 1 : jB1;   // where the skin's finish gives way to the side's
  const uv = (i, j, x, out) => { out[0] = (len[i] + uOff) / BRUSH_TILE; out[1] = x / BRUSH_TILE; };
  const grey = (i, j) => {
    const q = kinds[j], s = shade[i % n];
    if (q.cap) return (q.cap < 0 ? a : b).bright ? 0.88 + 0.1 * (1 - q.g) : HAIR_GREY;
    if (q.fil) { const e = q.fil < 0 ? a : b, f = Math.sin(q.phi); return e.bright ? s + (1 - s) * f : s + (Math.min(s, HAIR_GREY) - s) * f * f; }
    return s;
  };
  const skin = [], under = [];
  if (!satinUnder) skin.push(strip(G, sA, sB, uv, grey));
  else {
    const nor = normals2(prof), down = (i) => nor[i % n][0] * satinUnder[0] + nor[i % n][1] * satinUnder[1] > 0.45;
    for (let i = 0; i < n;) {   // runs of rows that face the wrist, and runs that do not
      let e = i;
      while (e < n && down(e) === down(i) && down(e + 1) === down(i)) e++;
      e = Math.min(n, Math.max(e, i + 1));
      (down(i) && down(e) ? under : skin).push(strip(G, sA, sB, uv, grey, i, e));
      i = e;
    }
  }
  return { skin, under, polished: [strip(G, 0, sA, uv, grey), strip(G, sB, last, uv, grey)], G };
}

// ---------------------------------------------------------------------------------------------------------------
// The dark fillers. A hairline between two rows and the gap between two links of a row are slots right through the
// bracelet; a thin dark sheet in each hairline and a dark bar in each gap shut them. Both lie where no link ever comes.

/** A flat-shaded prism: the closed anticlockwise polygon poly ([y, z]) from xa(y) to xb(y). */
function prism(poly, xa, xb) {
  const fa = typeof xa === 'function' ? xa : () => xa, fb = typeof xb === 'function' ? xb : () => xb;
  const clean = poly.filter((p, i) => { const q = poly[(i + poly.length - 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  const n = clean.length, pos = [];
  const A = clean.map(p => [fa(p[0]), p[0], p[1]]), C = clean.map(p => [fb(p[0]), p[0], p[1]]);
  const tri = (p, q, r) => pos.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2]);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], C[j]); tri(A[i], C[j], C[i]); }
  for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(clean.map(v => new THREE.Vector2(v[0], v[1])), [])) {
    const ccw = (clean[q][0] - clean[p][0]) * (clean[r][1] - clean[p][1]) - (clean[r][0] - clean[p][0]) * (clean[q][1] - clean[p][1]) > 0;
    if (ccw) { tri(C[p], C[q], C[r]); tri(A[p], A[r], A[q]); } else { tri(C[p], C[r], C[q]); tri(A[p], A[q], A[r]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** A kit geometry made fit to merge with the prisms: no index, no colours. */
function plain(g) { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('color'); return o; }

const boxYZ = (y0, y1, z0, z1) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]];

// ---------------------------------------------------------------------------------------------------------------
// Links

const SIDE_HAIR = { r: EDGE_HAIR, n: 2, rings: 1, dome: 0, bright: false };
const sideBright = (dome) => ({ r: EDGE_OUTER, n: 6, rings: 4, dome, bright: true });

/** The face of a domed side at (y, z): how far it stands out there. */
function domeAt(G, side, y, z, dome) {
  const j = side < 0 ? 0 : G.m - 1, jr = side < 0 ? G.kinds.findIndex(q => q.fil) : G.m - 1 - [...G.kinds].reverse().findIndex(q => q.fil);
  const cy = G.P[j * 3 + 1], cz = G.P[j * 3 + 2], want = Math.atan2(z - cz, y - cy);
  let best = 9, reach = 1;
  for (let i = 0; i < G.n; i++) {
    const o = (i * G.m + jr) * 3, dy = G.P[o + 1] - cy, dz = G.P[o + 2] - cz;
    let d = Math.abs(Math.atan2(dz, dy) - want); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d < best) { best = d; reach = Math.hypot(dy, dz); }
  }
  const g = Math.min(1, Math.hypot(y - cy, z - cz) / reach);
  return dome * (1 - g * g);
}

/** A screw's slotted head (side +1) or the plain end of its pin (side -1), standing on a side face at x, about (y, 0). */
function screw(x, side, slotAngle) {
  const head = side > 0, R = head ? SCREW_R : PIN_END_R, h = head ? 0.035 : 0.02, c = head ? 0.07 : 0.05;
  const turn = (g) => g.rotateY(side * Math.PI / 2).translate(x, 0, 0);
  const steel = turn(lathe([[[R, -0.12], [R, h - c]], [[R, h - c], [R - c, h]], [[R - c, h], [0, h]]], { segs: 40, shade: () => 1 }));
  const dark = [turn(plain(lathe([[[R + 0.06, 0.022], [R - 0.02, 0.022]]], { segs: 40 })))];
  if (head) {
    const w = 0.13, l = R - c - 0.03, ca = Math.cos(slotAngle), sa = Math.sin(slotAngle);
    const slot = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([p, q]) => [p * ca - q * sa, p * sa + q * ca]);
    dark.push(prism(slot, x + h - 0.05, x + h + 0.008));
  }
  return { steel, dark };
}

/** Geometry of segment k (pin k to pin k + 1) in its own frame, by finish. `last` is the number of segments. */
function segmentGeometry(k, s0, prof, shade, last, rand) {
  const at = (y) => rowsAt(bandWidth(s0 + y));
  const out = { brushed: [], polished: [], dark: [] };
  const plate = insetPoly(prof, PLATE_IN);
  const hair = (y, side) => { const r = at(y); return side * (r[1].x1 + r[2].x0) / 2; };
  for (const i of rowsOf(k)) {
    const outer = i !== 1, side = i - 1;   // -1 the 9 o'clock row, +1 the 3 o'clock row
    // the first pair lies between the lugs with a hair of clearance, so its side faces are all but flat
    const bright = sideBright(k === 0 ? 0.02 : DOME);
    const g = piece(prof, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, {
      a: outer && side < 0 ? bright : SIDE_HAIR, b: outer && side > 0 ? bright : SIDE_HAIR,
      crown: outer ? CROWN_OUTER : CROWN_CENTRE, nTop: outer ? 5 : 8, uOff: rand() * BRUSH_TILE, satinUnder: outer ? null : [0, -1],
    });
    out[ROW_FINISH[i]].push(...g.skin);
    out.brushed.push(...g.under);
    out.polished.push(...g.polished);
    // screws: on the outer pairs nearest the clasp, through the pin further from it
    if (outer && k > last - 2 * SCREW_LINKS && k > 0) {
      const face = (side < 0 ? at(0)[i].x0 : at(0)[i].x1) + side * (domeAt(g.G, side, 0, 0, bright.dome) + 0.012);
      const s = screw(face, side, rand() * Math.PI);
      out.polished.push(s.steel); out.dark.push(...s.dark);
    }
  }
  // The sheets in the two hairlines, and the bar in the gap over the middle of this segment. A sheet has the outline
  // of an outer link and goes with it, so from the side it is behind that link wherever the chain is turned; what
  // shows through the gap between two outer links is the centre link's own side.
  if (k % 2 === 0) for (const side of [-1, 1]) out.dark.push(prism(plate, (y) => hair(y, side) - PLATE_T / 2, (y) => hair(y, side) + PLATE_T / 2));
  const r = at(P / 2), bar = boxYZ(P / 2 - BAR_T / 2, P / 2 + BAR_T / 2, BAR_V0, BAR_V1);
  if (k % 2 === 0) out.dark.push(prism(bar, r[1].x0 - 0.2, r[1].x1 + 0.2));
  else {
    out.dark.push(prism(bar, r[0].x0 + BAR_EDGE, r[1].x0 + 0.2), prism(bar, r[1].x1 - 0.2, r[2].x1 - BAR_EDGE));
    // between the sheets of the outer links before and after, a patch in each hairline: it goes with the centre link
    const patch = boxYZ(P / 2 - PATCH_U, P / 2 + PATCH_U, PATCH_V0, PATCH_V1);
    for (const side of [-1, 1]) out.dark.push(prism(patch, (y) => hair(y, side) - PLATE_T / 2, (y) => hair(y, side) + PLATE_T / 2));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The end link, in the watch's own (y, z) for the 12 o'clock half: a polished tongue in the centre row that holds pin 0
// between the first pair of outer links, and a brushed shoulder in each outer row that stops short of that pair.

function endLinkProfiles(p0, h0) {
  const d = [Math.cos(h0), Math.sin(h0)], nn = [-Math.sin(h0), Math.cos(h0)];
  /** A point in segment 0's frame: u along it from pin 0, v outward. */
  const W = (u, v) => [p0[0] + u * d[0] + v * nn[0], p0[1] + u * d[1] + v * nn[1]];
  const uOf = (p) => (p[0] - p0[0]) * d[0] + (p[1] - p0[1]) * d[1];
  // the line the tops follow: topGap under the lug tops; from pin 0 on, the line of segment 0's own top
  const ys = [], zs = [];
  for (let yb = 12; yb <= 27; yb += 0.02) { const q = underLugTop(yb, B.topGap); ys.push(q[0]); zs.push(q[1]); }
  const zLug = (y) => interp(ys, zs, y);
  const t0 = W(0, UP), zTop = (y) => softmin(zLug(y), t0[1] + (y - t0[0]) * Math.tan(h0));
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const solve = (f, lo, hi) => { for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) * f(lo) <= 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };

  // --- the tongue ---
  const T = [];
  const k0 = W(0, -KNUCKLE), under = (y) => softmin(floor(y), k0[1] + (y - k0[0]) * Math.tan(h0), 4e-3);
  for (let y = END_IN_T; y < k0[0] - 0.15; y += 0.25) T.push([y, under(y)]);
  const nS = 16;   // round under the pin and out to the end's waist, never further from the pin than a link's end
  for (let i = 0; i <= nS; i++) { const f = i / nS, r = KNUCKLE + (RHO - KNUCKLE) * smooth(f), a = -Math.PI / 2 * (1 - f); T.push(W(r * Math.cos(a), r * Math.sin(a))); }
  for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 * (i / 14); T.push(W(RHO - R_TOP + R_TOP * Math.cos(a), UP - R_TOP + R_TOP * Math.sin(a))); }
  for (let y = W(RHO - R_TOP, UP)[0] - 0.12; y > END_IN_T + 0.1; y -= 0.25) T.push([y, zTop(y)]);
  T.push([END_IN_T, zTop(END_IN_T)]);
  const tongue = densify(T, 0.3);

  // --- a shoulder: its outer face is square to segment 0, one end gap short of the first outer links ---
  const us = -(RHO + GAP);
  const vF = solve((v) => { const q = W(us, v); return q[1] - floor(q[0]); }, -4, 0);
  const vT = solve((v) => { const q = W(us, v); return q[1] - zLug(q[0]); }, 0, 3);
  const F = W(us, vF), Tp = W(us, vT), S = [];
  for (let y = END_IN_S; y < F[0] - 0.5; y += 0.25) S.push([y, floor(y)]);
  S.push([F[0], F[1], R_HEEL, 5], [Tp[0], Tp[1], R_SHOULDER, 12]);
  for (let y = Tp[0] - 1.0; y > END_IN_S + 0.1; y -= 0.25) S.push([y, zLug(y)]);
  S.push([END_IN_S, zLug(END_IN_S)]);
  const shoulder = densify(roundCorners(S), 0.3);

  return {
    tongue, shoulder, W, us, down: [-nn[0], -nn[1]],   // down as the first links have it: the tongue's end faces them
    tongueShade: tongue.map(p => occl(2 * (RHO - uOf(p)) + GAP)),
    shoulderShade: shoulder.map(p => occl(2 * (us - uOf(p)) + GAP)),
  };
}

function endLink(E, rand) {
  const rows = rowsAt(bandWidth(0));
  const out = { brushed: [], polished: [], dark: [] };
  const hairEdge = { ...SIDE_HAIR, r: 0.12 };
  rows.forEach((r, i) => {
    const outer = r.outer;
    const g = piece(outer ? E.shoulder : E.tongue, outer ? E.shoulderShade : E.tongueShade, () => r.x0, () => r.x1, {
      a: i === 0 ? hairEdge : SIDE_HAIR, b: i === 2 ? hairEdge : SIDE_HAIR,
      crown: outer ? CROWN_OUTER : CROWN_CENTRE, nTop: outer ? 5 : 8, uOff: rand() * BRUSH_TILE, satinUnder: outer ? null : E.down,
    });
    out[ROW_FINISH[i]].push(...g.skin);
    out.brushed.push(...g.under);
    out.polished.push(...g.polished);
  });
  // Inside the round wall the case's own underside is at z 0, higher than the lugs' undersides beside it: keep the
  // end link's hidden part above it, so that it comes out of the wall and not through the case's floor.
  for (const g of [...out.brushed, ...out.polished]) {
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (Math.hypot(p.getX(k), p.getY(k)) < WALL_R - 0.08 && p.getZ(k) < 0.12) p.setZ(k, 0.12);
  }
  // dark: a sheet in each hairline with the shoulder's outline and the patch that joins it to the first link's, a bar in the gap between each shoulder and the
  // first outer link, and a sheet between each shoulder and the lug's inner face
  const hair = (rows[1].x1 + rows[2].x0) / 2;
  const gap = [E.W(E.us + GAP / 2 - BAR_T / 2, BAR_V0), E.W(E.us + GAP / 2 + BAR_T / 2, BAR_V0), E.W(E.us + GAP / 2 + BAR_T / 2, BAR_V1), E.W(E.us + GAP / 2 - BAR_T / 2, BAR_V1)];
  const lugFace = [];
  for (let y = 16.4; y <= 23.01; y += 0.3) lugFace.push([y, lugUnder(y) + 0.35]);
  for (let y = 23.0; y >= 16.39; y -= 0.3) lugFace.push([y, lugTop(y) - 0.55]);
  const um = E.us + GAP / 2, patch = [E.W(um - PATCH_U, PATCH_V0), E.W(um + PATCH_U, PATCH_V0), E.W(um + PATCH_U, PATCH_V1), E.W(um - PATCH_U, PATCH_V1)];
  for (const side of [-1, 1]) {
    out.dark.push(prism(insetPoly(E.shoulder, PLATE_IN), side * hair - PLATE_T / 2, side * hair + PLATE_T / 2));
    out.dark.push(prism(patch, side * hair - PLATE_T / 2, side * hair + PLATE_T / 2));
    out.dark.push(prism(gap, Math.min(side * (hair - 0.2), side * (rows[2].x1 + 0.02)), Math.max(side * (hair - 0.2), side * (rows[2].x1 + 0.02))));
    out.dark.push(prism(lugFace, Math.min(side * (rows[2].x1 + LUG_HAIR[0]), side * (rows[2].x1 + LUG_HAIR[1])), Math.max(side * (rows[2].x1 + LUG_HAIR[0]), side * (rows[2].x1 + LUG_HAIR[1]))));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Checks

/** Smallest distance between two closed polygons of [y, z]; 0 when one reaches into the other. */
function polyGap(A, C) {
  const inside = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  let best = Infinity;
  const scan = (pts, poly) => {
    for (const p of pts) {
      if (inside(p, poly)) { best = 0; return; }
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[j], b = poly[i], ey = b[0] - a[0], ez = b[1] - a[1];
        const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ey + (p[1] - a[1]) * ez) / (ey * ey + ez * ez || 1)));
        best = Math.min(best, Math.hypot(p[0] - a[0] - ey * t, p[1] - a[1] - ez * t));
      }
    }
  };
  scan(A, C); if (best > 0) scan(C, A);
  return best;
}

const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
  }
  const fail = (text) => { failures.push(text); };   // summary.failures is this list: the loop check in node reads it
  const group = new THREE.Group();
  group.name = 'bracelet';

  const N = L.pins.length - 1;   // segments per half, pin 0 to pin N; pin N itself is the clasp's
  const prof = linkProfile();
  const shade = prof.map(([y]) => occl(2 * Math.min(y + RHO, P + RHO - y) + GAP));
  /** A point of segment k's frame in the watch's (y, z): the one pose, for the links drawn and for the checks. */
  const toWorld = (k, p) => {
    const h = L.heading[k], c = Math.cos(h), s = Math.sin(h);
    return [L.pins[k][0] + p[0] * c - p[1] * s, L.pins[k][1] + p[0] * s + p[1] * c];
  };
  const place = (g, k) => g.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]);

  const rand = rng(126622);
  const E = endLinkProfiles(L.pins[0], L.heading[0]);
  const parts = endLink(E, rand);
  for (let k = 0; k < N; k++) {
    const g = segmentGeometry(k, L.s[k], prof, shade, N, rand);
    for (const f of ['brushed', 'polished', 'dark']) for (const one of g[f]) parts[f].push(place(one, k));
  }

  // No link may reach into the next one of its row, nor the end link into the first links. The polygons are the ones
  // swept above, in the pose they are drawn in.
  const world = Array.from({ length: N }, (_, k) => prof.map(p => toWorld(k, p)));
  const gaps = [];
  for (let k = 0; k + 2 < N; k++) gaps.push([`links ${k + 1} and ${k + 3} (joints ${k + 1} and ${k + 2})`, polyGap(world[k], world[k + 2])]);
  if (N > 0) gaps.push(['the end link\'s shoulders and link 1', polyGap(E.shoulder, world[0])]);
  if (N > 1) gaps.push(['the end link\'s tongue and link 2', polyGap(E.tongue, world[1])]);
  let clearance = Infinity;
  for (const [what, gap] of gaps) {
    clearance = Math.min(clearance, gap);
    if (gap < 0.08) fail(gap > 0 ? `only ${gap.toFixed(3)} mm between ${what}` : `${what} cut into each other`);
  }
  const maxTurn = Math.max(...L.turns.map(Math.abs));
  if (maxTurn > RELIEF) fail(`a joint turns ${(maxTurn / DEG).toFixed(1)} degrees, more than the ${(RELIEF / DEG).toFixed(0)} the links' ends are relieved for`);

  const mats = { brushed: M.brushedAO, polished: M.polishedAO, dark: M.dark };
  const geo = {}, count = {};
  for (const f of ['brushed', 'polished', 'dark']) { geo[f] = merge(parts[f]); count[f] = geo[f] ? Math.round(tris(geo[f])) : 0; }
  for (const f of Object.keys(geo)) if (!geo[f]) fail(`the ${f} pieces could not be merged into one geometry`);
  let meshes = 0;
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;
    for (const f of Object.keys(geo)) {
      if (!geo[f]) continue;
      const mesh = new THREE.Mesh(geo[f], mats[f]);
      mesh.name = `${f === 'dark' ? 'dark fillers' : f + ' steel'}`;
      mesh.castShadow = mesh.receiveShadow = f !== 'dark';   // a filler down a slot takes no light worth a shadow, and its shadow would only band
      half.add(mesh); meshes++;
    }
    group.add(half);
  }

  if (report) {
    Object.assign(report.bracelet, {
      clearance: +clearance.toFixed(3),            // least distance between two pieces of one row, in the drawn pose
      reliefDeg: +(RELIEF / DEG).toFixed(1),
      triangles: 2 * (count.brushed + count.polished + count.dark),
      trianglesByFinish: count,
      drawCalls: meshes,
      profilePoints: prof.length,
    });
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  return { group, loop: L };
}
