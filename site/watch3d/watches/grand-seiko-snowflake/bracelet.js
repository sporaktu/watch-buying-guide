// The Snowflake's bracelet: six full links a half and the two end links between the lugs. The loop is band.js's; the short
// link beside the clasp, its end pieces and the cover are clasp.js's, which borrows linkParts() from here.
//
// A link is one rigid piece hinged on one pin (kit/knuckle.js): two outer bars that end in a round about the link's own
// pin and stop crisp a hairline short of the next link's round, and a centre block set further along, the other way
// about. So the rows' seams are a thickness and a gap apart, and the row of rigid links reads as one smooth band.
// The outer bars are satin on top with a mirror-polished, rounded outer edge that flows into a polished flank. The centre
// block is a satin middle with a polished strip each side that lies 0.1 lower; that makes the band look five rows wide.
// Nothing here paints a canvas or reads a material: the loop check runs this file in node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { insetPoly2, piece, polyGap, roundCorners, sideBright, sideHair, smooth } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder } from './dims.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, R = B.r, GAP = B.gap, DEG = Math.PI / 180;

// NOT IN DIMS: the shape of a bar, mm, read off the clasp and link close-ups (Monochrome 9) and the maker's side picture.
const EDGE = 0.55;          // radius of the polished outer edge: 0.5 to 0.7 seen from above
// That edge and the polished flank under it. The flank is dead flat: a dome on so long a face creases along its diagonals.
export const BRIGHT = sideBright(EDGE, 0, { n: 8, rings: 1 });
const LIP = 0.7;            // the crisp end's corner on the outside; more than EDGE, or the edge would fold over itself
const LIP_UNDER = 0.8;      // and on the wrist side
const CROWN = 0.03;         // an outer bar's top falls this much to its polished edge
const HAIR = 0.08;          // edge beside a hairline between two rows
const STEP = 0.04;          // edge of the satin middle where it steps down to the strips: the crisp line
const HOLE = 0.36;          // pin hole in the flank
// NOT IN DIMS: the end link. All estimates but the notch, which was read off Monochrome 8.
const END_IN = 15.9;        // the upper body runs in to this |y|, buried in the case under the bezel
const END_ARRIVE = -37 * DEG;   // slope at which its top reaches the round about pin 0: nearly the lug tip's own slope
const END_DROP = 0.62;      // its top under the lugs' tops beside the bezel; it comes nearly level with them at the tip
const END_SLOPE = -23 * DEG;    // and its slope there
const END_X = 10.0;         // half its width; a dark sheet closes the 0.05 to the lug
const PLATE_UP = 0.12;      // the plate behind lies this far inside the lugs' undersides
const PLATE_R = 18.1;       // inner edge of that plate, an arc round the case back
const NOTCH = { x: 8.3, y: 21.05, skin: 0.9 };   // the notches for the spring bar: from this x out and this y on, under the skin

/** Grey of a profile point: 1 in the open, darker down in the valley between two bar ends. ends: [{ e: point, d: direction it faces }]. */
export function seamShade(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
    if (a > -0.8 && a < 0.4) v = Math.min(v, 1 - smooth((a + 0.8) / 0.65) * 0.75 * (1 - smooth((h - 0.45) / 0.7)));
  }
  return v;
}

/**
 * Make the polished flank of a piece() dead flat: its face and the first line of its round edge get the one normal of the
 * plane. Left to the kit they lean, because the band tapers between the edge's points and the face's, and the mirror streaks.
 * rows: profile points + 1; side: -1 or 1; lean: how fast the half width grows with y.
 */
export function flatFlank(g, rows, side, lean = 0) {
  const n = g.attributes.normal, w = n.count / rows, l = Math.hypot(1, lean);
  for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) n.setXYZ(i * w + (side < 0 ? j : w - 1 - j), side / l, -lean / l, 0);
  return g;
}

/**
 * The flat side face of a piece() cut anew inside its rim. The kit fans it from the middle of the profile, and on an
 * L-shaped or very long profile that fan folds over itself. g: that face, rows: profile points + 1, side: -1 or 1.
 */
export function flatCap(g, rows, side) {
  const p = g.attributes.position, c = g.attributes.color, w = p.count / rows, rim = [];
  for (let i = 0; i < rows - 1; i++) { const k = i * w + (side < 0 ? w - 1 : 0); rim.push([p.getX(k), p.getY(k), p.getZ(k)]); }
  const t = [];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(rim.map((v) => new THREE.Vector2(v[1], v[2])), [])) {
    const [a, b, e] = [rim[i], rim[j], rim[k]], up = (b[1] - a[1]) * (e[2] - a[2]) - (b[2] - a[2]) * (e[1] - a[1]);
    t.push(a, ...(up * side > 0 ? [b, e] : [e, b]));
  }
  return tris(t, c.getX(0));
}

/** Triangles (a flat list of corners [x, y, z]) as a geometry with the attributes piece() gives. */
export function tris(list, grey = 1) {
  const n = list.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  list.forEach((p, i) => { pos.set(p, i * 3); uv[i * 2] = p[1] / BRUSH_TILE; uv[i * 2 + 1] = p[0] / BRUSH_TILE; });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** A small convex polygon of [y, z] pushed from xa to xb, flat faces: the dark fillers behind the seams. */
export function prism(poly, xa, xb) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [], n = q.length;
  const v = (x, p) => [x, p[0], p[1]];
  for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; t.push(v(xa, a), v(xb, b), v(xb, a), v(xa, a), v(xa, b), v(xb, b)); }
  for (let i = 1; i < n - 1; i++) t.push(v(xb, q[0]), v(xb, q[i]), v(xb, q[i + 1]), v(xa, q[0]), v(xa, q[i + 1]), v(xa, q[i]));
  return tris(t);
}
const disc = (r, n = 14, c = [0, 0]) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos(2 * Math.PI * i / n), c[1] + r * Math.sin(2 * Math.PI * i / n)]);
const bothSides = (poly, x0, x1) => [prism(poly, x0, x1), prism(poly, -x1, -x0)];

/**
 * A pin hole in a polished flank at x = at (y, z) = c, on side sg: a dark round with a bright worn rim. lean is the
 * flank's own slope dx/dy there, since the band tapers. Returns { mirror, dark }.
 */
export function pinHole(at, c, sg, lean = 0, r = HOLE, n = 24) {
  const rim = [], dark = [];
  const p = (rr, a, out) => { const y = rr * Math.cos(a), z = rr * Math.sin(a); return [sg * (at + lean * y + out), c[0] + y, c[1] + z]; };
  const face = (list, a, b, d) => (sg > 0 ? list.push(a, b, d) : list.push(a, d, b));
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n;
    face(dark, p(0, 0, 0.012), p(r, a, 0.012), p(r, b, 0.012));
    face(rim, p(r, a, 0.024), p(r + 0.06, a, -0.004), p(r + 0.06, b, -0.004)); face(rim, p(r, a, 0.024), p(r + 0.06, b, -0.004), p(r, b, 0.024));
  }
  return { mirror: tris(rim), dark: tris(dark) };
}

/**
 * The surfaces of one link in its own frame (+Y along the link from its pin, +Z out of the band). q: its side profiles
 * from knuckleLink(); p: its pitch; s0: how far along the band its pin lies, for the width and the grain.
 * Returns { satin, mirror, dark }: lists of geometries.
 */
export function linkParts(q, p, s0) {
  const satin = [], mirror = [], dark = [];
  const half = (y) => bandWidth(s0 + y) / 2, row = rowsAt(bandWidth(s0)), inner = row.outer[0];
  const grain = [p / 2, q.top(p / 2), s0 + p / 2];
  const eO = [{ e: [-R, 0], d: [-1, 0] }, { e: [p - R - GAP, 0], d: [1, 0] }], eC = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [p + R, 0], d: [1, 0] }];
  // outer bars
  const bright = BRIGHT, hair = sideHair(HAIR), shO = q.outer.map((v) => seamShade(v, eO));
  for (const sg of [-1, 1]) {
    const g = sg > 0
      ? piece(q.outer, shO, () => inner, half, { a: hair, b: bright, crown: [0.01, CROWN], nTop: 3, uRef: grain })
      : piece(q.outer, shO, (y) => -half(y), () => -inner, { a: bright, b: hair, crown: [CROWN, 0.01], nTop: 3, uRef: grain });
    const lean = (half(p) - half(0)) / p;
    flatFlank(g.polished[sg > 0 ? 1 : 0], q.outer.length + 1, sg, lean);
    satin.push(...g.skin); mirror.push(...g.polished);
    const h = pinHole(half(0) + g.faceAt(sg, 0, 0), [0, 0], sg, lean);
    mirror.push(h.mirror); dark.push(h.dark);
  }
  // centre block: the satin middle, and a polished strip each side cut 0.1 lower all round, satin on the wrist side
  const mid = piece(q.centre, q.centre.map((v) => seamShade(v, eC)), () => -row.satin, () => row.satin,
    { a: sideHair(STEP), b: sideHair(STEP), crown: 0.01, nTop: 3, hairGrey: 0.95, uRef: grain });
  satin.push(...mid.skin); mirror.push(...mid.polished);
  const low = insetPoly2(q.centre, B.stripDrop), shC = low.map((v) => seamShade(v, eC));
  for (const sg of [-1, 1]) {
    const x0 = row.satin - 0.2, x1 = row.centre;   // it runs in under the middle, so no slit is left
    const g = piece(low, shC, () => (sg > 0 ? x0 : -x1), () => (sg > 0 ? x1 : -x0), { a: sideHair(HAIR), b: sideHair(HAIR), nTop: 1, uRef: grain, satinUnder: [0, -1] });
    mirror.push(...g.skin, g.polished[sg > 0 ? 1 : 0]); satin.push(...g.under);
  }
  // Dark inside: a tongue across each seam from solid to solid, a plug about each pin and a web along the hairlines
  // between the rows. The rounds are concentric with their pins, so all of it stays inside however a joint turns.
  const t = 0.4, xr = (inner + row.centre) / 2;
  dark.push(...bothSides([[p - R - GAP - 0.5, -t], [p - 0.2, -t], [p - 0.2, t], [p - R - GAP - 0.5, t]], inner + 0.2, half(p) - EDGE - 0.15));
  dark.push(prism([[0.2, -t], [R + GAP + 0.5, -t], [R + GAP + 0.5, t], [0.2, t]], -row.centre + 0.2, row.centre - 0.2));
  dark.push(...bothSides(disc(0.9), xr - 0.25, xr + 0.25), ...bothSides([[0.3, -0.5], [p - 0.3, -0.5], [p - 0.3, 0.5], [0.3, 0.5]], xr - 0.25, xr + 0.25));
  const w0 = R + GAP + 0.25, w1 = p - R - GAP - 0.25, n = 4;
  for (let i = 0; i < n; i++) {
    const a = w0 + (w1 - w0) * i / n, b = w0 + (w1 - w0) * (i + 1) / n;
    dark.push(...bothSides([[a, q.under(a) + 0.4], [b, q.under(b) + 0.4], [b, q.top(b) - 0.4], [a, q.top(a) - 0.4]], xr - 0.25, xr + 0.25));
  }
  return { satin, mirror, dark };
}

/** A link's side profiles: knuckleLink() at this bracelet's sizes. */
export const linkProfile = (p, bend) => knuckleLink({ pitch: p, r: R, gap: GAP, lipTop: LIP, lipUnder: LIP_UNDER, step: 0.45, nArc: 34, nLip: 9, ...bend });

/** The short link beside the clasp, on the head's arc: its two pins [y, z], its heading, its pitch and the turn at each pin. */
export function shortLink(S) {
  const { L, head } = S, a = head(0).p, b = head(B.shortPitch), N = B.segments;
  const heading = Math.atan2(b.p[1] - a[1], b.p[0] - a[0]);           // about -172 degrees
  return { a, b: b.p, heading, pitch: Math.hypot(b.p[0] - a[0], b.p[1] - a[1]), turnA: L.heading[N - 1] - heading, turnB: 2 * (heading - b.th) };
}

// ---------------------------------------------------------------------------------------------------------------------
// End link, in the watch's own (y, z) for the 12 o'clock half

/** An open run of [y, z] as a surface across x. cols: [{ x, d, nx }]: d how far that column is sunk, nx its normal's lean. Solid lies left of travel. */
function ribbon(pts, cols, grey = () => 1) {
  const n = pts.length, m = cols.length, len = [0], nor = [];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], p = pts[i], b = pts[Math.min(n - 1, i + 1)], h0 = Math.hypot(p[0] - a[0], p[1] - a[1]), h1 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const w0 = h0 < 1e-9 ? 0 : h1 < 1e-9 ? 1 : h1 / h0, w1 = h1 < 1e-9 ? 0 : h0 < 1e-9 ? 1 : h0 / h1;   // the nearer neighbour counts more
    const y = (p[0] - a[0]) * w0 + (b[0] - p[0]) * w1, z = (p[1] - a[1]) * w0 + (b[1] - p[1]) * w1, l = Math.hypot(y, z);
    nor.push([z / l, -y / l]);
  }
  const pos = [], nrm = [], uv = [], col = [], idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const c = cols[j], k = Math.sqrt(1 - c.nx * c.nx), g = grey(pts[i]);
    pos.push(c.x, pts[i][0] - nor[i][0] * c.d, pts[i][1] - nor[i][1] * c.d);
    nrm.push(c.nx, nor[i][0] * k, nor[i][1] * k); uv.push(len[i] / BRUSH_TILE, c.x / BRUSH_TILE); col.push(g, g, g);
    if (i < n - 1 && j < m - 1) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, w] of [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w));
  g.setIndex(idx);
  return g;
}
const flatCols = (x0, x1, n = 1) => Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + (x1 - x0) * i / n, d: 0, nx: 0 }));
/** Columns with a small round at x0 (toward -x) and at x1 (toward +x), each then going down a wall `deep`. */
function easedCols(x0, x1, r, deep) {
  const c = [], k = 3;
  c.push({ x: x0, d: deep, nx: -1 }, { x: x0, d: r + 0.05, nx: -1 });
  for (let i = 0; i <= k; i++) { const a = Math.PI / 2 * (1 - i / k); c.push({ x: x0 + r * (1 - Math.sin(a)), d: r * (1 - Math.cos(a)), nx: -Math.sin(a) }); }
  c.push({ x: x0 + r + 0.05, d: 0, nx: 0 }, { x: x1 - r - 0.05, d: 0, nx: 0 });
  for (let i = 0; i <= k; i++) { const a = Math.PI / 2 * i / k; c.push({ x: x1 - r * (1 - Math.sin(a)), d: r * (1 - Math.cos(a)), nx: Math.sin(a) }); }
  c.push({ x: x1, d: r + 0.05, nx: 1 }, { x: x1, d: deep, nx: 1 });
  return c;
}
const mirrored = (cols) => cols.map((c) => ({ x: -c.x, d: c.d, nx: -c.nx })).reverse();

/** The end link's lines: its top, the crisp face of its shoulders, the round of its tab, and the plate behind. */
function endLines() {
  const pin = B.pin0, d0 = [Math.cos(END_ARRIVE), Math.sin(END_ARRIVE)], u0 = [-d0[1], d0[0]];
  const y1 = pin[0] + R * u0[0], z1 = pin[1] + R * u0[1], h = y1 - END_IN, m0 = Math.tan(END_SLOPE), m1 = Math.tan(END_ARRIVE), z0 = lugTop(END_IN) - END_DROP;
  const top = (y) => { const t = (y - END_IN) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * z1 + (t3 - t2) * h * m1; };
  const face = (v) => [pin[0] - (R + GAP) * d0[0] + v * u0[0], pin[1] - (R + GAP) * d0[1] + v * u0[1]];
  const solve = (f) => { let a = -3, b = 3; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(face(m)) > 0) b = m; else a = m; } return (a + b) / 2; };
  const plate = (y) => lugUnder(y) + PLATE_UP;
  const vTop = solve(([y, z]) => z - top(y)), vPlate = solve(([y, z]) => z - plate(y));
  const walk = (from, to, step, f) => { const n = Math.max(1, Math.ceil(Math.abs(to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => { const y = from + (to - from) * i / n; return [y, f(y)]; }); };
  // the lip at the shoulder's end, from the face onto the top
  const c = face(vTop), back = [c[0] - 1.6, top(c[0] - 1.6)];
  const lip = roundCorners([face(vTop - 1.2), [c[0], c[1], LIP, 9], back]).slice(1, -1), last = lip[lip.length - 1];
  // the arc leaves along the chord; put its points on the curve where the curve is lower or higher by a hair
  const topRun = [...lip.slice(0, -1), [last[0], top(last[0])], ...walk(last[0] - 0.05, END_IN, 0.4, top)];
  return { pin, d0, u0, top, face, plate, vTop, vPlate, topRun, walk, end: [{ e: face(0), d: d0 }], y1 };
}

/** One end link: { satin, mirror, dark, lines, tab }. Shoulders, tab, the plate behind with its notches. */
function endLinkParts() {
  const E = endLines(), satin = [], mirror = [], dark = [], row = rowsAt(B.widthLug), xi = row.outer[0], sh = (p) => seamShade(p, E.end);
  const N = NOTCH, skin = (y) => E.top(y) - N.skin;
  // shoulders: from the crisp face over the lip and up the top to the case, one surface right across each
  const low = E.vTop - N.skin, faceUp = [E.face(low), E.face(low + 0.1)], cols = easedCols(xi, END_X, HAIR, 0.76 * N.skin);
  for (const c of [cols, mirrored(cols)]) satin.push(ribbon([...faceUp, ...E.topRun], c, sh));
  const down = [E.face(E.vPlate), E.face((E.vPlate + low) / 2), E.face(low)];
  for (const sg of [-1, 1]) {
    const put = (pts, a, b) => satin.push(ribbon(pts, sg > 0 ? flatCols(a, b) : flatCols(-b, -a), sh));
    put(down, xi - 0.1, N.x);                                       // the rest of the face, down to the plate, as far as the notch
    const yc = E.face(low)[0];
    put(E.walk(N.y, yc, 0.4, skin).map((p, i, all) => (i === all.length - 1 ? E.face(low) : p)), N.x - 0.05, END_X);   // the notch's ceiling
    put([[N.y, E.plate(N.y)], [N.y, skin(N.y)]], N.x, END_X);       // and its wall towards the case
    // its wall towards the middle
    const t = [], k = 8, y2 = E.face(E.vPlate)[0], lo = (f) => { const y = N.y + (y2 - N.y) * f; return [sg * N.x, y, E.plate(y)]; }, hi = (f) => { const y = N.y + (yc - N.y) * f; return [sg * N.x, y, skin(y)]; };
    for (let i = 0; i < k; i++) { const a = lo(i / k), b = lo((i + 1) / k), c = hi((i + 1) / k), d = hi(i / k); if (sg > 0) t.push(a, b, c, a, c, d); else t.push(a, c, b, a, d, c); }
    satin.push(tris(t, 0.7));
  }
  // the plate behind: satin, grain along the band, its inner edge an arc round the case back
  const plate = (x0, x1, yEnd, nx) => {
    const ny = 10, pos = [], nor = [], uv = [], col = [], idx = [];
    for (let i = 0; i <= ny; i++) for (let j = 0; j <= nx; j++) {
      const x = x0 + (x1 - x0) * j / nx, y0 = Math.sqrt(PLATE_R ** 2 - x * x), y = y0 + (yEnd - y0) * i / ny, m = (E.plate(y + 0.02) - E.plate(y - 0.02)) / 0.04, l = Math.hypot(1, m);
      pos.push(x, y, E.plate(y)); nor.push(0, m / l, -1 / l); uv.push(y / BRUSH_TILE, x / BRUSH_TILE); col.push(1, 1, 1);
      if (i < ny && j < nx) { const a = i * (nx + 1) + j, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w));
    g.setIndex(idx);
    return g;
  };
  satin.push(plate(-N.x, N.x, E.face(E.vPlate)[0], 20), plate(N.x, END_X, N.y, 3), plate(-END_X, -N.x, N.y, 3));
  // the edge of that arc, up into the case
  const t = [], k = 28, at = (i) => { const x = -END_X + 2 * END_X * i / k, y = Math.sqrt(PLATE_R ** 2 - x * x); return [x, y]; };
  for (let i = 0; i < k; i++) {
    const [xa, ya] = at(i), [xb, yb] = at(i + 1), za = E.plate(ya), zb = E.plate(yb), zt = D.footZ + 0.4;
    t.push([xa, ya, za], [xb, yb, zb], [xb, yb, zt], [xa, ya, za], [xb, yb, zt], [xa, ya, zt]);
  }
  satin.push(tris(t, 0.6));
  // the tab: the centre rows run on past the shoulders to a round about pin 0, which carries the first link
  const a0 = END_ARRIVE - Math.PI / 2, arcN = 24, tab = [], inZ = D.footZ + 0.3, tb = [E.pin[0] - R * E.u0[0], E.pin[1] - R * E.u0[1]];
  let run = 0.2; while (run < 4 && tb[1] - E.d0[1] * run < E.plate(tb[0] - E.d0[0] * run) + 0.3) run += 0.05;   // back along the round's tangent into the plate
  const root = [tb[0] - E.d0[0] * run, tb[1] - E.d0[1] * run];
  tab.push([END_IN, inZ], [END_IN + 0.3, inZ], [root[0], inZ], root);     // the points 0.3 from a corner keep the normals of its long faces true
  for (const f of [0.03, 0.35, 0.7, 0.97]) tab.push([root[0] + (tb[0] - root[0]) * f, root[1] + (tb[1] - root[1]) * f]);
  for (let i = 0; i <= arcN; i++) { const a = a0 + Math.PI * i / arcN; tab.push([E.pin[0] + R * Math.cos(a), E.pin[1] + R * Math.sin(a)]); }
  tab.push(...E.walk(E.y1 - 0.05, END_IN, 0.4, E.top), [END_IN, E.top(END_IN) - 0.3], [END_IN, inZ + 0.3]);
  const eT = [{ e: [E.pin[0] + R * E.d0[0], E.pin[1] + R * E.d0[1]], d: E.d0 }], grain = [E.y1, E.top(E.y1), 0];
  const mid = piece(tab, tab.map((v) => seamShade(v, eT)), () => -row.satin, () => row.satin, { a: sideHair(STEP), b: sideHair(STEP), crown: 0.01, nTop: 3, hairGrey: 0.95, uRef: grain });
  satin.push(...mid.skin); mirror.push(...mid.polished.map((x, i) => flatCap(x, tab.length + 1, i ? 1 : -1)));
  const sunk = insetPoly2(tab, B.stripDrop), shS = sunk.map((v) => seamShade(v, eT));
  for (const sg of [-1, 1]) {
    const x0 = row.satin - 0.2, x1 = row.centre;
    const g = piece(sunk, shS, () => (sg > 0 ? x0 : -x1), () => (sg > 0 ? x1 : -x0), { a: sideHair(HAIR), b: sideHair(HAIR), nTop: 1, uRef: grain, satinUnder: [0, -1] });
    mirror.push(...g.skin, flatCap(g.polished[sg > 0 ? 1 : 0], sunk.length + 1, sg)); satin.push(...g.under);
  }
  // dark: the tongue across the seam to the first link's outer bars, sheets under the two hairlines beside the tab and the
  // two beside the lugs, a plug about the pin
  const T = (s, v) => [E.pin[0] + s * E.d0[0] + v * E.u0[0], E.pin[1] + s * E.d0[1] + v * E.u0[1]], xr = (xi + row.centre) / 2;
  dark.push(...bothSides([T(-R - GAP - 0.4, -0.3), T(-0.2, -0.3), T(-0.2, 0.35), T(-R - GAP - 0.4, 0.35)], xi + 0.2, 9.3),
    ...bothSides([T(-R - GAP - 0.3, 0.1), T(-0.9, 0.1), T(-0.9, 0.3), T(-R - GAP - 0.3, 0.3)], 9.2, D.lugInnerX - 0.01));   // on to the lug, behind the rounded corners; not into it, or it shows at the lug's tip
  const ys = E.walk(END_IN + 0.1, E.face(0.5)[0], 0.9, (y) => E.top(y));
  for (let i = 0; i < ys.length - 1; i++) {
    const [ya, za] = ys[i], [yb, zb] = ys[i + 1];
    dark.push(...bothSides([[ya, za - 0.8], [yb, zb - 0.8], [yb, zb - 0.32], [ya, za - 0.32]], xr - 0.2, xr + 0.2), ...bothSides([[ya, za - 0.7], [yb, zb - 0.7], [yb, zb - 0.25], [ya, za - 0.25]], END_X - 0.3, D.lugInnerX + 0.06));
  }
  dark.push(...bothSides(disc(0.9, 14, E.pin), xr - 0.25, xr + 0.25));
  // and the last stretch of those hairlines, so nobody looks down them onto the back of the plate
  const web = (v0, v1) => [T(-R - GAP - 1.6, v0), T(-R - GAP - 0.04, v0), T(-R - GAP - 0.04, v1), T(-R - GAP - 1.6, v1)];
  dark.push(...bothSides(web(E.vPlate + 0.35, E.vTop - 0.7), xr - 0.2, xr + 0.2), ...bothSides(web(low + 0.08, E.vTop - 0.62), END_X - 0.2, D.lugInnerX + 0.03));
  // a floor and an end wall inside the shoulders where they lie in the case, so nobody looks up into them past the case back
  dark.push(...bothSides([[END_IN - 0.06, -0.25], [END_IN + 0.1, -0.25], [END_IN + 0.1, E.top(END_IN)], [END_IN - 0.06, E.top(END_IN)]], xi - 0.2, END_X + 0.03));
  dark.push(...bothSides([[END_IN, -0.25], [20.5, -0.25], [20.5, -0.05], [END_IN, -0.05]], xi - 0.3, END_X - 0.05));
  return { satin, mirror, dark, E, tab };
}

// ---------------------------------------------------------------------------------------------------------------------

/** A mesh that throws and takes shadow. */
export function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}
const triangles = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh) n += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; }); return Math.round(n); };

export function buildBracelet({ F = {}, report } = {}) {
  const S = solveBand(), { L, failures, summary } = S, N = B.segments, warn = [...failures], group = new THREE.Group();
  group.name = 'bracelet';
  if (report) report.bracelet = summary;

  // each link's top is made for its own two joints; at the last pin the next piece is the clasp's short link
  const short = shortLink(S), Lk = { ...L, headHeading: short.heading }, bends = linkBends(L, 0);
  bends[N - 1].bendB = short.turnA;
  const profs = bends.map((b) => linkProfile(P, b));
  const end = endLinkParts();

  const parts = { satin: [], mirror: [], dark: [] };
  profs.forEach((q, k) => {
    const g = linkParts(q, P, k * P);
    for (const f of ['satin', 'mirror', 'dark']) for (const x of g[f]) parts[f].push(x.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]));
  });
  const mats = { satin: F.tiSatinAO, mirror: F.tiMirrorAO, dark: F.dark };
  const geo = {}, endGeo = {};
  for (const f of ['satin', 'mirror', 'dark']) { geo[f] = merge(parts[f]); endGeo[f] = merge(end[f]); }
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = `bracelet, ${h ? 6 : 12} o'clock half`;
    half.rotation.z = h * Math.PI;
    for (const f of ['satin', 'mirror', 'dark']) half.add(mesh(endGeo[f], mats[f], `end link, ${f}`), mesh(geo[f], mats[f], `links, ${f}`));
    group.add(half);
  }

  // Checks: one smooth band; no two bars of a row touch; the end link stays inside the lugs' outline.
  const outer = profs.map((q, k) => placeLink(L, k, q.outer)), centre = profs.map((q, k) => placeLink(L, k, q.centre));
  const band = checkBand(Lk, { outer, centre, thickness: 2 * R, turn0: 0, from: 0.3, to: N - 0.3 });
  warn.push(...band.failures);
  let clear = polyGap(end.tab, centre[0]);
  for (let k = 1; k < N; k++) clear = Math.min(clear, polyGap(outer[k - 1], outer[k]), polyGap(centre[k - 1], centre[k]));
  if (clear < GAP - 0.03) warn.push(`two bars of one row are only ${clear.toFixed(3)} apart`);
  let under = Infinity, most = 0;
  for (let y = END_IN; y <= 24.2; y += 0.1) { const d = lugTop(y) - end.E.top(y); under = Math.min(under, d); most = Math.max(most, d); }
  if (under < 0.05) warn.push(`the end link's top comes within ${under.toFixed(2)} of the lugs' tops`);
  if (report) {
    Object.assign(summary, {
      band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam }, clearance: +clear.toFixed(3),
      endLinkUnderLugs: [+under.toFixed(2), +most.toFixed(2)], triangles: triangles(group),
    });
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...warn.map((f) => `bracelet: ${f}`));
  }
  return { group };
}
