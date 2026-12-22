// The five-row bracelet's links and its two end links. The loop, the rows and the widths are band.js's; the clasp, from
// pin 13 of one half to pin 13 of the other, is clasp.js's.
//
// A "segment" is the rigid body between two neighbouring pins: rows 2 and 4 on the even ones, rows 1, 3 and 5 on the odd,
// so the rows are laid like bricks. Each visible link is one closed lens swept across its row (kit/link.js piece): one grid
// all the way round, convex on the wrist side as well. Rows 1 and 5 are satin with the grain along the bracelet, their
// outer faces and the edge round them polished; rows 2 to 4 are polished with rounded long edges, satin on the wrist side.
//
// What lies between two links of a row: the pins are buried in the links' ends, 1.8 from the valley, so what the photographs
// show down there is the cross-piece of the segment in between: a short flat bar beside the next row, then a thinner rod
// that stops short of the bracelet's edge. Under both runs a dark sheet, which also shuts the hairlines between the rows.
//
// Units mm. A segment's own frame: +X across, +Y along the chain towards the clasp, +Z outward, pins at (0, 0) and (pitch, 0).
// Runs in node with no materials: the loop check calls buildBracelet there.
import * as THREE from '../../vendor/three.module.js';
import { arc, extrude, merge, polyArea, roundPoly } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { bandLine } from '../../kit/knuckle.js';
import { densify, insetPoly2, piece, placed, polyGap, sideBright, sideHair, smooth } from '../../kit/link.js';
import { BAND, LENS, ROW_FINISH, bandWidth, lens, rowsAt, rowsOf, solveBand } from './band.js';
import { D, lugSlope, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const P = BAND.pitch, UP = BAND.thicknessUp, HALF = LENS.half, TIP = LENS.tip;
const RHO = HALF - P / 2;            // from a pin to the end of the link beyond it: 1.6
const AIR = 0.05;                    // least room between two links of a row, between two rows, and round a cross-piece
const WANDER = 0.05;                 // most the links' crests may leave a smooth line

// --- figures of this file ---
// NOT IN DIMS: the side outline measured on the sibling's side picture (crops/lens.png, two links) lies between lens(),
// an ellipse, and two arcs that run into points of radius LENS.tip: this share of the ellipse. As drawn the point's radius is 0.54.
const ELLIPSE = 0.33;
const EDGE = 0.17, DOME = 0.03;      // [S] bright edge round the bracelet's polished side, 0.15 to 0.2; the side is all but flat
const ROUND = 0.24, CROWN = 0.05;    // [R] long edges of the polished rows: their highlights end in a curve about this wide
const CROWN_OUTER = 0.03;
const BAR = { half: 0.28, top: -0.42, foot: -0.95, outer: 1.35, inner: 0.46 };   // [R] the flat bar: 1.35 long beside rows 1 and 5...
const ROD = { r: 0.19, z: -0.52, reach: 2.8 };                                   // [R] ...and the rod, to 2.8 from the row beside it
const SHEET_IN = 0.3;                // the dark sheet stops this far inside the bracelet's edges
const HOLES = [[0, 11, 'hole'], [0, 9, 'hole'], [1, 11, 'screw']];   // [S] [half, segment, kind]: seen on the crown side, at the pin away from the clasp
// the end link
const E = {
  air: 0.05,                         // its sides stop this far short of the lugs
  gap: 0.32,                         // its rows 2 and 4 to the first links of those rows
  wall: D.caseR,                     // the case's round wall between the lugs, which its inner end follows...
  sink: 0.6,                         // ...and runs this far into
  roll: 0.22,                        // the top rolls down by this beside the wall
  toe: RHO + 0.1,                    // steel under the first links of rows 2 and 4 keeps this far from pin 0
  hold: 0.06, holdY: 20.4,           // the underside is no lower than this out to this y, where the case's floor ends
  floor: 0.14,                       // then this far above the lugs' undersides
};

// ---------------------------------------------------------------------------------------------------------------
// The lens

const TIP_Y = HALF - TIP, ARC_R = (TIP_Y * TIP_Y + UP * UP - TIP * TIP) / (2 * (UP - TIP));
/** Height of a link's face at a distance y from its middle. */
function face(y) {
  y = Math.min(HALF, Math.abs(y));
  const meet = TIP_Y * ARC_R / (ARC_R - TIP);
  const two = y < meet ? Math.sqrt(ARC_R * ARC_R - y * y) - (ARC_R - UP) : Math.sqrt(Math.max(0, TIP * TIP - (y - TIP_Y) ** 2));
  return ELLIPSE * lens(y) + (1 - ELLIPSE) * two;
}

/** Side profile of a link, pins at (0, 0) and (P, 0): closed, anticlockwise, close-set round the points. */
function lensProfile(n = 38) {
  const pts = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const y = s * HALF * Math.cos(Math.PI * i / n); pts.push([P / 2 + y, s * face(y)]); }
  return pts;
}

/** Grey for a point of a valley `d` from the link's end: how much of the room it still sees. */
const occl = (d) => 0.42 + 0.58 * smooth(d / 0.75);

// ---------------------------------------------------------------------------------------------------------------
// Small geometry, always with position, normal, uv and colour

function paint(g, v) {
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** Flat triangles from a list of [x, y, z], three a triangle, in one grey. */
function tris(pts, grey) {
  const n = pts.length, pos = new Float32Array(pts.flat()), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  return paint(g, grey);
}

/** A sheet through the points `line` of [y, z], as wide as xa(y) to xb(y), seen from both sides. */
function sheet(line, xa, xb, grey) {
  const out = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [y0, z0] = line[i], [y1, z1] = line[i + 1];
    const a = [xa(y0), y0, z0], b = [xb(y0), y0, z0], c = [xb(y1), y1, z1], d = [xa(y1), y1, z1];
    out.push(a, b, c, a, c, d, a, c, b, a, d, c);
  }
  return tris(out, grey);
}

/** A closed profile of [y, z] pushed from xa to xb, all in one grey. */
function prism(poly, xa, xb, grey, edge = 0) {
  const e = extrude(poly, xb - xa, { edge, center: (xa + xb) / 2 });
  return [e.skin, e.capA, e.capB].map((g) => paint(g, grey));
}

/**
 * Move a geometry's points by to(x, y, z) -> [x, y, z] and turn its normals with them (by the map's own slopes, taken by
 * differences), so a bent face still shades as the face it has become.
 */
function warp(g, to) {
  const p = g.attributes.position, n = g.attributes.normal, h = 1e-3, v = new THREE.Vector3(), J = new THREE.Matrix3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const c = [0, 1, 2].map((k) => {
      const a = to(x + (k === 0 ? h : 0), y + (k === 1 ? h : 0), z + (k === 2 ? h : 0)), b = to(x - (k === 0 ? h : 0), y - (k === 1 ? h : 0), z - (k === 2 ? h : 0));
      return a.map((q, m) => (q - b[m]) / (2 * h));
    });
    J.set(c[0][0], c[1][0], c[2][0], c[0][1], c[1][1], c[2][1], c[0][2], c[1][2], c[2][2]).invert().transpose();
    v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(J).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, ...to(x, y, z));
  }
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// A segment

/** The dark sheet's line: through both pins, dipping under the valley midway, clear of the links on either side of it. */
const SAG = [[0, 0], [1.0, -0.55], [1.32, -0.95], [P - 1.32, -0.95], [P - 1.0, -0.55], [P, 0]];
const barPoly = (dz = 0) => roundPoly([[P / 2 - BAR.half, BAR.foot + dz], [P / 2 + BAR.half, BAR.foot + dz], [P / 2 + BAR.half, BAR.top + dz], [P / 2 - BAR.half, BAR.top + dz]], 0.05, 2);
const rodPoly = (dz = 0) => arc(P / 2, ROD.z + dz, ROD.r, 0, Math.PI * 2, 12, true);

/** A pin hole or a slotted screw head, drawn on a side face: rings about (0, 0) in the plane x = 0, facing `side`. */
function pinHead(kind, side) {
  const N = 28, pos = [], nor = [], uv = [], col = [], idx = [];
  // a ring from r0 out to r1, its light taken as if the steel leant towards (+) or away from (-) the middle by `lean`
  const ring = (r0, r1, lean0, lean1, grey, lift) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) for (const [r, lean] of [[r0, lean0], [r1, lean1]]) {
      const a = 2 * Math.PI * i / N, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(1, lean);
      pos.push(side * lift, r * c, r * s); nor.push(side / l, -lean * c / l, -lean * s / l); uv.push(0, 0); col.push(grey, grey, grey);
      if (i < N) { const k = base + 2 * i, q = r === r0 ? [k, k + 1, k + 3, k, k + 3, k + 2] : null; if (q) idx.push(...(side > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]])); }
    }
  };
  if (kind === 'hole') {
    ring(0.6, 0.67, 0.9, 0.5, 1, 0.012);         // the bright rim
    ring(0.4, 0.6, 1.8, 2.6, 0.55, 0.01);        // its wall, lit from the far side
    ring(0, 0.4, 0, 0, 0.05, 0.01);
  } else {
    ring(0.75, 0.81, 0.7, 0.4, 1, 0.01);
    ring(0.7, 0.75, 0, 0, 0.06, 0.012);
    ring(0.58, 0.7, -0.2, -0.9, 1, 0.014);       // the head's rounded edge...
    ring(0, 0.58, 0, -0.2, 0.95, 0.014);         // ...and face
    const base = pos.length / 3, t = 0.9, w = 0.14;   // the slot
    for (const [u, v] of [[-0.68, -w], [0.68, -w], [0.68, w], [-0.68, w]]) { pos.push(side * 0.02, u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)); nor.push(side, 0, 0); uv.push(0, 0); col.push(0.05, 0.05, 0.05); }
    idx.push(...(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((k) => base + k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

const buckets = () => ({ satin: [], polished: [], under: [], dark: [] });

/** Geometry of segment k in its own frame. head: [local side, kind] of the pin shown on an outer link's side, or null. */
function segment(k, s0, prof, shade, head, first, dz) {
  const at = (y) => rowsAt(bandWidth(s0 + y)), out = buckets();
  const bright = sideBright(EDGE, DOME, { n: 4, rings: 3 }), hair = sideHair(0.1), soft = { ...sideHair(ROUND), n: 4 };
  const uRef = [P / 2, UP, s0 + P / 2];
  for (const i of rowsOf(k)) {
    const satin = ROW_FINISH[i] === 'brushed', xa = (y) => at(y)[i].x0, xb = (y) => at(y)[i].x1;
    const g = piece(prof, shade, xa, xb, satin
      ? { a: i === 0 ? bright : hair, b: i === 4 ? bright : hair, crown: CROWN_OUTER, nTop: 4, uRef, hairGrey: 0.55 }
      : { a: soft, b: soft, crown: CROWN, nTop: 6, uRef, satinUnder: [0, -1], hairGrey: 0.6 });
    if (satin) { out.satin.push(...g.skin); out.polished.push(...g.polished); }
    else { out.polished.push(...g.skin, ...g.polished); out.under.push(...g.under); }
    if (head && (head[0] < 0 ? i === 0 : i === 4)) {
      const x = (head[0] < 0 ? xa(0) : xb(0)) + head[0] * g.faceAt(head[0], 0, 0);
      out.polished.push(pinHead(head[1], head[0]).translate(x, 0, 0));
    }
  }
  // the cross-piece in the valleys of the other rows
  const mid = at(P / 2), bar = barPoly(dz);
  for (let i = k % 2 === 0 ? 0 : 1; i < 5; i += 2) {
    const { x0, x1 } = mid[i], w = x1 - x0;
    let b, r;   // the bar's and the rod's two ends
    if (i === 0) { b = [x1 - BAR.outer, x1]; r = [x1 - Math.min(ROD.reach, w - 0.35), b[0]]; }
    else if (i === 4) { b = [x0, x0 + BAR.outer]; r = [b[1], x0 + Math.min(ROD.reach, w - 0.35)]; }
    else { b = [x0, x0 + BAR.inner * w]; r = [b[1], x1]; }
    out.under.push(...prism(bar, b[0], b[1], 0.95, 0.03));
    out.polished.push(paint(new THREE.CylinderGeometry(ROD.r, ROD.r, r[1] - r[0] + 0.1, 12, 1).rotateZ(Math.PI / 2).translate((r[0] + r[1]) / 2, P / 2, ROD.z + dz), 0.9));
  }
  const line = SAG.map(([y, z]) => [y, z < -0.9 ? z + dz : z]);
  if (first) line.unshift([-1.3, 0.1]);      // in under the end link's rows, where its core stops
  if (k === BAND.segments - 1) line.push([P + 0.9, 0]);
  out.dark.push(sheet(line, (y) => at(y)[0].x0 + SHEET_IN, (y) => at(y)[4].x1 - SHEET_IN, 0.05));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The end link

const wallY = (x) => Math.sqrt(E.wall * E.wall - x * x);

/**
 * Its profiles in the watch's own (y, z), laid along the line on which pin 0 hangs under the lug top: s is the distance
 * along that line from pin 0 (+ outward), v the height above it. So the top is topGap under the lug tops, and each row
 * ends as half a link does. `first` is the first link of rows 2 and 4, placed.
 *   long   rows 1, 3 and 5: they hold pin 0 and end beyond it as a link would
 *   short  rows 2 and 4: they end short of pin 0 to leave room for the first link; under it a toe closes the valley
 *   core   one dark body right across inside all five, so the hairlines between them are not slots
 * Each profile is for a wall at y = yb; bend() then moves its inner end to the wall's own curve.
 */
function endProfiles(pin, first) {
  const depth = BAND.topGap + UP, ys = [], ss = [];
  let last = null, sum = 0;
  for (let y = 14; y <= BAND.pinBaseY + 3; y += 0.02) {
    const q = underLugTop(y, depth);
    if (last) sum += Math.hypot(q[0] - last[0], q[1] - last[1]);
    ys.push(y); ss.push(sum); last = q;
  }
  const look = (X, Y, x) => { let a = 0, b = X.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (X[m] <= x) a = m; else b = m; } return Y[a] + (Y[b] - Y[a]) * (x - X[a]) / (X[b] - X[a]); };
  const s0 = look(ys, ss, BAND.pinBaseY), pt = (s, v) => underLugTop(look(ss, ys, s + s0), depth - v);
  const top = (y) => { let a = y, b = y + 1.5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (underLugTop(m, BAND.topGap)[0] < y) a = m; else b = m; } return underLugTop((a + b) / 2, BAND.topGap)[1]; };
  const floor = (y) => { const f = lugUnder(y) + E.floor, w = smooth((y - E.holdY) / 1.6); return (1 - w) * Math.max(f, E.hold) + w * f; };

  /** The outer face from its end at s = end inward to the wall, with the grey of each point. */
  const over = (end, yb) => {
    const pts = [], n = 22, crest = end - HALF;
    for (let i = 0; i <= n; i++) { const c = HALF * Math.cos(Math.PI / 2 * i / n), p = pt(crest + c, face(c)); if (p[0] < yb + E.roll + 0.05) break; pts.push([...p, occl(HALF - c)]); }
    const tail = pts[pts.length - 1], drop = top(tail[0]) - tail[1], y1 = yb + E.roll;   // rows 2 and 4 may reach the wall before their crest
    const m = Math.max(1, Math.ceil((tail[0] - y1) / 0.3));
    for (let i = 1; i <= m; i++) { const y = tail[0] + (y1 - tail[0]) * i / m; pts.push([y, top(y) - drop * (1 - i / m) ** 2, 1]); }
    const z1 = top(y1);
    for (let i = 1; i <= 5; i++) { const a = Math.PI / 2 * i / 5; pts.push([y1 - E.roll * Math.sin(a), z1 - E.roll * (1 - Math.cos(a)) + (top(yb) - z1) * i / 5, 1 - 0.1 * i]); }
    pts.push([yb - E.sink, top(yb) - E.roll, 0.4]);
    return pts;
  };

  // rows 1, 3 and 5: under the pin the lower half of a link, eased into the floor
  const longOf = (yb) => {
    const crest = RHO - HALF, low = [], n = 18, stop = -0.35;
    for (let i = 0; i < n; i++) { const s = RHO - (RHO - stop) * (1 - Math.cos(Math.PI / 2 * i / (n - 1))); low.push(pt(s, -face(s - crest))); }
    const a = low[n - 1], b = low[n - 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]), y2 = E.holdY, d = [y2, floor(y2)], h = 0.45 * Math.hypot(a[0] - d[0], a[1] - d[1]);
    const c1 = [a[0] + (a[0] - b[0]) / l * h, a[1] + (a[1] - b[1]) / l * h], c2 = [d[0] + h, d[1]], ease = [];
    for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; ease.push([0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * d[k])); }
    const under = [...low, ...ease].reverse(), y0 = yb - E.sink, pts = [[y0, floor(y0), 1]];
    for (let y = y0 + 0.6; y < y2 - 0.3; y += 0.6) pts.push([y, floor(y), 1]);
    under.forEach(([y, z], i) => pts.push([y, z, i > under.length - 8 ? occl(Math.hypot(y - low[0][0], z - low[0][1])) : 1]));
    pts.push(...over(RHO, yb).slice(1));
    return { pts, under: pts.slice(0, pts.length - over(RHO, yb).length + 1) };
  };

  // rows 2 and 4: how far out they may reach
  const long = longOf(wallY(3.35));
  const inLong = (p) => { let on = false; const q = long.pts; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) on = !on; return on; };
  const shortOf = (end, yb) => {
    const roof = over(end, yb), tipIn = [];
    // round the point and down its lower face as far as the toe's circle about pin 0
    let a0 = 0;
    for (let c = HALF - 0.004; c > 0; c -= 0.03) { const p = pt(end - HALF + c, -face(c)); tipIn.push([...p, 0.4]); if (Math.hypot(p[0] - pin[0], p[1] - pin[1]) <= E.toe || HALF - c > 0.6) { a0 = Math.atan2(p[1] - pin[1], p[0] - pin[0]); break; } }
    const r0 = Math.hypot(tipIn[tipIn.length - 1][0] - pin[0], tipIn[tipIn.length - 1][1] - pin[1]), toe = [];
    for (let i = 1; i < 60; i++) { const a = a0 + i * 0.06, r = E.toe + (r0 - E.toe) * Math.max(0, 1 - i / 5), p = [pin[0] + r * Math.cos(a), pin[1] + r * Math.sin(a)]; if (!inLong([p[0], p[1] - 0.05])) break; toe.push([...p, 0.6]); }
    const foot = toe[toe.length - 1], y0 = yb - E.sink, base = long.under.filter(([y], i) => i > 0 && y > y0 + 0.3 && y < foot[0] - 0.15).sort((a, b) => a[0] - b[0]).map(([y, z]) => [y, z, 1]);
    return [[y0, floor(y0), 1], ...base, ...toe.reverse(), ...tipIn.reverse(), ...roof];
  };
  let end = -(RHO + 0.1), yb = wallY(3.35);
  while (end > -3.5 && polyGap(shortOf(end, yb), first) < E.gap) end -= 0.01;
  return { longOf, shortOf: (y) => shortOf(end, y), top, floor, end };
}

/** Move the inner end of an end-link geometry built for a wall at y = yb onto the wall's own curve. */
function bend(g, ep, yb, from = 1.9) {
  const T = ep.top, F = ep.floor;
  return warp(g, (x, y, z) => {
    const y2 = y + (wallY(Math.min(Math.abs(x), 11)) - yb) * smooth((yb + from - y) / from);
    const f = Math.min(1, Math.max(0, (z - F(y)) / (T(y) - F(y))));
    return [x, y2, z + f * (T(y2) - T(y)) + (1 - f) * (F(y2) - F(y))];
  });
}

function endLink(ep) {
  const rows = rowsAt(BAND.widthLug), out = buckets(), side = D.lugGap / 2 - E.air;
  rows.forEach((r, i) => {
    const x0 = i === 0 ? -side : r.x0, x1 = i === 4 ? side : r.x1, satin = ROW_FINISH[i] === 'brushed';
    const yb = wallY(i === 2 ? 0.9 : satin ? 8.4 : 3.35), prof = i % 2 === 0 ? ep.longOf(yb).pts : ep.shortOf(yb);
    // piece() wants the profile's points and greys side by side; long straight runs are cut so that they can bend
    const flat = densify(prof.map(([y, z]) => [y, z]), 0.55, 0.05, 0.5), grey = flat.map(([y, z]) => { let b = Infinity, s = 1; for (const p of prof) { const d = Math.hypot(p[0] - y, p[1] - z); if (d < b) { b = d; s = p[2]; } } return s; });
    const lug = sideHair(0.06), hair = sideHair(0.1), soft = { ...sideHair(0.18), n: 3 };
    const g = piece(flat, grey, () => x0, () => x1, satin
      ? { a: i === 0 ? lug : hair, b: i === 4 ? lug : hair, crown: 0.02, nTop: 9, uRef: [ep.longOf(yb).pts[40][0], ep.longOf(yb).pts[40][1], 0], hairGrey: 0.55 }
      : { a: soft, b: soft, crown: 0.04, nTop: 6, satinUnder: [0, -1], hairGrey: 0.6 });
    for (const q of [...g.skin, ...g.under, ...g.polished]) bend(q, ep, yb);
    if (satin) { out.satin.push(...g.skin); out.polished.push(...g.polished); }
    else { out.polished.push(...g.skin, ...g.polished); out.under.push(...g.under); }
  });
  // the core: the short rows' own outline, drawn in, right across
  const yb = wallY(3.35), core = insetPoly2(ep.shortOf(yb).map(([y, z]) => [y, z]), 0.22), X = [-side + 0.3, -5, -2, 0, 2, 5, side - 0.3];
  for (let j = 0; j + 1 < X.length; j++) for (const g of prism(core, X[j], X[j + 1], 0.05).slice(0, 1)) out.dark.push(bend(g, ep, yb));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The checks: every figure is taken from the placed outlines the links are built from

function checkLinks(L, prof, ep, dzOf) {
  const bad = [], N = BAND.segments, world = (k) => placed(prof, L.pins[k], L.heading[k]);
  const xy = (pts) => pts.map(([y, z]) => [y, z]);
  const links = Array.from({ length: N }, (_, k) => world(k)), long = xy(ep.longOf(wallY(0.9)).pts), short = xy(ep.shortOf(wallY(3.35)));
  const need = (d, what) => { if (!(d >= AIR)) bad.push(`${what}: ${d.toFixed(3)} mm of air, under ${AIR}`); return d; };
  // two links of one row, joint by joint
  let sameRow = Infinity;
  for (let k = 0; k + 2 < N; k++) sameRow = Math.min(sameRow, need(polyGap(links[k], links[k + 2]), `links ${k + 1} and ${k + 3} of a row`));
  const ends = [need(polyGap(long, links[1]), 'the end link and the first link of rows 1, 3 and 5'), need(polyGap(short, links[0]), 'the end link and the first link of rows 2 and 4')];
  // a row and the next segment lie side by side: their room is across the bracelet
  let across = Infinity;
  for (let s = 0; s <= L.s[N]; s += 0.1) { const r = rowsAt(bandWidth(s)); for (let i = 1; i < 5; i++) across = Math.min(across, r[i].x0 - r[i - 1].x1); }
  need(across, 'two rows side by side');
  // the cross-pieces between the links either side of them
  let cross = Infinity;
  for (let k = 0; k < N; k++) for (const poly of [barPoly(dzOf(k)), rodPoly(dzOf(k))]) {
    const here = placed(poly, L.pins[k], L.heading[k]);
    for (const q of [k ? links[k - 1] : long, k < N - 1 ? links[k + 1] : placed(prof.map(([y, z]) => [y, z]), L.pins[N], L.headHeading)]) cross = Math.min(cross, need(polyGap(here, q), `the cross-piece of segment ${k}`));
  }
  // the crests: how high each stands over the smooth line through the pins
  const line = bandLine(L), crest = links.map((q, k) => { const f = line(k + 0.5); return Math.max(...q.map((p) => (p[0] - f.P[0]) * f.N[0] + (p[1] - f.P[1]) * f.N[1])); });
  let jump = 0;
  for (let k = 1; k + 1 < N; k++) jump = Math.max(jump, Math.abs(crest[k] - (crest[k - 1] + crest[k + 1]) / 2));
  const spread = (Math.max(...crest) - Math.min(...crest)) / 2;
  if (jump > WANDER) bad.push(`a link's crest stands ${jump.toFixed(3)} mm off its neighbours', over ${WANDER}`);
  if (spread > WANDER) bad.push(`the links' crests wander ${spread.toFixed(3)} mm about the line of the pins, over ${WANDER}`);
  for (const p of [...long, ...short]) if (!Number.isFinite(p[0] + p[1])) { bad.push('the end link has a point that is not a number'); break; }
  const r = (v) => +v.toFixed(3);
  return { bad, sizes: { sameRow: r(sameRow), endRows135: r(ends[0]), endRows24: r(ends[1]), across: r(across), crossPieces: r(cross), crestWander: r(spread), crestJump: r(jump) } };
}

// ---------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M, report } = {}) {
  const { L, failures, summary } = solveBand(), N = BAND.segments;
  const prof = lensProfile(), shade = prof.map(([y]) => occl(Math.min(y + RHO, P + RHO - y)));
  if (polyArea(prof) < 0) throw new Error('the link profile runs the wrong way round');
  const ep = endProfiles(L.pins[0], placed(prof, L.pins[0], L.heading[0]));
  // at pin 0 the chain bends the other way, so the first valley's floor lies lower
  const dzOf = (k) => (k === 0 ? -0.24 : 0);
  const { bad, sizes } = checkLinks(L, prof, ep, dzOf);
  failures.push(...bad);
  summary.air = sizes;
  if (report) { report.bracelet = summary; }
  reportLoop(report, 'bracelet', failures);

  const plain = new THREE.MeshBasicMaterial(), mat = (name) => (M && M[name]) || plain;
  const FINISH = { satin: ['outer rows', mat('brushedAO')], polished: ['polished rows, sides and rods', mat('polishedAO')], under: ['wrist side and bars', mat('brushedAO')], dark: ['shadow between the links', mat('brushedAO')] };
  const group = new THREE.Group();
  group.name = 'bracelet';
  const end = endLink(ep);
  let triangles = 0;
  for (let h = 0; h < 2; h++) {
    const all = buckets(), turn = (g) => (h ? g.rotateZ(Math.PI) : g);
    for (const key of Object.keys(all)) all[key].push(...end[key].map((g) => turn(g.clone())));
    for (let k = 0; k < N; k++) {
      const show = HOLES.find(([half, seg]) => half === h && seg === k);   // the 6 o'clock half is turned round, so its crown side is its own -X
      const g = segment(k, L.s[k], prof, shade, show ? [h ? -1 : 1, show[2]] : null, k === 0, dzOf(k));
      for (const key of Object.keys(all)) all[key].push(...g[key].map((q) => turn(q.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]))));
    }
    // the outer rows and the wrist side share a finish: one mesh a finish
    all.satin.push(...all.under, ...all.dark);
    for (const key of ['satin', 'polished']) {
      const m = new THREE.Mesh(merge(all[key].map(plainIndex)), FINISH[key][1]);
      m.name = `${h ? '6' : '12'} o'clock half, ${key === 'satin' ? 'outer rows, wrist side and shadow' : FINISH.polished[0]}`;
      m.castShadow = m.receiveShadow = true;
      triangles += m.geometry.index.count / 3;
      group.add(m);
    }
  }
  summary.triangles = Math.round(triangles);
  if (triangles > 330000) reportLoop(report, 'bracelet', [`${Math.round(triangles)} triangles, over the budget of 330,000`]);
  return { group };
}

/** merge() wants the same attributes on every piece and an index on all or none. */
function plainIndex(g) {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {};
  return g;
}
