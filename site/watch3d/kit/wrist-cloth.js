// What the arm of the wrist view wears, as numbers: sleeves, cuffs, hems and buttons as one triangle mesh. No three.js, so node
// can check it; the cloth itself is wrist-shirt.js. How the cloth lies comes from the tables of tools/drape.mjs: how far it stands
// off the skin, along the arm and round it. Everything sewn (a cuff's height, a hem, a button) is in true millimetres on any wrist;
// how wide and long a sleeve is goes with the arm it is cut for.
import { reach, lay } from './wrist-over.js';

const D = Math.PI / 180, { min, max, abs, hypot, sin, cos, floor, exp, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** The parts a corner may belong to; wrist-shirt.js draws each its own way. */
export const PART = { sleeve: 0, cuff: 1, button: 2, over: 3, overButton: 4, rib: 5, lining: 6, binding: 7 };
// Where a cuff is slit and buttoned, in degrees round the arm: 0 the back of the hand, 90 the little finger's side.
const SLIT = 112, UPWARDS = Math.atan2(0.3, 0.954);

/** How each garment is cut, by the word a fabric in wrist-look.js names it with.
 *  long, short   the drape table of its sleeve
 *  cuff          a band the long sleeve is gathered to: high and thick in mm; how far round it is: more, mm longer than the wrist is round, or
 *                ease, times it; give: how many times that a knitted or elastic one stretches to, to go over a watch and grip it; falls: how
 *                steeply it comes down beside a watch it lies on; button: how wide, buttons: how many
 *  hem           a short sleeve's: high; rib: it is a knitted band
 *  roll          a sleeve turned up on the forearm: where its lower edge is (on the arm as drawn), how high the turned part and how thick
 *  gathers       how many small ones the sleeve is drawn into its cuff with
 *  over          a jacket over it: its table, and how much of the cuff it leaves showing */
const BARREL = { high: 64, thick: 2.4, more: 40, falls: 0.32, button: 10.5 };
export const GARMENTS = {
  tee: { long: 'knit', short: 'short', cuff: { high: 52, thick: 1.6, ease: 1.07, give: 1.5, falls: 0.95, rib: true }, hem: { high: 20, thick: 1.3 } },
  polo: { long: 'knit', short: 'short', cuff: { high: 34, thick: 1.8, ease: 1.08, give: 1.5, falls: 0.95, rib: true }, hem: { high: 26, thick: 1.9, rib: true } },
  oxford: { long: 'shirt', short: 'short', cuff: { high: 62, thick: 2, more: 46, falls: 0.42, button: 10.5 }, hem: { high: 24, thick: 1.5 } },
  dress: { long: 'dress', cuff: BARREL },
  rolled: { long: 'rolled', roll: { from: -104, high: 54, thick: 6.4 }, cuff: BARREL },
  blouse: { long: 'blouse', gathers: 44, cuff: { high: 36, thick: 1.5, more: 44, falls: 0.6, button: 8.5, buttons: 2 } },
  suit: { long: 'dress', cuff: BARREL, over: { drape: 'jacket', shows: 12, thick: 3, button: 15 } },
  fleece: { long: 'fleece', cuff: { high: 13, thick: 4.2, ease: 1.1, give: 1.5, falls: 0.6, bound: true } },
};

/** The tables' rows lie closer near the cuff. */
const ROWOF = (s) => (-0.55 + Math.sqrt(0.3025 + 1.8 * max(0, s))) / 0.9;

/** The tailor for one arm (what makeArm gave). */
export function makeTailor(arm) {
  // the skin, from the axis out, every 4 mm and 4 degrees, so that a sleeve is cut again in milliseconds
  const FIRST = 60, RA = 90, TOP = arm.LAST, RX = Math.ceil((FIRST - TOP) / 4) + 2, skin = new Float32Array(RX * RA);
  for (let i = 0; i < RX; i++) for (let j = 0; j < RA; j++) skin[i * RA + j] = arm.skinOut(FIRST - i * 4, j * 4)[2];
  const skinAt = (x, t) => {
    const f = clamp((FIRST - x) / 4, 0, RX - 1.001), i = f | 0, u = f - i, g = ((t / D / 4) % RA + RA) % RA, j = floor(g) % RA, v = g - floor(g), k = (j + 1) % RA, o = i * RA, p = o + RA;
    return (skin[o + j] * (1 - v) + skin[o + k] * v) * (1 - u) + (skin[p + j] * (1 - v) + skin[p + k] * v) * u;
  };
  const spline = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  /** A table as a smooth height at (x, angle), and how deep in a fold that is: the height less what lies round it. */
  function heights(T) {
    if (T.at) return T.at;
    if (!T.high) { const s = atob(T.packed); T.high = new Float32Array(s.length); let v = 0; for (let i = 0; i < s.length; i++) { v = (v + s.charCodeAt(i)) & 255; T.high[i] = (v / 25) ** 2; } }
    const { rows: R, cols: C, high } = T, low = new Float32Array(R * C), n = 7;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { let s = 0, w = 0; for (let a = -n; a <= n; a += 1) for (let b = -n; b <= n; b += 1) { const ii = i + a; if (ii < 0 || ii >= R) continue; const g = exp(-(a * a + b * b) / 18); s += g * high[ii * C + (j + b + C) % C]; w += g; } low[i * C + j] = s / w; }
    return T.at = (x, t) => {
      const u = clamp(ROWOF((x - T.from) / (T.to - T.from)), 0, 1) * (R - 1), v = ((t / (2 * PI)) % 1 + 1) % 1 * C, i = floor(u), j = floor(v), a = spline(u - i), b = spline(v - j); let h = 0, m = 0;
      for (let p = 0; p < 4; p++) { const o = clamp(i + p - 1, 0, R - 1) * C; for (let q = 0; q < 4; q++) { const w = a[p] * b[q], c = o + (j + q - 1 + C) % C; h += w * high[c]; m += w * low[c]; } }
      return [h, h - m];
    };
  }

  /** Cuts a garment: see the end of it for what comes back.
   * which: its word; long: with long sleeves; k: this wrist over the one the arm is drawn for; edge: where along the
   *  arm its cuff ends, mm from the middle of the watch; drapes: the tables; fine: 1, or less for fewer corners; bulk: the watch as
   *  wrist-over.js has it, if the cuff goes over it.
   *  Gives { position, normal, cloth, run, index }: cloth is (mm along from the edge, mm round from the top, how open to the light, part),
   *  run how far along the cloth itself, folds and all. mouth: over a watch, the inside of the cuff in rings from its edge inwards. */
  function cut({ which, long, k, edge, drapes, fine = 1, bulk = null }) {
    const G = GARMENTS[which], pos = [], cloth = [], run = [], index = [], n0 = [0, 0, 0];
    const put = (X, t, r) => { const p = [X, r / k * sin(t), r / k * cos(t)]; arm.bend(p, n0); pos.push(p[0] * k, p[1] * k, p[2] * k); };
    /** A net of rows by columns, columns round the arm from the seam underneath to itself. at(i, j) puts a corner and gives [along, open, part]. */
    const net = (rows, angles, at) => {
      const o = pos.length / 3, w = angles.length, W = Math.round((G.gathers ? 14 : 5) * fine), step = new Float64Array(w);
      for (let i = 0; i < rows; i++) {
        const from = pos.length / 3, said = [];
        for (let j = 0; j < w; j++) said.push(at(i, angles[j], j));
        let mid = 0; while (mid < w - 1 && angles[mid] < 0) mid++;
        const far = (a, b) => hypot(pos[3 * a] - pos[3 * b], pos[3 * a + 1] - pos[3 * b + 1], pos[3 * a + 2] - pos[3 * b + 2]), round = new Array(w).fill(0);
        for (let j = mid + 1; j < w; j++) round[j] = round[j - 1] + far(from + j, from + j - 1);
        for (let j = mid - 1; j >= 0; j--) round[j] = round[j + 1] - far(from + j, from + j + 1);
        for (let j = 0; j < w; j++) cloth.push(said[j][0], round[j], said[j][1], said[j][2]);
        if (i) for (let j = 0; j < w; j++) step[j] = far(from + j, from + j - w);      // neighbouring threads go the same way: the mean of a few
        for (let j = 0; j < w; j++) { if (!i) { run.push(said[j][0]); continue; } let q = 0; for (let a = -W; a <= W; a++) q += step[(j + a + w - 1) % (w - 1)]; run.push(run[from + j - w] + q / (2 * W + 1)); }
        if (i) for (let j = 0; j + 1 < w; j++) { const a = o + (i - 1) * w + j, b = a + 1, c = a + w, d = c + 1; index.push(a, b, c, b, d, c); }
      }
    };
    const evenly = (n) => Array.from({ length: n + 1 }, (_, j) => (-1 + 2 * j / n) * PI), N = Math.round(128 * fine);
    const worldOf = (x) => x / k;      // mm along the arm to the arm's own measure
    /** A band round the arm: rests on top of it, hangs open below, and is as far round as it is cut. */
    const band = (x0, x1, round) => {
      const rows = 6, S = []; for (let i = 0; i <= rows; i++) { const X = worldOf(x0 + (x1 - x0) * i / rows); const r = (t, s) => k * skinAt(X, t) + 1.2 + s * (0.5 - 0.5 * cos(t - UPWARDS));
        let lo = 0, hi = 60; for (let q = 0; q < 22; q++) { const m = (lo + hi) / 2; let L = 0, o = null; for (let j = 0; j <= 60; j++) { const t = j * 6 * D, u = r(t, m), c = [u * sin(t), u * cos(t)]; if (o) L += hypot(c[0] - o[0], c[1] - o[1]); o = c; } if (L < round) lo = m; else hi = m; } S.push(lo); }
      return (x, t) => { const f = clamp((x - x0) / (x1 - x0), 0, 1) * rows, i = min(rows - 1, f | 0), s = S[i] + (S[i + 1] - S[i]) * (f - i); return k * skinAt(worldOf(x), t) + 1.2 + s * (0.5 - 0.5 * cos(t - UPWARDS)); };
    };
    /** An edge that is folded back: its inside, the fold, its outside. base(x, t): the inside's radius. */
    const folded = (x0, high, thick, base, angles, part, { deep = 34, over = () => 0, inner = part, closed = true, row = 7, sway = null } = {}) => {
      const prof = []; for (const d of row < 7 ? Array.from({ length: Math.ceil(deep / row) }, (_, i) => deep - (deep - 3) * i / (Math.ceil(deep / row) - 1)) : [deep, deep * 0.6, deep * 0.3, deep * 0.12, 3]) prof.push([d, 0, d]); const inside = prof.length; const r = thick / 2;
      for (const a of [-60, -25, 10, 45, 80]) prof.push([r - r * cos(a * D), r + r * sin(a * D), 0]);
      const rows = max(4, Math.round(high / row)); for (let i = 1; i <= rows; i++) prof.push([r + (high - r) * i / rows, thick, 0]);
      if (closed) { prof.push([high + 0.5, thick * 0.72, 0]); prof.push([high + 0.3, thick * 0.1, 0]); }
      net(prof.length, angles, (i, t) => { const [d, o, dark] = prof[i], X = x0 - d + (sway ? sway(t) : 0); put(worldOf(X), t, base(X, t) + o + (o > 0.02 ? over(t) * min(1, o / thick) : 0)); return [d, dark ? 0.2 + 0.75 * exp(-dark / 9) : i > prof.length - 2 && closed ? 0.5 : 1, i < inside ? inner : part]; });
    };
    const discs = (list, part, wide) => {
      for (const [x, t, r] of list) {
        const a = [], P = (X, T, R) => { const p = [worldOf(X), R / k * sin(T), R / k * cos(T)]; arm.bend(p, n0); return p.map(q => q * k); };
        const c = P(x, t, r), ex = P(x - 1, t, r).map((q, i) => q - c[i]), ez = P(x, t, r + 1).map((q, i) => q - c[i]), ey = [ez[1] * ex[2] - ez[2] * ex[1], ez[2] * ex[0] - ez[0] * ex[2], ez[0] * ex[1] - ez[1] * ex[0]];
        const R = wide / 2, prof = [[0, 1.5], [R * 0.62, 1.5], [R * 0.74, 2.1], [R * 0.9, 2.2], [R, 1.6], [R, 0.4], [R * 0.8, -0.4]], n = 22, o = pos.length / 3;
        for (const [q, h] of prof) for (let j = 0; j <= n; j++) { const w = j / n * 2 * PI, u = q * cos(w), v = q * sin(w); for (let m = 0; m < 3; m++) a[m] = c[m] + ex[m] * u + ey[m] * v + ez[m] * h; pos.push(...a); cloth.push(u, v, h < 0.5 ? 0.45 : 1, part); run.push(u); }
        for (let i = 1; i < prof.length; i++) for (let j = 0; j < n; j++) { const p = o + (i - 1) * (n + 1) + j, q = p + n + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
      }
    };
    const arc = (to, f) => { let L = 0, o = null; for (let j = 0; j <= 40; j++) { const t = to * j / 40, r = f(t), c = [r * sin(t), r * cos(t)]; if (o) L += hypot(c[0] - o[0], c[1] - o[1]); o = c; } return L; };
    const lengthAt = (x) => arc(2 * PI, (t) => k * skinAt(worldOf(x), t));      // how far round the arm is there
    let wrap = null, slitAt = [0, 0], mouth = null;       // how far out the outermost cloth is at (mm along, angle); how far round the slit lies, on the cuff and above it
    const LAST = arm.LAST, sweepRows = (X0, n, to = LAST) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n; return X0 + (to - X0) * (0.42 * s + 0.58 * s ** 2.2); });
    /** The sleeve from X0 up the arm, by its table laid so that the table's end comes to X0. start(x, t): the radius it has there; flush: it goes on from
     *  a fold with no seam. off: how far out besides, or { at(x, t) }. */
    const sleeve = (T, X0, part, off, start, least = null, angles = evenly(N), rows = Math.round((long ? 132 : 70) * fine), to = LAST) => {
      const at = heights(T), xs = sweepRows(X0, rows, to), slide = T.from - X0;
      net(xs.length, angles, (i, t) => {
        const X = xs[i], w = 1 - ease(0, 170, X0 - X), [h, deep] = at(X + slide * w, t), mm = (X0 - X) * k; let r = k * (skinAt(X, t) + h);
        let open = min(1.06, 1 + deep * 0.075); if (open < 1) open = 0.62 + 0.38 * exp((open - 1) / 0.38);      // never black: light comes through cloth
        if (start) { const e = ease(0, 14, mm); r = start(X * k, t) * (1 - e) + r * e; if (!start.flush) open *= 0.55 + 0.45 * ease(0, 7, mm); }
        if (G.gathers) {      // drawn into the cuff: many small folds, deepest at the seam and gone a few centimetres up
          const n = 1.9 * sin(3 * t + 0.6) + 1.2 * sin(7 * t) + 0.5 * sin(mm / 9 + 5 * t), a = G.gathers * t + n, d = exp(-mm / 30) * ease(1, 7, mm), c = sin(a) + 0.35 * sin(Math.round(2.3 * G.gathers) * t + 2.3 * n + 1);      // whole waves, so that they meet at the seam
          r += d * (1.3 + 1.5 * c); open *= 1 - 0.3 * d * max(0, -c);
        }
        if (least) { const m = least(X * k, t); if (r < m + 2) { const e = clamp((m + 2 - r) / 4, 0, 1); r = max(r, m) + e * 0.6; } }
        put(X, t, max(r, k * skinAt(X, t) + 1.3) + (off.at ? off.at(X * k, t) : off)); return [mm + (start ? 0 : 0), open, part];
      });
      return (x, t) => { const X = worldOf(x), w = 1 - ease(0, 170, X0 - X); return max(k * (skinAt(X, t) + at(X + slide * w, t)[0]), least ? least(x, t) + 0.6 : 0) + off; };      // over a watch, as high as it lies on that
    };
    if (!long) {
      const T = drapes[G.short], X0 = T.from, x0 = X0 * k, at = heights(T), out = (x, t) => k * (skinAt(worldOf(x), t) + at(worldOf(x), t)[0]);
      const { high, thick, rib } = G.hem, a = evenly(N);
      wrap = (x, t) => out(x, t) + thick;
      folded(x0, high, thick, (x, t) => out(x, t) - thick * 0.3, a, rib ? PART.rib : PART.cuff, { deep: 60, inner: rib ? PART.rib : PART.sleeve });
      sleeve({ ...T, from: worldOf(x0 - high + 3), at: heights(T) }, worldOf(x0 - high + 3), PART.sleeve, thick * 0.35, null);      // lies where the table has it: the hem is part of the sleeve
    } else if (G.roll) {
      // Turned up two and a half times: the outermost turn is the cuff itself, wrong side out, and the edge of the turn before it looks out above.
      const { from: X0, high, thick } = G.roll, x0 = X0 * k, x1 = x0 - high, T = drapes[G.long], slit = SLIT * D, tape = band(x0, x1 - 14, lengthAt(x1) + 15), a = [...evenly(N).filter(t => abs(t - slit) > 0.03), slit - 0.004, slit + 0.004].sort((p, q) => p - q);
      const wave = (t, s) => sin(2 * t + s) + 0.6 * sin(3 * t + 2.1 * s) + 0.35 * sin(5 * t + 4 * s), loose = (x, t) => tape(x, t) + 0.9 + 0.55 * wave(t, 1.3) + 0.5 * sin((x0 - x) / 9 + 2 * wave(t, 0.4));
      const lap = (t) => (t < slit ? 1.6 * ease(slit - 50 * D, slit - 20 * D, t) : 0), sway = (t) => 1.7 * wave(t, 2.6);
      folded(x0, high + 8, thick * 0.55, loose, a, PART.cuff, { deep: 44, row: 3.5, sway: (t) => 1.7 * wave(t, 2.6) + 1.1 * wave(t, 5), inner: PART.sleeve });      // the turn before
      folded(x0 + 0.6, high, thick, loose, a, PART.cuff, { deep: 6, row: 3, over: lap, sway });
      const up = sleeve(T, worldOf(x1 - 5), PART.sleeve, 0, (x, t) => loose(max(x, x1 - 12), t) + thick * 0.3);
      wrap = (x, t) => (x > x1 - 8 ? loose(x, t) + thick + 1.6 : up(x, t)); slitAt = [arc(slit, (t) => loose(x0 - 20, t) + thick), arc(slit, (t) => up(x1 - 40, t))];
    } else {
      const C = G.cuff, round = C.more ? 193 * k + C.more : 193 * k * C.ease, x1 = edge - C.high;
      const over_ = bulk && lay({ x0: x1 - 72, x1: edge, under: (x, t) => max(k * skinAt(worldOf(x), t) + 0.7, bulk.at(x, t, 2, 2)), round, falls: C.falls, hang: UPWARDS });      // it goes over the watch
      const base = over_ ? (x, t) => { const r = over_.tight(x, t); return r + (over_.at(x, t) - r) * ease(x1 - 14, x1 - 5, x); } : band(edge, x1 - 6, round), row = over_ ? 2.5 : 7;
      const slit = SLIT * D, a = C.rib ? evenly(N) : [...evenly(96).filter(t => abs(t - slit) > 0.03), slit - 0.004, slit + 0.004].sort((p, q) => p - q);
      const over = C.rib ? () => 0 : (t) => (t < slit ? 1.7 * ease(slit - 60 * D, slit - 24 * D, t) : 0);
      folded(edge, C.high, C.thick, base, a, C.rib ? PART.rib : C.bound ? PART.binding : PART.cuff, { over, deep: C.bound ? C.high + 5 : G.gathers ? C.high - 1 : 40, row, inner: C.bound ? PART.lining : undefined });
      const T = drapes[G.long], round_ = (x, f) => arc(slit, (t) => f(x, t)), up = sleeve(T, worldOf(x1 + 2), PART.sleeve, 0, (x, t) => base(max(x, x1 - 6), t) + C.thick * 0.45, over_ && ((x, t) => over_.tight(max(x, x1 - 72), t) + 0.4), evenly(N), ...(G.over ? [8, worldOf(x1 - 40)] : []));   // under a jacket only its beginning
      wrap = (x, t) => (x > x1 ? base(x, t) + C.thick + 1.7 : up(x, t)); slitAt = [round_(edge - 30, (x, t) => base(x, t) + C.thick + over(t)), round_(x1 - 40, up)];
      if (over_) mouth = [1.5, 4, 7, 11, 16, 23, 32].map((d) => Array.from({ length: 48 }, (_, j) => { const t = j / 48 * 2 * PI, r = base(edge - d, t); return [edge - d, r * sin(t), r * cos(t)]; }));
      if (C.button) { const at_ = (d) => { const x = edge - d, t = slit - 11 / base(x, slit - 0.24); return [x, t, base(x, t) + C.thick + 1.6]; }; discs((C.buttons === 2 ? [0.28, 0.72] : [0.5]).map((q) => at_(C.high * q)), PART.button, C.button); }
      if (G.over) {
        const J = G.over, T2 = drapes[J.drape], e2 = edge - J.shows, at = heights(T2), slide = T2.from - worldOf(e2), alone = (x, t) => { const s = 1 - ease(x1 + 14, x1 - 80, x), at = max(x, x1 - 6); return s > 0 ? k * skinAt(worldOf(x), t) + 1.3 + (base(at, t) + C.thick + over(t) + 0.8 - k * skinAt(worldOf(at), t) - 1.3) * s : 0; };
        // over a watch the wool, stiffer than the shirt, comes down further from it still
        const far = x1 - 100, high_ = over_ && lay({ x0: far, x1: e2, under: (x, t) => (x >= x1 - 6 ? base(x, t) + C.thick + over(t) + 0.8 : max(over_.tight(max(x, x1 - 72), t) + 2.6 * ease(x1 - 72, x1 - 30, x), k * skinAt(worldOf(x), t)) + 0.6), round: 0, falls: 0.24, hang: UPWARDS });
        const least = high_ ? (x, t) => { const a = alone(x, t); return x > far ? max(a, high_.tight(x, t) - 3 * (1 - ease(far, far + 40, x))) : a; } : alone;
        const out = (x, t) => { const X = worldOf(x), w = 1 - ease(0, 170, worldOf(e2) - X), m = least(x, t); let r = k * (skinAt(X, t) + at(X + slide * w, t)[0]); if (r < m + 2) r = max(r, m) + clamp((m + 2 - r) / 4, 0, 1) * 0.6; return r; };
        const a2 = [...evenly(N).filter(t => abs(t - slit) > 0.03), slit - 0.004, slit + 0.004].sort((p, q) => p - q), lap = (x, t) => (t < slit ? 1.5 * ease(slit - 46 * D, slit - 16 * D, t) : 0) * (1 - ease(95, 125, e2 - x));
        folded(e2, 9, J.thick, (x, t) => out(x, t) + lap(x, t), a2, PART.over, { deep: 60, row: over_ ? 3 : 7, inner: PART.lining, closed: false });
        sleeve(T2, worldOf(e2 - 9), PART.over, { at: (x, t) => J.thick + lap(x, t) }, Object.assign((x, t) => out(x, t), { flush: true }), (x, t) => least(x, t), a2);
        wrap = (x, t) => out(x, t) + lap(x, t) + J.thick;
        const xs = [30, 45, 60, 75]; discs(xs.map(d => { const x = e2 - d, r = out(x, slit - 0.2), t = slit - 12 / r; return [x, t, out(x, t) + lap(x, t) + J.thick]; }), PART.overButton, J.button);
      }
    }
    // Normals from the triangles, and one for the corners that lie on one another at the seam.
    const P = new Float32Array(pos), nor = new Float32Array(P.length);
    for (let i = 0; i < index.length; i += 3) {
      const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const o of [a, b, c]) for (let q = 0; q < 3; q++) nor[o + q] += n[q];
    }
    const twin = new Map(); for (let i = 0; i < P.length; i += 3) { const key = `${P[i].toFixed(3)},${P[i + 1].toFixed(3)},${P[i + 2].toFixed(3)}`; const o = twin.get(key); if (o === undefined) twin.set(key, [i]); else o.push(i); }
    for (const l of twin.values()) if (l.length > 1) { const s = [0, 0, 0]; for (const i of l) for (let q = 0; q < 3; q++) s[q] += nor[i + q]; for (const i of l) for (let q = 0; q < 3; q++) nor[i + q] = s[q]; }
    for (let i = 0; i < nor.length; i += 3) { const l = hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    // Where its edge is, for the shade it lays on the skin, and how far its other end reaches from the middle of the arm's.
    const ends = !long ? drapes[G.short].from : G.roll ? G.roll.from + 2 : worldOf(edge), at = [ends, 0, 0], way = [1, 0, 0]; arm.bend(at, way);
    let end = 0; const [ex, ey, ez] = arm.STUMP.at; for (let i = 0; i < P.length; i += 3) { const x = P[i] / k - ex; if (x < 45) end = max(end, hypot(x, P[i + 1] / k - ey, P[i + 2] / k - ez)); }
    return { position: P, normal: nor, cloth: new Float32Array(cloth), run: new Float32Array(run), index: new Uint32Array(index), slit: slitAt, hem: { at, way }, from: ends * k, wrap, end, mouth };
  }
  /** Whether a garment's cuff goes as far as `to` (mm along the arm) over the watch, on a wrist k times the drawn one: { edge: how far it does
   *  go, stops: whether the watch stopped it, girth: the most a tape reads round wrist and watch up to there, cuff: how far round it is, given all it can }. */
  function goes({ which, k, bulk, to }) {
    const C = GARMENTS[which].cuff, cuff = (C.more ? 193 * k + C.more : 193 * k * C.ease) * (C.give || 1), r = reach({ bulk, skin: (x, t) => k * skinAt(x / k, t), most: cuff, to });
    return { edge: min(to, r.stop - 1), stops: r.stop <= to, girth: r.girth, cuff };
  }
  return { cut, goes, skinAt };
}
