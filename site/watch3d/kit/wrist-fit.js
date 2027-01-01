// The wrist as numbers, and how a bracelet lies on it. Pure maths, no three.js, so node can check it (kit/wrist.js draws
// it; docs/watch3d-wrist-view.md explains it). Everything is in millimetres and in the watch's axes, seen along the arm:
// y across the wrist (12 o'clock is +y), z up out of the dial.
//
// A bracelet or strap was modelled round a loop of its own size. Here its inside line is measured from the finished watch
// (innerLine), the line it takes on this wrist is worked out (wrap), and `carry` moves any point of it from the one to the
// other: the same distance along the bracelet, the same height off the skin. A bracelet is made longer or shorter as a
// watchmaker does it, by whole links under the wrist (pitchOf finds how far apart they are); only what is then still
// missing, less than half a link, is spread over the links there. A strap keeps its length and slides through its buckle.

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

/** How far apart the links of a bracelet are, from where its pieces lie. pieces: [{ kind, u, long, size }]: pieces alike have
 *  the same kind; u is how far along the loop the middle of one is, long how much of the loop it covers, size how much it
 *  counts. from and to bound the stretch looked at. Returns { pitch, last }, last being the middle of the last link of the
 *  kind measured, or null where nothing repeats evenly, as on a strap. */
export function pitchOf(pieces, from, to) {
  const kinds = new Map();
  for (const p of pieces) if (p.u > from && p.u < to && p.long > 1.5 && p.long < 16) { if (!kinds.has(p.kind)) kinds.set(p.kind, []); kinds.get(p.kind).push(p); }
  const found = [];
  for (const list of kinds.values()) {
    list.sort((a, b) => a.u - b.u);
    const rows = []; let weight = 0;
    for (const p of list) { weight += p.size * p.long; if (!rows.length || p.u - rows[rows.length - 1] > 0.6) rows.push(p.u); }
    // the longest run of even steps
    let run = 1, most = 1, end = 0;
    for (let i = 2; i < rows.length; i++) { run = Math.abs((rows[i] - rows[i - 1]) / (rows[i - 1] - rows[i - 2]) - 1) < 0.14 ? run + 1 : 1; if (run >= most && run > 1) { most = run; end = i; } }
    if (most < 2) continue;
    const pitch = (rows[end] - rows[end - most]) / most;
    if (pitch > 3 && pitch < 16) found.push({ pitch, last: rows[end], weight });
  }
  // rows of a bracelet can repeat twice as often as others: a whole link is the longest step any of the larger parts takes
  const most = Math.max(...found.map(f => f.weight));
  const large = found.filter(f => f.weight > most * 0.3), pitch = Math.max(...large.map(f => f.pitch));
  const same = large.filter(f => f.pitch > pitch * 0.9);
  return same.length ? { pitch, last: Math.max(...same.map(f => f.last)) } : null;
}

/**
 * A link seen from above: which way it lies, and its two long edges. each(fn) calls fn(x, y, z) for its corners; way(y, z) is where
 * along the bracelet a point is. Returns { y, z, ty, tz, long, edges }: its middle, its own direction, how long it is that way,
 * and its edges at the least and the greatest x, each [x at the middle, how much x grows for a millimetre along it].
 */
export function outline(each, way) {
  let n = 0, y0 = 0, z0 = 0, u0 = 0, ty = 0, tz = 0, w0 = Infinity, w1 = -Infinity;
  each((x, y, z) => { n++; y0 += y; z0 += z; u0 += way(y, z); }); y0 /= n; z0 /= n; u0 /= n;
  each((x, y, z) => { const u = way(y, z) - u0; ty += u * (y - y0); tz += u * (z - z0); });
  const l = Math.hypot(ty, tz) || 1, on = (y, z) => (y - y0) * ty + (z - z0) * tz; ty /= l; tz /= l;
  each((x, y, z) => { const w = on(y, z); w0 = Math.min(w0, w); w1 = Math.max(w1, w); });
  // The furthest corners out, in 16 steps along it, and a string pulled tight round them: rounded ends do not touch it.
  const STEPS = 16, long = w1 - w0, far = [-1, 1].map(() => new Array(STEPS).fill(null));
  each((x, y, z) => { const w = on(y, z), i = Math.min(STEPS - 1, Math.floor((w - w0) / (long || 1) * STEPS)); far.forEach((f, k) => { const s = k ? 1 : -1; if (!f[i] || s * x > s * f[i][1]) f[i] = [w, x]; }); });
  const edges = far.map((f, k) => {
    const s = k ? 1 : -1, h = [];
    for (const p of f) { if (!p) continue; while (h.length > 1) { const [a, b] = h.slice(-2); if (s * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < 0) break; h.pop(); } h.push(p); }
    const read = (w) => { let i = 0; while (i < h.length - 2 && h[i + 1][0] < w) i++; const a = h[i], b = h[i + 1] || a; return a[1] + (b[1] - a[1]) * (b[0] > a[0] ? (w - a[0]) / (b[0] - a[0]) : 0); };
    const a = w0 + long * 0.15, b = w1 - long * 0.15, slope = b > a ? (read(b) - read(a)) / (b - a) : 0;
    return [read(a) - slope * a, slope];
  });
  return { y: y0, z: z0, ty, tz, long, edges };
}

/**
 * How a bracelet goes round this wrist. Everything is counted along the loop: u from the lug at 12, down that side, under the
 * wrist and up to the lug at 6.
 * @param {{ p, step, length }[]} lines  the inside line of its 6 o'clock and its 12 o'clock side, as modelled (innerLine)
 * @param {{ a, b, n }} section          the wrist (sectionOf)
 * @param {number} top                   the height of the skin under the middle of the watch
 * @param {number} lug                   how far out the lugs reach: up to there nothing moves
 * @param {number} loose                 how much longer than the wrist it is to be: it then hangs a little low underneath
 * @returns has: the length of the bracelet from lug to lug as modelled; needs: what this wrist takes; locate(y, z): u;
 *          height(y, z, u): how far the point is off the inside line; place(u): where along the finished line u has come to lie;
 *          sides: how far from each lug, 6 first, its links are in sight; carry(y, z, off): the point's place on the wrist, and
 *          how far it is turned, when the bracelet has slid by `off` mm there (tip: see layers below); ease(zones, extra): spreads what is still missing
 *          over the parts of the bracelet named, each [from, to] once slid, and returns how much that draws them out.
 */
export function wrap(lines, section, top, lug, loose = 0) {
  const mid = top - section.b, starts = lines.map(l => reach(l, lug));
  // the modelled loop as one line, from the middle of the watch round by 12, the bottom and 6
  const loop = even([...lines[1].p, ...lines[0].p.slice(0, -1).reverse().map(q => [-q[0], q[1]])]);
  const u0 = starts[1], has = loop.length - starts[0] - starts[1];
  const skin = [];
  for (let i = 0; i <= 720; i++) { const q = corner(section.a, section.b, section.n, i / 720 * Math.PI); skin.push([q[0], mid + q[1]]); }
  // From the lug the bracelet is pulled taut: straight to the point where it first lies flat on the skin.
  const halves = lines.map((line, k) => {
    const from = at(line, starts[k]); let touch = 0, best = -Infinity;
    for (let i = 0; i < skin.length; i++) {
      if (skin[i][1] < mid) break;
      if (skin[i][0] <= from[0] + 0.5) continue;
      const slope = (skin[i][1] - from[1]) / (skin[i][0] - from[0]);
      if (slope > best) { best = slope; touch = i; }
    }
    if (!touch) touch = skin.findIndex(q => q[1] <= mid);   // a wrist narrower than the lugs: straight down to its side
    return [[from[0], from[1]], ...skin.slice(touch)];
  });
  const hung = (d) => even([...halves[1], ...halves[0].slice(0, -1).reverse().map(q => [-q[0], q[1]])].map(q => (q[1] < mid ? [q[0], mid + (q[1] - mid) * (1 + d)] : q)));
  let worn = hung(0);
  if (loose > 0) { const goal = worn.length + loose; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; if (hung(d).length < goal) lo = d; else hi = d; } worn = hung(hi); }
  const needs = worn.length;
  // Round the side, and a little under: from here on nobody looking at the watch sees the links.
  const low = mid - section.b * 0.35, n = worn.p.length - 1;
  let a = 0, b = n; while (a < n && worn.p[a][1] > low) a++; while (b > 0 && worn.p[b][1] > low) b--;
  const sides = [(n - b) * worn.step, a * worn.step];

  const { p, step } = loop, last = p.length - 1, turnOf = (y, z) => { const t = Math.atan2(y, z - mid); return t < 0 ? t + 2 * Math.PI : t; };
  const angles = p.map((q, i) => (i === 0 ? 0 : i === last ? 2 * Math.PI : turnOf(q[0], q[1])));
  function locate(y, z) {
    // the nearest point of the inside line: a first guess from the angle, then downhill
    const t = turnOf(y, z);
    let lo = 0, hi = last;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (angles[m] < t) lo = m; else hi = m; }
    let i = lo, d = (p[i][0] - y) ** 2 + (p[i][1] - z) ** 2;
    for (const way of [1, -1]) for (;;) {
      const j = i + way; if (j < 0 || j > last) break;
      const e = (p[j][0] - y) ** 2 + (p[j][1] - z) ** 2; if (e >= d) break; i = j; d = e;
    }
    const g = Math.max(0, i - 1), h = Math.min(last, i + 1), q = p[g], r = p[h], uy = r[0] - q[0], uz = r[1] - q[1], ul = uy * uy + uz * uz || 1;
    return Math.max(0, Math.min(loop.length, (g + ((y - q[0]) * uy + (z - q[1]) * uz) / ul * (h - g)) * step)) - u0;
  }
  let zones = [], scale = 1;
  const along = (w) => { let t = w; for (const [f, e] of zones) t += (Math.max(f, Math.min(e, w)) - f) * (scale - 1); return t; };
  const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  return {
    has, needs, sides, worn, locate, place: along,
    built: (u) => at(loop, Math.max(0, Math.min(loop.length, u + u0))),      // the inside line as it was modelled: [y, z, and the way out of the loop]
    height(y, z, u) { const b = at(loop, u + u0); return (y - b[0]) * b[2] + (z - b[1]) * b[3]; },
    ease(parts, extra) {
      zones = parts.filter(([f, e]) => e > f);
      const long = zones.reduce((s, [f, e]) => s + e - f, 0);
      scale = long ? Math.max(0.2, 1 + (needs - has - extra) / long) : 1;
      return scale;
    },
    carry(y, z, off = 0, u = locate(y, z), tip = null) {
      if (u <= 0 || u >= has) return [y, z, 0];
      let lean = 0;
      if (tip) {
        // turned about the strap's own underside, then raised or lowered with it
        const b = at(loop, u + u0), [low, by, a] = tip(u), c = Math.cos(a), s = Math.sin(a), py = b[0] + b[2] * low, pz = b[1] + b[3] * low, dy = y - py, dz = z - pz;
        y = py + b[2] * by + dy * c - dz * s; z = pz + b[3] * by + dy * s + dz * c; lean = a;
      }
      const was = at(loop, u + u0), now = at(worn, along(u + off)), k = smooth(Math.min(u, has - u) / 7);
      let turn = Math.atan2(now[3], now[2]) - Math.atan2(was[3], was[2]);
      turn = (turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI))) * k;
      // the place across and off the inside line, carried over
      const dy = y - was[0], dz = z - was[1], c = Math.cos(turn), s = Math.sin(turn);
      const oy = was[0] + (now[0] - was[0]) * k, oz = was[1] + (now[1] - was[1]) * k;
      return [oy + dy * c - dz * s, oz + dy * s + dz * c, turn + lean];
    },
  };
}

/** How a strap that slides through its buckle climbs. Its long half lies on the skin, then over the buckle's bar and on top of the
 *  short half. That climb belongs to the buckle, not to the leather: slid along, each bit of the long half takes the height of
 *  the place it comes to. long and short: [u, height] of many points of the two halves; end: which end of the loop the long
 *  half hangs from, 1 for has. Returns rise(by): the `tip` for carry when it slides by `by` past the buckle: u -> [the height
 *  of its underside as built, how much higher it is to be, how far it is to be turned]; low(u): that height; tail: its free end. */
export function layers(long, short, has, end) {
  const n = Math.ceil(has) + 1, bin = (list, start, best) => { const r = new Array(n).fill(start); for (const [u, h] of list) { const i = Math.round(u); if (i >= 0 && i < n) r[i] = best(r[i], h); } return r; };
  const under = bin(long, Infinity, Math.min), over = bin(short, -Infinity, Math.max), up = end ? 1 : -1;
  let tail = end ? 0 : n - 1; while (tail >= 0 && tail < n && !Number.isFinite(under[tail])) tail += up;
  for (let i = tail; i >= 0 && i < n; i += up) if (!Number.isFinite(under[i])) under[i] = under[i - up];
  // past its free end it would go on over the short half, as far off it as it lies at the end
  const k = tail + 3 * up, rest = under[k] - (Number.isFinite(over[k]) ? over[k] : under[k]);
  for (let i = k - up; i >= 0 && i < n; i -= up) under[i] = Number.isFinite(over[i]) ? Math.max(over[i] + rest, under[i + up] - 0.25) : under[i + up];
  const G = [0.03, 0.11, 0.22, 0.28, 0.22, 0.11, 0.03], line = under.map((_, i) => G.reduce((s, g, j) => s + g * under[Math.max(0, Math.min(n - 1, i + j - 3))], 0));
  const low = (u) => { const f = Math.max(0, Math.min(n - 1.001, u)), i = Math.floor(f); return line[i] + (line[i + 1] - line[i]) * (f - i); };
  const slope = (u) => Math.atan((low(u + 1) - low(u - 1)) / 2);
  return { low, tail, rise: (by) => (u) => [low(u), low(u + by) - low(u), slope(u + by) - slope(u)] };
}

/** A strap whose free end is tucked in under its short half, not on top: slid along, that end leaves from there, and the short half comes
 *  down to the skin where it lay. body, held: [u, height] of many points of the short half, and of what is fastened to it (a clasp, its
 *  blade); free(u, slid): the height of the underside of the free end where there is some at u, as built or once slid, else Infinity; round:
 *  how far the skin is from the middle of the wrist. Returns the `tip` for carry for all that is on the short half, as layers() does for
 *  the long one; or null for a strap whose end lies on top, or where it comes down by less than half a millimetre. */
export function settles(body, held, free, has, round) {
  const n = Math.ceil(has) + 1, bin = (list) => { const r = new Array(n).fill(Infinity); for (const [u, h] of list) { const i = Math.round(u); if (i >= 0 && i < n) r[i] = Math.min(r[i], h); } return r; };
  const own = bin(body), on = bin(held), last = own.findLastIndex(Number.isFinite), first = own.findIndex(Number.isFinite); if (first < 0) return null;
  let lap = 0, under = 0; own.forEach((h, i) => { const f = free(i, false); if (Number.isFinite(h) && Number.isFinite(f)) { lap++; if (h - f > 0.5) under++; } });
  if (under < 10 || under < lap / 2) return null;      // tucked in under at least half of where the two lay over each other
  for (let i = 0; i < n; i++) if (!Number.isFinite(own[i])) own[i] = own[i < first ? first : i > last ? last : i - 1];
  const G = [0.03, 0.11, 0.22, 0.28, 0.22, 0.11, 0.03], soft = (r) => r.map((_, i) => G.reduce((s, g, j) => s + g * r[Math.max(0, Math.min(n - 1, i + j - 3))], 0)), line = soft(own);
  // What it lies on, each as high as it was built. Pulled taut over that, it leaves for the skin along a straight line, which meets a round wrist so.
  const stands = line.map((h, i) => (i > last ? h : Math.max(0, h - Math.min(h, on[i], free(i, true))))), lies = line.map((_, i) => {
    let most = 0; for (let j = 0; j < n; j++) if (stands[j] > 0.02) most = Math.max(most, Math.sqrt(2 * round * stands[j]) - Math.abs(i - j)); return most * most / (2 * round); });
  const now = soft(line.map((h, i) => Math.min(h, lies[i])));
  if (!line.some((h, i) => h - now[i] > 0.5)) return null;
  const read = (r, u) => { const f = Math.max(0, Math.min(n - 1.001, u)), i = Math.floor(f); return r[i] + (r[i + 1] - r[i]) * (f - i); }, slope = (r, u) => Math.atan((read(r, u + 1) - read(r, u - 1)) / 2);
  return (u) => [read(line, u), read(now, u) - read(line, u), slope(now, u) - slope(line, u)];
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
