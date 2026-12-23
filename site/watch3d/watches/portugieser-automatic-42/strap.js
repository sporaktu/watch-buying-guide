// The alligator strap: both pieces and their two keepers. Where it runs, how wide and thick it is and where the holes and keepers sit
// are band.js's (solveStrap); the clasp is clasp.js's and the spring bars are case.js's.
//
// How a piece is made. Its leather is one skin that follows a path p (mm): from the wrist side of the spring bar, round the bar, along the
// outer face (p = 0 is over the bar, so p is the distance along the piece there) and, on the short piece, round the clasp's hinge bar and
// back along the wrist side. rail(p) gives the skin's margin line at p; the padding, the soft roll of the border and the rounded edge are
// added on top as a function of the distance from the outline (skinPoint). The other surfaces hang on the same lines:
//   edges    the painted side walls, all the way round the tip, and the walls of the holes
//   lining   the wrist side, a layer of its own that lies over the turned-in leather by the bar
//   thread   one round stitch after another, half sunk in its groove
// The hide is drawn as numbers, not on a 2D canvas: scales (layBelly) give a signed distance to the nearest scale's edge at every point,
// and height, colour, roughness and shade all follow from that. The broad part of the height also moves the skin's own points, so the
// outline shows it; the vertex normals stay those of the smooth padded surface, as the normal map holds the whole relief.
import * as THREE from '../../vendor/three.module.js';
import { merge, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { STRAP, solveStrap } from './band.js';
import { LOOK } from './finish.js';
import { kept } from '../../kit/kept.js';

// NOT IN DIMS: the figures below are this file's own, mm. [R] read off a named picture, [E] estimate.
const TIP = 15;              // [R] the tail narrows over this length (wa-side-profile-wrist.jpg), not over band.js's 8
const TIP_HALF = 5.6;        // [R] half the tail's width where its sides would meet its end...
const TIP_R = 2.5;           // [R] ...were the corners not rounded by this
const STITCH_IN = 1.85;      // [R] the stitches' distance from the edge: 1.5 to 1.9 on the maker's front
const STITCH_FROM = 2.4;     // [R] the rows start this far from the spring bar, level with the lugs' tips
const STITCH_PITCH = 2.3;    // [R] 40 px at 17.5 px/mm on SJX's back, 2.35 on wa-side-profile-wrist.jpg
const STITCH_LEN = 1.95;     // [R] nearly touching
const THREAD_W = 0.36, THREAD_H = 0.28;   // [R] half the thread's width; [E] half its height
const STITCH_SLANT = 0.17;   // [R] radians, the same way on both sides
const GROOVE_W = 0.52, GROOVE_D = 0.34;   // [E] the groove: half its width, and its depth
const PAD_FROM = 2.25, PAD_OVER = 1.7;    // [R] the padding rises from just inside the groove over this width
const PAD_TOP = 0.62;        // [E] share of the padding on the outer face. With CROWN the plateau stands up to 1.4 over the border; the maker's
                             // front measures 0.6 to 0.75, and it is taken higher here on purpose, for a fuller loaf
const CROWN = 0.22;          // [E] and the plateau itself is arched by this
const PAD_IN = 4.5;          // [E] by the bar the strap is flat across; the padding comes up over this length
const ROLL = 0.1;            // [R] the border between groove and edge is slightly rounded
const EDGE_TOP = 0.65, EDGE_UNDER = 0.45; // [R] radius of the outer edge; [E] of the wrist side's
const LINING_AT = 2.7;       // [R] the lining begins this far from the bar, y 25.9 on the maker's back, over the turned-in leather...
const LINING_STEP = 0.2;     // [E] ...and stands this much over it
const FOLD_A = 35 * Math.PI / 180, FOLD_RAMP = 4.2, TAIL = 5.4;   // [E] the short piece's fold round the clasp's hinge bar, and its tail
const KEEPER_AIR = 0.13, KEEPER_UNDER = 0.7;   // [E] a keeper is thinner where it lies under the strap
const HOLE_DISH = 0.1, HOLE_RIM = 0.45;        // [R] the leather is drawn in round each hole
const STEP = 0.56;           // between stations along a piece

// The maps: one atlas, 4096 by 3072 for the normals and half that for colour, roughness and shade.
const AW = 4096, AH = 3072;

const { PI, abs, cos, exp, floor, hypot, max, min, sin, sqrt } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => a + (b - a) * t;
/** The smaller of two distances, rounded where they are within k of each other. */
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
const hash = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Smooth noise, 0..1, the same on every load; it repeats every w by h (powers of two, 64 at most). */
function makeNoise(seed) {
  const r = rng(seed), g = Float32Array.from({ length: 4096 }, () => r());
  return (x, y, w = 64, h = 64) => {
    const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = xi & (w - 1), x1 = (xi + 1) & (w - 1), y0 = (yi & (h - 1)) << 6, y1 = ((yi + 1) & (h - 1)) << 6;
    return (g[y0 + x0] * (1 - u) + g[y0 + x1] * u) * (1 - v) + (g[y1 + x0] * (1 - u) + g[y1 + x1] * u) * v;
  };
}

// ---- surfaces ------------------------------------------------------------------------------------------------------------------------

/** A sheet of ni by nj points. put(i, j, P, N, U) fills in the point, its unit normal and its texture place; the triangles face the normals' way. */
function sheet(ni, nj, put) {
  const pos = new Float32Array(ni * nj * 3), nor = new Float32Array(ni * nj * 3), uv = new Float32Array(ni * nj * 2);
  const P = [0, 0, 0], N = [0, 0, 0], U = [0, 0];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const k = i * nj + j; put(i, j, P, N, U); pos.set(P, k * 3); nor.set(N, k * 3); uv.set(U, k * 2); }
  let agree = 0;
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = (i * nj + j) * 3, b = a + nj * 3, c = a + 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    agree += (uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2];
  }
  const idx = [];
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj, c = b + 1, d = a + 1;
    if (agree < 0) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** How far a rounded edge of radius r has fallen at a distance e from the outline. */
const roundOff = (e, r) => { if (e >= r) return 0; const d = r - max(e, 0); return r - sqrt(max(0, r * r - d * d)); };

/** The padding's shoulder: it rises at once and rolls over on to the plateau. */
const shoulder = (t) => 0.2 * smooth(t) + 0.8 * sin(PI / 2 * clamp(t, 0, 1));

/** How much the plateau is arched over a padding this high. */
const arch = (pad) => min(CROWN, 0.3 * pad);

/** Height of a skin over its margin line at a distance e from the outline. */
const lift = (q, e) => q.pad * shoulder((e - PAD_FROM) / PAD_OVER) + arch(q.pad) * sin(PI / 2 * clamp((e - PAD_FROM) / (q.w - PAD_FROM), 0, 1)) + (q.roll ? q.roll * sin(PI * clamp((e - 0.3) / (STITCH_IN - GROOVE_W - 0.3), 0, 1)) ** 2 : 0) - roundOff(e, q.r);

function skinPoint(q, x, out) {
  const h = lift(q, q.edge(x));
  out[0] = x; out[1] = q.y + q.dy * h; out[2] = q.z + q.dz * h;
  return out;
}

const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0], _d = [0, 0, 0];
/** The normal of the smooth skin at x, from its rails a little before and after. */
function skinNormal(q, before, after, x, out) {
  skinPoint(before, x, _a); skinPoint(after, x, _b); skinPoint(q, x - 0.01, _c); skinPoint(q, x + 0.01, _d);
  const uy = _b[1] - _a[1], uz = _b[2] - _a[2], ux = _b[0] - _a[0], vx = _d[0] - _c[0], vy = _d[1] - _c[1], vz = _d[2] - _c[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = (hypot(nx, ny, nz) || 1) * (ny * q.dy + nz * q.dz < 0 ? -1 : 1);
  out[0] = nx / l; out[1] = ny / l; out[2] = nz / l;
}

// Columns across a skin, as distances from the outline: round the edge (angles), then the border, the groove, the shoulder and the plateau.
const ROUND = [70, 46, 22, 0].map(a => a * PI / 180), COLS = [0.98, 1.34, 1.6, 1.85, 2.1, 2.36, 2.62, 2.95, 3.35, 3.85, 4.5], INNER = 6;
const LIN_COLS = [0.95, 1.4, 1.85, 2.3, 3, 4.2], LIN_INNER = 3;
/** Distances from the outline to the centre line, w away, for an edge of radius r. */
function columns(w, r, lining) {
  const out = lining ? [r] : ROUND.map(a => r * (1 - sin(a))), list = lining ? LIN_COLS : COLS, n = lining ? LIN_INNER : INNER, k = min(1, (w - 2.42) / 5);
  for (const e of list) out.push(e <= 2.42 ? e : 2.42 + (e - 2.42) * k);
  const from = out[out.length - 1];
  for (let i = 1; i <= n; i++) out.push(from + (w - from) * i / n);
  return out;
}

// ---- the two pieces as numbers -------------------------------------------------------------------------------------------------------

/** The long piece's tip: its outline from the start of the taper on the +x side round to the -x side, as { s, x, ns, nx } with the outward
 *  normal in the leather's own plane, and the distance of a point from it. */
function tipOf(from, half, end) {
  const side = (t) => { const d = (half - TIP_HALF) * 1.25; return { s: from + TIP * t, x: half - d * t * t / (t + 0.25), dx: -d * (t * t + 0.5 * t) / (t + 0.25) ** 2 / TIP }; };
  const at = (t) => { const q = side(t), l = hypot(1, q.dx); return { s: q.s, x: q.x, ns: -q.dx / l, nx: 1 / l }; };
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, q = at(m); if (q.s - q.ns * TIP_R < end - TIP_R) lo = m; else hi = m; }
  const last = at(lo), ks = end - TIP_R, kx = last.x - last.nx * TIP_R, a0 = Math.atan2(last.ns, last.nx), half_ = [];
  for (let i = 0; i <= 26; i++) half_.push(at(lo * i / 26));
  for (let i = 1; i <= 8; i++) { const a = a0 + (PI / 2 - a0) * i / 8; half_.push({ s: ks + TIP_R * sin(a), x: kx + TIP_R * cos(a), ns: sin(a), nx: cos(a) }); }
  for (let i = 1; i <= 4; i++) half_.push({ s: end, x: kx * (1 - i / 4), ns: 1, nx: 0 });
  const line = [...half_, ...half_.slice(0, -1).reverse().map(q => ({ ...q, x: -q.x, nx: -q.nx }))];
  const far = { s: from - 6, x: half };
  const pts = [far, ...half_];
  const edge = (s, x) => {
    const X = abs(x); let best = Infinity, inside = true;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], us = b.s - a.s, ux = b.x - a.x, l2 = us * us + ux * ux, t = clamp(((s - a.s) * us + (X - a.x) * ux) / l2, 0, 1);
      const ds = s - a.s - us * t, dx = X - a.x - ux * t, d = ds * ds + dx * dx;
      if (d < best) { best = d; inside = us * dx - ux * ds <= 0; }
    }
    return inside ? sqrt(best) : 0;
  };
  return { from, line, edge };
}

/**
 * A piece: rail(p) along its leather, wrist(s) along its lining, sides(q) for the two corners of its edge.
 *   o: { frame(s), width(s), thick(s), fold: { u, r } or null, end, tip or null }
 */
function makePiece(o) {
  const R0 = o.thick(0) / 2, half = (s) => o.width(s) / 2, turn = PI * R0, f0 = o.frame(0);
  // The margins stay thin and nearly even; what the strap is thicker than that is padding, more of it on the outer face.
  const margin = (t) => 1.6 + 0.42 * max(0, t - 2.1);
  const fade = (s) => smooth(s / PAD_IN) * (o.fold ? 1 - smooth((s - (o.fold.u - FOLD_RAMP - 2.5)) / 3) : 1);
  const pad = (s) => max(0, o.thick(s) - margin(o.thick(s))) * fade(s);
  const F = o.fold, uJoin = F ? F.u - F.r * sin(FOLD_A) : Infinity, uTail = F ? F.u - TAIL : Infinity, uRamp = F ? F.u - FOLD_RAMP : Infinity;
  const rise = F ? F.r * cos(FOLD_A) - o.thick(F.u) / 2 : 0;
  const curve = (u, from) => { if (!F || u <= from) return 0; const q = clamp((u - from) / (uJoin - from), 0, 1); return rise * Math.pow(q, Math.tan(FOLD_A) * (uJoin - from) / rise); };
  const foldEnd = F ? uJoin + F.r * (PI + 2 * FOLD_A) : Infinity;
  // The lining's first quarter millimetre is its own rounded edge, and so is the end of the folded leather's tail.
  const lip = (d, h) => h * sqrt(max(0, 1 - (1 - clamp(d / 0.25, 0, 1)) ** 2));
  const topOff = (s) => o.thick(s) / 2 - PAD_TOP * pad(s) - arch(PAD_TOP * pad(s)) + curve(s, uRamp);
  const under = (s) => o.thick(s) / 2 - (1 - PAD_TOP) * pad(s) - arch((1 - PAD_TOP) * pad(s)) + curve(s, uTail);
  const turned = (s) => under(s) - LINING_STEP * smooth(s / 1.5);
  const tail = (s) => under(s) - 0.05 + lip(s - uTail, 0.2) * (1 - smooth((s - uTail - 1) / 2.5));
  const wrist = (s) => (s < LINING_AT ? turned(s) : s > uTail ? tail(s) : under(s) - LINING_STEP + lip(s - LINING_AT, LINING_STEP));
  const line = (s, off, way) => { const f = o.frame(s); return { y: f.y + way * f.ny * off, z: f.z + way * f.nz * off, dy: way * f.ny, dz: way * f.nz, ty: f.ty, tz: f.tz }; };
  const round = (f, r, a, way) => { const c = cos(a), n = sin(a) * way, dy = f.ny * c + f.ty * n, dz = f.nz * c + f.tz * n; return { y: f.y + r * dy, z: f.z + r * dz, dy, dz, ty: f.ty, tz: f.tz }; };
  // The two corners of the edge at a place k along the piece: below 0 round the bar, above uJoin round the hinge bar, where they close on each other.
  const pair = (k) => {
    if (k < 0) return [round(f0, R0, -k / R0, -1), round(f0, R0, PI + k / R0, -1)];
    if (k > uJoin) { const a = (k - uJoin) / F.r - FOLD_A, f = o.frame(F.u); return [round(f, F.r, a, 1), round(f, F.r, PI - a, 1)]; }
    return [line(k, topOff(k), 1), line(k, wrist(k), -1)];
  };
  const kEnd = F ? uJoin + F.r * (PI / 2 + FOLD_A) : o.end;
  const radii = (k) => { const [a, b] = pair(k), g = hypot(a.y - b.y, a.z - b.z); return [min(EDGE_TOP, 0.42 * g), min(EDGE_UNDER, 0.42 * g)]; };
  const finish = (q, s, r, padHere, roll) => {
    const w = half(clamp(s, 0, F ? F.u : o.end));
    q.s = s; q.w = w; q.r = r; q.pad = padHere; q.roll = roll;
    q.edge = o.tip && s > o.tip.from - 3 ? (x) => o.tip.edge(s, x) : (x) => w - abs(x);
    return q;
  };
  const rail = (p) => {
    let q;
    if (p > foldEnd) { const s = uJoin - (p - foldEnd); q = finish(line(s, wrist(s), -1), s, radii(min(s, uJoin))[1], (1 - PAD_TOP) * pad(s), 0); }
    else if (p > uJoin) { const a = (p - uJoin) / F.r - FOLD_A; q = finish(round(o.frame(F.u), F.r, a, 1), F.u, radii(uJoin + F.r * (FOLD_A + (a > PI / 2 ? PI - a : a)))[a > PI / 2 ? 1 : 0], 0, 0); }
    else if (p >= 0) q = finish(line(p, topOff(p), 1), p, radii(p)[0], PAD_TOP * pad(p), ROLL * fade(p));
    else if (p > -turn) { const a = -p / R0; q = finish(round(f0, R0, a, -1), 0, radii(-R0 * (a > PI / 2 ? PI - a : a))[a > PI / 2 ? 1 : 0], 0, 0); }
    else { const s = -turn - p; q = finish(line(s, turned(s), -1), s, radii(s)[1], (1 - PAD_TOP) * pad(s), 0); }
    q.p = p;
    return q;
  };
  const wristRail = (s) => finish(line(s, wrist(s), -1), s, radii(s)[1], (1 - PAD_TOP) * pad(s), 0);
  return { ...o, R0, half, pad, topOff, under, pair, radii, rail, wristRail, kStart: -turn / 2, kEnd, uJoin, uTail, foldEnd,
    p0: -turn - LINING_AT - 0.35, p1: F ? foldEnd + uJoin - uTail : o.end };
}

/** Distances from a to b about `step` apart, both ends included. */
const steps = (a, b, step) => { const n = max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

/** The leather, or the lining, over a run of the piece. where(p, x) gives the texture place, push(p, x) how far the relief moves the point. */
function layRun(pc, list, rail, where, push, lining) {
  const rows = list.map(p => { const q = rail(p), e = 0.03; return { q, a: rail(p - e), b: rail(p + e), c: columns(q.w, q.r, lining) }; });
  const n = rows[0].c.length, uv = [0, 0];
  return sheet(list.length, 2 * n - 1, (i, j, P, N, U) => {
    const { q, a, b, c } = rows[i], left = j < n, e = left ? c[j] : c[2 * n - 2 - j], sgn = left ? -1 : 1, x = sgn * (q.w - e);
    skinPoint(q, x, P); skinNormal(q, a, b, x, N);
    const over = !lining && e < q.r && q.r > 0 ? q.r * (Math.asin(1 - e / q.r) - (1 - e / q.r)) : 0;   // the leather runs on round the edge
    where(q.p ?? q.s, x + sgn * over, uv); U[0] = uv[0]; U[1] = uv[1];
    if (push) { const h = push(q.p, x) * smooth((e - q.r * 0.5) / 0.4); P[1] += q.dy * h; P[2] += q.dz * h; }
  });
}

/** The same over the tip: rows from the outline in to the centre line, so that border, groove and shoulder follow the tip round. */
function layTip(pc, tip, rail, where, push, lining) {
  const uv = [0, 0], at = new Map(), get = (s) => { const k = Math.round(s * 1e5); let q = at.get(k); if (!q) at.set(k, q = rail(s)); return q; };
  const spine = pc.end - 4.7, r = get(tip.from).r, cols = columns(pc.half(tip.from), r, lining), w = pc.half(tip.from);
  return sheet(tip.line.length, cols.length, (i, j, P, N, U) => {
    const o = tip.line[i], cs = min(o.s, spine), far = hypot(o.s - cs, o.x), e = cols[j];
    const d = j === cols.length - 1 ? far : e <= 2.42 ? min(e, far) : 2.42 + (e - 2.42) * (far - 2.42) / (w - 2.42), ls = (cs - o.s) / far, lx = -o.x / far;
    // round the edge the way in is square to the outline, further on towards the middle
    const m = smooth((e - 0.9) / 1.6), s = o.s + mix(-o.ns, ls, m) * d, x = j === cols.length - 1 ? 0 : o.x + mix(-o.nx, lx, m) * d, q = get(s);
    skinPoint(q, x, P); skinNormal(q, get(s - 0.012), get(s + 0.012), x, N);
    const over = !lining && e < r ? r * (Math.asin(1 - e / r) - (1 - e / r)) : 0;
    where(s + o.ns * over, x + o.nx * over, uv); U[0] = uv[0]; U[1] = uv[1];
    if (push) { const h = push(s, x) * smooth((q.edge(x) - r * 0.5) / 0.4); P[1] += q.dy * h; P[2] += q.dz * h; }
  });
}

/** The painted edge along an outline: list of { k, x, nk, nx }, k the place along the piece, (nk, nx) the outward normal in its plane. */
function layEdge(pc, list) {
  const T = [ROUND[0], PI / 2], B = [PI / 2, 45 * PI / 180, 0], n = T.length + 1 + B.length;
  return sheet(list.length, n, (i, j, P, N, U) => {
    const o = list[i], top = j < T.length, mid = j === T.length, a = top ? T[j] : mid ? PI / 2 : B[j - T.length - 1], [rT, rB] = pc.radii(o.k);
    const set = (r, a_, side, out) => {
      const ins = r * (1 - sin(a_)), q = pc.pair(o.k - o.nk * ins)[side], h = -r * (1 - cos(a_));
      out[0] = o.x - o.nx * ins; out[1] = q.y + q.dy * h; out[2] = q.z + q.dz * h;
      return q;
    };
    let q;
    if (mid) { q = set(rT, a, 0, P); set(rB, a, 1, _a); const g = min(0.07, 0.3 * rB); P[0] = (P[0] + _a[0]) / 2 + o.nx * g; P[1] = (P[1] + _a[1]) / 2 + q.ty * o.nk * g; P[2] = (P[2] + _a[2]) / 2 + q.tz * o.nk * g; }
    else q = set(top ? rT : rB, a, top ? 0 : 1, P);
    const c = mid ? 0 : cos(a), s = mid ? 1 : sin(a);
    N[0] = o.nx * s; N[1] = q.dy * c + q.ty * o.nk * s; N[2] = q.dz * c + q.tz * o.nk * s;
    const l = hypot(N[0], N[1], N[2]) || 1; N[0] /= l; N[1] /= l; N[2] /= l;
    U[0] = o.k / 9; U[1] = j / n;
  });
}

// ---- the stitches --------------------------------------------------------------------------------------------------------------------

/** Stitches along a line of points [s, x]: { pts, len } each, slanted a little across the line. */
function stitchesAlong(line) {
  const len = [0];
  for (let k = 1; k < line.length; k++) len.push(len[k - 1] + hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  const total = len[len.length - 1], count = max(1, Math.round((total + STITCH_PITCH - STITCH_LEN) / STITCH_PITCH)), scale = total / (count * STITCH_PITCH - STITCH_PITCH + STITCH_LEN);
  const at = (d) => { let k = 1; while (k < len.length - 1 && len[k] < d) k++; const f = clamp((d - len[k - 1]) / (len[k] - len[k - 1] || 1), 0, 1); return [mix(line[k - 1][0], line[k][0], f), mix(line[k - 1][1], line[k][1], f)]; };
  return Array.from({ length: count }, (_, c) => {
    const d0 = c * STITCH_PITCH * scale, l = STITCH_LEN * scale, a = at(d0), b = at(d0 + l), n = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return Array.from({ length: 7 }, (_, k) => { const q = at(d0 + l * k / 6), w = (k / 6 - 0.5) * STITCH_SLANT * l / n; return [q[0] - (b[1] - a[1]) * w, q[1] + (b[0] - a[0]) * w]; });
  });
}

/** The thread: each stitch a round cord, half sunk in the groove, that dives into the leather at both ends. */
function threadOf(pc, stitches) {
  const AROUND = 8, parts = [], N0 = [0, 0, 0], P0 = [0, 0, 0], P1 = [0, 0, 0];
  for (const pts of stitches) {
    const n = pts.length, rings = pts.map(([s, x], k) => {
      const q = pc.rail(s); skinPoint(q, x, P0); skinNormal(q, pc.rail(s - 0.03), pc.rail(s + 0.03), x, N0);
      const f = k / (n - 1), dive = 1 - smooth(min(f, 1 - f) / 0.24);
      return { c: P0.slice(), n: N0.slice(), low: -0.13 - 0.42 * dive, fat: 1 - 0.35 * dive, d: f * STITCH_LEN };
    });
    rings.forEach((r, k) => {
      const a = rings[max(0, k - 1)].c, b = rings[min(n - 1, k + 1)].c, t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = r.n;
      const c = [m[1] * t[2] - m[2] * t[1], m[2] * t[0] - m[0] * t[2], m[0] * t[1] - m[1] * t[0]], l = hypot(...c) || 1;
      r.x = c.map(v => v / l);
    });
    parts.push(sheet(n, AROUND + 1, (i, j, P, N, U) => {
      const r = rings[i], a = 2 * PI * j / AROUND, w = THREAD_W * r.fat * cos(a), h = r.low + THREAD_H * r.fat * sin(a), nw = THREAD_H * cos(a), nh = THREAD_W * sin(a), l = hypot(nw, nh);
      for (let q = 0; q < 3; q++) { P[q] = r.c[q] + r.x[q] * w + r.n[q] * h; N[q] = (r.x[q] * nw + r.n[q] * nh) / l; }
      U[0] = r.d; U[1] = j / AROUND;
    }));
  }
  return merge(parts);
}

// ---- the hide ------------------------------------------------------------------------------------------------------------------------

/**
 * The belly's scales along a piece from p0 to p1. Two kinds of crease part them: crossways, flat sunk bands of wrinkled skin, each
 * { at, wide }; and between two of those the lengthways splits [x, slant], thin V-shaped cuts. The first rows are laid as the maker's front
 * picture shows them; the rest are drawn by lot. Returns field(p, x, out), with distances in mm:
 *   out.b to the nearest band (negative inside it), out.d to the nearest cut's lip (negative in it), out.e to the scale's edge of either
 *   kind, its corners rounded, out.t the scale's own tone, out.cut how deep its cuts are; and the joints, where a cut meets a band.
 * groove(p) is where the stitches run: the outermost split lies either under them or well inside, never as a sliver beside them.
 */
function layBelly(seed, first, p0, p1, groove) {
  const r = rng(seed), bands = [], rows = [];
  const splitsOf = (prev, p) => {
    // two or three scales between the shoulders, and never the splits of the row before
    const outer = () => groove(p) - (r() < 0.45 ? 0 : 1.1 + 1.2 * r());
    for (let go = 0; go < 40; go++) {
      const list = [[-outer(), 0]], n = r() < 0.72 ? 1 : 2;
      if (n === 1) list.push([-1.9 + 3.8 * r(), 0]); else { const c = -2.6 + r(); list.push([c, 0], [c + 4.6 + r(), 0]); }
      list.push([outer(), 0]);
      for (const s of list.slice(1, -1)) s[1] = (r() - 0.5) * 0.12;
      if (!prev || list.slice(1, -1).every(a => prev.every(b => abs(a[0] - b[0]) > 1.3)) || go === 39) return list;
    }
  };
  for (const f of first) { bands.push({ at: f.at, wide: f.wide }); rows.push(f.splits); }
  while (bands[bands.length - 1].at < p1 + 6) {
    const last = bands[bands.length - 1].at, gap = 7.2 + 2.5 * r();
    bands.push({ at: last + gap, wide: 1.15 + 0.95 * r() }); rows.push(splitsOf(rows[rows.length - 1], last + gap / 2));
  }
  bands.forEach((b, i) => { b.tilt = (r() - 0.5) * 0.07; b.a = 0.14 + 0.24 * r(); b.f = 0.34 + 0.2 * r(); b.h = r() * 6; b.a2 = 0.06 + 0.1 * r(); b.f2 = 0.95 + 0.5 * r(); b.h2 = r() * 6; b.k = 0.7 + 1.2 * r(); b.i = i; });
  rows.forEach((row, i) => { row.h = r() * 6; row.small = i > first.length - 1; });
  const waveA = (b, x) => b.at + b.tilt * x + b.a * sin(b.f * x + b.h) + b.a2 * sin(b.f2 * x + b.h2);
  const wideAt = (b, x) => b.wide * (1 - 0.45 * min(1, (x / 9) ** 2)) * (1 + 0.28 * sin(0.8 * x + b.h * 2));
  const splitAt = (row, k, p, mid) => { const s = row[k]; return s[0] + s[1] * (p - mid) + 0.13 * sin(0.8 * p + row.h + k * 2); };
  const cell = { d: 0, t: 0 };
  // The small round scales at the sides: uneven cells, each round its own middle.
  const pebble = (p, x) => {
    const u = p / 3.0, v = x / 2.7, ci = floor(u), cj = floor(v); let d1 = 9, d2 = 9, who = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const h = (ci + a) * 57 + seed, g = cj + b, du = ci + a + 0.18 + 0.64 * hash(h, g) + (g & 1) * 0.4 - u, dv = g + 0.2 + 0.6 * hash(g, h + 9) - v, d = hypot(du, dv);
      if (d < d1) { d2 = d1; d1 = d; who = hash(h + 3, g); } else if (d < d2) d2 = d;
    }
    cell.d = smin((d2 - d1) * 1.35 - 0.1, (0.66 - d1) * 2.4, 0.7); cell.t = who;   // the second term rounds the corners off
  };
  let hint = 0;
  const field = (p, x, out) => {
    let i = hint;
    while (i > 0 && waveA(bands[i], x) > p) i--;
    while (i < bands.length - 2 && waveA(bands[i + 1], x) <= p) i++;
    hint = i;
    const a = bands[i], b = bands[i + 1], row = rows[i + 1], mid = (a.at + b.at) / 2;
    const d0 = p - waveA(a, x) - wideAt(a, x) / 2, d1 = waveA(b, x) - wideAt(b, x) / 2 - p;
    let l = -99, rr = 99, col = 0;
    for (let k = 0; k < row.length; k++) { const s = splitAt(row, k, p, mid); if (s <= x) { l = s; col = k + 1; } else { rr = s; break; } }
    const ds = min(d0, d1), k = d0 < d1 ? a.k : b.k;
    let d = min(x - l, rr - x) - CUT - 0.09 * exp(-max(0, ds) / 0.5), t = hash(i * 7 + col, seed), cut = 1;
    if (row.small && (col === 0 || col === row.length)) {
      pebble(p, x);
      const w = smooth((min(abs(x - l), abs(x - rr)) - 0.2) / 0.5), e = smin(d, mix(d, max(cell.d, -0.07), w), 0.4);   // they begin beyond the outer split
      cut = 1 - 0.45 * smooth((d - e) / 0.2); d = e; t = mix(t, cell.t, 0.7);
    }
    out.e = smin(ds, d, k); out.b = ds; out.d = d + 0.5 * max(0, -ds); out.t = t; out.cut = cut;   // a cut flares where it meets a band, and closes in it
  };
  // where a lengthways split runs into a crossways crease
  const joints = [];
  rows.forEach((row, i) => { if (!i) return; const a = bands[i - 1], b = bands[i], mid = (a.at + b.at) / 2;
    row.forEach((_, k) => { for (const [e, way] of [[a, 1], [b, -1]]) { let p = e.at; for (let n = 0; n < 4; n++) p = waveA(e, splitAt(row, k, p, mid)) + way * wideAt(e, splitAt(row, k, p, mid)) / 2; const x = splitAt(row, k, p, mid); if (abs(x) < 11) joints.push({ p, x, way, wide: e.wide }); } }); });
  return { field, joints, bands, waveA, wideAt };
}

const CUT = 0.16;   // [R] half the width of a lengthways cut
const TILE = 1024;
/** Two tiles of fine relief, one map pixel to a point: the scales' own grain (short fine wrinkles across the strap, and pores) and the
 *  broken skin of the crossways creases. 0 is flat, 1 deepest. */
function skinTiles() {
  const a = makeNoise(5), b = makeNoise(6), c = makeNoise(7), grain = new Float32Array(TILE * TILE), broken = new Float32Array(TILE * TILE);
  const k = 64 / TILE, line = (n, w) => { const f = 1 - min(1, abs(n - 0.5) / w); return f * f * (3 - 2 * f); };
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    // u runs along the strap (66 points a mm), v across it (44), 16 points to 1: lattices that repeat with the tile
    const u = x * k, v = y * k, i = y * TILE + x;
    const w = 3 * b(u * 2, v * 2), n1 = a(u * 5 + w, v + w * 0.3), n2 = b(u * 9 + 7 + w, v * 3), n3 = c(u * 6, v * 9), n4 = c(u * 2 + 9, v * 2 + 4);
    grain[i] = 0.55 * line(n1, 0.09) * smooth((n4 - 0.3) / 0.35) + 0.25 * line(n2, 0.18) + 0.3 * n3;
    // folds that run across the strap: long ones, shorter ones between them, and the lumps they part
    const bend = 1.6 * b(u * 0.25 + 3, v * 0.25, 16, 16), q1 = a(u * 0.5 + bend, v * 0.125 + 5, 32, 8), q2 = c(u + 1.5 * bend, v * 0.25 + 2, 64, 16), q3 = b(u * 0.5 + bend + 9, v * 0.5, 32, 32);
    broken[i] = clamp(0.62 * line(q1, 0.13) + 0.42 * line(q2, 0.12) * smooth((q3 - 0.35) / 0.3) + 0.5 * (q3 - 0.5) + 0.2 * (q2 - 0.5) + 0.14, 0, 1);
  }
  return { grain, broken };
}

/** Everything that depends only on one of those distances, as tables: from -D0 to D1. */
const D0 = 1.4, D1 = 3.6, DN = 2048, DK = (DN - 1) / (D0 + D1);
const table = (fn) => Float32Array.from({ length: DN }, (_, i) => fn(i / DK - D0));
const RELIEF = {
  // a scale is a low cushion that rolls over at its edge down to the bands' floor
  dome: table(e => (e >= 0 ? -0.07 * exp(-e / 0.28) - 0.1 * exp(-e / 1.2) : -0.17)),
  // a cut is a V below that
  vee: table(d => (d >= 0 ? -0.05 * exp(-d / 0.09) : -0.05 - 0.95 * min(-d, CUT))),
  // a band has a fine line along its edges, clearer in some places than in others, and a wrinkled floor
  line: table(b => exp(-((b / 0.075) ** 2))),
  floor: table(b => smooth((-b + 0.05) / 0.3)),
  // the colour is nearly even: only a cut's very bottom is dark
  dark: table(d => (d >= 0 ? 0.22 * exp(-d / 0.09) : 0.22 + 0.7 * smooth((-d - 0.03) / 0.12))),
  shut: table(d => (d >= 0 ? 0.25 * exp(-d / 0.12) : 0.25 + 0.5 * smooth((-d - 0.03) / 0.12))),
  rough: table(e => (e >= 0 ? 0.36 + 0.14 * exp(-e / 0.3) : 0.5)),
};
const at = (d) => ((clamp(d, -D0, D1) + D0) * DK) | 0;

const LOW = 8;   // points to the mm of the distance field; it is smooth, so it is drawn small and read between its points

/** Paints one strip of the atlas. strip: { row, rows, X, p0, p1, field, press: [{ a, b, half, depth, flat }], holes: [p], fade(p) }: fade gives
 *  how much of the scales' relief and of the cuts is left at p, as the leather is pared flat where it is folded. */
function paint(strip, tiles, maps, tone) {
  const { row, rows, X, p0, p1, mmU, mmV, lw, lh } = strip, H = new Float32Array(AW * rows), G = new Float32Array(AW * rows);
  const field = () => new Float32Array(lw * lh), E = field(), V = field(), B = field(), own = field(), sharp = field();
  const q = { e: 0, d: 0, b: 0, t: 0, cut: 1 }, cloud = makeNoise(31);
  Object.assign(strip, { G, E });
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
    const p = p0 + i / LOW, x = -X + j / LOW, k = j * lw + i;
    strip.field(p, x, q); E[k] = clamp(q.e, -D0, D1); V[k] = clamp(q.d, -D0, D1); B[k] = clamp(q.b, -D0, D1);
    sharp[k] = q.cut * (0.55 + 0.5 * smooth((cloud(p * 0.55 + 20, x * 0.55 + 3) - 0.25) / 0.45));
    own[k] = 0.88 + 0.12 * q.t + 0.18 * (cloud(p * 0.23, x * 0.23) - 0.5) + 0.12 * (cloud(p * 0.9 + 9, x * 0.9) - 0.5);
  }
  // what is pressed in: grooves, wrinkles, the dish round each hole. The deepest counts.
  for (const { a, b, half, depth, flat = 0, half1 = half, depth1 = depth } of strip.press) {
    const x0 = max(0, floor((min(a[0], b[0]) - max(half, half1) - p0) / mmU)), x1 = min(AW - 1, Math.ceil((max(a[0], b[0]) + max(half, half1) - p0) / mmU));
    const y0 = max(0, floor((min(a[1], b[1]) - max(half, half1) + X) / mmV)), y1 = min(rows - 1, Math.ceil((max(a[1], b[1]) + max(half, half1) + X) / mmV));
    const us = b[0] - a[0], ux = b[1] - a[1], l2 = us * us + ux * ux || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s = p0 + (x + 0.5) * mmU - a[0], v = -X + (y + 0.5) * mmV - a[1], t = clamp((s * us + v * ux) / l2, 0, 1), d = hypot(s - us * t, v - ux * t);
      const wide = mix(half, half1, t);
      if (d >= wide) continue;
      const g = mix(depth, depth1, t) * (1 - smooth((d - flat) / (wide - flat))), i = y * AW + x;
      if (g > G[i]) G[i] = g;
    }
  }
  const { grain, broken } = tiles, { dome, vee, line, floor: bed, dark, shut, rough } = RELIEF, kx = mmU * LOW, off = D0 * DK;
  const eR = new Float32Array(lw), vR = new Float32Array(lw), bR = new Float32Array(lw), sR = new Float32Array(lw), oR = new Float32Array(lw);
  const readRow = (y, half) => { const fy = (y + half) * mmV * LOW, iy = min(lh - 2, floor(fy)), v = fy - iy, a = iy * lw, b = a + lw; for (let i = 0; i < lw; i++) { eR[i] = (E[a + i] * (1 - v) + E[b + i] * v) * DK + off; vR[i] = (V[a + i] * (1 - v) + V[b + i] * v) * DK + off; bR[i] = (B[a + i] * (1 - v) + B[b + i] * v) * DK + off; sR[i] = sharp[a + i] * (1 - v) + sharp[b + i] * v; oR[i] = own[a + i] * (1 - v) + own[b + i] * v; } };
  const fades = Array.from({ length: AW }, (_, x) => strip.fade(p0 + (x + 0.5) * mmU)), fd = Float32Array.from(fades, f => f[0]), fv = Float32Array.from(fades, f => f[1]);
  for (let y = 0; y < rows; y++) {
    readRow(y, 0.5);
    const ty = ((y + row) & (TILE - 1)) * TILE;
    for (let x = 0; x < AW; x++) {
      const fx = (x + 0.5) * kx, ix = fx | 0, u = fx - ix, w = 1 - u, e = (eR[ix] * w + eR[ix + 1] * u) | 0, d = (vR[ix] * w + vR[ix + 1] * u) | 0, b = (bR[ix] * w + bR[ix + 1] * u) | 0, s = sR[ix] * w + sR[ix + 1] * u;
      const i = y * AW + x, t = ty + (x & (TILE - 1)), g = G[i], keep = g > 0.12 ? 1 - smooth((g - 0.12) / 0.15) : 1;
      H[i] = ((dome[e] - 0.04 * line[b] * s - 0.07 * bed[b] * broken[t]) * fd[x] + vee[d] * s * fv[x] - (0.006 + 0.004 * bed[b]) * grain[t]) * keep - g;
    }
  }
  // normals, full size. three.js scales a normal map's two slopes by how fast u and v run over the surface, the faster one counting as 1.
  const perU = 1 / (p1 - p0), perV = rows / (2 * X * AH), most = max(perU, perV), sU = -most / perU / (2 * mmU), sV = -most / perV / (2 * mmV), nm = maps.normal;
  for (let y = 0; y < rows; y++) {
    const up = min(rows - 1, y + 1) * AW, dn = max(0, y - 1) * AW, me = y * AW;
    let o = (row + y) * AW * 4;
    for (let x = 0; x < AW; x++, o += 4) {
      const a = (H[me + (x < AW - 1 ? x + 1 : x)] - H[me + (x ? x - 1 : x)]) * sU, b = (H[up + x] - H[dn + x]) * sV, l = 127.5 / sqrt(a * a + b * b + 1);
      nm[o] = 127.5 + a * l; nm[o + 1] = 127.5 + b * l; nm[o + 2] = 127.5 + l; nm[o + 3] = 255;
    }
  }
  // colour, shade (red) and roughness (green), half size
  const { top, deep, srgb } = tone, Q = srgb.length - 1, hw = AW / 2;
  for (let y = 0; y < rows; y += 2) {
    readRow(y, 1);
    let o = ((row + y) / 2 * hw) * 4;
    for (let x = 0; x < AW; x += 2, o += 4) {
      const fx = (x + 1) * kx, ix = fx | 0, u = fx - ix, w = 1 - u, e = (eR[ix] * w + eR[ix + 1] * u) | 0, d = (vR[ix] * w + vR[ix + 1] * u) | 0, b = (bR[ix] * w + bR[ix + 1] * u) | 0, s = min(1, sR[ix] * w + sR[ix + 1] * u), m = oR[ix] * w + oR[ix + 1] * u;
      const g = min(1, G[y * AW + x] * 1.6), t = ((y + row) & (TILE - 1)) * TILE + (x & (TILE - 1)), f = grain[t], fold = bed[b] * broken[t] * fd[x], v = s * fv[x];
      const kd = min(1, max(dark[d] * v, g) + 0.1 * f + 0.22 * fold + 0.25 * line[b] * s * fd[x]);
      for (let c = 0; c < 3; c++) maps.colour[o + c] = srgb[(Q * clamp(mix(top[c] * m, deep[c], kd), 0, 1)) | 0];
      maps.colour[o + 3] = 255;
      maps.surface[o] = 255 * min(1 - shut[d] * v, 1 - 0.6 * g) * (1 - 0.25 * fold); maps.surface[o + 1] = 255 * min(1, 0.27 + max((rough[e] - 0.36) * fd[x], 0.3 * dark[d] * v) + 0.06 * f + 0.1 * fold + 0.25 * g); maps.surface[o + 2] = 0; maps.surface[o + 3] = 255;
    }
  }
  // the holes themselves: nothing is drawn inside the rim
  for (const p of strip.holes || []) {
    const R = STRAP.holeR, reach = R + 0.2, cx = (p - p0) / mmU / 2, cy = (row + X / mmV) / 2, rx = reach / mmU / 2, ry = reach / mmV / 2;
    for (let y = floor(cy - ry); y <= cy + ry; y++) for (let x = max(0, floor(cx - rx)); x <= min(hw - 1, cx + rx); x++) {
      maps.colour[(y * hw + x) * 4 + 3] = 255 * clamp(0.5 + (hypot((x + 0.5 - cx) * 2 * mmU, (y + 0.5 - cy) * 2 * mmV) - R) / 0.1, 0, 1);
    }
  }
}

/** How far the relief moves the skin itself at (p, x): the cushions' roll and what is pressed in; the cuts are left to the normals. */
function pushOf(strip, p, x) {
  const fx = clamp((p - strip.p0) * LOW, 0, strip.lw - 1.01), fy = clamp((x + strip.X) * LOW, 0, strip.lh - 1.01), ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, L = strip.E, k = iy * strip.lw + ix;
  const e = (L[k] * (1 - u) + L[k + 1] * u) * (1 - v) + (L[k + strip.lw] * (1 - u) + L[k + strip.lw + 1] * u) * v;
  const gx = clamp(((p - strip.p0) / strip.mmU) | 0, 0, AW - 1), gy = clamp(((x + strip.X) / strip.mmV) | 0, 0, strip.rows - 1), g = strip.G[gy * AW + gx];
  return 0.75 * RELIEF.dome[at(e)] * strip.fade(p)[0] * (1 - smooth(g / 0.15)) - g;
}

function dataMap(data, w, h, aniso, { srgb = false, repeat = false } = {}) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

// ---- the lining's own maps -----------------------------------------------------------------------------------------------------------

/** IWC as it is pressed into the lining: the serif capitals of the dial, one unit tall from y = 0, 2.63 wide from x = 0. */
function drawIWC(x) {
  const poly = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const serif = (c, y, w) => poly([c - w, y - 0.025], [c + w, y - 0.025], [c + w, y + 0.025], [c - w, y + 0.025]);
  const stroke = (x0, y0, x1, y1, w) => poly([x0 - w, y0], [x0 + w, y0], [x1 + w, y1], [x1 - w, y1]);
  stroke(0.195, 0, 0.195, 1, 0.08); serif(0.195, 0.975, 0.195); serif(0.195, 0.025, 0.195);
  stroke(0.62, 1, 0.88, 0, 0.085); stroke(0.88, 0, 1.13, 0.74, 0.036); stroke(1.05, 1, 1.31, 0, 0.085); stroke(1.31, 0, 1.58, 1, 0.036);
  serif(0.61, 0.975, 0.18); serif(1.04, 0.975, 0.17); serif(1.58, 0.975, 0.15);
  x.save(); x.beginPath(); x.moveTo(2.28, 0.5); x.lineTo(3.23, 1.22); x.lineTo(3.23, 2); x.lineTo(1.23, 2); x.lineTo(1.23, -1); x.lineTo(3.23, -1); x.lineTo(3.23, -0.48); x.closePath(); x.clip();
  x.beginPath(); x.ellipse(2.23, 0.5, 0.44, 0.53, 0, 0, 2 * PI); x.ellipse(2.295, 0.5, 0.355, 0.475, 0, 0, 2 * PI); x.fill('evenodd'); x.restore();
  poly([2.56, 0.985], [2.615, 0.985], [2.615, 0.66], [2.575, 0.66], [2.5, 0.86]);
}

const LH = 1024, LX = 11.1;   // a lining's map: the piece from 0 to its end, across from -LX to LX
/** A piece's lining: fine wrinkles across, the row of stitches sunk down each side, and on the long piece IWC pressed in 28 mm from the bar
 *  [R, SJX's back pictures; the codes on the short one are too faint to read, so it is left plain]. LW is the map's length in points. */
async function liningMaps(LW, tiles, end, stitches, holes, stamped, hex, aniso) {
  const [small, normal] = await kept('portugieser-automatic-42', stamped ? 'strap lining, long' : 'strap lining, short', hex, () => drawLining(LW, tiles(), end, stitches, holes, stamped, hex));
  return { map: dataMap(small.data, LW / 2, LH / 2, aniso, { srgb: true }), normalMap: dataMap(normal.data, LW, LH, aniso) };
}

function drawLining(LW, tiles, end, stitches, holes, stamped, hex) {
  const mmU = end / LW, mmV = 2 * LX / LH, H = new Float32Array(LW * LH), ink = new Float32Array(LW * LH), tone = new THREE.Color(hex).multiplyScalar(0.7);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const t = (y & (TILE - 1)) * TILE + (x & (TILE - 1)); H[y * LW + x] = -0.03 * tiles.grain[t]; }
  const stamp = (a, b, half, fn) => {
    const us = b[0] - a[0], ux = b[1] - a[1], l2 = us * us + ux * ux || 1;
    for (let y = max(0, floor((min(a[1], b[1]) - half + LX) / mmV)); y <= min(LH - 1, (max(a[1], b[1]) + half + LX) / mmV); y++) for (let x = max(0, floor((min(a[0], b[0]) - half) / mmU)); x <= min(LW - 1, (max(a[0], b[0]) + half) / mmU); x++) {
      const s = (x + 0.5) * mmU - a[0], v = -LX + (y + 0.5) * mmV - a[1], t = clamp((s * us + v * ux) / l2, 0, 1), d = hypot(s - us * t, v - ux * t);
      if (d < half) fn(y * LW + x, d, t);
    }
  };
  const sunk = new Float32Array(LW * LH);
  for (const s of stitches) stamp(s[0], s[6], 0.75, (i, d) => { const g = 0.16 * (1 - smooth(d / 0.75)); if (g > sunk[i]) sunk[i] = g; });
  for (const s of stitches) stamp(s[0], s[6], 0.24, (i, d, t) => { const w = sqrt(1 - (d / 0.24) ** 2) * smooth(5 * min(t, 1 - t)); H[i] = H[i] * (1 - w) + 0.09 * w; ink[i] = max(ink[i], 0.5 * w); });
  for (const p of holes) stamp([p, 0], [p, 0], STRAP.holeR + 0.4, (i, d) => { sunk[i] = max(sunk[i], 0.08 * (1 - smooth((d - STRAP.holeR) / 0.4))); });
  // the letters read outwards from the watch, their heads towards the crown's side
  const c = document.createElement('canvas'), tall = 4.3, w = Math.ceil(11.4 / mmU), h = Math.ceil(4.7 / mmV), x0 = floor(22.4 / mmU), y0 = floor((LX - tall / 2 - 0.2) / mmV);
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(tall / mmU, 0, 0, tall / mmV, 0.05 / mmU, 0.2 / mmV); g.fillStyle = '#fff'; drawIWC(g);
  const px = g.getImageData(0, 0, w, h).data;
  if (stamped && px.length === w * h * 4) for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    let v = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) v += px[((y + b) * w + x + a) * 4 + 3];
    const i = (y0 + y) * LW + x0 + x; sunk[i] = max(sunk[i], 0.11 * v / 6375);
  }
  const normal = new Uint8Array(LW * LH * 4), colour = new Uint8Array(LW * LH), perU = 1 / end, perV = 1 / (2 * LX), most = max(perU, perV), sU = -most / perU / (2 * mmU), sV = -most / perV / (2 * mmV);
  for (let i = 0; i < H.length; i++) H[i] -= sunk[i];
  for (let y = 0, o = 0; y < LH; y++) for (let x = 0; x < LW; x++, o += 4) {
    const i = y * LW + x, a = (H[x < LW - 1 ? i + 1 : i] - H[x ? i - 1 : i]) * sU, b = (H[y < LH - 1 ? i + LW : i] - H[y ? i - LW : i]) * sV, l = 127.5 / sqrt(a * a + b * b + 1);
    normal[o] = 127.5 + a * l; normal[o + 1] = 127.5 + b * l; normal[o + 2] = 127.5 + l; normal[o + 3] = 255;
  }
  // colour with its shade, half size; the holes are its clear places
  const cw = LW / 2, ch = LH / 2, small = new Uint8Array(cw * ch * 4), to = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = 2 * y * LW + 2 * x, o = (y * cw + x) * 4, t = ((2 * y) & (TILE - 1)) * TILE + ((2 * x) & (TILE - 1)), m = (1.15 - 0.45 * tiles.grain[t]) * (1 - min(0.7, 3.5 * sunk[i])) * (1 - ink[i]);
    small[o] = to(tone.r * m); small[o + 1] = to(tone.g * m); small[o + 2] = to(tone.b * m); small[o + 3] = 255;
  }
  for (const p of holes) for (let y = 0; y < ch; y++) for (let x = max(0, floor((p - 1) / mmU / 2)); x <= min(cw - 1, (p + 1) / mmU / 2); x++) {
    small[(y * cw + x) * 4 + 3] = 255 * clamp(0.5 + (hypot((x + 0.5) * 2 * mmU - p, -LX + (y + 0.5) * 2 * mmV) - STRAP.holeR) / 0.12, 0, 1);
  }
  return [{ data: small, width: cw, height: ch }, { data: normal, width: LW, height: LH }];
}

// ---- the keepers ---------------------------------------------------------------------------------------------------------------------

/** The outline round a set of points [x, o], as corners in order; the band is drawn tight, so it spans every hollow. */
function hull(points) {
  const s = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const run = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 1e-4) h.pop(); h.push(q); } h.pop(); return h; };
  return [...run(s), ...run(s.reverse())];
}

/** One keeper: a band of leather drawn round `held`, the points [x, offset off the loop] of both pieces where it sits. Returns its outer face and the rest. */
function keeperOf(S, keeper, held, where) {
  const h = hull(held), ring = [], n = h.length, way = (i) => { const a = h[i], b = h[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]); return { x: (b[1] - a[1]) / l, o: -(b[0] - a[0]) / l, l }; };
  // Its inner line stands KEEPER_AIR off that outline, each corner rounded as widely as it can be without the band cutting what it holds.
  const corners = h.map((q, i) => {
    const m0 = way((i + n - 1) % n), m1 = way(i), k = 1 + m0.x * m1.x + m0.o * m1.o, mx = (m0.x + m1.x) / k, mo = (m0.o + m1.o) / k, half = Math.acos(clamp(k - 1, -1, 1)) / 2, tan = Math.tan(half);
    const R = min((KEEPER_AIR + 0.06) / (1 / cos(half) - 1), 0.48 * min(m0.l, m1.l) / tan, 6), a = Math.atan2(m0.o, m0.x), cx = q[0] + mx * (KEEPER_AIR - R), co = q[1] + mo * (KEEPER_AIR - R), count = max(1, Math.ceil(2 * half / 0.24));
    return Array.from({ length: count + 1 }, (_, j) => { const g = a + 2 * half * j / count; return { x: cx + R * cos(g), o: co + R * sin(g), mx: cos(g), mo: sin(g) }; });
  });
  // round the outline from the middle of the wrist side, each long straight cut in pieces
  const first = h.findIndex((a, i) => a[0] <= 0 && h[(i + 1) % n][0] > 0), from = corners[first][corners[first].length - 1], to = corners[(first + 1) % n][0];
  const between = (a, b, f) => ({ x: mix(a.x, b.x, f), o: mix(a.o, b.o, f), mx: b.mx, mo: b.mo }), along = (a, b) => { const k = max(1, Math.round(hypot(b.x - a.x, b.o - a.o) / 1.6)); for (let i = 1; i < k; i++) ring.push(between(a, b, i / k)); };
  const mid = between(from, to, clamp(-from.x / (to.x - from.x || 1), 0, 1));
  ring.push(mid); along(mid, to);
  for (let c = 1; c <= n; c++) { const list = corners[(first + c) % n]; ring.push(...list); along(list[list.length - 1], c === n ? mid : corners[(first + c + 1) % n][0]); }
  ring.push({ ...ring[0] });
  let run = 0;
  ring.forEach((q, i) => { if (i) run += hypot(q.x - ring[i - 1].x, q.o - ring[i - 1].o) + 0.6 * hypot(q.mx - ring[i - 1].mx, q.mo - ring[i - 1].mo) + 0.001; q.len = run; q.thick = mix(KEEPER_UNDER, STRAP.keeperThick, smooth((q.mo + 1) / 1.6)); });
  const half = keeper.width / 2, e = 0.42, i2 = 0.22, face = [], rest = [];
  // its own section: [along the strap, in from the outer face, normal along, normal out]
  for (const a of [60, 30]) face.push([-(half - e + e * sin(a * PI / 180)), -e * (1 - cos(a * PI / 180)), -sin(a * PI / 180), cos(a * PI / 180)]);
  for (let k = 0; k <= 4; k++) { const x = (k / 2 - 1) * (half - e); face.push([x, 0.05 * (1 - (x / half) ** 2), 0.1 * x / half, 1]); }
  for (const a of [30, 60]) face.push([half - e + e * sin(a * PI / 180), -e * (1 - cos(a * PI / 180)), sin(a * PI / 180), cos(a * PI / 180)]);
  const f = face[face.length - 1];
  rest.push([...f, 0], [half, -e, 1, 0, 0], [half, i2, 1, 0, 1], [half - i2, 0, 0.4, -0.9, 1], [-(half - i2), 0, -0.4, -0.9, 1], [-half, i2, -1, 0, 1], [-half, -e, -1, 0, 0], [-f[0], f[1], -f[2], f[3], 0]);
  const build = (section, leather) => sheet(ring.length, section.length, (i, j, P, N, U) => {
    const q = ring[i], sc = section[j], fr = S.loop(keeper.u + sc[0]), out = sc[4] ? sc[1] : q.thick + sc[1], off = q.o + q.mo * out;
    P[0] = q.x + q.mx * out; P[1] = fr.y + fr.ny * off; P[2] = fr.z + fr.nz * off;
    N[0] = q.mx * sc[3]; N[1] = fr.ny * q.mo * sc[3] + fr.ty * sc[2]; N[2] = fr.nz * q.mo * sc[3] + fr.tz * sc[2];
    const l = hypot(N[0], N[1], N[2]) || 1; N[0] /= l; N[1] /= l; N[2] /= l;
    if (leather) where(q.len * 60 / (run + 1), sc[0], U); else { U[0] = q.len / 9; U[1] = j / section.length; }
  });
  return { face: build(face, true), rest: build(rest, false) };
}

// ---- build ---------------------------------------------------------------------------------------------------------------------------

export async function buildStrap({ M, report, model }) {
  const look = (LOOK[model && model.hands] || LOOK.blue).strap, S = solveStrap(), aniso = typeof M.maxAniso === 'number' ? min(16, M.maxAniso) : 8;
  const warn = (text) => report.warnings.push(`strap: ${text}`), started = performance.now(), group = new THREE.Group();

  const uP = S.clasp.uP, end = S.long.s1, tipFrom = end - TIP, tip = tipOf(tipFrom, S.long.width(tipFrom) / 2, end);
  const short = makePiece({ frame: S.loop, width: S.short.width, thick: S.short.thick, fold: { u: uP, r: S.clasp.foldR }, end: uP, tip: null });
  const long = makePiece({ frame: S.long.centre, width: S.long.width, thick: S.long.thick, fold: null, end, tip });

  // --- the stitching, as lines on each piece
  const row = (pc, a, b, side) => steps(a, b, 0.5).map(s => [s, side * (pc.half(s) - STITCH_IN)]);
  const lines = {
    short: [row(short, STITCH_FROM, uP - 5.2, 1), row(short, STITCH_FROM, uP - 5.2, -1)],
    long: [[...row(long, STITCH_FROM, tipFrom, 1), ...tip.line.slice(1, -1).map(o => [o.s - o.ns * STITCH_IN, o.x - o.nx * STITCH_IN]), ...row(long, STITCH_FROM, tipFrom, -1).reverse()]],
  };
  const sewn = { short: lines.short.flatMap(stitchesAlong), long: lines.long.flatMap(stitchesAlong) };

  // --- the hide. The first rows of each piece are the maker's front picture's.
  const belly = {
    long: layBelly(12, [
      { at: -14, wide: 1.2, splits: [[0, 0]] },
      { at: 9.3, wide: 2.3, splits: [[-8.0, 0.01], [-0.2, 0.015], [6.4, -0.02]] },
      { at: 20.8, wide: 1.3, splits: [[-9.6, 0], [-3.05, 0.01], [3.85, -0.01], [9.4, 0]] },
    ], long.p0, long.p1, (p) => long.half(clamp(p, 0, end)) - STITCH_IN),
    short: layBelly(6, [
      { at: -14, wide: 1.2, splits: [[0, 0]] },
      { at: 8.8, wide: 2.2, splits: [[-7.9, 0.02], [-1.35, 0.03], [5.6, 0.01]] },
      { at: 20.0, wide: 1.2, splits: [[-7.0, 0.05], [-1.0, 0.11], [5.7, -0.02]] },
    ], short.p0, short.p1, (p) => short.half(clamp(p, 0, uP)) - STITCH_IN),
  };
  // Round the bar and where it is turned in the leather is pared: the cushions are gone there and the cuts only a trace
  // [R, the maker's back picture: thin lines round the bar, flat between]; turned in, and round the clasp's bar and in its tail there is nothing left.
  const fadeL = (p) => [smooth((p - 0.3) / 3.5), 0.35 * smooth((p + long.R0 * PI) / 2.5) + 0.65 * smooth((p - 0.3) / 3)];
  const fadeS = (p) => { const [d, v] = fadeL(p), k = 1 - smooth((p - short.uJoin + 3) / 3); return [d * k, v * k]; };
  const wrinkles = (b, seed, fade) => {
    const r = rng(seed), out = [];
    // one short fold: it bends as it goes, and is shallow and thin at both ends
    const fold = (p, x, a, l, bend, depth) => {
      if (fade(p)[0] < 0.9) return;
      const n = 6, thin = (k) => sin(PI * (0.06 + 0.88 * k / n)); let s = p, v = x;
      for (let k = 0; k < n; k++) {
        const f = thin(k), g = thin(k + 1), a1 = a + bend * (k / n - 0.4) + (r() - 0.5) * 0.25, s1 = s + cos(a1) * l / n, v1 = v + sin(a1) * l / n;
        out.push({ a: [s, v], b: [s1, v1], half: 0.1 + 0.12 * f, depth: depth * f, half1: 0.1 + 0.12 * g, depth1: depth * g }); s = s1; v = v1;
      }
    };
    // they run out from each meeting of creases, and lie along the crossways creases' edges
    for (const j of b.joints) for (let k = 0; k < 4; k++) fold(j.p - j.way * 0.1 + (r() - 0.5) * 0.4, j.x + (r() - 0.5) * 0.6, (r() - 0.5) * 2.2 + (j.way > 0 ? 0 : PI), 0.6 + 1.3 * r(), (r() - 0.5) * 1.4, 0.015 + 0.02 * r());
    for (const c of b.bands) for (let k = 0; k < 26; k++) {
      const x = -9.5 + 18 * r();
      fold(b.waveA(c, x) + (r() < 0.5 ? -1 : 1) * (b.wideAt(c, x) * 0.5 + 0.6 * r() * r()), x, PI / 2 + (r() - 0.5) * 0.7, 0.8 + 1.4 * r(), (r() - 0.5) * 0.9, 0.018 + 0.03 * r());
    }
    return out;
  };
  const sew = (rows) => rows.flatMap(l => l.slice(1).map((b, k) => ({ a: l[k], b, half: GROOVE_W, depth: GROOVE_D, flat: 0.12 })));
  const pressed = {
    long: [...wrinkles(belly.long, 41, fadeL), ...sew(lines.long), ...S.holes.map(p => ({ a: [p, 0], b: [p, 0], half: STRAP.holeR + HOLE_RIM, depth: HOLE_DISH, flat: STRAP.holeR }))],
    short: [...wrinkles(belly.short, 42, fadeS), ...sew(lines.short)],
  };
  // the keepers are cut from plainer hide: a crease or two across them
  const cut = [9, 22.6, 38.5, 52];
  const plain = (p, x, out) => { let d = 9; for (const c of cut) d = min(d, abs(p - c - 0.25 * sin(x * 0.9 + c)) - 0.1); out.d = out.e = d; out.b = 3; out.t = 0.5; out.cut = 0.8; };

  // The atlas's strips, from the top: the long piece in two (they meet at split, each running a little past it), the short piece, the keepers.
  const split = 58, strips = [
    { row: 0, rows: 996, X: 11.3, p0: long.p0 - 0.3, p1: split + 0.8, field: belly.long.field, press: pressed.long, fade: fadeL },
    { row: 996, rows: 836, X: 9.5, p0: split - 0.8, p1: end + 0.8, field: belly.long.field, press: pressed.long, holes: S.holes, fade: fadeL },
    { row: 1832, rows: 996, X: 11.3, p0: short.p0 - 0.3, p1: short.p1 + 0.5, field: belly.short.field, press: pressed.short, fade: fadeS },
    { row: 2828, rows: 244, X: 2.77, p0: 0, p1: 62, field: plain, press: [], fade: () => [1, 0.8] },
  ];
  for (const st of strips) Object.assign(st, { mmU: (st.p1 - st.p0) / AW, mmV: 2 * st.X / st.rows, lw: Math.ceil((st.p1 - st.p0) * LOW) + 2, lh: Math.ceil(2 * st.X * LOW) + 2 });
  const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
  const srgb = Uint8Array.from({ length: 4096 }, (_, i) => { const v = i / 4095; return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); });
  // NOT IN DIMS: finish.js's colours come out a shade too bright and too blue under both lights, so they are taken down and greyed here
  const grey = ([a, b, c], k) => { const m = 0.3 * a + 0.55 * b + 0.15 * c; return [mix(a, m, k), mix(b, m, k), mix(c, m, k)]; };
  const blue = look.top !== LOOK.gold.strap.top, tone = { top: grey(lin(look.top, blue ? 0.46 : 0.6), 0.2), deep: lin(look.deep, 0.5), srgb };
  let made = null; const tiles = () => (made ||= skinTiles());   // only if something is to be drawn
  // the maps, and what the skin is moved by: drawn on the first visit, read back after that
  const [colour, normal, surface, ...relief] = await kept('portugieser-automatic-42', 'strap', look, async () => {
    const maps = { colour: new Uint8Array(AW * AH), normal: new Uint8Array(AW * AH * 4), surface: new Uint8Array(AW * AH) };   // the half-size ones have a quarter of the points
    for (const st of strips) { paint(st, tiles(), maps, tone); await new Promise(done => setTimeout(done, 0)); }   // let the page breathe between strips
    return [{ data: maps.colour, width: AW / 2, height: AH / 2 }, { data: maps.normal, width: AW, height: AH }, { data: maps.surface, width: AW / 2, height: AH / 2 },
      ...strips.flatMap(st => [{ data: st.G, width: AW, height: st.rows }, { data: st.E, width: st.lw, height: st.lh }])];
  });
  strips.forEach((st, i) => { st.G = relief[2 * i].data; st.E = relief[2 * i + 1].data; });
  const inStrip = (st) => (p, x, out) => { out[0] = (p - st.p0) / (st.p1 - st.p0); out[1] = (st.row + (x + st.X) / (2 * st.X) * st.rows) / AH; };
  const [stA, stB, stS, stK] = strips;

  const colourMap = dataMap(colour.data, AW / 2, AH / 2, aniso, { srgb: true }), normalMap = dataMap(normal.data, AW, AH, aniso), surfaceMap = dataMap(surface.data, AW / 2, AH / 2, aniso);
  const leather = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: colourMap, normalMap, roughnessMap: surfaceMap, aoMap: surfaceMap, roughness: 1, metalness: 0, ior: 1.7, alphaTest: 0.5 });
  // A stated trick: what the leather mirrors keeps its brightness but takes this tint in place of the lamps' own (warm in the display case, cool in the
  // studio), or navy goes brown in one and black goes blue in the other. Blue: the highlights on IWC's picture, (149, 160, 180). Black: none.
  const sheen = blue ? '0.86, 1.01, 1.31' : '1.0, 1.0, 1.0';
  leather.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += vec3( ${sheen} ) * dot( totalSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) - totalSpecular;
      #include <opaque_fragment>`);
  };
  leather.customProgramCacheKey = () => `portugieser-42-leather-${sheen}`;
  leather.name = 'strap leather'; leather.userData.sparkle = { room: 'sharp', strength: 0.8 };
  const edge = new THREE.MeshStandardMaterial({ color: new THREE.Color(look.edge), roughness: 0.46, metalness: 0 }); edge.name = 'strap edge';
  const liningOf = (name, maps, more) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, ...maps, roughness: 0.62, metalness: 0, ...more }); m.name = name; return m; };
  const uLining = short.uTail + 1.5;   // where the short piece's lining runs in under the leather's tail
  const lining = liningOf('strap lining, short', await liningMaps(2048, tiles, uLining, sewn.short, [], false, look.lining, aniso)), holed = liningOf('strap lining, long', await liningMaps(4096, tiles, end + 1, sewn.long, S.holes, true, look.lining, aniso), { alphaTest: 0.5 });
  const thread = new THREE.MeshStandardMaterial({ color: new THREE.Color(look.thread).multiplyScalar(blue ? 0.3 : 0.5), ...twist(aniso), roughness: 0.74, metalness: 0 }); thread.name = 'strap thread';

  // --- the long piece
  const fromSplit = (p, x) => pushOf(p <= split ? stA : stB, p, x);
  const turnIn = (pc) => [...steps(pc.p0, -PI * pc.R0, 0.4), ...steps(-PI * pc.R0, 0, 0.38).slice(1)];
  const longSkin = merge([
    layRun(long, [...turnIn(long), ...steps(0, split, STEP).slice(1)], long.rail, inStrip(stA), fromSplit),
    layRun(long, steps(split, tipFrom, STEP), long.rail, inStrip(stB), fromSplit),
    layTip(long, tip, long.rail, inStrip(stB), fromSplit),
  ]);
  const onLining = (length) => (s, x, out) => { out[0] = s / length; out[1] = (x + LX) / (2 * LX); };
  const lipped = (s1) => [...[0, 0.03, 0.1, 0.25].map(d => LINING_AT + d), ...steps(LINING_AT + 0.25, s1, 0.95).slice(1)];
  const longLining = merge([layRun(long, lipped(tipFrom), long.wristRail, onLining(end + 1), null, true), layTip(long, tip, long.wristRail, onLining(end + 1), null, true)]);
  const outline = (pc, list) => list.map(k => ({ k, x: pc.half(clamp(k, 0, pc.end)), nk: 0, nx: 1 }));
  const flip = (list) => list.slice().reverse().map(o => ({ ...o, x: -o.x, nx: -o.nx }));
  const nose = (pc) => [...steps(pc.kStart, 0, 0.32), ...steps(0, LINING_AT - 0.01, 0.55).slice(1), LINING_AT, LINING_AT + 0.1, LINING_AT + 0.25];
  const longSide = outline(long, [...nose(long), ...steps(LINING_AT + 0.25, tipFrom, STEP * 1.2).slice(1)]);
  const longEdge = layEdge(long, [...longSide, ...tip.line.slice(1, -1).map(o => ({ k: o.s, x: o.x, nk: o.ns, nx: o.nx })), ...flip(longSide)]);
  const walls = S.holes.map((s) => {
    const q = long.rail(s), b = long.wristRail(s), R = STRAP.holeR, up = lift(q, q.w) - HOLE_DISH - 0.02, dn = lift(b, b.w) - 0.09;
    return sheet(2, 33, (i, j, P, N, U) => {
      const a = 2 * PI * j / 32, f = i ? q : b, h = i ? up : dn, c = cos(a), sn = sin(a);
      P[0] = R * c; P[1] = f.y + f.dy * h + q.ty * R * sn; P[2] = f.z + f.dz * h + q.tz * R * sn; N[0] = -c; N[1] = -q.ty * sn; N[2] = -q.tz * sn; U[0] = j / 32; U[1] = i;
    });
  });

  // --- the short piece
  const pushS = (p, x) => pushOf(stS, p, x), F = short.foldEnd;
  const shortSkin = layRun(short, [...turnIn(short), ...steps(0, short.uJoin, STEP).slice(1), ...steps(short.uJoin, F, 0.45).slice(1), ...steps(F, short.p1 - 0.25, 0.5).slice(1), short.p1 - 0.1, short.p1 - 0.03, short.p1], short.rail, inStrip(stS), pushS);
  const shortLining = layRun(short, lipped(short.uTail + 0.35), (s) => short.wristRail(s > short.uTail ? short.uTail : s), onLining(uLining), null, true);
  const shortSide = outline(short, [...nose(short), ...steps(LINING_AT + 0.25, short.uTail, STEP * 1.2).slice(1), short.uTail + 0.1, ...steps(short.uTail + 0.25, short.uJoin, 0.6), ...steps(short.uJoin, short.kEnd, 0.36).slice(1)]);
  const shortEdge = merge([layEdge(short, shortSide), layEdge(short, flip(shortSide))]);

  // --- the keepers
  const keepers = S.keepers.map((k) => {
    const held = [], P = [0, 0, 0];
    for (let a = -k.width / 2; a <= k.width / 2 + 1e-9; a += 0.4) {
      const u = k.u + a, s = S.long.u(u), f = S.loop(u);
      const off = (q, e, sides = [-1, 1]) => { for (const m of sides) { skinPoint(q, m * max(0, q.w - e), P); held.push([P[0], (P[1] - f.y) * f.ny + (P[2] - f.z) * f.nz]); } };
      for (const e of [0, 0.3, 1.2, PAD_FROM, 3, 4, 6, 20]) {
        off(short.rail(u), e); off(short.wristRail(u), e);
        if (s < tipFrom) off(long.rail(s), e);
        else if (s < end) { const q = long.rail(s), w = [...Array(40)].map((_, i) => i * q.w / 40).filter(x => tip.edge(s, x) > 0.05).pop() || 0; for (const x of [w, w * 0.8, w * 0.5, 0]) for (const m of [-1, 1]) { skinPoint(q, m * x, P); held.push([P[0], (P[1] - f.y) * f.ny + (P[2] - f.z) * f.nz]); } }
      }
    }
    return keeperOf(S, k, held, inStrip(stK));
  });

  // --- put together
  const parts = [
    ['strap short, leather', merge([shortSkin, ...keepers.map(k => k.face)]), leather],
    ['strap short, edges', merge([shortEdge, ...keepers.map(k => k.rest)]), edge],
    ['strap short, lining', shortLining, lining],
    ['strap short, stitching', threadOf(short, sewn.short), thread],
    ['strap long, leather', longSkin, leather],
    ['strap long, edges', merge([longEdge, ...walls]), edge],
    ['strap long, lining', longLining, holed],
    ['strap long, stitching', threadOf(long, sewn.long), thread],
  ];
  for (const [name, geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); }
  report.strap = { paintMs: Math.round(performance.now() - started) };

  // --- checks, on the points as built
  const each = (geo, fn) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); };
  let caseRoom = Infinity, lugRoom = Infinity, lap = Infinity;
  for (const [, geo] of parts) each(geo, (x, y, z) => {
    if (z > -0.05) caseRoom = min(caseRoom, hypot(x, y) - D.bandR); else if (z > D.backZ) caseRoom = min(caseRoom, hypot(x, y) - D.backR);
    if (abs(y) < D.lugTipY && z > -2.4) lugRoom = min(lugRoom, D.lugX - abs(x));
  });
  const lies = []; for (let s = S.long.u(uP - 1); s <= end; s += 0.15) { const c = S.long.centre(s); lies.push([c.y, c.z, long.thick(s) / 2, long.half(s)]); }
  each(shortSkin, (x, y, z) => { for (const q of lies) if (abs(x) < q[3] - 0.5) lap = min(lap, hypot(y - q[0], z - q[1]) - q[2]); });
  report.strap.room = { case: +caseRoom.toFixed(2), lugs: +lugRoom.toFixed(2), lap: +lap.toFixed(2) };
  if (caseRoom < 0.05) warn(`it comes within ${caseRoom.toFixed(2)} of the case`);
  if (lugRoom < 0.03) warn(`it comes within ${lugRoom.toFixed(2)} of a lug`);
  if (lap < 0) warn(`the two pieces pass through each other by ${(-lap).toFixed(2)}`);
  for (const st of strips) st.G = st.E = null;
  return { group };
}

/** The thread's twist, as a small repeating picture: slanted strands, dark between them, with a few fibres. */
function twist(aniso) {
  const n = 64, data = new Uint8Array(n * n * 4), ink = new Uint8Array(n * n * 4), h = (u, v) => 0.6 * abs(sin(PI * (2 * u + 3 * v))) ** 0.7 + 0.05 * sin(2 * PI * (5 * u + 9 * v)), e = 1 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x * e, v = y * e, a = -(h(u + e, v) - h(u - e, v)) * 4, b = -(h(u, v + e) - h(u, v - e)) * 4, l = 127.5 / hypot(a, b, 1), o = (y * n + x) * 4;
    data[o] = 127.5 + a * l; data[o + 1] = 127.5 + b * l; data[o + 2] = 127.5 + l; data[o + 3] = 255;
    ink[o] = ink[o + 1] = ink[o + 2] = 255 * clamp(0.35 + 1.1 * h(u, v), 0, 1); ink[o + 3] = 255;
  }
  const maps = { normalMap: dataMap(data, n, n, aniso, { repeat: true }), map: dataMap(ink, n, n, aniso, { srgb: true, repeat: true }) };
  for (const m of Object.values(maps)) m.repeat.set(1 / 1.3, 1);
  return maps;
}
