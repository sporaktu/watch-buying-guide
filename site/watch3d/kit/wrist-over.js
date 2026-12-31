// How a cuff lies over a watch on the arm of the wrist view, and whether it goes over at all. Numbers only, so node can check it.
//
// The rule is a tape measure's. Drawn tight round the wrist and whatever is on it, at one place along the arm, a tape reads the least a
// cuff has to be round to pass there: a thin watch on a strap adds about 25 mm to a wrist, a thick one on a bracelet 45. A cuff that is
// ROOM longer than that goes over; one that is not stops where the tape first reads too much, which is on the side of the case. A knitted
// or an elastic cuff gives, and then grips what is under it.
const { min, max, abs, hypot, sin, cos, floor, ceil, exp, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

/** How much longer than the tape's reading a cuff must be to slide over, mm: the cloth's own thickness and a little air. */
export const ROOM = 2;
const NA = 120, ROW = 2, SIN = Float64Array.from({ length: NA }, (_, j) => sin(j / NA * 2 * PI)), COS = Float64Array.from({ length: NA }, (_, j) => cos(j / NA * 2 * PI));

/** A watch as a cuff feels it: for every millimetre along the arm and every two degrees round it, how far out from the arm's middle the
 *  watch and its band reach. add() takes any point of them. */
export function makeBulk() {
  const x0 = -60, rows = 112, cols = 180,      // from high on the forearm, where a long coil ends, to past the crown
    far = new Float32Array(rows * cols);
  const b = {
    from: Infinity, to: -Infinity,
    add(x, y, z) {
      if (x < b.from) b.from = x; if (x > b.to) b.to = x;
      const i = Math.round(x - x0); if (i < 0 || i >= rows) return;
      const o = i * cols + Math.round((Math.atan2(y, z) / (2 * PI) + 1) * cols) % cols, r = hypot(y, z); if (r > far[o]) far[o] = r;
    },
    /** The furthest it reaches within dx mm and da of its own columns of a place; 0 where there is nothing. */
    at(x, t, dx = 1, da = 1) {
      const c = Math.round((t / (2 * PI) + 2) * cols); let r = 0;
      for (let i = max(0, ceil(x - x0 - dx)); i <= min(rows - 1, floor(x - x0 + dx)); i++) for (let j = -da; j <= da; j++) r = max(r, far[i * cols + (c + j) % cols]);
      return r;
    },
  };
  return b;
}

/** The tape: r is how far out things reach at NA angles; it comes back as the tight line round them, and that line's length. */
function taut(r) {
  let from = 0; for (let j = 1; j < NA; j++) if (r[j] > r[from]) from = j;
  const on = [], X = (j) => r[j % NA] * SIN[j % NA], Y = (j) => r[j % NA] * COS[j % NA];
  for (let j = from; j <= from + NA; j++) {
    while (on.length > 1) { const a = on[on.length - 2], b = on[on.length - 1]; if ((X(b) - X(a)) * (Y(j) - Y(a)) - (Y(b) - Y(a)) * (X(j) - X(a)) >= 0) on.pop(); else break; }
    on.push(j);
  }
  const line = new Float64Array(NA); let long = 0;
  for (let i = 1; i < on.length; i++) {
    const a = on[i - 1], b = on[i], ax = X(a), ay = Y(a), dx = X(b) - ax, dy = Y(b) - ay; long += hypot(dx, dy);
    for (let j = a; j < b; j++) line[j % NA] = j === a ? r[j % NA] : (ax * dy - ay * dx) / (SIN[j % NA] * dy - COS[j % NA] * dx);
  }
  return { line, long };
}
const roundOf = (r) => { let L = 0; for (let j = 0; j < NA; j++) { const k = (j + 1) % NA; L += hypot(r[j] * SIN[j] - r[k] * SIN[k], r[j] * COS[j] - r[k] * COS[k]); } return L; };

/** How far towards the hand a cuff can go. skin(x, t): how far out the skin is, mm; most: how far round the cuff is, at the most it gives.
 *  Gives { stop: the first x it cannot pass, or Infinity; girth: the most the tape reads up to `to` }. */
export function reach({ bulk, skin, most, to }) {
  const r = new Float64Array(NA); let girth = 0;
  for (let x = floor(bulk.from) - 1; x <= to; x++) {
    for (let j = 0; j < NA; j++) { const t = j / NA * 2 * PI; r[j] = max(skin(x, t), bulk.at(x, t)); }
    const { long } = taut(r); if (long > girth) girth = long; if (long + ROOM > most) return { stop: x, girth };
  }
  return { stop: Infinity, girth };
}

/** The cloth over it all, between x0 and x1 (mm along the arm): how far out its inside is at any place.
 *  under(x, t): what it may not touch. round: how far round the cloth is, or 0 for a sleeve that only has to clear what is under it.
 *  falls: how steeply it comes down beside what holds it up, as a slope: crisp cloth hardly bends, a knit drops at once.
 *  hang: which way is up, an angle round the arm: what the cloth has over hangs opposite. Gives at(x, t), and tight(x, t), without what hangs. */
export function lay({ x0, x1, under, round, falls, hang, gap = 0.5 }) {
  const n = ceil((x1 - x0) / ROW) + 1, step = (x1 - x0) / (n - 1), body = [], low = [];
  for (let i = 0; i < n; i++) { const r = new Float64Array(NA); for (let j = 0; j < NA; j++) r[j] = under(x0 + i * step, j / NA * 2 * PI) + gap; body.push(taut(r).line); }
  // beside what holds it up it comes down in a curve and then a slope: a knit at once, stiff cloth in a wide one, or low light would draw the watch on it as a disc
  const bend = min(28, 9 / falls), down = (d) => (d < bend ? falls * d * d / (2 * bend) : falls * (d - bend / 2));
  for (let i = 0; i < n; i++) { const r = new Float64Array(NA); for (let q = 0; q < n; q++) { const d = down(abs(i - q) * step); if (d > 30) continue; for (let j = 0; j < NA; j++) r[j] = max(r[j], body[q][j] - d); } low.push(taut(r).line); }
  const soft = (rows) => {
    const w = [0.06, 0.24, 0.4, 0.24, 0.06], a = rows.map((r) => { const o = new Float64Array(NA); for (let j = 0; j < NA; j++) for (let q = -2; q <= 2; q++) o[j] += w[q + 2] * r[(j + q + NA) % NA]; return o; });
    return a.map((_, i) => { const o = new Float64Array(NA); for (let q = -2; q <= 2; q++) { const r = a[clamp(i + q, 0, n - 1)]; for (let j = 0; j < NA; j++) o[j] += w[q + 2] * r[j]; } return o; });
  };
  let cloth = low;
  if (falls < 0.5) {
    // Stiff cloth takes no edge from what is under it: rounded off well, then raised, just as smoothly, by as much as it would sink into that.
    const m = Math.round(2.2 / falls), R = ceil(1.5 * m ** 0.5), often = (rows) => { let a = rows; for (let q = 0; q < m; q++) a = soft(a); return a; }; cloth = often(cloth);
    const sunk = cloth.map((r, i) => r.map((v, j) => max(0, body[i][j] - v))), along = sunk.map((_, i) => { const o = new Float64Array(NA); for (let q = max(0, i - R); q <= min(n - 1, i + R); q++) for (let j = 0; j < NA; j++) o[j] = max(o[j], sunk[q][j]); return o; });
    const lift = often(along.map((r) => r.map((_, j) => { let v = 0; for (let q = -R; q <= R; q++) v = max(v, r[(j + q + NA) % NA]); return v; }))); cloth = cloth.map((r, i) => r.map((v, j) => max(v + lift[i][j], body[i][j])));
  } else for (let pass = 0; pass < 3; pass++) { cloth = soft(cloth); const short = soft(cloth.map((r, i) => r.map((v, j) => max(0, body[i][j] - v)))); cloth = cloth.map((r, i) => r.map((v, j) => max(v + 1.4 * short[i][j], body[i][j]))); }
  const tight = cloth, over = cloth.map((r) => {
    if (!round || roundOf(r) >= round) return 0; let a = 0, b = 60;
    for (let q = 0; q < 20; q++) { const m = (a + b) / 2; if (roundOf(r.map((v, j) => v + m * (0.5 - 0.5 * cos(j / NA * 2 * PI - hang)))) < round) a = m; else b = m; } return a;
  });
  for (let pass = 0; pass < 4; pass++) { const was = over.slice(); for (let i = 0; i < n; i++) over[i] = (was[max(0, i - 1)] + 2 * was[i] + was[min(n - 1, i + 1)]) / 4; }
  const read = (x, t) => { const f = clamp((x - x0) / step, 0, n - 1.0001), i = f | 0, u = f - i, g = ((t / (2 * PI)) % 1 + 1) % 1 * NA, j = floor(g) % NA, v = g - floor(g), k = (j + 1) % NA, a = tight[i], b = tight[i + 1]; return [(a[j] * (1 - v) + a[k] * v) * (1 - u) + (b[j] * (1 - v) + b[k] * v) * u, over[i] * (1 - u) + over[i + 1] * u]; };
  return { at: (x, t) => { const [r, s] = read(x, t); return r + s * (0.5 - 0.5 * cos(t - hang)); }, tight: (x, t) => read(x, t)[0] };
}
