// The Jubilee bracelet's links and its two end links. The loop itself is band.js's (solveBand); the clasp, from pin 17
// of one half to pin 17 of the other, is clasp.js's.
//
// A "segment" is the rigid body between two neighbouring pins. Even segments carry rows 2 and 4, odd segments rows 1, 3
// and 5, so the rows are laid like bricks and every pin ties all five. Each piece is one pitch between its pin holes
// with a rounded end beyond each, so a visible link is two pitches long. Seen from the side a piece is a half-barrel:
// round about each pin on the wrist side (so two neighbours clear each other at any bend), and one arc from end to end
// on the outside, highest in the middle. Each segment is its own object placed at its pin and turned to its heading.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, merge, polyArea, polyNormals } from '../../kit/geo.js';
import { BAND, RHO, ROW_FINISH, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugSlope, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
const HALF = P / 2 + RHO;   // half the length of a visible link, crown to end
const SQ = 2.3;             // the barrel is a superellipse of this power: a little fuller than an ellipse, tighter at the ends
const PIN_R = 0.4, WASHER_R = 1.15;
const BAR_Z0 = -(DOWN - 0.07), BAR_Z1 = -0.52;   // the bar under each valley, wrist side to its top edge
const PIN_PROUD = 0.16;     // a pin's end stands this far out of the bracelet's edge, just clear of the domed side face
const EDGE_OUTER = 0.16, CROWN_OUTER = 0.03;    // eased long edges and pillow of the brushed outer links
const EDGE_CENTRE = 0.09, CROWN_CENTRE = 0.012; // and of the polished centre links: all but flat across, as in the photos
// Estimates of this file (not in band.js or dims.js):
const END_IN = 15.5;        // the end link runs in to this y, inside the case
const END_FLOOR = 0.14;     // its underside sits this far above the lugs' undersides
const KNUCKLE_R = 1.0;      // steel under the first pin (a link has RHO there): keeps the end link's hang small
const TOE_R = DOWN + 0.1;   // the end link's toe keeps this far from the first pin, clear of segment 0's swing
const CORE_IN = 0.3;        // the end link's core is this far inside the rows' top and underside

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** Grey for a point in a valley `w` mm wide: how much of the room it still sees. For the AO materials. */
const occl = (w) => 0.1 + 0.9 * smooth((w - 0.1) / 1.5);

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
 * A side face with real curvature, for the bracelet's two edges, which are polished: a flat polished face mirrors one
 * patch of the room. It rises `bulge` in the middle. `ring` is the profile (anticlockwise), inset as extrude insets its
 * side faces; xOf(y) is the edge's x at y; side is -1 or +1.
 */
function domeFlank(poly, inset, xOf, side, bulge = 0.14, rings = 3) {
  const n = poly.length, nor = polyNormals(poly);
  const ring = poly.map((p, i) => [p[0] - nor[i][0] * inset, p[1] - nor[i][1] * inset]);
  let cy = 0, cz = 0;
  for (const p of ring) { cy += p[0] / n; cz += p[1] / n; }
  const pos = (i, j, out) => {
    const f = 1 - j / rings;
    out[0] = xOf(cy + (poly[i][0] - cy) * f) + side * bulge * (1 - f * f);
    out[1] = cy + (ring[i][0] - cy) * f; out[2] = cz + (ring[i][1] - cz) * f;
  };
  const t3 = [0, 0, 0];
  const uv = (i, j, out) => { pos(i % n, j, t3); out[0] = t3[1] / BRUSH_TILE; out[1] = t3[2] / BRUSH_TILE; };
  const g = gridGeo(n, rings + 1, pos, uv, { closedI: true, flip: side < 0 });
  const nrm = g.attributes.normal;   // the last ring is one point, where the grid has no normal of its own
  for (let i = 0; i <= n; i++) nrm.setXYZ(i * (rings + 1) + rings, side, 0, 0);
  return paint(g, (k) => 0.78 + 0.1 * (k % (rings + 1)) / rings);   // a touch of shade, most at the rim: it mirrors the page
}

/**
 * One extruded piece with vertex colours. `shade[i]` is the grey of profile point i on the skin; `flank(i, side)` the
 * grey of the same point on a side face (side -1 or +1). `dome` (-1 or +1) names a side that gets a domed face in
 * place of the flat one. Returns { main: the skin and flat side faces, dome: the domed face or null }.
 */
function piece(prof, shade, width, opts, flank, dome = 0) {
  let poly = prof, sh = shade, idx = prof.map((_, i) => i);
  if (polyArea(poly) < 0) { poly = poly.slice().reverse(); sh = sh.slice().reverse(); idx.reverse(); } // extrude would reverse it
  const n = poly.length;
  const e = extrude(poly, width, opts);
  const cols = e.skin.attributes.position.count / (n + 1);
  // the eased edge runs down into the hairline beside it: it takes the side face's shade, half of it at its upper edge
  const main = [paint(e.skin, (k) => {
    const i = Math.floor(k / cols) % n, j = k % cols;
    if (j > 1 && j < cols - 2) return sh[i];
    const f = flank(idx[i], j < 2 ? -1 : 1);
    return Math.min(sh[i], j === 0 || j === cols - 1 ? f : (1 + f) / 2);
  })];
  if (dome >= 0) main.push(paint(e.capA, (k) => flank(idx[k], -1)));
  if (dome <= 0) main.push(paint(e.capB, (k) => flank(idx[k], 1)));
  const inset = Math.min(opts.edge, width / 2 * 0.45) + (opts.crown || 0);
  return { main, dome: dome ? domeFlank(poly, inset, dome < 0 ? opts.x0 : opts.x1, dome) : null };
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
  const R = DOWN + 0.07, zb = BAR_Z0, zt = BAR_Z1, pts = [];
  const f0 = Math.asin(-zb / R), f1 = Math.asin(-zt / R);
  for (let i = 0; i <= n; i++) { const f = f0 + (f1 - f0) * i / n; pts.push([P - R * Math.cos(f), -R * Math.sin(f)]); }
  for (let i = n; i >= 0; i--) { const f = f0 + (f1 - f0) * i / n; pts.push([R * Math.cos(f), -R * Math.sin(f)]); }
  return pts;
}

/**
 * A pin, with a thin dark washer in each hairline between two rows. A hairline is a slot right through the bracelet;
 * the washers and the bars shut it, and both are hidden between the rows' side faces.
 */
function rod(width, gaps) {
  const cyl = (r, w) => new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2);
  return [paint(cyl(PIN_R, width), () => 1), ...gaps.map(x => paint(cyl(WASHER_R, 0.03).translate(x, 0, 0), () => 0.07))];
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
      edge: outer ? EDGE_OUTER : EDGE_CENTRE, crown: outer ? CROWN_OUTER : CROWN_CENTRE, nx: outer ? 3 : 6,
      x0: (y) => at(y)[i].x0, x1: (y) => at(y)[i].x1,
    }, flank, i === 0 ? -1 : i === 4 ? 1 : 0);
    out[ROW_FINISH[i]].push(...g.main);
    if (g.dome) out.polished.push(g.dome);   // the bracelet's edges are polished
  }
  // the bar: right across, so it also closes the hairline between two rows; inside this segment's own pieces it is hidden
  const half = bandWidth(s0 + P) / 2 - 0.45;
  const e = extrude(bar, 2 * half, { edge: 0 });
  // steel on its wrist side only: its other faces and its ends are down in a valley, seen between two links, in shade
  const p = e.skin.attributes.position;
  const bars = [
    paint(e.skin, (j) => (p.getZ(j) < BAR_Z0 + 0.02 ? 0.9 : 0.08)),
    paint(e.capA, () => 0.08), paint(e.capB, () => 0.08),
  ];
  const rows0 = rowsAt(bandWidth(s0));
  return {
    brushed: out.brushed.length ? merge(out.brushed) : null,
    polished: out.polished.length ? merge(out.polished) : null,
    // the first pin stops inside the end link: it would otherwise run into the lugs, a hair above their undersides
    pin: merge([...rod(rows0[4].x1 - rows0[0].x0 + (k === 0 ? -0.1 : 2 * PIN_PROUD), [0, 1, 2, 3].map(i => (rows0[i].x1 + rows0[i + 1].x0) / 2)), ...bars]),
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
  // The top from a valley's edge at s inward: one barrel after another, a valley between, cut off at the inner end.
  const rollIn = (o, sStart, n = 52) => {
    for (let a = sStart; a > sIn; a -= 2 * HALF + GAP) {
      for (let i = 0; i <= n; i++) {
        const [c, sn] = barrel(Math.PI * i / n), s = a - HALF + HALF * c;
        if (s < sIn) { push(o, pt(sIn, UP * sn), 1, UP * sn); return; }
        push(o, pt(s, UP * sn), occl(2 * Math.min(a - s, s - a + 2 * HALF) + GAP), UP * sn);
      }
    }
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
  rollIn(K, RHO);

  // --- rows 2, 4 ---
  const S = make();
  const sE = -(RHO + GAP);
  let wF = 0;
  while (wF < 4) { const q = pt(sE, -wF); if (q[1] <= floor(q[0])) break; wF += 0.01; }
  // The face stops at a toe that runs on under segment 0's round end, outside the circle that end sweeps about pin 0:
  // it shuts the slit between the two, which would otherwise show the page from straight above.
  const far = (d) => { const q = pt(sE, -d); return Math.hypot(q[0] - P0[0], q[1] - P0[1]); };
  let d0 = 0;
  while (d0 < wF && far(d0) < TOE_R) d0 += 0.01;
  const Q0 = pt(sE, -d0), a0 = Math.atan2(Q0[1] - P0[1], Q0[0] - P0[0]);
  const toe = (a) => [P0[0] + TOE_R * Math.cos(a), P0[1] + TOE_R * Math.sin(a)];
  let a1 = a0;
  while (a1 < a0 + 1.4 && toe(a1)[1] > floor(toe(a1)[0]) + 0.02) a1 += 0.01;
  const nF = 12, nT = 6;
  for (let i = 0; i <= nF; i++) { const y = END_IN + (toe(a1)[0] - 0.12 - END_IN) * i / nF; push(S, [y, floor(y)], 1, -1); }
  for (let i = 0; i <= nT; i++) push(S, toe(a1 + (a0 - a1) * i / nT), 0.35 - 0.25 * i / nT, -1);
  push(S, pt(sE, -d0 * 0.5), occl(GAP), -1);
  rollIn(S, sE);

  // --- the core: one body right across inside all five rows, so the hairlines between them are not slots ---
  const C = [], sC = sE - 0.06, yC = pt(sC, -CORE_IN)[0], nC = 12, yIn = END_IN + CORE_IN;
  let sC0 = sIn;   // its inner end stops short of the rows' own, top and underside
  while (pt(sC0, -CORE_IN)[0] < yIn) sC0 += 0.02;
  for (let i = 0; i <= nC; i++) { const y = yIn + (yC - yIn) * i / nC; C.push([y, floor(y) + CORE_IN]); }
  for (let i = 0; i <= nC; i++) C.push(pt(sC + (sC0 - sC) * i / nC, -CORE_IN));
  return { knuckle: K, short: S, core: C };
}

function endLink(M, prof) {
  const rows = rowsAt(B.widthLug);
  const brushed = [], polished = [];
  rows.forEach((r, i) => {
    const pr = i % 2 === 0 ? prof.knuckle : prof.short;
    // a side face shows only in a neighbouring row's valley, so it is in shade by how far it is below the crown
    const flank = (j) => 0.22 + 0.78 * smooth((pr.v[j] - 0.2) / 1.1);
    const g = piece(pr.pts, pr.sh, r.x1 - r.x0, {
      edge: r.outer ? EDGE_OUTER : EDGE_CENTRE, crown: r.outer ? CROWN_OUTER : CROWN_CENTRE, nx: r.outer ? 3 : 6, center: (r.x0 + r.x1) / 2,
    }, flank);
    (ROW_FINISH[i] === 'brushed' ? brushed : polished).push(...g.main);
  });
  const core = extrude(prof.core, rows[4].x1 - rows[0].x0 - 0.6, { edge: 0 });
  brushed.push(...[core.skin, core.capA, core.capB].map(g => paint(g, () => 0.08)));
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

  // the kit's satin, taking the bar's shade from vertex colours as brushedAO does for brushed
  const satin = M.satin ? Object.assign(M.satin.clone(), { vertexColors: true }) : M.satin;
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
      s.add(mesh(geos[k].pin, satin, 'pin and bar'));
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
