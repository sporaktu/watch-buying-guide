// The five-row titanium bracelet's links and its two end links, on band.js's layout and loop. The clasp, from pin N of one
// half to pin N of the other, is clasp.js's; it takes the loop, the lean of the seams and the piece builder from here.
//
// Every piece is drawn in band coordinates (x across, s mm along the chain from pin 0, v mm out from the pin line) and laid
// on band.js's smooth line afterwards. So the tops of all five rows lie on one curve with no step at any joint, however the
// loop bends, and the room between two links of a row is the same everywhere.
// TRICK, stated: a piece therefore bends with the line (about 18 degrees over its 9.9 mm at the most); Sinn's links are
// rigid and all alike.
//
// Seen from the side a piece is a capsule: long parallel faces, ends that are full rounds. Rows 0, 2 and 4 are polished,
// rows 1 and 3 satin; every underside is satin (Sinn's back render), and so is the bracelet's flank, inside a polished
// rounded border. Nothing shows daylight: a shaded pin lies in each gap between two links of a row, and a dark sheet in
// each hairline between two rows.
//
// Each half is built once and drawn twice, the second time turned half a turn about Z (a turn, not a mirror image, so no
// winding changes): three geometries, six draw calls.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, bevelPlate, merge } from '../../kit/geo.js';
import { densify, normals2, occl, polyGap, roundCorners, sideBright, sideHair, smooth, strip, sweep } from '../../kit/link.js';
import { checkBand } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, rowsOf, solveBand, spanOf } from './band.js';
import { D, lugTop, lugUnder } from './dims.js';


/** The band this file and clasp.js build. The loop check in node changes one of these to see a check fail. */
export const BRACELET = { ...BAND };

// --- sizes only this file uses, mm
// The seams lean. On the back render a seam lies 0.17 mm nearer the case for each mm further out from the
// middle, in rows 0, 1, 3 and 4 (gaps between links traced at 23.47 px/mm: y 36.3 in the middle row, 36.0 to 35.3 across the
// outer one; 30.65 to 30.1 across the satin one), and is square in row 2. The front render and the flat-laid sister
// bracelet show the same lean.
const LEAN = { satin: [0.10, 0.17], outer: [0.25, 0.165] };   // shift at the row's inner edge, and more for each mm outward
const END_ALONG = 1.95;     // [R] an end's round: 1.95 along for 1.75 up (1.0 to 1.27 to 1 on the side render)
const END_SQ = 2.1;         // [R] a hair fuller than an ellipse
const EDGE = 0.35;          // [R] radius of the polished border round the flank
const HAIR = 0.11;          // [E] an edge beside a hairline
const CROWN = 0.03;         // [E] fall of a top from its middle to its long edges: all but flat
const N_ARC = 11;           // steps in a quarter of an end's round
const PIN_R = 0.46, PIN_GREY = 0.3;   // [E] the pin in a gap, wider than the gap, and its grey: deep in shade
const SHEET_IN = 0.3, SHEET_T = 0.13; // the dark sheet in a hairline: how far inside the steel, how thick
const PIN_EDGE = 0.4;       // [E] in the outer rows it stops this far inside the flank
// the end link
const WALL_R = 19.6;        // its inner end lies on this radius: 0.25 inside the case's flank, clear of the case back (19.15)
const ROOF_Z = 4.78, ROOF_R = 20.6, ROOF_SOFT = 0.5;   // [R] near the bezel its top levels off under the bezel's foot (5.05), following the case round
const FLOOR_UP = 0.08;      // [E] its underside lies this far above the lugs' undersides
const TAB_FLOOR = 0.35;     // [E] the satin tabs are shallow: a dark recess under them, as on the back render
const TAB_R = 0.4;          // [E]
const BLOCK_Y = 21.95, BLOCK_R = 1.1;   // [E] foot of the block's outer end
const SLOT_Y = [19.2, 20.8];   // [R] back render: 19.9 to 21.5, kept clear of the block's rounded foot

/** How far row i's seams are shifted along the band at x (minus: towards the case). */
export function leanAt(i, x) {
  if (i === 2) return 0;
  const a = Math.abs(x), satin = i % 2 === 1, [c, m] = satin ? LEAN.satin : LEAN.outer;
  return -(c + m * Math.max(0, a - (satin ? 1.925 : 5.775)));
}

/**
 * The solved band and its coordinates: at(s, v) is the point [y, z] v mm out from the smooth line, s mm along from pin 0.
 * Past pin N, where band.js's line runs straight, this one arches over the clasp: it leaves pin N along the line's own
 * direction there and is level at the seam, so there is no crease at the pin and the clasp is slightly curved.
 */
export function bandSpace(o = BRACELET) {
  const { L, line, failures, summary } = solveBand(o), N = o.segments, p = o.pitch, sN = N * p;
  const k = Math.tan(Math.abs(L.headHeading - L.heading[N - 1]) / 2);
  const T = [Math.cos(L.headHeading), Math.sin(L.headHeading)], U = [-T[1], T[0]];
  const frame = (s) => {
    if (s <= sN) { const q = line(s / p); return { P: q.P, N: q.N }; }
    const t = s - sN, off = k * (t - t * t / (2 * o.head)), sl = k * (1 - t / o.head), l = Math.hypot(1, sl), q = line(s / p);
    return { P: [q.P[0] + U[0] * off, q.P[1] + U[1] * off], N: [(U[0] - T[0] * sl) / l, (U[1] - T[1] * sl) / l] };
  };
  const at = (s, v) => { const q = frame(s); return [q.P[0] + q.N[0] * v, q.P[1] + q.N[1] * v]; };
  /** The other way: [s, v] of a point near s0. */
  const from = (y, z, s0 = 0) => {
    let s = s0;
    for (let i = 0; i < 12; i++) { const q = frame(s); s += (y - q.P[0]) * q.N[1] - (z - q.P[1]) * q.N[0]; }
    const q = frame(s);
    return [s, (y - q.P[0]) * q.N[0] + (z - q.P[1]) * q.N[1]];
  };
  return { L, failures, summary, at, from, o, end: sN + o.head };
}

/** Side profile of a piece from s0 to s1 in band coordinates, both ends full rounds: closed, anticlockwise. */
export function capsule(s0, s1, up, down, { along = END_ALONG, step = 0.8 } = {}) {
  const h = (up + down) / 2, m = (up - down) / 2, e = 2 / END_SQ, a = Math.min(along, (s1 - s0) / 2 - 0.01), pts = [];
  const end = (s, dir) => {
    for (let i = -N_ARC; i <= N_ARC; i++) {
      const t = (Math.PI / 2) * (i / N_ARC), c = Math.max(0, Math.cos(t)) ** e, q = Math.abs(Math.sin(t)) ** e * Math.sign(i);
      pts.push([s - dir * a + dir * a * c, m + dir * h * q]);
    }
  };
  end(s1, 1); end(s0, -1);
  return densify(pts, step, 0.05, 0.5);
}

/** Normals of a swept grid whose points have been moved: as kit/link.js's sweep() makes them. */
function renormal(G) {
  const { P, N, rows, m, n, kinds } = G, ti = [0, 0, 0], tj = [0, 0, 0];
  const diff = (a, b, c, out) => {
    let h0 = 0, h1 = 0;
    for (let q = 0; q < 3; q++) { const d0 = P[b + q] - P[a + q], d1 = P[c + q] - P[b + q]; h0 += d0 * d0; h1 += d1 * d1; }
    h0 = Math.sqrt(h0); h1 = Math.sqrt(h1);
    const w0 = h0 < 1e-7 ? 0 : h1 < 1e-7 ? 1 : h1 / h0, w1 = h1 < 1e-7 ? 0 : h0 < 1e-7 ? 1 : h0 / h1;
    for (let q = 0; q < 3; q++) out[q] = (P[b + q] - P[a + q]) * w0 + (P[c + q] - P[b + q]) * w1;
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
}

/**
 * The flat side face of a swept piece, inside column j of its grid; dir -1 or 1 is the way it looks along x. Cut into
 * triangles as a polygon: the kit's fan from the middle overlaps itself on an outline that is not convex. Its grain runs
 * straight along the piece, on one flat map: uv that followed the bent band would show every triangle. `solid`: the piece
 * was laid in all three directions, so its outline is taken from before that.
 */
function sideFace(G, flat, j, dir, grey, solid) {
  const { P: Q, n, m } = G, P = solid ? flat : Q, ring = [];
  for (let i = 0; i < n; i++) {
    const k = (i * m + j) * 3, q = ring[ring.length - 1];
    if (!q || Math.hypot(P[k + 1] - P[q + 1], P[k + 2] - P[q + 2]) > 1e-4) ring.push(k);
  }
  const pos = [], nor = [], uv = [], idx = [];
  let lo = ring[0], hi = ring[0];
  for (const k of ring) { if (flat[k + 1] < flat[lo + 1]) lo = k; if (flat[k + 1] > flat[hi + 1]) hi = k; }
  const dy = P[hi + 1] - P[lo + 1], dz = P[hi + 2] - P[lo + 2], l = Math.hypot(dy, dz) * BRUSH_TILE;
  for (const k of ring) {
    const y = P[k + 1], z = P[k + 2];
    pos.push(Q[k], Q[k + 1], Q[k + 2]); nor.push(dir, 0, 0); uv.push((y * dy + z * dz) / l, (z * dy - y * dz) / l);
  }
  const at = (k) => [P[ring[k] + 1], P[ring[k] + 2]];
  for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(ring.map(k => new THREE.Vector2(P[k + 1], P[k + 2])), [])) {
    const [a, b, c] = [at(p), at(q), at(r)], up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    if (up === dir > 0) idx.push(p, q, r); else idx.push(p, r, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (solid) g.computeVertexNormals();
  return fit(g, grey);
}

export const HAIR_SIDE = sideHair(HAIR);
export const FLANK_SIDE = { ...sideBright(EDGE, 0, { n: 5, rings: 1 }) };

/**
 * One piece: `prof` (band coordinates) swept from xa(s) to xb(s) and laid on the band by lay(x, s, v) -> [y, z], or
 * [x, y, z] when the piece does not lie across the band (it must not be mirrored).
 *   polished(i)  whether profile point i is polished; the rest of the skin is satin
 *   shade(i)     its grey; hairGrey that of a side which faces a hairline, flankGrey that of a bright side's flat face
 *   face         the finish of the side faces
 *   packed       profile points 0 to this one were moved by lay() along y: their grain is measured where they lie
 * Sides made with FLANK_SIDE are the bracelet's own: a flat satin face in a polished rounded border.
 * Returns { polished, satin }: lists of geometries with uv = mm / BRUSH_TILE, u along the band.
 */
export function bandPiece(prof, xa, xb, { a, b, lay, polished, shade, hairGrey = 0.42, flankGrey = 1, face = 'satin', crown = CROWN, nTop = 4, packed = -1 }) {
  const G = sweep(prof, xa, xb, { a, b, crown, nTop }), { n, m, kinds, rows } = G, flat = G.P.slice();
  let solid = false;
  for (let i = 0; i < rows * m; i++) {
    const q = lay(flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]);
    if (q.length === 3) { solid = true; G.P.set(q, i * 3); } else { G.P[i * 3 + 1] = q[0]; G.P[i * 3 + 2] = q[1]; }
  }
  renormal(G);
  const jA0 = a.rings + 1, jA1 = jA0 + a.n, jB0 = jA1 + nTop + 2, jB1 = jB0 + b.n;
  const sA = a.bright ? jA1 - 1 : jA0, sB = b.bright ? jB0 + 1 : jB1;
  // the grain's u is the distance along the band on top, running on round the ends
  const len = [0];
  for (let i = 1; i <= n; i++) { const p = prof[i - 1], q = prof[i % n]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  let top = 0;
  prof.forEach((p, i) => { if (p[1] > prof[top][1] + 1e-6) top = i; });
  const uv = (i, j, x, out) => {
    const at = (r) => (r * m + j) * 3, moved = i <= packed, r = moved ? packed : i;
    out[0] = (prof[top][0] - (len[r] - len[top])) / BRUSH_TILE; out[1] = x / BRUSH_TILE;
    if (moved) out[0] += Math.hypot(G.P[at(r) + 1] - G.P[at(i) + 1], G.P[at(r) + 2] - G.P[at(i) + 2]) / BRUSH_TILE;
  };
  const grey = (i, j) => {
    const q = kinds[j], s = shade(i % n);
    if (q.fil) { const e = q.fil < 0 ? a : b, f = Math.sin(q.phi); return e.bright ? s + (1 - s) * f : s + (Math.min(s, hairGrey) - s) * f * f; }
    return s;
  };
  const out = { polished: [], satin: [] };
  for (let i = 0; i < n;) {   // runs of the skin with one finish
    const pol = polished(i) && polished((i + 1) % n);
    let e = i + 1;
    while (e < n && (polished(e) && polished((e + 1) % n)) === pol) e++;
    out[pol ? 'polished' : 'satin'].push(strip(G, sA, sB, uv, grey, i, e));
    i = e;
  }
  for (const [side, j, dir, f0, f1] of [[a, jA0, -1, jA0, sA], [b, jB1, 1, sB, jB1]]) {
    out[face].push(sideFace(G, flat, j, dir, side.bright ? flankGrey : hairGrey, solid));
    if (side.bright) out.polished.push(strip(G, f0, f1, uv, grey));
  }
  return out;
}

/** A dark prism: the closed anticlockwise polygon `poly` ([s, v]) from x0 to x1, laid on the band. */
export function darkPrism(poly, x0, x1, lay) {
  const pos = [], n = poly.length, A = poly.map(p => [x0, ...lay(x0, p[0], p[1])]), C = poly.map(p => [x1, ...lay(x1, p[0], p[1])]);
  const tri = (p, q, r) => pos.push(...p, ...q, ...r);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], C[j]); tri(A[i], C[j], C[i]); }
  for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(poly.map(v => new THREE.Vector2(v[0], v[1])), [])) {
    const ccw = (poly[q][0] - poly[p][0]) * (poly[r][1] - poly[p][1]) - (poly[r][0] - poly[p][0]) * (poly[q][1] - poly[p][1]) > 0;
    if (ccw) { tri(C[p], C[q], C[r]); tri(A[p], A[r], A[q]); } else { tri(C[p], C[r], C[q]); tri(A[p], A[q], A[r]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return fit(g);
}

/** Give any geometry what the others in its merge have: an index, uv and vertex colours. */
export function fit(g, grey = 1) {
  const c = g.attributes.position.count;
  if (!g.index) g.setIndex(Array.from({ length: c }, (_, i) => i));
  if (!g.attributes.uv) {
    const P = g.attributes.position, uv = new Float32Array(c * 2);
    for (let i = 0; i < c; i++) { uv[i * 2] = P.getY(i) / BRUSH_TILE; uv[i * 2 + 1] = P.getX(i) / BRUSH_TILE; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).fill(grey), 3));
  return g;
}

/** The pin in the gap of row i about s, across that row [xa, xb]: satin steel in deep shade, so no daylight comes through. */
export function gapPin(s, i, xa, xb, lay, v = 0.05) {
  const ring = Array.from({ length: 14 }, (_, k) => [s + PIN_R * Math.cos(k * Math.PI / 7), v + PIN_R * Math.sin(k * Math.PI / 7)]);
  const x0 = i === 0 ? xa + PIN_EDGE : xa - 0.15, x1 = i === 4 ? xb - PIN_EDGE : xb + 0.15, side = sideHair(0.05, { n: 1 });
  return bandPiece(ring, () => x0, () => x1, { a: side, b: side, lay, polished: () => false, shade: () => PIN_GREY, hairGrey: PIN_GREY, crown: 0, nTop: 1 });
}

/** The dark sheet in the hairline at x where two pieces lie side by side, each { s0, s1, i } (its ends and its row). */
export function hairSheet(x, P, Q, up, down, lay) {
  const s0 = Math.max(P.s0 + leanAt(P.i, x), Q.s0 + leanAt(Q.i, x)) + SHEET_IN, s1 = Math.min(P.s1 + leanAt(P.i, x), Q.s1 + leanAt(Q.i, x)) - SHEET_IN;
  if (s1 - s0 < 0.6) return null;
  return darkPrism(capsule(s0, s1, up - SHEET_IN, down - SHEET_IN, { along: END_ALONG - SHEET_IN, step: 1.3 }), x - SHEET_T / 2, x + SHEET_T / 2, lay);
}

/** Grey of a top near the ends of its piece: how much of the room the valley there still sees. */
export const valley = (s, s0, s1, gap) => occl(2 * Math.min(s - s0, s1 - s) + gap);

// ---------------------------------------------------------------------------------------------------------------
// The end link: a solid block between the lugs. Rows 0, 2 and 4 are its polished fingers, which hold pin 0 and end as a
// link ends; rows 1 and 3 its satin tabs, which stop a gap short of the first satin links.

const FLOOR_IN = 14.6, WALL_RUN = [1.5, 0.6];   // the profiles begin at this y, inside the case; endLay() packs what is too far in into this much beyond the wall (fingers, tabs)

function endLinkProfiles(B, o) {
  const up = o.thicknessUp, down = o.thicknessDown, h = (up + down) / 2, mid = (up - down) / 2, e = 2 / END_SQ;
  const sEnd = spanOf(-1, o)[1] * o.pitch, sTab = spanOf(0, o)[0] * o.pitch - o.endGap;
  const yIn = FLOOR_IN, sIn = B.from(yIn, 6)[0];
  const topRun = (s) => { const out = [], m = Math.ceil((s - sIn) / 0.35); for (let i = 1; i <= m; i++) out.push([s + (sIn - s) * i / m, up]); return out; };
  const floor = (y) => lugUnder(y) + FLOOR_UP;
  // the fingers: along the lugs' undersides, up the block's outer end, round the finger's end as a link's, back along the top
  const K = [];
  K.push(B.from(yIn, floor(yIn)), B.from(yIn + 0.12, floor(yIn + 0.12)));
  for (let y = yIn + 0.5; y < BLOCK_Y - BLOCK_R - 0.3; y += 0.5) K.push(B.from(y, floor(y)));
  K.push([...B.from(BLOCK_Y, floor(BLOCK_Y)), BLOCK_R, 8]);
  for (let i = 0; i <= N_ARC; i++) {
    const t = (Math.PI / 2) * (i / N_ARC);
    K.push([sEnd - END_ALONG + END_ALONG * Math.max(0, Math.cos(t)) ** e, mid + h * Math.sin(t) ** e]);
  }
  K.push([sEnd - END_ALONG - 0.05, up], ...topRun(sEnd - END_ALONG - 0.05));
  // the tabs: shallow, square ended
  const S = [], y1 = B.at(sTab, -0.9)[0];
  for (let y = yIn; y < y1 - 0.5; y += 0.5) S.push(B.from(y, TAB_FLOOR));
  S.push(B.from(y1 - 0.25, TAB_FLOOR), [sTab, -0.6], [sTab, up, TAB_R, 7], ...topRun(sTab - 0.7));
  return { finger: densify(roundCorners(K), 0.6, 0.05, 0.62), tab: densify(roundCorners(S), 0.6, 0.05, 0.62), sEnd, sTab, sIn };
}

/** Where a point of the end link lies: on the band with its row's lean, under the bezel's foot, no nearer the axis than WALL_R. */
function endLay(B, i) {
  const top = new Map(), up = B.o.thicknessUp;
  const free = (x, s, v) => {
    const f = smooth((v + 3.0) / 1.5), [y, z] = B.at(s + leanAt(i, x) * f, v);   // the block's underside does not lean
    if (v <= 0) return [y, z];
    const roof = ROOF_Z + 0.35 * Math.max(0, Math.hypot(x, y) - ROOF_R);
    return [y, 0.5 * (z + roof - Math.sqrt((z - roof) ** 2 + ROOF_SOFT ** 2))];
  };
  const wall = (x) => Math.sqrt(WALL_R * WALL_R - x * x);
  /**
   * The underside begins at the wall itself: its points from FLOOR_IN on are packed into the first WALL_RUN beyond it. Cut
   * off at the wall instead, the cells that straddle it would shade as a row of steps.
   */
  const packed = (x, y, z) => {
    const w = wall(x), run = WALL_RUN[i % 2], e = w + run;
    if (y >= e) return [y, z];
    const q = w + (Math.max(y, FLOOR_IN) - FLOOR_IN) * run / (e - FLOOR_IN);
    return [q, Math.min(topAt(x), i % 2 === 1 ? z : z + lugUnder(q) - lugUnder(y))];
  };
  /** Height of the top where it meets the wall: what lies further in ends there, or the top would fold back up the wall. */
  const topAt = (x) => {
    if (!top.has(x)) {
      let a = -12, b = 3;
      for (let n = 0; n < 40; n++) { const m = (a + b) / 2; if (free(x, m, up)[0] < wall(x)) a = m; else b = m; }
      top.set(x, free(x, b, up)[1]);
    }
    return top.get(x);
  };
  return (x, s, v) => {
    const [y, z] = free(x, s, v);
    if (v < -0.7) return packed(x, y, z);
    return y < 0 || Math.hypot(x, y) < WALL_R ? [wall(x), Math.min(z, topAt(x))] : [y, z];
  };
}

/**
 * The two hooked tabs that hold the end link under the lugs, seen on the back render at x 11.0 to 12.3, y 17.0 to 18.7: flat
 * plates that follow the lugs' sloping undersides, 0.06 proud of them.
 */
function hooks() {
  const out = [], y0 = 17.05, y1 = 18.7, r = 0.45, tilt = (lugUnder(y1) - lugUnder(y0)) / (y1 - y0);
  for (const side of [-1, 1]) {
    // drawn facing +Z and turned half a turn about Y, so that it faces the wrist; then leaned to the lug's slope
    const c = [[10.0, y0, 0.05], [12.2, y0, r], [12.2, y1, r], [10.0, y1, 0.05]].map(([x, y, q]) => [-side * x, y, q, 5]);
    const g = bevelPlate(roundCorners(side > 0 ? c.reverse() : c), -0.7, 0, 0.1, { under: true }).rotateY(Math.PI);
    g.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, tilt, 1, lugUnder(y0) - 0.06 - tilt * y0, 0, 0, 0, 1));
    g.deleteAttribute('uv');
    out.push(fit(g, 0.9));
  }
  return out;
}

/**
 * The dark slot at the outer edge of each outer finger, where the spring bar's end shows, seen on the back render 2.5 long
 * and 1.6 wide. Laid on, not cut in: a dark sheet 0.02 off the underside with the bar's lit side as a strip on it.
 */
function slots() {
  const sheet = (xa, xb, ya, yb, off) => {
    const n = 8, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const y = ya + (yb - ya) * i / n, z = lugUnder(y) + FLOOR_UP - off; pos.push(xa, y, z, xb, y, z); }
    for (let i = 0; i < n; i++) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }   // facing the wrist
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const out = { dark: [], satin: [] };
  for (const [xa, xb] of [[-10.85, -8.4], [8.4, 10.85]]) {
    out.dark.push(fit(sheet(xa, xb, SLOT_Y[0], SLOT_Y[1], 0.02)));
    out.satin.push(fit(sheet(xa, xb, SLOT_Y[0] + 0.75, SLOT_Y[1] - 0.3, 0.04), 0.4));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------

export function buildBracelet({ F, report } = {}) {
  const o = BRACELET, B = bandSpace(o), { L, failures, summary } = B, N = o.segments, p = o.pitch, up = o.thicknessUp, down = o.thicknessDown;
  const parts = { polished: [], satin: [], dark: [] };
  const add = (g) => { for (const f of Object.keys(g)) if (g[f]) parts[f].push(...[].concat(g[f])); };
  const lay = (i) => (x, s, v) => B.at(s + leanAt(i, x), v);
  const sides = (i) => ({ a: i === 0 ? FLANK_SIDE : HAIR_SIDE, b: i === 4 ? FLANK_SIDE : HAIR_SIDE });
  const edges = (i) => [(s) => rowsAt(bandWidth(s, o), o)[i].x0, (s) => rowsAt(bandWidth(s, o), o)[i].x1];
  const drawn = [];   // { i, k, s0, s1, prof, lay }: every piece as it is drawn, for the fillers and the checks

  // --- links
  for (let k = 0; k < N; k++) {
    const [s0, s1] = spanOf(k, o).map(u => u * p), prof = capsule(s0, s1, up, down), nor = normals2(prof);
    const shade = (j) => valley(prof[j][0], s0, s1, o.endGap);
    for (const i of rowsOf(k)) {
      const [xa, xb] = edges(i);
      add(bandPiece(prof, xa, xb, { ...sides(i), lay: lay(i), shade, polished: i % 2 === 0 ? (j) => nor[j][1] > -0.5 : () => false }));
      drawn.push({ i, k, s0, s1, prof, lay: lay(i) });
    }
  }

  // --- end link
  const E = endLinkProfiles(B, o);
  for (let i = 0; i < 5; i++) {
    const tab = i % 2 === 1, prof = tab ? E.tab : E.finger, s1 = tab ? E.sTab : E.sEnd, nor = normals2(prof), rows = rowsAt(bandWidth(0, o), o);
    // the skin outside is lit but for the valley at its end; the tab's underside is a dark recess
    const shade = (j) => (nor[j][1] < -0.5 ? (tab ? 0.14 : 0.9) : occl(2 * (s1 - prof[j][0]) + o.endGap));
    let packed = 0;   // the underside, from the wall out to where it turns up
    while (nor[packed + 1][1] < -0.5) packed++;
    add(bandPiece(prof, () => rows[i].x0, () => rows[i].x1, { ...sides(i), packed, lay: endLay(B, i), shade, flankGrey: 0.45, polished: tab ? () => false : (j) => nor[j][1] > -0.5 }));
    drawn.push({ i, k: tab ? -2 : -1, s0: E.sIn, s1, prof, lay: endLay(B, i) });
  }
  add({ satin: hooks() });
  add(slots());

  // --- behind the seams: pins in the gaps, dark sheets in the hairlines
  const hair = [-5.775, -1.925, 1.925, 5.775];
  for (let i = 0; i < 5; i++) {
    const own = drawn.filter(q => q.i === i).sort((a, b) => a.k - b.k);
    for (let j = 1; j < own.length; j++) {
      const s = (own[j - 1].s1 + own[j].s0) / 2, [xa, xb] = edges(i);
      add(gapPin(s, i, xa(s), xb(s), lay(i)));
    }
  }
  hair.forEach((x, h) => {
    const P = drawn.filter(q => q.i === h), Q = drawn.filter(q => q.i === h + 1);
    for (const a of P) for (const b of Q) {
      if (a.k < 0 && b.k < 0) {   // finger beside tab, inside the end link's own outline
        const s1 = Math.min(a.s1 + leanAt(a.i, x), b.s1 + leanAt(b.i, x)) - 0.6, box = [[E.sIn + 0.5, -0.6], [s1, -0.6], [s1, up - 0.4], [E.sIn + 0.5, up - 0.4]];
        add({ dark: darkPrism(densify(box, 1.2, 0.05, 0.62), x - SHEET_T / 2, x + SHEET_T / 2, endLay(B, 2)) });
      } else if (Math.min(a.s1, b.s1) > Math.max(a.s0, b.s0)) add({ dark: hairSheet(x, a, b, up, down, lay(2)) });
    }
  });
  // between the end link and the lugs' inner faces, below the lugs' tops
  const slit = [];
  for (let y = 16.6; y <= 22.6; y += 0.5) slit.push([y, lugUnder(y) + 0.5]);
  for (let y = 22.6; y >= 16.6; y -= 0.5) slit.push([y, lugTop(y) - 0.7]);
  for (const side of [-1, 1]) add({ dark: darkPrism(slit, side > 0 ? 10.87 : -10.99, side > 0 ? 10.99 : -10.87, (x, y, z) => [y, z]) });

  // --- checks, on the outlines as they are drawn
  const fail = (text) => failures.push(text);   // summary.failures is this list: the loop check in node reads it
  const placed = (q, x) => q.prof.map(([s, v]) => q.lay(x, s, v));
  let clearance = Infinity;
  for (let i = 0; i < 5; i++) {
    const own = drawn.filter(q => q.i === i).sort((a, b) => a.k - b.k);
    for (let j = 1; j < own.length; j++) {
      const s = own[j].s0, [xa, xb] = edges(i);
      for (const x of [xa(s), xb(s)]) {
        const gap = polyGap(placed(own[j - 1], x), placed(own[j], x));
        clearance = Math.min(clearance, gap);
        if (gap < 0.05) fail(`row ${i + 1}: ${gap > 0 ? `only ${gap.toFixed(3)} mm between` : 'no room between'} link ${own[j - 1].k} and link ${own[j].k}`);
      }
    }
  }
  // the tops against the smooth line through the pins, and one kind of row against the other
  const at = (i, x) => drawn.filter(q => q.i === i).sort((a, b) => a.k - b.k).map(q => placed(q, x));
  const bands = [0, 2].map(i => checkBand(L, { outer: at(i, i === 0 ? -8 : 0), centre: at(1, -3.85), thickness: up + down, turn0: -o.turn0, from: 0, to: N - 0.25 }));
  for (const b of bands) for (const f of b.failures) fail(f);

  // --- merge
  const mats = F ? { polished: F.tiPolishedAO, satin: F.tiSatinAO, dark: F.dark } : {}, geo = {}, group = new THREE.Group();
  group.name = 'bracelet';
  let triangles = 0, draws = 0;
  for (const f of Object.keys(parts)) {
    geo[f] = merge(parts[f]);
    if (!geo[f]) fail(`the ${f} pieces could not be merged into one geometry`);
  }
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;
    for (const f of Object.keys(geo)) {
      if (!geo[f]) continue;
      const mesh = new THREE.Mesh(geo[f], mats[f]);
      mesh.name = f === 'dark' ? 'dark fillers' : `${f} titanium`;
      mesh.castShadow = mesh.receiveShadow = f !== 'dark';
      half.add(mesh);
      triangles += geo[f].index.count / 3; draws++;
    }
    group.add(half);
  }

  const bent = (v) => +Math.max(...bands.map(v)).toFixed(3);
  Object.assign(summary, {
    links: `${summary.polishedLinksPerHalf} rows of polished and ${summary.satinLinksPerHalf} of satin links a half`,
    pieces: 2 * drawn.filter(q => q.k >= 0).length,
    clearance: +clearance.toFixed(3),                                    // least room between two pieces of a row
    band: { ripple: bent(b => b.ripple.worst), step: bent(b => b.step), mismatch: bent(b => b.mismatch) },   // of the thickness
    triangles, drawCalls: draws,
  });
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  return { group, loop: L };
}
