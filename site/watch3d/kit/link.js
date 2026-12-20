// The surface of a bracelet link, for every watch that wears links: a side profile swept across the width of its row
// as one grid, and the measured ratios of the two Rolex bracelets. A watch's bracelet.js keeps its own figures (pitch,
// widths, taper, thickness, end links, clasp, fillers, checks) and asks here for the surface.
//
// Where a link's side profile comes from:
//   - an Oyster (or any flat three-row link hinged on one screw): kit/knuckle.js. Every bar ends in a round about its
//     screw at one end and stops crisp, a gap short of the next link's round, at the other; its top and underside are
//     single curves tangent to both rounds, so the row of rigid links reads as one smooth band at any bend.
//     OYSTER below holds the ratios; kit/knuckle.js has the reasons and the check (checkBand).
//   - a Jubilee: linkProfile() here, a half-moon (JUBILEE below); kit/jubilee.js builds the whole bracelet.
// Left to themselves, builders get an Oyster link wrong in one of two ways, and both show at once on a bracelet that
// wraps a wrist: a flat plate that runs on past its screws (the row reads as a polygon of square blocks that shingle
// as the joints turn), or a plate with a strong dome or deeply rolled ends (the row reads as a string of bumps).
// Across the bracelet a link's top is all but flat; the edge where a brushed top meets the bracelet's polished side is
// a true radius, with the side face itself standing out in a slight dome (piece(), sideBright()).
// docs/watch3d-playbook.md, section 4.1, has where the figures came from.
//
// Units mm. A profile is a closed polygon of [y, z], anticlockwise seen from +X: +Y along the link, +Z outward (away
// from the wrist), the pin line at z = 0.
import * as THREE from '../vendor/three.module.js';
import { BRUSH_TILE } from './geo.js';

/**
 * The Oyster's three-row link, as ratios of the pitch (screw to screw), the thickness and the row's width. Measured on
 * photographs of the 124300, 124270, 126720VTNR and 126610LV bracelets (side-on, top-down and at low angles).
 * kit/knuckle.js makes the side profiles: knuckleBars() the layout, knuckleLink() a link, checkBand() the check.
 */
export const OYSTER = {
  thickness: 0.28,   // x pitch: 2.84 on the 124300's 10.2 (measured 0.278). Use the watch's own figure where it has one
  gap: 0.016,        // x pitch: between a bar's crisp end and the round of the next link (0.16 on a 10.2 pitch)
  lipTop: 0.30,      // x thickness: corner radius of a crisp end on the outer face
  lipUnder: 0.40,    // x thickness: and on the wrist face, visibly rounder
  // (the round end's radius is half the thickness, about the screw: so the outer rows' seams and the centre row's are
  // thickness + gap apart, 0.3 of the pitch, not half a pitch)
  edge: 0.085,       // x row width: radius of the polished edge between an outer link's top and the bracelet's side
  dome: 0.035,       // x thickness: the polished side face stands this far out in its middle
  crownOuter: 0.045, // mm, at most: fall of an outer row's top from its middle to the polished edge. The tops are flat across
  crownCentre: 0.025,   // mm, at most: the centre row's, to each side
  hair: 0.10,        // mm: radius of an edge beside the hairline between two rows
};

/**
 * The Jubilee's five-piece link. Seen from the side every piece is a half-moon: a flat wrist side with small round
 * corners, and one arc over the top from end to end with no flat in it, which comes down almost to the wrist side, so
 * the valley between two links is a deep V. The three narrow centre pieces are rounded across as well (the "grains of
 * rice"). A visible link is two pin pitches long, and the pins sit low, 0.4 of the thickness above the wrist side:
 * with them at mid-height the lower corners of two neighbours meet as the bracelet wraps the wrist, and the piece has
 * to be cut back into a pill. Measured on press photographs of the 126710BLRO/BLNR and the Datejust 126234/126333
 * bracelets (docs/watch3d-playbook.md has the figures). kit/jubilee.js builds the whole bracelet from these.
 */
export const JUBILEE = {
  aspect: 2.2,       // a visible link's length, end to end, over its thickness (2.0 to 2.5 on the photographs)
  pin: 0.39,         // x thickness: the pin line's height above the wrist side
  crown: 0.0,        // the roll below is the whole dome
  endAlong: 0.50,    // x length: the roll runs from the middle of the piece to its end: no flat
  endDown: 0.765,    // x thickness: the top comes this far down at the end face; a short end face is left under it
  sq: 2.2,           // a little fuller than an ellipse: the arc meets the end steeply
  gap: 0.035,        // x length: between two links of one row (0.2 on a 5.6 mm link)
  underR: 0.20,      // x thickness: radius of the wrist-side corners (smaller and two links meet at a 12 degree joint)
  hollow: 0.0,
  edge: 0.03,        // x row width, outer rows: the bright line between the brushed top and the bracelet's polished side
  dome: 0.015,       // x thickness: that side face is all but flat
  crownAcross: 0.02,       // x row width, outer rows: all but flat across
  crownAcrossCentre: 0.07, // x row width, centre rows: each narrow piece is rounded across too
  hair: 0.10,
};

/** A link's sizes in mm from a table of ratios: length (the pitch, for an Oyster), thickness, and the row's width. */
export function linkSizes(ratios, { length, thickness, width = 0 }) {
  const r = (k) => ratios[k] ?? 0;
  return {
    crown: r('crown') * length,
    endAlong: r('endAlong') * length,
    endDown: r('endDown') * thickness,
    sq: ratios.sq ?? 2,
    gap: r('gap') * length,
    underR: r('underR') * thickness,
    hollow: r('hollow') * thickness,
    lipTop: r('lipTop') * thickness,
    lipUnder: r('lipUnder') * thickness,
    edge: r('edge') * width,
    dome: r('dome') * thickness,
    crownAcross: r('crownAcross') * width,
    crownAcrossCentre: (ratios.crownAcrossCentre ?? r('crownAcross')) * width,
    crownOuter: r('crownOuter'),
    crownCentre: r('crownCentre'),
    hair: r('hair'),
  };
}

export const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** Grey for a point in a groove `w` mm wide: how much of the room it still sees. For the AO materials. */
export const occl = (w) => 0.12 + 0.88 * smooth((w - 0.1) / 1.4);

// ---------------------------------------------------------------------------------------------------------------
// Profiles

/** Round the corners of a closed polygon of [y, z, radius, steps]; a point with no radius is kept as it is. */
export function roundCorners(pts) {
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
 * Edges no longer than `nearFrom` are taken as part of a curve and left alone.
 */
export function densify(poly, max = 0.4, near = 0.05, nearFrom = 3 * near) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-5) continue;   // a doubled point
    out.push([a[0], a[1]]);
    if (l <= nearFrom) continue;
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
export function normals2(poly) {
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

export const insetPoly2 = (poly, d) => { const nor = normals2(poly); return poly.map((p, i) => [p[0] - nor[i][0] * d, p[1] - nor[i][1] * d]); };

/** A profile of [y, z] in a piece's own frame, as it lies when the piece is turned to `heading` and set at `origin`. */
export const placed = (poly, origin, heading) => {
  const c = Math.cos(heading), s = Math.sin(heading);
  return poly.map(([y, z]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c]);
};

/**
 * The room between two closed polygons, in mm: the smallest distance from a corner of one to an edge of the other, and
 * minus that when a corner of one lies inside the other (they cut into each other about that deep). For checking that
 * two neighbouring links clear each other at the angle the loop puts them at.
 */
export function polyGap(A, B) {
  let d = Infinity, cut = false;
  const inside = (p, poly) => {
    let inb = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inb = !inb;
    }
    return inb;
  };
  for (const [F, G] of [[A, B], [B, A]]) {
    for (const p of F) {
      if (inside(p, G)) cut = true;
      for (let i = 0; i < G.length; i++) {
        const a = G[i], b = G[(i + 1) % G.length], vy = b[0] - a[0], vz = b[1] - a[1], l2 = vy * vy + vz * vz || 1;
        const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * vy + (p[1] - a[1]) * vz) / l2));
        d = Math.min(d, Math.hypot(p[0] - a[0] - vy * t, p[1] - a[1] - vz * t));
      }
    }
  }
  return cut ? -d : d;
}

/**
 * The outer face of a link from y0 to y1 with its crest at z = up, as an open run of points: up the end face at y1
 * from z = `from`, over the top, and down the end face at y0 to z = `from`. A watch whose links need their own
 * underside (an end relieved about its pin, say) joins that underside to this run.
 *
 * crown: the top's fall from the middle to the ends, a parabola over the whole length. endAlong, endDown: the roll
 * into each end, a quarter (super)ellipse that long and that deep. sq: 2 an ellipse, more is squarer. The end face
 * therefore tops out at up - crown - endDown. step: spacing of the points along the middle of the top.
 */
export function linkTop(y0, y1, up, { crown = 0, endAlong = 1, endDown = 1, sq = 2, from = 0, nEnd = 14, step = 0.35, near = 0.05 } = {}) {
  const mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
  const a = Math.min(endAlong, half), b = Math.min(endDown, up - crown - from - 0.02);
  const fall = (y) => crown * ((y - mid) / half) ** 2;
  const e = 2 / sq, pts = [[y1, from]];
  const corner = (i) => { const t = (Math.PI / 2) * (i / nEnd); return [a * Math.cos(t) ** e, b * Math.sin(t) ** e]; };
  for (let i = 0; i <= nEnd; i++) { const [c, s] = corner(i), y = y1 - a + c; pts.push([y, up - b + s - fall(y)]); }
  const flat = 2 * (half - a);
  if (flat > 1e-6) {
    const ys = [];
    if (flat > 4 * near) ys.push(y1 - a - near);
    const m = Math.ceil(flat / step);
    for (let k = 1; k < m; k++) { const y = y1 - a - flat * (k / m); if (y1 - a - y > 2 * near && y - (y0 + a) > 2 * near) ys.push(y); }
    if (flat > 4 * near) ys.push(y0 + a + near);
    for (const y of ys) pts.push([y, up - fall(y)]);
  }
  for (let i = nEnd; i >= 0; i--) { const [c, s] = corner(i), y = y0 + a - c; if (i === nEnd && flat <= 1e-6) continue; pts.push([y, up - b + s - fall(y)]); }
  pts.push([y0, from]);
  return pts;
}

/**
 * The side profile of a plain link from y0 to y1: linkTop() above, a flat underside at z = -down with round corners
 * of radius underR, raised by `hollow` in the middle. Closed, anticlockwise, ready for piece().
 */
export function linkProfile({ y0, y1, up, down, crown = 0, endAlong = 1, endDown = 1, sq = 2, underR = 0.8, hollow = 0, nEnd = 14, nUnder = 8, step = 0.35 }) {
  const mid = (y0 + y1) / 2, half = (y1 - y0) / 2, r = Math.min(underR, half, down + up - crown - endDown - 0.05), q = Math.PI / 2;
  const lift = (y) => hollow * (1 - ((y - mid) / half) ** 2);
  const pts = [];
  for (let i = 0; i <= nUnder; i++) { const t = 2 * q + q * (i / nUnder), y = y0 + r + r * Math.cos(t); pts.push([y, -down + r + r * Math.sin(t) + lift(y)]); }
  const flat = 2 * (half - r), m = Math.ceil(flat / (1.5 * step));
  for (let k = 1; k < m; k++) { const y = y0 + r + flat * (k / m); pts.push([y, -down + lift(y)]); }
  for (let i = 0; i <= nUnder; i++) { const t = 3 * q + q * (i / nUnder), y = y1 - r + r * Math.cos(t); pts.push([y, -down + r + r * Math.sin(t) + lift(y)]); }
  const top = linkTop(y0, y1, up, { crown, endAlong, endDown, sq, from: -down + r, nEnd, step });
  pts.push(...top.slice(1, -1));
  const long = Math.max(0.4, 1.6 * step);   // only the end faces are longer than this: the curves above are already cut
  return densify(pts, long, 0.05, long);
}

// ---------------------------------------------------------------------------------------------------------------
// The surface of a piece: a profile swept across a width, as one grid, so the normals run on from the top over each
// edge into the side face.

const NEAR_X = 0.05, NEAR_G = 0.975;   // the extra column beside a round edge: mm on the skin, share of the way out on a side face

/** A side that faces a hairline between two rows: a small radius, a flat face in shade. */
export const sideHair = (r = 0.10) => ({ r, n: 2, rings: 1, dome: 0, bright: false });
/** A side that is the bracelet's own edge: a true radius and a domed face, both polished whatever the top's finish. */
export const sideBright = (r, dome, { n = 6, rings = 4 } = {}) => ({ r, n, rings, dome, bright: true });

/**
 * prof: the side profile. xa(y), xb(y): the piece's two sides. a, b: each side's { r: edge radius, n: steps round it,
 * rings: steps across the side face, dome: how far the face stands out }. crown: fall of the skin from the middle to
 * the two long edges, one number or [towards a, towards b].
 * Returns the grid { P, N, rows, m, kinds, n } with columns from the middle of side a's face to the middle of side b's.
 */
export function sweep(prof, xa, xb, { a, b, crown = 0, nTop = 6 }) {
  const n = prof.length, nor = normals2(prof), kinds = [];
  const cA = Array.isArray(crown) ? crown[0] : crown, cB = Array.isArray(crown) ? crown[1] : crown;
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
  const ringOf = (e, c) => prof.map((p, i) => [p[0] - nor[i][0] * (e.r + c), p[1] - nor[i][1] * (e.r + c)]);
  const centreOf = (r) => { let y = 0, z = 0; for (const p of r) { y += p[0] / n; z += p[1] / n; } return [y, z]; };
  const ringA = ringOf(a, cA), ringB = ringOf(b, cB), ctrA = centreOf(ringA), ctrB = centreOf(ringB);
  const Pn = new Float32Array(rows * m * 3), N = new Float32Array(rows * m * 3);
  for (let i = 0; i < rows; i++) {
    const ii = i % n, y0 = prof[ii][0], z0 = prof[ii][1], A = xa(y0), Bx = xb(y0), half = (Bx - A) / 2, mid = (A + Bx) / 2;
    for (let j = 0; j < m; j++) {
      const q = kinds[j], o = (i * m + j) * 3;
      let x, y, z;
      if (q.cap) {
        const r = q.cap < 0 ? ringA[ii] : ringB[ii], c = q.cap < 0 ? ctrA : ctrB, e = q.cap < 0 ? a : b;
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
        d += (f < 0 ? cA : cB) * f * f;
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
export function strip(G, j0, j1, uv, grey, i0 = 0, i1 = G.rows - 1) {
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
 * One piece of steel: `prof` swept from xa to xb. shade[i] is the grey of profile point i on the skin. uRef: see below. A side marked
 * `bright` (sideBright) is the bracelet's own edge: its round edge and side face are polished and domed, whatever
 * the skin's finish; the other sides (sideHair) face a hairline and are in shade, `hairGrey`. With `satinUnder`, the
 * direction [y, z] that is down for this piece, the part of the skin that faces the wrist is given apart, as `under`
 * (a polished centre link is satin underneath).
 * Returns { skin, under, polished, G, faceAt }: lists of geometries (position, normal, uv with the grain along the
 * bracelet, grey vertex colour), the grid, and faceAt(side, y, z): how far side -1 or +1's face stands out of its
 * edge line at (y, z), for seating a screw head on it.
 */
export function piece(prof, shade, xa, xb, { a, b, crown = 0, nTop = 6, uOff = 0, uRef = null, satinUnder = null, hairGrey = 0.3, tile = BRUSH_TILE }) {
  const G = sweep(prof, xa, xb, { a, b, crown, nTop }), n = G.n, kinds = G.kinds;
  const len = [0];
  for (let i = 1; i <= n; i++) { const p = prof[i - 1], q = prof[i % n]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const jA0 = a.rings + 1, jA1 = jA0 + a.n, jB0 = jA1 + nTop + 2, jB1 = jB0 + b.n, last = jB1 + b.rings + 1;
  const sA = a.bright ? jA1 - 1 : jA0, sB = b.bright ? jB0 + 1 : jB1;   // where the skin's finish gives way to the side's
  // uRef = [y, z, u]: the grain's U is the distance along the BAND, u mm at the point of the profile nearest (y, z) and
  // growing with y there, so the brushing runs on from link to link as on one sheet. Without it U is the distance
  // round this profile from its first point, plus uOff.
  let iRef = 0, u0 = uOff, uDir = 1;
  if (uRef) {
    let best = Infinity;
    prof.forEach((q, i) => { const d = Math.hypot(q[0] - uRef[0], q[1] - uRef[1]); if (d < best) { best = d; iRef = i; } });
    const p0 = prof[(iRef + n - 1) % n], p1 = prof[(iRef + 1) % n], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    uDir = Math.sign(p1[0] - p0[0]) || 1;
    u0 = uRef[2] + uDir * ((prof[iRef][0] - uRef[0]) * (p1[0] - p0[0]) + (prof[iRef][1] - uRef[1]) * (p1[1] - p0[1])) / l;
  }
  const uv = (i, j, x, out) => { out[0] = (u0 + uDir * (len[i] - len[iRef])) / tile; out[1] = x / tile; };
  const grey = (i, j) => {
    const q = kinds[j], s = shade[i % n];
    if (q.cap) return (q.cap < 0 ? a : b).bright ? 0.88 + 0.1 * (1 - q.g) : hairGrey;
    if (q.fil) { const e = q.fil < 0 ? a : b, f = Math.sin(q.phi); return e.bright ? s + (1 - s) * f : s + (Math.min(s, hairGrey) - s) * f * f; }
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
  const faceAt = (side, y, z) => domeAt(G, side, y, z, (side < 0 ? a : b).dome || 0);
  return { skin, under, polished: [strip(G, 0, sA, uv, grey), strip(G, sB, last, uv, grey)], G, faceAt };
}

/** The face of a domed side at (y, z): how far it stands out there. */
export function domeAt(G, side, y, z, dome) {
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
