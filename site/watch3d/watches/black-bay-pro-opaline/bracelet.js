// The rivet bracelet: two end links and 13 links (7 on the 12 o'clock half, 6 on the 6 o'clock half), up to the last
// pin of each half. The loop is band.js's (solveBand); the clasp between the last pins is clasp.js's.
//
// A link is one rigid piece of three bars (kit/knuckle.js): two outer bars and a centre bar set 3.2 further along, each a
// curved capsule. Its frame has +Y along the link away from the case and +Z out from the wrist, its own pin at the origin.
// An outer bar is a brushed body and, on the bracelet's own side, a cheek: a flat polished side face, a polished rim all round
// it with a sharp border, on the top side a fine dark line with a hair-thin ridge in it, then the brushed top. The rivets sit in
// shallow recesses in the side face.
// TRICKS, stated: each link's top is made for its own two joints (band.js, follow = 1), real links are all alike; the side
// faces are flat but carry the normals of a dome 0.02 high.
// The end link is two pieces: a body between the lugs (two outer blocks and a centre plate) whose
// top is the lugs' own top line, and a short centre piece that starts at a crease and runs out to the round about pin 0. From
// the wrist side the centre piece is level with the blocks; between it and the case back is a slot with a round bar across it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, insetPoly, lathe, merge, roundPoly } from '../../kit/geo.js';
import { insetPoly2, piece, sideHair } from '../../kit/link.js';
import { knuckleLink, linkBends, checkBand, placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, LINK, TURN0, WIDTHS, headsOf, rivetsAt, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const R = BAND.thickness / 2, P = BAND.pitch, GAP = BAND.endGap;

const {
  HAIR, FLAT_R, CREASE_Y, CREASE_GAP, TOP_DEPTH,
  BLOCK_IN, PLATE_IN, PLATE_T, RING_R, FLOOR, CLEAR, PIECE_BULGE, THIN, THIN_STEP, CLEAR_MIN,
} = LINK;

// NOT IN DIMS: the cheek's section, off the press close-up (press_wornandwound_05), the side-on photographs and the maker's flat
// bracelet picture. LINK.BEVEL (0.4) is one figure for a rim that is steeper than 45 degrees.
const CHEEK = {
  bevel: 0.28,     // [R] the rim, seen from above...
  drop: 0.42,      // [R] ...and from the side, all round
  crown: 0.16,     // [E] slope of its normals at its two borders: nearly flat, so light runs over it in one place
  body: 0.46,      // [R] where the brushed top starts, past the line
  line: 0.09,      // [E] depth of the line
};
// NOT IN DIMS: the domes, off the press close-up. LINK has 0.88 and 0.48 in a ring of 1.06: there they are wider and flatter, in a
// thinner line.
const RIVET = { r: 0.92, h: 0.38, cup: 1.0, recess: 0.07 };   // [R] [R] [R] [E]
const TILT = { across: 0.035, along: 0.01 };   // NOT IN DIMS: [E] slope of the side face's normals at its long edges and at its ends
const SEAM = 0.3;         // NOT IN DIMS: [E] grey of the brushed sides of the bars, which only show inside the seams
const NOTCH = { y: 21.6, half: 0.62, long: 2.2 };   // NOT IN DIMS: [R] the spring bars' slots under the end link (press picture of the back)
// NOT IN DIMS: the end link's wrist side, off the press picture of the back at 80 px/mm. LINK.PLATE_T (1.6, open behind) is only
// the plate's own thickness here: a pad under it closes the space.
const REAR = {
  heelY: 21.25, heelR: 0.4,  // [R] where the centre piece's underside ends, and the round there
  sink: 0.15,                // [R] it lies this far above the blocks' undersides: no wall shows beside it
  barY: 20.45, barR: 0.58,   // [R] the round bar across the slot
  barSink: 0.5,              // [E] its lowest line above the blocks' undersides
  padZ: 0.15,                // [E] underside of the steel between bar and case wall
  padIn: 18.5,               // [E] it runs into the case's round wall (radius 18.7)
  wall: 0.55,                // [E] grey of the blocks' inner walls, steel in shade
  bite: [19.9, 21.7, 0.8],   // [R] square notch in one block's inner edge: from, to, depth
};
// NOT IN DIMS: the number inside the first link of the 12 o'clock half, crown side, read off the press picture of the back
// at 56 px/mm: digits 0.73 high, 2.65 across, midway along the link and 1.7 from the centre row, tops towards the crown.
const NUMBER = { text: '72540', h: 0.73, w: 2.65, fromRow: 1.7, lift: 0.02 };

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function paint(g, grey) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
  return g;
}

/** A filler, dark unless told otherwise: the polygon pushed from xa to xb. */
function filler(poly, xa, xb, grey = 0.06) {
  const e = extrude(poly, xb - xa, { center: (xa + xb) / 2 });
  return paint(merge([e.skin, e.capA, e.capB]), grey);
}

// --- side profiles of the end link, in the watch's own (y, z) ----------------------------------------------------------

/** Points on the line TOP_DEPTH under the lug top from y0 to y1, evenly spaced along the curve, not along y. */
function topLine(y0, y1, step = 0.3) {
  const fine = [];
  for (let i = 0; i <= 600; i++) fine.push(underLugTop(y0 + (y1 - y0) * i / 600, TOP_DEPTH));
  const out = [fine[0]];
  let acc = 0;
  for (let i = 1; i < 600; i++) {
    acc += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    if (acc >= step) { out.push(fine[i]); acc = 0; }
  }
  out.push(fine[600]);
  return out;
}

function endProfiles() {
  const pin = BAND.pin0, floor = (y) => lugUnder(y) + FLOOR, tip = D.lugTipY;
  const clear = ([y, z]) => {
    const dy = y - pin[0], dz = z - pin[1], d = Math.hypot(dy, dz);
    return d >= CLEAR ? [y, z] : [pin[0] + dy / d * CLEAR, pin[1] + dz / d * CLEAR];
  };
  // outer block: along the underside, up round the tip, back along the lugs' top line
  const under = [], y1 = tip - 0.75;
  for (let i = 0; i <= 14; i++) { const y = BLOCK_IN + (y1 - BLOCK_IN) * i / 14; under.push([y, floor(y), 0]); }
  const corner = [tip - 0.2, floor(tip - 0.2), 0.35];
  const top = topLine(tip - 0.06, BLOCK_IN).filter(p => p[1] > corner[1] + 0.7).map(p => [...clear(p), 0]);
  const block = roundPoly([...under, corner, ...top], 0, 6);

  // short centre piece: a round about the first pin, its top touching the lugs' line at the crease
  const K = underLugTop(CREASE_Y, TOP_DEPTH), dy = K[0] - pin[0], dz = K[1] - pin[1], dist = Math.hypot(dy, dz);
  const len = Math.sqrt(dist * dist - R * R), ang = Math.atan2(dz, dy) + Math.asin(R / dist);   // from the pin inwards
  const u = [Math.cos(ang), Math.sin(ang)], n = [u[1], -u[0]];                                   // n: outwards from the wrist
  const at = (s, v, r = 0) => [pin[0] + u[0] * s + n[0] * v, pin[1] + u[1] * s + n[1] * v, r];
  // its underside runs level with the blocks' from the heel to the round, touching it
  const raw = [], heel = [REAR.heelY, floor(REAR.heelY) + REAR.sink], hy = heel[0] - pin[0], hz = heel[1] - pin[1];
  const a0 = Math.atan2(hz, hy) + Math.acos(R / Math.hypot(hy, hz)) - 2 * Math.PI, a1 = Math.atan2(n[1], n[0]), T = [pin[0] + R * Math.cos(a0), pin[1] + R * Math.sin(a0)];
  for (let i = 3; i < 10; i++) raw.push([heel[0] + (T[0] - heel[0]) * i / 10, heel[1] + (T[1] - heel[1]) * i / 10, 0]);
  for (let i = 0; i <= 28; i++) { const a = a0 + (a1 - a0) * i / 28; raw.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a), 0]); }
  for (let i = 1; i <= 14; i++) { const t = i / 14 * 0.88; raw.push(at(len * t, R + PIECE_BULGE * Math.sin(Math.PI * t) ** 2)); }
  raw.push(at(len, R, 0.18), [...heel, REAR.heelR]);
  const tab = roundPoly(raw, 0, 7);

  // centre plate: from under the bezel to the crease, a gap short of the short piece
  const e = CREASE_Y - CREASE_GAP * 0.55;
  const outer = topLine(PLATE_IN, e, 0.25), cut = outer.slice(0, -2), end = outer[outer.length - 1];
  const s = 1e-3, q = underLugTop(e - s, TOP_DEPTH), l = Math.hypot(end[0] - q[0], end[1] - q[1]), t = [(end[0] - q[0]) / l, (end[1] - q[1]) / l];
  const inner = cut.map((p, i) => { const g = cut[Math.min(i + 1, cut.length - 1)], h = cut[Math.max(i - 1, 0)], m = Math.hypot(g[0] - h[0], g[1] - h[1]); return [p[0] + (g[1] - h[1]) / m * PLATE_T, p[1] - (g[0] - h[0]) / m * PLATE_T, 0]; });
  const plate = roundPoly([...inner, [end[0] + t[1] * PLATE_T, end[1] - t[0] * PLATE_T, 0.25], [end[0], end[1], 0.15], ...cut.reverse().map(p => [...p, 0])], 0, 6);
  // the pad under the plate: up into the plate, and out into the centre piece
  const lid = outer.map((p, i) => { const g = outer[Math.min(i + 1, outer.length - 1)], h = outer[Math.max(i - 1, 0)], m = Math.hypot(g[0] - h[0], g[1] - h[1]), t = PLATE_T - 0.35; return [p[0] + (g[1] - h[1]) / m * t, p[1] - (g[0] - h[0]) / m * t, 0]; })
    .filter(p => p[0] > REAR.padIn && p[0] < 20.3);
  const pad = roundPoly([[REAR.padIn, REAR.padZ, 0], [21.75, REAR.padZ, 0], [21.75, 2.2, 0], ...lid.reverse(), [REAR.padIn, lid[lid.length - 1][1], 0]], 0, 4);
  return { block, tab, plate, pad, floor };
}

/**
 * Side profiles of one half's links, each in its own frame. NOT IN DIMS: band.js cuts the centre bar's near end crisp (radius
 * 0.3), but on the maker's flat picture the light falls off alike at all four ends of centre and outer bars (the same grey
 * steps over the last 0.6 mm), so both are capsules here.
 */
function capsules(L) {
  return linkBends(L, TURN0, { follow: 1 }).map(({ bendA, bendB }) =>
    knuckleLink({ pitch: P, r: R, gap: GAP, bendA, bendB, lipTop: BAND.capsuleTop, lipUnder: BAND.capsuleUnder, nArc: 28, nLip: 12 }));
}

// --- two bars that meet end to end --------------------------------------------------------------------------------------

function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}

/** Closest approach of two closed polygons and a thin tongue that shuts the slit there, its ends buried in both. */
function joint(A, B) {
  let d = Infinity, a, b;
  const scan = (V, E, swap) => {
    for (const p of V) for (let j = 0; j < E.length; j++) {
      const s = E[j], t = E[(j + 1) % E.length], vx = t[0] - s[0], vy = t[1] - s[1], l2 = vx * vx + vy * vy || 1;
      const f = Math.min(1, Math.max(0, ((p[0] - s[0]) * vx + (p[1] - s[1]) * vy) / l2)), q = [s[0] + vx * f, s[1] + vy * f];
      const e = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (e < d) { d = e; a = swap ? q : p; b = swap ? p : q; }
    }
  };
  scan(A, B, false); scan(B, A, true);
  if (A.some(p => inside(p, B)) || B.some(p => inside(p, A)) || d < 1e-6) return { d: 0, poly: null, shut: false };
  const n = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = 0.15;
  const pt = (x, y) => [m[0] + n[0] * x - n[1] * y, m[1] + n[1] * x + n[0] * y];
  // the closest point can lie at the bars' top corner: then the tongue moves along the slit until its ends are in steel
  let poly = null;
  for (const v of [0, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6]) for (const h of [d / 2 + 0.3, d / 2 + 0.45]) {
    poly = [pt(-h, v - w), pt(h, v - w), pt(h, v + w), pt(-h, v + w)];
    if (inside(poly[0], A) && inside(poly[3], A) && inside(poly[1], B) && inside(poly[2], B)) return { d, poly, shut: true };
  }
  return { d, poly, shut: false };
}

// --- steel -------------------------------------------------------------------------------------------------------------

/** Grey of a profile point: darker low down on the end faces that look into a joint. ends: [{ e, d }], a point and a direction. */
function valley(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
    if (a > -0.9 && a < 0.4) v = Math.min(v, 1 - 0.55 * smooth((a + 0.9) / 0.7) * (1 - smooth((h - 0.3) / 0.9)));
  }
  return v;
}

/** The profile without the points a gentle run does not need: none moves the outline by more than THIN. Shaded points stay. */
function thin(poly, ends) {
  const out = [poly[0]];
  let last = 0;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[last], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let keep = l > THIN_STEP || l < 1e-9 || valley(poly[i], ends) < 0.999;
    for (let j = last + 1; j <= i && !keep; j++) keep = Math.abs((poly[j][0] - a[0]) * (b[1] - a[1]) - (poly[j][1] - a[1]) * (b[0] - a[0])) / l > THIN;
    if (keep) { out.push(poly[i]); last = i; }
  }
  return out;
}

const fn = (x) => (typeof x === 'function' ? x : () => x);

/** One brushed bar with eased edges along the hairlines beside it. */
function bar(full, ends, x0, x1, { uRef, sideGrey = 0.8, b = sideHair(HAIR), a = sideHair(HAIR) }) {
  const poly = thin(full, ends);
  return piece(poly, poly.map(p => valley(p, ends)), fn(x0), fn(x1), { a, b, crown: 0.02, nTop: 3, hairGrey: sideGrey, uRef });
}

/** The line's section past the bevel's edge: flat pieces of [u, depth, grey], a line, a hair-thin ridge, a line. */
const LINE = [
  [[0, 0, 0.5], [0.015, 1, 0.12]], [[0.015, 1, 0.1], [0.06, 1, 0.1]], [[0.06, 1, 0.15], [0.07, 0.15, 0.8]], [[0.07, 0.15, 1], [0.1, 0.15, 1]],
  [[0.1, 0.15, 0.8], [0.11, 1, 0.15]], [[0.11, 1, 0.1], [0.15, 1, 0.1]], [[0.15, 1, 0.15], [0.165, 0, 0.8]],
];

/** Outward normals of a closed polygon, the nearer neighbour counting more (kit/link.js's own rule, by its inset). */
const normals = (poly) => insetPoly2(poly, 1).map((q, i) => [poly[i][0] - q[0], poly[i][1] - q[1]]);

/**
 * The cheek on the side s of an outer bar whose side face lies at x = s * xf. holes: [{ y, z, r }], the recesses. Its section is
 * carried round the profile on its own normals. top: 1 along the top edge, falling round the ends to 0 along the underside; the line
 * fades with it into a plain brushed land. Returns { rim, line, face }, the line brushed.
 */
function cheek(full, ends, s, xf, holes) {
  const poly = thin(full, ends), n = poly.length, sharp = normals(poly), C = CHEEK, line = [];
  // eased over the neighbours: where a round meets the long edges the outline turns back a few degrees, which a mirror shows as a spot
  const nor = sharp.map((q, i) => { const a = sharp[(i + n - 1) % n], b = sharp[(i + 1) % n], y = a[0] + 2 * q[0] + b[0], z = a[1] + 2 * q[1] + b[1], l = Math.hypot(y, z); return [y / l, z / l]; });
  const top = nor.map(q => smooth((q[1] + 0.35) / 1.15)), run = [0];
  for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(poly[i % n][0] - poly[i - 1][0], poly[i % n][1] - poly[i - 1][1]));
  /** A strip round the profile between two edges, each at(i) = [u, depth, grey]; lean turns its normals towards the side at the first. */
  const strip = (from, to, lean = [0, 0]) => {
    const pos = [], no = [], uv = [], col = [], idx = [];
    for (let k = 0; k <= n; k++) for (let j = 0; j < 2; j++) {
      const i = k % n, p = poly[i], q = nor[i], a = from(i), b = to(i), [u, d, g] = j ? b : a, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x0 = (a[1] - b[1]) / l, o0 = (b[0] - a[0]) / l, e = lean[j], h = Math.hypot(1, e), x = (x0 + o0 * e) / h, o = (o0 - x0 * e) / h;
      pos.push(s * (xf - u), p[0] - q[0] * d, p[1] - q[1] * d); no.push(s * x, q[0] * o, q[1] * o);
      uv.push(run[k] / BRUSH_TILE, u / BRUSH_TILE); const v = g * valley(p, ends); col.push(v, v, v);
      if (k < n && j === 0) { const a0 = k * 2, l0 = a0 + 2; idx.push(...(s > 0 ? [a0, a0 + 1, l0, l0, a0 + 1, l0 + 1] : [a0, l0, a0 + 1, l0, l0 + 1, a0 + 1])); }
    }
    return raw(pos, no, uv, col, idx);
  };
  const rim = strip(() => [0, C.drop, 1], () => [C.bevel, 0, 1], [C.crown, -C.crown]);
  const at = ([u, d, g]) => (i) => [C.bevel + u, d * C.line * top[i], 1 + (g - 1) * top[i]];
  for (const [a, b] of LINE) line.push(strip(at(a), at(b)));
  line.push(strip(at([0.165, 0, 1]), i => [C.body + 0.03, 0.006, 1]));      // the land, its edge just under the brushed body's
  // the side face, with its recesses cut out. Its normals are linear in y and z, so no triangle's edge shows in the mirror.
  const edge = poly.map((p, i) => [p[0] - nor[i][0] * C.drop, p[1] - nor[i][1] * C.drop]);
  const round = (h) => Array.from({ length: SEGS }, (_, i) => { const a = -2 * Math.PI * i / SEGS; return [h.y + h.r * Math.cos(a), h.z + h.r * Math.sin(a)]; });
  const rings = holes.map(round), all = edge.concat(...rings), v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const ys = edge.map(p => p[0]), zs = edge.map(p => p[1]), mid = (l) => (Math.min(...l) + Math.max(...l)) / 2, half = (l) => (Math.max(...l) - Math.min(...l)) / 2;
  const [yc, zc, hy, hz] = [mid(ys), mid(zs), half(ys), half(zs)], pos = [], no = [], uv = [], col = [], idx = [];
  for (const [y, z] of all) {
    const a = TILT.along * (y - yc) / hy, b = TILT.across * (z - zc) / hz, l = Math.hypot(1, a, b);
    pos.push(s * xf, y, z); no.push(s / l, a / l, b / l); uv.push(y, z); col.push(0.96, 0.96, 0.96);
  }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(edge), rings.map(v2))) {
    const [A, B, C] = [all[a], all[b], all[c]], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    idx.push(...(up === s > 0 ? [a, b, c] : [a, c, b]));
  }
  return { rim, line, face: raw(pos, no, uv, col, idx) };
}

const SEGS = 32;

function raw(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

const HOLE = { dome: RIVET.cup, screw: FLAT_R, pin: FLAT_R };

/** What fills a recess, facing +X from the side face at x = 0: { steel, dark }. */
function head(kind, turn) {
  const steel = [], dark = [], opts = (shade) => ({ segs: SEGS, shade });
  if (kind === 'dome') {      // a cap of a sphere through (r, 0) and (0, h), its foot on the recess's floor
    const { r, h, cup, recess } = RIVET, ball = (r * r + h * h) / (2 * h), c = h - ball, foot = Math.sqrt(ball ** 2 - (recess + c) ** 2), a0 = Math.asin((-recess - c) / ball), run = [];
    for (let i = 0; i <= 12; i++) { const a = a0 + (Math.PI / 2 - a0) * i / 12; run.push([Math.max(1e-4, ball * Math.cos(a)), c + ball * Math.sin(a)]); }
    const cap = lathe([run], opts((_, z) => 0.4 + 0.6 * smooth((z + recess) / 0.12))), p = cap.attributes.position, n = cap.attributes.normal;
    for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / ball, p.getY(i) / ball, (p.getZ(i) - c) / ball);     // a true sphere's, its pole too
    steel.push(lathe([[[cup, 0], [foot - 0.02, -recess]]], opts((q) => (q > foot + 0.02 ? 0.8 : 0.3))), cap);
  } else {
    steel.push(lathe([[[FLAT_R, 0], [0.62, -0.07]]], opts((r) => (r > 0.7 ? 1 : 0.5))));
    dark.push(paint(lathe([[[0.66, -0.066], [1e-4, -0.066]]], { segs: SEGS }), 0.06));
    if (kind === 'pin') {     // flat end with a small dimple
      steel.push(lathe([[[0.56, -0.07], [0.555, -0.02], [0.5, 0.01]], [[0.5, 0.01], [0.26, 0.01]], [[0.26, 0.01], [0.1, -0.03], [1e-4, -0.035]]], opts((r) => (r < 0.27 ? 0.5 : 0.9))));
    } else {                  // slotted screw: two half-moons over a dark floor
      const w = 0.1, r = 0.56, a0 = Math.asin(w / r);
      for (const s of [0, Math.PI]) {
        const moon = [];
        for (let i = 0; i <= 16; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 16 + s; moon.push([r * Math.cos(a), r * Math.sin(a)]); }
        const e = extrude(moon, 0.09, { center: -0.03, edge: 0.03 });
        steel.push(paint(merge([e.skin, e.capA, e.capB]), 0.95).rotateY(-Math.PI / 2).rotateZ(-Math.PI / 2));
      }
    }
  }
  const lay = (g) => g.rotateZ(turn).rotateY(Math.PI / 2);
  return { steel: steel.map(lay), dark: dark.map(lay) };
}

// --- the number inside the first link -----------------------------------------------------------------------------------

/** Plain upright digits 1 high and 0.56 wide, as centre lines on a canvas in mm with +Y up. */
const DIGITS = {
  7: (x) => { x.moveTo(0, 0.93); x.lineTo(0.5, 0.93); x.bezierCurveTo(0.3, 0.68, 0.18, 0.4, 0.15, 0.07); },
  2: (x) => { x.moveTo(0.03, 0.7); x.bezierCurveTo(0.04, 1.02, 0.5, 1.0, 0.49, 0.68); x.bezierCurveTo(0.47, 0.42, 0.06, 0.32, 0.03, 0.07); x.lineTo(0.51, 0.07); },
  5: (x) => { x.moveTo(0.47, 0.93); x.lineTo(0.13, 0.93); x.lineTo(0.06, 0.48); x.bezierCurveTo(0.2, 0.7, 0.52, 0.62, 0.51, 0.34); x.bezierCurveTo(0.5, 0.0, 0.05, -0.04, 0.03, 0.27); },
  4: (x) => { x.moveTo(0.38, 0.07); x.lineTo(0.38, 0.93); x.lineTo(0.02, 0.31); x.lineTo(0.54, 0.31); },
  0: (x) => { x.moveTo(0.27, 0.93); x.bezierCurveTo(-0.04, 0.93, -0.04, 0.07, 0.27, 0.07); x.bezierCurveTo(0.58, 0.07, 0.58, 0.93, 0.27, 0.93); x.closePath(); },
};
const PATCH = [NUMBER.w + 0.5, NUMBER.h + 0.4];     // the patch the canvas covers, along and across the link

function numberMap() {
  const c = document.createElement('canvas'), k = 256;
  c.width = Math.round(PATCH[0] * k); c.height = Math.round(PATCH[1] * k);
  const x = c.getContext('2d'), h = NUMBER.h, step = (NUMBER.w - 0.54 * h) / (NUMBER.text.length - 1);
  x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round';
  [...NUMBER.text].forEach((ch, i) => { x.save(); x.translate(-NUMBER.w / 2 + i * step, -h / 2); x.scale(h, h); x.lineWidth = 0.13; x.beginPath(); DIGITS[ch](x); x.stroke(); x.restore(); });
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 8;
  return map;
}

// --- all of it ---------------------------------------------------------------------------------------------------------

function build(M, F, band) {
  const warn = [], group = new THREE.Group(), clearances = [], prof = endProfiles(), trash = [];
  group.name = 'bracelet';
  // Shadow inside the joints: takes the grey painted on it.
  const shadow = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  shadow.envMapIntensity = 0.25;
  trash.push(shadow);

  const meet = (A, B, name) => {
    const j = joint(A, B);
    clearances.push(j.d);
    if (j.d < CLEAR_MIN) warn.push(`${name}: the bars are ${j.d.toFixed(3)} apart, under ${CLEAR_MIN}`);
    if (!j.shut) warn.push(`${name}: the slit is not shut`);
    return j.poly;
  };
  const deepest = Math.min(...prof.block.map(([y, z]) => z - lugUnder(y))), highest = Math.max(...prof.block.map(([y, z]) => z - lugTop(y)));
  if (deepest < -1e-6) warn.push(`the end link hangs ${(-deepest).toFixed(3)} below the lugs`);
  if (highest > 1e-6) warn.push(`the end link stands ${highest.toFixed(3)} above the lug tops`);
  if (Math.max(...prof.block.map(p => p[0])) > D.lugTipY) warn.push('the end link runs out past the lug tips');

  const collect = () => ({ brushed: [], polished: [], rivet: [], dark: [] });
  // the bars' flat sides, seen only inside the seams: brushed steel in shadow
  const seam = (g, set, grey = SEAM) => {
    set.brushed.push(...g.skin);
    for (const q of g.polished) {
      const p = q.attributes.position, u = q.attributes.uv;
      for (let i = 0; i < p.count; i++) u.setXY(i, p.getY(i) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE);
      set.brushed.push(paint(q, grey));
    }
  };
  const smoothness = {};

  for (const half of [12, 6]) {
    const side = new THREE.Group(), { L } = band.halves[half], links = capsules(L), sum = collect();
    side.name = `bracelet, ${half} o'clock half`;
    side.rotation.z = half === 6 ? Math.PI : 0;
    // everything of one half is gathered into one mesh a finish
    const put = (set, heading = 0, pin = [0, 0]) => {
      const m = new THREE.Matrix4().makeRotationX(heading).setPosition(0, pin[0], pin[1]);
      for (const k of Object.keys(sum)) sum[k].push(...set[k].map(g => g.applyMatrix4(m)));
      return m;
    };
    const here = links.map((p, k) => ({ outer: placeLink(L, k, p.outer), centre: placeLink(L, k, p.centre) }));
    const smoothBand = checkBand(L, { outer: here.map(h => h.outer), centre: here.map(h => h.centre), thickness: BAND.thickness, turn0: TURN0 });
    smoothness[half] = { ripple: smoothBand.ripple.worst, step: smoothBand.step, mismatch: smoothBand.mismatch };
    warn.push(...smoothBand.failures.map(f => `${half} o'clock half: ${f}`));
    // a slit between two placed bars, as a filler in link k's own frame
    const back = (poly, k) => { const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]), [y0, z0] = L.pins[k]; return poly.map(([y, z]) => [(y - y0) * c + (z - z0) * s, -(y - y0) * s + (z - z0) * c]); };
    const slit = (poly, w, row, set) => {
      if (!poly) return;
      const q = rowsAt(w);
      if (row === 1) set.dark.push(filler(poly, q[1].x0 - 0.06, q[1].x1 + 0.06));
      else {
        set.dark.push(filler(poly, q[0].x0 + 0.95, q[0].x1 + 0.06), filler(poly, q[2].x0 - 0.06, q[2].x1 - 0.95));
        // from the side steel shows between two rounds, not a hole: the centre row's bar behind them [R]
        set.brushed.push(filler(poly, q[0].x0 + 0.55, q[0].x0 + 0.97, 0.35), filler(poly, q[2].x1 - 0.97, q[2].x1 - 0.55, 0.35));
      }
    };

    // --- end link ---
    {
      const set = collect(), q = rowsAt(WIDTHS[0]), xi = q[2].x0, xo = BAND.widthEnd / 2, xc = q[1].x1;
      const ring = (y) => Math.min(xo - 0.4, Math.max(xi, Math.sqrt(Math.max(0, RING_R * RING_R - y * y))));
      const ref = [21, underLugTop(21, TOP_DEPTH)[1], 0];
      const tip = [{ e: [D.lugTipY - 0.1, -1.5], d: [1, 0] }], down = Math.atan2(-1, 1.2), nose = [{ e: underLugTop(CREASE_Y - 0.1, 0.9), d: [Math.cos(down), Math.sin(down)] }];
      const tabEnds = [{ e: underLugTop(CREASE_Y + 0.1, 1.2), d: [-Math.cos(down), -Math.sin(down)] }];
      for (const g of [bar(prof.block, tip, ring, xo, { uRef: ref }), bar(prof.block, tip, -xo, (y) => -ring(y), { uRef: ref })]) seam(g, set, REAR.wall);
      for (const g of [bar(prof.plate, nose, -xc, xc, { uRef: ref }), bar(prof.tab, tabEnds, -xc, xc, { uRef: ref }), bar(prof.pad, [], -xc, xc, { uRef: ref })]) seam(g, set);
      // the round bar across the slot
      const barZ = prof.floor(REAR.barY) + REAR.barSink + REAR.barR;
      set.brushed.push(lathe([[[REAR.barR, -xi - 0.05], [REAR.barR, xi + 0.05]]], { segs: 24, shade: () => 0.8 }).rotateY(Math.PI / 2).translate(0, REAR.barY, barZ));
      for (const [name, poly] of [['centre piece', prof.tab], ['pad', prof.pad]]) if (poly.some(([y, z]) => y < D.backR + 0.2 && z < 0)) warn.push(`${half} end link: the ${name} is inside the case back`);
      if (REAR.barY - REAR.barR < D.backR + 0.2) warn.push(`${half} end link: the round bar is inside the case back`);
      // shadow in the hairlines beside the lugs and between the rows
      const web = insetPoly(prof.block.filter(([y]) => y > 18.4), 0.1);
      const cross = [[-0.5, 1.2], [0.5, 1.2], [0.5, 0.3], [-0.5, 0.3]].map(([d, depth]) => underLugTop(CREASE_Y + d, depth));   // over the crease
      const webs = [[web, xo - 0.06, D.lugGap / 2 + 0.05], ...[insetPoly(prof.plate, 0.1), insetPoly(prof.tab, 0.1), insetPoly(prof.pad, 0.1), cross].map(b => [b.filter(q => inside(q, web)), xc - 0.05, xi + 0.05])];
      for (const s of [-1, 1]) for (const [poly, a, b] of webs) {
        if (poly.length < 3) warn.push(`${half} end link: a hairline between the rows is not filled`);
        else set.dark.push(filler(poly, Math.min(s * a, s * b), Math.max(s * a, s * b)));
      }
      // the crease: checked for room, and shut a little below the surface, where it reads as a thin dark line
      meet(prof.plate, prof.tab, `${half} end link crease`);
      set.dark.push(filler(cross, q[1].x0 - 0.06, q[1].x1 + 0.06));
      slit(meet(prof.block, here[0].outer, `${half} end link block to link 1`), WIDTHS[0], 0, set);
      slit(meet(prof.tab, here[0].centre, `${half} end link centre to link 1`), WIDTHS[0], 1, set);
      // the spring bar's slot in each block's underside, open towards the lug, the bar's end in it
      for (const s of [-1, 1]) {
        const { y, half: w, long } = NOTCH, z = prof.floor(y), slope = Math.atan((prof.floor(y + 0.1) - prof.floor(y - 0.1)) / 0.2);
        const move = (g) => g.rotateX(slope).translate(s * (xo + 0.02), y, z);
        const hole = [];
        for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + Math.PI * i / 12; hole.push([-long + w + w * Math.cos(a), w * Math.sin(a)]); }
        hole.push([0, -w], [0, w]);
        const e = extrude(hole.map(([x, v]) => [s * x, v]), 0.05, { center: 0, edge: 0.01 });
        const lie = new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1);   // the outline from (y, z) into (x, y)
        set.dark.push(move(paint(merge([e.skin, e.capA, e.capB]), 0.06).applyMatrix4(lie)));
        const pin = lathe([[[0.36, -0.9], [0.36, 0.5]], [[0.36, 0.5], [0.24, 0.6]], [[0.24, 0.6], [0.24, 0.95], [0.12, 1.05], [1e-4, 1.07]]], { segs: 16, shade: (r, v) => (r > 0.3 ? 0.75 : 0.9) * (1 - 0.3 * smooth(-v)) });
        set.polished.push(move(pin.rotateY(-s * Math.PI / 2).translate(-s * 0.95, 0, 0.24)));
      }
      // the square notch in the inner edge of one block: the crown side's at 12 o'clock, the other one's at 6
      {
        const [y0, y1, deep] = REAR.bite, y = (y0 + y1) / 2, slope = Math.atan((prof.floor(y1) - prof.floor(y0)) / (y1 - y0));
        // a dark edge and, a little inside it, the notch's floor: steel in deep shade
        const lie = new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1);
        const patch = (x1, a, b, thick) => { const e = extrude([[xi - 0.03, a - y], [x1, a - y], [x1, b - y], [xi - 0.03, b - y]], thick, { center: 0, edge: 0.01 }); return merge([e.skin, e.capA, e.capB]).applyMatrix4(lie).rotateX(slope).translate(0, y, prof.floor(y)); };
        set.dark.push(paint(patch(xi + deep, y0, y1, 0.05), 0.12));
        set.brushed.push(paint(patch(xi + deep - 0.12, y0 + 0.3, y1 - 0.08, 0.1), 0.32));
      }
      put(set);
    }

    // --- links ---
    links.forEach((p, k) => {
      const set = collect(), w = WIDTHS[k], rows = rowsAt(w), uRef = [P / 2, p.top(P / 2), (k + 0.5) * P + 8], hair = sideHair(HAIR), lip = sideHair(0.04);
      const endsO = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }], endsC = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];
      for (const { index, outer, x0, x1 } of rows) {
        const s = index - 1, g = bar(outer ? p.outer : p.centre, outer ? endsO : endsC, s < 0 ? x0 + CHEEK.body : x0, s > 0 ? x1 - CHEEK.body : x1, { a: s < 0 ? lip : hair, b: s > 0 ? lip : hair, uRef });
        seam(g, set);
        if (!outer) continue;
        const crown = half === 12 ? s : -s, kinds = headsOf(half, k, crown), holes = [];
        rivetsAt().forEach((y, i) => {
          const kind = i ? kinds.far : kinds.near, h = head(kind, 0.6 + 1.9 * k), mid = i ? (p.top(y) + p.under(y)) / 2 : 0;
          holes.push({ y, z: mid, r: HOLE[kind] });
          for (const [list, from] of [[set.rivet, h.steel], [set.dark, h.dark]]) for (const m of from) { if (s < 0) m.rotateZ(Math.PI); list.push(m.translate(s * w / 2, y, mid)); }
        });
        const c = cheek(p.outer, endsO, s, w / 2, holes);
        set.polished.push(c.face, c.rim); set.brushed.push(...c.line);
        // the hairline to the centre row, filled from inside this bar
        // (in two parts: behind the last centre bar's round and behind this link's own, not in the valley between them)
        const a = s < 0 ? x1 - 0.05 : rows[1].x1 - 0.05, round = [];
        for (let i = 0; i < 16; i++) round.push([(R - 0.2) * Math.cos(Math.PI * i / 8), (R - 0.2) * Math.sin(Math.PI * i / 8)]);
        for (const web of [round, insetPoly(p.outer, 0.3).filter(([y]) => y > R + GAP + 0.6)]) set.dark.push(filler(web, a, a + BAND.rowGap + 0.1));
      }
      if (k + 1 < links.length) {
        for (const row of [0, 1]) {
          const kind = row ? 'centre' : 'outer', poly = meet(here[k][kind], here[k + 1][kind], `${half} joint ${k + 1}, ${kind}`);
          if (poly) slit(back(poly, k), Math.min(WIDTHS[k], WIDTHS[k + 1]), row, set);
        }
      }
      const place = put(set, L.heading[k], L.pins[k]);

      // the bracelet's number, inside the first link, crown side: read from the wrist with the crown up
      if (half === 12 && k === 0 && typeof document !== 'undefined') {
        const map = numberMap(), ink = new THREE.MeshStandardMaterial({ name: 'laser number', color: 0xc9ccd0, metalness: 0.15, roughness: 0.6, map, transparent: true, depthWrite: false });
        const x = rows[2].x0 + NUMBER.fromRow, y = (P - 2 * R - GAP) / 2, N = 9;
        const g = gridGeo(N, 2, (i, j, q) => { q[0] = x + PATCH[1] * (j - 0.5); q[1] = y + PATCH[0] * (i / (N - 1) - 0.5); q[2] = p.under(q[1]) - NUMBER.lift; }, (i, j, q) => { q[0] = i / (N - 1); q[1] = j; });
        const m = new THREE.Mesh(g.applyMatrix4(place), ink);
        m.name = 'number inside link 1'; m.receiveShadow = true;
        side.add(m); trash.push(map, ink);
      }
    });
    const mats = { brushed: M.brushedAO, polished: F ? F.link : M.polishedAO, rivet: F ? F.rivet : M.polishedAO, dark: shadow };
    for (const [k, geos] of Object.entries(sum)) {
      if (!geos.length) continue;
      const m = new THREE.Mesh(merge(geos), mats[k]);
      m.name = `${half} o'clock half, ${k}`; m.receiveShadow = true; m.castShadow = k !== 'dark';
      side.add(m);
    }
    group.add(side);
  }
  return { group, trash, warn, clearance: Math.min(...clearances), smoothness };
}

export function buildBracelet({ M, F, report }) {
  const band = solveBand(BRACELET);
  report.bracelet = band.summary;
  reportLoop(report, 'bracelet', band.failures);
  const { group, trash, warn, clearance, smoothness } = build(M, F, band);
  let triangles = 0, calls = 0;
  group.traverse(o => { if (o.isMesh) { calls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  if (triangles > 260000) warn.push(`${triangles} triangles, over 260,000`);
  if (calls >= 45) warn.push(`${calls} draw calls, not under 45`);
  Object.assign(report.bracelet, { triangles: Math.round(triangles), drawCalls: calls, barClearanceMin: +clearance.toFixed(3), band: smoothness });
  if (warn.length) (report.warnings ||= []).push(...warn.map(w => `bracelet: ${w}`));
  return { group, dispose() { for (const t of trash) t.dispose(); } };
}
