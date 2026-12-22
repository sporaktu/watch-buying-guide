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
// picture straight on in the studio comes out at the colour in COL. Found by measuring the pictures (see NOTES of the build).
const TUNE = {
  pink: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]],
  ring: [1, 1, 1], ringBright: [1, 1, 1], ringDash: [1, 1, 1], counter: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], seconds: [1, 1, 1], secondsDark: [1, 1, 1],
};
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** A colour of COL as it has to be painted. */
function tuned(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(255 * Math.min(1, srgb(lin(v / 255) * k[i])))).join(',')})`;
}

// --- print -----------------------------------------------------------------------------------------------------------------------------
// NOT IN DIMS: the words' places, [R] on 01WMB_Nav_Menu_Thumbnail.jpg. Cap heights come from the lines' widths, which blur does not swell.
const WORDS = [
  ['Studio', { cap: 1.01, bold: true, at: [0.29, 9.9], align: 'left' }], ['Underd\u03b8g', { cap: 1.01, bold: true, at: [0.31, 8.19], align: 'left' }],
  ['Bicompax', { cap: 1.03, at: [-0.43, 6.73], align: 'right' }], ['ST-1901', { cap: 0.755, at: [-0.34, 5.47], align: 'right' }],
  ['Assembled in', { cap: 0.658, at: [0.03, -6.86] }], ['Great Britain', { cap: 0.662, bold: true, at: [0, -7.96] }],
];
const words = (x) => { for (const [s, o] of WORDS) write(x, s, o); };

const circle = (x, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
const bar = (x, r0, r1, deg, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(...polar(r0, deg)); x.lineTo(...polar(r1, deg)); x.stroke(); };

// NOT IN DIMS: [R] three more speeds have a thick line without a figure, plain on the unrolled ring; thick 0.17 wide, thin 0.085.
const BOLD = new Set([...SPEEDS.out, ...SPEEDS.in, ...SPEEDS.spoke, 340, 190, 135]);
const FIG = { r: 16.28, cap: 0.84, spokeR: 16.3, spokeCap: 0.64 };
function printRing(x) {
  x.strokeStyle = x.fillStyle = COL.ink;
  circle(x, D.railR0, 0.11); circle(x, D.railR1, 0.11);
  for (const v of TICKS) bar(x, D.railR0, D.railR1, speedDeg(v), BOLD.has(v) ? 0.17 : 0.085);
  for (const v of SPEEDS.out) writeArc(x, String(v), FIG.r - FIG.cap / 2, speedDeg(v), { cap: FIG.cap });
  for (const v of SPEEDS.in) writeArc(x, String(v), FIG.r + FIG.cap / 2, speedDeg(v), { cap: FIG.cap, inward: true });
  for (const v of SPEEDS.spoke) writeSpoke(x, String(v), FIG.spokeR, speedDeg(v), { cap: FIG.spokeCap });
  writeArc(x, 'Base 1000', 16.3 - 0.49, 331.5, { cap: 0.98, fit: 6.5 });
}
// NOT IN DIMS: [R] both small dials' figures stand upright on a circle, on 01WMB_Nav_Menu_Thumbnail.jpg and 01WMB_1.png.
function printCounter(x) {
  x.strokeStyle = x.fillStyle = COL.ink;
  circle(x, 5.01, 0.085); circle(x, 5.42, 0.085);
  for (let m = 0; m < 30; m++) bar(x, 5.01, 5.42, m * 12, m % 5 ? 0.075 : 0.19);
  for (let m = 5; m <= 30; m += 5) { const [a, b] = polar(4.2, m * 12); write(x, String(m), { cap: 0.68, at: [a, b - 0.34] }); }
}
function printSeconds(x) {
  x.strokeStyle = x.fillStyle = COL.ink;
  circle(x, 3.47, 0.08); circle(x, 4.0, 0.08);
  for (let s = 0; s < 60; s++) bar(x, 3.47, 4.0, s * 6, s % 10 ? 0.09 : 0.2);
  for (let s = 10; s <= 60; s += 10) { const cap = s === 60 ? 0.59 : 0.5, [a, b] = polar(2.92, s * 6); write(x, String(s), { cap, at: [a, b - cap / 2] }); }   // the 60 is set larger
}
const at = (x, dx, draw) => { x.save(); x.translate(dx, 0); draw(x); x.restore(); };

// --- the skin's heights ---------------------------------------------------------------------------------------------------------------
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
 * The skin: short wavy wrinkles that run mostly one way, falling to the right [R], 0.2 to 0.3 mm from crease to crease.
 * Returns three canvases: normal, rough, and shade (what the creases take off the colour).
 */
export function paintSkin(N, seeds) {
  const d = 2 * SKIN_HALF / N, h = new Float32Array(N * N), { halo, ink } = pressed(N, seeds);
  const wide = noise(3), bend = noise(5), kink = noise(9), long = noise(11), fine = noise(17), pore = noise(23);
  const c = Math.cos(-25 * Math.PI / 180), s = Math.sin(-25 * Math.PI / 180);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = (i + 0.5) * d - SKIN_HALF, y = SKIN_HALF - (j + 0.5) * d, r2 = x * x + y * y;
    if (r2 > SKIN_HALF * SKIN_HALF) { h[k] = 0.5; continue; }
    const q = Math.hypot(x + D.subX, y);
    if (q < 4.46) { h[k] = 0.5 + 0.3 * grooved(q) * Math.cos(TAU * q / GROOVE) - (Math.abs(q - 4.23) < 0.035 ? 0.4 : 0); continue; }
    if (halo[k] === 255) { h[k] = 0.55; continue; }
    const u = x * c + y * s, w = -x * s + y * c + 0.9 * wide(x / 3.1, y / 3.1) + 0.2 * bend(x / 0.62, y / 0.62) + 0.06 * kink(x / 0.2, y / 0.2);
    // two sets of folds: each is highest between its creases, and the finer one breaks the long lines up
    const a = Math.abs(long(u / 0.52, w / 0.21)), b = Math.abs(fine(u / 0.3, w / 0.14));
    const skin = 0.72 * Math.sqrt(a) + 0.34 * Math.sqrt(b) + 0.05 * pore(x / 0.06, y / 0.06), f = halo[k] / 255;
    h[k] = skin * (1 - f) + 0.55 * f;
  }
  const make = () => { const { c: canvas, x } = mmCanvas(N, SKIN_HALF); return { canvas, x, img: x.createImageData(N, N) }; }, normal = make(), rough = make(), shade = make();
  const DEEP = 0.034;               // [E] mm from a crease to the top of a fold
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const l = k - (i ? 1 : 0), r = k + (i < N - 1 ? 1 : 0), u = k - (j ? N : 0), b = k + (j < N - 1 ? N : 0), g = DEEP / (2 * d);
    const nx = (h[l] - h[r]) * g, ny = (h[b] - h[u]) * g, m = 127.5 / Math.hypot(nx, ny, 1), o = k * 4;
    normal.img.data[o] = 127.5 + nx * m; normal.img.data[o + 1] = 127.5 + ny * m; normal.img.data[o + 2] = 127.5 + m; normal.img.data[o + 3] = 255;
    const f = halo[k] / 255, t = ink[k] / 255, ro = (0.66 - 0.12 * f) * (1 - t) + 0.42 * t;
    rough.img.data[o] = rough.img.data[o + 1] = rough.img.data[o + 2] = 255 * ro; rough.img.data[o + 3] = 255;
    const low = Math.max(0, 0.55 - h[k]) / 0.55, high = Math.min(1, Math.max(0, h[k] - 0.55) / 0.4), v = 232 - 95 * low + 23 * high;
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
    const hi = tuned(COL.seconds, TUNE.seconds), lo = tuned(COL.secondsDark, TUNE.secondsDark), stops = [[0, hi]];
    for (let r = GROOVE * 1.5; r < 3.3; r += GROOVE) stops.push([r, lo], [r + GROOVE / 2, hi]);
    x.fillStyle = radial(D.secondsR + 0.06, stops); disc(D.secondsR + 0.06);
    x.strokeStyle = lo; circle(x, 4.23, 0.06); circle(x, D.secondsR, 0.05);
  });
  x.save(); x.beginPath(); x.arc(0, 0, D.plateSeenR, 0, TAU); x.moveTo(-D.subX + 4.46, 0); x.arc(-D.subX, 0, 4.46, 0, TAU, true); x.clip();
  x.globalCompositeOperation = 'multiply'; x.scale(1, -1); x.drawImage(shade, -SKIN_HALF, -SKIN_HALF, 2 * SKIN_HALF, 2 * SKIN_HALF); x.restore();
  // the minute counter's thirds, clockwise from the top
  at(x, D.subX, () => COL.counter.forEach((col, i) => {
    x.fillStyle = tuned(col, TUNE.counter[i]); x.beginPath(); x.moveTo(0, 0);
    x.arc(0, 0, D.counterR + 0.05, Math.PI / 2 - (i + 1) * TAU / 3 - 0.004, Math.PI / 2 - i * TAU / 3); x.closePath(); x.fill();
  }));
  // print
  x.fillStyle = COL.ink; words(x); printRing(x); at(x, D.subX, printCounter); at(x, -D.subX, printSeconds);
  return c;
}
