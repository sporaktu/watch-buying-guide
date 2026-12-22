// The case in one piece of blasted steel: flanks, four lugs, the crown's guards with the pocket between them, the ring
// under the flank down to the back's seat, the dark gap at the bezel's foot, the drilled lug holes; and the crown.
//
// The case is drawn as a quarter (x and y positive) and mirrored. A quarter is an outline seen from the front (`side`),
// walls along it (`skirt`), the top as a height over x and y (`topAt`) and the underside likewise (`lowAt`). Walls, soft
// corners and tops take their normals from the same functions, so the light runs over the joints without a line.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, merge, arc } from '../../kit/geo.js';
import { D, outline, guardSide, lugTop, lugInner, lugLow } from './dims.js';

// NOT IN DIMS: the ring under the flank. On the maker's back picture (camera fitted to the lug holes and the 40 mm flank)
// it is a hollow running from the flank's edge in to r 19.0, and the back in it is 18.7, not 17.4 (see back.js).
const RING_R = 19.0, RING_Z = -1.13;
// NOT IN DIMS: where the guards' roof meets their outer face. D.guardTop says 3.95; on the side picture of the DA37, laid at
// the same scale beside a render from the same direction, the bend is 0.5 higher.
const GUARD_TOP = 4.45;
// NOT IN DIMS: the crown's pocket [R], front and side pictures: a flat floor in the flank up to the sloping roof, and a round
// bore for the crown that is wider than the slot.
const POCKET_X = 19.82, BORE = 3.5;
// NOT IN DIMS: the crown [R], side pictures of the DA37 and DK47: teeth counted by their pitch of 16.4 degrees, depth of
// the valleys, where the teeth begin (front picture: 19.9, D.crownIn says 20.1), where the rounding at the outer end begins and where the end is flat.
const TEETH = 22, CROWN_IN = 19.92, VALLEY = 2.83, ROUND_X = 23.7, FLAT_R = 2.25, FLAT_X = 24.48;
const D_TALL = 2.75;    // NOT IN DIMS: height of the raised D on the same pictures, without its sloping edge
const LOW_EDGE = 0.1, LOW_GUARD = 0.45;   // [E] the small corner under the flank; [R] the rounder one under the guards

const mesh = (g, m, name, cast = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; return o; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };

/* ---------------------------------------------------------------- the case as functions of x and y */

// The tables in dims.js meet the round flank at a small angle, 5 degrees where a lug begins and 13 at a guard's foot.
// Averaging over a short stretch about those two places takes the crease out; it moves the side by less than 0.05.
const soften = (f, y, h) => (h < 1e-6 ? f(y) : (f(y - h) + 4 * f(y - h / 2) + 6 * f(y) + 4 * f(y + h / 2) + f(y + h)) / 16);
const lugSide = (y) => soften(outline, y, 1.1 * ease(9, 10.6, y) * (1 - ease(12.4, 14, y)));
const guardX = (y) => (y > 9.4 ? lugSide(y) : soften(guardSide, y, 0.9 * ease(5.9, 7.1, y) * (1 - ease(8.4, 9.4, y))));

const UNDER = 19.35;     // undersides run in to here, over the edge of the hollow below
const FOOT = 19.55;     // the steel top runs this far in under the bezel (its foot is at D.bezelR)
/** Inner limit of a lug's top: beside the bracelet the lug's inner face, nearer the middle a circle under the bezel. */
const innerX = (y) => { const c = Math.sqrt(Math.max(0, FOOT * FOOT - y * y)), d = c - D.lugIn; return D.lugIn + (d + Math.sqrt(d * d + 0.06)) / 2; };
// past the outer corner of the tip the table is carried on, so that the slanted end cuts a surface that goes on falling
const outerZ = (y) => (y <= 23.4 ? lugTop(y) : lerp(lugTop(23.4), lugTop(23.4) - 2.1, y - 23.4));
const innerZ = (y) => Math.min(soften(lugInner, y, 0.9 * ease(15.8, 16.8, y) * (1 - ease(20.5, 21.5, y))), D.flankTop - 0.01);
const outerX = (y) => (y <= 23.4 ? lugSide(y) : lugSide(23.4) - 0.15 * (y - 23.4));
/** The guards' roof, its bend at the bezel's foot eased. */
const roofAt = (x) => { const b = D.flankTop - (x - 18.7) * (D.flankTop - GUARD_TOP) / (D.guardX - 18.7), d = D.flankTop - b; return (D.flankTop + b - Math.sqrt(d * d + 0.03)) / 2; };
const POCKET_TOP = roofAt(POCKET_X);
/** Height of the top at x, y. Lugs: straight from the outer edge up to the inner one. Guards: a plane sloping to the crown. */
function topAt(x, y, guard) {
  const lug = () => { const a = innerX(y), b = outerX(y); return Math.min(D.flankTop, lerp(innerZ(y), outerZ(y), clamp((x - a) / Math.max(0.2, b - a), -0.5, 1.6))); };
  if (!guard || y > 9.4) return lug();
  const roof = roofAt(x), w = ease(8, 9.4, y);
  return w ? lerp(roof, lug(), w) : roof;
}
// NOT IN DIMS: under the tip the lug is cut off flat, parallel to its slanted end: the crease seen on the maker's back
// picture runs from y 22.7 at the outer side to 23.5 at the inner one.
const SLANT = (D.lugTip - D.tipOutY) / (D.tipOutX - D.lugIn);
const under = (y) => (y < 22 ? soften(lugLow, y, 1.5 * ease(12, 14, y) * (1 - ease(20.4, 22, y))) : lugLow(22) - 0.34 * (y - 22));
function lowAt(x, y) {
  if (y < 21) return under(y);
  const yc = 22.7 + SLANT * (D.tipOutX - x);
  return y < yc ? under(y) : under(yc) + 0.1 * (y - yc);
}
const normalOf = (f, x, y, up) => { const h = 0.02, a = (f(x + h, y) - f(x - h, y)) / (2 * h), b = (f(x, y + h) - f(x, y - h)) / (2 * h); return unit(up ? [-a, -b, 1] : [a, b, -1]); };
/** Half the width of the crown's pocket at height z: the slot, or the bore where that is wider. */
const pocketY = (z) => Math.max(D.guardIn, Math.sqrt(Math.max(0, BORE * BORE - (z - D.crownZ) ** 2)));
const pocketSlope = (z) => (pocketY(z) > D.guardIn + 1e-6 ? -(z - D.crownZ) / pocketY(z) : 0);

/* ---------------------------------------------------------------- the outline of a quarter */

const angle = (a) => [Math.cos(a), Math.sin(a)];
/** Points round a corner at p between a side facing a0 and one facing a1 (radians), with radius r, on the steel's side. */
function corner(p, a0, a1, r, n) {
  const h = (a1 - a0) / 2, b = angle(a0 + h), k = r / Math.cos(h), c = [p[0] - b[0] * k, p[1] - b[1] * k], out = [];
  for (let i = 0; i <= n; i++) { const m = angle(lerp(a0, a1, i / n)); out.push({ x: c[0] + m[0] * r, y: c[1] + m[1] * r, nx: m[0], ny: m[1] }); }
  return out;
}
/**
 * The outline from the inner corner of the lug's tip round to 3 or 9 o'clock (y 0) or, with the guards, to the bottom of the
 * crown's pocket. Each point: place, outward normal, `e` how wide the soft upper corner is, `w` how far it follows the bore.
 */
function side(guard) {
  const P = [], X = guard ? guardX : lugSide, end = Math.atan2(D.tipOutX - D.lugIn, D.lugTip - D.tipOutY);
  const slope = (y) => (X(y + 0.01) - X(y - 0.01)) / 0.02, facing = (y) => Math.atan2(-slope(y), 1);
  const put = (list, e, tag) => list.forEach((q, i) => P.push({ w: 0, ...q, e: typeof e === 'function' ? e(q, i / Math.max(1, list.length - 1)) : e, l: guard ? lerp(LOW_GUARD, LOW_EDGE, ease(5.4, 7.6, q.y)) : LOW_EDGE, tag }));
  // the tip: a small corner at the inner face, the slanted end, the corner to the flank
  const a = corner([D.lugIn, D.lugTip], Math.PI, end, 0.12, 6), b = corner([D.tipOutX, D.tipOutY], end, facing(23.3), 0.26, 8);
  put(a, 0.1, 'end');
  const A = a[a.length - 1], B = b[0], line = [];
  for (let i = 1; i < 12; i++) line.push({ x: lerp(A.x, B.x, i / 12), y: lerp(A.y, B.y, i / 12), nx: A.nx, ny: A.ny });
  put(line, (q, t) => lerp(0.11, 0.22, t), 'end');
  put(b, 0.24, 'end');
  const at = (y) => { const f = facing(y); return { x: X(y), y, nx: Math.cos(f), ny: Math.sin(f) }; };
  const soft = (q) => lerp(0.24, 0.46, 1 - ease(19.5, 23, q.y)) - (guard ? 0.16 * (1 - ease(5.2, 7.6, q.y)) : 0);
  const run = [], stop = guard ? 5.06 : 0;
  for (let y = b[b.length - 1].y - 0.06; y > stop + 1e-9;) { run.push(at(y)); y -= y > 21.4 ? 0.12 : y > 18 ? 0.22 : y > 8.4 ? 0.36 : guard ? (y > 5.8 ? 0.13 : 0.05) : 0.45; }
  if (!guard) { run.push({ x: X(0), y: 0, nx: 1, ny: 0 }); put(run, soft, 'side'); return P; }
  put(run, soft, 'side');
  // the guard: its corner, the flat outer face, the corner into the pocket, the pocket's wall
  const f = facing(5.1), yc = 5.1 + (D.guardX - X(5.1)) / slope(5.1), r = 0.3, g = corner([D.guardX, yc], f, 0, r, 8);
  put(g.slice(0, -1).filter(q => q.y < run[run.length - 1].y - 0.01), r, 'side');
  const y0 = g[g.length - 1].y, pr = r, y1 = D.guardIn + pr;
  for (let i = 0; i <= 12; i++) P.push({ x: D.guardX, y: lerp(y0, y1, i / 12), nx: 1, ny: 0, w: i / 12, e: pr, l: LOW_GUARD, tag: 'face' });
  for (const q of corner([D.guardX, D.guardIn], 0, -Math.PI / 2, pr, 7).slice(1)) P.push({ ...q, w: 1, e: pr, l: LOW_GUARD, tag: 'face' });
  for (let i = 1; i <= 12; i++) { const x = lerp(D.guardX - pr, POCKET_X - 0.03, i / 12); P.push({ x, y: D.guardIn, nx: 0, ny: -1, w: 1, e: lerp(pr, 0.1, Math.min(1, i / 2)), l: lerp(LOW_GUARD, 0.1, Math.min(1, i / 4)), tag: 'pocket' }); }
  return P;
}

/* ---------------------------------------------------------------- surfaces */

/** Collects surfaces by finish, mirrored into their quarter, each triangle turned to agree with its normals. */
class Steel {
  constructor() { this.lists = {}; }
  add(name, g, sx = 1, sy = 1) {
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array;
    for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * sx); p.setY(i, p.getY(i) * sy); n.setX(i, n.getX(i) * sx); n.setY(i, n.getY(i) * sy); }
    const V = (a, k) => a.array[k], keep = [];
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], u = [0, 1, 2].map(k => V(p, b + k) - V(p, a + k)), v = [0, 1, 2].map(k => V(p, c + k) - V(p, a + k));
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...f) < 1e-7) continue;       // nothing left of it: two points fell together
      const d = [0, 1, 2].reduce((s, k) => s + f[k] * (V(n, a + k) + V(n, b + k) + V(n, c + k)), 0);
      if (d >= 0) keep.push(ix[t], ix[t + 1], ix[t + 2]); else keep.push(ix[t], ix[t + 2], ix[t + 1]);
    }
    g.setIndex(keep);
    (this.lists[name] = this.lists[name] || []).push(g);
  }
  get(name) { return merge(this.lists[name]); }
}

/** A grid of points with their normals: at(i, j) -> [x, y, z, nx, ny, nz, u, v, shade?], u and v in mm. */
function sheet(ni, nj, at, shaded = false) {
  const N = [], S = [];
  const g = gridGeo(ni, nj, (i, j, o) => { const q = at(i, j); o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; N.push(q[3], q[4], q[5]); if (shaded) S.push(q[8], q[8], q[8]); },
    (i, j, o) => { const q = at(i, j); o[0] = q[6] / BRUSH_TILE; o[1] = q[7] / BRUSH_TILE; });
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (shaded) g.setAttribute('color', new THREE.Float32BufferAttribute(S, 3));
  return g;
}

/** A soft corner as a curve from a through the sharp corner k to b: point and normal at t, 0 to 1. ts: the outline's run. */
function bend(a, k, b, t, along, out) {
  const s = 1 - t, p = [0, 1, 2].map(c => a[c] * s * s + 2 * k[c] * s * t + b[c] * t * t), d = [0, 1, 2].map(c => (k[c] - a[c]) * s + (b[c] - k[c]) * t);
  const n = unit([d[1] * along[2] - d[2] * along[1], d[2] * along[0] - d[0] * along[2], d[0] * along[1] - d[1] * along[0]]);
  return [...p, ...(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? n.map(c => -c) : n)];
}

/**
 * The walls along a stretch of outline: a small corner below, the upright wall, the soft corner into the top.
 * Returns the grid's rows so that tops and undersides can start from the very same points.
 */
function skirt(P, guard, nz) {
  const T = (x, y) => topAt(x, y, guard), s = [0];
  for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
  const NL = 3, NT = 6, rows = P.map((q, i) => {
    const yAt = (z) => q.y + q.w * (pocketY(z) - D.guardIn), up = T(q.x, q.y), zt = q.w ? T(q.x, 0) : up, e = q.e, l = q.l;
    const lo = lowAt(q.x, q.y), a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const run = (f) => { const pa = [a.x, a.y + a.w * (pocketY(zt) - D.guardIn)], pb = [b.x, b.y + b.w * (pocketY(zt) - D.guardIn)], d = unit([pb[0] - pa[0], pb[1] - pa[1]]); const h = 0.02; return unit([d[0], d[1], (f(q.x + d[0] * h, q.y + d[1] * h) - f(q.x - d[0] * h, q.y - d[1] * h)) / (2 * h)]); };
    const row = [], wall = (z) => [q.x, yAt(z), z, ...unit([q.nx, q.ny, -q.ny * q.w * pocketSlope(z)])];
    const ix = q.x - q.nx * l, iy = yAt(lo) - q.ny * l, bl = [ix, iy, lowAt(ix, iy)], A = [q.x, yAt(lo + l), lo + l], al = run(lowAt);
    for (let j = 0; j < NL; j++) row.push(bend(bl, [q.x, yAt(lo), lo], A, j / NL, al, [q.nx, q.ny, -1]));
    row[0].splice(3, 3, ...normalOf(lowAt, ix, iy, false));
    for (let j = 0; j <= nz; j++) row.push(wall(lerp(lo + l, zt - e, j / nz)));
    const bx = q.x - q.nx * e, y2 = q.w ? q.y + q.w * (pocketY(T(bx, 0)) - D.guardIn) : q.y, by = y2 - q.ny * e, B = [bx, by, T(bx, by)], at = run(T);
    for (let j = 1; j <= NT; j++) row.push(bend([q.x, yAt(zt - e), zt - e], [q.x, yAt(zt), zt], B, j / NT, at, [q.nx, q.ny, 1]));
    row[row.length - 1].splice(3, 3, ...normalOf(T, bx, by, true));
    return row;
  });
  const along = (i, j) => { const r = rows[i][j]; return [...r, r[2], s[i]]; };        // u upright, v along the outline
  return { rows, s, NL, NT, nz, last: NL + nz + NT, wall0: NL, wall1: NL + nz, along };
}
const part = (S, i0, i1, j0, j1, shade) => sheet(i1 - i0 + 1, j1 - j0 + 1, (i, j) => { const q = S.along(i + i0, j + j0); if (shade) q.push(shade(q)); return q; }, !!shade);

/** The flat of a flank with the hole for the spring bar in it: from the hole's rim out to the edges of the piece it replaces. */
function drilled(S, i0, i1, steel, sx, sy) {
  const { along, wall0, wall1 } = S, sides = [];
  for (let i = i0; i < i1; i++) sides.push(along(i, wall0));
  for (let j = wall0; j < wall1; j++) sides.push(along(i1, j));
  for (let i = i1; i > i0; i--) sides.push(along(i, wall1));
  for (let j = wall1; j > wall0; j--) sides.push(along(i0, j));
  // three points to every step, so that the hole is round
  const ring = sides.flatMap((q, k) => [0, 1, 2].map(m => q.map((c, x) => lerp(c, sides[(k + 1) % sides.length][x], m / 3))));
  // where the outline is at a distance v along it
  const at = (v) => { let i = i0; while (i < i1 - 1 && S.s[i + 1] < v) i++; const t = (v - S.s[i]) / (S.s[i + 1] - S.s[i]), a = S.rows[i][wall0], b = S.rows[i + 1][wall0]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), ...unit([lerp(a[3], b[3], t), lerp(a[4], b[4], t)])]; };
  let vc = S.s[i0]; while (at(vc)[1] > D.barY) vc += 0.005;
  const c = at(vc), n = ring.length, R = D.barR, dir = ring.map(q => { const a = q[2] - D.barZ, b = q[7] - vc, l = Math.hypot(a, b); return [a / l, b / l, l]; });
  const put = (k, r, deep) => { const [a, b] = dir[k], v = vc + b * r, q = at(v), z = D.barZ + a * r; return [q[0] - c[2] * deep, q[1] - c[3] * deep, z, q[2], q[3], 0, z, v]; };
  steel.add('flank', sheet(n + 1, 5, (k, j) => { k %= n; if (j === 4) return ring[k]; return put(k, lerp(R + 0.05, dir[k][2], j / 4 * (j / 4)), 0); }), sx, sy);
  // the edge turned over, the bore going dark, and what stands in it: the bar's end
  steel.add('shaded', sheet(n + 1, 8, (k, j) => {
    k %= n; const t = Math.min(1, j / 3), [a, b] = dir[k], q = put(k, R + 0.05 * (1 - Math.sin(t * Math.PI / 2)), 0.05 * (1 - Math.cos(t * Math.PI / 2)) + (j > 3 ? (j - 3) * 0.3 : 0));
    const inw = [-b * c[3], b * c[2], -a], m = unit([lerp(c[2], inw[0], t), lerp(c[3], inw[1], t), lerp(0, inw[2], t)]);
    q.splice(3, 3, ...m); q.push([1, 0.9, 0.55, 0.2, 0.07, 0.03, 0.02, 0.02][j]); return q;
  }, true), sx, sy);
  const pin = lathe([[...arc(0, 0, 0.3, 0, Math.PI / 2, 5)], [[0.3, -0.8], [0.3, 0]]], { segs: 20 }), turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(-c[3], c[2], 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(c[2], c[3], 0));
  pin.applyMatrix4(turn); pin.translate(c[0] - c[2] * 0.75, c[1] - c[3] * 0.75, D.barZ);
  steel.add('pins', pin, sx, sy);
  const floor = new THREE.CircleGeometry(R + 0.02, 24); floor.applyMatrix4(turn); floor.translate(c[0] - c[2] * 1.2, c[1] - c[3] * 1.2, D.barZ);
  steel.add('deep', floor, sx, sy);
}

/** One quarter of the case. */
function quarter(steel, sx, sy, guard) {
  const all = side(guard), cut = guard ? all.findIndex(q => q.tag === 'face') : all.length - 1;
  const T = (x, y) => topAt(x, y, guard), add = (name, g) => steel.add(name, g, sx, sy);
  const S = skirt(all.slice(0, cut + 1), guard, 6), tip = S.rows.findIndex((r, i) => i && all[i].tag === 'side');
  const h0 = S.rows.findIndex(r => r[S.wall0][1] < D.barY + 0.95), h1 = S.rows.findIndex(r => r[S.wall0][1] < D.barY - 0.95), n = cut;
  // the slanted end; the flank, one surface from the tip on, the piece with the drilled hole set into it; the soft corners
  add('blast', part(S, 0, tip, 0, S.wall1));
  add('flank', part(S, tip, n, 0, S.wall0));
  add('flank', part(S, tip, h0, S.wall0, S.wall1)); add('flank', part(S, h1, n, S.wall0, S.wall1));
  drilled(S, h0, h1, steel, sx, sy);
  add('blast', part(S, 0, n, S.wall1, S.last));
  // the top, straight across from the soft corner to the lug's inner edge or in under the bezel
  const E = 0.12, limit = (y) => { const c = Math.sqrt(Math.max(0, FOOT * FOOT - y * y)), g = Math.sqrt(Math.max(0, 18.55 ** 2 - y * y)); return Math.max(D.lugIn + E, guard ? lerp(g, c, ease(7.6, 9, y)) : c); };
  const flat = (f, B, xi, up) => (i, j) => { const b = B(i), x = lerp(b[0], Math.min(b[0], xi(b[1])), j / 6), y = b[1]; return [x, y, f(x, y), ...normalOf(f, x, y, up), x, y]; };
  add('blast', sheet(n + 1, 7, flat(T, i => S.rows[i][S.last], limit, true)));
  add('blast', sheet(n + 1, 7, flat(lowAt, i => S.rows[i][0], y => Math.max(D.lugIn + 0.08, Math.sqrt(Math.max(0, UNDER * UNDER - y * y))), false)));
  // the lug's inner face, flat, with a fine soft edge above and below, from the tip to inside the round body
  const ys = S.rows.map(r => r[S.last][1]).filter((y, i, a) => y > 15.9 && (!i || y < a[i - 1] - 1e-4)); ys.unshift(S.rows[0][S.wall0][1]);
  const x0 = D.lugIn;
  add('blast', sheet(ys.length, 13, (i, j) => {
    const y = ys[i], zt = T(x0, y), zb = lowAt(x0, y), l = 0.08, run = (f) => unit([0, 1, (f(x0, y + 0.01) - f(x0, y - 0.01)) / 0.02]);
    if (j <= 5) return [...bend([x0 + E, y, T(x0 + E, y)], [x0, y, zt], [x0, y, zt - E], j / 5, run(T), [-1, 0, 1]), y, zt - j * 0.03];
    if (j >= 10) return [...bend([x0, y, zb + l], [x0, y, zb], [x0 + l, y, lowAt(x0 + l, y)], (j - 9) / 3, run(lowAt), [-1, 0, -1]), y, zb];
    const z = lerp(zt - E, zb + l, (j - 5) / 4); return [x0, y, z, -1, 0, 0, y, z];
  }));
  // the round body between the lugs, with a small hollow corner where it meets the lug
  const R = D.flankR, r = 0.4, cx = x0 - r, cy = Math.sqrt((R + r) ** 2 - cx * cx), a1 = Math.atan2(cy, cx), W = [];
  for (let i = 0; i <= 8; i++) { const [a, b] = angle(lerp(Math.PI, a1, i / 8)); W.push([cx - a * r, cy - b * r, a, b, lerp(T(x0, cy), D.flankTop, i / 8)]); }
  for (let i = 1; i <= 26; i++) { const [a, b] = angle(lerp(a1, Math.PI / 2, i / 26)); W.push([a * R, b * R, a, b, D.flankTop]); }
  const zl = 0;
  add('flank', sheet(W.length, 11, (i, j) => {
    const [x, y, a, b, zt] = W[i], eb = lerp(0.03, 0.3, Math.min(1, i / 8)), v = Math.atan2(x, y) * R, l = LOW_EDGE;
    if (j < 3) return [...bend([x - a * l, y - b * l, zl], [x, y, zl], [x, y, zl + l], j / 3, [-b, a, 0], [a, b, -1]), zl, v];
    if (j < 5) { const z = lerp(zl + l, zt - eb, j - 3); return [x, y, z, a, b, 0, z, v]; }
    if (j < 10) return [...bend([x, y, zt - eb], [x, y, zt], [x - a * eb, y - b * eb, zt], (j - 4) / 5, [-b, a, 0], [a, b, 1]), zt - eb + (j - 4) * 0.09, v];
    const q = [x - a * eb, y - b * eb], k = Math.min(1, FOOT / Math.hypot(q[0], q[1])), p = i < 8 ? [q[0], Math.sqrt(FOOT * FOOT - q[0] * q[0])] : [q[0] * k, q[1] * k]; return [...p, zt, 0, 0, 1, zt + 0.5, v];
  }));
  // closes the corner between that wall, the lug and the bezel's foot
  add('blast', sheet(8, 6, (i, j) => { const x = lerp(9.3, 11.4, i / 7), y = lerp(15.4, x < x0 + 0.1 ? 16.95 : 17.2, j / 5), z = Math.min(D.flankTop, T(Math.max(x, x0 + E), y)) - 0.03; return [x, y, z, 0, 0, 1, x, y]; }));
  if (!guard) return;

  // the guard's outer face, turning into the pocket
  const G = skirt(all.slice(cut), guard, 30), m = G.rows.length - 1, k = all.slice(cut).findIndex(q => q.tag === 'pocket');
  add('blast', part(G, 0, k, 0, G.last));
  add('shaded', part(G, k, m, 0, G.last, q => clamp(lerp(0.1, 0.85, (q[0] - 20.6) / 1.2), 0.1, 0.85) + (q[2] > 5 ? 0.3 : 0)));
  // the sloping roof and the underside of the guard, between its outer corner and the pocket
  const f0 = all.slice(cut).filter(q => q.tag === 'face' && q.nx === 1).length - 1, y0 = G.rows[0][G.last][1], xs = [];
  for (let i = f0; i <= m; i++) xs.push([G.rows[i][G.last], G.rows[i][0]]);
  const deck = (f, up, c) => sheet(xs.length + 3, f0 + 1, (i, j) => {
    const q = xs[Math.min(i, xs.length - 1)][c], y = lerp(c ? G.rows[0][0][1] : y0, q[1], j / f0), x = i < xs.length ? q[0] : lerp(q[0], up ? 18.4 : Math.sqrt(UNDER * UNDER - y * y), (i - xs.length + 1) / 3);
    return [x, y, f(x, y), ...normalOf(f, x, y, up), x, y];
  });
  add('blast', deck(T, true, 0)); add('blast', deck(lowAt, false, 1));
  // the pocket's floor, a flat cut in the round flank: in the crown's shadow but for a strip above it
  const dusk = (z) => clamp(lerp(0.12, 0.95, (z - 4.7) / 1.0), 0.12, 0.95);
  add('shaded', sheet(2, 9, (i, j) => { const z = lerp(0, 5.0, j / 8); return [POCKET_X, i * (BORE + 0.15), z, 1, 0, 0, z, i * 3.6, dusk(z)]; }, true));
  add('shaded', sheet(2, 5, (i, j) => { const z = lerp(5.0, POCKET_TOP - 0.06, j / 4); return [POCKET_X, i * (D.guardIn + 0.02), z, 1, 0, 0, z, i * 2.6, dusk(z)]; }, true));
  add('shaded', sheet(2, 10, (i, j) => { const x = POCKET_X - [0, 0.02, 0.06, 0.2, 0.35, 0.5, 0.7, 0.9, 1.1, 1.4][j], n = j ? normalOf(T, x, 0, true) : [1, 0, 0], z = j ? T(x, 0) - (j === 1 ? 0.02 : 0) : POCKET_TOP - 0.06; return [x, i * (D.guardIn + (j ? 0.13 : 0.02)), z - (j > 1 ? 0.004 : 0), ...(j === 1 ? unit([1, 0, 0.8]) : n), x, i * 2.6, 0.95]; }, true));
  add('shaded', sheet(2, 2, (i, j) => [lerp(18.4, POCKET_X, i), D.guardIn + 0.02, lerp(4.9, T(lerp(18.4, POCKET_X, i), 0), j), 0, 1, 0, i, j, 0.8], true));
  add('shaded', sheet(2, 2, (i, j) => [lerp(19.2, POCKET_X, i), lerp(0, BORE + 0.15, j), 0.005, 0, 0, -1, i, j * 2.6, 0.7], true));
}

/** The ring under the flank: a hollow in the flank's shadow, down to the back's seat. */
function ring() {
  const z = RING_Z, r = RING_R, hollow = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 * i / 10; hollow.push([19.86 - (19.86 - r) * Math.cos(a), z + 0.12 + (0.12 - z - 0.06) * (1 - Math.cos(a)) * 0.35 + (0.12 - z - 0.06) * 0.65 * Math.sin(a)]); }
  return lathe([[[17.0, z], [r - 0.08, z]], [[r - 0.08, z], [r - 0.02, z + 0.03], [r, z + 0.12]], hollow, [[19.86, hollow[10][1]], [19.86, 0.4]]], { segs: 300, shade: (q, h) => (q < r - 0.05 ? 0.12 : clamp(lerp(0.42, 0.72, (h - z) / 1.1), 0.42, 0.72)) });
}

/* ---------------------------------------------------------------- the crown */

/** The serif D, height 1, its middle at 0, 0: the emblem's letter (the third and fourth outlines of DRAWN.emblem) drawn clean. */
export function letterD(steps = 14) {
  const C = (a, b, c, d) => { const o = []; for (let i = 0; i < steps; i++) { const t = i / steps, s = 1 - t; o.push([0, 1].map(k => a[k] * s * s * s + 3 * b[k] * s * s * t + 3 * c[k] * s * t * t + d[k] * t * t * t)); } return o; };
  const lower = (list) => list.map(p => [p[0], -p[1]]).reverse(), small = (a, b, c, d) => C(a, b, c, d).filter((_, i) => i % 3 === 0);
  // each outline's upper half, from the left round to the right, and the same again below
  const serif = [[-0.376, 0], [-0.376, 0.33], ...small([-0.376, 0.345], [-0.376, 0.385], [-0.41, 0.39], [-0.47, 0.41]), ...small([-0.47, 0.41], [-0.515, 0.43], [-0.505, 0.5], [-0.44, 0.5])];
  const up = [...serif, [-0.44, 0.5], ...C([0.02, 0.5], [0.33, 0.5], [0.512, 0.3], [0.512, 0])], eye = [[-0.165, 0], [-0.165, 0.29], ...small([-0.165, 0.3], [-0.165, 0.36], [-0.14, 0.38], [-0.09, 0.38]), ...C([-0.09, 0.38], [0.14, 0.38], [0.277, 0.22], [0.277, 0])];
  return { outer: [...up, [0.512, 0], ...lower(up).slice(0, -1)], eye: [...eye, [0.277, 0], ...lower(eye).slice(0, -1)] };
}

function crown() {
  const zc = D.crownZ, r1 = D.crownR, x0 = CROWN_IN, B = r1 - FLAT_R, A = FLAT_X - ROUND_X, parts = [];
  const set = (x, r, th, nx, nr, nt, u, v) => { const c = Math.cos(th), s = Math.sin(th); return [x, r * s, zc + r * c, ...unit([nx, nr * s + nt * c, nr * c - nt * s]), u, v]; };
  // the round section of a tooth: a straight flank from a valley up to a narrow flat ridge, and down again; a valley at the top
  const step = TAU / TEETH, land = 0.03 / r1, cols = [];
  const v = [VALLEY, 0], q = [r1 * Math.cos(step / 2 - land), r1 * Math.sin(step / 2 - land)], nf = unit([v[1] - q[1], q[0] - v[0]]).map(c => -c);
  for (let i = 0; i <= 5; i++) { const t = 1 - (1 - i / 5) ** 2, p = [lerp(v[0], q[0], t), lerp(v[1], q[1], t)]; cols.push([Math.atan2(p[1], p[0]), Math.hypot(...p)]); }
  const inX = (r) => x0 + 0.02 + (r - VALLEY) * 0.76, outA = (r) => Math.asin(clamp((r - FLAT_R) / B, 0, 1));
  const dome = (r) => D.crownOut - (D.crownOut - FLAT_X) * (r / FLAT_R) ** 2, ring = [];
  for (let t = 0; t < TEETH; t++) for (const w of [1, -1]) {
    const c0 = t * step + (w < 0 ? step : 0);
    // a flank of the tooth, cut off by the bevel behind and the rounding in front
    parts.push(sheet(6, 5, (i, j) => { const [a, r] = cols[i], th = c0 + w * a, x = lerp(inX(r), ROUND_X + A * Math.cos(outA(r)), j / 4), n = [nf[0] * Math.cos(c0) - w * nf[1] * Math.sin(c0), nf[0] * Math.sin(c0) + w * nf[1] * Math.cos(c0)]; return [x, r * Math.sin(th), zc + r * Math.cos(th), 0, n[1], n[0], x, th * r1]; }));
    const list = cols.map(([a, r]) => [c0 + w * a, r]); if (w < 0) list.reverse(); ring.push(...list);
  }
  // ridges
  for (let t = 0; t < TEETH; t++) parts.push(sheet(2, 2, (i, j) => { const th = (t + 0.5) * step + (i - 0.5) * 2 * land; return set(j ? ROUND_X : inX(r1), r1, th, 0, 1, 0, j * 3, th * r1); }));
  ring.push([TAU, VALLEY]);
  // the rounding at the outer end and the slightly domed face; its points begin where each part of a tooth ends
  parts.push(sheet(ring.length, 14, (i, j) => {
    const [th, r] = ring[i];
    if (j <= 9) { const a = outA(r) * (1 - j / 9), rr = FLAT_R + B * Math.sin(a), lean = 0.107 * (j / 9); return set(ROUND_X + A * Math.cos(a), rr, th, Math.cos(a) / A, Math.sin(a) / B + lean, 0, rr * Math.sin(th), rr * Math.cos(th)); }
    const rr = FLAT_R * (1 - (j - 9) / 4); return set(dome(rr), rr, th, 1, 2 * (D.crownOut - FLAT_X) * rr / FLAT_R ** 2, 0, rr * Math.sin(th), rr * Math.cos(th));
  }));
  // the bevel at the inner end, the inner face and the collar of the stem running into the case
  parts.push(sheet(ring.length, 2, (i, j) => { const [th, r] = ring[i], rr = j ? VALLEY - 0.03 : r; return set(inX(rr), rr, th, -1, 0.76, 0, rr, th * r1); }));
  const back = lathe([[[2.7, 0], [VALLEY - 0.03, 0]], [[2.75, 0.4], [2.75, 0]]].map(l => l.map(([r, h]) => [r, -h])), { segs: 66 });
  { const p = back.attributes.position, n = back.attributes.normal; for (let i = 0; i < p.count; i++) { const [x, y, z, a, b, c] = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)]; p.setXYZ(i, inX(VALLEY - 0.03) + z, x, zc + y); n.setXYZ(i, z > -0.001 && Math.abs(c) > 0.5 ? -1 : 0, a, b); } }
  parts.push(back);
  // the D: raised, its edge a narrow slope; its top toward the dial and its bowl toward 12
  const L = letterD(), H = 0.12, w = 0.06, k = D_TALL;
  const lift = (p, h) => [dome(Math.hypot(...p)) + h, p[0], zc + p[1]];
  const shift = (poly, d) => poly.map((p, i) => { const n = poly.length, a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], t = unit([b[0] - a[0], b[1] - a[1]]); return [p[0] - t[1] * d, p[1] + t[0] * d]; });
  const outer = L.outer.map(p => p.map(c => c * k)), eye = L.eye.map(p => [(0.059 + (p[0] - 0.056) * 0.82) * k, p[1] * k]);        // both run clockwise
  const slope = (poly, sign) => {
    const n = poly.length, lines = [shift(poly, sign * w), shift(poly, sign * w * 0.35), poly], hs = [-0.015, H * 0.8, H];
    parts.push(sheet(n + 1, 3, (i, j) => { i %= n; const a = lines[0][i], b = lines[2][i], o = unit([a[0] - b[0], a[1] - b[1]]), up = [0.35, 0.75, 1][j], q = lines[j][i]; return [...lift(q, hs[j]), ...unit([up, o[0] * (1.1 - up), o[1] * (1.1 - up)]), i * 0.08, j * 0.1]; }));
  };
  slope(outer, 1); slope(eye, -1);
  const V = (l) => l.map(p => new THREE.Vector2(...p)), all = [...outer, ...eye], faces = THREE.ShapeUtils.triangulateShape(V(outer), [V(eye)]), g = new THREE.BufferGeometry();
  // the top face lies on the dome: one more point in the middle of long edges is not needed, it sags by less than 0.03
  g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap(p => lift(p, H)), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(all.flatMap(p => unit([1, 0.047 * p[0], 0.047 * p[1]])), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(all.flatMap(p => p.map(c => c / BRUSH_TILE)), 2));
  g.setIndex(faces.flat()); parts.push(g);
  return parts;
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group(), steel = new Steel();
  group.name = 'case';
  for (const sy of [1, -1]) { quarter(steel, 1, sy, true); quarter(steel, -1, sy, false); }
  steel.add('shaded', ring());
  for (const g of crown()) steel.add('crown', g);
  // the gap at the bezel's foot: a dark floor and a dark wall behind it
  steel.add('seam', lathe([[[FOOT + 0.02, D.flankTop - 0.05], [18.0, D.flankTop - 0.05]], [[18.55, D.flankTop - 0.3], [18.55, D.bezelZ0 + 0.15]]], { segs: 200 }));
  // the inner side of each hole, behind the bracelet
  for (const sx of [1, -1]) for (const sy of [1, -1]) { const d = new THREE.CircleGeometry(D.barR, 24); d.rotateY(-Math.PI / 2); d.translate(D.lugIn - 0.012, D.barY, D.barZ); steel.add('deep', d, sx, sy); }
  group.add(mesh(steel.get('flank'), F.flank, 'flanks'), mesh(steel.get('blast'), F.blast, 'lugs and guards'), mesh(steel.get('shaded'), F.blastAO, 'case in shade', false),
    mesh(steel.get('crown'), F.blast, 'crown'), mesh(steel.get('seam'), F.seam, 'bezel gap', false), mesh(steel.get('pins'), F.shade, 'spring bar ends', false), mesh(steel.get('deep'), F.deep, 'lug holes', false));
  let triangles = 0; group.traverse(o => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.case = { triangles, teeth: TEETH };
  return { group };
}
