// The arm of the wrist view as numbers: its shape as a triangle mesh and its skin as maps. No three.js, so node can
// check it. Drawn for a wrist 193 mm round and scaled to others. makeArm() builds one from a table of its measures: MAN here,
// the feminine one in wrist-woman.js. Axes, from the middle of the wrist under the watch:
// x along the arm to the hand, y across to the little finger's side (12 o'clock; it is a left arm), z out of its back.
import { WIDE, DEEP, SQUARE } from './wrist-fit.js';
import { DIGITS, FINGER, THUMB, BAND, makeHand, sweep } from './wrist-hand.js';
import { atOnce } from './work.js';

const D = Math.PI / 180, { min, max, abs, hypot, sqrt, exp, sin, cos, floor, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (v, s) => exp(-0.5 * (v / s) ** 2);

/** A cone with round ends, from a to b, ra to rb thick. */
function cone(a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ll = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / ll, 0, 1);
    return hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
  };
}
const ball = (c, r) => (x, y, z) => { const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = (z - c[2]) / r[2], l = hypot(u, v, w); return (l - 1) * min(r[0], r[1], r[2]); };
const melt = (a, b, k) => { if (k < 0.01) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };

// ---- The masculine arm

// The forearm, the wrist and the hand as far as the knuckles, one form from end to end: half width, half depth, squareness,
// and where the middle is up and across, along x. Between -28 and 26, under the watch and bracelet, it does not change:
// there it is exactly the section the bracelet is fitted to. The line down its middle runs straight from the elbow into the
// hand, and the back of it goes on into the back of the hand without a step.
const ALONG = [
  [-820, 52, 54, 2, 0, -8], [-560, 49.5, 52.5, 2, 0, -8], [-430, 48, 50, 2, 0, -8], [-300, 48.5, 44.5, 2.1, 0, -9], [-215, 48.5, 42.5, 2.1, 0, -8], [-130, 42, 35.5, 2.2, 0, -5.6], [-76, 34.8, 29, 2.5, 0, -3], [-52, 32.2, 26.6, 2.85, 0, -1.2], [-28, WIDE / 2, DEEP / 2, SQUARE, 0, 0],
  [26, WIDE / 2, DEEP / 2, SQUARE, 0, 0], [46, 32.4, 25.2, 2.9, 0, 0.2], [64, 34.6, 22.8, 2.6, 0.6, 1], [81, 36.8, 18.4, 2.5, 2.2, 1.8], [98, 39, 15, 2.5, 3.2, 2], [130, 39, 14, 2.5, 3.2, 2],
];
// The muscles, each a soft swelling (or, below nought, a hollow between two) that follows its own course: where along x it starts,
// is fullest and ends; which way round the arm it lies at the start and at the end, in degrees (0 the back of the hand, -90 the
// thumb's side, 180 the palm's); how wide it is in degrees; how high in millimetres. The elbow bends towards -64, so the
// biceps lies there and the triceps opposite. None of them comes nearer the wrist than x = -60.
const MUSCLES = [
  [-90, -215, -400, -86, 4, 20, 7], [-75, -195, -310, -6, 30, 24, 4], [-115, -200, -290, -46, 6, 10, -2.3],      // the long one of the thumb's side, the straighteners on the back, and between them
  [-62, -190, -310, 172, 206, 36, 5.6], [-105, -205, -285, 104, 113, 12, -2.4], [-105, -225, -310, -122, -94, 14, -2.8], // the flexors, the edge of the ulna, the hollow that runs up to the bend
  [-215, -300, -385, -64, -64, 30, -2.6], [-262, -292, -324, 118, 118, 16, 5.5], [-264, -292, -320, 206, 206, 15, 3], [-262, -290, -320, 50, 50, 14, -2.2], // the bend of the elbow, its point, the bone inside, the dimple outside
  [-318, -425, -580, -64, -64, 34, 15], [-335, -450, -660, 72, 60, 26, 9.4], [-335, -470, -670, 160, 168, 27, 9.4], // biceps, and the two heads of the triceps
  [-312, -385, -480, 114, 114, 16, -4], [-335, -420, -560, 20, 12, 13, -4.4], [-335, -430, -570, -142, -136, 14, -4.4], // the flat of the triceps' tendon, and the grooves either side of the biceps
  [-150, -245, -1500, 0, 0, 999, 2.6],     // and flesh all the way round, from the middle of the forearm up: the upper arm is 368 mm round at its fullest
];
/** Veins: [how strongly it shows, thickness in mm, points]. Its owner's hardly show: a faint cool shadow or two on the back
 *  of the hand, nothing on the forearm, and a little on the inside of the wrist. */
const VEINS = (back) => [
  [1, 1.9, [back(52, 7), back(62, 0.7), back(69, -11.5), back(76.5, -21), back(83, -25)]],
  [0.36, 1.9, [back(58, 12), back(70, 11), back(82, 9), back(93, 5)]],
  [0.3, 1.7, [back(64, 20), back(76, 21), back(88, 21)]],
  [0.4, 1.6, [[44, -116], [26, -110], [6, -113], [-18, -107], [-60, -110], [-112, -103]]],
  [0.36, 1.5, [[40, -148], [22, -140], [-4, -146], [-40, -139], [-92, -146]]],
  [0.3, 1.4, [[42, 172], [14, 167], [-16, 173], [-60, 166], [-130, 171]]],
];
/** An arm's measures. Millimetres on a wrist 193 round.
 *    along, muscles   as above
 *    over     how far the muscles stand out past the elbow, for the camera, if more than 8
 *    last   where the upper arm is cut off, if not at -800: far enough up that no picture reaches it
 *    hand     what makeHand takes: the digits, their cross-sections and what the ring finger wears
 *    palm     size: how much longer, broader and thicker the palm is than this one; bone: how stout its bones and knuckles are; ball: the
 *             pad of the thumb; wing: how far the thumb's edge swings out; web: the folds between the fingers; end: [y, x] where the palm
 *             ends at the knuckles; cords: how high the cords to the fingers and the thumb stand; ulna: the bump at the wrist
 *    grid     where the skin is looked for: to x = to, in steps of step over the hand, cell across it
 *    veins, hairs [how many, how long], and how much there is of: pink places, lines in the skin; marks: its owner's mole */
export const MAN = {
  along: ALONG, muscles: MUSCLES, over: 15, hand: { digits: DIGITS, finger: FINGER, thumb: THUMB, band: BAND },
  palm: { size: [1, 1, 1], bone: 1, ball: 1, wing: 23, web: 6.2, end: [[-60, 96], [-28, 101], [-7.5, 105], [13.5, 99], [31.5, 90], [60, 78]], cords: [0.4, 0.55, 0.5, 0.35, 0.35], ulna: 1.4 },
  grid: { to: 136, step: 1.9, cell: 2, y: [-80, 66], z: [-62, 56] },
  veins: VEINS, hairs: [900, 1], pink: 1, lines: 1, marks: true,
};

export const MAP = { w: 1536, h: 1024, x0: -300, x1: 170, slope: 0.5 };
const ROOT = 2.5;      // mm: how near a finger the palm of the open hand turns with it

// ---- Any arm

/** An arm from its measures: its mesh, its skin and hairs, where its ring sits, and what the camera must keep out of. */
export function makeArm(form) {
  const { along: ALONG, muscles: MUSCLES, palm, grid } = form, { digits, ring: RING } = makeHand(form.hand);

  // ---- Shape: a distance field (roughly millimetres to the skin, negative inside), so that parts can melt into each other.

  function section(x) {
    let i = 0; while (i < ALONG.length - 2 && x > ALONG[i + 1][0]) i++;
    const u = ALONG[i], v = ALONG[i + 1], h = v[0] - u[0], t = (x - u[0]) / h, slope = (k, j) => k < 1 || k > ALONG.length - 2 || ALONG[k][1] === WIDE / 2 ? 0 : (ALONG[k + 1][j] - ALONG[k - 1][j]) / (ALONG[k + 1][0] - ALONG[k - 1][0]);
    return u.map((q, j) => q * (1 + 2 * t) * (1 - t) ** 2 + v[j] * t * t * (3 - 2 * t) + h * (slope(i, j) * t * (1 - t) ** 2 - slope(i + 1, j) * t * t * (1 - t)));
  }
  const SECTIONS = Array.from({ length: 1831 }, (_, i) => section(-820 + i * 0.5));

  // Past the forearm comes the elbow, a little bent, and an upper arm that goes on until it is out of every picture (END is
  // where it stops; wrist.js keeps the camera from turning to where that could be seen). All of it is worked out straight and
  // bent last: BEND degrees between x = -245 and -325, towards the thumb's side and up.
  const BEND = 22 * D, B0 = -245, B1 = -325, HINGE = [0, -0.9, 0.436], LAST = form.last || -800, JOIN = -140;
  function bent(x) {       // how far it has turned at x, and where the middle line is
    const w = B0 - B1, t = clamp((B0 - x) / w, 0, 1), a = BEND * t * t * (3 - 2 * t); let along = 0, off = 0; const n = 24;
    for (let i = 0; i < n; i++) { const s = t * (i + 0.5) / n, b = BEND * s * s * (3 - 2 * s); along += cos(b) * t * w / n; off += sin(b) * t * w / n; }
    const more = max(0, B1 - x); return [a, B0 - along - more * cos(a), off + more * sin(a)];
  }
  /** Bends a point of the straight arm, and the way its skin faces, where they are past the elbow. */
  function bend(p, n) {
    if (p[0] >= B0) return;
    const [a, x, off] = bent(p[0]), u = p[1] * HINGE[1] + p[2] * HINGE[2], c = cos(a), s = sin(a), m = n[1] * HINGE[1] + n[2] * HINGE[2], du = off + u * (c - 1), nx = n[0] * c + m * s, dm = m * c - n[0] * s - m;
    p[0] = x + u * s; p[1] += HINGE[1] * du; p[2] += HINGE[2] * du; n[0] = nx; n[1] += HINGE[1] * dm; n[2] += HINGE[2] * dm;
  }
  const middle = (x) => { const s = section(x), p = [x, s[5], s[4]]; bend(p, [0, 0, 0]); return p; };
  /** The end of the arm, as a ball that holds it, and the arm's middle line past the forearm with its thickness: for the camera. */
  const STUMP = { at: middle(LAST), r: 58 }, UPPER = [-90, -160, -240, -285, -330, -430, -540, LAST].map(x => [...middle(x), max(section(x)[1], section(x)[2]) + (x === LAST ? 0 : x === -90 ? 2 : x > -240 ? 8 : form.over || 8)]);   // and what the muscles add
  /** How far the muscles lift the skin at x, t degrees round the arm; with a sign, only what lifts it (1) or lowers it (-1). */
  function muscle(x, t, sign = 0) {
    let sum = 0;
    for (const [a0, at, a1, t0, t1, wide, high] of MUSCLES) {
      if (x >= a0 || x <= a1 || sign * high < 0) continue;
      const off = t - t0 - (t1 - t0) * (x - a0) / (a1 - a0), o = off - 360 * Math.round(off / 360);
      sum += high * bell(o, wide) * (x > at ? ease(a0, at, x) : ease(a1, at, x));
    }
    return sum;
  }
  function limb(x, y, z) {
    const f0 = clamp((x + 820) * 2, 0, 1829.999), i = f0 | 0, w = f0 - i, S = SECTIONS[i], T = SECTIONS[i + 1], mix = (j) => S[j] + (T[j] - S[j]) * w;
    y -= mix(5); const a = mix(1), b = mix(2), n = mix(3), u = abs(y) / a, v = abs(z - mix(4)) / b;
    const un = u ** (n - 1), vn = v ** (n - 1), q = un * u + vn * v;
    if (q < 1e-6) return -b;
    const f = q ** (1 / n), g = f / q;                       // |grad f| = f^(1-n) (u^(n-1)/a, v^(n-1)/b)
    let d = (f - 1) / hypot(g * un / a, g * vn / b);
    if (x < -60 && d < 30) {
      d -= muscle(x, Math.atan2(y, z) / D);
    }
    return d;
  }
  // What stands on that form: the bones of the back of the hand and the knuckles, the pads of the palm, the ball of the thumb. Their
  // places are written for the first hand; on another they lie as much further out and across as it is longer and broader.
  const [LONG, BROAD, THICK] = palm.size, out = (x) => (x > 24 ? 24 + (x - 24) * LONG : x), home = (x) => (x > 24 ? 24 + (x - 24) / LONG : x);
  const put = ([x, y, z]) => [out(x), y * BROAD, z * THICK];
  const KNUCKLES = digits.slice(0, 4).map(f => f.joints[0]);
  const metacarpals = KNUCKLES.map((k, i) => cone(put([40, [-13, -4.5, 5, 14][i], 7]), [k[0] - 3, k[1], k[2] - 0.3], 11 * THICK, 10 * digits[i].fat * palm.bone));
  const heads = KNUCKLES.map((k, i) => ball([k[0] - 1.5, k[1], k[2] + 0.2], [15, 10.2 * digits[i].fat * palm.bone, 10.6 * digits[i].fat * palm.bone]));
  const pads = KNUCKLES.map((k, i) => ball([k[0] - 4, k[1], k[2] - 9 * THICK], [15, 11 * BROAD, 10 * THICK]));
  const heel = ball(put([74, 25, -6.5]), [38 * LONG, 12.5 * BROAD, 13.5 * THICK]), between = cone(put([50, -20, -4]), put([86, -27, 0]), 11.5 * THICK, 9.5 * THICK);
  // The thumb's first bone runs along the edge of the hand from the corner of the wrist, deep in the pad that moves it: one mass with
  // the palm, thickest half way. It goes on past the thumb's knuckle, thinning inside the thumb itself, so that no neck shows there.
  const T = digits[4], KNUCKLE = T.knots[1], PAST = KNUCKLE + 21, PAD = Array.from({ length: 67 }, (_, i) => {
    const s = i / 66 * PAST, c = T.at(s, T.C), fat = bell(s - 26, s < 26 ? 15 : 15); return [c[0], c[1] + 5 * fat, c[2] - 3 * fat, (11.5 + 3.2 * fat - 6.2 * (1 - ease(0, 30, s)) - 2.6 * ease(KNUCKLE - 2, PAST, s)) * palm.ball];
  });
  function thenar(x, y, z) {
    let b = 0, best = 1e9; const n = PAD.length - 1, far = (i) => { const p = PAD[i]; return (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2; };
    for (let i = 0; i <= n; i += 6) { const q = far(i); if (q < best) { best = q; b = i; } }
    for (let i = max(0, b - 5), e = min(n, b + 5); i <= e; i++) { const q = far(i); if (q < best) { best = q; b = i; } }
    // between the points too, or their steps would show in the skin
    let t = 0; if (b > 0 && b < n) { const u = far(b - 1), v = far(b + 1); t = clamp((u - v) / (2 * (u + v - 2 * best)), -0.5, 0.5); best -= (u - v) * t / 4; }
    const c = PAD[b], d = PAD[t < 0 ? b - 1 : min(n, b + 1)]; return sqrt(max(0, best)) - (c[3] + (d[3] - c[3]) * abs(t));
  }
  // From the wrist the thumb's edge of the hand swings out to the thumb's knuckle, and past it back in to the forefinger: that is the
  // skin between the two. The arm's own section is drawn out to that side, most a little below the middle, so nothing starts anywhere.
  const wing = (x_, z_) => { const x = home(x_), z = z_ / THICK, t = clamp((x - 24) / 54, 0, 1), u = t * t / (t + 0.3) * 1.3; return palm.wing * (1 - (1 - u) ** 1.4) * (1 - ease(56, 106, x)) * bell(z + 8 + 2 * ease(40, 76, x), 17 - 4 * ease(40, 80, x)); };
  // the folds between the fingers: a little way out from the knuckles, lower on the palm's side than on the back
  const webs = [0, 1, 2].map(i => { const a = digits[i], b = digits[i + 1], p = (f, t) => { const s = f.knots[1] * t, c = f.at(s, f.C), u = f.at(s, f.U); return c.map((q, j) => q - u[j] * 2.5); }; return cone(p(a, 0.3), p(b, 0.3), palm.web, palm.web); });
  // where the form ends, across the hand: at the knuckles
  const END = palm.end;
  const end = (y) => { let i = 0; while (i < END.length - 2 && y > END[i + 1][0]) i++; const [a, u] = END[i], [b, v] = END[i + 1]; return u + (v - u) * clamp((y - a) / (b - a), 0, 1); };

  // The cords that straighten the fingers, fanning over the back of the hand, and the thumb's, which stands off the wrist.
  const TENDONS = [...KNUCKLES.map(([x, y], i) => [[out(46), y * 0.22 - 1], [out(72), y * 0.6], [x - 4, y * 0.985], [palm.cords[i]]]), [put([40, -14, 0]).slice(0, 2), put([58, -24, 0]).slice(0, 2), put([74, -30, 0]).slice(0, 2), [palm.cords[4]]]];
  function cords(x, y) {
    let h = 0;
    for (const [a, b, c, [v]] of TENDONS) {
      if (x < a[0] - 6 || x > c[0] + 4) continue;
      let d = 1e3, along = 0;
      for (const [p, q, o] of [[a, b, 0], [b, c, 0.5]]) { const dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), 0, 1), e = hypot(x - p[0] - dx * t, y - p[1] - dy * t); if (e < d) { d = e; along = o + t / 2; } }
      h += v * ease(0, 0.2, along) * (0.55 + 0.45 * ease(0.2, 0.6, along)) * (1 - ease(0.8, 1, along)) * bell(d, 2.8);
    }
    return h;
  }

  // form.skin: another hand on this arm (the open one, wrist-open.js), made from the same parts. It takes over where the hand begins. tuck: how
  // deep a finger's root and the hand must lie in one another before what is out of sight there is left out.
  const other = form.skin && form.skin({ limb, section, digits, palm, cone, ball, melt, table: form.table }), tuck = form.tuck || [1.6, 0.7];
  /** The distance to the skin of the arm and hand, without the fingers and thumb, which are surfaces of their own. */
  function skinAt(x, y, z) {
    if (other && x > 0) return other(x, y, z);
    // up to 24 the section is left exactly alone, and what stands on the hand comes in past it a little at a time
    if (x <= 24) return limb(x, y, z);
    const mid = section(x)[5], w = y < mid ? wing(x, z) : 0;
    const u = home(x);
    let d = limb(x, mid + (y - mid) * 32 / (32 + w), z);
    if (u > 70) d = -melt(-d, end(y) - x, 16);
    if (d > 40) return d;
    const late = 9 * (1 - ease(24, 70, u)), slow = 0.35 + 0.65 * ease(40, 75, u);     // where two forms nearly coincide, running them together would raise a ridge
    let bones = 1e3; for (const m of metacarpals) bones = melt(bones, m(x, y, z), 9);
    d = melt(d, bones + late, 8 * slow);
    d = melt(d, heel(x, y, z) + late, 10 * slow);
    d = melt(d, thenar(x, y, z) + 15 * (1 - ease(38, 80, u)), 20 * ease(25, 64, u));
    d = melt(d, between(x, y, z) + late, 16 * slow);
    if (u > 44) {      // these too come in by degrees: switched on at one place they would leave a crease there
      const soon = 15 * (1 - ease(44, 70, u));
      for (const p of pads) d = melt(d, p(x, y, z) + soon, 8);
      for (const h of heads) d = melt(d, h(x, y, z) + soon, 9);
      for (const w of webs) d = melt(d, w(x, y, z) + soon, 6);
    }
    const v = y / BROAD;
    if (z < 0 && v < 12) d -= 3.2 * bell(u - 52, 17) * bell(v + 27, 14) * ease(20, 46, u) * ease(0, -22, z);      // the pad that moves the thumb: a low, even fullness
    if (z > -2 && d < 6) d -= cords(x, y) * ease(-2, 6, z) + palm.ulna * bell(u - 42, 8) * bell(v - 15, 9) * ease(24, 34, u) * ease(0, 14, z);   // and the end of the ulna, a soft bump
    return d;
  }
  /** The distance to the skin of all of it. */
  function bodyAt(x, y, z) { let d = skinAt(x, y, z); if (x > 20) for (const f of digits) d = min(d, f.near(x, y, z)); return d; }

  // The grid the skin is found on: fine over the hand, long along the forearm, where little changes.
  function steps() {
    const at = [JOIN - 6]; let x = at[0];
    while (x < grid.to) { x += x < -60 ? 6.4 : x < 18 ? 4.2 : x < 34 ? 2.4 : grid.step; at.push(x); }
    return at;
  }
  /** The elbow and the upper arm: rings round the middle line, the first of them just under the end of the grid's skin. */
  function upper(to, face) {
    const xs = [], N = 84; for (let x = JOIN; x > -345; x -= 6.8) xs.push(x); for (let i = 1; i <= 18; i++) xs.push(-345 + (LAST + 345) * (i / 18) ** 1.4);
    const from = to.pos.length / 3;
    xs.forEach((x, k) => {
      for (let i = 0; i < N; i++) {
        const a = i / N * 2 * PI, c = cos(a), s = sin(a), mid = section(x)[5]; let r = 46;
        for (let pass = 0; pass < 6; pass++) { const d = skinAt(x, mid + r * c, r * s), e = skinAt(x, mid + (r + 0.3) * c, (r + 0.3) * s) - d; r -= d / max(0.5, e / 0.3); }
        if (k === 0) r -= 0.12;
        const g = face(x, mid + r * c, r * s), l = hypot(...g) || 1;
        to.pos.push(x, mid + r * c, r * s); to.nor.push(g[0] / l, g[1] / l, g[2] / l); to.fin.push(0, 0, 0, 0);
        if (k) { const j = (i + 1) % N, p = from + (k - 1) * N, q = from + k * N; to.index.push(p + i, q + i, q + j, p + i, q + j, p + j); }
      }
    });
  }
  /** How open the skin is to the light at a place whose normal is g: between the fingers and under the hand the way out is soon
   *  blocked. From the skin's own surface: a digit's root starts a little under the hand's. */
  function openAt(x, y, z, gx, gy, gz) {
    const up = clamp(-bodyAt(x, y, z), 0, 6); let shut = 0; for (const [h, w] of [[2.5, 0.34], [6, 0.3], [13, 0.24], [26, 0.2]]) shut += w * clamp(1 - bodyAt(x + gx * (h + up), y + gy * (h + up), z + gz * (h + up)) / h, 0, 1);
    return 1 - min(1, shut);
  }
  /** The skin as triangles: { position, normal, finger, open, index }, for a wrist k times the size drawn. Surface nets on a grid,
   *  then each corner is brought onto the skin exactly and given its true normal, so the coarse grid does not show. */
  function armMesh(k = 1, cell = grid.cell) {
    const xs = steps(), lo = [xs[0], grid.y[0], grid.z[0]], nx = xs.length - 1, ny = Math.ceil((grid.y[1] - lo[1]) / cell), nz = Math.ceil((grid.z[1] - lo[2]) / cell);
    const X = nx + 1, Y = ny + 1, field = new Float32Array(X * Y * (nz + 1)).fill(99), B = 4;
    // Only the blocks the skin passes through are worked out corner by corner.
    for (let c = 0; c <= nz; c += B) for (let b = 0; b <= ny; b += B) for (let a = 0; a <= nx; a += B) {
      const h = (B - 1) / 2, a1 = min(nx, a + B - 1), wide = xs[a1] - xs[a], d = skinAt((xs[a] + xs[a1]) / 2, lo[1] + (b + h) * cell, lo[2] + (c + h) * cell), skip = abs(d) > hypot(wide / 2, h * cell, h * cell) * 1.25 + 7;
      for (let r = c; r < min(c + B, nz + 1); r++) for (let q = b; q < min(b + B, ny + 1); q++) for (let p = a; p < min(a + B, nx + 1); p++) {
        field[p + X * (q + Y * r)] = skip ? d : skinAt(xs[p], lo[1] + q * cell, lo[2] + r * cell);
      }
    }
    const at = new Int32Array(field.length).fill(-1), pos = [], index = [], size = [];
    const corners = [0, 1, X, X + 1, X * Y, X * Y + 1, X * Y + X, X * Y + X + 1];
    const edges = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) edges.push([i, i | b]);
    for (let r = 0; r < nz; r++) for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
      const o = p + X * (q + Y * r); let mask = 0;
      for (let i = 0; i < 8; i++) if (field[o + corners[i]] < 0) mask |= 1 << i;
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [i, j] of edges) {
        const u = field[o + corners[i]], v = field[o + corners[j]]; if ((u < 0) === (v < 0)) continue;
        const t = u / (u - v); n++;
        sx += (i & 1) + ((j & 1) - (i & 1)) * t; sy += (i >> 1 & 1) + ((j >> 1 & 1) - (i >> 1 & 1)) * t; sz += (i >> 2) + ((j >> 2) - (i >> 2)) * t;
      }
      at[o] = pos.length / 3; size.push(xs[p + 1] - xs[p]);
      pos.push(xs[p] + (xs[p + 1] - xs[p]) * sx / n, lo[1] + (q + sy / n) * cell, lo[2] + (r + sz / n) * cell);
    }
    for (let r = 1; r < nz; r++) for (let q = 1; q < ny; q++) for (let p = 1; p < nx; p++) {
      const o = p + X * (q + Y * r), here = field[o] < 0;
      for (const [e, u, v] of [[1, X, X * Y], [X, X * Y, 1], [X * Y, 1, X]]) {
        if (here === field[o + e] < 0) continue;
        const a = at[o], b = at[o - u], c = at[o - u - v], d = at[o - v];
        if (a < 0 || b < 0 || c < 0 || d < 0) continue;
        if (here) index.push(a, b, c, a, c, d); else index.push(a, c, b, a, d, c);
      }
    }
    const E = 0.3, close = [], nor = new Array(pos.length), fin = new Array(pos.length / 3 * 4).fill(0), sunk = new Uint8Array(pos.length / 3), face = (x, y, z) => [skinAt(x + E, y, z) - skinAt(x - E, y, z), skinAt(x, y + E, z) - skinAt(x, y - E, z), skinAt(x, y, z + E) - skinAt(x, y, z - E)];
    for (let i = 0; i < pos.length; i += 3) {
      let [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], g, l;
      for (let pass = 0; ; pass++) {
        g = face(x, y, z); l = hypot(...g) || 1; g = g.map(q => q / l);
        if (pass === 3) break;
        const d = clamp(skinAt(x, y, z) / max(0.5, l / (2 * E)), -cell, cell); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
      }
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; for (let j = 0; j < 3; j++) nor[i + j] = g[j];
      if (x > 40) { let d = 99; for (const f of digits) if ((d = min(d, f.near(x, y, z))) < -tuck[0]) { sunk[i / 3] = 1; break; } if (other && d < ROOT) close.push([i / 3, d]); }
    }
    // what lies inside a finger's root is never seen
    const to = { pos, nor, fin, index: [] };
    for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]]; if (!(sunk[a] && sunk[b] && sunk[c])) to.index.push(a, b, c); }
    upper(to, face);
    const own = pos.length / 3, from = to.index.length; const banded = [0, 0];
    const ranges = digits.map((f) => { const a = pos.length / 3; if (f.band !== null) banded[0] = a; atOnce(sweep(f, skinAt, to)); if (f.band !== null) banded[1] = pos.length / 3; return [a, pos.length / 3]; });
    const under = new Uint8Array(pos.length / 3 - own); for (let i = 0; i < under.length; i++) { const j = 3 * (own + i); under[i] = skinAt(pos[j], pos[j + 1], pos[j + 2]) < -tuck[1] ? 1 : 0; }
    const roots = to.index.splice(from); for (let i = 0; i < roots.length; i += 3) { const [a, b, c] = [roots[i], roots[i + 1], roots[i + 2]]; if (!(under[a - own] && under[b - own] && under[c - own])) to.index.push(a, b, c); }
    // Finger and palm are two skins that cross at the root. The palm's takes on the way the finger's faces there, or their crossing shows as a jagged step in tone.
    const seam = []; if (close.length) for (let i = 0; i < under.length; i++) { const j = 3 * (own + i); if (abs(skinAt(pos[j], pos[j + 1], pos[j + 2])) < ROOT) seam.push(j); }
    const lean = close.map(([i, d]) => { let sum = 0; const g = [0, 0, 0], w = 1 - ease(0, ROOT, d); for (const j of seam) { const q = (pos[3 * i] - pos[j]) ** 2 + (pos[3 * i + 1] - pos[j + 1]) ** 2 + (pos[3 * i + 2] - pos[j + 2]) ** 2; if (q < 25) { const u = exp(-q / 2.5); sum += u; for (let h = 0; h < 3; h++) g[h] += u * nor[j + h]; } }
      if (sum < 1e-3) return null; const to_ = g.map((v, h) => nor[3 * i + h] * (1 - w) + v / sum * w), l = hypot(...to_); return l > 0.3 ? to_.map((v) => v / l) : null; });
    close.forEach(([i], k_) => { if (lean[k_]) for (let h = 0; h < 3; h++) nor[3 * i + h] = lean[k_][h]; });
    const n = pos.length / 3, position = new Float32Array(pos), normal = new Float32Array(nor), open = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]], [gx, gy, gz] = [nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]];
      open[i] = openAt(x, y, z, gx, gy, gz);
      if (x < -60) open[i] *= 1 + 0.06 * max(-5, muscle(x, Math.atan2(y - section(x)[5], z) / D, -1));   // the hollows between the muscles are a little darker
      if (x < B0) { const p = [x, y, z], g = [gx, gy, gz]; bend(p, g); position.set(p, 3 * i); normal.set(g, 3 * i); }
      if (k !== 1) for (let j = 0; j < 3; j++) position[3 * i + j] *= k;
    }
    return { position, normal, finger: new Float32Array(fin), open, index: new Uint32Array(to.index), banded, ranges };
  }

  /** The finger that wears the band as it is without one: position, normal, finger and open for the corners from banded[0] to
   *  banded[1] of the mesh, whose triangles stay. */
  function bareFinger() {
    const to = { pos: [], nor: [], fin: [], index: [] }; atOnce(sweep(digits.find(f => f.band !== null), skinAt, to, true));
    const { pos: p, nor: g } = to, open = new Float32Array(p.length / 3);
    for (let i = 0; i < open.length; i++) open[i] = openAt(p[3 * i], p[3 * i + 1], p[3 * i + 2], g[3 * i], g[3 * i + 1], g[3 * i + 2]);
    return { position: new Float32Array(p), normal: new Float32Array(g), finger: new Float32Array(to.fin), open };
  }

  /** The digits again, bent otherwise: list as form.hand.digits. For each: position, normal and finger for its own corners of the mesh
   *  (ranges), whose triangles stay; and where the ring is then. bare: without what a band does to its finger. A generator, as sweep() is. */
  function* rebend(list, bare) {
    const now = makeHand({ ...form.hand, digits: list }), corners = []; yield;
    for (const [i, f] of now.digits.entries()) { if (list[i] === form.hand.digits[i]) { corners.push(null); continue; } const to = { pos: [], nor: [], fin: [], index: [] }; yield* sweep(f, skinAt, to, bare); corners.push({ position: new Float32Array(to.pos), normal: new Float32Array(to.nor), finger: new Float32Array(to.fin) }); }
    return { digits: now.digits, ring: now.ring, corners };
  }

  // ---- Skin. The first two maps are laid round the arm: across them x from MAP.x0 to MAP.x1, up them the angle round from the
  // back of the arm (0.5 is the back, 0 and 1 the inside). They hold what lies under the skin or raises it.
  /** A place on the back of the hand, by its x and y: [x, degrees round from the back, + to the little finger]. */
  const back = (x, y) => {
    let a = 0, b = 50; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (skinAt(x, y, m) < 0) a = m; else b = m; }
    return [x, Math.atan2(y, b) / D];
  };
  /** The skin in the direction `deg` round the arm at x, as [y, z, distance from the axis]. */
  function skinOut(x, deg) {
    const s = sin(deg * D), c = cos(deg * D); let a = 6, b = 70; if (skinAt(x, 70 * s, 70 * c) < 0) { a = 70; b = 130; }      // a biceps reaches further out
    for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (skinAt(x, m * s, m * c) < 0) a = m; else b = m; }
    return [b * s, b * c, b];
  }

  /** The maps, as bytes for textures.
   *  under: MAP.w by MAP.h, RGBA: how strongly a vein shows; how pink the skin is; the slope of the skin along x and round it
   *  tone:  half that size, RGBA: freckles; how pale and yellow (over tendon and bone); blotches; unused
   *  grain: 512 square, repeats every 9.5 mm: RG its slope, B how deep in a skin line or pore, A mottling */
  function skinMaps(rand) {
    const { w, h, x0, x1 } = MAP, mmx = (x1 - x0) / w, mmy = 2 * PI * 28 / h, sheet = () => new Float32Array(w * h), vein = sheet(), high = sheet(), pink = sheet(), pale = sheet(), spot = sheet();
    const dab = (map, x, deg, r, v, add, ry_ = r) => {
      const cx = (x - x0) / mmx, cy = (deg / 360 + 0.5) * h, rx = Math.ceil(3 * r / mmx), ry = Math.ceil(3 * ry_ / mmy);
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
        const px = Math.round(cx) + i, py = ((Math.round(cy) + j) % h + h) % h; if (px < 0 || px >= w) continue;
        const u = (px - cx) * mmx / r, q = (Math.round(cy) + j - cy) * mmy / ry_, g = v * exp(-0.5 * (u * u + q * q)), o = py * w + px;
        map[o] = add ? map[o] + g : max(map[o], g);
      }
    };
    // noise along a line: smooth, never repeating
    const wander = (step) => { const p = Array.from({ length: 400 }, rand); return (s) => { const i = floor(s / step), t = s / step - i, k = t * t * (3 - 2 * t), a = p[((i % 400) + 400) % 400], b = p[(((i + 1) % 400) + 400) % 400]; return a + (b - a) * k; }; };
    const spline = (pts, draw) => {
      let along = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)], l = hypot(c[0] - b[0], (c[1] - b[1]) * 0.5), n = Math.ceil(l / 0.5);
        for (let t = 0; t < n; t++) {
          const u = t / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
          draw(f(0), f(1), (i + u) / (pts.length - 1), along + l * u);
        }
        along += l;
      }
    };
    for (const [v, r, pts] of form.veins(back)) {
      // it wanders a little, swells and thins, and lies too deep to show at both its ends
      const sway = wander(17), depth = wander(30), swell = wander(9);
      spline(pts, (x, deg, u, l) => dab(vein, x, deg + 4 * (sway(l) - 0.5), r * (0.85 + 0.4 * swell(l)), v * ease(0, 0.25, u) * (1 - ease(0.7, 1, u)) * (0.6 + 0.5 * depth(l))));
    }
    // over the cords the skin is pale and a little yellow, and pinker between them; fine lines cross the knuckles
    TENDONS.forEach(([a, b, c, [v]]) => spline([a, b, c].map(p => back(...p)), (x, deg, u) => dab(pale, x, deg, 3, 0.5 * v * ease(0.05, 0.4, u) * (1 - 0.5 * ease(0.85, 1, u)))));
    KNUCKLES.forEach(([x, y], n) => {
      const deg = back(x, y)[1]; dab(pink, x + 1, deg, 6.5, [0.62, 0.62, 0.46, 0.5][n] * form.pink, true); dab(pink, x + 9, deg, 8, 0.3 * form.pink, true);
      for (let i = -5; i <= 5; i++) {
        const bow = wander(4), long = 6.5 - abs(i) * 0.5 + rand() * 2, v = (0.016 - 0.002 * abs(i)) * (0.6 + 0.6 * rand()) * form.lines, off = (rand() - 0.5) * 3;
        for (let q = -long; q <= long; q += 0.35) dab(high, x + i * 1.75 + 1.6 * (bow(q + 40) - 0.5) - 0.012 * i * q * q, back(x, y + q + off)[1], 0.3, -v * (1 - (q / long) ** 2), true);
      }
    });
    // the creases inside the wrist, and faint ones over its back where the hand bends
    for (const [x, a, b, v] of [[29, 98, 262, 0.10], [36, 106, 254, 0.08], [44, 118, 240, 0.05], [35, -44, 34, 0.028], [39, -50, 24, 0.034], [43.5, -46, 20, 0.024], [33, 52, 98, 0.03], [37.5, 60, 100, 0.025]]) {
      const bow = wander(9), cut = wander(14); for (let g = a; g < b; g += 0.6) dab(high, out(x) + 3 * (bow(g * 0.5 + 60) - 0.5), g, 0.36, -0.45 * v * form.lines * (0.3 + 0.9 * cut(g * 0.5 + 90)) * sin(PI * (g - a) / (b - a)) ** 0.4, true);
    }
    for (let i = 0; i < 520; i++) { const r = 3 + rand() * rand() * 15; dab(pink, x0 + rand() * (x1 - x0), rand() * 360 - 180, r, (rand() - 0.5) * 0.16, true, r * (0.6 + rand() * 0.8)); }
    dab(pink, out(84), 0, 26, 0.16 * form.pink, true, 30);                                       // the back of the hand is pinker than the arm
    for (let i = 0; i < 6; i++) dab(pink, out(60 + rand() * 30), -75 - rand() * 50, 14, 0.09, true);           // the heel of the hand
    dab(pink, out(42), 30, 8, 0.2 * form.pink, true);                                            // over the bone at the wrist
    // hardly a freckle: a few faint ones on the forearm; form.marks: one small mole behind the watch and a pink spot beyond it
    for (let i = 0; i < 16; i++) dab(spot, x0 + rand() * 250, (rand() + rand() - 1) * 95, 0.35 + 0.3 * rand(), 0.1 + 0.18 * rand());
    if (form.marks) { dab(spot, -31, 8, 0.42, 0.75); dab(spot, -58, 11, 0.9, 0.12); dab(pink, -58, 11, 1.7, 0.6, true); }
    const under = new Uint8Array(w * h * 4), byte = (v) => max(0, min(255, Math.round(v * 255)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x, up = ((y + 1) % h) * w + x, dn = ((y + h - 1) % h) * w + x, l = y * w + max(0, x - 1), r = y * w + min(w - 1, x + 1), i = 4 * o;
      under[i] = byte(vein[o]); under[i + 1] = byte(0.35 + pink[o] * 0.55); under[i + 2] = byte(0.5 + (high[r] - high[l]) / (2 * mmx) / MAP.slope / 2); under[i + 3] = byte(0.5 + (high[up] - high[dn]) / (2 * mmy) / MAP.slope / 2);
    }
    // blood lies in the skin as a loose net of blotches: where two broad noises cross
    const W2 = w / 2, H2 = h / 2, tone = new Uint8Array(W2 * H2 * 4), net = [[36, 14], [73, 27], [152, 57]].map(([a, b]) => { const g = Array.from({ length: a * b }, rand); return (u, v) => { u *= a; v *= b; const i = floor(u), j = floor(v), s = u - i, t = v - j, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t), at_ = (x, y) => g[(y % b) * a + x % a]; return (at_(i, j) * (1 - p) + at_(i + 1, j) * p) * (1 - q) + (at_(i, j + 1) * (1 - p) + at_(i + 1, j + 1) * p) * q; }; });
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const o = 2 * y * w + 2 * x, i = 4 * (y * W2 + x), u = x / W2, v = y / H2, n = net[0](u, v) * 0.45 + net[1](u, v) * 0.35 + net[2](u, v) * 0.2;
      tone[i] = byte((spot[o] + spot[o + 1] + spot[o + w] + spot[o + w + 1]) / 4); tone[i + 1] = byte(pale[o]); tone[i + 2] = byte(0.5 + (n - 0.5) * 0.7); tone[i + 3] = 255;
    }
    // Fine skin is a net of tiny creases round lozenges about a millimetre across, a finer net within them, and pores.
    const S = 512, fine = new Float32Array(S * S), mott = new Float32Array(S * S), cells = [[13, 0.17, 1], [29, 0.2, 0.42]].map(([C, t, v]) => ({ C, t, v, at: Array.from({ length: C * C }, () => [0.15 + 0.7 * rand(), 0.15 + 0.7 * rand()]) }));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let sum = 0;
      for (const { C, t, v, at } of cells) {
        const u = x / S * C, q = y / S * C, cu = floor(u), cv = floor(q); let a = 9, b = 9;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const s = at[((cv + j + C) % C) * C + (cu + i + C) % C], dx = abs(cu + i + s[0] - u), dy = abs(cv + j + s[1] - q), e = 0.55 * hypot(dx * 0.8, dy) + 0.45 * (dx * 0.8 + dy);   // corners, not rounds: the lines cross
          if (e < a) { b = a; a = e; } else if (e < b) b = e;
        }
        sum -= v * exp(-(((b - a) / t) ** 2));
      }
      fine[y * S + x] = sum + 0.12 * (rand() - 0.5);
      mott[y * S + x] = 0.5 + 0.25 * sin(2 * PI * (x + 80 * sin(2 * PI * y / S)) / S) * sin(4 * PI * y / S);
    }
    for (let i = 0; i < 46; i++) { const cx = rand() * S, cy = rand() * S, r = 2.6 + rand() * 1.8; for (let j = -10; j <= 10; j++) for (let k = -10; k <= 10; k++) fine[(((cy | 0) + j + S) % S) * S + ((cx | 0) + k + S) % S] -= 1.1 * bell(hypot(j, k), r); }
    const grain = new Uint8Array(S * S * 4), F = (x, y) => fine[((y + S) % S) * S + (x + S) % S];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = 4 * (y * S + x); grain[i] = byte(0.5 + (F(x + 1, y) - F(x - 1, y)) * 0.4); grain[i + 1] = byte(0.5 + (F(x, y + 1) - F(x, y - 1)) * 0.4); grain[i + 2] = byte(-F(x, y) * 0.7); grain[i + 3] = byte(mott[y * S + x]); }
    return { under, tone, grain, size: S };
  }

  /** Hairs: fine and sparse, on the forearm, none on the hand. For each, its root and how it lies:
   *  { root: [x, y, z], way: [..], lift: [..], long }. */
  function hairs(rand) {
    const [count, long] = form.hairs;
    const out = [];
    for (let i = 0; i < count; i++) {
      const x = -34 - rand() * 250, deg = (rand() + rand() - 1) * 125 + 12;
      const [y, z] = skinOut(x, deg), e = 0.4, n = [skinAt(x + e, y, z) - skinAt(x - e, y, z), skinAt(x, y + e, z) - skinAt(x, y - e, z), skinAt(x, y, z + e) - skinAt(x, y, z - e)], l = hypot(...n) || 1; for (let j = 0; j < 3; j++) n[j] /= l;
      // they lie along the arm and over towards the little finger
      const a = 0.5 + 1.1 * (rand() + rand() - 1) * 0.6 + deg * 0.002, r = [0, n[2], -n[1]], way = [cos(a), r[1] * sin(a), r[2] * sin(a)];
      const root = [x, y, z]; bend([x, y, z], way); bend(root, n);
      out.push({ root, way, lift: n, long: (3.5 + rand() * 6) * long, bend: 0.2 + 0.5 * rand() });
    }
    return out;
  }
  /** What a hairier arm has besides: they lie as those do, but in locks that go one way, and grow sparse towards the wrist and the elbow.
   *  Returns (n) => the first n of them or more, which finds only those not found before. */
  function moreHairs(rand) {
    const out = [], long = form.hairs[1], turn = (x, d) => 0.30 * sin(x / 31 + d / 24) + 0.22 * sin(x / 13 - d / 15 + 2) + 0.12 * sin(x / 6 + d / 9);
    return (n) => {
      while (out.length < n) {
        const x = -23 - rand() * 285, deg = (rand() + rand() - 1) * 128 + 12; if (rand() > min(1, (-x - 14) / 42) * min(1, (312 + x) / 70)) continue;
        // to the skin by steps as long as it is off, which it nearly says: there are thousands to find while a slider moves
        const s = sin(deg * D), c = cos(deg * D), e = 0.4; let r = 34, off = skinAt(x, r * s, r * c), rise = 1;
        for (let i = 0; i < 9 && Math.abs(off) > 0.01; i++) { const was = off, by = max(-9, min(9, -off / rise)); r += by; off = skinAt(x, r * s, r * c); rise = max(0.4, min(2.5, (off - was) / by)); }
        const y = r * s, z = r * c, f = [skinAt(x + e, y, z) - off, skinAt(x, y + e, z) - off, skinAt(x, y, z + e) - off], l = hypot(...f) || 1, up = f.map((q) => q / l);
        const a = 0.5 + 0.34 * (rand() + rand() - 1) + deg * 0.002 + turn(x, deg), side = [0, up[2], -up[1]], way = [cos(a), side[1] * sin(a), side[2] * sin(a)], root = [x, y, z]; bend([x, y, z], way); bend(root, up);
        out.push({ root, way, lift: up, long: (3.5 + rand() * 6) * long * min(1, 0.45 + (-x - 14) / 90), bend: 0.2 + 0.45 * rand() });
      }
      return out;
    };
  }
  return { table: other && other.table, size: form.palm.size, RING, STUMP, UPPER, LAST, digits, skinAt, skinOut, bend, armMesh, bareFinger, rebend, hands: (list) => makeHand({ ...form.hand, digits: list }).digits, skinMaps, hairs, moreHairs };
}
