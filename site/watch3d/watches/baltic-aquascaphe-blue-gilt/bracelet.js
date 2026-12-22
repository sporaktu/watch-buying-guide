// The beads-of-rice bracelet: seven columns, a brushed link on each edge and five polished beads between them. Two kinds of
// rigid row take turns down the band, half a link apart: the edges with beads 2 and 4 (row A), and beads 1, 3 and 5 (row B).
// Each piece spans one step of the chain solved in dims.js and overlaps its neighbours. The end link is one body: two
// brushed pads against the lugs, two long polished tongues in columns 2 and 4, three short stubs in columns 1, 3 and 5.
//
// The two halves have 8 and 10 links and drape differently, so each is built from its own chain, in a frame with y away from
// the case and z toward the dial; the 6 o'clock half is then turned half a turn about the watch's axis. Everything is merged
// by finish: brushed steel, polished steel, and the dark steel deep between the links. No canvas: node builds it too.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as T, TAU, merge } from '../../kit/geo.js';
import { piece, polyGap, sideBright, sideHair, smooth, strip } from '../../kit/link.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { BAND, END, PROFILE, bandReport, edgeX, endTop, pieces, solveBand, underZ } from './dims.js';
import { drawnLight } from './dial.js';
import { lit as inRoom } from './finish.js';
import { drawnRoom } from './room.js';
import { part } from './shapes.js';
export { BAND as BRACELET };

const B = BAND, P = B.pitch, mid = P / 2, HALF = B.beadLen / 2, MIDS = [-2, -1, 0, 1, 2].map(k => k * B.bead);
const BEAD_W = B.bead / 2 - 0.035, IN = B.beadsX + 0.03;       // half a bead's own width; the edge links' inner face
const HOLES = { 12: 2, 6: 5 };                                  // NOT IN DIMS: edge links with a pin hole, counted from the clasp (bor-2, bor-3)
const HOLE_R = 0.55;                                            // NOT IN DIMS: 28 px at 25 px/mm on bor-3
const EDGE_LEN = 6.06;                                          // NOT IN DIMS: BAND.edgeLen is 5.88; the links meet in a hairline (front picture), 0.1 mm apart
const STUB_Y = 20.1;                                            // NOT IN DIMS: END.stubY is 19.2, under the bezel; the front picture shows 20.2 to 20.5
const FRONT_R = 1.66;                                           // the end link's front face: an arc about joint 1, in which the first links turn

// ---------------------------------------------------------------------------------------------------- finish
// On Baltic's pictures a bead is near white over its broad top, and the brushed links stay light with a darker band near each
// end. In the shared rooms both went mid grey, so the bracelet brings two brighter rooms. Directions as in room.js.
const around = (y, z) => Math.atan2(y, z) * 180 / Math.PI, post = (a, to, w) => { const d = ((a - to + 900) % 360 - 180) / w; return Math.exp(-d * d); };
/** For the beads: brightest straight in front and straight behind, falling off to grey between and toward the sides, so a bead's top is a
 *  soft slope of light and not one white; a dark belt high and low behind, with a thin bright strip past it. */
export const beadRoom = (x, y, z) => {
  const a = around(y, z), c = Math.abs(Math.cos(a * Math.PI / 180));
  let v = 1.12 * (0.98 + 0.68 * c ** 1.3) * (1 - 0.44 * smooth((Math.abs(x) - 0.15) / 0.8));
  for (const to of [126, -126]) v += (0.045 - v) * post(a, to, 10);
  for (const to of [147, -147]) v += (1.5 - v) * 0.8 * post(a, to, 5);
  return v;
};
/** For the brushed steel: an even light with four soft bands, which the grain draws out across a link. */
export const satinRoom = (x, y, z) => { const a = around(y, z); let v = 1.5 + 0.08 * y; for (const [to, w] of [[36, 9], [-52, 9], [118, 12], [-118, 12]]) v += (0.95 - v) * post(a, to, w); return v; };
/** STATED TRICK. The display case is a dark room with small lamps: a bead's round top mirrors mostly the dark between them and came out
 *  mid grey (68 of 255 in the middle, where Baltic's picture has 234). There the beads also get beadRoom's broad light from in front. */
const TENT = `
  vec3 way = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
  float front = way.z / max( 1e-4, length( way.yz ) );
  float top = smoothstep( -0.1, 0.75, front ) * ( 1.0 - 0.5 * smoothstep( 0.15, 0.95, abs( way.x ) ) );
  drawn = material.specularColorBlended * top;`;
const made = new WeakMap();
/** The bracelet's and the clasp's own steels, made once for both. */
export function steels(F, renderer) {
  if (made.has(F)) return made.get(F);
  const K = { satin: F.satinAO, bead: F.bead, dispose() {} };
  if (renderer && F.bead && F.satinAO) {
    const a = drawnRoom(renderer, beadRoom), b = drawnRoom(renderer, satinRoom);
    K.bead = drawnLight(inRoom(F.bead.clone(), a, 1, 1.4, 'sharp'), 'bead', TENT, { studio: 0, shop: 0.75, wrist: 0 }); K.satin = inRoom(F.satinAO.clone(), b, 1, 0.8, 'sharp');
    K.dispose = () => { for (const t of [a, b, K.bead, K.satin]) t.dispose(); made.delete(F); };
  }
  made.set(F, K);
  return K;
}

// ---------------------------------------------------------------------------------------------------- surfaces
/** A grid of points at(i, j) -> [x, y, z] with its normals, dP/di x dP/dj (reversed by flip). The nearer neighbour counts
 *  more, so a flat beside a curve stays flat. closed: the last row joins the first. nor(i, j) may give a normal outright. */
export function grid(ni, nj, at, { closed = false, flip = false, grey = null, uv = null, nor = null, tone = null } = {}) {
  const rows = closed ? ni + 1 : ni, p = new Float32Array(rows * nj * 3), n = new Float32Array(rows * nj * 3), u = new Float32Array(rows * nj * 2), c = new Float32Array(rows * nj * 3).fill(1);
  for (let i = 0; i < rows; i++) for (let j = 0; j < nj; j++) {
    const k = i * nj + j, q = at(i % ni, j), t = uv ? uv(q, i, j) : [q[1] / T, q[0] / T];
    p.set(q, k * 3); u.set(t, k * 2);
    if (grey) c.fill(grey(q, i % ni, j), k * 3, k * 3 + 3);
  }
  const diff = (k0, k, k1) => {
    const a = [0, 1, 2].map(m => p[k * 3 + m] - p[k0 * 3 + m]), b = [0, 1, 2].map(m => p[k1 * 3 + m] - p[k * 3 + m]), h0 = Math.hypot(...a), h1 = Math.hypot(...b);
    const w0 = h0 < 1e-9 ? 0 : h1 < 1e-9 ? 1 : h1 / h0, w1 = h1 < 1e-9 ? 0 : h0 < 1e-9 ? 1 : h0 / h1;
    return a.map((v, m) => v * w0 + b[m] * w1);
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < nj; j++) {
    const ii = i % ni, im = closed ? (ii + ni - 1) % ni : Math.max(ii - 1, 0), ip = closed ? (ii + 1) % ni : Math.min(ii + 1, ni - 1);
    const a = diff(im * nj + j, ii * nj + j, ip * nj + j), b = diff(ii * nj + Math.max(j - 1, 0), ii * nj + j, ii * nj + Math.min(j + 1, nj - 1));
    let v = nor && nor(ii, j);
    if (!v) { v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = (Math.hypot(...v) || 1) * (flip ? -1 : 1); v = v.map(q => q / l); }
    n.set(v, (i * nj + j) * 3);
    if (tone) { const k = (i * nj + j) * 3, g = c[k] * tone(v); c.fill(g, k, k + 3); }
  }
  return { p, n, u, c, rows, nj, flip };
}
/** Rows a to b of a grid as a geometry. Each cell is cut along the corners closest in shade, so that a dark line does not break into teeth. */
export function sheet(G, a = 0, b = G.rows - 1) {
  const { nj } = G, ix = [], cut = (s, w) => s.slice(a * nj * w, (b + 1) * nj * w);
  for (let i = 0; i < b - a; i++) for (let j = 0; j < nj - 1; j++) { const q = i * nj + j, r = q + nj, o = a * nj, g = (k) => G.c[(o + k) * 3], t = Math.abs(g(q) - g(r + 1)) < Math.abs(g(r) - g(q + 1)) ? [q, r, r + 1, q, r + 1, q + 1] : [q, r, q + 1, r, r + 1, q + 1]; if (G.flip) ix.push(t[0], t[2], t[1], t[3], t[5], t[4]); else ix.push(...t); }
  return geo(cut(G.p, 3), cut(G.n, 3), cut(G.u, 2), cut(G.c, 3), ix);
}
export function geo(p, n, u, c, ix) {
  const g = new THREE.BufferGeometry(), put = (k, a, w) => g.setAttribute(k, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), w));
  put('position', p, 3); put('normal', n, 3); put('uv', u, 2); put('color', c, 3); g.setIndex(ix);
  return g;
}
/** A flat face across the band: a ring of [x, y, z], anticlockwise seen from +X, with holes, round [y, z, r] or a loop of [y, z]. side: which way it looks. */
export function face(ring, side, { holes = [], grey = 1, slope = 0, n = 24 } = {}) {
  const xAt = (y) => { const a = ring[0]; return a[0] + slope * (y - a[1]); };
  const loops = holes.map((h) => { if (Array.isArray(h[0])) { const l = h.map(q => new THREE.Vector2(...q)); return THREE.ShapeUtils.isClockWise(l) ? l : l.reverse(); } const [y, z, r] = h; return Array.from({ length: n }, (_, i) => new THREE.Vector2(y + r * Math.cos(TAU * i / n), z - r * Math.sin(TAU * i / n))); });
  const out = ring.map(q => new THREE.Vector2(q[1], q[2])), all = [...out, ...loops.flat()], l = Math.hypot(1, slope), p = [], nn = [], u = [], c = [], ix = [];
  all.forEach((q, i) => { p.push(i < ring.length ? ring[i][0] : xAt(q.x), q.x, q.y); nn.push(side / l, -side * slope / l, 0); u.push(q.x / T, q.y / T); const g = typeof grey === 'function' ? grey(q.x, q.y) : grey; c.push(g, g, g); });
  for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(out, loops)) {
    const A = all[a], E = all[b], F = all[d], turn = (E.x - A.x) * (F.y - A.y) - (E.y - A.y) * (F.x - A.x);
    if (turn * side > 0) ix.push(a, b, d); else ix.push(a, d, b);
  }
  return geo(p, nn, u, c, ix);
}
const tint = (g, grey) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3)); return g; };
/** A round bar from a to b. */
export function rod(a, b, r, grey = 1, n = 12, { open = true, r1 = r } = {}) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
  return tint(new THREE.CylinderGeometry(r1, r, l, n, 1, open).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), grey);
}
export const slab = (x0, x1, y0, y1, z0, z1, grey) => tint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), grey);
/** The inside of a round hole in a face across the band, `deep` into the steel from x (side: the way the face looks). */
export const bore = (x, side, y, z, r, deep, grey, n = 24) => sheet(grid(n, 2, (i, j) => { const a = TAU * i / n; return [x - side * deep * j, y + r * Math.cos(a), z + r * Math.sin(a)]; }, { closed: true, flip: side < 0, grey: () => grey }));
export const disc = (x, side, y, z, r, grey, n = 20) => face(Array.from({ length: n }, (_, i) => [x, y + r * Math.cos(TAU * i / n), z + r * Math.sin(TAU * i / n)]), side, { grey });

// ---------------------------------------------------------------------------------------------------- the pieces of the band
/** Light that reaches a height z between two links: full on both faces, little deep in the gaps. */
const lit = (z, up, down) => 0.26 + 0.74 * Math.max(smooth((z - up + 1.7) / 1.3), smooth((0.55 - down - z) / 0.5));
const belly = (y, half) => 0.1 * ((y - mid) / half) ** 2;       // NOT IN DIMS: a bead's wrist side is a shallow curve too, not a flat (bor-4) [E]
/** Polished steel between its neighbours: light on top, a broad dark line where it rolls over, light again on its upright sides. */
const rolled = ([, , nz]) => { const u = smooth((-nz - 0.2) / 0.4); return 0.045 + 0.955 * Math.max(smooth((nz - 0.48) / 0.32), u) + 0.5 * smooth((0.12 - nz) / 0.15) * (1 - u); };
/** The dark crescent at a bead's ends, d mm from the end nearer the case and e from the other: wide there, narrow here, the very tip bright [R]. */
const crescent = (d, e) => Math.max(0.05, Math.min(smooth((d - 0.16) / 0.3), smooth((e - 0.1) / 0.28))) + 0.8 * (1 - smooth((Math.min(d, e) - 0.01) / 0.08));
/** The same on an edge link: a dark band before the joint at its far end, at the near end a dark edge and a thin second band [R]. */
const bands = (d, e) => { const t = (d - 0.72) / 0.15; return Math.min(0.2 + 0.8 * smooth((e - 0.2) / 0.62), (0.22 + 0.78 * smooth((d - 0.06) / 0.4)) * (1 - 0.5 * Math.exp(-t * t))); };

/** One bead: a grain of rice, round along and across above, with short upright sides and a flat brushed wrist side. */
const BEAD = (() => {
  const TOP = 16, sec = [], N = 26, rc = 0.2, BOX = 2 / 2.6;     // an exponent of 2.6 across: a broad soft top that rolls over steeply
  for (let k = 0; k <= TOP; k++) sec.push(['t', Math.PI * k / TOP]);
  const low = (s) => { const a = [['s', s, 0.5], ...[0, 1, 2, 3].map(k => ['c', s, Math.PI / 2 * k / 3])]; return s < 0 ? a : a.reverse(); };
  sec.push(...low(-1)); const b0 = sec.length - 2; sec.push(['b', -0.94], ['b', 0], ['b', 0.94]); const b1 = sec.length + 1; sec.push(...low(1));
  const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e, round = (d, e, q) => (d >= e ? 1 : (1 - ((e - d) / e) ** q) ** (1 / q));
  const at = (i, j) => {
    const s = Math.sin(Math.PI / 2 * (2 * j / N - 1)), d = HALF * (1 - Math.abs(s)), y = mid + HALF * s, w = BEAD_W * round(d, 1.1, 2.3);
    const zt = B.beadUp - 1.2 + 1.2 * Math.max(0, 1 - Math.abs(s) ** 2.5) ** 0.4, zb = -B.beadDown + 1.05 * (1 - round(d, 1.05, 2)) + belly(y, HALF) * Math.min(1, d);
    const zs = zb + (zt - zb) * 0.52, rx = Math.min(rc, w * 0.8), rz = Math.min(rc, (zs - zb) * 0.6), [k, a, b] = sec[i];
    if (k === 't') return [w * pow(Math.cos(a), BOX), y, zs + (zt - zs) * pow(Math.sin(a), BOX)];
    if (k === 's') return [a * w, y, zs + (zb + rz - zs) * b];
    if (k === 'c') return [a * (w - rx + rx * Math.cos(b)), y, zb + rz - rz * Math.sin(b)];
    return [a * (w - rx), y, zb];
  };
  const G = grid(sec.length, N + 1, at, { closed: true, flip: true, tone: rolled, grey: ([, y], i) => (i < b0 - 1 ? crescent(y - mid + HALF, mid + HALF - y) : 1), nor: (i, j) => (j === 0 ? [0, -1, 0] : j === N ? [0, 1, 0] : null) });
  return { polished: [sheet(G, 0, b0), sheet(G, b1, G.rows - 1)], brushed: [sheet(G, b0, b1)] };
})();
/** An edge link from the side. NOT IN DIMS: an oval, as on bor-3 and aBlogtoWatch's link sides, where PROFILE.edge has a flat top and
 *  underside: two superellipses that meet at the ends a little above the pins. */
const OVAL = { over: 0.2, under: 0, up: 2, down: 2.5 };
const under = (y) => OVAL.under - (B.down + OVAL.under) * Math.max(0, 1 - Math.abs((y - mid) * 2 / EDGE_LEN) ** OVAL.down) ** (1 / OVAL.down);
const EDGE = (() => {
  const q = [], n = 18, c = (t, p) => Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** (2 / p), s = (t, p) => Math.abs(Math.sin(t)) ** (2 / p);
  for (let i = 0; i <= 2 * n; i++) { const t = Math.PI * i / (2 * n); q.push([mid + EDGE_LEN / 2 * c(t, OVAL.up), OVAL.over + (B.up - OVAL.over) * s(t, OVAL.up)]); }
  for (let i = 0; i <= 2 * n; i++) { const t = Math.PI * i / (2 * n); q.push([mid - EDGE_LEN / 2 * c(t, OVAL.down), OVAL.under - (B.down + OVAL.under) * s(t, OVAL.down)]); }
  return q;
})(), EDGE_LIT = EDGE.map(([y, z]) => (z > 0.1 ? bands(y - mid + EDGE_LEN / 2, mid + EDGE_LEN / 2 - y) : lit(z, B.up, B.down)));

const at = (g, dx) => g.clone().translate(dx, 0, 0);
const bead = (S, k) => { for (const f of ['polished', 'brushed']) S[f].push(...BEAD[f].map(g => at(g, MIDS[k]))); };

/** An edge link on one side (+1 or -1): brushed along the band, a thin bright edge, a flat satin side, perhaps with its pin. */
function edgeLink(S, j, side, pinned) {
  const s0 = j * P, y0 = mid - EDGE_LEN / 2, y1 = mid + EDGE_LEN / 2, x0 = edgeX(s0 + y0 + 0.2), slope = (edgeX(s0 + y1 - 0.2) - x0) / (y1 - y0), xo = (y) => x0 + slope * (y - y0);
  const inn = sideHair(0.1), out = sideBright(0.12, 0, { n: 3, rings: 1 }), nTop = 3, right = side > 0;
  const e = piece(EDGE, EDGE_LIT, right ? () => IN : (y) => -xo(y), right ? xo : () => -IN, { a: right ? inn : out, b: right ? out : inn, crown: 0.03, nTop, uRef: [mid, B.up, s0 + mid] }), G = e.G;
  // columns of the kit's grid: the inner side goes with the brushed skin, the round outer edge is polished, the face is made flat
  const jA0 = 2, jA1 = jA0 + (right ? inn : out).n, jB0 = jA1 + nTop + 2, jB1 = jB0 + (right ? out : inn).n;
  S.brushed.push(...e.skin);
  S.polished.push(strip(G, right ? jB0 + 1 : jA0, right ? jB1 : jA1 - 1, (i, q, x, o) => { o[0] = o[1] = 0; }, () => 0.6));
  const ring = (col) => Array.from({ length: G.n }, (_, i) => { const o = (i * G.m + col) * 3; return [G.P[o], G.P[o + 1], G.P[o + 2]]; });
  S.brushed.push(face(ring(right ? jA0 : jB1), -side, { grey: 0.3 }), face(ring(right ? jB1 : jA0), side, { slope: side * slope, holes: pinned ? [[P, 0, HOLE_R]] : [] }));
  if (!pinned) return;
  const x = side * xo(P);                                       // the pin's slotted end, a little way down its hole
  S.core.push(bore(x, side, P, 0, HOLE_R, 0.4, 0.8), disc(x - side * 0.4, side, P, 0, HOLE_R + 0.02, 0.15));
  S.polished.push(rod([x - side * 0.4, P, 0], [x - side * 0.17, P, 0], 0.4, 0.6), disc(x - side * 0.17, side, P, 0, 0.4, 0.85));
  S.core.push(slab(...[x - side * 0.2, x - side * 0.15].sort((a, b) => a - b), P - 0.36, P + 0.36, -0.06, 0.06, 0.2));
}
/** The arrow cut into the wrist side of a removable link, at (cx, cy), pointing inward along x, the way the pin is pushed. */
function arrow(S, cx, cy, dir) {
  const shape = (g) => [[-1.15 - 1.5 * g, 0], [-0.42 + g, 0.5 + 1.6 * g], [-0.5 + g, 0.19 + g], [1.15 + g, 0.19 + g], [1.15 + g, -0.19 - g], [-0.5 + g, -0.19 - g], [-0.42 + g, -0.5 - 1.6 * g]];
  const lay = (g, off, dx, grey) => {
    const pts = shape(g).map(([a, b]) => new THREE.Vector2(cx - dir * a + dx, cy + b + dx)), p = [], n = [], u = [], c = [], ix = [];
    for (const q of pts) { p.push(q.x, q.y, under(q.y) - off); n.push(0, 0, -1); u.push(q.x / T, q.y / T); c.push(grey, grey, grey); }
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(pts, [])) { const A = pts[a], E = pts[b], F = pts[d]; if ((E.x - A.x) * (F.y - A.y) - (E.y - A.y) * (F.x - A.x) < 0) ix.push(a, b, d); else ix.push(a, d, b); }
    return geo(p, n, u, c, ix);
  };
  S.polished.push(lay(0.045, 0.035, 0.03, 1)); S.core.push(lay(0.04, 0.055, 0, 0.6)); S.brushed.push(lay(0, 0.075, 0, 0.72));
}

const empty = () => ({ brushed: [], polished: [], core: [] });
function place(L, j, S, into) {
  // a piece's (x, y, z), y along the chain and z outward, to its place on the half
  const n = L.pins.length - 1, a = j < n ? L.heading[j] : -Math.PI, c = Math.cos(a), s = Math.sin(a), p = L.pins[j], m = new THREE.Matrix4().set(1, 0, 0, 0, 0, c, -s, p[0], 0, s, c, p[1], 0, 0, 0, 1);
  for (const k of Object.keys(into)) into[k].push(...S[k].map(g => g.applyMatrix4(m)));
}
/** near: the side of this half (in its own frame) that carries the arrows. The pins run right through and show on both sides. */
function halfBand(L, name, near) {
  const S = empty(), n = L.pins.length - 1, rows = pieces(n), last = rows.filter(r => r.row === 'A').map(r => r.j).slice(-HOLES[name]);
  for (const { j, row } of rows) {
    const H = empty(), x = edgeX((j + 0.5) * P) - 0.9, cols = row === 'A' ? [1, 3] : [0, 2, 4];
    if (row === 'A') for (const side of [-1, 1]) {
      const own = last.includes(j);
      edgeLink(H, j, side, own);
      if (own && side === near) arrow(H, side * (IN + edgeX((j + 0.5) * P)) / 2, 2.25, -near);
    }
    for (const k of cols) bead(H, k);
    // steel deep between the pieces, so that nobody sees through: a plate in each row and a barrel about each joint
    H.core.push(slab(-B.beadsX - 0.1, B.beadsX + 0.1, -0.15, P + 0.15, -0.55, 0.22, 0.42), rod([-B.beadsX, 0, -0.1], [B.beadsX, 0, -0.1], 0.58, 0.42, 14));
    // between two edge links: a grey bar well inside, so that from the side no dark square shows between the ovals
    if (j > 0 && row === 'B') for (const side of [-1, 1]) H.core.push(rod([side * IN, mid, 0.1], [side * x, mid, 0.1], 0.4, 0.8, 12, { open: false }));
    // the small bright post toward the next bead of the column; it belongs to this row, so every row stays a piece of its own
    if (j + 2 < n) for (const k of cols) H.polished.push(rod([MIDS[k], mid + HALF - 0.25, 0.25], [MIDS[k], mid + HALF + 0.7, -0.12], 0.24, 0.55, 10));
    place(L, j, H, S);
  }
  // the row the clasp holds: two plates that run in under its cover
  const H = empty(), xe = edgeX(999) - 0.12, plate = () => [[-1.36, -0.7], [-1.0, -1.0, true], [0.6, -1.0, true], [0.6, 1.15, true], [-1.0, 1.15], [-1.36, 0.8, true]];
  for (const side of [-1, 1]) { const q = body(side > 0 ? [[IN, 0], [xe, 0]] : [[-xe, 0], [-IN, 0]], plate, () => 0.8, { cap: 0.7 }); H.brushed.push(q.skin, ...q.ends); }
  place(L, n, H, S);
  return S;
}

// ---------------------------------------------------------------------------------------------------- the end link
/** A body made of profiles side by side: xs = [[x, drop], ...]; prof(x, drop) -> a closed ring of [y, z], anticlockwise seen from
 *  +X. A point marked true starts a straight run that keeps crisp ends. The two ends are closed with flat faces. */
function body(xs, prof, grey, { cap = 0.4, tone = null } = {}) {
  const near = (r) => r.flatMap((a, i) => { if (!a[2]) return [[a[0], a[1]]]; const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = Math.min(0.3, 0.04 / l), q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [[a[0], a[1]], q(f), q(1 - f)]; });
  const rings = xs.map(q => near(prof(...q))), G = grid(rings[0].length, xs.length, (i, j) => [xs[j][0], ...rings[j][i]], { closed: true, grey: ([, y, z]) => grey(y, z), tone });
  const end = (j, side) => face(rings[j].map(q => [xs[j][0], ...q]), side, { grey: typeof cap === 'function' ? cap : () => cap });
  return { skin: sheet(G), ends: [end(0, -1), end(xs.length - 1, 1)] };
}
// the end link's inner wall follows the case; at its corners by the lugs it rounds off, as the slot of the case does (slotR)
const inner = (x) => { const r = 0.7, a = Math.abs(x), c = Math.max(0, a - (END.x - r)); return Math.sqrt(END.innerR ** 2 - a * a) + r - Math.sqrt(Math.max(0, r * r - c * c)); };
const low = (y) => Math.max(underZ(y), END.underZ);             // NOT IN DIMS: END.underZ (-1) hangs below the lugs nearer the case; their undersides are flush on aBlogtoWatch's back
const arcs = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(Math.PI / 2 * i / n));

function endLink(L) {
  const S = { ...empty(), gap: [] }, J = L.pins[1], zb = END.underZ, foot = (yi, y1) => [0, 1, 2, 3].map(k => { const y = yi + (y1 - yi) * k / 3; return k < 3 ? [y, low(y)] : [y, low(y), true]; }), front = (z) => J[0] - Math.sqrt(FRONT_R ** 2 - (z - J[1]) ** 2);
  const top = (y, yi, d) => { const a = endTop(yi) - d, m = 8, r = []; for (let k = 1; k < m; k++) { const q = y + (yi + 0.12 - y) * k / m; r.push([q, endTop(q) - d]); } r.push([yi + 0.12, endTop(yi + 0.12) - d], [yi + 0.03, a - 0.03], [yi, a - 0.12, true]); return r; };
  // the far end: from the nose (yn, zn) round to the top at yk; then along the top to the case
  const roll = (yn, zn, yk, p, d, pull) => arcs(9, (t) => { const c = Math.cos(t) ** (2 / p), y = yk + (yn - yk) * c; return [y - d * pull * c, zn + (endTop(y) - d - zn) * Math.sin(t) ** (2 / p)]; });
  const face4 = (z0, z1) => [0, 1, 2, 3].map(k => { const z = z0 + (z1 - z0) * k / 4; return [front(z), z]; });
  const shade = (y, z) => { const t = endTop(y) - z; return z < low(y) + 0.05 ? 0.95 : (0.3 + 0.7 * smooth((1.9 - t) / 1.3)) * (0.28 + 0.72 * smooth((23.2 - y) / 0.6)); };
  // pads: relieved below for the spring bar
  const pad = (x, d) => { const yi = inner(x); return [...foot(yi, 20.45), [20.45, 1.1, true], [22.0, 1.1, true], [22.0, -0.2, true], ...face4(-0.2, 1.0), ...roll(front(1.0), 1.0, 22.25, 2.1, d, 1), ...top(22.25, yi, d)]; };
  for (const side of [-1, 1]) {
    const a = IN, b = END.x, xs = [[a, 0.1], [a + 0.03, 0.03], [a + 0.1, 0], [a + 0.16, 0], [(2 * a + b) / 3, 0], [(a + 2 * b) / 3, 0], ...[0.66, 0.5, 0.36, 0.24, 0.15, 0.1].map(q => [b - q, 0]), [b - 0.06, 0.012], [b - 0.03, 0.035], [b, 0.1]];
    const q = body(side > 0 ? xs : xs.map(([x, d]) => [-x, d]).reverse(), pad, shade, { cap: (y, z) => 0.8 * shade(y, z) });
    S.brushed.push(q.skin, ...q.ends);
    // the quick-release spring bar in its channel, with the knob one pulls [R] back and wrist-side pictures
    S.brushed.push(rod([side * 5.6, 21.2, 0.57], [side * 9.9, 21.2, 0.57], 0.42, 0.75, 16), rod([side * 8.4, 21.2, 0.5], [side * 8.4, 21.2, -0.95], 0.26, 0.8, 14));
    S.polished.push(rod([side * 8.4, 21.2, -0.7], [side * 8.4, 21.2, -1.2], 0.42, 0.9, 18, { open: false, r1: 0.36 }));
  }
  // tongues and stubs: round across like the beads they run on into
  const tube = (m) => Array.from({ length: 21 }, (_, i) => { const a = -Math.cos(Math.PI * i / 20); return [m + (BEAD_W + 0.01) * a, 0.85 * (1 - Math.max(0, 1 - Math.abs(a) ** 2.6) ** (1 / 2.6)), a]; });
  const tongue = (x, d, a) => { const yi = inner(x), q = 1.1 * (1 - Math.max(0, 1 - Math.abs(a) ** 2.3) ** (1 / 2.3)), yk = 21.7 - 0.45 * q; return [...foot(yi, front(zb) - q), ...face4(zb + 0.05, 0.85).map(([y, z]) => [y - q, z]), ...roll(23.1 - q, 0.85, yk, 2.2, d, 0.1), ...top(yk, yi, d)]; };
  const stub = (x, d) => { const yi = inner(x), z = endTop(STUB_Y) - d; return [...foot(yi, 20.65), [20.65, 0.05, true], [STUB_Y, 0.12, true], [STUB_Y, z - 0.12], [STUB_Y - 0.03, z - 0.03], ...top(STUB_Y - 0.12, yi, d)]; };
  MIDS.forEach((m, k) => { const q = body(tube(m), k % 2 ? tongue : stub, k % 2 ? () => 1 : (y, z) => (y > STUB_Y - 0.01 && z > low(y) + 0.05 ? 0.12 : 1), { tone: rolled, cap: 0.3 }); S.polished.push(q.skin); S.brushed.push(...q.ends); });
  // the notch each first bead lies in: shadow on the stub's end and on its floor, just over the spring bar. Not dark steel: at a
  // flat angle that mirrors too, and went light from the front
  for (const m of [MIDS[0], MIDS[2], MIDS[4]]) {
    const xs = tube(m), y = STUB_Y + 0.025;
    S.gap.push(sheet(grid(xs.length, 2, (i, j) => [xs[i][0], y, j ? 1.2 : endTop(STUB_Y) - xs[i][1] - 0.1])), sheet(grid(2, 2, (i, j) => [m + (i ? 1 : -1) * (B.bead / 2 + 0.03), j ? 22.2 : STUB_Y, 1.32])));
  }
  // dark steel behind the hairlines between them
  S.core.push(body([[-5.7, 0], [-3, 0], [0, 0], [3, 0], [5.7, 0]], (x) => { const yi = inner(x) + 0.04; return [[yi, low(yi) + 0.08], [20.0, low(20) + 0.08], [20.0, 1.7], [yi, 1.7]]; }, () => 0.4).skin);
  S.core.push(slab(-B.beadsX - 0.1, B.beadsX + 0.1, 20.6, 22.7, -0.75, 0.0, 0.4));
  return S;
}

export function buildBracelet({ F = {}, renderer, report }) {
  report.warnings = report.warnings || [];
  const group = new THREE.Group(), S = solveBand(); group.name = 'bracelet';
  report.bracelet = bandReport(S);
  const own = steels(F, renderer), finish = { brushed: own.satin, polished: own.bead, core: F.core, gap: F.gap };
  // the pins show on both sides; the arrows are on the 9 o'clock side of both halves and point inward (bor-3, bor-4; the three-quarter
  // picture shows the same with the bracelet fitted the other way round)
  for (const [name, L] of Object.entries(S.halves)) {
    const half = new THREE.Group(), Q = halfBand(L, name, name === '6' ? 1 : -1), E = endLink(L);
    half.name = `half ${name}`; if (name === '6') half.rotation.z = Math.PI;
    // the links drawn here are longer and rounder than the ones dims.js checks, so they are checked again: clear of each other and
    // of the end link at the angles they lie at, and still one smooth band
    const rows = pieces(L.pins.length - 1), put = (row, prof) => rows.filter(r => r.row === row).map(r => placeLink(L, r.j, prof)), edges = put('A', EDGE), J = L.pins[1];
    const say = (t) => report.warnings.push(`bracelet: ${name} o'clock half: ${t}`), room = Math.min(...edges.slice(1).map((q, i) => polyGap(edges[i], q)));
    const reach = Math.max(...edges[0].filter(q => q[0] < J[0] && q[1] > END.underZ - 0.2).map(q => Math.hypot(q[0] - J[0], q[1] - J[1])));
    if (room < 0.06) say(`two edge links are only ${room.toFixed(2)} mm apart`);
    if (reach > FRONT_R - 0.05) say('the first link touches the end link');
    for (const t of checkBand(L, { outer: edges, centre: [...put('A', PROFILE.bead), ...put('B', PROFILE.bead)], thickness: B.up + B.down, from: 1.2 }).failures) say(t);
    for (const k of Object.keys(finish)) half.add(part(merge([...(Q[k] || []), ...E[k]]), finish[k], `bracelet ${k}`, { cast: k !== 'gap' }));
    group.add(half);
  }
  return { group, dispose: own.dispose };
}
