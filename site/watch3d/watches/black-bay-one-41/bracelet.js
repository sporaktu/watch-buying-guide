// The five-row bracelet's links and its two end links. The loop, the rows and the widths are band.js's; the clasp, from
// pin 13 of one half to pin 13 of the other, is clasp.js's.
//
// A "segment" is the rigid body between two neighbouring pins: rows 2 and 4 on the even ones, rows 1, 3 and 5 on the odd,
// so the rows are laid like bricks. Each visible link is one closed lens swept across its row (kit/link.js piece): one grid
// all the way round, convex on the wrist side as well. Rows 1 and 5 are satin with the grain along the bracelet, their
// outer faces and the edge round them polished; rows 2 to 4 are polished with rounded long edges, satin on the wrist side.
//
// What lies between two links of a row: a slit, a third of a millimetre at its narrowest, where the links' points face one another at
// mid-height. Behind it, on the outer side of the points, lies the cross-piece of the segment in between: a short flat bar beside the
// next row. Past the bar the real slit is open [S, inside_links pictures; R, the 79680's bracelet close-up]; here a thin dark sheet through the
// pins shuts it, with the hairlines between the rows. Nothing may lie in the valley on the wrist side: there one sees the links' own round backs.
//
// Units mm. A segment's own frame: +X across, +Y along the chain towards the clasp, +Z outward, pins at (0, 0) and (pitch, 0).
// Runs in node with no materials: the loop check calls buildBracelet there.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, merge, polyArea, roundPoly } from '../../kit/geo.js';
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
const BAR = { half: 0.22, foot: 0.5, top: 0.75, outer: 1.35, inner: 0.46 };   // [R] the flat bar, 1.35 long beside rows 1 and 5; heights [E]
const SHEET_IN = 0.3;                // the dark sheet stops this far inside the bracelet's edges
const HOLES = [[0, 11, 'hole'], [0, 9, 'hole'], [1, 11, 'screw']];   // [S] [half, segment, kind]: seen on the crown side, at the pin away from the clasp
// the end link
const E = {
  air: 0.05,                         // its sides stop this far short of the lugs
  // NOT IN DIMS: it does not end round pin 0 as half a link would. On the front picture rows 2 and 4 run out to y 23.5 and rows
  // 1, 3 and 5 to the lug tips, and the sibling's side picture shows it hanging over the first link: its top follows the lug's
  // line to the end and its underside is hollowed out over the next link, this far from it.
  gap: 0.28,
  end: 0.5,                          // from where there is this much steel left, hollow and top run into one another in a rounded nose...
  rollOuter: 0.7, rollCentre: 1.0,   // ...that starts this far back on the top: rows 1 and 5, rows 2 to 4
  wall: D.caseR,                     // the case's round wall between the lugs, which its inner end follows...
  sink: 0.6,                         // ...and runs this far into
  roll: 0.22,                        // the top rolls down by this beside the wall
  hold: 0.06, holdY: 20.4,           // the underside is no lower than this out to this y, where the case's floor ends
  floor: 0.14,                       // then this far above the lugs' undersides
  tongue: [11.4, 17.2, 1.6, 2.6],    // y0, y1, z0, z1: a tongue inside the closed case. The wrist view takes for the head what reaches in to y 12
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

/** A closed profile of [y, z] pushed from xa to xb with its long edges eased, all in one grey. */
function eased(poly, xa, xb, grey, edge = 0.03) {
  const e = extrude(poly, xb - xa, { edge, center: (xa + xb) / 2 });
  return [e.skin, e.capA, e.capB].map((g) => paint(g, grey));
}

/** The same with sharp edges and open ends, for what lies in the dark. */
function tube(poly, xa, xb, grey) {
  return tris(poly.flatMap(([y, z], i) => { const [v, w] = poly[(i + 1) % poly.length], a = [xa, y, z], b = [xb, y, z], c = [xb, v, w], d = [xa, v, w]; return [a, c, b, a, d, c]; }), grey);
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

/** The dark sheet's line: through both pins, so that it crosses each slit where the slit is narrowest and shows no wider than that. */
// It runs on 0.1 past them, the two ends at different heights: two sheets never share a corner, so each stays its own link's.
const SAG = [[-0.1, 0.03], [P / 2, 0], [P + 0.1, -0.03]];
const BAR_POLY = roundPoly([[P / 2 - BAR.half, BAR.foot], [P / 2 + BAR.half, BAR.foot], [P / 2 + BAR.half, BAR.top], [P / 2 - BAR.half, BAR.top]], 0.05, 2);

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

/** A side face in two, above and below the pins' line: [S, inside_links pictures] between the rows the wrist half is satin like the undersides. */
function halves(g) {
  const p = g.attributes.position, ix = g.index.array, up = [], low = [];
  for (let i = 0; i < ix.length; i += 3) (p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2]) < 0 ? low : up).push(ix[i], ix[i + 1], ix[i + 2]);
  const [a, b] = [up, low].map((list) => { const q = g.clone(); q.setIndex(list); return q; });
  for (let i = 0; i < p.count; i++) b.attributes.uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE);   // the grain runs along the bracelet
  return [a, b];
}

// gold: rows 2 and 4 of a steel and gold bracelet, with what lies in their valleys; it stays empty on steel, where they are `polished`.
const buckets = () => ({ satin: [], polished: [], gold: [], under: [], dark: [] });
const isGold = (i) => i === 1 || i === 3;

/** Geometry of segment k in its own frame. head: [local side, kind] of the pin shown on an outer link's side, or null. */
function segment(k, s0, prof, shade, head, first, gold) {
  const at = (y) => rowsAt(bandWidth(s0 + y)), out = buckets();
  const bright = sideBright(EDGE, DOME, { n: 4, rings: 3 }), hair = sideHair(0.1), soft = { ...sideHair(ROUND), n: 4 };
  const uRef = [P / 2, UP, s0 + P / 2];
  for (const i of rowsOf(k)) {
    const satin = ROW_FINISH[i] === 'brushed', xa = (y) => at(y)[i].x0, xb = (y) => at(y)[i].x1;
    const g = piece(prof, shade, xa, xb, satin
      ? { a: i === 0 ? bright : hair, b: i === 4 ? bright : hair, crown: CROWN_OUTER, nTop: 4, uRef, hairGrey: 0.55 }
      : { a: soft, b: soft, crown: CROWN, nTop: 6, uRef, satinUnder: [0, -1], hairGrey: 0.6 });
    const top = out[gold && isGold(i) ? 'gold' : 'polished'];
    if (satin) out.satin.push(...g.skin); else { top.push(...g.skin); out.under.push(...g.under); }
    g.polished.forEach((side, j) => {
      if (j === 0 ? i === 0 : i === 4) return top.push(side);   // the bracelet's own edge is polished all over
      const [up, low] = halves(side);
      top.push(up); out.under.push(low);
    });
    if (head && (head[0] < 0 ? i === 0 : i === 4)) {
      const x = (head[0] < 0 ? xa(0) : xb(0)) + head[0] * g.faceAt(head[0], 0, 0);
      out.polished.push(pinHead(head[1], head[0]).translate(x, 0, 0));
    }
  }
  // the cross-piece in the valleys of the other rows; the sheet leaves its place free, so that it shows through the slit as the real one does
  const mid = at(P / 2), bars = [];
  if (!first) for (let i = k % 2 === 0 ? 0 : 1; i < 5; i += 2) {   // over the first the end link's nose lies close: no room, and nothing to see
    const { x0, x1 } = mid[i], b = i === 0 ? [x1 - BAR.outer, x1] : i === 4 ? [x0, x0 + BAR.outer] : [x0, x0 + BAR.inner * (x1 - x0)];
    out[gold && isGold(i) ? 'gold' : 'under'].push(...eased(BAR_POLY, b[0], b[1], 0.5));
    bars.push(b);
  }
  const line = SAG.slice(), last = k === BAND.segments - 1;
  if (first) line.unshift([-2.15, 0.1]);     // in as far as the end link's core
  if (last) line.push([P + 0.9, 0]);
  const from = (y) => at(y)[0].x0 + SHEET_IN, to = (y) => at(y)[4].x1 - SHEET_IN, ends = [from, ...bars.flatMap(([a, b]) => [() => a, () => b]), to];
  for (let i = 0; i < ends.length; i += 2) out.dark.push(sheet(line, ends[i], ends[i + 1], 0.05));
  return out;
}

/** What throws segment k's shadow: plain solids a hair inside its links and round its sheet, about 60 triangles a link. */
function casters(k, s0, slim) {
  const at = rowsAt(bandWidth(s0 + P / 2));
  return {
    links: rowsOf(k).map((i) => prism(slim, at[i].x0 + 0.08, at[i].x1 - 0.08)),
    sheet: prism([...SAG.map(([y, z]) => [y, z - 0.03]), ...SAG.map(([y, z]) => [y, z + 0.03]).reverse()], at[0].x0 + SHEET_IN, at[4].x1 - SHEET_IN),
  };
}

/**
 * Two sheets made one piece by a hair of a triangle at the pin between them. Nothing of it is seen: it is for the wrist view,
 * which takes the largest pieces of a bracelet for its links, their step for a whole link, and cuts half a step beside them.
 * Whole links here are two segments long and laid like bricks, so a pair that runs over both kinds of segment gives the right
 * step and a cut that falls between links in every row. Single sheets gave half a step, and gaps in rows 2 and 4.
 */
function paired(a, b) {
  const g = merge([a, b]), n = a.attributes.position.count, end = SAG.length - 1;
  g.setIndex([...g.index.array, end, n, end + 1]);
  return g;
}

/** A closed solid without normals: the anticlockwise outline `poly` of [y, z] from xa to xb. */
function prism(poly, xa, xb) {
  const n = poly.length, pos = [], idx = [];
  for (const x of [xa, xb]) for (const [y, z] of poly) pos.push(x, y, z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + j, i, n + j, n + i); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(...p)), [])) idx.push(a, c, b, n + a, n + b, n + c);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// The end link

const wallY = (x) => Math.sqrt(E.wall * E.wall - x * x);

/**
 * Its profiles in the watch's own (y, z), each for a case wall at y = yb; bend() then moves its inner end to the wall's own curve.
 *   longOf(yb)   rows 1, 3 and 5: they hold pin 0 and hang over the first link of those rows, `link1` (placed)
 *   shortOf(yb)  rows 2 and 4: they hang over the first link of theirs, `link0`, and close the room under it with a toe
 *   core         one dark body right across inside all five, so the hairlines between them are not slots
 * Points are [y, z, grey]. The top is topGap under the lug tops, by one line: s along it, d the depth below it.
 */
function endProfiles(pin, link0, link1) {
  const ys = [], ss = [];
  for (let y = 14, sum = 0, last = null; y <= 27; y += 0.02) {
    const q = underLugTop(y, BAND.topGap);
    if (last) sum += Math.hypot(q[0] - last[0], q[1] - last[1]);
    ys.push(y); ss.push(sum); last = q;
  }
  const look = (X, Y, x) => { let a = 0, b = X.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (X[m] <= x) a = m; else b = m; } return Y[a] + (Y[b] - Y[a]) * (x - X[a]) / (X[b] - X[a]); };
  const at = (s, d) => underLugTop(look(ss, ys, s), BAND.topGap + d);
  const under = (p) => {   // [s, d] of a point below the top line
    let best = 0, dist = Infinity;
    for (let i = 0; i < ys.length; i++) { const q = underLugTop(ys[i], BAND.topGap), l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l < dist) { dist = l; best = i; } }
    return [ss[best], dist];
  };
  const top = (y) => { let a = y, b = y + 1.5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (underLugTop(m, BAND.topGap)[0] < y) a = m; else b = m; } return underLugTop((a + b) / 2, BAND.topGap)[1]; };
  const floor = (y) => { const f = lugUnder(y) + E.floor, w = smooth((y - E.holdY) / 1.6); return (1 - w) * Math.max(f, E.hold) + w * f; };

  /** The hollow over a link: the link's outline E.gap further out, from its wrist side round its near point to its top. */
  const hollow = (link) => { const o = insetPoly2(link, -E.gap), n = o.length, h = n >> 1, out = []; for (let i = h - 8; i >= 0; i--) out.push(o[i]); for (let i = n - 1; i > h + 4; i--) out.push(o[i]); return out; };
  /** From the hollow's end round the nose and along the top inward, down beside the wall and into the case. */
  const over = (h, roll, yb) => {
    const last = h[h.length - 1], c = h.corner, pts = [], end = at(under(c)[0] - roll, 0), n = 12;
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * last[0] + 2 * u * t * c[0] + t * t * end[0], u * u * last[1] + 2 * u * t * c[1] + t * t * end[1], Math.min(1, 0.55 + t)]); }
    const y0 = pts[pts.length - 1][0], y1 = yb + E.roll, m = Math.max(1, Math.ceil((y0 - y1) / 0.22));
    for (let i = 1; i <= m; i++) { const y = y0 + (y1 - y0) * i / m; pts.push([y, top(y), 1]); }
    for (let i = 1; i <= 5; i++) { const a = Math.PI / 2 * i / 5; pts.push([y1 - E.roll * Math.sin(a), top(y1) - E.roll * (1 - Math.cos(a)) + (top(yb) - top(y1)) * i / 5, 1 - 0.1 * i]); }
    pts.push([yb - E.sink, top(yb) - E.roll, 0.4]);
    return pts;
  };
  /** The part of a hollow that lies deep enough under the top to leave steel for the nose; `corner` is where the two would meet. */
  const deep = (h, from) => {
    const out = [], up = (p) => p[1] < top(p[0]);
    let i = from;
    for (; i < h.length - 1 && up(h[i]) && under(h[i])[1] >= E.end; i++) out.push(h[i]);
    while (i < h.length - 1 && up(h[i])) i++;
    let a = h[i - 1], b = h[i];
    for (let k = 0; k < 24; k++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (up(m)) a = m; else b = m; }
    return Object.assign(out, { corner: a });
  };

  // under pin 0: the lower half of a link's end, laid along the lug's line at the pin and eased into the floor
  const th = Math.atan(lugSlope(BAND.pinBaseY)), c = Math.cos(th), sn = Math.sin(th), pt = (s, v) => [pin[0] + s * c - v * sn, pin[1] + s * sn + v * c];
  const low = [], nLow = 16, stop = -0.35, tip = 1.36;
  for (let i = 0; i < nLow; i++) { const s = stop + (tip - stop) * Math.sin(Math.PI / 2 * i / (nLow - 1)); low.push(pt(s, -face(s - RHO + HALF))); }
  const a = low[0], l = Math.hypot(low[1][0] - a[0], low[1][1] - a[1]), e = [E.holdY, floor(E.holdY)], h = 0.45 * Math.hypot(a[0] - e[0], a[1] - e[1]);
  const c1 = [e[0] + h, e[1]], c2 = [a[0] - (low[1][0] - a[0]) / l * h, a[1] - (low[1][1] - a[1]) / l * h], ease = [];
  for (let i = 0; i < 8; i++) { const t = i / 8, u = 1 - t; ease.push([0, 1].map((k) => u ** 3 * e[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * a[k])); }
  const belly = [...ease, ...low];
  const base = (yb) => { const y0 = yb - E.sink, out = [[y0, floor(y0)]]; for (let y = y0 + 0.6; y < E.holdY - 0.3; y += 0.6) out.push([y, floor(y)]); return out; };

  const h1 = hollow(link1), foot1 = low[nLow - 1];
  let i1 = 0;   // where rows 1, 3 and 5 pass from the round under the pin to the hollow: past its near point, clear of the round
  h1.forEach((p, i) => { if (Math.hypot(p[0] - foot1[0], p[1] - foot1[1]) < Math.hypot(h1[i1][0] - foot1[0], h1[i1][1] - foot1[1])) i1 = i; });
  const d1 = deep(h1, i1 + 1);
  const longOf = (yb, roll) => [...[...base(yb), ...belly].map((p) => [...p, 1]), ...d1.map((p) => [...p, 0.5]), ...over(d1, roll, yb)];

  const h0 = hollow(link0), line = [...base(18), ...belly], lowAt = (y) => { for (let i = 0; i + 1 < line.length; i++) if (line[i][0] <= y && line[i + 1][0] > y) return line[i][1] + (line[i + 1][1] - line[i][1]) * (y - line[i][0]) / (line[i + 1][0] - line[i][0]); return Infinity; };
  let i0 = 0;   // the toe starts where the hollow comes up out of the rows' own underside
  while (i0 < h0.length && !(h0[i0][1] > lowAt(h0[i0][0]) + 0.12)) i0++;
  const d0 = deep(h0, i0), foot = d0[0];
  const shortOf = (yb, roll) => [...[...base(yb), ...belly].filter((p) => p[0] < foot[0] - 0.12).map((p) => [...p, 1]), ...d0.map((p) => [...p, 0.55]), ...over(d0, roll, yb)];
  const near = Math.min(...h0.map((p) => p[0]));
  const coreOf = (yb) => { const y0 = yb - E.sink + 0.2, y1 = near - 0.12, out = [], n = 6; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; out.push([y, lowAt(y) + 0.25]); } for (let i = n; i >= 0; i--) { const y = y0 + (y1 - y0) * i / n; out.push([y, top(y) - 0.45]); } return out; };
  return { longOf, shortOf, coreOf, top, floor, reach: [E.rollOuter, E.rollCentre].map((r, i) => Math.max(...(i ? shortOf : longOf)(19, r).map((p) => p[0]))) };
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

function endLink(ep, gold) {
  const rows = rowsAt(BAND.widthLug), out = buckets(), side = D.lugGap / 2 - E.air;
  rows.forEach((r, i) => {
    const x0 = i === 0 ? -side : r.x0, x1 = i === 4 ? side : r.x1, satin = ROW_FINISH[i] === 'brushed';
    const yb = wallY(i === 2 ? 0.9 : satin ? 8.4 : 3.35), prof = i % 2 === 0 ? ep.longOf(yb, satin ? E.rollOuter : E.rollCentre) : ep.shortOf(yb, E.rollCentre);
    // piece() wants the points and their greys side by side; long straight runs are cut so that they can bend
    const flat = densify(prof.map(([y, z]) => [y, z]), 0.55, 0.05, 0.5), grey = flat.map(([y, z]) => { let b = Infinity, s = 1; for (const p of prof) { const d = Math.hypot(p[0] - y, p[1] - z); if (d < b) { b = d; s = p[2]; } } return s; });
    const lug = sideHair(0.06), hair = sideHair(0.08), soft = { ...sideHair(0.13), n: 3 }, mark = [22, ep.top(22), 0];
    const g = piece(flat, grey, () => x0, () => x1, satin
      ? { a: i === 0 ? lug : hair, b: i === 4 ? lug : hair, crown: 0.02, nTop: 9, uRef: mark, hairGrey: 0.55 }
      : { a: soft, b: soft, crown: 0.03, nTop: 6, satinUnder: [0, -1], hairGrey: 0.6 });
    for (const q of [...g.skin, ...g.under, ...g.polished]) bend(q, ep, yb);
    if (satin) { out.satin.push(...g.skin); out.polished.push(...g.polished); }
    else { out[gold && isGold(i) ? 'gold' : 'polished'].push(...g.skin, ...g.polished); out.under.push(...g.under); }
  });
  const yb = wallY(3.35), core = ep.coreOf(yb), X = [-side + 0.3, -8, -5, -2, 0, 2, 5, 8, side - 0.3];
  for (let j = 0; j + 1 < X.length; j++) out.dark.push(bend(tube(core, X[j], X[j + 1], 0.05), ep, yb));
  const [y0, y1, z0, z1] = E.tongue;
  for (const list of [out.dark, out.polished]) list.push(tube([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], -1, 1, 0.05));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The checks: every figure is taken from the placed outlines the links are built from

function checkLinks(L, prof, ep) {
  const bad = [], N = BAND.segments, world = (k) => placed(prof, L.pins[k], L.heading[k]);
  const xy = (pts) => pts.map(([y, z]) => [y, z]);
  const links = Array.from({ length: N }, (_, k) => world(k)), long = xy(ep.longOf(wallY(0.9), E.rollCentre)), short = xy(ep.shortOf(wallY(3.35), E.rollCentre));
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
  for (let k = 1; k < N; k++) {
    const here = placed(BAR_POLY, L.pins[k], L.heading[k]);
    for (const q of [k ? links[k - 1] : long, k < N - 1 ? links[k + 1] : placed(prof, L.pins[N], L.headHeading)]) cross = Math.min(cross, need(polyGap(here, q), `the cross-piece of segment ${k}`));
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

/** gold: the gold metals of finish.js, for a steel and gold bracelet. */
export function buildBracelet({ M, gold, report } = {}) {
  const { L, failures, summary } = solveBand(), N = BAND.segments;
  const prof = lensProfile(), shade = prof.map(([y]) => occl(Math.min(y + RHO, P + RHO - y)));
  if (polyArea(prof) < 0) throw new Error('the link profile runs the wrong way round');
  const ep = endProfiles(L.pins[0], placed(prof, L.pins[0], L.heading[0]), placed(prof, L.pins[1], L.heading[1]));
  const { bad, sizes } = checkLinks(L, prof, ep);
  failures.push(...bad);
  summary.air = sizes;
  summary.endLinkReach = ep.reach.map((v) => +v.toFixed(2));
  if (report) { report.bracelet = summary; }
  reportLoop(report, 'bracelet', failures);

  const plain = new THREE.MeshBasicMaterial(), mat = (name) => (M && M[name]) || plain;
  const group = new THREE.Group();
  group.name = 'bracelet';
  let triangles = 0;
  /** One mesh a finish: the outer rows, the wrist side, the bars and the shadow are all satin, by their own greys. */
  const put = (all, name, cast) => {
    for (const [key, list, m] of [['satin', [...all.satin, ...all.under, ...all.dark], mat('brushedAO')], ['polished', all.polished, mat('polishedAO')], ['gold', all.gold, gold && gold.polishedAO]]) {
      if (!list.length) continue;
      const o = new THREE.Mesh(merge(list.map(tidy)), m);
      o.name = `${name}, ${key}`;
      o.receiveShadow = true;
      o.castShadow = cast;
      triangles += o.geometry.index.count / 3;
      group.add(o);
    }
  };
  // the end links are meshes of their own: on the wrist they stay with the head
  const end = endLink(ep, gold), ends = buckets();
  for (const key of Object.keys(ends)) for (const h of [0, 1]) ends[key].push(...end[key].map((g) => (h ? g.clone().rotateZ(Math.PI) : g.clone())));
  put(ends, 'end links', true);
  // The links' own triangles do not go into the shadow map: plain solids inside them, which are never seen, stand in for them.
  const casts = [], slim = insetPoly2(prof, 0.06).filter((_, i) => i % 4 === 0);
  for (let h = 0; h < 2; h++) {
    const all = buckets();
    let before = null;
    for (let k = 0; k < N; k++) {
      const show = HOLES.find(([half, seg]) => half === h && seg === k);   // the 6 o'clock half is turned round, so its crown side is its own -X
      const g = segment(k, L.s[k], prof, shade, show ? [h ? -1 : 1, show[2]] : null, k === 0, gold);
      const place = (q) => { q.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]); return h ? q.rotateZ(Math.PI) : q; };
      for (const key of Object.keys(all)) for (const q of g[key]) all[key].push(place(q));
      const c = casters(k, L.s[k], slim), sheet = place(c.sheet);
      casts.push(...c.links.map(place), ...(k % 2 ? [] : [k ? paired(before, sheet) : sheet]));
      before = sheet;
    }
    put(all, h ? 'links at 6 o\'clock' : 'links at 12 o\'clock', false);
  }
  const dull = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), caster = new THREE.Mesh(merge(casts), dull);
  caster.name = 'links, shadow';
  caster.castShadow = true;
  group.add(caster);
  triangles += caster.geometry.index.count / 3;
  summary.triangles = Math.round(triangles);
  if (triangles > 330000) reportLoop(report, 'bracelet', [`${Math.round(triangles)} triangles, over the budget of 330,000`]);
  return { group, dispose: () => { dull.dispose(); plain.dispose(); } };
}

/** Ready for merge(): the same four attributes on every piece, no triangles without area and no points without a triangle. */
function tidy(g) {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  const p = g.attributes.position.array, ix = g.index.array, now = new Map(), keep = [];
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-9) continue;
    for (let k = 0; k < 3; k++) { const w = ix[i + k]; if (!now.has(w)) now.set(w, now.size); keep.push(now.get(w)); }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) { const q = new Float32Array(now.size * a.itemSize); for (const [w, i] of now) for (let k = 0; k < a.itemSize; k++) q[i * a.itemSize + k] = a.array[w * a.itemSize + k]; out.setAttribute(name, new THREE.BufferAttribute(q, a.itemSize)); }
  out.setIndex(keep);
  return out;
}
