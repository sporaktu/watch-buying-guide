// The wrist view's hand held open, palm up, as someone shows a watch that lies in it (wrist-held.js lays the watch there). It is the same
// arm and the same fingers as on the wrist (wrist-arm.js, wrist-hand.js) with another pose and a palm: open(form) makes the measures of one
// from those of the other. Numbers only. Axes and millimetres as in wrist-arm.js: x to the fingertips, y to the little finger, z out
// of the back of the hand, so the palm is on the side of -z.
const { hypot, max, min, sqrt, tan, exp, floor, PI } = Math, D = PI / 180;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bell = (v, s) => exp(-0.5 * (v / s) ** 2);

// How each digit lies: bend and lean as DIGITS has them (wrist-hand.js); sink: how far its knuckle has come round to the palm's side, as those
// of the ring and the little finger do when a hand is cupped.
const POSE = {
  fore: { bend: [13, 36, 50], lean: 2.5 },
  middle: { bend: [15, 42, 58], lean: 4 },
  ring: { bend: [18, 47, 65], lean: 6.5, sink: 1.2 },
  little: { bend: [20, 47, 64], lean: 11.5, sink: 3.4 },
};
const THUMB = { line: [[31, -21, -7], [70, -50, -20], [96.5, -64, -34], [122.8, -72.5, -47]], up: [-0.1, -0.9, 0.35] };
// Open, the pad of each bone stands out between two folds, which are broader and softer than in a bent finger. The palm's side of FINGER.
const PADS = [[-0.6, 4], [-0.28, 5], [-0.08, 8], [0.12, 10.2], [0.4, 10.6], [0.6, 11.3], [0.82, 10.6], [1, 8.8], [1.2, 9.7], [1.46, 10.4], [1.78, 9.4], [2, 7.9], [2.2, 8.9], [2.5, 9.6], [2.8, 8.9], [3, 7.8]];

/** The three folds of a palm, thumb's side first: where each runs, how deep it is. They part the ball of the thumb from the hollow, the
 *  hollow from the pads, and the pads from the middle of the palm. */
export const FOLDS = [
  [1.5, [[98, -37], [94, -24], [84, -11], [70, -3], [54, 0], [39, -2]]],
  [1.0, [[97, -35], [94, -19], [87, -2], [77, 13], [67, 27]]],
  [1.2, [[119, -15], [111, -3], [103, 12], [98, 26], [96, 41]]],
];
/** A smooth line through points, n steps to each stretch. */
export function through(points, n = 12) {
  const out = []; for (let i = 0; i < points.length - 1; i++) { const a = points[max(0, i - 1)], b = points[i], c = points[i + 1], d = points[min(points.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const u = k / n; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); } }
  out.push(points[points.length - 1]); return out;
}
const LINES = FOLDS.map(([deep, points]) => [deep, through(points)]);

/** The palm's height towards whoever looks into it, over the middle of the hand, at x and y. */
function palmAt(x, y) {
  // the plane it all stands on: deep at the wrist, thin at the knuckles and thinner where the fingers begin
  let p = 24.5 - 14 * ease(30, 104, x);
  const mound = (cx, cy, rx, ry, a, b) => 1 - ease(a, b, hypot((x - cx) / rx, (y - cy) / ry));
  p += 12.5 * mound(58, -40, 46, 45, 0.45, 1.0);     // the ball of the thumb, steepest where the hand folds round it
  p += 6 * mound(56, 33, 52, 36, 0.2, 1.1);          // the heel, on the little finger's side
  p += 2.2 * bell(x - 112, 10) * (0.8 + 0.2 * Math.cos((y + 18) / 20.5 * 2 * PI));      // the pads at the roots of the fingers, fullest between them
  p -= 2.4 * bell(x - 84, 13) * bell(y - 2, 14);    // the hollow
  p += 3.5 * ease(6, 40, y) * ease(48, 92, x);     // and the little finger's side comes up when the hand is cupped
  for (const [deep, l] of LINES) {
    let best = 1e9, at = 0; for (let i = 0; i < l.length; i++) { const q = (x - l[i][0]) ** 2 + (y - l[i][1]) ** 2; if (q < best) { best = q; at = i / (l.length - 1); } }
    if (best < 100) p -= deep * bell(sqrt(best), 2.7) * ease(-0.02, 0.15, at) * (1 - ease(0.75, 1.02, at));
  }
  return p;
}

/** The skin of an open hand: form.skin of makeArm. */
export function palmSkin({ limb, section, digits, cone, ball, melt }) {
  const T = digits[4], four = digits.slice(0, 4), K = four.map((f) => f.joints[0]);
  const heads = K.map((k, i) => ball([k[0] - 1.5, k[1], k[2] + 0.2], [15, 10.2 * digits[i].fat, 10.6 * digits[i].fat]));
  const bones = K.map((k, i) => cone([40, [-13, -4.5, 5, 14][i], 7], [k[0] - 3, k[1], k[2] - 0.3], 11, 10 * digits[i].fat));
  // the thumb's first bone in its flesh
  const P = Array.from({ length: 73 }, (_, i) => { const s = i / 72 * (T.knots[1] + 21), c = T.at(s, T.C); return [...c, 10.5 + 3.5 * bell(s - 26, 15) - 5 * (1 - ease(0, 28, s)) - 2.8 * ease(T.knots[1] - 4, T.knots[1] + 21, s)]; });
  const first = (x, y, z) => {
    let b = 0, best = 1e9; const n = P.length - 1, far = (i) => (x - P[i][0]) ** 2 + (y - P[i][1]) ** 2 + (z - P[i][2]) ** 2;
    for (let i = 0; i <= n; i += 6) { const q = far(i); if (q < best) { best = q; b = i; } }
    for (let i = max(0, b - 5), e = min(n, b + 5); i <= e; i++) { const q = far(i); if (q < best) { best = q; b = i; } }
    let t = 0; if (b > 0 && b < n) { const u = far(b - 1), v = far(b + 1); t = clamp((u - v) / (2 * (u + v - 2 * best)), -0.5, 0.5); best -= (u - v) * t / 4; }
    const c = P[b], e = P[t < 0 ? b - 1 : min(n, b + 1)]; return sqrt(max(0, best)) - (c[3] + (e[3] - c[3]) * (t < 0 ? -t : t));
  };
  // the skin between the thumb and the forefinger: a fold hung between their bones
  const hung = [[14, 52, 8], [28, 66, 7.5], [40, 78, 6.5], [50, 86, 5.5]].map(([s, x, r]) => cone(T.at(s, T.C), [x, K[0][1] + 4, 1], r, r));
  const webs = [0, 1, 2].map((i) => { const p = (f, t) => { const s = f.knots[1] * t, c = f.at(s, f.C), u = f.at(s, f.U); return c.map((q, j) => q - u[j] * 3.5); }; return cone(p(digits[i], 0.42), p(digits[i + 1], 0.42), 6.6, 6.6); });
  // where the palm ends: on the back at the knuckles, on its own side a good way out along the fingers, at the folds they bend at
  const line = (list) => (y) => { let i = 0; while (i < list.length - 2 && y > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1]; return u + (v - u) * ease(0, 1, (y - a) / (b - a)); };
  const back = line([[-60, 96], [-28, 101], [-7.5, 105], [13.5, 99], [31.5, 90], [60, 78]]), front = line([[-46, 112], [-28, 125], [-7.5, 131], [13.5, 124], [31.5, 109], [46, 96]]);
  // where it runs into the fingers it takes the height and the slope of their own pads, and covers them
  const pads = four.map((f) => { const s = f.knots[1] * 0.5, c = f.at(s, f.C), u = f.at(s, f.U), r = f.reach(s, 0, -1, true); return [c[1], -(c[2] - u[2] * r), tan(f.bend[0] * D), c[0] - u[0] * r]; });
  const over = [1, 2, 3].map((j) => line([[-46, pads[0][j]], ...pads.map((q) => [q[0], q[j]]), [46, pads[3][j]]]));
  const palm = (x, y) => { const p = palmAt(x, y), e = front(y), t = ease(e - 24, e - 4, x); return t > 0 ? p + (over[0](y) + 3.2 + over[1](y) * (x - over[2](y)) - p) * t : p; };
  // worked out once, every millimetre, and read from there: smooth between (its slope too)
  const X0 = 20, Y0 = -70, W = 130, H = 130, grid = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) grid[j * W + i] = palm(X0 + i, Y0 + j);
  const w = (t) => [0.5 * (0.5 - t) ** 2, 0.75 - t * t, 0.5 * (0.5 + t) ** 2], g = (t) => [t - 0.5, -2 * t, t + 0.5];
  const read = (x, y, out) => { const u = clamp(x - X0, 1, W - 2.001), v = clamp(y - Y0, 1, H - 2.001), i = floor(u + 0.5), j = floor(v + 0.5), a = w(u - i), b = w(v - j), c = g(u - i), d = g(v - j); let p = 0, px = 0, py = 0; for (let n = 0; n < 3; n++) for (let m = 0; m < 3; m++) { const q = grid[(j + n - 1) * W + i + m - 1]; p += q * a[m] * b[n]; px += q * c[m] * b[n]; py += q * a[m] * d[n]; } out[0] = p; out[1] = px; out[2] = py; return out; };
  const R = [0, 0, 0];
  return (x, y, z) => {
    const up = section(x)[4], flat = ease(24, 54, x);
    // the arm's own form, drawn deeper on the palm's side and there cut off at the palm
    let d = limb(x, y, z < up ? up + (z - up) * (1 - 0.42 * flat) : z); if (d > 45) return d;
    if (flat > 0) { read(x, y, R); const cut = (-R[0] - z) / sqrt(1 + R[1] * R[1] + R[2] * R[2]); d += (-melt(-d, -cut, 27) - d) * flat; }
    if (x > 70) { const t = ease(8, -5, z); d = -melt(-d, back(y) + (front(y) - back(y)) * t - x, 14 - 5 * t); }
    const late = 9 * (1 - ease(24, 70, x));
    let b = 1e3; for (const m of bones) b = melt(b, m(x, y, z), 9); d = melt(d, b + late, 8);
    d = melt(d, first(x, y, z) + 12 * (1 - ease(26, 60, x)), 18 * ease(25, 60, x));
    for (const m of hung) d = melt(d, m(x, y, z) + late, 12);
    if (x > 44) { const soon = 15 * (1 - ease(44, 70, x)); for (const m of heads) d = melt(d, m(x, y, z) + soon, 9); for (const m of webs) d = melt(d, m(x, y, z) + soon, 7); }
    return d;
  };
}

/** The measures of an arm whose hand lies open, from those of the arm on the wrist. */
export function open(form) {
  const { digits, finger } = form.hand, padded = (u) => { let i = 0; while (i < PADS.length - 2 && u > PADS[i + 1][0]) i++; const [a, p] = PADS[i], [b, q] = PADS[i + 1]; return p + (q - p) * clamp((u - a) / (b - a), 0, 1); };
  const at = [...new Set([...finger.map((r) => r[0]), ...PADS.map((r) => r[0])])].sort((a, b) => a - b), row = (u) => { let i = 0; while (i < finger.length - 2 && u > finger[i + 1][0]) i++; const a = finger[i], b = finger[i + 1], t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1); return a.map((q, k) => q + (b[k] - q) * t); };
  return { ...form, skin: palmSkin, tuck: [3.4, 1.6], grid: { ...form.grid, step: form.grid.step * 0.84, cell: form.grid.cell * 0.84 }, hand: { ...form.hand, folds: [0.62, 1.9],
    finger: at.map((u) => { const [, wide, over] = row(u); return [u, wide, over, padded(u)]; }),
    digits: digits.map((d) => { if (d.thumb) return { ...d, ...THUMB }; const { sink = 0, ...p } = POSE[d.name]; return { ...d, ...p, soft: 2.5, start: [d.start[0], d.start[1], d.start[2] - sink] }; }) } };
}
