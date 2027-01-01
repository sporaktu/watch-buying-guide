// The wrist view's hand held open, palm up, as someone shows a watch that lies in it (wrist-held.js lays the watch there). It is the same
// arm and the same fingers as on the wrist (wrist-arm.js, wrist-hand.js) with another pose and a palm: open(form) makes the measures of one
// from those of the other. Numbers only. Axes and millimetres as in wrist-arm.js: x to the fingertips, y to the little finger, z out
// of the back of the hand, so the palm is on the side of -z.
const { hypot, max, min, sqrt, tan, exp, floor, PI } = Math, D = PI / 180;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bell = (v, s) => exp(-0.5 * (v / s) ** 2);

// How each digit lies: bend and lean as DIGITS has them (wrist-hand.js); sink: how far its knuckle has come round to the palm's side, as those
// of the ring and the little finger do when a hand is cupped.
const POSE = {
  fore: { bend: [11, 26, 35], lean: 2.5 },
  middle: { bend: [13, 31, 42], lean: 4 },
  ring: { bend: [16, 36, 49], lean: 6.5, sink: 1.2 },
  little: { bend: [18, 38, 51], lean: 11.5, sink: 3.4 },
};
const THUMB = { line: [[31, -21, -7], [60, -60.5, -14], [82, -83.5, -20.5], [102.2, -108.5, -26.7]], up: [-0.36, -0.3, 0.88] };
// Open, the pad of each bone stands out between two folds, which are broader and softer than in a bent finger. The palm's side of FINGER.
const PADS = [[-0.6, 4], [-0.28, 5], [-0.08, 8], [0.12, 10.2], [0.4, 10.6], [0.6, 11.3], [0.82, 10.6], [1, 8.8], [1.2, 9.7], [1.46, 10.4], [1.78, 9.4], [2, 7.9], [2.2, 8.9], [2.5, 9.6], [2.8, 8.9], [3, 7.8]];

/** The three folds of a palm, thumb's side first: where each runs, how deep it is. They part the ball of the thumb from the hollow, the
 *  hollow from the pads, and the pads from the middle of the palm. The third figure is how deep it is modelled, where that is less: the ball of
 *  the thumb rolls straight down to its line, and a trough there would leave a lit strip between its shaded side and the line. */
export const FOLDS = [
  [1.5, [[98, -37], [94, -24], [84, -11], [70, -3], [54, 0], [39, -2]], 0.5],
  [1.0, [[97, -35], [94, -19], [87, -2], [77, 13], [67, 27]]],
  [1.2, [[119, -15], [111, -3], [103, 12], [98, 26], [96, 41]]],
];
/** A smooth line through points, n steps to each stretch. */
export function through(points, n = 12) {
  const out = []; for (let i = 0; i < points.length - 1; i++) { const a = points[max(0, i - 1)], b = points[i], c = points[i + 1], d = points[min(points.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const u = k / n; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); } }
  out.push(points[points.length - 1]); return out;
}
const LINES = FOLDS.map(([deep, points, cut = deep]) => [cut, through(points)]);

/** The palm's height towards whoever looks into it, over the middle of the hand, at x and y. */
function palmAt(x, y) {
  // the plane it all stands on: deep at the wrist, thin at the knuckles and thinner where the fingers begin
  let p = 24.5 - 14 * ease(30, 104, x);
  const mound = (cx, cy, rx, ry, a, b) => 1 - ease(a, b, hypot((x - cx) / rx, (y - cy) / ry));
  p += 8.4 * mound(56, -43.3, 58.2, 44.7, 0.1, 1.1);     // the ball of the thumb: broad and low, and no edge to it anywhere
  p += 6 * mound(56, 33, 52, 36, 0.2, 1.1);          // the heel, on the little finger's side
  p += 2.2 * bell(x - 112, 10) * (0.8 + 0.2 * Math.cos((y + 18) / 20.5 * 2 * PI));      // the pads at the roots of the fingers, fullest between them
  p -= 2.1 * bell(x - 84, 13) * bell(y - 2, 14);    // the hollow
  p += 3.5 * ease(6, 40, y) * ease(48, 92, x);     // and the little finger's side comes up when the hand is cupped
  for (const [deep, l] of LINES) {
    let best = 1e9, at = 0; for (let i = 0; i < l.length; i++) { const q = (x - l[i][0]) ** 2 + (y - l[i][1]) ** 2; if (q < best) { best = q; at = i / (l.length - 1); } }
    if (best < 100) p -= deep * bell(sqrt(best), 2.7) * ease(-0.02, 0.15, at) * (1 - ease(0.75, 1.02, at));
  }
  return p;
}

/** The skin of an open hand: form.skin of makeArm. table: the palm's heights, where a worker has worked them out. */
export function palmSkin({ limb, section, digits, palm: { size: [L, B, H] }, cone, ball, melt, table }) {
  // All of it is drawn on the first arm's hand; another's is so much longer, broader and thicker (its palm.size, as its fingers have it)
  const far_ = (x) => 24 + (x - 24) * L, own = (x) => 24 + (x - 24) / L, G = (L + B) / 2;
  const T = digits[4], four = digits.slice(0, 4), K = four.map((f) => f.joints[0]);
  const heads = K.map((k, i) => ball([k[0] - 1.5, k[1], k[2] + 0.2], [15 * L, 10.2 * digits[i].fat * B, 10.6 * digits[i].fat * H]));
  const bones = K.map((k, i) => cone([far_(40), [-13, -4.5, 5, 14][i] * B, 7 * H], [k[0] - 3, k[1], k[2] - 0.3], 11 * H, 10 * digits[i].fat * H));
  // the thumb's first bone in its flesh
  const P = Array.from({ length: 73 }, (_, i) => { const s = i / 72 * (T.knots[1] + 27), c = T.at(s, T.C); return [...c, (12 + 2 * bell(s / G - 30, 20) - 5 * (1 - ease(0, 28, s / G)) - 3.6 * ease(T.knots[1] - 12, T.knots[1] + 26, s)) * H]; });
  const first = (x, y, z) => {
    let b = 0, best = 1e9; const n = P.length - 1, far = (i) => (x - P[i][0]) ** 2 + (y - P[i][1]) ** 2 + (z - P[i][2]) ** 2;
    for (let i = 0; i <= n; i += 6) { const q = far(i); if (q < best) { best = q; b = i; } }
    for (let i = max(0, b - 5), e = min(n, b + 5); i <= e; i++) { const q = far(i); if (q < best) { best = q; b = i; } }
    let t = 0; if (b > 0 && b < n) { const u = far(b - 1), v = far(b + 1); t = clamp((u - v) / (2 * (u + v - 2 * best)), -0.5, 0.5); best -= (u - v) * t / 4; }
    const c = P[b], e = P[t < 0 ? b - 1 : min(n, b + 1)]; return sqrt(max(0, best)) - (c[3] + (e[3] - c[3]) * (t < 0 ? -t : t));
  };
  // and the flesh that runs into it from the wrist: without it the hand's edge has a notch there
  const swell = cone([4, -17 * B, -4 * H], [far_(51), -46 * B, -10.5 * H], 11 * H, 13.5 * H), into = (d, x, y, z) => { const t = ease(0, 34, x); return t > 0 ? melt(d, swell(x, y, z) + 10 * (1 - t), 20 * t) : d; };
  // the skin between the thumb and the forefinger: a fold hung between their bones, in bars. For each: how far along the thumb it
  // starts, how far along the hand it ends, how thick it is, and where its end lies from the forefinger's knuckle, across and in depth
  const hung = [[20.8, 45.9, 5.7, 0, -3.9], [19.2, 68, 8, 6.4, -8.1], [18.9, 87, 6.7, 2, -0.9], [36.1, 84.4, 4, -12.6, -13.2], [42.3, 96.4, 6.5, 2.2, 4.8]].map(([s, x, r, y, z]) => cone(T.at(s * G, T.C), [far_(x), K[0][1] + y, z], r * H, r * H));
  const webs = [0, 1, 2].map((i) => { const p = (f, t) => { const s = f.knots[1] * t, c = f.at(s, f.C), u = f.at(s, f.U); return c.map((q, j) => q - u[j] * 3.5); }; return cone(p(digits[i], 0.42), p(digits[i + 1], 0.42), 6.6, 6.6); });
  // where the palm ends: on the back at the knuckles, on its own side a good way out along the fingers, at the folds they bend at
  const line = (list) => (y) => { let i = 0; while (i < list.length - 2 && y > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1]; return u + (v - u) * ease(0, 1, (y - a) / (b - a)); };
  const drawn = ([y, x]) => [y * B, far_(x)], back = line([[-60, 96], [-28, 101], [-7.5, 105], [13.5, 99], [31.5, 90], [60, 78]].map(drawn)), front = line([[-46, 112], [-28, 125], [-7.5, 131], [13.5, 124], [31.5, 109], [46, 96]].map(drawn));
  // where it runs into the fingers it takes the height and the slope of their own pads, and covers them
  const pads = four.map((f) => { const s = f.knots[1] * 0.5, c = f.at(s, f.C), u = f.at(s, f.U), r = f.reach(s, 0, -1, true); return [c[1], -(c[2] - u[2] * r), tan(f.bend[0] * D), c[0] - u[0] * r]; });
  const over = [1, 2, 3].map((j) => line([[-46 * B, pads[0][j]], ...pads.map((q) => [q[0], q[j]]), [46 * B, pads[3][j]]]));
  const palm = (x, y) => { const p = palmAt(own(x), y / B) * H, e = front(y), t = ease(e - 24, e - 4, x); return t > 0 ? p + (over[0](y) + 3.2 + over[1](y) * (x - over[2](y)) - p) * t : p; };
  // worked out once, every millimetre, and read from there: smooth between (its slope too)
  const X0 = 20, Y0 = -70, W = 130, N = 130, grid = table || new Float32Array(W * N); if (!table) for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) grid[j * W + i] = palm(far_(X0 + i), (Y0 + j) * B);
  const w = (t) => [0.5 * (0.5 - t) ** 2, 0.75 - t * t, 0.5 * (0.5 + t) ** 2], g = (t) => [t - 0.5, -2 * t, t + 0.5];
  const read = (x, y, out) => { const u = clamp(own(x) - X0, 1, W - 2.001), v = clamp(y / B - Y0, 1, N - 2.001), i = floor(u + 0.5), j = floor(v + 0.5), a = w(u - i), b = w(v - j), c = g(u - i), d = g(v - j); let p = 0, px = 0, py = 0; for (let n = 0; n < 3; n++) for (let m = 0; m < 3; m++) { const q = grid[(j + n - 1) * W + i + m - 1]; p += q * a[m] * b[n]; px += q * c[m] * b[n]; py += q * a[m] * d[n]; } out[0] = p; out[1] = px / L; out[2] = py / B; return out; };
  const R = [0, 0, 0];
  const skin = (x, y, z) => {
    if (x <= 24) return into(limb(x, y, z), x, y, z);
    const up = section(x)[4], at = own(x), flat = ease(24, 54, at);
    // the arm's own form, drawn deeper on the palm's side and there cut off at the palm
    let d = limb(x, y, z < up ? up + (z - up) * (1 - 0.42 * flat) : z); if (d > 64) return d;      // beyond the flesh at the root of the longest thumb
    if (flat > 0) { read(x, y, R); const cut = (-R[0] - z) / sqrt(1 + R[1] * R[1] + R[2] * R[2]); d += (-melt(-d, -cut, 27) - d) * flat; }
    if (at > 70) { const t = ease(8, -5, z); d = -melt(-d, back(y) + (front(y) - back(y)) * t - x, 14 - 5 * t); }
    const late = 9 * (1 - ease(24, 70, at));
    let b = 1e3; for (const m of bones) b = melt(b, m(x, y, z), 9); d = melt(d, b + late, 8);
    d = melt(d, first(x, y, z) + 12 * (1 - ease(26, 60, at)), 18 * ease(25, 60, at));
    d = into(d, x, y, z);
    for (const m of hung) d = melt(d, m(x, y, z) + late, 16);
    if (at > 44) { const soon = 15 * (1 - ease(44, 70, at)); for (const m of heads) d = melt(d, m(x, y, z) + soon, 9); for (const m of webs) d = melt(d, m(x, y, z) + soon, 7); }
    return d;
  };
  skin.table = grid; return skin;
}

/** The measures of an arm whose hand lies open, from those of the arm on the wrist. table: as in palmSkin(). */
export function open(form, table) {
  const { digits, finger } = form.hand, [L, B, H] = form.palm.size, fine = L > 1 ? 0.95 : 1, padded = (u) => { let i = 0; while (i < PADS.length - 2 && u > PADS[i + 1][0]) i++; const [a, p] = PADS[i], [b, q] = PADS[i + 1]; return p + (q - p) * clamp((u - a) / (b - a), 0, 1); };
  const at = [...new Set([...finger.map((r) => r[0]), ...PADS.map((r) => r[0])])].sort((a, b) => a - b), row = (u) => { let i = 0; while (i < finger.length - 2 && u > finger[i + 1][0]) i++; const a = finger[i], b = finger[i + 1], t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1); return a.map((q, k) => q + (b[k] - q) * t); };
  return { ...form, skin: palmSkin, table, tuck: [3.4, 1.6], grid: { ...form.grid, step: form.grid.step * 0.84, cell: form.grid.cell * 0.84 }, hand: { ...form.hand, folds: [0.62, 1.9],
    finger: at.map((u) => { const [, wide, over] = row(u), slim = 1 - 0.13 * ease(0.7, 2.7, u); return [u, wide * slim, over * slim, padded(u) * slim * fine]; }),
    digits: digits.map((d) => { if (d.thumb) { const [a] = d.line, [b] = THUMB.line; return { ...d, up: THUMB.up, line: THUMB.line.map((q) => q.map((v, j) => a[j] + (v - b[j]) * [L, B, H][j])) }; } const { sink = 0, ...p } = POSE[d.name]; return { ...d, ...p, soft: 2.5, start: [d.start[0], d.start[1], d.start[2] - sink] }; }) } };
}

// ---- The palm's skin: a map laid flat over the hand, SIZE mm square from x0 and y0.
export const PALM = { x0: 0, y0: -80, size: 150 };
// The finer lines: how strongly each shows, and where it runs. They cross the hollow and the pads between the folds.
const FINE = [
  [0.6, [[56, 4], [70, 6], [86, 8], [100, 10]]], [0.45, [[62, 14], [76, 20], [92, 24]]], [0.4, [[90, -24], [84, -14], [76, -8]]], [0.42, [[104, -30], [106, -22], [105, -14]]], [0.36, [[48, 18], [60, 24], [72, 34]]],
  [0.4, [[60, -8], [68, 4], [70, 14]]], [0.34, [[88, 2], [96, -4], [104, -8]]], [0.3, [[112, 4], [104, 6], [96, 4]]], [0.36, [[80, 30], [90, 34], [98, 38]]], [0.3, [[44, 8], [52, 16], [56, 28]]], [0.3, [[72, -40], [66, -30], [58, -22]]], [0.26, [[80, -44], [74, -32], [66, -22]]], [0.26, [[58, -46], [54, -34], [48, -24]]], [0.24, [[88, -42], [84, -32], [78, -24]]],
];
// The lines where it bends: across the wrist, and at the root of each finger. How strong, how wide, where.
const BENDS = [
  [0.15, 0.42, [[13, -31], [16.6, -20], [18, -8], [18.6, 1]]], [0.13, 0.36, [[17.4, -5], [17.6, 7], [15.6, 18], [12, 29]]], [0.1, 0.36, [[21.5, -25], [24.4, -15], [25.4, -5]]], [0.09, 0.32, [[24.6, 1], [23.4, 12], [19.6, 24]]],
  [0.12, 1.3, [[12, -32], [16.8, -18], [18, -3], [16.6, 12], [12, 30]]], [0.1, 1.2, [[21, -28], [24.6, -13], [25, 2], [20, 26]]],      // soft hollows under both
  [0.44, 0.38, [[120, -39], [123, -33], [124.5, -26], [124, -19]]], [0.44, 0.38, [[127.5, -17], [130, -11], [130, -4], [127, 2]]], [0.44, 0.38, [[124, 4], [124.5, 11], [122, 18], [118.5, 22]]], [0.44, 0.38, [[111.5, 23], [110, 30], [106.5, 36], [101, 41]]],
  [0.24, 0.32, [[116, -36], [119, -28], [119.5, -20]]], [0.26, 0.32, [[124, -15], [126, -8], [124.5, 0]]], [0.24, 0.32, [[119.5, 6], [119, 13], [116, 20]]],
];
/** { data, w, h }: RGBA bytes: the slope of the skin along x and y; how pink it is (0.35 as elsewhere); how much blood shows in a line. */
export function palmMap(rand) {
  const N = 512, mm = PALM.size / N, high = new Float32Array(N * N), pink = new Float32Array(N * N), red = new Float32Array(N * N);
  const dab = (map, x, y, r, v) => { const cx = (x - PALM.x0) / mm, cy = (y - PALM.y0) / mm, n = Math.ceil(3 * r / mm); for (let j = max(0, floor(cy) - n); j <= min(N - 1, floor(cy) + n); j++) for (let i = max(0, floor(cx) - n); i <= min(N - 1, floor(cx) + n); i++) map[j * N + i] += v * exp(-0.5 * ((i - cx) ** 2 + (j - cy) ** 2) * mm * mm / r / r); };
  const wander = (step) => { const p = Array.from({ length: 200 }, rand); return (s) => { const i = floor(s / step), t = s / step - i, k = t * t * (3 - 2 * t); return p[i % 200] + (p[(i + 1) % 200] - p[i % 200]) * k - 0.5; }; };
  const line = (points, v, r, sway, blood) => {
    const l = through(points, 24), bow = wander(5), side = wander(2.2), deep = wander(6); let along = 0;
    for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (r * 0.5)), t = i / l.length, end = ease(0, 0.14, t) * (1 - ease(0.7, 1, t)), nx = -(b[1] - a[1]) / (d || 1), ny = (b[0] - a[0]) / (d || 1);
      for (let k = 0; k < n; k++) { const f = k / n, s = along + d * f, o = sway * (bow(s) + 0.4 * side(s)), x = a[0] + (b[0] - a[0]) * f + nx * o, y = a[1] + (b[1] - a[1]) * f + ny * o, w = end * (0.75 + 0.7 * deep(s)); dab(high, x, y, r, -v * w * 0.36); dab(red, x, y, r * 1.15, blood * w * 0.22); }
      along += d; }
  };
  for (const [deep, points] of FOLDS) { line(points, 0, 1.25, 0.3, 0.26 * deep);      // the floor of a fold lies in shade: without it a pale strip runs beside the line
    line(points, 0.4 * deep, 0.42, 0.45, 0.56); }
  for (const [v, r, points] of BENDS) line(points, v, r, 0.5, r > 1 ? v : min(0.55, 3 * v));      // seen by their colour more than by their depth
  for (const [v, points] of FINE) line(points, 0.11 * v, 0.28, 2.2, 0.6 * v);
  // fine short lines all over, most of them across the hand
  for (let i = 0; i < 150; i++) { const x = 34 + rand() * 90, y = -58 + rand() * 98, a = (y < -18 ? 0.9 : 1.5) + (rand() + rand() - 1) * 1.1, l = 3 + rand() * 7; line([[x, y], [x + Math.cos(a) * l / 2 + rand() - 0.5, y + Math.sin(a) * l / 2 + rand() - 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 0.016 + 0.018 * rand(), 0.22, 0.6, 0.07 + 0.09 * rand()); }
  // the heel, the ball of the thumb and the pads are red, the hollow is pale and a little yellow; blotches over all of it
  for (const [x, y, r, v] of [[52, 30, 13, 0.34], [70, 34, 12, 0.3], [88, 36, 10, 0.24], [54, -40, 17, 0.17], [70, -46, 15, 0.17], [112, -18, 7, 0.26], [116, 3, 7, 0.26], [110, 23, 7, 0.28], [104, 36, 7, 0.26], [110, -34, 8, 0.18], [82, -2, 15, -0.2], [66, -4, 11, -0.12]]) dab(pink, x, y, r, v);
  for (let i = 0; i < 420; i++) dab(pink, PALM.x0 + rand() * PALM.size, PALM.y0 + rand() * PALM.size, 1.6 + rand() * rand() * 7, (rand() - 0.5) * 0.26);
  // Finer ones still, in sets that run side by side, most of them on the ball of the thumb. Straight, faint, and colour alone: bolder or astray they look like hairs, and in relief like scratches
  for (let i = 0; i < 64; i++) {
    const ball = i % 3 > 0, x = ball ? 34 + rand() * 52 : 40 + rand() * 76, y = ball ? -58 + rand() * 46 : -8 + rand() * 46, a = (ball ? (i % 2 ? 0.62 : 1.25) : 1.5) + (rand() - 0.5) * 0.3, gap = 0.9 + 0.7 * rand();
    for (let k = 0; k < 6; k++) { const l = 5 + 8 * rand(), o = (k - 2.5) * gap + 0.4 * rand(), u = x - Math.sin(a) * o + 2 * rand(), v = y + Math.cos(a) * o, b = a + (rand() - 0.5) * 0.12; line([[u, v], [u + Math.cos(a) * l / 2, v + Math.sin(a) * l / 2], [u + Math.cos(b) * l, v + Math.sin(b) * l]], 0, 0.17, 0.15, 0.05 + 0.07 * rand()); }
  }
  const data = new Uint8Array(4 * N * N), byte = (v) => max(0, min(255, Math.round(v * 255))), at = (x, y) => high[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = 4 * (j * N + i), edge = min(i, j, N - 1 - i, N - 1 - j) < 2 ? 0 : 1; data[o] = byte(0.50196 + edge * (at(i + 1, j) - at(i - 1, j)) / (2 * mm) / 2); data[o + 1] = byte(0.50196 + edge * (at(i, j + 1) - at(i, j - 1)) / (2 * mm) / 2); data[o + 2] = byte(0.35 + edge * pink[j * N + i] * 0.5); data[o + 3] = byte(edge * min(1, red[j * N + i])); }
  return { data, w: N, h: N };
}
