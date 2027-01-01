// A watch lying in an open hand: where its head comes to rest, how its bracelet or strap lies across the palm, how far the fingers close
// round it and how the skin gives under it (docs/watch3d-wrist-view.md, "In the hand"). Numbers only, no three.js, so node can check it.
//
// What takes long here is a generator: it yields every so often, so that it can be done a little at a time while the watch is worn
// (layAhead() in wrist.js), and atOnce() (work.js) runs it to its end.
//
// Everything is worked out in the watch's own x and y, with u for up, out of the palm: u is the watch's z with the dial up, and -z with
// the back up. The watch keeps its place; the hand is brought to it.
const { abs, atan2, ceil, cos, exp, floor, hypot, max, min, round, sin, sqrt, PI } = Math, D = PI / 180;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- Sheets: a height for every square of the palm, CELL mm wide, over HALF mm to each side of the middle of the watch.
export const CELL = 1, HALF = 84, SIDE = 2 * HALF / CELL + 1;
export const sheet = (fill) => new Float32Array(SIDE * SIDE).fill(fill);
const spot = (x, y) => { const i = round((x + HALF) / CELL), j = round((y + HALF) / CELL); return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; };
/** The height of a sheet at a place between its squares; where one of them is empty, the nearest. */
export function read(map, x, y) {
  const f = clamp((x + HALF) / CELL, 0, SIDE - 1.001), g = clamp((y + HALF) / CELL, 0, SIDE - 1.001), i = floor(f), j = floor(g), a = f - i, b = g - j, o = j * SIDE + i;
  const p = map[o] * (1 - a) + map[o + 1] * a, q = map[o + SIDE] * (1 - a) + map[o + SIDE + 1] * a, v = p * (1 - b) + q * b;
  return Number.isFinite(v) ? v : map[round(g) * SIDE + round(f)];
}
/** Lays a triangle on a sheet of the highest (way 1) or the lowest (-1) there is over each square. */
export function cover(map, way, ax, ay, au, bx, by, bu, cx, cy, cu) {
  const put = (x, y, u) => { const o = spot(x, y); if (o >= 0 && way * u > way * map[o]) map[o] = u; };
  put(ax, ay, au); put(bx, by, bu); put(cx, cy, cu);
  const x0 = min(ax, bx, cx), x1 = max(ax, bx, cx), y0 = min(ay, by, cy), y1 = max(ay, by, cy); if (x1 - x0 < CELL && y1 - y0 < CELL) return;
  const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (abs(area) < 1e-9) return;
  for (let j = max(0, ceil((y0 + HALF) / CELL)), J = min(SIDE - 1, floor((y1 + HALF) / CELL)); j <= J; j++) for (let i = max(0, ceil((x0 + HALF) / CELL)), I = min(SIDE - 1, floor((x1 + HALF) / CELL)); i <= I; i++) {
    const x = i * CELL - HALF, y = j * CELL - HALF, b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area, c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area; if (b < -1e-6 || c < -1e-6 || b + c > 1 + 1e-6) continue;
    const u = au + (bu - au) * b + (cu - au) * c, o = j * SIDE + i; if (way * u > way * map[o]) map[o] = u;
  }
}
export function* blur(map, mm) {
  const r = mm / CELL, n = ceil(2.5 * r), g = Array.from({ length: 2 * n + 1 }, (_, i) => exp(-0.5 * ((i - n) / r) ** 2)), sum = g.reduce((a, b) => a + b, 0);
  const pass = function* (src, step) { const out = new Float32Array(src.length); for (let j = 0; j < SIDE; j++) { for (let i = 0; i < SIDE; i++) { let s = 0; for (let k = -n; k <= n; k++) { const q = (step === 1 ? i : j) + k; if (q >= 0 && q < SIDE) s += src[step === 1 ? j * SIDE + q : q * SIDE + i] * g[k + n]; } out[j * SIDE + i] = s / sum; } if (j % 16 === 15) yield; } return out; };
  return yield* pass(yield* pass(map, 1), SIDE);
}
/** Each square takes the most there is within mm of it. */
export function spread(map, mm) {
  const r = ceil(mm / CELL), out = map.slice();
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const v = map[j * SIDE + i]; if (v <= 0) continue; for (let b = max(0, j - r); b <= min(SIDE - 1, j + r); b++) for (let a = max(0, i - r); a <= min(SIDE - 1, i + r); a++) if (hypot(a - i, b - j) * CELL <= mm && out[b * SIDE + a] < v) out[b * SIDE + a] = v; }
  return out;
}

// ---- The hand's place

/** The way from the hand (its own axes, already as large as it is) to the palm's: { m, at }, m the three rows. back: the back up. place: [x, y]
 *  of the hand that comes under the middle of the watch; turn: how far the watch is turned in the hand, degrees; lean: [a, b], how much
 *  the watch's plane rises along its x and its y; up: how high the watch's own origin is over the plane of the hand. */
export function stand(back, place, turn, lean, up) {
  const c = cos(turn * D), s = sin(turn * D), rows = [back ? [-c, -s, 0] : [c, s, 0], [s, -c, 0], [0, 0, -1]], l = hypot(lean[0], lean[1], 1), n = [-lean[0] / l, -lean[1] / l, 1 / l];
  // turned so that n comes to stand upright
  const k = 1 / (1 + n[2]), T = [[1 - n[0] * n[0] * k, -n[0] * n[1] * k, -n[0]], [-n[0] * n[1] * k, 1 - n[1] * n[1] * k, -n[1]], [n[0], n[1], n[2]]];
  const m = T.map((r) => [0, 1, 2].map((j) => r[0] * rows[0][j] + r[1] * rows[1][j] + r[2] * rows[2][j])), o = [place[0], place[1], 0], base = [0, 0, -up];
  return { m, at: m.map((r, i) => T[i][2] * base[2] - (r[0] * o[0] + r[1] * o[1] + r[2] * o[2])) };
}
export const put = ({ m, at }, x, y, z, out = []) => { for (let i = 0; i < 3; i++) out[i] = m[i][0] * x + m[i][1] * y + m[i][2] * z + at[i]; return out; };

/** How the head comes to rest: the plane it can lie on lowest, [lean along x, along y, height]. skin: the palm's sheet, under: the head's
 *  underside. gives: how far the skin gives where it carries it. */
const WEIGHT = 150;      // in mm pressed in times mm² of skin
export function* rest(skin, under, gives) {
  const at = []; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const o = j * SIDE + i; if (Number.isFinite(under[o]) && skin[o] > -60) at.push([i * CELL - HALF, j * CELL - HALF, skin[o] - under[o]]); }
  // The palm is a soft bed: every square millimetre pushes back by as much as it is pressed in, and the watch lies where those pushes carry its
  // weight evenly round its middle. That has one answer, and a hair's change of the skin changes it by a hair. (On hard ground it would stand
  // on three points, and tip from one three to another.) Newton's way to it, from lying level.
  let a = 0, b = 0, h = at.reduce((m, q) => max(m, q[2]), -1e9) - 1;
  for (let n = 0; n < 40; n++) {
    const S = [[1e-3, 0, 0], [0, 1e-3, 0], [0, 0, 1e-3]], f = [0, 0, -WEIGHT];
    for (const [x, y, z] of at) { const d = z - a * x - b * y - h; if (d <= 0) continue; const e = [x, y, 1]; for (let i = 0; i < 3; i++) { f[i] += d * e[i]; for (let j = 0; j < 3; j++) S[i][j] += e[i] * e[j]; } }
    yield; if (S[2][2] < 1) { h -= 0.5; continue; }      // not down on it yet
    const det = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]), D0 = det(S);
    const by = [0, 1, 2].map((k) => det(S.map((r, i) => r.map((q, j) => (j === k ? f[i] : q)))) / D0), slow = min(1, 0.06 / max(abs(by[0]), abs(by[1]), 1e-9), 2 / max(abs(by[2]), 1e-9));
    a += by[0] * slow; b += by[1] * slow; h += by[2] * slow; if (max(abs(by[0]), abs(by[1])) < 1e-5 && abs(by[2]) < 1e-3) break;
  }
  h = at.reduce((m, q) => max(m, q[2] - a * q[0] - b * q[1]), -1e9);
  return [a, b, h - gives];
}

// ---- The bracelet or strap

/** How far a place in the plane of the band is from the hand, for the whole width of the band: far(x, y, u) asked every STEP mm and read between. */
function* around(far, wide, side) {
  const STEP = 3, Y0 = 8, NY = 34, U0 = -84, NU = 44, g = new Float32Array(NY * NU).fill(1e3), xs = [-1, -0.5, 0, 0.5, 1].map((k) => k * wide);
  for (let j = 0; j < NU; j++) { for (let i = 0; i < NY; i++) for (const x of xs) { const o = j * NY + i, d = far(x, side * (Y0 + i * STEP), U0 + j * STEP, g[o]); if (d < g[o]) g[o] = d; } yield; }
  return (y, u) => { const f = clamp((y - Y0) / STEP, 0, NY - 1.001), h = clamp((u - U0) / STEP, 0, NU - 1.001), i = floor(f), j = floor(h), a = f - i, b = h - j, o = j * NY + i; return (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + NY] * (1 - a) + g[o + NY + 1] * a) * b; };
}
/**
 * One half of a band laid across the hand and over its edge: it hangs as low as its joints and the hand let it.
 * @param {(s: number) => number[]} built   the line down its middle as it was modelled, [y, u] at s mm from the lug, y counted outwards
 * @param {number} from, length, rigid      where its first joint is, how long it is, and from where on it is one stiff piece (its clasp)
 * @param {number} pitch                    from joint to joint; for a strap, the length it is reckoned in
 * @param {boolean} links                   whether what is between two joints keeps its shape: links, not a strap
 * @param {{ first, least, most, own, stiff }} bends   first: how far it rises over the case at the lug; how far a joint opens (below 0) and closes, degrees; own: how much of its modelled curve a strap
 *                                          keeps by itself, stiff: how strongly
 * @param {(s: number) => number[]} thick   how far it reaches below and above that line at s, towards the inside and the outside of the loop
 * @param {boolean} back
 * @param {(y: number, u: number) => number} far
 * Returns { at(s): [y, u, how far it is turned], line, deep: the deepest it lies in the skin }.
 */
function* hang({ built, from, length, rigid, pitch, whole, links, bends, thick, back, far }) {
  const n = ceil(length), P = Array.from({ length: n + 2 }, (_, i) => built(i)), way = (i) => atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), W0 = P.slice(0, -1).map((_, i) => way(i)), L = P.slice(0, -1).map((p, i) => hypot(P[i + 1][0] - p[0], P[i + 1][1] - p[1]));
  for (let i = 1; i < W0.length; i++) W0[i] -= 2 * PI * round((W0[i] - W0[i - 1]) / (2 * PI));
  const close = back ? 1 : -1, joints = []; for (let s = from; s < min(rigid, length) - pitch * 0.4 || !joints.length; s += pitch) joints.push(s);
  const K = joints.length, own = joints.map((s) => W0[min(n, round(s + pitch / 2))]), turn = new Float32Array(K);      // how far each stretch is turned from the way it was modelled
  const of = Array.from({ length: n + 1 }, (_, i) => { const f = (i - from) / pitch - 0.5; return [clamp(floor(f), -1, K - 1), clamp(f - floor(f), 0, 1)]; });
  const angle = (i, t) => { if (links) return i < from ? 0 : t[min(K - 1, floor((min(i, rigid) - from) / pitch + 1e-6))]; const [k, f] = of[i], a = t[max(0, k)], b = t[min(K - 1, k + 1)]; return k < 0 ? t[0] : a + (b - a) * (i >= rigid ? 1 : f); };
  const line = new Float32Array(3 * (n + 1)), T = Array.from({ length: n + 1 }, (_, i) => thick(i));
  const trace = (t, k0 = 0) => { let i = k0 ? max(1, floor(joints[k0] - pitch)) : 1; if (i === 1) { line[0] = P[0][0]; line[1] = P[0][1]; line[2] = whole ? t[0] : 0; } for (; i <= n; i++) { const a = angle(i, t), w = W0[i - 1] + a; line[3 * i] = line[3 * i - 3] + L[i - 1] * cos(w); line[3 * i + 1] = line[3 * i - 2] + L[i - 1] * sin(w); line[3 * i + 2] = a; } };
  // The room it keeps from the skin: hardly any where it lies on the palm, more over the hand's edge, where the distance is less exact and a stiff link cuts the corner.
  const room = Array.from({ length: n + 1 }, (_, i) => 0.3 + 0.6 * clamp((i - from - 1.5 * pitch) / 12, 0, 1));
  let deep = 0;
  const cost = (t, k0) => {
    trace(t, k0); let e = 0; deep = 0;
    for (let i = 1; i <= n; i += i < from + pitch ? 1 : 2) {
      const w = W0[min(n, i)] + line[3 * i + 2], [lo, hi] = T[i], m = (lo + hi) / 2, r = (hi - lo) / 2, ny = -close * -sin(w), nu = -close * cos(w);      // out of the loop
      const y = line[3 * i] + ny * m, u = line[3 * i + 1] + nu * m, d = r - far(y, u), c = room[i]; e += u * 0.02; if (d > -c) { if (i > from - 1) deep = max(deep, d); e += 8 * (d + c) ** 2 + 2 * (d + c); }
    }
    for (let k = 0; k < K; k++) {
      const was = k ? own[k - 1] + t[k - 1] : null, now = own[k] + t[k];
      if (was === null) { const over = max(0, -close * now / D - bends.first); e += over * over * 0.05; continue; }      // from the lug it does not rise over the case
      const b = close * (now - was) / D, rest_ = close * (own[k] - own[k - 1]) / D * bends.own, over = max(0, b - bends.most, bends.least - b); e += 0.3 * over * over + bends.stiff * (b - rest_) ** 2;
    }
    return e;
  };
  // Down from held straight out: first the greatest turns, then ever finer ones.
  for (let k = 0; k < K; k++) turn[k] = (back ? 0.12 : -0.05) - own[k];
  let best = cost(turn, 0);
  for (let step = 14; step > 0.2; step *= 0.6) for (let round_ = 0; round_ < 14; round_++) {
    let more = false;
    for (let k = 0; k < K; k++) for (const [sign, all] of [[1, true], [-1, true], [1, false], [-1, false]]) {
      const by = sign * step * D; for (let j = k; j < (all ? K : k + 1); j++) turn[j] += by;
      const e = cost(turn, 0); if (e < best - 1e-6) { best = e; more = true; } else for (let j = k; j < (all ? K : k + 1); j++) turn[j] -= by;
    }
    yield; if (!more) break;
  }
  cost(turn, 0);
  const at = (s) => { const f = clamp(s, 0, n - 1e-3), i = floor(f), a = f - i, o = 3 * i; return [line[o] + (line[o + 3] - line[o]) * a, line[o + 1] + (line[o + 4] - line[o + 1]) * a, s >= rigid ? line[3 * min(n, ceil(rigid)) + 2] : links ? line[3 * min(n, round(s)) + 2] : line[o + 2] + (line[o + 5] - line[o + 2]) * a]; };
  return { at, line, n, deep, built: P, K };
}

/** Both halves. halves: [the one from 6, the one from 12], each { built, from, length, rigid, pitch, bends, thick, wide }. far(x, y, u): the distance to the hand. */
export function* layBand(halves, back, far) {
  const out = []; for (const [k, h] of halves.entries()) out.push(h && { ...h, ...(yield* hang({ ...h, back, far: yield* around(far, h.wide, k ? 1 : -1) })) }); return out;
}
