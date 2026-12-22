// The wrist as numbers, and how a bracelet lies on it. Pure maths, no three.js, so node can check it (kit/wrist.js draws
// it; docs/watch3d-wrist-view.md explains it). Everything is in millimetres and in the watch's axes, seen along the arm:
// y across the wrist (12 o'clock is +y), z up out of the dial.
//
// A bracelet or strap was modelled round a loop of its own size. Here its inside line is measured from the finished watch
// (innerLine), the line it would take on this wrist is worked out (path), and `carry` moves any point of it from the one
// to the other: the same distance along the bracelet, the same height off the skin. From the lugs until it is round the
// side of the wrist no length changes, so links keep their size. Under the wrist, where the links an owner would add or
// take out are, the rest is drawn out or pushed together to meet at the clasp.

/** The wrist this is drawn for: its girth, and its width and depth, which every other size keeps in proportion. */
export const GIRTH = 193, WIDE = 62, DEEP = 51, LEAST = 130, MOST = 230;

/** A point of the section |y/a|^n + |z/b|^n = 1 at the angle t. */
const corner = (a, b, n, t) => {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(s) * Math.abs(s) ** (2 / n), b * Math.sign(c) * Math.abs(c) ** (2 / n)];
};
/** The way round that section, measured. */
export function girthOf(a, b, n, steps = 4000) {
  let sum = 0, p = corner(a, b, n, 0);
  for (let i = 1; i <= steps; i++) { const q = corner(a, b, n, i / steps * 2 * Math.PI); sum += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
  return sum;
}
// An ellipse 62 by 51 is only 178 mm round, a box 226: a wrist is between them, flat on top with round sides. How square
// (n) follows from the girth: 3.24.
export const SQUARE = (() => {
  let lo = 2, hi = 6;
  for (let i = 0; i < 40; i++) { const n = (lo + hi) / 2; if (girthOf(WIDE / 2, DEEP / 2, n) < GIRTH) lo = n; else hi = n; }
  return (lo + hi) / 2;
})();
/** The section of a wrist `mm` round: half its width and depth, and how square it is. */
export const sectionOf = (mm) => ({ a: WIDE / 2 * mm / GIRTH, b: DEEP / 2 * mm / GIRTH, n: SQUARE });
/** How far the skin is from the middle of the wrist in the direction (y, z). */
export function radiusOf({ a, b, n }, y, z) {
  const l = Math.hypot(y, z) || 1;
  return (Math.abs(y / l / a) ** n + Math.abs(z / l / b) ** n) ** (-1 / n);
}

// ---- Lines: { p: points at even steps, step, length }. Each runs from the top of the wrist down one side to its bottom,
// with y counted outwards, so both sides of a bracelet use the same sums.
const STEP = 0.5;
function even(points) {
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = at[at.length - 1], n = Math.max(2, Math.round(length / STEP)), p = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = length * i / n;
    while (k < at.length - 2 && at[k + 1] < s) k++;
    const f = (s - at[k]) / (at[k + 1] - at[k] || 1), u = points[k], v = points[k + 1];
    p.push([u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]);
  }
  return { p, step: length / n, length };
}
/** The point at distance s along a line and its outward normal there: [y, z, ny, nz]. */
function at(line, s) {
  const { p, step } = line, last = p.length - 1, f = Math.max(0, Math.min(last - 1e-6, s / step)), i = Math.floor(f), k = f - i;
  const u = p[i], v = p[i + 1];
  // the direction, over a few millimetres either side: a bracelet turns gradually even where the line under it does not
  const w = Math.round(2.5 / step), lo = p[Math.max(0, i - w)], hi = p[Math.min(last, i + 1 + w)];
  let ty = hi[0] - lo[0], tz = hi[1] - lo[1]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
  return [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, -tz, ty];
}

/** The inside line of a finished loop, one side of it. `near` holds, for equal steps of angle round (0, mid) from straight
 *  up to straight down, the least distance of any part of the watch (Infinity where there is none). */
export function innerLine(near, mid) {
  const n = near.length, r = near.slice();
  for (let i = 0; i < n; i++) {
    if (Number.isFinite(r[i])) continue;
    let a = i - 1, b = i + 1;
    while (a >= 0 && !Number.isFinite(near[a])) a--;
    while (b < n && !Number.isFinite(near[b])) b++;
    r[i] = a < 0 ? near[b] : b >= n ? near[a] : near[a] + (near[b] - near[a]) * (i - a) / (b - a);
  }
  // The room inside a loop has no hollows in its outline: gaps between links and the curl of a clasp are bridged. In polar
  // terms the outline bulges, so each point is pulled in to the chords of its neighbours.
  const pts = r.map((v, i) => { const t = (i + 0.5) / n * Math.PI; return [v * Math.sin(t), mid + v * Math.cos(t)]; });
  const low = pts.map((_, i) => { let m = Infinity; for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) m = Math.min(m, r[k]); return m; });
  const soft = low.map((_, i) => {
    let s = 0, w = 0;
    for (let k = -4; k <= 4; k++) { let j = i + k; if (j < 0) j = -j - 1; if (j >= n) j = 2 * n - 1 - j; const g = Math.exp(-k * k / 6); s += low[j] * g; w += g; }
    return s / w;
  });
  const line = soft.map((v, i) => { const t = (i + 0.5) / n * Math.PI; return [v * Math.sin(t), mid + v * Math.cos(t)]; });
  return even([[0, line[0][1]], ...line, [0, line[n - 1][1]]]);
}

/** Where along a line y first reaches `y` (from the top), or its widest point if it never does. */
export function reach(line, y) {
  let best = 0;
  for (let i = 0; i < line.p.length; i++) { if (line.p[i][0] >= y) return i * line.step; if (line.p[i][0] > line.p[best][0]) best = i; }
  return best * line.step;
}

/**
 * How one side of a bracelet goes round this wrist.
 * @param {{ p, step, length }} line  its inside line as modelled (innerLine)
 * @param {{ a, b, n }} section       the wrist (sectionOf)
 * @param {number} top                the height of the skin under the middle of the watch
 * @param {number} lug                how far out the lugs reach: up to there nothing moves
 * @returns {{ start, side, scale, short, carry(y, z): [y, z, turn] }}  carry takes a point (y outwards) to its place on
 *          the wrist and says how far it is turned, in radians; short is how many millimetres of bracelet this wrist needs
 *          more than was modelled on this side (fewer, if negative), and scale how much the links underneath are drawn out.
 */
export function path(line, section, top, lug) {
  const start = reach(line, lug), from = at(line, start), mid = top - section.b;
  const skin = [];
  for (let i = 0; i <= 720; i++) { const q = corner(section.a, section.b, section.n, i / 720 * Math.PI); skin.push([q[0], mid + q[1]]); }
  // From the lug the bracelet is pulled taut: straight to the point where it first lies flat on the skin.
  let touch = 0, best = -Infinity;
  for (let i = 0; i < skin.length; i++) {
    if (skin[i][1] < mid) break;
    if (skin[i][0] <= from[0] + 0.5) continue;
    const slope = (skin[i][1] - from[1]) / (skin[i][0] - from[0]);
    if (slope > best) { best = slope; touch = i; }
  }
  if (!touch) touch = skin.findIndex(q => q[1] <= mid);   // a wrist narrower than the lugs: straight down to its side
  const worn = even([[from[0], from[1]], ...skin.slice(touch)]);
  // Round the side, and a little under: from here on nobody looking at the watch sees the links.
  let side = 0;
  for (let i = 0; i < worn.p.length; i++) if (worn.p[i][1] <= mid - section.b * 0.35) { side = i * worn.step; break; }
  const has = line.length - start, needs = worn.length;
  side = Math.min(side, has * 0.75);
  // The clasp keeps its own length as well, unless that leaves too little to give.
  const clasp = Math.min(18, (has - side) * 0.3, (needs - side) * 0.3);
  const scale = (needs - side - clasp) / (has - side - clasp);
  const along = (s) => (s <= side ? s : s >= has - clasp ? needs - (has - s) : side + (s - side) * scale);
  const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  const { p, step } = line, last = p.length - 1;
  const angles = p.map(q => Math.atan2(q[0], q[1] - mid));
  function carry(y, z) {
    // the nearest point of the inside line: a first guess from the angle, then downhill
    const t = Math.atan2(y, z - mid);
    let lo = 0, hi = last;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (angles[m] < t) lo = m; else hi = m; }
    let i = lo, d = (p[i][0] - y) ** 2 + (p[i][1] - z) ** 2;
    for (const way of [1, -1]) for (;;) {
      const j = i + way; if (j < 0 || j > last) break;
      const e = (p[j][0] - y) ** 2 + (p[j][1] - z) ** 2; if (e >= d) break; i = j; d = e;
    }
    const a = p[Math.max(0, i - 1)], b = p[Math.min(last, i + 1)], uy = b[0] - a[0], uz = b[1] - a[1], ul = uy * uy + uz * uz || 1;
    const s = Math.max(0, Math.min(line.length, (Math.max(0, i - 1) + ((y - a[0]) * uy + (z - a[1]) * uz) / ul * (Math.min(last, i + 1) - Math.max(0, i - 1))) * step));
    if (s <= start) return [y, z, 0];
    const was = at(line, s), now = at(worn, along(s - start)), k = ease((s - start) / 7);
    // the place across and off the inside line, carried over
    const dy = y - was[0], dz = z - was[1], h = dy * was[2] + dz * was[3], g = dy * was[3] - dz * was[2];
    const turn = (Math.atan2(now[2], now[3]) - Math.atan2(was[2], was[3])) * k;
    const c = Math.cos(turn), q = Math.sin(turn), ny = was[2] * c + was[3] * q, nz = was[3] * c - was[2] * q;
    const oy = was[0] + (now[0] - was[0]) * k, oz = was[1] + (now[1] - was[1]) * k;
    return [oy + ny * h + nz * g, oz + nz * h - ny * g, turn];
  }
  return { start, side, scale, short: needs - has, carry, worn };
}

/** Where the skin is under the middle of the watch: against the case back, or lower if the lugs would else be in it. */
export function topOf(section, back, lines, lug) {
  let top = back + 0.25;   // skin gives a little
  for (const line of lines) {
    const p = at(line, reach(line, lug)), y = Math.min(p[0], section.a * 0.97);
    const fall = section.b * (1 - (1 - (y / section.a) ** section.n) ** (1 / section.n));
    if (p[0] < section.a) top = Math.min(top, p[1] + fall + 0.6);   // and gives as much under a strap that sets off steeply
  }
  return top;
}
