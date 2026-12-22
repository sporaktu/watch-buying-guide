// Outlines of calibre 115 seen from the back, as plain data in mm: x to the right as seen from the back, y up (12 o'clock),
// heights over the bridges' face (z, + toward the viewer; the watch's z = 0.2 - z). No three.js here: work/over.py reads it.
// Traced on Caseback-Image-1 (nearly square-on) and, for the top left corner it does not show, on g11371 and 10037. Heights
// come from how far a part shifts between those pictures. One export for each level, so that each can be laid over at its own height.
const TAU = Math.PI * 2, DEG = Math.PI / 180;
/** Points on a circle from angle a0 to a1, degrees anticlockwise from +x; both ends included. */
export const arc = (cx, cy, r, a0, a1, n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 5))) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export const circle = (cx, cy, r, n = 48) => arc(cx, cy, r, 0, 360 - 360 / n, n - 1);
/** An arc about c that runs from the direction of point p to that of point q. dir 1 anticlockwise, -1 clockwise. */
const sweep = (c, r, p, q, dir) => { const a = Math.atan2(p[1] - c[1], p[0] - c[0]) / DEG; let b = Math.atan2(q[1] - c[1], q[0] - c[0]) / DEG; while ((b - a) * dir < 0) b += 360 * dir; return arc(c[0], c[1], r, a, b); };
/** Round chosen corners: points given as [x, y, radius] are replaced by an arc. */
export function round(pts) {
  const out = [], n = pts.length;
  pts.forEach((p, i) => {
    if (!p[2]) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], ux = a[0] - p[0], uy = a[1] - p[1], vx = b[0] - p[0], vy = b[1] - p[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    const half = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / lu / lv))) / 2, d = Math.min(p[2] / Math.tan(half), lu * 0.49, lv * 0.49), k = 5;
    const A = [p[0] + ux / lu * d, p[1] + uy / lu * d], B = [p[0] + vx / lv * d, p[1] + vy / lv * d];
    for (let j = 0; j <= k; j++) { const t = j / k, s = 1 - t; out.push([s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]); }
  });
  return out;
}

/** Blur a picture of one number a pixel (w wide, h high) by `px` pixels, in place: three running means each way, close to a true blur. */
export function soften(a, w, h, px) {
  const R = Math.max(1, Math.round(px * 0.98)), line = new Float32Array(Math.max(w, h));
  const pass = (n, from, step) => { let sum = 0; const at = i => a[from + Math.min(n - 1, Math.max(0, i)) * step]; for (let i = -R; i <= R; i++) sum += at(i); for (let i = 0; i < n; i++) { line[i] = sum / (2 * R + 1); sum += at(i + R + 1) - at(i - R); } for (let i = 0; i < n; i++) a[from + i * step] = line[i]; };
  for (let k = 0; k < 3; k++) { for (let y = 0; y < h; y++) pass(w, y * w, 1); for (let x = 0; x < w; x++) pass(h, x, w); }
  return a;
}

// --- axes, [R3]: solved on the four back pictures ---
export const AX = {
  barrel: [0.94, 6.09],            // ratchet wheel
  crown: [-10.19, 7.92], crownPinion: [-12.15, 5.2],
  balance: [1.02, -11.88],
  giltL: [-2.95, 0.42], giltR: [2.05, 1.02],        // two gilt wheels under the ratchet wheel
  second: [-6.19, -3.44], low: [-12.56, -6.66],     // two gilt wheels under the bridge, each on its ruby
  regulator: [6.8, -12.7], click: [11.95, 7.28],
};
export const R_OUT = 16.62;        // [R] outer edge of the bridges' faces; they widen below to the calibre's 34
const C0 = [0, 0], B = AX.barrel, BAL = AX.balance;
const WELL = 9.55;                 // [R] the round well the ratchet wheel turns in
const pocketL = [-12.5, -2.5], pocketR = [-8.95, -1.46];

// --- level 0: the bridges' face ---
/** The barrel bridge: the arched frame along the top with its screw, the crown wheel's place, the left and right parts. */
const barrelBridge = [
  ...sweep(B, 9.7, [7.5, -1.04], [10.43, 4.4], 1),                                       // along the well, from the slit to the finger's end
  [11.2, 4.86], [11.33, 4.78], [11.22, 3.9], [10.97, 2.9], [10.55, 1.65], [10.12, 0.85], // the finger beside the opening
  [9.68, 0.02, 0.25], [13.16, -1.02, 0.5], [13.1, 1.4], [12.76, 3.2, 0.35], [14.78, 4.62, 0.4], [14.05, 6.86, 0.6],
  [12.55, 5.86],
  ...sweep(AX.click, 1.25, [12.45, 5.8], [11.3, 8.55], 1),                               // the click's sink
  [11.3, 8.62], [12.84, 9.8, 0.55],
  ...sweep(C0, 16.2, [12.3, 10.55], [1.2, 16.15], 1),
  [1.05, 16.17, 0.1], [1.02, 15.66], ...sweep(C0, 15.66, [1.02, 15.6], [-1.2, 15.6], 1), [-1.28, 16.15],     // the tab at 12
  ...sweep(C0, 16.2, [-1.5, 16.1], [-7.6, 14.3], 1),
  [-8.75, 13.7, 0.35], [-7.05, 12.47],
  ...sweep(B, 10.17, [-7.05, 12.47], [-8.4, 10.08], 1),
  ...sweep(AX.crown, 2.67, [-8.4, 10.08], [-11.0, 10.45], 1),                            // the crown wheel's sink, upper side
  ...sweep([-12.35, 11.1], 1.36, [-11.05, 10.7], [-11.36, 12.0], 1),                      // the round bite, open right through
];
/** The bridge's outer edge, from the round bite over 12 to the slit on the right (clockwise). */
const barrelOuter = sweep(C0, R_OUT, [-11.4, 12.1], [16.2, -3.7], -1);
const slitUpper = [[16.1, -3.69], [15, -3.27], [14, -2.9], [13, -2.5], [12, -2.11], [11, -1.8], [10, -1.51], [9, -1.26], [8, -1.08]];
export const BARREL_BRIDGE = round([...barrelOuter, ...slitUpper, ...barrelBridge]);
/** Its left part, beyond the crown wheel: between the round bite, the small bite, the slit round the screw and the well. */
export const LEFT_BRIDGE = round([
  ...sweep(C0, R_OUT, [-13.29, 9.98], [-15.3, 7.4], 1),
  ...sweep([-15.0, 6.4], 0.71, [-15.0, 7.1], [-15.05, 5.68], -1), [-15.5, 5.82],
  ...sweep(C0, R_OUT, [-15.6, 5.77], [-16.45, 2.42], 1),
  [-15.9, 2.66], [-15.2, 2.72, 0.8], [-14.25, 2.45, 0.9], [-13.78, 1.5], [-13.05, -0.02],        // upper side of the slit
  ...sweep(pocketL, 2.55, [-12.95, 0.03], [-11.08, -0.17], -1), ...sweep(pocketR, 2.54, [-11.05, -0.05], [-7.95, 0.85], -1),
  ...sweep(B, 9.5, [-7.02, 0.97], [-8.03, 2.98], -1),
  [-8.7, 2.96, 0.35], [-9.0, 4.4], [-9.1, 5.64], [-10.0, 5.43], [-10.4, 5.15],
  ...sweep([-12.5, 5.05], 1.43, [-10.95, 4.5], [-13.45, 6.15], -1), [-12.85, 6.62],
  ...sweep(AX.crown, 2.52, [-12.6, 7.05], [-12.05, 9.6], -1),
  ...sweep([-12.35, 11.1], 1.38, [-12.05, 9.75], [-12.97, 10.31], -1),
]);
/** The wheel bridge: the left edge with its screw, the bar with PAT., the ring under the ratchet wheel, the two bars on the right, the arch over the balance. */
export const TRAIN_BRIDGE = round([
  ...sweep(C0, R_OUT, [-16.6, 0.6], [-6.1, -15.48], 1),
  [-5, -14.4], [-3.98, -13.72], [-3.72, -13.4, 0.2], [-3.92, -12.7],
  ...sweep(BAL, 5.03, [-3.95, -12.2], [5.0, -8.68], -1),
  [5.55, -8.8], [8.7, -9.56], [10.73, -10.46],
  [11.6, -9.42, 0.3], [12.3, -9.1, 0.5], [13.58, -9.8],
  ...sweep(C0, R_OUT + 0.08, [13.58, -9.8], [15.76, -5.42], 1),
  [15.1, -5.07, 0.3], [14.72, -4.45, 0.4], [15.02, -3.46],
  [14, -3.12], [13, -2.76], [12, -2.42], [11, -2.12], [10, -1.84], [9, -1.6], [8, -1.36], [7.4, -1.2, 0.25], [6.9, -1.42],
  ...sweep(B, 9.57, [6.9, -1.45], [-6.92, 0.8], -1),
  [-7.62, 0.7],
  ...sweep(pocketR, 2.57, [-7.55, 0.68], [-9.1, -4.03], -1), [-9.38, -4.0],
  [-14.05, -6.36], [-14.62, -6.62, 0.3], [-15.05, -5.5, 0.6], [-15.1, -4.95, 0.4], [-14.43, -4.2],
  ...sweep(pocketL, 2.56, [-14.43, -4.2], [-13.35, -0.1], -1),
  ...sweep([-15.22, 1.37], 1.33, [-14.0, 1.0], [-16.47, 0.92], -1),
]);
/** The large opening across the wheel bridge, between the bar with PAT., the ring, the bars on the right and the arch. */
export const OPENING = round([
  [-4.15, -3.12, 0.35], ...sweep(B, 10.5, [-3.5, -3.42], [6.1, -3.05], 1),
  [6.75, -2.56, 0.4], [12.62, -4.08, 0.45], [11.7, -5.9], [11, -7.27], [9.72, -9.2, 0.5], [6.4, -8.1],
  ...sweep(BAL, 6.52, [5.75, -7.4], [-3.18, -7.0], 1), [-4.77, -6.84],
  [-5.22, -7.3], [-5.66, -7.95], [-6.08, -8.8], [-6.32, -9.75],
  [-6.62, -10.95, 0.35], [-8.2, -9.86, 0.4], [-8.28, -9.1], [-8.64, -8.42, 0.4], [-9.25, -8.1], [-10.05, -8.0, 0.35], [-10.45, -7.45, 0.3],
]);
/** The window at the lower left, over the train. */
export const WINDOW = round([
  [-11.45, -8.2, 0.35], [-13.05, -9.1, 0.4], [-12.1, -10.45], [-11.2, -11.45], [-10.1, -12.48], [-8.6, -13.5, 0.55], [-7.68, -11.95, 0.35], [-9.1, -10.8, 0.4], [-10.2, -10.5, 0.4], [-10.77, -9.7, 0.4], [-10.8, -8.95, 0.3],
]);

/** Everything open right through the watch behind the bridges, for whoever builds what lies in front of it. */
/** The sink of the crown wheel and its pinion, floor at -0.72. */
export const CROWN_FLOOR = { z: -0.72, outline: round([...arc(AX.crown[0], AX.crown[1], 2.9, 20, 107), ...sweep([-12.35, 11.1], 1.36, [-11.08, 10.61], [-13.0, 9.9], -1), [-13.4, 8.4], [-14.2, 6.6], [-14.3, 4.4], [-12.8, 3.4], [-10.6, 4.0], [-9.0, 5.2], [-8.1, 6.6]]) };
export const CROWN_UNDER = { at: [-12.55, 5.02], r: 1.36, teeth: 12, root: 0.95, z: -0.4 };

export const THROUGH = {
  right: { outline: round([[9.68, 0.02, 0.25], [13.16, -1.02, 0.5], [13.1, 1.4], [12.76, 3.2, 0.35], [14.78, 4.62, 0.4], [14.05, 6.86, 0.6], [11.3, 4.95], [11.22, 3.9], [10.55, 1.65]]) },
  bite: { outline: circle(-12.35, 11.1, 1.36) },
  smallBite: { outline: circle(-15.0, 6.4, 0.71) },
};

// --- the ratchet wheel, face at +0.13 ---
export const RATCHET = { z: 0.13, r: 9.38, teeth: 100, root: 8.88, rimOut: 8.8, rimIn: 7.86, hub: 3.05, sink: 2.13, spokes: 5, spokeRim: 0.9, spokeHub: 1.3, at: 112 };   // [R] teeth counted on two pictures; `at`: where a spoke stands on the maker's picture
/** The five openings of the ratchet wheel, about its own axis: the spokes widen toward the hub. */
export const RATCHET_HOLES = Array.from({ length: 5 }, (_, k) => {
  const a = RATCHET.at + 72 * k, b = a + 72, w = (r, h) => Math.asin(h / 2 / r) / DEG, o = w(RATCHET.rimIn, RATCHET.spokeRim), i = w(RATCHET.hub, RATCHET.spokeHub);
  const out = arc(0, 0, RATCHET.rimIn, a + o, b - o, 14), inn = arc(0, 0, RATCHET.hub, b - i, a + i, 6);
  out[0][2] = out.at(-1)[2] = inn[0][2] = inn.at(-1)[2] = 0.09;
  return round([...out, ...inn]);
});
export const CROWN = { z: 0.02, r: 2.38, teeth: 24, root: 1.88, sink: 1.1 }, CROWN_PINION = { z: 0.02, r: 1.33, teeth: 12, root: 0.86 };   // [R]

// --- the click, face at +0.2: a ring with a beak in the ratchet's teeth and a tail for its spring ---
export const CLICK = { z: 0.2, outline: round([
  [9.76, 7.28, 0.06], [9.8, 7.42, 0.06], [10.2, 7.55], [10.8, 7.82], [11.16, 8.1],
  ...sweep(AX.click, 1.03, [11.3, 8.2], [12.6, 6.5], -1),
  [12.3, 6.2, 0.1], [12.12, 5.95, 0.1], [12.22, 5.62], [12.14, 5.46, 0.08], [11.9, 5.55, 0.1], [11.6, 5.9], [11.28, 6.45], [10.82, 6.8], [10.25, 7.08],
]) };
/** The floor of the click's sink, and under the finger beside it. */
export const CLICK_FLOOR = { z: -0.38, outline: round([[10.3, 7.98], [11.3, 8.66], [12.6, 8.7], [13.3, 7.5], [13.2, 6.4], [12.5, 5.82], [11.3, 4.92], [10.4, 4.3], ...sweep(B, 9.62, [10.4, 4.45], [10.3, 7.9], 1)]) };

// --- the arms of the barrel bridge that run under the ratchet wheel, face at -0.6 ---
/** All arms as one plate: outside first, then the two gaps (see build). The hub is a ring round the arbor. */
export const ARM_PLATE = { z: -0.5, outline: round([
  [-2.2, 15.4], [-1.95, 13.6], [-3.05, 9.0], [-3.5, 7.4, 0.3], [-3.8, 5.5, 0.4], [-6.62, 3.95], [-8.2, 2.9],
  ...sweep(AX.giltL, 5.4, [-8.2, 2.4], [-7.4, -2.4], 1), [-6.6, -1.7], ...sweep(AX.giltL, 2.86, [-5.5, -0.9], [-2.5, 3.3], -1), [-1.5, 4.4],
  ...sweep(B, 2.9, [-1.5, 4.4], [3.4, 4.5], 1), [3.85, 4.22], [7.65, 1.9], [9.3, 0.9], ...sweep(B, 9.5, [9.3, 0.95], [10.2, 3.9], 1), [8.5, 3.12], [4.08, 5.95, 0.2],
  ...sweep(B, 3.15, [4.0, 6.4], [2.95, 8.55], 1), [2.75, 9.3], [1.56, 13.8], [1.75, 15.4],
]), holes: [round([[-0.52, 13.7, 0.2], [0.35, 13.8, 0.25], [1.36, 9.4], ...sweep(B, 3.15, [1.3, 9.2], [-0.95, 8.6], 1), [-1.45, 8.7]])] };
/** Sunk floors under the two gilt wheels, open to the arms' plate: discs with the wheel's own axis. */
export const GILT_FLOOR = { z: -0.68, r: 2.76 };
export const GILT = { z: -0.13, r: 2.67, teeth: 55, root: 2.42, rimIn: 2.08, hub: 1.32, spokes: 5, spokeW: 0.46, disc: 1.02, bore: 0.4, atL: 105, atR: 65 };   // [R] teeth 54 to 57 counted: they mesh, so the same

// --- the sink with the two steel wheels, floor at -0.62 ---
export const SINK_FLOOR = { z: -0.62, outline: round([
  [-13.6, 0.5], [-7.2, 1.4], [-6.0, 0.4], [-6.0, -0.7],
  ...sweep(AX.second, 2.74, [-6.3, -0.7], [-8.95, -3.6], 1), [-9.05, -4.3], [-10.3, -4.75],
  ...sweep(AX.low, 2.74, [-10.4, -4.95], [-14.3, -4.55], 1), [-15.3, -4.3], [-15.6, -2.0], [-15.2, -0.6],
]), holes: [circle(-12.4, -2.58, 1.7, 40), circle(-14.42, -1.68, 0.5, 24), circle(-14.12, -3.56, 0.6, 24),
  [[-13.4, 0.2], [-13.02, 0.2], [-12.78, -0.7], [-12.92, -0.82]],                                        // the slit that parts the two bridges runs on through the floor
  [[-7.6, 0.84], [-8.0, 0.79], [-8.6, 0.64], [-9.0, 0.28], [-9.2, -0.12], [-9.33, -0.12], [-9.13, 0.36], [-8.67, 0.78], [-8.0, 0.93], [-7.6, 0.98]]] };
// The two upper wheels are not round: each is a toothed spiral that ends in a step. They mesh all the same, and that is what
// makes the steps of the power reserve's scale uneven (the patent engraved beside them). Radii of the teeth's tips about the
// screws, [R]: [direction in degrees, radius], clockwise.
const spiral = (at, stops, teeth, depth, close) => {
  const r = a => { let i = 0; while (i < stops.length - 2 && a < stops[i + 1][0]) i++; const [a0, r0] = stops[i], [a1, r1] = stops[i + 1]; return r0 + (r1 - r0) * (a - a0) / (a1 - a0); };
  const a0 = stops[0][0], a1 = stops.at(-1)[0], L = [0], N = 400;
  for (let i = 1; i <= N; i++) L.push(L[i - 1] + r(a0 + (a1 - a0) * i / N));              // teeth evenly apart along the edge
  const at_ = t => { const want = t * L[N]; let i = 1; while (i < N && L[i] < want) i++; return a0 + (a1 - a0) * (i - (L[i] - want) / (L[i] - L[i - 1])) / N; };
  const pt = (t, d) => { const a = at_(Math.min(1, Math.max(0, t))), q = r(a) - d; return [at[0] + q * Math.cos(a * DEG), at[1] + q * Math.sin(a * DEG)]; };
  const out = [];
  for (let k = 0; k < teeth; k++) out.push(pt((k + 0.12) / teeth, depth), pt((k + 0.24) / teeth, depth * 0.45), pt((k + 0.41) / teeth, 0), pt((k + 0.59) / teeth, 0), pt((k + 0.76) / teeth, depth * 0.45), pt((k + 0.88) / teeth, depth));
  return round([...out, ...close]);
};
export const SET_L = { z: -0.22, at: [-12.42, -2.55], outline: spiral([-12.42, -2.55], [[-72, 1.42], [-180, 1.52], [-225, 1.7], [-270, 2.06], [-315, 2.24], [-363, 2.44]], 36, 0.27, [[-10.5, -2.74], [-11.0, -2.84, 0.2], [-11.4, -3.25, 0.2], [-11.75, -3.7]]),
  hole: round([[-12.8, -1.24, 0.08], [-12.2, -0.92], [-11.55, -1.1], [-10.85, -1.7], [-10.42, -2.48, 0.08], [-10.98, -2.56, 0.08], [-11.2, -2.1], [-11.47, -1.62], [-11.95, -1.36]]),
  under: { at: [-12.42, -2.55], r: 1.6, teeth: 30, root: 1.36, z: -0.42 }, screw: 0.78, ring: 1.0 };
export const SET_R = { z: -0.25, at: [-8.93, -1.45], outline: spiral([-8.93, -1.45], [[-118, 1.36], [-180, 1.28], [-225, 1.46], [-270, 1.72], [-315, 2.05], [-360, 2.32], [-385, 2.42], [-411, 2.5]], 38, 0.26, [[-7.6, -3.22], [-8.36, -2.5, 0.12], [-8.9, -2.58], [-9.35, -2.5, 0.1]]),
  hole: round([[-8.62, -0.24, 0.12], [-7.95, -0.45], [-7.42, -0.9], [-7.14, -1.45], [-7.1, -2.0], [-7.42, -2.86, 0.12], [-7.66, -2.86, 0.1], [-8.12, -2.34, 0.12], [-7.88, -1.75], [-7.94, -1.15], [-8.32, -0.72], [-8.62, -0.5, 0.1]]), screw: 0.56 };

// --- gilt wheels under the wheel bridge ---
export const SECOND = { z: -0.32, r: 2.58, teeth: 50, root: 2.34, rimIn: 2.08, hub: 0.62, spokes: 4, spokeW: 0.4, at: -52 };
export const LOW = { z: -0.5, r: 2.56, teeth: 50, root: 2.32, rimIn: 2.06, hub: 0.62, spokes: 4, spokeW: 0.36, at: 97 };
/** The reserve's differential about the ruby at the lower left: a plain disc that carries a small wheel and its pinion round a middle wheel. */
export const CARRIER = { at: [-9.51, -9.38], z: -1.3, r: 3.68, teeth: 74, root: 3.45, sun: { r: 1.62, teeth: 34, root: 1.42, z: -0.62 }, planet: { orbit: 2.12, deg: 267, r: 1.72, teeth: 36, root: 1.52, z: -1.02, pinion: 0.68, leaves: 12, pz: -0.55 } };

// --- the lower bridge, face at -1.6, with its screw, ruby and the big ruby ---
export const LOW_BRIDGE = { z: -1.6, outline: round([
  [8.14, -3.31], [11.72, -4.24], [11.04, -5.85], [9.8, -7.8], [8.87, -7.48], [8.71, -6.37], [8.5, -5.66, 0.4], [7.75, -5.8, 0.3], [6.59, -6.47], [5.66, -6.88], [4.6, -7.3],
  ...sweep(BAL, 5.2, [4.4, -7.9], [-3.3, -8.9], 1), [-4.6, -8.4], [-5.35, -7.0, 0.5], [-4.9, -5.3, 0.6], [-3.7, -4.5, 0.5],
  ...sweep(B, 11.5, [-2.9, -4.75], [6.5, -4.0], 1), [7.42, -3.86],
]) };
export const LOW_SCREW = { at: [9.75, -5.01], z: -1.67, r: 0.7, sink: 0.88 };
export const LOW_RUBY = { at: [6.18, -5.59], z: -1.9, r: 0.56 }, BIG_RUBY = { at: [-3.77, -6.24], z: -1.72, r: 1.08 };
export const STANDS = [{ at: [1.7, -6.0], r: 1.05, z: -1.9 }, { at: [5.35, -8.42], r: 0.8, z: -2.0 }];      // [R] round heads half hidden by the arch

// --- the balance cock: its foot at -0.42, the step the regulator lies on at -1.0 ---
export const COCK_FOOT = { z: -0.42, outline: round([
  [5.5, -14.75], [7.36, -13.86], ...sweep(AX.regulator, 1.36, [7.75, -13.65], [7.4, -11.45], 1), [7.24, -11.1, 0.15], [8.3, -10.2, 0.2], [8.8, -9.98, 0.4], [9.4, -10.15], [12.2, -11.58],
  ...sweep(C0, 16.86, [12.2, -11.6], [6.35, -15.6], -1),                                    // lower than the bridges, so further out on the slanted edge
]) };
export const COCK_STEP = { z: -1.0, outline: round([
  [2.75, -10.42, 0.1], [3.06, -10.52], [4.45, -10.86], [6.06, -11.23], [6.74, -11.34], [7.36, -11.2], [8.4, -11.0], [8.6, -13.2], [8.0, -14.3], [6.3, -15.35], [5.5, -14.75], [4.3, -13.9], [3.42, -13.45], [2.8, -13.02, 0.1], [2.72, -12.75],
  ...sweep(BAL, 1.75, [2.6, -12.4], [2.4, -10.8], -1),
]) };
export const REG_WHEEL = { z: -0.88, r: 1.2, teeth: 27, root: 0.98, screw: 0.6 };
/** The regulator's index: a ring round the shock setting, an arm, and a toothed arc moved by the small wheel. */
const REG_TEETH = Array.from({ length: 11 }, (_, k) => { const a = 8 - 3.05 * k, p = (r, d) => { const t = (a + d) * DEG; return [BAL[0] + r * Math.cos(t), BAL[1] + r * Math.sin(t)]; }; return [p(4.62, 0.95), p(4.84, 0.4), p(4.84, -0.4), p(4.62, -0.95)]; }).flat();
export const INDEX = { z: -0.86, outline: round([
  ...sweep(BAL, 1.68, [0.4, -10.4], [2.35, -11.1], -1), [2.85, -11.24], [3.58, -11.14], [4.4, -10.9], [4.92, -10.8, 0.15], [5.4, -10.98],
  ...REG_TEETH, [5.13, -13.76, 0.12], [4.78, -13.66, 0.15], [4.8, -13.3, 0.12], [4.95, -12.95, 0.12], [4.76, -12.48, 0.08], [5.04, -12.28, 0.12], [5.08, -11.95], [4.98, -11.66, 0.15], [4.67, -11.66], [3.47, -12.0], [2.75, -12.12, 0.2],
  ...sweep(BAL, 1.68, [2.5, -12.5], [-0.5, -12.6], -1), ...sweep(BAL, 1.68, [-0.5, -12.6], [0.3, -10.4], -1),
]), hole: circle(BAL[0], BAL[1], 1.27, 40) };
/** The stud's arm and the forked arm with the pins that hold the spring; both hang from a second ring below the index. */
export const STUD_ARM = { z: -1.06, outline: round([
  ...sweep(BAL, 1.62, [2.3, -12.9], [-0.3, -12.8], 1), [-0.62, -13.12], [-1.36, -14.18], [-1.05, -14.5, 0.1], [-0.45, -14.2], [0.1, -13.62, 0.25],
  [0.62, -13.48, 0.1], [1.14, -15.1], [2.4, -14.77], [2.05, -13.2, 0.1],
]), holes: [round([[-0.32, -13.2, 0.12], [-0.12, -13.38, 0.12], [-0.72, -14.12, 0.1], [-0.92, -13.96, 0.1]]), round([[1.24, -13.62, 0.2], [1.7, -13.5, 0.2], [1.95, -14.55], [1.45, -14.68]])], ring: circle(BAL[0], BAL[1], 1.3, 40) };
export const STUD = { z: -0.98, outline: round([[-1.14, -13.72, 0.12], [-0.82, -13.6, 0.12], [-0.48, -13.74, 0.12], [-0.46, -14.42, 0.12], [-0.76, -14.6, 0.12], [-1.12, -14.46, 0.12]]), at: [-0.8, -14.1] };
export const PIN_BLOCK = { z: -0.96, outline: round([[1.3, -14.45, 0.15], [1.5, -14.32, 0.1], [1.98, -14.3, 0.1], [2.16, -14.5, 0.12], [2.1, -14.92, 0.12], [1.86, -15.06, 0.1], [1.44, -15.04, 0.1], [1.26, -14.84, 0.12]]) };
export const SHOCK = { z: -0.9, r: 1.24, lyre: 0.8, ruby: 0.62 };
export const BALANCE = { z: -1.8, r: 4.28, rimIn: 3.86, thick: 0.55, armZ: -1.95, spokes: 4, at: 90, hub: 0.75, springZ: -1.42, spring: 2.45, amp: 270 };   // [R] rim and its four arms
/** Under the balance: the pallet fork's small bridge with its ruby, and the escape wheel. The wheel's axis and count are estimates: only one tooth is seen. */
export const PALLET = { at: [3.15, -9.95], z: -2.5, bridge: round([[1.7, -9.2, 0.4], [3.3, -9.25, 0.4], [4.2, -9.7, 0.4], [3.9, -10.6, 0.4], [2.9, -10.6, 0.3], [1.6, -10.0, 0.3]]) };
export const ESCAPE = { at: [5.75, -9.3], z: -2.55, r: 2.05, teeth: 15 };
/** Two more wheels of the train, seen in the gaps: each about its ruby. */
export const THIRD = { at: [-5.36, -9.61], z: -1.95, r: 2.74, teeth: 66, root: 2.52, rimIn: 2.2, hub: 0.7, spokes: 4, spokeW: 0.4 }, DARK_WHEEL = { at: [-4.05, -8.13], z: -1.42, r: 2.52, teeth: 40, root: 2.2 };
export const FOURTH = { at: [6.18, -5.6], z: -2.6, r: 3.25, teeth: 90, root: 3.05, rimIn: 2.75, hub: 0.7, spokes: 5, spokeW: 0.36 };   // the small seconds' own axis, once a minute
/** The stop lever by the balance and its pin. */
export const LEVER = { z: -2.75, outline: round([[-3.95, -13.6], [-3.35, -14.5], [-3.05, -15.2], [-2.45, -15.1, 0.2], [-2.05, -15.65, 0.4], [-2.5, -16.3, 0.4], [-3.25, -16.1, 0.4], [-3.5, -15.2, 0.4], [-4.3, -14.3]]), pin: { at: [-2.77, -15.66], r: 0.34, ring: 0.55, z: -1.85 } };
/** The plate far below that closes the view at the foot of the calibre, face at -3.3; open under the balance and right through beside the train. */
export const BASE = { z: -3.3, outline: [...sweep(C0, 16.95, [-15.2, -6.2], [16.6, -3.4], 1), [11.5, -2.0], ...sweep(B, 10.7, [8.6, -1.4], [-7.6, -0.4], -1), [-10.5, -1.0], [-15.4, -4.4]],
  holes: [circle(BAL[0], BAL[1], 4.75, 48), round([[-8.3, -4.6, 0.3], [-6.2, -4.2, 0.3], [-5.6, -5.6, 0.3], [-6.4, -6.6, 0.3], [-7.9, -5.9, 0.3]])] };

/** Engraving, filled dark: text, height of its letters, where it stands. A straight or bent line from `from` to `to`, or an arc about `c` (degrees clockwise from 12). */
export const TEXT = [
  { t: 'ORIS CAL. 115', cap: 0.86, line: [[9.05, -0.62], [13.42, -1.86]], bend: 0.06 },
  { t: 'THIRTY-EIGHT (38) JEWELS', cap: 0.8, line: [[7.38, -1.92], [14.42, -3.98]], bend: 0.12 },
  { t: 'POWER RESERVE 10 DAYS', cap: 0.76, c: BAL, r: 5.75, a0: -38.5, a1: 40.5 },
  { t: 'SWISS MADE', cap: 0.72, c: [3.6, -11.6], r: 7.98, a0: -103, a1: -68.8 },
  { t: 'PAT. CH702847', cap: 0.8, line: [[-13.75, -8.77], [-9.72, -6.32]], bend: 0.08 },
  { t: 'SN. 0524', cap: 0.72, line: [[-16.05, -1.1], [-15.4, -4.1]], bend: -0.05 },
];
export const MARKS = { z: -1.0, plus: [3.94, -12.88], minus: [4.15, -12.03], dots: [[4.64, -11.75], [4.64, -12.1], [4.59, -12.49], [4.51, -12.86], [4.38, -13.25]] };

// For over.py: one group for each height.
export const SHAPES = {
  barrelBridge: { outline: BARREL_BRIDGE }, leftBridge: { outline: LEFT_BRIDGE }, trainBridge: { outline: TRAIN_BRIDGE, holes: [OPENING, WINDOW] },
};

const gear = (o, at = o.at) => ({ at, r: o.r });
export const UNDER = { arms: ARM_PLATE, giltL: { at: AX.giltL, r: GILT.r }, giltR: { at: AX.giltR, r: GILT.r }, floorL: { at: AX.giltL, r: GILT_FLOOR.r }, floorR: { at: AX.giltR, r: GILT_FLOOR.r } };
export const SINKS = { floor: SINK_FLOOR, setL: { outline: SET_L.outline, holes: [SET_L.hole] }, underL: gear(SET_L.under), setR: { outline: SET_R.outline, holes: [SET_R.hole] }, second: gear(SECOND, AX.second), low: gear(LOW, AX.low), click: CLICK, clickFloor: CLICK_FLOOR };
export const COCK = { foot: COCK_FOOT, step: COCK_STEP, index: { outline: INDEX.outline, holes: [INDEX.hole] }, studArm: STUD_ARM, stud: STUD, block: PIN_BLOCK, wheel: gear(REG_WHEEL, AX.regulator), shock: { at: BAL, r: SHOCK.r } };
export const DEEP = { bridge: LOW_BRIDGE, screw: { at: LOW_SCREW.at, r: LOW_SCREW.sink }, ruby: LOW_RUBY, big: BIG_RUBY, standA: STANDS[0], standB: STANDS[1], balance: { at: BAL, r: BALANCE.r }, pallet: { outline: PALLET.bridge }, escape: gear(ESCAPE), carrier: gear(CARRIER), sun: { at: CARRIER.at, r: CARRIER.sun.r }, lever: LEVER, base: BASE };
export const RATCH = { face: { at: B, r: RATCHET.rimOut, holes: RATCHET_HOLES.map(h => h.map(p => [p[0] + B[0], p[1] + B[1]])) }, tips: { at: B, r: RATCHET.r }, crown: { at: AX.crown, r: CROWN.r }, pinion: { at: AX.crownPinion, r: CROWN_PINION.r } };
