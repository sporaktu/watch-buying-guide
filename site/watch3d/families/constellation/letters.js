// The marks a Constellation carries in more than one place, each drawn by eye on a grid laid over the maker's pictures (no picture,
// font file or traced outline is used): the omega and the letters of the wordmark (dial, clasp, crown, movement), the Constellation
// script as a pen line (dial and back) and the five-pointed star. Pure figures, no three.js.
//
// A shape is { outline: [[x, y], ...], holes: [...] }, anticlockwise outline, y up from the mark's own baseline, x from its middle.
const TAU = Math.PI * 2;
const ring = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)]);
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * TAU / 360; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const bez = (p, q, r, t, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map((j) => v * v * v * p[j] + 3 * v * v * u * q[j] + 3 * v * u * u * r[j] + u * u * u * t[j]); });

/** A shape scaled by k (kx across, if given) and moved. */
export function scaled(shape, k, dx = 0, dy = 0, kx = k) {
  const f = (l) => l.map(([x, y]) => [x * kx + dx, y * k + dy]);
  return { outline: f(shape.outline), holes: shape.holes.map(f) };
}

// --- the omega, 1 high and 1.15 wide [R, 131.10.28.60.01.001]: a bow thick at the sides and thin at the top, on two flat feet whose
// outer ends lean outward ---
export const OMEGA = (() => {
  const quarter = (rx, ry, n) => Array.from({ length: n + 1 }, (_, i) => [rx * Math.cos(TAU / 4 * i / n), 0.555 + ry * Math.sin(TAU / 4 * i / n)]);
  const right = [[0.11, 0], [0.53, 0], [0.575, 0.165], [0.40, 0.155], ...bez([0.395, 0.17], [0.5, 0.29], [0.555, 0.42], [0.555, 0.555], 10), ...quarter(0.555, 0.445, 18).slice(1)];
  const inner = [...quarter(0.36, 0.33, 16).reverse(), ...bez([0.36, 0.555], [0.36, 0.38], [0.25, 0.2], [0.11, 0.09], 10).slice(1)];
  const flip = (l) => l.map(([x, y]) => [-x, y]).reverse();
  return { outline: [...right, ...flip(right).slice(1), ...flip(inner), ...inner.slice(1)], holes: [] };
})();

// --- OMEGA in capitals 1 high. w is the pen's width: 0.13 on the quartz dials, 0.2 on the Co-Axial's, the clasp and the rotor [R] ---
/** The five letters, 5.75 wide over all, centred: a list of shapes. gap: between two letters. */
export function wordmark(w = 0.2, gap = 0.13) {
  const O = { outline: ring(0.5, 0.5, 0.52, 56), holes: [ring(0.5, 0.5, 0.52 - w, 44)] };
  // the M: splayed legs and a V down to the feet, all strokes one pen wide
  const lean = 0.3, s = w * Math.hypot(1, lean), v = 0.62, dip = (s - 2 * (0.66 - v)) / lean, up = (v - s) / (2 * lean), top = Math.max(0.3 + 0.04, v - lean + s);
  const M = { outline: [[0, 0], [s, 0], [s + lean * up, up], [v, 0], [1.32 - v, 0], [1.32 - s - lean * up, up], [1.32 - s, 0], [1.32, 0], [1.02, 1], [1.32 - top, 1], [0.66, dip], [top, 1], [0.3, 1]], holes: [] };
  const E = { outline: [[0, 0], [0.62, 0], [0.62, w], [w, w], [w, 0.5 - w / 2], [0.57, 0.5 - w / 2], [0.57, 0.5 + w / 2], [w, 0.5 + w / 2], [w, 1 - w], [0.62, 1 - w], [0.62, 1], [0, 1]], holes: [] };
  const G = { outline: [...arc(0.5, 0.5, 0.52, 38, 350, 44), [1.02, 0.53], [0.56, 0.53], [0.56, 0.53 - w], ...arc(0.5, 0.5, 0.52 - w, 335, 38, 36)], holes: [] };
  const A = { outline: [[0, 0], [s, 0], [s + 0.13, 0.27], [1.06 - s - 0.13, 0.27], [1.06 - s, 0], [1.06, 0], [0.58, 1], [0.48, 1]], holes: [[[s + 0.13 + w * 0.42, 0.27 + w * 0.9], [0.53, 1 - w * 1.5], [1.06 - s - 0.13 - w * 0.42, 0.27 + w * 0.9]].reverse()] };
  let x = 0;
  const out = [O, M, E, G, A].map((shape) => { const xs = shape.outline.map((p) => p[0]), lo = Math.min(...xs), at = x - lo; x += Math.max(...xs) - lo + gap; return scaled(shape, 1, at); });
  return out.map((shape) => scaled(shape, 1, -(x - gap) / 2));
}

/** Fill shapes on a canvas whose units are mm with +Y up (kit/type.js's mmCanvas). */
export function fillShapes(ctx, shapes) {
  ctx.beginPath();
  for (const s of shapes) for (const l of [s.outline, ...s.holes]) { l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  ctx.fill('evenodd');
}

// --- the Constellation script: pen strokes with round ends, 1 long over all. The grid is the pixels of the maker's front close-up
// (131.10.28.60.01.001, picture 2), where it runs from x 1910 to 2666 with its feet on y 2402 ---
const LEFT = 1906, RIGHT = 2666, FOOT = 2402, LONG = RIGHT - LEFT;
const on = ([x, y]) => [(x - (LEFT + RIGHT) / 2) / LONG, (FOOT - y) / LONG];
const loop = (cx, cy, r) => Array.from({ length: 33 }, (_, i) => [cx + r * Math.cos(TAU * i / 32), cy + r * Math.sin(TAU * i / 32)]);
function smooth(pts, n = 6) {
  const out = [], at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  out.push(at(pts.length - 1).slice());
  return out;
}
const PEN_STROKES = [
  [[2016, 2315], [2007, 2304], [1990, 2295], [1968, 2292], [1945, 2296], [1925, 2310], [1913, 2332], [1911, 2352], [1919, 2374], [1937, 2391], [1958, 2400], [1978, 2400], [1994, 2396], [2006, 2389]],
  { loop: [2027, 2380, 23] },
  [[2049, 2372], [2064, 2361], [2076, 2357], [2083, 2363], [2085, 2376], [2085, 2402]], [[2085, 2372], [2100, 2360], [2112, 2357], [2120, 2364], [2121, 2378], [2121, 2402]],
  { line: [[2122, 2380], [2179, 2348]] }, [[2176, 2351], [2183, 2364], [2184, 2380], [2177, 2395], [2165, 2402], [2153, 2401], [2145, 2397]], { line: [[2184, 2386], [2218, 2367]] },
  [[2218, 2313], [2218, 2340], [2218, 2365], [2218, 2385], [2222, 2398], [2232, 2402], [2242, 2398], [2252, 2391]], { line: [[2218, 2352], [2236, 2352]] },
  [[2252, 2391], [2276, 2383], [2297, 2373], [2296, 2364], [2287, 2358], [2275, 2356], [2261, 2362], [2253, 2376], [2254, 2390], [2262, 2400], [2275, 2404], [2290, 2400], [2308, 2390], [2328, 2380]],
  [[2330, 2312], [2330, 2340], [2330, 2365], [2330, 2385], [2334, 2399], [2344, 2403], [2355, 2398], [2367, 2391]],
  [[2367, 2312], [2367, 2340], [2367, 2365], [2367, 2385], [2371, 2399], [2382, 2403], [2392, 2399], [2401, 2393]],
  { loop: [2421, 2380, 23.5] }, [[2443, 2360], [2443, 2375], [2444, 2389], [2449, 2400], [2458, 2402], [2467, 2398], [2476, 2391]],
  [[2476, 2312], [2476, 2340], [2476, 2365], [2476, 2385], [2480, 2399], [2490, 2402], [2501, 2397], [2513, 2390]], { line: [[2476, 2351], [2491, 2351]] },
  [[2513, 2362], [2513, 2376], [2514, 2390], [2518, 2400], [2526, 2402], [2535, 2399], [2545, 2392]], { dot: [2513, 2333, 6] },
  { loop: [2567, 2380, 23.5] },
  [[2589, 2371], [2603, 2361], [2614, 2356], [2621, 2363], [2624, 2377], [2624, 2402]], [[2624, 2371], [2639, 2359], [2650, 2355], [2658, 2363], [2660, 2378], [2660, 2402]],
];
/** Pen width of the script as a share of its length. */
export const SCRIPT_PEN = 10.5 / LONG;
export const SCRIPT_HEIGHT = 112 / LONG;
/** The strokes as point lists, x from -0.5 to 0.5, y from the feet up; the dot of the i is the one entry with a radius: { dot: [x, y, r] }. */
export const SCRIPT = PEN_STROKES.map((s) => (s.loop ? loop(...s.loop).map(on) : s.line ? s.line.map(on) : s.dot ? { dot: [...on(s.dot), s.dot[2] / LONG] } : smooth(s).map(on)));

/** Draw the script on a canvas in mm (+Y up), `long` mm over all, middle of its feet at x, y, in the current strokeStyle and fillStyle.
 *  bend: optional, (x, y) => [x, y] moves every point first (the back's script runs round a ring). */
export function strokeScript(ctx, long, x = 0, y = 0, { pen = SCRIPT_PEN, bend = null } = {}) {
  const put = ([a, b]) => { const p = [x + a * long, y + b * long]; return bend ? bend(...p) : p; };
  ctx.save(); ctx.lineWidth = pen * long; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of SCRIPT) {
    ctx.beginPath();
    if (s.dot) { ctx.arc(...put(s.dot), s.dot[2] * long, 0, TAU); ctx.fill(); continue; }
    s.forEach((p, i) => (i ? ctx.lineTo(...put(p)) : ctx.moveTo(...put(p)))); ctx.stroke();
  }
  ctx.restore();
}

// --- the star: point radius 1, its inner corners at 0.42 [R]. Each arm is a ridge from the middle to the point ---
export const STAR_IN = 0.42;
export const STAR = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? STAR_IN : 1, a = TAU / 4 + TAU * i / 10; return [r * Math.cos(a), r * Math.sin(a)]; });
