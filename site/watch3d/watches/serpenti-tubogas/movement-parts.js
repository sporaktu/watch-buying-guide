// Calibre BVS 100: where everything lies, in mm round the hands' axis as the back shows it (x to the right, y to 12), and how high.
// Plans and heights: two of the maker's pictures and one of a magazine's, one with the rotor off, solved together (NOTES.md, "The movement's
// heights"). Good to about 0.1 on the bridge, 0.2 further down. [E]: no picture shows it. Pure arithmetic: no three.js.
import { roundPoly, arc } from '../../kit/geo.js';
import { regions, inside, blunted } from '../../kit/carve.js';
export { inside };

const { PI, cos, sin, hypot, atan2, abs, min, max } = Math, TAU = 2 * PI, DEG = PI / 180;

export const R = 10.3;                                         // the calibre's widest radius, its plate's flange
/** Heights in mm over the bridge's top, toward the glass. */
export const Z = {
  hub: 1.28, weight: 1.08, frost: 0.94, under: 0.6, rim: 1.01, rimFoot: -0.41,      // the rotor: its bearing, face, sunk scales, the thin plate's underside, the heavy rim
  boss: 0.05, seat: -0.3, bridge: 0, foot: -0.85,              // the bearing's boss, the round recess it stands in, the bridge's top and underside
  drum: -0.9, room: -0.72, wheel: -0.5, gold: 0.03,            // the barrel; the floor under the two winding wheels, their teeth, the top of the gold one's ball bearing
  pocket: -0.35, big: -0.05,                                   // the wheel with a hole and its pocket's floor
  cock: -0.05, cockFoot: -1.02, mid: -0.72, regulator: -0.52, stud: -0.42, stone: -0.74,       // the balance's bridge
  centre: -1.02, rimTop: -1.5, rimLow: -1.9, spring: -1.2, pallets: -1.98,
  wing: -1.3, plate: -1.55, rail: -1.78, flange: -1.95, well: -2.2, floor: -2.62,
};

const circle = (r, at = [0, 0], n = 0) => Array.from({ length: n || max(20, Math.round(r * 34)) }, (_, i, l = n || max(20, Math.round(r * 34))) => [at[0] + r * cos(TAU * i / l), at[1] + r * sin(TAU * i / l)]);
const bend = (r, a0, a1, at = [0, 0], step = 1.6) => { const n = max(2, Math.ceil(abs(a1 - a0) * r * DEG / (step * 0.1))); return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [at[0] + r * cos(a), at[1] + r * sin(a)]; }); };
const capsule = (a, b, r) => { const t = atan2(b[1] - a[1], b[0] - a[0]) / DEG; return [...bend(r, t - 90, t + 90, b, 0.6), ...bend(r, t + 90, t + 270, a, 0.6)]; };
/** A rectangle round `at`, long by wide, turned by deg. */
export const slab = (at, long, wide, deg, r = 0.05) => roundPoly([[-long / 2, -wide / 2], [long / 2, -wide / 2], [long / 2, wide / 2], [-long / 2, wide / 2]].map(([x, y]) => [at[0] + x * cos(deg * DEG) - y * sin(deg * DEG), at[1] + x * sin(deg * DEG) + y * cos(deg * DEG)]), r, 3);

// ---- the winding wheels' rooms in the bridge
export const RATCHET = { at: [-0.55, 5.32], r: 2.65, teeth: 43, deep: 0.33, line: 2.18, screw: 0.65, slot: 128, room: 2.76 };
export const GOLD = { at: [4.02, 4.0], r: 2.42, teeth: 38, deep: 0.32, body: 2.08, disc: 1.62, gap: [1.31, 1.2], inner: [0.79, 0.71], screw: 0.67, slot: 122, room: 2.52 };
export const BIG = { at: [4.6, -2.27], r: 2.47, teeth: 45, deep: 0.3, line: 2.14, screw: 0.62, slot: 15, hole: [1.6, -0.32, 0.3] };
export const BRIDGE = 8.1;
const bump = (a, mid, flat, soft) => { const q = abs((((a / DEG - mid) % 360) + 540) % 360 - 180), t = min(1, max(0, (flat + soft - q) / soft)); return t * t * (3 - 2 * t); };
const room = (c, r, n = 150) => Array.from({ length: n }, (_, i) => { const a = TAU * i / n, q = r(a); return [c.at[0] + q * cos(a), c.at[1] + q * sin(a)]; });
// The ratchet's room opens out at the left for the click, a little along the horn, and over the bridge's edge at 12. The gold wheel's has a round bay at its right.
const roomA = room(RATCHET, (a) => RATCHET.room + 0.72 * bump(a, 166, 7, 9) + 0.3 * bump(a, 26, 32, 20) + 0.14 * bump(a, 100, 9, 9)), roomB = room(GOLD, (a) => GOLD.room + 0.34 * bump(a, 8, 4, 9) + 0.16 * bump(a, 70, 26, 20));

// ---- the balance and what carries it
export const BALANCE = { at: [-2.93, -4.87], r: 4.02, wide: 0.42, hub: 0.55, arm: 0.42, room: 4.35 };
const B = BALANCE.at, deg = (x, y, c = [0, 0]) => atan2(y - c[1], x - c[0]) / DEG;
const bridge = [...bend(BRIDGE, -68.6, 187.8), ...bend(BALANCE.room, deg(-5.85, -1.64, B), deg(1.3, -5.86, B), B)];
const area = (l) => abs(l.reduce((t, a, i) => { const b = l[(i + 1) % l.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
/** The knife-thin points that the cutter took off the bridge's levels: the floor beside them runs on there. */
export const TIPS = [];
const split = (shapes, at) => shapes.filter((s) => area(s.outer) > 0.06).map(({ outer, holes }) => ({ outer: blunted(outer, 0.16, TIPS), holes: holes.map((h) => blunted(h)) })).map((s) => ({ ...s, set: at.filter(({ at: [x, y] }) => s.outer && within([x, y], s)) }));
const within = ([x, y], { outer, holes }) => { const hit = (l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; }; return hit(outer) && !holes.some(hit); };

// what is set in the bridge: four bearings with a steel pin, three with a dotted ring; the purple stones
export const BEARINGS = [{ at: [-4.62, 4.53], r: 0.66 }, { at: [-3.11, 3.08], r: 0.54, dots: 22 }, { at: [-4.27, 1.52], r: 0.56, dots: 24 }, { at: [-6.35, 0.43], r: 0.56, dots: 24 }];
export const JEWELS = [{ at: [6.84, 3.12], r: 0.36 }, { at: [5.81, 1.0], r: 0.38 }, { at: [2.5, 0.68], r: 0.45 }, { at: [1.38, -2.22], r: 0.44 }, { at: [7.1, -1.24], r: 0.4 }];
export const PIN = { at: [2.43, -4.33], r: 0.34 };              // in the big wheel's pocket, in a bay of its own
export const CLICK = [[-4.0, 5.7], [-3.52, 6.05], [-3.05, 5.8], [-2.95, 5.45], [-3.4, 5.12]];

/** Where a floor of the bridge meets a higher wall: the runs of its outline, the floor on the left, for the shade in that corner. */
export function corners(key) {
  const order = ['top', 'seat', 'pocket', 'room'], over = order.slice(0, order.indexOf(key)).flatMap((k) => MILLED[k]), out = [];
  for (const s of MILLED[key]) for (const l of [s.outer, ...s.holes]) {
    const up = l.map((a, i) => { const b = l[(i + 1) % l.length], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, p = [(a[0] + b[0]) / 2 + 0.03 * (b[1] - a[1]) / d, (a[1] + b[1]) / 2 - 0.03 * (b[0] - a[0]) / d]; return over.some((o) => within(p, o)); });
    if (up.every(Boolean)) { out.push([...l, l[0]]); continue; }
    for (let i = 0; i < l.length; i++) if (up[i] && !up[(i + l.length - 1) % l.length]) { const run = [l[i]]; for (let k = i; up[k % l.length]; k++) run.push(l[(k + 1) % l.length]); if (run.length > 2) out.push(run); }
  }
  return out;
}
/** The bridge as it is milled: { top, seat, pocket, room }, each a list of { outer, holes, set: what is set in it }. */
export const MILLED = (() => {
  const wheel = BIG.at, r = regions([bridge, roomA, roomB, circle(2.73, wheel), circle(0.56, [7.1, -1.24]), circle(0.6, PIN.at), circle(2.98), circle(0.72, [2.5, 0.68]), circle(0.58, [1.38, -2.22]), capsule([1.97, -0.95], [2.75, -0.86], 0.33), circle(0.62, [-3.5, 5.92])]);
  const W = (a, b, c) => a || b || c, all = [...BEARINGS, ...JEWELS, { ...PIN, pin: true }];
  return {
    top: split(r.where((b, a, g, w0, w1, w2, r0, r1, r2, k) => b && !a && !g && !W(w0, w1, w2) && !r0 && !r1 && !r2 && !k), all),
    seat: split(r.where((b, a, g, w0, w1, w2, r0, r1, r2, k) => b && (r0 || r1 || r2) && !a && !g && !W(w0, w1, w2) && !k), all),
    pocket: split(r.where((b, a, g, w0, w1, w2, r0, r1, r2, k) => b && W(w0, w1, w2) && !a && !g && !k), all),
    room: split(r.where((b, a, g, w0, w1, w2, r0, r1, r2, k, c) => b && (a || g) && !(a && c)), all),
    under: r.where((b, a, g, w0, w1, w2, r0, r1, r2, k, c) => b && !k && !(a && c)),
    feet: [[-68.4, 67], [125, 187.6]].map(([p, q]) => [...bend(BRIDGE - 0.02, p, q), ...bend(BRIDGE - 0.7, q, p)]),      // what carries it, on either side of the barrel
  };
})();
export const SEAT = { r: 1.45, stone: 0.47, screws: [[-0.82, 0.62], [0.97, 0.4], [-0.12, -1.04]], hole: 0.27 };

// ---- the balance's bridge: two arms level with the movement's bridge, a lower middle, and the regulator's ring with its two studs
const LEFT = roundPoly([[-7.82, -1.98], [-7.36, -1.9, 0.1], [-7.1, -1.6, 0.1], [-6.02, -1.87, 0.12], [-5.35, -2.55, 0.3], [-4.85, -2.93, 0.3], [-4.34, -3.3, 0.35], [-4.28, -4.0, 0.3], [-4.5, -4.45, 0.3], [-4.54, -5.5, 0.08], [-5.3, -4.85, 0.3], [-5.95, -3.98, 0.3], [-6.25, -3.58, 0.3], [-6.75, -3.36, 0.3], [-7.28, -3.5, 0.08]], 0.06, 4);
const RIGHT = [...bend(BRIDGE, -87.2, -71.4), ...roundPoly([[1.12, -6.03, 0.12], [0.5, -5.97, 0.3], [-0.1, -5.7, 0.4], [-0.62, -5.44, 0.3], [-1.05, -5.44, 0.3], [-1.42, -5.66, 0.3], [-1.74, -6.06, 0.3], [-2.14, -6.42, 0.3], [-2.55, -6.56, 0.03], [-2.5, -6.7, 0.03], [-1.8, -6.87, 0.4], [-0.95, -7.03, 0.5], [-0.1, -7.1, 0.35], [0.3, -7.45, 0.35]], 0.05, 4)];
const M = [-2.87, -4.9];
export const REGULATOR = { at: M, r: 1.47, bore: 1.05, studs: [{ at: [-2.68, -2.42], deg: 90, gilt: false }, { at: [-0.69, -3.82], deg: 17, gilt: true }] };
export const COCK = (() => {
  const r = regions([circle(1.62, M, 90), [[-4.5, -3.42], [-3.5, -3.62], [-2.8, -4.4], [-3.0, -6.5], [-4.7, -5.48]], [[-1.5, -4.7], [-0.7, -5.52], [-1.6, -6.9], [-3.2, -6.5]], circle(0.99, M, 64)]);
  const feet = [[[-7.8, -2.0], [-7.38, -1.92], [-7.2, -2.6], [-7.1, -3.4], [-7.26, -3.47]], [...bend(BRIDGE - 0.02, -87, -71.6), ...bend(BRIDGE - 0.75, -71.6, -87)]];
  return { feet, arms: [LEFT, RIGHT].map((outer) => ({ outer, holes: [] })), mid: r.where((a, b, c, d) => (a || b || c) && !d) };
})();
export const RING = (() => {
  const r = regions([circle(1.47, M, 90), circle(1.05, M, 64), slab([-2.71, -2.98], 1.75, 0.66, 90, 0.16), slab([-2.7, -3.02], 0.8, 0.27, 90, 0.13), slab([-1.12, -3.98], 1.62, 0.56, 17, 0.12), slab([-1.22, -4.03], 0.62, 0.24, 17, 0.11)]);
  return r.where((a, b, c, d, e, f) => (a && !b) || (c && !a && !d) || (e && !a && !f));
})();

// ---- further down: the plate, the feet of both bridges on it with their screws and pins, the barrel in its pit, the balance's well
export const DRUM = { at: [-0.55, 5.32], r: 3.95, teeth: 96, tip: 4.08, pit: 4.2 };
/** The pallet lever, as far as it shows past the balance's spokes and rim. */
export const LEVER = roundPoly([[-0.33, -4.07], [0.07, -3.93], [0.27, -3.7], [0.78, -3.62], [0.86, -4.1], [0.6, -4.5], [0.42, -4.9], [0, -4.95], [-0.14, -4.6]], 0.1, 4);
export const WELL = { r: 4.4, disc: { at: [-3.75, -6.45], r: 0.85 }, pins: [[-3.6, -2.86, 0.27], [-1.6, -7.92, 0.27], [-6.6, -6.72, 0.33]], screw: { at: [-1.36, -7.28], r: 0.6, slot: 4 } };
const EDGE_R = 9.85, band = (a0, a1, r0 = 8.13, r1 = 9.64) => [...bend(r1, a0, a1), ...bend(r0, a1, a0)];
export const PLATE = (() => {
  const r = regions([circle(EDGE_R, [0, 0], 240), circle(WELL.r, B, 150), circle(DRUM.pit, DRUM.at, 150)]);
  return { top: r.where((p, w, d) => p && !w && !d), well: r.where((p, w) => p && w), edge: EDGE_R };
})();
export const WINGS = [
  band(-36.9, 74), band(-61.6, -43.4), band(117, 179.4),
  roundPoly([...bend(9.64, -88.2, -70.2), ...bend(8.13, -69.6, -86.6), [-0.1, -8.32], [-0.42, -8.72]], 0.03, 2),
  roundPoly([[-7.85, -1.98], [-7.42, -3.12], [-7.31, -3.46, 0.15], [-7.5, -3.75, 0.1], [-7.62, -4.4], [-8.65, -4.17], [-9.2, -2.85, 0.2], [-9.45, -1.86]], 0.04, 3),
];
export const SCREWS = [[8.03, -3.88, 148], [4.8, -7.44, 76], [2.09, -8.58, 103], [-8.59, -2.3, 104], [8.87, 0.95, 62], [4.42, 7.8, 150], [-8.7, 2.2, 158]].map(([x, y, slot]) => ({ at: [x, y], r: 0.55, slot }));
export const PINS = [[7.72, -5.02], [5.88, -7.0], [1.0, -8.77], [-8.26, -3.36], [6.1, 6.67], [-8.3, 3.77]].map((at) => ({ at, r: 0.31 }));
export const HOLES = [[-7.85, 4.7, 0.36], [-6.15, 6.42, 0.34]].map(([x, y, r]) => ({ at: [x, y], r, open: true }));
export const CLAMPS = [[3.76, -8.3, 114], [-9.1, -0.62, 172]].map(([x, y, slot]) => ({ at: [x, y], r: 0.5, slot }));      // the two screws that hold the movement in the case
export const BORE = { at: [7.05, -5.77], r: 0.36 };

// ---- the rotor, hanging: the right half's upper edge from its corner to the hub, and the scales let into it. The window's lip covers its rim from 9.66 out.
const EDGE = [[9.385, 0.5], [8.5, 0.42], [7.2, 0.1], [5.85, -0.34], [4.6, -0.79], [4.0, -0.99], [3.5, -1.18]];
export const WEIGHT = 9.398, RIM = { r: 9.95, inner: 8.5 }, HUB = { r: 3.3, step: 2.9, teeth: 2.64, n: 51, ring: 2.5, groove: 2.38, race: 2.22, disc: 2.03, screws: [[-0.83, 0.62, 95], [0.95, 0.4, 107], [-0.12, -1.05, 8]], screw: 0.5, bore: 0.33 };
const smooth = (p, n = 6) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(p.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((m) => b[m] + 0.5 * t * (c[m] - a[m] + t * (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m] + t * (3 * (b[m] - c[m]) + d[m] - a[m]))))); } } out.push(p[p.length - 1]); return out; };
const flip = (l) => l.map(([x, y, ...r]) => [-x, y, ...r]).reverse();
export const TIP = atan2(EDGE[0][1], EDGE[0][0]);              // how far over the level the rotor's two ends stand, radians
export const ROTOR = (() => { const e = smooth(EDGE), q = EDGE[EDGE.length - 1], h = atan2(q[1], q[0]); return [...arc(0, 0, WEIGHT, PI - TIP, TAU + TIP, 120), ...e.slice(1), ...arc(0, 0, HUB.r, h, PI - h, 60, true).slice(0, -1), ...flip(e).slice(0, -1)]; })();
const OUT = 7.77, rimArc = (x0, y0, x1, y1, n = 9) => { const a = atan2(y0, x0), b = atan2(y1, x1); return Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (n - 1); return [OUT * cos(t), OUT * sin(t), i % (n - 1) ? 0 : 0.14]; }); };
const cell = (p) => roundPoly(p, 0.13, 4);
const SCALES = [
  cell([[4.45, -1.82, 0.16], [5.95, -1.24, 0], [7.52, -0.78, 0.16], [7.62, -1.4, 0], ...rimArc(7.52, -1.95, 5.95, -5.0), [4.43, -3.35, 0.2]]),
  cell([[0.6, -3.37], [1.5, -3.18, 0], [2.4, -2.86, 0], [3.48, -2.23], [3.53, -3.28, 0.2], [1.95, -5.0, 0.16]]),
  cell([[3.92, -4.17], ...rimArc(5.3, -5.68, 2.46, -7.37).reverse().reverse(), [2.45, -5.87, 0.2]]),
];
export const CELLS = [...SCALES, ...SCALES.map((c) => c.map(([x, y]) => [-x, y])), cell([[0, -4.2, 0.16], [1.55, -5.87, 0.2], ...rimArc(1.55, -7.61, -1.55, -7.61), [-1.55, -5.87, 0.2]])];
