// The Jubilee bracelet's links and its two end links. The loop itself is band.js's (solveBand); the clasp, from pin 17
// of one half to pin 17 of the other, is clasp.js's.
//
// A "segment" is the rigid body between two neighbouring pins. Even segments carry rows 2 and 4, odd segments rows 1, 3
// and 5, so the rows are laid like bricks and every pin ties all five. Each piece is one pitch between its pin holes
// with a rounded end beyond each, so a visible link is two pitches long. Seen from the side a piece is a half-barrel:
// round about each pin on the wrist side (so two neighbours clear each other at any bend), and one arc from end to end
// on the outside, highest in the middle. Each segment is its own object placed at its pin and turned to its heading.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge, polyArea } from '../../kit/geo.js';
import { BAND, RHO, ROW_FINISH, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugSlope, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
const HALF = P / 2 + RHO;   // half the length of a visible link, crown to end
const SQ = 2.3;             // the barrel is a superellipse of this power: a little fuller than an ellipse, tighter at the ends
const PIN_R = 0.4;
// Estimates of this file (not in band.js or dims.js):
const END_IN = 15.5;        // the end link runs in to this y, inside the case
const END_FLOOR = 0.14;     // its underside sits this far above the lugs' undersides
const KNUCKLE_R = 1.0;      // steel under the first pin (a link has RHO there): keeps the end link's hang small

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** Grey for a point in a valley `w` mm wide: how much of the room it still sees. For the AO materials. */
const occl = (w) => 0.13 + 0.87 * smooth((w - 0.1) / 1.0);

/** Point of the barrel at parameter t (0 at the far end, PI at the near end): [along, up], each -1..1 and 0..1. */
function barrel(t) {
  const c = Math.cos(t), s = Math.sin(t), e = 2 / SQ;
  return [Math.sign(c) * Math.pow(Math.abs(c), e), Math.pow(Math.abs(s), e)];
}

/** Height of a barrel centred on yc above the pin line at y. */
function barrelZ(y, yc) {
  const u = Math.abs(y - yc) / HALF;
  return u >= 1 ? 0 : UP * Math.pow(1 - Math.pow(u, SQ), 1 / SQ);
}

/** Give a geometry a grey vertex colour from fn(vertex index). */
function paint(g, fn) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const v = fn(k); c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/**
 * One extruded piece with vertex colours. `shade[i]` is the grey of profile point i on the skin; `flank(i, side)` the
 * grey of the same point on the side face (side -1 or +1). Returns the three geometries, coloured.
 */
function piece(prof, shade, width, opts, flank) {
  let poly = prof, sh = shade, idx = prof.map((_, i) => i);
  if (polyArea(poly) < 0) { poly = poly.slice().reverse(); sh = sh.slice().reverse(); idx.reverse(); } // extrude would reverse it
  const n = poly.length;
  const e = extrude(poly, width, opts);
  const cols = e.skin.attributes.position.count / (n + 1);
  paint(e.skin, (k) => sh[Math.floor(k / cols) % n]);
  paint(e.capA, (k) => flank(idx[k], -1));
  paint(e.capB, (k) => flank(idx[k], 1));
  return [e.skin, e.capA, e.capB];
}

/** Side profile of one link piece, pins at (0, 0) and (P, 0), outside face up, anticlockwise. */
function linkProfile(nTop = 60, nEnd = 9) {
  const q = Math.PI / 2, pts = [];
  // wrist side: round about each pin, a touch deeper and flat between them
  for (let i = 0; i <= nEnd; i++) {
    const f = i / nEnd, r = RHO + (DOWN - RHO) * smooth(f), a = 2 * q + q * f;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  for (const f of [0.05, 0.27, 0.5, 0.73, 0.95]) pts.push([P * f, -DOWN]);
  for (let i = 0; i <= nEnd; i++) {
    const f = i / nEnd, r = RHO + (DOWN - RHO) * smooth(1 - f), a = 3 * q + q * f;
    pts.push([P + r * Math.cos(a), r * Math.sin(a)]);
  }
  // outside: the half-barrel
  for (let i = 1; i < nTop; i++) { const [c, s] = barrel(Math.PI * i / nTop); pts.push([P / 2 + HALF * c, UP * s]); }
  return pts;
}

/**
 * A bar under each valley, rigid with the segment in between: the gap between two round link ends would otherwise be a
 * slit one can see through. It stays outside a circle about each pin that no link's underside leaves at any bend.
 */
function barProfile(n = 5) {
  const R = DOWN + 0.07, zb = -(DOWN - 0.07), zt = -0.52, pts = [];
  const f0 = Math.asin(-zb / R), f1 = Math.asin(-zt / R);
  for (let i = 0; i <= n; i++) { const f = f0 + (f1 - f0) * i / n; pts.push([P - R * Math.cos(f), -R * Math.sin(f)]); }
  for (let i = n; i >= 0; i--) { const f = f0 + (f1 - f0) * i / n; pts.push([R * Math.cos(f), -R * Math.sin(f)]); }
  return pts;
}

function rod(width) {
  return new THREE.CylinderGeometry(PIN_R, PIN_R, width, 16).rotateZ(Math.PI / 2);
}

/** Geometry of segment k (pin k to pin k + 1) in its own frame: +Y along the link, +Z outward. */
function segmentGeometry(k, s0, prof, shade, bar) {
  const at = (y) => rowsAt(bandWidth(s0 + y));
  const mid = at(P / 2);
  const out = { brushed: [], polished: [] };
  for (const i of rowsOf(k)) {
    const outer = mid[i].outer;
    // A side face shows only where it stands above the neighbouring row, whose valley is over the middle of this piece.
    const flank = (j, side) => {
      if ((i === 0 && side < 0) || (i === 4 && side > 0)) return 1;   // the bracelet's own edge
      const [y, z] = prof[j];
      return 0.2 + 0.8 * smooth((z - Math.max(barrelZ(y, -P / 2), barrelZ(y, 1.5 * P))) / 1.0);
    };
    const g = piece(prof, shade, mid[i].x1 - mid[i].x0, {
      edge: outer ? 0.16 : 0.15, crown: outer ? 0.03 : 0.1, nx: outer ? 3 : 6,
      x0: (y) => at(y)[i].x0, x1: (y) => at(y)[i].x1,
    }, flank);
    out[ROW_FINISH[i]].push(...g);
  }
  // the bar: across the rows this segment does not carry
  const even = k % 2 === 0;
  const half = even ? bandWidth(s0 + P / 2) / 2 - 0.3 : 1.5 * B.rowCentre - 0.1;
  const e = extrude(bar, 2 * half, { edge: 0 });
  const dark = [e.skin, e.capA, e.capB].map(g => paint(g, () => 0.07));
  out[even ? 'polished' : 'brushed'].push(...dark);
  const rows0 = rowsAt(bandWidth(s0));
  return {
    brushed: out.brushed.length ? merge(out.brushed) : null,
    polished: out.polished.length ? merge(out.polished) : null,
    pin: rod(rows0[4].x1 - rows0[0].x0 + 0.02),
  };
}

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}

/**
 * Profiles of the end link in the watch's own (y, z). Its top is laid out along the "pin line", the line under the lug
 * tops on which pin 0 sits: s is the distance along it from pin 0 (+ outward), v the height above it. So the top is
 * UP above that line, topGap under the lug tops, and it rolls down to the line at each valley exactly as a link does.
 *   knuckle - rows 1, 3, 5: wraps pin 0 with the far half of a link, a false valley one link back (the rows read as
 *             links right up to the case), then on into the case
 *   short   - rows 2, 4: cut one link end short of pin 0 to leave room for segment 0, rolled over like a link's end
 * Each is { pts, sh, v }: the points, the grey of each, and its height above the pin line (-1 on the underside).
 */
function endLinkProfiles(P0) {
  const depth = B.topGap + UP;
  const ys = [], ss = [];
  let prev = null, acc = 0;
  for (let y = 13.5; y <= 26.6; y += 0.02) {
    const q = underLugTop(y, depth);
    if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    ys.push(y); ss.push(acc); prev = q;
  }
  const sPin = interp(ys, ss, B.pinBaseY);
  const baseY = (s) => interp(ss, ys, s + sPin);
  const pt = (s, v) => underLugTop(baseY(s), depth - v);
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const th = Math.atan(lugSlope(B.pinBaseY));
  const make = () => ({ pts: [], sh: [], v: [] });
  const push = (o, p, shade, v) => { o.pts.push(p); o.sh.push(shade); o.v.push(v); };
  const crownIn = (o, sFrom) => {
    for (let s = sFrom - 0.45; s > sIn + 0.3; s -= 0.5) push(o, pt(s, UP), 1, UP);
    push(o, pt(sIn, UP), 1, UP);
  };

  // --- rows 1, 3, 5 ---
  const K = make();
  const B0 = [P0[0] + KNUCKLE_R * Math.sin(th), P0[1] - KNUCKLE_R * Math.cos(th)]; // under the pin, square to the lug top
  const under = (y) => {
    const f = floor(y), l = B0[1] + (y - B0[0]) * Math.tan(th);
    return 0.5 * (f + l - Math.sqrt((f - l) * (f - l) + 0.02));
  };
  const nU = 18;
  for (let i = 0; i < nU; i++) { const y = END_IN + (B0[0] - END_IN) * i / nU; push(K, [y, under(y)], 1, -1); }
  const Q = pt(RHO, 0);
  const rQ = Math.hypot(Q[0] - P0[0], Q[1] - P0[1]), aQ = Math.atan2(Q[1] - P0[1], Q[0] - P0[0]), aB = th - Math.PI / 2;
  const nK = 12;
  for (let i = 0; i < nK; i++) {
    const f = i / nK, r = KNUCKLE_R + (rQ - KNUCKLE_R) * f * f, a = aB + (aQ - aB) * f;
    const u = r * Math.cos(a - th);
    push(K, [P0[0] + r * Math.cos(a), P0[1] + r * Math.sin(a)], occl(2 * (RHO - u) + GAP), -1);
  }
  const nA = 52;
  for (let i = 0; i <= nA; i++) {
    const [c, sn] = barrel(Math.PI * i / nA), s = -P / 2 + HALF * c;
    push(K, pt(s, UP * sn), occl(2 * Math.min(RHO - s, s + P + RHO) + GAP), UP * sn);
  }
  const sV = -(P + RHO + GAP), nB = 26;
  for (let i = 0; i <= nB; i++) {
    const [c, sn] = barrel(Math.PI / 2 * i / nB), s = sV - HALF + HALF * c;
    push(K, pt(s, UP * sn), occl(2 * (sV - s) + GAP), UP * sn);
  }
  crownIn(K, sV - HALF);

  // --- rows 2, 4 ---
  const S = make();
  const sE = -(RHO + GAP);
  let wF = 0;
  while (wF < 4) { const q = pt(sE, -wF); if (q[1] <= floor(q[0])) break; wF += 0.01; }
  const F = pt(sE, -wF);
  const nF = 12;
  for (let i = 0; i <= nF; i++) { const y = END_IN + (F[0] - 0.3 - END_IN) * i / nF; push(S, [y, floor(y)], 1, -1); }
  push(S, pt(sE, -(wF - 0.25)), 0.4, -1);
  push(S, pt(sE, -(wF - 0.25) * 0.55), occl(GAP), -1);
  for (let i = 0; i <= nB; i++) {
    const [c, sn] = barrel(Math.PI / 2 * i / nB), s = sE - HALF + HALF * c;
    push(S, pt(s, UP * sn), occl(2 * (sE - s) + GAP), UP * sn);
  }
  crownIn(S, sE - HALF);
  return { knuckle: K, short: S };
}

function endLink(M, prof) {
  const rows = rowsAt(B.widthLug);
  const brushed = [], polished = [];
  rows.forEach((r, i) => {
    const pr = i % 2 === 0 ? prof.knuckle : prof.short;
    // a side face shows only in a neighbouring row's valley, so it is in shade by how far it is below the crown
    const flank = (j) => 0.22 + 0.78 * smooth((pr.v[j] - 0.2) / 1.1);
    const g = piece(pr.pts, pr.sh, r.x1 - r.x0, {
      edge: r.outer ? 0.16 : 0.15, crown: r.outer ? 0.03 : 0.1, nx: r.outer ? 3 : 6, center: (r.x0 + r.x1) / 2,
    }, flank);
    (ROW_FINISH[i] === 'brushed' ? brushed : polished).push(...g);
  });
  return { brushed: merge(brushed), polished: merge(polished) };
}

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (failures.length) { if (!Array.isArray(report.warnings)) report.warnings = []; report.warnings.push(...failures.map(f => `bracelet: ${f}`)); }
  }
  const group = new THREE.Group();
  group.name = 'bracelet';

  const N = L.pins.length - 1;   // segments per half, pin 0 to pin N; pin N itself is the clasp's
  const prof = linkProfile();
  const shade = prof.map(([y]) => occl(2 * Math.min(y + RHO, P + RHO - y) + GAP));
  const bar = barProfile();
  const geos = [];
  for (let k = 0; k < N; k++) geos.push(segmentGeometry(k, L.s[k], prof, shade, bar));
  const end = endLink(M, endLinkProfiles(L.pins[0]));

  const halves = [];
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;
    const el = new THREE.Group();
    el.name = 'end link';
    el.add(mesh(end.brushed, M.brushedAO, 'end link brushed rows'), mesh(end.polished, M.polishedAO, 'end link polished rows'));
    half.add(el);
    const links = [];
    for (let k = 0; k < N; k++) {
      const s = new THREE.Group();
      s.name = `link ${k + 1}`;
      if (geos[k].brushed) s.add(mesh(geos[k].brushed, M.brushedAO, 'outer rows'));
      if (geos[k].polished) s.add(mesh(geos[k].polished, M.polishedAO, 'centre rows'));
      s.add(mesh(geos[k].pin, M.satin, 'pin'));
      half.add(s);
      links.push(s);
    }
    halves.push({ half, links });
    group.add(half);
  }

  /** Place every link on a solved loop. */
  function pose(loop) {
    for (const { links } of halves) {
      links.forEach((s, k) => {
        s.position.set(0, loop.pins[k][0], loop.pins[k][1]);
        s.rotation.x = loop.heading[k];
      });
    }
  }
  pose(L);
  return { group, loop: L, pose, halves };
}
