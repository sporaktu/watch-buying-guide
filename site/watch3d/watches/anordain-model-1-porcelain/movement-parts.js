// The anOrdain A1 (La Joux-Perret G101) as plain numbers for movement.js: where every part lies and what outline it has.
// No three.js, so node can load it and lay it over the pictures (that is how it was checked).
//
// NOT IN DIMS: everything here. Millimetres from the middle, x to the right and y up as the BACK shows it with 12 up (crown on
// the left, at 180 degrees). Read off the two back photographs, straightened: plum/M1_Large_A1_G101.webp (the maker's) and
// press/mainspring-caseback.jpg. Their cameras were solved from 14 and 17 points that La Joux-Perret's drawing of the bare
// movement (movement/ljp-g101-finitions-lajouxperret.png, 25.6 mm across) also shows; they agree with it to about 0.05 mm.
// What the rotor hides in both photographs was read off that drawing, to about 0.1 mm.
const DEG = Math.PI / 180;
export const R0 = 12.8;                                  // the movement's radius these numbers belong to

export const polar = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
/** Points of an arc from a0 to a1 degrees about c, about one every `step` mm. */
export const bow = (r, a0, a1, c = [0, 0], step = 0.2) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * DEG * r / step));
  return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n, c));
};
export const ring = (r, c, n = 40) => Array.from({ length: n }, (_, i) => polar(r, 360 * i / n, c));
/** A smooth line through points (Catmull-Rom); closed when `loop`. */
export function smooth(p, loop = false, k = 5) {
  const n = p.length, at = (i) => (loop ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]), out = [];
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  if (!loop) out.push(p[n - 1]);
  return out;
}
/**
 * Two outlines that cross made one: b added to a, or with `cut` bitten out of it. Walks along a from a corner outside b and
 * changes over at every crossing, so the answer is the one outline that corner lies on.
 */
export function splice(a, b, cut = false) {
  const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const way = (l, up) => (area(l) > 0 === up ? l : l.slice().reverse()), L = [way(a, true), way(b, !cut)];
  const meet = (p, q, r, s) => {                          // how far along pq and rs they cross
    const dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1], d = dx * ey - dy * ex;
    return d ? [((r[0] - p[0]) * ey - (r[1] - p[1]) * ex) / d, ((r[0] - p[0]) * dy - (r[1] - p[1]) * dx) / d] : [-1, -1];
  };
  let on = 0, i = L[0].findIndex((p) => !inside(L[1], p)), from = 0;
  const start = i, out = [L[0][i]];
  for (let guard = 0; guard < 2 * (a.length + b.length); guard++) {
    const l = L[on], m = L[1 - on], p = l[i], q = l[(i + 1) % l.length];
    let best = null;
    for (let j = 0; j < m.length; j++) { const [t, u] = meet(p, q, m[j], m[(j + 1) % m.length]); if (t > from + 1e-9 && t < 1 && u >= 0 && u < 1 && (!best || t < best[0])) best = [t, u, j]; }
    if (best) { out.push([p[0] + (q[0] - p[0]) * best[0], p[1] + (q[1] - p[1]) * best[0]]); on = 1 - on; i = best[2]; from = best[1]; continue; }
    i = (i + 1) % l.length; from = 0;
    if (on === 0 && i === start) return out;
    out.push(q);
  }
  throw new Error('movement: two outlines do not join');
}
export const inside = (l, [x, y]) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };

// ---- the fan stripes. Both fans are thirty to the turn. Seen from its centre a stripe's edge lies at
//   angle = its own + a (r - r0) + b (r - r0)^2 degrees
// The bridges' fan springs from the barrel's jewel and sweeps clockwise, the rotor's from the hub and sweeps the other way.
// Fitted to 50 points of twelve edges, which lie within 0.05 mm of it. Half of each step is ground with arcs of a cutter, half is matt.
export const BRIDGE_FAN = { at: [-1.75, 6.5], a: -1.84, b: -0.0415, r0: 8, mid: 6.0, half: () => 3.0, hand: 1 };
/** Half the width of the rotor's openings, degrees: they narrow towards the hub. */
export const gapHalf = (r) => 2.475 - 0.575 * Math.exp(-(r - 4.2) / 1.2);
export const ROTOR_FAN = { at: [0, 0], a: 2.34, b: 0, r0: 9.4, mid: 4.35, half: (r) => 6 - gapHalf(r), hand: -1 };
export const ROTOR = {
  gap0: 58.35, gaps: 13, pitch: 12,                      // the openings' middles at r 9.4, counted on both photographs: 13, so 14 fins
  hub: 3.95, gapIn: 3.8, gapOut: 9.54, bevel: 10.2, r: 12.55,   // the rim falls away outside `bevel`; r from the drawing
  rimIn: 10.32,                                          // the heavy rim's inner wall underneath, clear of the bridges' slope
};
export const HUB = { land: 3.42, floor: 3.34, teeth: 2.92, notches: 50, race: 2.65, gap: 2.45, disc: 2.27, balls: [100, 48.6, -2.9, -54.3, -105.7, -157.1, 151.4], ball: 0.19, screws: { r: 0.96, at: [28, 148, 268], head: 0.6, slot: [-15, 5, 76] } };

// ---- the balance, its cock, and the bridges at one height
export const BALANCE = { at: [0.14, -7.24], r: 4.22, rin: 3.83, arm: -52, well: 4.65 };
const B = BALANCE.at;
export const BARREL = { at: [-1.57, 6.34], r: 5.95, teeth: 96, cover: 5.5, open: 3.74, wheel: 2.95 };
export const REVERSER = { at: [5.55, -1.62], r: 2.87, teeth: 46, depth: 0.36, well: 3.03, win: [1.52, 2.17], win0: 22, winHalf: 27.5, dish: [1.26, 0.94], pin: 0.3 };
export const EDGE = 9.65;                                // where the bridges' face ends in the wide polished slope...
export const SLOPE = 10.08;                              // ...and where that meets the outer plate
export const SLOPES = [[-59.6, -8.1], [2.1, 69], [138, 211], [213.6, 250.5]];   // where it runs, degrees
/** The rounded slot at the right that the slope runs into. */
export const SLOT = { x0: 9.0, x1: 11.86, y0: -1.38, y1: 0.35, r: 0.36 };
const slotLeft = [...bow(SLOT.r, 270, 180, [SLOT.x0 + SLOT.r, SLOT.y0 + SLOT.r], 0.08), ...bow(SLOT.r, 180, 90, [SLOT.x0 + SLOT.r, SLOT.y1 - SLOT.r], 0.08)];
export const slotLoop = (o = 0) => { const s = SLOT, r = s.r + o, X = [s.x0 - o + r, s.x1 + o - r], Y = [s.y0 - o + r, s.y1 + o - r]; return [...bow(r, 180, 270, [X[0], Y[0]], 0.08), ...bow(r, 270, 360, [X[1], Y[0]], 0.08), ...bow(r, 0, 90, [X[1], Y[1]], 0.08), ...bow(r, 90, 180, [X[0], Y[1]], 0.08)]; };

const at = (list) => list.map(([deg, r]) => polar(r, deg));
export const MAIN = [
  ...bow(EDGE, -59.6, -8.23), ...slotLeft, ...bow(EDGE, 2.08, 69),
  ...smooth([[3.3, 9.1], [1.7, 9.5], [0.7, 9.42], [-0.6, 9.0], [-2.2, 8.5], [-4.1, 8.19], [-5.6, 8.19]]), ...bow(EDGE, 138, 211.4),
  ...smooth([...at([[214, 8.95], [217.2, 8.15], [223, 6.5], [229.4, 5.2], [233.9, 4.25]]), [-1.95, -3.2], [-0.8, -2.8], [0.6, -2.65], [1.7, -2.95], [2.4, -3.33], [3.05, -3.78], [3.65, -4.25], [4.2, -4.95], [4.5, -5.9], [4.64, -7.0]]),
];
export const COCK = [
  ...bow(EDGE, 213.6, 250.5), [-2.75, -9.24], [-1.95, -9.2], ...bow(0.2, 280, 370, [-1.83, -8.98], 0.06),
  [-1.75, -8.55], [-1.98, -8.2], [-2.1, -7.95], [-3.2, -8.1], ...smooth([[-4.2, -8.17], [-4.8, -7.82], [-5.1, -7.3], [-5.14, -6.8], [-4.92, -6.3], [-4.55, -5.92], [-4.2, -5.83]]),
  [-3.0, -6.03], [-2.05, -6.3], ...smooth([[-1.92, -6.12], [-1.6, -5.74], [-1.2, -5.4]]), ...bow(0.2, -20, 60, [-1.26, -5.2], 0.06),
  ...smooth([[-1.45, -4.83], [-1.9, -4.55], [-2.3, -4.38], [-2.9, -4.25], [-3.4, -4.3], ...at([[228.9, 5.95], [225, 6.85], [218.9, 8.4], [215, 9.25]])]),
];
/** The cock's sunk floor, under the regulator: a channel for its arm and a round land about the staff. */
export const COCKFLOOR = [[-5.35, -5.7], [-4.2, -5.4], [-1.75, -5.3], ...bow(1.98, 125, -38, B, 0.15), [0.9, -9.06], [-1.7, -9.06], [-2.6, -9.12], [-4.3, -8.45], [-5.4, -7.6]];

// ---- the plates outside the bridges, a step lower, with the barrel's opening between them
const OUT = 12.5, IN = 9.2, BR = BARREL.r + 0.25;
/** The barrel's clearance circle from the rim (r 12.5) to the inside, on the side the sign says. */
const clear = (side) => bow(BR, 0, 360, BARREL.at, 0.1).filter(([x, y]) => Math.hypot(x, y) > IN && Math.hypot(x, y) < OUT && Math.sign(x - BARREL.at[0]) === side).sort((p, q) => Math.hypot(...q) - Math.hypot(...p));
const deg = ([x, y]) => Math.atan2(y, x) / DEG;
const cr = clear(1), cl = clear(-1), S = SLOT;
export const PLATES = [
  [[6.9, -10.42], ...bow(OUT, -56.3, deg(cr[0])), ...cr, ...bow(IN, deg(cr[cr.length - 1]), 2.4, [0, 0], 0.5),
    [9.3, S.y1], ...bow(S.r, 90, 0, [S.x1 - S.r, S.y1 - S.r], 0.08), ...bow(S.r, 0, -90, [S.x1 - S.r, S.y0 + S.r], 0.08), [9.2, S.y0],
    ...bow(IN, -8.8, -58, [0, 0], 0.5), [5.02, -8.45], [5.45, -9.1], [6.1, -9.78]],
  [...bow(OUT, deg(cl[0]), 204.5), polar(IN, 211.4), ...bow(IN, 209, deg(cl[cl.length - 1]), [0, 0], 0.5), ...cl.slice().reverse()],
  [...bow(OUT, 205.8, 243.6), ...smooth([[-5.1, -11.0], [-4.35, -10.4], [-3.98, -10.12]]), ...bow(0.2, 320, 380, [-4.06, -9.92], 0.06), [-4.05, -9.3], [-4.2, -8.6], ...bow(IN, 236, 213.4, [0, 0], 0.5)],
];

// ---- what is let into them: [x, y]
export const JEWELS = [   // stone's radius, the polished sink's radius
  { at: [5.36, 4.52], r: 0.42, sink: 0.58 }, { at: [6.96, 2.92], r: 0.42, sink: 0.58 }, { at: [-1.57, 6.34], r: 0.62, sink: 0.76 },
];
export const DEEPJEWEL = { at: [7.15, 0.95], r: 0.5, well: 0.74 };                                    // in the reverser's own well
export const WELLSCREW = { at: [5.5, -3.72], r: 0.62, well: 0.95 };                                  // the blue screw under the reverser
export const PALLETJEWEL = { at: [1.22, -4.55], r: 0.4 };
export const HOLES = [{ at: [5.45, 2.62], r: 0.73 }, { at: [3.58, 4.8], r: 0.55 }, { at: [-3.52, 6.07], r: 0.6 }, { at: [-4.9, 2.08], r: 0.36 }];   // gilt wheels show through
export const STUDS = [                                   // steel pins standing in the bridge: bright ones are domed and polished
  { at: [2.03, 8.0], r: 0.3 }, { at: [2.81, 2.71], r: 0.28 }, { at: [1.69, 5.17], r: 0.42 }, { at: [-5.16, 4.91], r: 0.42 }, { at: [-6.84, 2.93], r: 0.3 },
  { at: [-2.97, 2.41], r: 0.28 }, { at: [-3.57, 0.48], r: 0.3 }, { at: [-6.02, 0.03], r: 0.45 }, { at: [-5.84, -2.41], r: 0.3 }, { at: [-8.75, -1.9], r: 0.42 },
  { at: [3.28, 7.2], r: 0.3, matt: true }, { at: [3.72, 2.1], r: 0.33, matt: true },
];
export const PLATEPINS = [{ at: [11.5, -2.36], r: 0.36 }, { at: [-5.68, -10.0], r: 0.27 }, { at: [-9.98, -5.9], r: 0.3 }, { at: [-11.41, 1.69], r: 0.36 }];
export const SCREWS = [                                  // blued, in dark countersinks; deg is the slot's direction
  { at: [4.48, 10.47], deg: 2 }, { at: [10.95, 3.22], deg: 8 }, { at: [8.69, -7.36], deg: -28 }, { at: [-7.85, -6.6], deg: -52 }, { at: [-11.1, -1.52], deg: 88 }, { at: [-8.86, 6.91], deg: 100 },
];
export const SCREW = { r: 0.64, sink: 0.86 };
export const CLAMPS = [{ at: [10.45, 5.5], deg: 47 }, { at: [-10.75, -3.75], deg: 30 }];              // bright case screws: head, ring, countersink
export const CLAMP = { r: 0.72, ring: 0.93, sink: 1.06 };
export const DARKSCREWS = [{ at: [10.9, -4.45], deg: -25 }, { at: [-10.72, 4.6], deg: 120 }];         // steel screws deep in a dark well
export const DARKSCREW = { r: 0.62, well: 0.94 };

// ---- the regulator over the cock, traced on the maker's picture
export const INDEX = [                                   // the forked arm to the left and the ring it belongs to
  ...bow(1.66, 163, -152, B, 0.12),
  ...smooth([[-1.62, -7.5], [-1.95, -7.44], [-3.0, -7.66], [-3.9, -7.86], [-4.35, -7.88]]), ...bow(0.12, 260, 90, [-4.5, -7.74], 0.05),
  ...smooth([[-4.0, -7.6], [-3.4, -7.52], [-3.26, -7.42], [-3.34, -7.22], [-3.48, -7.03], [-3.3, -6.84], [-3.22, -6.7], [-3.4, -6.6], [-3.9, -6.46]]), ...bow(0.15, 270, 90, [-4.38, -6.28], 0.05),
  ...smooth([[-3.9, -6.14], [-3.0, -6.42], [-2.0, -6.76], [-1.7, -6.82], [-1.5, -6.74]]),
];
export const INDEXHOLE = [[-3.13, -7.05], [-2.88, -6.81], [-2.68, -6.83], [-2.18, -7.03], [-2.12, -7.13], [-2.2, -7.2], [-2.92, -7.37]];
export const INDEXBORE = 1.36;
export const CARRIER = { r: 1.95, bore: 1.4, a0: -118, a1: 112 };        // the lower ring that carries the stud and the pins
export const FORK = [                                    // its upper arm: two tines that hold the gilt block
  [1.25, -5.62], [1.6, -5.78], [1.9, -5.45], [2.1, -5.2], [2.5, -4.95], ...bow(0.24, 120, 30, [2.75, -4.98], 0.06), [3.02, -5.05], [2.62, -5.4],
  [1.82, -6.02], [1.75, -6.18], [1.84, -6.25], [1.98, -6.2], [2.9, -5.6], [3.12, -5.46], ...bow(0.16, 80, -30, [3.24, -5.6], 0.06),
  [3.32, -5.85], [3.0, -6.08], [2.55, -6.3], [2.1, -6.42], [1.85, -6.6], [1.55, -6.9],
];
export const BLOCK = [[1.93, -5.42], [2.26, -5.16], [2.96, -5.66], [2.92, -5.92], [2.62, -6.2], [2.44, -6.15], [1.88, -5.72]];
export const BLOCKPIN = [2.42, -5.68];
export const STUDARM = [[1.8, -7.6], [1.98, -7.7], [2.5, -7.98], [2.95, -8.2], [3.12, -8.45], [3.05, -8.7], [2.78, -9.15], [2.6, -9.24], [1.85, -8.86], [1.5, -8.7], [1.2, -8.75], [1.2, -8.4], [1.6, -8.0]];
export const STUDSLOT = [[1.92, -8.03], [2.42, -8.27], [2.2, -8.68], [1.7, -8.42]];
export const STUD = [[2.46, -8.24], [2.6, -8.16], [2.86, -8.24], [2.98, -8.42], [2.92, -8.72], [2.74, -9.08], [2.6, -9.14], [2.2, -8.95], [2.13, -8.8]];
export const STUDPIN = [2.68, -8.7];
export const INDEXSCREW = { at: [-4.46, -7.0], r: 0.56, deg: 0 };
export const SHOCK = { r: 1.32, step: 1.0, bowl: 0.72, stone: 0.56 };     // the gilt ring, its inner ledge, the bowl and the ruby
export const LYRE = [                                    // the shock spring, as bent wire: centre lines from B
  [[-0.68, -0.32], [-0.5, 0.0], [-0.52, 0.35], [-0.36, 0.62], [-0.1, 0.66], [0.06, 0.76], [0.2, 0.86], [0.38, 0.9], [0.4, 1.05], [0.22, 1.15], [-0.05, 1.12]],
  [[0.1, 0.74], [0.32, 0.5], [0.52, 0.3], [0.68, 0.25], [0.75, 0.42], [0.86, 0.56], [0.98, 0.44], [0.98, 0.2]],
  [[0.34, 0.44], [0.54, 0.1], [0.54, -0.1], [0.38, -0.32], [0.05, -0.35], [-0.16, -0.5], [-0.38, -0.8], [-0.6, -0.84]],
];
/** The pallet bridge under the balance, bead-blasted steel. */
export const PALLETBRIDGE = smooth([[-1.45, -4.35], [-0.6, -4.05], [0.6, -3.85], [1.5, -3.85], [2.1, -4.15], [2.7, -4.9], [3.3, -5.9], [3.6, -7.1], [3.5, -8.2], [3.2, -9.1], [2.75, -9.5], [2.2, -9.3], [1.6, -8.6], [1.2, -7.4], [0.4, -6.1], [-0.6, -5.2], [-1.3, -4.75]], true, 4);
export const PALLETSCREW = { at: [2.55, -6.85], r: 0.5 };
