// Calibre BVS 100: where everything lies, in mm round the hands' axis as the back shows it (x to the right, y to 12), read off the maker's
// slanted picture of 103903 made straight by solving its camera. Good to about 0.1 [R]. What the plate, the rotor or the coil hide there is
// marked [E]. Pure arithmetic: no three.js.
import { roundPoly, arc } from '../../kit/geo.js';

const { PI, cos, sin, hypot, atan2, abs, min, max } = Math, TAU = 2 * PI, DEG = PI / 180;

export const R = 9.5;                                          // the calibre's radius  [M] 19 mm
/** Heights towards the glass, 0 at the hub's top. The case's own underside closes the room behind the window 1.2 deeper, so that is all that is built. */
export const Z = { hub: 0, weight: -0.3, frost: -0.37, under: -0.55, wheel: -0.62, bridge: -0.74, foot: -0.98, train: -0.86, drum: -1.01, plate: -1.05, pit: -1.15, floor: -1.18 };

// ---- the bridge: a disc with two round bites, for the ratchet wheel and for the gold wheel, which leave a horn of steel between them
export const RATCHET = { at: [-0.55, 5.32], r: 2.65, teeth: 43, deep: 0.33, line: 2.18, screw: 0.65, slot: 128, room: 2.76 };
export const GOLD = { at: [4.02, 4.0], r: 2.42, teeth: 38, deep: 0.32, body: 2.08, disc: 1.62, gap: [1.31, 1.2], inner: [0.79, 0.71], screw: 0.67, slot: 122, room: 2.52 };
export const TRAIN = { at: [4.7, -1.8], r: 1.9, teeth: 58, deep: 0.17, room: 2.08 };
export const BRIDGE = 8.15;
const bump = (a, mid, flat, soft) => { const q = abs((((a / DEG - mid) % 360) + 540) % 360 - 180), t = min(1, max(0, (flat + soft - q) / soft)); return t * t * (3 - 2 * t); };
/** The ratchet's room opens out at the left for the click, and a little all along the horn. */
const roomA = (a) => RATCHET.room + 0.72 * bump(a, 166, 7, 9) + 0.3 * bump(a, 28, 40, 30);
/** The gold wheel's room has a round bay at its right. */
const roomB = (a) => GOLD.room + 0.34 * bump(a, 8, 4, 9);
const inside = (p, c, room) => hypot(p[0] - c[0], p[1] - c[1]) < room(atan2(p[1] - c[1], p[0] - c[0]));
/** A disc's edge from a0 to a1 (radians, either way round), only as far as it lies outside the rooms, or a room's edge as far as it lies within the disc. */
const walk = (c, r, a0, a1, keep) => { const n = Math.ceil(abs(a1 - a0) * r(0) / 0.09), out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, p = [c[0] + r(a) * cos(a), c[1] + r(a) * sin(a)]; if (keep(p)) out.push(p); } return out; };
const TIP = 3.95;                                              // the bridge's blunt end by the bay
export const { MAIN, HORN } = (() => {
  const O = [0, 0], A = RATCHET.at, B = GOLD.at, disc = () => BRIDGE, inO = (p) => hypot(...p) < BRIDGE, inA = (p) => inside(p, A, roomA), inB = (p) => inside(p, B, roomB), up = PI / 2;
  return {
    // over the top from the ratchet's room to the gold wheel's, back along the one and then the other
    HORN: [...walk(O, disc, up + 0.3, up - 1.2, (p) => !inA(p) && !inB(p) && p[0] > A[0] && p[1] > 5.5), ...walk(B, roomB, 0.9, 3.6, (p) => inO(p) && !inA(p) && p[1] > 4.2), ...walk(A, roomA, -0.4, up + 0.2, (p) => inO(p) && !inB(p) && p[0] > A[0])],
    // from the gold wheel's room round by 6 to the ratchet's, and back along both
    MAIN: [...walk(O, disc, 1.0, 1.0 - TAU, (p) => !inA(p) && !inB(p) && (p[0] < A[0] || p[1] < TIP)), ...walk(A, roomA, up + 0.02, TAU - 0.3, (p) => inO(p) && !inB(p) && (p[0] < A[0] || p[1] < 4.6)), ...walk(B, roomB, -2.9, 0.7, (p) => inO(p) && !inA(p) && p[1] < TIP)],
  };
})();

// ---- what is set in the bridge: four bearings with a steel pin, two of them with a dotted ring; two purple jewels
export const BEARINGS = [{ at: [-4.6, 4.55], r: 0.68 }, { at: [-3.1, 3.1], r: 0.54, dots: 22 }, { at: [-4.25, 1.55], r: 0.56, dots: 24 }, { at: [-6.4, 0.42], r: 0.56, dots: 24 }];
export const JEWELS = [{ at: [6.86, 3.1], r: 0.36 }, { at: [5.82, 0.95], r: 0.37 }];
export const CLICK = [[-4.0, 5.7], [-3.52, 6.05], [-3.05, 5.8], [-2.95, 5.45], [-3.4, 5.12]];

// ---- under the bridge: the plate with its two screws and a hole, the barrel in its round pit
export const DRUM = { at: [-1.15, 5.5], r: 4.06, teeth: 96, tip: 4.15, pit: 4.46 };
export const SUNK = [{ at: [3.7, 7.78], r: 0.6, screw: 0.52, slot: 130 }, { at: [5.35, 6.72], r: 0.34 }, { at: [8.5, 1.05], r: 0.55, screw: 0.47, slot: 10 }];
// The balance is under the rotor in every picture: its place, size and bridge are guesses that fit the room. [E]
export const BALANCE = { at: [-1.35, -5.0], r: 2.2, room: 2.45, cock: [[-4.35, -5.75], [-4.35, -4.25], [-1.35, -4.35], [-0.75, -5.0], [-1.35, -5.65]] };

// ---- the rotor, hanging: the right half's upper edge from its corner to the hub, and the scales let into it
const EDGE = [[9.28, 0.46], [7.2, 0.1], [5.85, -0.34], [4.6, -0.79], [4.0, -0.99], [3.5, -1.18]];
export const WEIGHT = 9.3, HUB = { r: 3.3, step: 2.9, teeth: 2.64, n: 51, ring: 2.5, groove: 2.38, race: 2.22, disc: 2.03, screws: [[-0.83, 0.62, 95], [0.95, 0.4, 107], [-0.12, -1.05, 8]], screw: 0.5, bore: 0.33 };
const smooth = (p, n = 6) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(p.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((m) => b[m] + 0.5 * t * (c[m] - a[m] + t * (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m] + t * (3 * (b[m] - c[m]) + d[m] - a[m]))))); } } out.push(p[p.length - 1]); return out; };
const flip = (l) => l.map(([x, y, ...r]) => [-x, y, ...r]).reverse();
export const ROTOR = (() => { const e = smooth(EDGE), a = atan2(EDGE[0][1], EDGE[0][0]), h = atan2(EDGE[5][1], EDGE[5][0]); return [...arc(0, 0, WEIGHT, PI - a, TAU + a, 120), ...e.slice(1), ...arc(0, 0, HUB.r, h, PI - h, 60, true).slice(0, -1), ...flip(e).slice(0, -1)]; })();
/** The rotor's outline for the shade it throws, the two corners at its hub rounded off. */
export const SHADOW = (() => {
  const e = smooth(EDGE.slice(0, 4)), p = e[e.length - 1], q = [HUB.r * cos(0.1), HUB.r * sin(0.1)], c = [3.45, -1.12], a = atan2(EDGE[0][1], EDGE[0][0]);
  const bend = Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [0, 1].map((k) => u * u * p[k] + 2 * u * t * c[k] + t * t * q[k]); }), right = [...e.slice(1), ...bend.slice(1)];
  return [...arc(0, 0, WEIGHT, PI - a, TAU + a, 120), ...right, ...arc(0, 0, HUB.r, 0.1, PI - 0.1, 60, true).slice(1, -1), ...flip(right)];
})();
const OUT = 7.77, rimArc = (x0, y0, x1, y1, n = 9) => { const a = atan2(y0, x0), b = atan2(y1, x1); return Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (n - 1); return [OUT * cos(t), OUT * sin(t), i % (n - 1) ? 0 : 0.14]; }); };
const cell = (p) => roundPoly(p, 0.13, 4);
const RIGHT = [
  cell([[4.45, -1.82, 0.16], [5.95, -1.24, 0], [7.52, -0.78, 0.16], [7.62, -1.4, 0], ...rimArc(7.52, -1.95, 5.95, -5.0), [4.43, -3.35, 0.2]]),
  cell([[0.6, -3.37], [1.5, -3.18, 0], [2.4, -2.86, 0], [3.48, -2.23], [3.53, -3.28, 0.2], [1.95, -5.0, 0.16]]),
  cell([[3.92, -4.17], ...rimArc(5.3, -5.68, 2.46, -7.37).reverse().reverse(), [2.45, -5.87, 0.2]]),
];
export const CELLS = [...RIGHT, ...RIGHT.map((c) => c.map(([x, y]) => [-x, y])), cell([[0, -4.2, 0.16], [1.55, -5.87, 0.2], ...rimArc(1.55, -7.61, -1.55, -7.61), [-1.55, -5.87, 0.2]])];
