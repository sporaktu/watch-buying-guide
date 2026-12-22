// The Marbella's integrated bracelet, from the ends of the case to the last full links; the two end pieces belong to
// clasp.js. Where each piece lies is band.js's (solveBand); this file gives the pieces their shape.
//
// A link is an H of solid metal: two legs and a cross bar between them, one top over all three. A loose centre piece
// bridges every joint in the window between two bars. All of it is brushed along the band, the sides too; there is no
// polished edge, only soft round ones [M] "fully brushed". The outer corners of a leg are rounder than they look from the
// front and the inner ones twice as round (w3.png), which is what lets the joints close round the wrist.
//
// The kit's piece() fans out a side face and greys it, and here the side faces are half of the picture. So body() below
// sweeps a side profile with exact normals and cuts its side faces properly, with the grain along the link and real
// holes for the pins. clasp.js uses it too.
//
// TRICK, stated: something dark lies inside every joint and under every centre piece, so that no light shows through the
// gaps. A real bracelet has its pins and tubes there.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, lathe, merge } from '../../kit/geo.js';
import { normals2, placed, polyGap, roundCorners, smooth } from '../../kit/link.js';
import { BAND, bandWidth, centreWidth, solveBand } from './band.js';
import { D } from './dims.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, H = B.half;

// Sizes only this file and clasp.js use, mm. NOT IN DIMS: all of them.
export const LINK = {
  arch: 0.07,        // [E] the long top rises this much in its middle, so that the row reads as one curve
  rOut: 0.5,         // [R] w3.png, 8x: corners of a leg on the outer side...
  rIn: 1.0,          // [R] ...and on the wrist's side
  edge: 0.2,         // [R] w3.png: the round long edge between top and side
  hair: 0.05,        // [E] an edge beside a gap
  barIn: 0.4,        // [R] w3.png: the bar's corners on the wrist's side
  top: 1.25,         // [E] a centre piece's top over its pin, 0.15 under the links'...
  bow: 0.08,         // [E] ...and its fall towards the slopes
  low: 1.45,         // [R] w3.png: its wrist side shows as a low lump between the legs
  knuckle: 0.9,      // [R] the round of its ends there
  pinR: 0.55,        // [R] w3.png and w6.png: heads 1.1 across (1.10 and 1.09 on two links)
  pinY: 1.85, pinZ: -0.2,     // [R] 1.7 from the end of the leg, a little towards the wrist
  holeY: 1.55, holeZ: 0.4,    // [R] the first link's is an open hole, nearer to the case and to the outer side
};
// The quick-release bar in the first centre piece, seen from the wrist (w6.png 7.6x, w3.png 10x) [R]: two pockets, open to
// the piece's sides, a web between them; in each a steel spring bar and the knob that draws it back.
const QUICK = {
  web: 1.55,         // half the web's width
  y0: -1.65, y1: -0.1,        // the pockets, along the band
  floor: 0,          // [E] 1.45 deep
  y: -0.9, z: -0.55, r: 0.36, // [E] the bar
  thin: 0.25, thinX: 4.3,     // [E] its drawn-out end, from here to the piece's side
  knobX: 5.5, knobR: 0.45,    // knob 0.9 across, near the side
};
const PINS = [6, 4];          // [R] w3.png: from this link on, up to the clasp, the sides show pin heads (12 half, 6 half)
const DOTS = [6, 5];          // [R] w3.png: from this joint on a small hole shows under each centre piece

// ---------------------------------------------------------------------------------------------------------------
// Tools

const fn = (v) => (typeof v === 'function' ? v : () => v);

/** A geometry from plain lists; without greys it has no colour attribute. */
export function geo(p, n, u, c, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(idx || Array.from({ length: p.length / 3 }, (_, i) => i));
  return g;
}

/** For the polished gold, which takes no vertex colours. */
export const plain = (g) => { g.deleteAttribute('color'); return g; };

/** Grey of a point by the way it faces: light on top and underneath, dark where it looks into a gap along the band. */
export const facing = (y, z, ny, nz) => 0.3 + 0.7 * smooth((Math.abs(nz) - 0.12) / 0.5);

/**
 * A closed side profile from corner points [y, z, radius, steps]. Beside every round a flat gets one more point close to
 * the join, so that the round's normals do not bleed into it. (The kit's densify does that at every point, which cuts a
 * long curve into flat facets; here a point where the line hardly turns is left as part of its curve.)
 */
export function outline(pts, max = 1.4) {
  const poly = roundCorners(pts).filter((p, i, all) => { const q = all[(i + all.length - 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  const n = poly.length, out = [], at = (i) => poly[(i + n) % n], len = (i) => Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]);
  const bends = (i) => { const a = Math.atan2(at(i)[1] - at(i - 1)[1], at(i)[0] - at(i - 1)[0]), b = Math.atan2(at(i + 1)[1] - at(i)[1], at(i + 1)[0] - at(i)[0]); return Math.abs(Math.sin(b - a)) > 0.06; };
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), l = len(i), fs = [0];
    if (l > 0.3) {
      if (bends(i)) fs.push(NEAR / l);
      for (let k = 1, m = Math.ceil(l / max); k < m; k++) fs.push(k / m);
      if (bends(i + 1)) fs.push(1 - NEAR / l);
    }
    for (const f of fs) out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}
const NEAR = 0.05;

/**
 * A side profile (closed, [y, z], anticlockwise seen from +X) swept from x = xa(y) to xb(y).
 *   ra, rb      radius of the long edge at each side, a number or a function of y; 0 where another body goes on there
 *   faceA, B    grey of the flat side faces; null leaves one out
 *   tuckA, B    the skin runs on 0.12 under the neighbour's, so that no crack opens between two tops of one height
 *   holesA, B   round or other holes in a side face, as closed lists of [y, z]
 *   grey        (y, z, ny, nz) for the skin; u the grain's distance along the band at y = 0; skip(y, nz): rows left out
 * Returns { skin, edgeA, edgeB, faceA, faceB }.
 */
export function body(prof, { xa, xb, ra = 0, rb = 0, na = 3, nb = 3, grey = facing, faceA = 0.3, faceB = 0.3, tuckA = false, tuckB = false, holesA = [], holesB = [], u = 0, skip = null }) {
  const n = prof.length, nor = normals2(prof), X = [fn(xa), fn(xb)], R = [fn(ra), fn(rb)], S = [na, nb], F = [faceA, faceB], out = {};
  const len = [0]; let ref = 0;
  for (let i = 1; i <= n; i++) { const p = prof[i - 1], q = prof[i % n]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  prof.forEach((p, i) => { if (nor[i][1] > 0.99 && (nor[ref][1] < 0.99 || Math.abs(p[0]) < Math.abs(prof[ref][0]))) ref = i; });
  const uOf = (i) => (u + prof[ref][0] - (len[i] - len[ref])) / BRUSH_TILE;
  const lean = (s, y) => { const k = X[s](y + 0.5) - X[s](y - 0.5), l = Math.hypot(1, k), d = s ? 1 : -1; return [d / l, -d * k / l]; };
  // one point of the skin: phi 0 where the flat top begins, a quarter turn at the side face
  const at = (s, i, phi, tuck) => {
    const p = prof[i % n], m = nor[i % n], r = R[s](p[0], p[1]), d = tuck ? 0.03 : r * (1 - Math.cos(phi)), dir = s ? 1 : -1;
    // the width is taken where the point ends up: on a tapering piece the edge would else miss its side face
    const x = X[s](p[0] - (tuck ? 0 : m[0] * d)) + dir * (tuck ? 0.12 : -r * (1 - Math.sin(phi)));
    const c = r > 0 ? Math.cos(phi) : 1, k = r > 0 ? Math.sin(phi) : 0, L = lean(s, p[0]), g = grey(p[0], p[1], m[0], m[1]);
    return { p: [x, p[0] - m[0] * d, p[1] - m[1] * d], n: [L[0] * k, m[0] * c + L[1] * k, m[1] * c], v: (tuck || !r ? x : X[s](p[0]) + dir * r * (phi - 1)) / BRUSH_TILE, g: F[s] === null || !r ? g : g + (F[s] - g) * k * k };
  };
  const grid = (cols, leave) => {
    const pp = [], nn = [], uu = [], cc = [], idx = [], w = cols.length;
    for (let i = 0; i <= n; i++) {
      for (const [s, phi, tuck] of cols) { const a = at(s, i, phi, tuck); pp.push(...a.p); nn.push(...a.n); uu.push(uOf(i), a.v); cc.push(a.g, a.g, a.g); }
      if (i === n || (leave && leave(i))) continue;
      for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    return geo(pp, nn, uu, cc, idx);
  };
  const gone = skip && ((i) => { const p = prof[i], q = prof[(i + 1) % n]; return skip((p[0] + q[0]) / 2, nor[i][1], nor[(i + 1) % n][1]); });
  out.skin = grid([...(tuckA ? [[0, 0, true]] : []), [0, 0], [1, 0], ...(tuckB ? [[1, 0, true]] : [])], gone);
  const quarter = (k) => (Math.PI / 2) * k;
  if (ra) out.edgeA = grid(Array.from({ length: S[0] + 1 }, (_, k) => [0, quarter(1 - k / S[0])]));
  if (rb) out.edgeB = grid(Array.from({ length: S[1] + 1 }, (_, k) => [1, quarter(k / S[1])]));
  for (const s of [0, 1]) {
    if (F[s] === null) continue;
    const ring = prof.map((p, i) => { const r = R[s](p[0], p[1]); return [p[0] - nor[i][0] * r, p[1] - nor[i][1] * r]; });
    out[s ? 'faceB' : 'faceA'] = flat(ring, s ? holesB : holesA, X[s], s ? 1 : -1, F[s], u, lean(s, 0));
  }
  return out;
}

/** A flat face looking along x, side +1 or -1: a closed outline of [y, z] with holes, the grain along y. */
export function flat(ring, holes, x, side, grey, u = 0, normal = [side, 0], along = (p) => [p[0] + u, p[1]]) {
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [ring, ...holes].flat(), X = fn(x), idx = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2))) {
    const A = all[a], C = all[b], E = all[c], turn = (C[0] - A[0]) * (E[1] - A[1]) - (E[0] - A[0]) * (C[1] - A[1]);
    if (turn * side > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  return geo(all.flatMap(p => [X(p[0]), p[0], p[1]]), all.flatMap(() => [...normal, 0]), all.flatMap(p => along(p).map(v => v / BRUSH_TILE)), all.flatMap(() => [grey, grey, grey]), idx);
}

/** A round hole's outline. */
export const ring = (y, z, r, n = 28) => Array.from({ length: n }, (_, i) => [y + r * Math.cos(2 * Math.PI * i / n), z + r * Math.sin(2 * Math.PI * i / n)]);

/** The wall and floor of a hole let into a side face at x: `deep` into the metal. */
export function well(hole, x, side, deep, wall = 0.25, floor = 0.2) {
  const n = hole.length, nor = normals2(hole), p = [], m = [], u = [], c = [], idx = [];
  for (let i = 0; i <= n; i++) for (const k of [0, 1]) {
    const q = hole[i % n], a = nor[i % n];
    p.push(x - side * deep * k, q[0], q[1]); m.push(0, -a[0], -a[1]); u.push(q[0] / BRUSH_TILE, (q[1] + k * deep) / BRUSH_TILE); c.push(wall, wall, wall);
    if (i < n && !k) { const a0 = i * 2; if (side > 0) idx.push(a0, a0 + 2, a0 + 1, a0 + 2, a0 + 3, a0 + 1); else idx.push(a0, a0 + 1, a0 + 2, a0 + 2, a0 + 1, a0 + 3); }
  }
  return [geo(p, m, u, c, idx), flat(hole, [], x - side * deep, side, floor)];
}

/**
 * A pin's head in its hole in a side face at x: flat, a hair proud, with a fine dark ring round it. The maker's are
 * polished, and pale from most sides (w6.png). Here they are brushed, their grain across the link's: a flat mirror looking
 * straight out at 3 or 9 o'clock shows one dark band of the light room, and the head read as an open hole; domed, it showed two bands
 * crossing, and read as a screw. In w3.png they have the tone of the link itself.
 */
export function pinHead(y, z, x, side, r = LINK.pinR) {
  const q = r - 0.045, turn = (p) => [p[1], p[0]];
  const rim = lathe([[[q, -0.3], [q, -0.01]], [[q, -0.01], [q - 0.03, 0.015]]], { segs: 28, shade: () => 1 }).rotateY(side * Math.PI / 2).translate(x, y, z);
  return [rim, flat(ring(y, z, q - 0.03), [], x + side * 0.015, side, 1, 0, [side, 0], turn)];
}

/** The geometry without the points no triangle uses (rows body() was told to skip). */
export function tidy(g) {
  const idx = g.index.array, map = new Map(), at = [];
  const index = Array.from(idx, (i) => { if (!map.has(i)) { map.set(i, at.length); at.push(i); } return map.get(i); });
  if (at.length === g.attributes.position.count) return g;
  for (const [name, a] of Object.entries(g.attributes)) {
    const s = a.itemSize, out = new Float32Array(at.length * s);
    at.forEach((i, k) => { for (let c = 0; c < s; c++) out[k * s + c] = a.array[i * s + c]; });
    g.setAttribute(name, new THREE.BufferAttribute(out, s));
  }
  g.setIndex(index);
  return g;
}

/** A dark block that shuts a gap; its faces lie inside the metal on either side of it. */
export function block(x, y, z, grey = 0.07) {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
  return g;
}

export const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

// ---------------------------------------------------------------------------------------------------------------
// Profiles, in a segment's own frame: pin k at the origin, +Y to the next pin, +Z away from the wrist

export const Y0 = B.gap / 2, BAR0 = B.windowFore, BAR1 = P - B.windowBack;

/** The outer face of a link or an end piece that runs from Y0 to y1. */
export const topOf = (y1) => (y) => H + LINK.arch * (1 - ((y - (Y0 + y1) / 2) / ((y1 - Y0) / 2)) ** 2);
const top = topOf(P - Y0);

const legSide = outline([
  [Y0, -H, LINK.rIn, 7], [BAR0, -H], [BAR0 + 0.07, -H], [BAR1 - 0.07, -H], [BAR1, -H], [P - Y0, -H, LINK.rIn, 7],
  [P - Y0, top(P - Y0), LINK.rOut, 6], ...[5.9, 5.4, 4.9, BAR1, BAR1 - 0.07, 3.9, 3.4, BAR0 + 0.07, BAR0, 2.2, 1.7, 1.2].map(y => [y, top(y)]), [Y0, top(Y0), LINK.rOut, 6],
]);
const barSide = outline([
  [BAR0, -H, LINK.barIn, 5], [BAR1, -H, LINK.barIn, 5], [BAR1, top(BAR1), 0.07, 3], [3.6, top(3.6)], [BAR0, top(BAR0), 0.07, 3],
]);
/** Radius of a leg's edge beside the window: none where the bar goes on from it. */
export const beside = (end) => (y) => (y > BAR0 + 0.06 && y < end - 0.06 ? 0 : LINK.hair);

/** A centre piece about its own pin. The first one is not cut at the case's end; open: with the quick-release pocket. */
function centreSide(first, open = false) {
  const a = B.fore - B.cut, b = B.back - B.cut, up = (y) => LINK.top - (first && y < 0 ? 0 : LINK.bow * (y / a) ** 2), low = -LINK.low;
  const near = first ? [[-B.back0, up(-B.back0), 0.12, 4]] : [[-b, up(-b), 0.05, 2], [-B.back, up(-b) - B.cutDeep, 0.06, 2]];
  return outline([[first ? -B.back0 : -B.back, low, LINK.knuckle, 7], ...(open ? [[QUICK.y0, low], [QUICK.y0, QUICK.floor], [QUICK.y1, QUICK.floor], [QUICK.y1, low]] : []), [B.fore, low, LINK.knuckle, 7], [B.fore, up(a) - B.cutDeep, 0.06, 2], [a, up(a), 0.05, 2], ...[1.2, 0.8, 0.4, 0, -0.4, -0.8, -1.2].map(y => [y, up(y)]), ...near]);
}
const centre0 = centreSide(true), centre0Open = centreSide(true, true), centre1 = centreSide(false);

/** Heading of centre piece k: half way between its two neighbours', the case's slope being the first one's. */
export const centreHeading = (L, k) => ((k ? L.heading[k - 1] : -D.slope * DEG) + L.heading[k]) / 2;

/** Side profiles in the drawn pose, for checks: the legs, the bars (the end piece's window too) and the centre pieces. */
export function placedSides(L) {
  const N = L.pins.length - 1, seg = (poly) => (_, k) => placed(poly, L.pins[k], L.heading[k]);
  return {
    legs: Array.from({ length: N }, seg(legSide)), bars: Array.from({ length: N }, seg(barSide)),
    centres: Array.from({ length: N }, (_, k) => placed(k ? centre1 : centre0, L.pins[k], centreHeading(L, k))),
  };
}

/** No link may cut the next, no centre piece a bar, and none may stand out of the band or into the wrist. */
function check(L, name, failures) {
  const S = placedSides(L), N = L.pins.length - 1, m = { legs: Infinity, bars: Infinity, proud: -Infinity, lump: -Infinity };
  const least = (key, gap, need, text) => { m[key] = Math.min(m[key], gap); if (gap < need) failures.push(`${name}: ${gap > 0 ? `only ${gap.toFixed(3)} mm` : `a cut of ${(-gap).toFixed(3)} mm`} between ${text}`); };
  for (let k = 0; k < N; k++) {
    if (k + 1 < N) least('legs', polyGap(S.legs[k], S.legs[k + 1]), 0.04, `links ${k} and ${k + 1}`);
    if (k) least('bars', polyGap(S.centres[k], S.bars[k - 1]), 0.05, `centre piece ${k} and the bar before it`);
    least('bars', polyGap(S.centres[k], S.bars[k]), 0.05, `centre piece ${k} and the bar after it`);
    let proud = -Infinity, lump = -Infinity;
    for (const [y, z] of S.centres[k]) for (const i of [k - 1, k]) {      // against the faces of both neighbours, where they are
      if (i < 0) continue;
      const c = Math.cos(L.heading[i]), s = Math.sin(L.heading[i]), dy = y - L.pins[i][0], dz = z - L.pins[i][1], ly = dy * c + dz * s, lz = dz * c - dy * s;
      if (ly < 0 || ly > P) continue;
      proud = Math.max(proud, lz - top(Math.min(P - Y0, Math.max(Y0, ly)))); lump = Math.max(lump, -H - lz);
    }
    m.proud = Math.max(m.proud, proud); m.lump = Math.max(m.lump, lump);
    if (proud > 0.1) failures.push(`${name}: centre piece ${k} stands ${proud.toFixed(3)} above its links`);
    if (lump > 0.15) failures.push(`${name}: centre piece ${k} stands ${lump.toFixed(3)} into the wrist`);
  }
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, +v.toFixed(3)]));
}

// ---------------------------------------------------------------------------------------------------------------
// Pieces

/** One H. pin: null, 'head' or 'hole', on both sides. */
function link(s0, pin) {
  const brushed = [], xo = (y) => bandWidth(s0 + y) / 2, xi = (y) => centreWidth(s0 + y) / 2 + B.rowGap;
  const at = pin === 'hole' ? [LINK.holeY, LINK.holeZ] : [LINK.pinY, LINK.pinZ], hole = pin ? [ring(...at, LINK.pinR)] : [], inner = beside(BAR1);
  for (const side of [1, -1]) {
    const own = { edge: LINK.edge, face: 0.96 }, minus = (f) => (y) => -f(y);
    const g = side > 0
      ? body(legSide, { xa: xi, xb: xo, ra: inner, rb: own.edge, na: 2, nb: 5, faceB: own.face, holesB: hole, u: s0 })
      : body(legSide, { xa: minus(xo), xb: minus(xi), ra: own.edge, rb: inner, na: 5, nb: 2, faceA: own.face, holesA: hole, u: s0 });
    brushed.push(...Object.values(g));
    if (pin) brushed.push(...well(hole[0], side * xo(at[0]), side, pin === 'hole' ? 0.4 : 0.2, 0.25, pin === 'hole' ? 0.32 : 0.15));
    if (pin === 'head') brushed.push(...pinHead(...at, side * xo(at[0]), side));
  }
  brushed.push(body(barSide, { xa: (y) => -xi(y), xb: xi, faceA: null, faceB: null, tuckA: true, tuckB: true, u: s0 }).skin);
  return brushed;
}

/** The first centre piece: a web with a pocket on each side of it, and the steel in the pockets. */
function firstCentre(s) {
  const xc = (y) => centreWidth(s + y) / 2, q = QUICK, w = xc(0) + B.rowGap + 0.1, e = bandWidth(s) / 2 - 0.25, steel = [];
  const inside = (y, z) => y > q.y0 - 1e-3 && y < q.y1 + 1e-3 && z > -LINK.low + 0.03 && z < q.floor + 0.01;
  const grey = (y, z, ny, nz) => (inside(y, z) ? 0.22 : facing(y, z, ny, nz));
  const out = [body(centre0, { xa: -q.web, xb: q.web, faceA: null, faceB: null, u: s }).skin];
  for (const side of [1, -1]) {
    const r = side > 0;
    out.push(...Object.values(body(centre0Open, {
      xa: r ? q.web : (y) => -xc(y), xb: r ? xc : -q.web, ra: r ? 0 : 0.06, rb: r ? 0.06 : 0, na: 2, nb: 2,
      faceA: r ? null : 0.3, faceB: r ? 0.3 : null, tuckA: r, tuckB: !r, grey, u: s,
    })));
    out.push(flat([[q.y0, -LINK.low], [q.y1, -LINK.low], [q.y1, q.floor], [q.y0, q.floor]], [], side * q.web, side, 0.28, s));
    out.push(block(side > 0 ? [w - 0.1, e] : [-e, 0.1 - w], [-0.3, 0.3], [-0.3, 0.45]));
    // steel: the bar in its sleeve, the slide beside it, and the knob, which ends 0.05 short of the piece's own wrist face
    const x1 = xc(q.y) - 0.03, across = (g) => g.rotateY(side * Math.PI / 2).translate(0, q.y, q.z);
    steel.push(across(lathe([[[q.r, q.web - 0.1], [q.r, q.thinX - 0.06]], [[q.r, q.thinX - 0.06], [q.r - 0.06, q.thinX]], [[q.r - 0.06, q.thinX], [q.thin, q.thinX]], [[q.thin, q.thinX], [q.thin, x1 - 0.06]], [[q.thin, x1 - 0.06], [q.thin - 0.06, x1]], [[q.thin - 0.06, x1], [0, x1]]], { segs: 24 })));
    steel.push(lathe([[[0, 2.9], [0.07, 2.92], [0.1, 3]], [[0.1, 3], [0.1, q.knobX]]], { segs: 12 }).rotateY(side * Math.PI / 2).translate(0, q.y - 0.36, q.z - 0.22));
    const tip = LINK.low - 0.05 + q.z, k = q.knobR, ball = Array.from({ length: 13 }, (_, i) => { const t = -0.98 + (Math.PI / 2 + 0.98) * i / 12; return [k * Math.cos(t), tip - k + k * Math.sin(t)]; });
    steel.push(lathe([[[0.25, 0], [0.25, ball[0][1]]], ball], { segs: 24 }).rotateX(Math.PI).translate(side * q.knobX, q.y, q.z));
  }
  out.push(block([-w, w], [-B.back0 - 0.06, B.fore + 0.4], [q.floor + 0.1, q.floor + 0.5]));
  return { gold: out, steel };
}

/** Centre piece k (not the first) with the dark blocks behind it and in the joint. dot: the small hole on its wrist side. */
function centre(s, dot) {
  const xc = (y) => centreWidth(s + y) / 2, w = xc(0) + B.rowGap + 0.1, e = bandWidth(s) / 2 - 0.25;
  const out = Object.values(body(centre1, { xa: (y) => -xc(y), xb: xc, ra: 0.06, rb: 0.06, na: 2, nb: 2, u: s }));
  out.push(block([-w, w], [-B.back - 0.4, B.fore + 0.4], [-0.5, 0]));
  out.push(block([-e, e], [-0.3, 0.3], [-0.3, 0.45]));
  if (dot) out.push(lathe([[[0.22, 0.012], [0, 0.012]]], { segs: 16, shade: () => 0.12 }).rotateX(Math.PI).translate(0, 0, -LINK.low));
  return out;
}

export function buildBracelet({ report, gold }) {
  const { L12, L6, failures, summary } = solveBand();   // summary.failures is this same list, and the loop check reads it
  const group = new THREE.Group(), clear = {};
  group.name = 'bracelet';
  let triangles = 0;
  [[L12, 0, '12 o\'clock half'], [L6, Math.PI, '6 o\'clock half']].forEach(([L, turn, name], h) => {
    const N = L.pins.length - 1, parts = [], steel = [];
    clear[h ? 'six' : 'twelve'] = check(L, name, failures);
    const place = (g, k, heading) => g.rotateX(heading).translate(0, L.pins[k][0], L.pins[k][1]);
    for (let k = 0; k < N; k++) {
      if (k < N - 1) {
        for (const one of link(L.s[k], k === 0 ? 'hole' : k >= PINS[h] ? 'head' : null)) parts.push(place(one, k, L.heading[k]));
      }
      if (k === 0) {
        const g = firstCentre(L.s[0]);
        for (const one of g.gold) parts.push(place(one, 0, centreHeading(L, 0)));
        for (const one of g.steel) steel.push(place(one, 0, centreHeading(L, 0)));
      } else for (const one of centre(L.s[k], k >= DOTS[h])) parts.push(place(one, k, centreHeading(L, k)));
    }
    const half = new THREE.Group();
    half.name = `bracelet, ${name}`;
    half.rotation.z = turn;
    for (const [what, list, finish] of [['links', parts, 'brushed'], ['quick-release bars', steel, 'steel']]) {
      const g = merge(list);
      if (!g) { failures.push(`${name}: the ${what} could not be merged into one geometry`); continue; }
      triangles += tris(tidy(g));
      const mesh = new THREE.Mesh(g, gold && gold[finish]);   // the loop check runs without the gold
      mesh.name = what;
      mesh.castShadow = mesh.receiveShadow = finish === 'brushed';
      half.add(mesh);
    }
    group.add(half);
  });
  if (report) {
    report.bracelet = Object.assign(summary, { clear, triangles });
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  return { group };
}
