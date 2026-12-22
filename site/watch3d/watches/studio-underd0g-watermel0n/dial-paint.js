// The dial's painters: the colours with every line of print (one canvas for both layers), and the pink plate's skin (a normal map and a
// roughness map worked out from one field of heights). Units are millimetres from the middle of the dial, y up.
// Marks: [R] read off the maker's pictures, [E] estimate.
import { rng } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';
import { D, SPEEDS, TICKS, speedDeg } from './dims.js';
import { COL } from './finish.js';
import { write, writeArc, writeSpoke } from './lettering.js';

export const HALF = 17.45;          // half the colour canvas...
export const SKIN_HALF = 14.65;     // ...and half the skin's, which only the pink plate wears: 70 px a mm at 2048
const TAU = Math.PI * 2;

// The page's lamps and tone mapping change a painted colour. Each figure is what its colour is multiplied by, in linear light, so that the
// picture straight on in the studio comes out at the colour in COL or a little over it, because the display case shows it about 25 levels darker. Found by measuring pictures.
const TUNE = {
  pink: [[1.069, 1.347, 1.333], [1.154, 1.43, 1.409], [1.184, 1.46, 1.431], [1.095, 1.37, 1.322], [1.207, 1.506, 1.461], [1.195, 1.45, 1.4], [1.156, 1.536, 1.527], [1.178, 1.68, 1.61], [1.145, 1.16, 1.3]],
  ring: [0.692, 0.701, 0.72],
  ringBright: [0.767, 0.76, 0.874],
  ringDash: [0.767, 0.76, 0.874],
  counter: [[0.7, 0.703, 0.722], [0.708, 0.697, 0.744], [0.711, 0.701, 0.785]],
  seconds: [0.884, 1.211, 1.184],
  grooves: [0.742, 0.745, 0.735],
};
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** A colour of COL as it has to be painted. */
function tuned(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(255 * Math.min(1, srgb(lin(v / 255) * k[i])))).join(',')})`;
}

// --- print -----------------------------------------------------------------------------------------------------------------------------
// NOT IN DIMS: the words' places, [R] on 01WMB_Nav_Menu_Thumbnail.jpg. Cap heights come from the lines' widths, which blur does not swell.
// The maker's thin letters are fatter than the font's (ink spreads): `grow` is how far their edges are pushed out, from how dark each line is.
const WORDS = [
  ['Studio', { cap: 1.015, bold: true, at: [0.32, 9.89], align: 'left' }], ['Underd\u03b8g', { cap: 1.02, bold: true, at: [0.32, 8.19], align: 'left' }],
  ['Bicompax', { cap: 1.03, at: [-0.41, 6.74], align: 'right', grow: 0.022 }], ['ST-1901', { cap: 0.765, at: [-0.35, 5.48], align: 'right', grow: 0.02 }],
  ['Assembled in', { cap: 0.662, at: [0.05, -6.86], grow: 0.004 }], ['Great Britain', { cap: 0.668, bold: true, at: [0.03, -7.96] }],
];
/** Draws something with its edges pushed out by g. */
function fat(x, g, draw) { draw(); if (g) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; x.save(); x.translate(g * Math.cos(a), g * Math.sin(a)); draw(); x.restore(); } }
const words = (x) => { for (const [s, o] of WORDS) fat(x, o.grow, () => write(x, s, o)); };

const circle = (x, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
const bar = (x, r0, r1, deg, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(...polar(r0, deg)); x.lineTo(...polar(r1, deg)); x.stroke(); };

// NOT IN DIMS: [R] three more speeds have a thick line without a figure, plain on the unrolled ring; thick 0.17 wide, thin 0.085.
const BOLD = new Set([...SPEEDS.out, ...SPEEDS.in, ...SPEEDS.spoke, 340, 190, 135]);
const FIG = { r: 16.28, cap: 0.84, spokeR: 16.3, spokeCap: 0.64 };
function printRing(x) {
  x.strokeStyle = x.fillStyle = COL.ink;
  circle(x, D.railR0, 0.11); circle(x, D.railR1, 0.11);
  for (const v of TICKS) bar(x, D.railR0, D.railR1, speedDeg(v), BOLD.has(v) ? 0.17 : 0.085);
  fat(x, 0.012, () => {
    for (const v of SPEEDS.out) writeArc(x, String(v), FIG.r - FIG.cap / 2, speedDeg(v), { cap: FIG.cap });
    for (const v of SPEEDS.in) writeArc(x, String(v), FIG.r + FIG.cap / 2, speedDeg(v), { cap: FIG.cap, inward: true });
    for (const v of SPEEDS.spoke) writeSpoke(x, String(v), FIG.spokeR, speedDeg(v), { cap: FIG.spokeCap });
    writeArc(x, 'Base 1000', 16.3 - 0.49, 331.5, { cap: 0.98, fit: 6.5 });
  });
}
// NOT IN DIMS: [R] both small dials' figures stand upright on a circle, on 01WMB_Nav_Menu_Thumbnail.jpg and 01WMB_1.png.
const COUNTER = [['5', 3.69, 2.14], ['10', 3.6, -2.09], ['15', 0.02, -4.2], ['20', -3.5, -2.07], ['25', -3.54, 2.0], ['30', 0, 4.2]];   // [R] the figures' middles
function printCounter(x) {
  x.strokeStyle = x.fillStyle = COL.ink;
  circle(x, 5.01, 0.085); circle(x, 5.42, 0.085);
  for (let m = 0; m < 30; m++) bar(x, 5.01, 5.42, m * 12, m % 5 ? 0.075 : 0.19);
  fat(x, 0.008, () => { for (const [f, a, b] of COUNTER) write(x, f, { cap: 0.68, at: [a, b - 0.34] }); });
}
function printSeconds(x) {
  x.strokeStyle = x.fillStyle = COL.ink;
  circle(x, 3.47, 0.08); circle(x, 4.0, 0.08);
  for (let s = 0; s < 60; s++) bar(x, 3.47, 4.0, s * 6, s % 10 ? 0.09 : 0.2);
  for (let s = 10; s <= 60; s += 10) { const cap = s === 60 ? 0.59 : 0.5, [a, b] = polar(2.92, s * 6); fat(x, 0.006, () => write(x, String(s), { cap, at: [a, b - cap / 2] })); }   // the 60 is set larger
}
const at = (x, dx, draw) => { x.save(); x.translate(dx, 0); draw(x); x.restore(); };

// --- the skin's heights ---------------------------------------------------------------------------------------------------------------
const DEEP = 0.1, LEVEL = 0.6;    // [E] mm from a crease to the top of a fold; how high the pressed places lie, 0 to 1
const GROOVE = 0.27;                // [R] from ridge to ridge in the small seconds
const grooved = (r) => Math.min(1, Math.max(0, (r - 0.3) / 0.1)) * Math.min(1, Math.max(0, (3.3 - r) / 0.12));

/** Smooth noise between -1 and 1 on a table of 256 by 256 random numbers. */
function noise(seed) {
  const r = rng(seed), t = Float32Array.from({ length: 65536 }, () => r() * 2 - 1);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), i0 = i & 255, i1 = i + 1 & 255, j0 = (j & 255) << 8, j1 = (j + 1 & 255) << 8;
    const p = t[j0 + i0], q = t[j1 + i0];
    return (p + (t[j0 + i1] - p) * a) * (1 - b) + (q + (t[j1 + i1] - q) * a) * b;
  };
}

/** Where print presses the skin smooth: 1 under a letter and for 0.05 mm round it, seeds included; and 1 on the ink alone. */
function pressed(N, seeds) {
  const read = (grow) => {
    const { c, x } = mmCanvas(N, SKIN_HALF);
    for (let k = 0; k < (grow ? 12 : 1); k++) { const a = k / 12 * TAU; x.save(); x.translate(grow * Math.cos(a), grow * Math.sin(a)); words(x); x.restore(); }
    if (grow) { x.lineWidth = 2 * grow; x.lineJoin = 'round'; for (const s of seeds) { x.beginPath(); s.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke(); } } else at(x, -D.subX, printSeconds);
    const d = x.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N);
    for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3];
    c.width = c.height = 1;
    return o;
  };
  return { halo: read(0.055), ink: read(0) };
}

/**
 * One point of the leather, 0 deep in a crease to 1 on a fold. The folds are short and soft, 0.12 to 0.2 mm from one to the next, and run
 * mostly one way, falling to the right; two slow waves turn that way from place to place [R, 01WMB_1.png].
 */
export function leather() {
  const wide = noise(3), bend = noise(5), long = noise(11), fine = noise(17), tall = noise(29), c = Math.cos(-33 * Math.PI / 180), s = Math.sin(-33 * Math.PI / 180);
  return (x, y) => {
    const u = x * c + y * s, w = -x * s + y * c + 0.45 * wide(x / 3.3, y / 3.3) + 0.085 * bend(x / 0.36, y / 0.36);
    // three sets of folds of nearly one size, so that they crowd evenly and none runs further than half a millimetre
    const v = 0.5 + 0.36 * long(u / 0.135, w / 0.075) + 0.3 * tall(u / 0.11 + 40, w / 0.064 + 40) + 0.2 * fine(u / 0.085, w / 0.052);
    return Math.min(1, Math.max(0, v));
  };
}

/** Takes out of a field of heights whatever is broader than 2n + 1 points: chance crowds the folds into blotches, which from afar look like dirt. */
function level(h, N, n) {
  const across = new Float32Array(N * N), w = 2 * n + 1, clamp = (v) => (v < 0 ? 0 : v >= N ? N - 1 : v);
  for (let j = 0; j < N; j++) { let sum = 0; for (let i = -n; i <= n; i++) sum += h[j * N + clamp(i)]; for (let i = 0; i < N; i++) { across[j * N + i] = sum / w; sum += h[j * N + clamp(i + n + 1)] - h[j * N + clamp(i - n)]; } }
  const sum = new Float32Array(N);
  for (let j = -n; j <= n; j++) for (let i = 0; i < N; i++) sum[i] += across[clamp(j) * N + i];
  for (let j = 0; j < N; j++) for (let i = 0, a = clamp(j + n + 1) * N, b = clamp(j - n) * N, k = j * N; i < N; i++, k++) { h[k] = Math.min(1, Math.max(0, 0.5 + 1.35 * (h[k] - sum[i] / w))); sum[i] += across[a + i] - across[b + i]; }
}

/**
 * The pink plate's surface: the leather, the turned small seconds, and the places print has pressed flat.
 * Returns three canvases: normal, rough, and shade (what the creases take off the colour).
 */
export function paintSkin(N, seeds) {
  const d = 2 * SKIN_HALF / N, h = new Float32Array(N * N), { halo, ink } = pressed(N, seeds);
  const skin = leather(), each = (draw) => { for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const x = (i + 0.5) * d - SKIN_HALF, y = SKIN_HALF - (j + 0.5) * d; if (x * x + y * y < SKIN_HALF * SKIN_HALF) h[k] = draw(x, y, k); } };
  h.fill(0.5); each(skin); level(h, N, Math.round(0.15 / d));
  each((x, y, k) => {
    const q = Math.hypot(x + D.subX, y), f = halo[k] / 255;
    return q < 4.46 ? 0.5 + 0.13 * grooved(q) * Math.cos(TAU * q / GROOVE) - (Math.abs(q - 4.23) < 0.035 ? 0.4 : 0) : h[k] * (1 - f) + LEVEL * f;
  });
  const make = () => { const { c: canvas, x } = mmCanvas(N, SKIN_HALF); return { canvas, x, img: x.createImageData(N, N) }; }, normal = make(), rough = make(), shade = make();
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const l = k - (i ? 1 : 0), r = k + (i < N - 1 ? 1 : 0), u = k - (j ? N : 0), b = k + (j < N - 1 ? N : 0), g = DEEP / (2 * d);
    const nx = (h[l] - h[r]) * g, ny = (h[b] - h[u]) * g, m = 127.5 / Math.hypot(nx, ny, 1), o = k * 4;
    normal.img.data[o] = 127.5 + nx * m; normal.img.data[o + 1] = 127.5 + ny * m; normal.img.data[o + 2] = 127.5 + m; normal.img.data[o + 3] = 255;
    const f = halo[k] / 255, t = ink[k] / 255, ro = (0.66 - 0.12 * f) * (1 - t) + 0.42 * t;
    rough.img.data[o] = rough.img.data[o + 1] = rough.img.data[o + 2] = 255 * ro; rough.img.data[o + 3] = 255;
    const q = Math.min(1, Math.max(0, (h[k] - 0.22) / 0.56)), v = 138 + 117 * q * q * (3 - 2 * q);   // dark creases, pale folds: the light alone leaves the skin too soft
    shade.img.data[o] = v + (255 - v) * 0.3; shade.img.data[o + 1] = shade.img.data[o + 2] = v; shade.img.data[o + 3] = 255;
  }
  for (const p of [normal, rough, shade]) p.x.putImageData(p.img, 0, 0);
  return { normal: normal.canvas, rough: rough.canvas, shade: shade.canvas };
}

// --- colour ----------------------------------------------------------------------------------------------------------------------------
/** Everything's colour, both layers: the counter covers the pink under it, which nobody sees. */
export function paintColour(N, shade) {
  const { c, x } = mmCanvas(N, HALF), disc = (r) => { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); };
  const radial = (r1, stops) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r1); for (const [r, col] of stops) g.addColorStop(Math.min(1, r / r1), col); return g; };
  const ring = tuned(COL.ring, TUNE.ring);
  x.fillStyle = ring; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  // the ring's bright inner band, deeper at its cut edge
  const bright = tuned(COL.ringBright, TUNE.ringBright);
  x.fillStyle = radial(D.railR0, [[0, tuned('#4eb248', TUNE.ringBright)], [D.plateSeenR, tuned('#4eb248', TUNE.ringBright)], [D.plateSeenR + 0.3, bright], [D.railR0, bright]]); disc(D.railR0);
  x.strokeStyle = tuned(COL.ringDash, TUNE.ringDash); x.lineWidth = 0.13;
  for (let k = 0; k < 60; k++) { const a = (6 * k + 3) * Math.PI / 180, e = 2.3 * Math.PI / 180; x.beginPath(); x.arc(0, 0, 14.615, a - e, a + e); x.stroke(); }
  // the flesh
  x.fillStyle = radial(D.plateSeenR, COL.pink.map(([r, col], i) => [r, tuned(col, TUNE.pink[i])])); disc(D.plateSeenR);
  at(x, -D.subX, () => {
    const flat = tuned(COL.seconds, TUNE.seconds), hi = tuned('#f09c9d', TUNE.grooves), lo = tuned('#c4484c', TUNE.grooves), stops = [[0, hi]];   // [R] a groove's bright lip and its depth
    for (let r = GROOVE * 1.5; r < 3.2; r += GROOVE) stops.push([r - GROOVE * 0.18, lo], [r + GROOVE * 0.18, lo], [r + GROOVE * 0.5, hi]);
    stops.push([3.36, flat]);
    x.fillStyle = radial(D.secondsR + 0.06, stops); disc(D.secondsR + 0.06);
    x.strokeStyle = lo; circle(x, 4.23, 0.06); circle(x, D.secondsR, 0.05);
  });
  x.save(); x.beginPath(); x.arc(0, 0, D.plateSeenR, 0, TAU); x.moveTo(-D.subX + 4.46, 0); x.arc(-D.subX, 0, 4.46, 0, TAU, true); x.clip();
  x.globalCompositeOperation = 'multiply'; x.scale(1, -1); x.drawImage(shade, -SKIN_HALF, -SKIN_HALF, 2 * SKIN_HALF, 2 * SKIN_HALF); x.restore();
  // the minute counter's thirds, clockwise from the top
  at(x, D.subX, () => COL.counter.forEach((col, i) => {
    x.fillStyle = tuned(col, TUNE.counter[i]); x.beginPath(); x.moveTo(0, 0);
    x.arc(0, 0, D.counterR, Math.PI / 2 - (i + 1) * TAU / 3 - 0.004, Math.PI / 2 - i * TAU / 3); x.closePath(); x.fill();
  }));
  // print
  x.fillStyle = COL.ink; words(x); printRing(x); at(x, D.subX, printCounter); at(x, -D.subX, printSeconds);
  return c;
}
