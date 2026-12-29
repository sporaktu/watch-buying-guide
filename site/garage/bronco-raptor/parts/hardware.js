// What several add-ons share: bent straps, cut sheet, Baja Designs' square lamp, and the makers' marks, each drawn after its own photograph.
import { plate, sweep, bend, bolt, merge, roundBox } from '../../shapes.js';
import { solid } from '../../letters.js';
import { roundPoly, lathe } from '../../../watch3d/kit/geo.js';
import { box, circle, facing } from '../../bag.js';
import { fewer, detail } from '../../detail.js';
import { cup, flatWord } from './steel.js';

/** From a part's own axes (x to the right as seen, y up, z towards the eye) to a place on the truck's front, seen from in front. */
export const front = (x, y, z) => (g) => g.rotateY(-Math.PI / 2).translate(x, y, z);
/** A strap of flat steel, `w` wide and `t` thick, bent along a line; `up` is the way its width runs. */
export const strap = (P, w, t, { up = [0, 0, 1], r = 14, e = 1 } = {}) => sweep(roundPoly([[-t / 2, -w / 2, e], [t / 2, -w / 2, e], [t / 2, w / 2, e], [-t / 2, w / 2, e]], e, 2), bend(P, r, fewer(5, 2)), { up, smooth: 0.3 });
/** Any outline the right way round for `plate`. */
export const wound = (P) => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? [...P].reverse() : P; };
export const slot = (x, y, w, h, r = h / 2) => box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, r);
const place = (L, x, y, h) => L.map(P => wound(P).map(([a, b]) => [x + a * h, y + b * h, 0]));

/** DV8's name as it is cut through their sheet: one piece a letter. Height 1, its middle on 0. */
const DV8 = [[[0, 1], [0.62, 1], [0.78, 0.84], [0.78, 0.18], [0.60, 0], [0.16, 0], [0.16, 0.60], [0.36, 0.60], [0.36, 0.2], [0.53, 0.2], [0.58, 0.26], [0.58, 0.75], [0.53, 0.8], [0, 0.8]], [[0.88, 1], [1.09, 1], [1.26, 0.32], [1.43, 1], [1.64, 1], [1.38, 0], [1.14, 0]],
  [[1.72, 0.58], [1.72, 0.86], [1.86, 1], [2.38, 1], [2.52, 0.86], [2.52, 0.67], [2.32, 0.67], [2.32, 0.8], [1.92, 0.8], [1.92, 0.6], [2.38, 0.6], [2.52, 0.46], [2.52, 0.14], [2.38, 0], [1.86, 0], [1.72, 0.14], [1.72, 0.34], [1.92, 0.34], [1.92, 0.2], [2.32, 0.2], [2.32, 0.4], [1.86, 0.4]].map(([x, y]) => [4.24 - x, y])].map(P => P.map(([x, y]) => [x - 1.26, y - 0.5]));
export const dv8 = (x, y, h) => place(DV8, x, y, h);
/** Rough Country's RC, cut through: a slit parts each letter's head from its body. */
const RC = [[[0.12, 1], [1.02, 1], [1.10, 0.90], [1.05, 0.68], [0.03, 0.68]], [[0.01, 0.60], [1.03, 0.60], [0.96, 0.42], [0.80, 0.34], [0.94, 0], [0.62, 0], [0.50, 0.32], [0.24, 0.32], [0.16, 0], [-0.16, 0]], [[1.40, 1], [2.32, 1], [2.23, 0.68], [1.62, 0.68], [1.54, 0.32], [2.13, 0.32], [2.04, 0], [1.20, 0], [1.14, 0.10], [1.30, 0.86]]].map(P => P.map(([x, y]) => [x - 1.08, y - 0.5]));
export const rc = (x, y, h) => place(RC, x, y, h);
/** RTR's mark: two Rs back to back on the arms of a T, one line. Height 1, its middle on 0. */
export const rtr = (h, { rise = 1, sink = 0.3, weight = 0.12 } = {}) => solid([[[-0.93, 0.03], [-0.48, 0.42], [-0.82, 0.52], [-0.82, 0.97], [0.82, 0.97], [0.82, 0.52], [0.48, 0.42], [0.93, 0.03]], [[0, 0.95], [0, 0.03]]], { weight, rise, sink, soft: 0.85, place: (x, y, z, o) => { o[0] = x * h; o[1] = (y - 0.5) * h; o[2] = z; } });
/** Warn's badge: a red shield with a white edge, notched twice at its top. */
export function warn(w) {
  const S = (k) => wound([[-0.5, 0.29], [-0.30, 0.29], [-0.24, 0.20], [-0.18, 0.29], [0.18, 0.29], [0.24, 0.20], [0.30, 0.29], [0.5, 0.29], [0.36, -0.29], [-0.36, -0.29]]).map(([x, y]) => [x * w * k, y * w * k, 0]), o = { e: 0.2, corner: 0, n: 1 };
  return { white: [plate(S(1), 0.8, o), flatWord('WARN', w * 0.155, { weight: 0.27, wide: 0.86, gap: 0.34, rise: 1.9, sink: 0.4 })], red: [plate(S(0.93), 1.3, o)] };
}

const clover = (q, r) => { const b = Math.acos(q / r) * 180 / Math.PI, n = fewer(16, 7), out = []; for (const [x, y, a0] of [[1, 1, -90], [-1, 1, 0], [-1, -1, 90], [1, -1, 180]]) for (let i = 0; i <= n; i++) { const a = (a0 + b + (270 - 2 * b) * i / n) * Math.PI / 180; out.push([x * q + r * Math.cos(a), y * q + r * Math.sin(a), 0]); } return out; };
/** Baja Designs' XL lamp, 112.5 mm square and `deep` behind its face: four bowls in a clover-shaped window, the lower two ribbed, a screw in the
 *  middle of each side, the name on the bezel's top. */
export function xl(name = '80', deep = 88) {
  const a = 56.2, L = { satinblack: [], bowl: [], bulb: [], lens: [], clearprism: [], ringbolt: [], print: [], gloss: [], inner: [] }, q = 21.6, r = 22.8;
  L.satinblack.push(plate(box(-a, a, -a, a, 36), 13, { e: 3, corner: 34, n: 3, steps: fewer(7, 3), back: true, holes: [clover(q, r)] }).translate(0, 0, -11));
  L.satinblack.push(plate(box(-52, 52, -52, 52, 33), deep * 0.5, { e: 1.6, corner: 32, n: 2, steps: fewer(5, 2), back: true, holes: [clover(q, r + 0.7)] }).translate(0, 0, -deep * 0.5 - 10));
  if (detail.k > 0.4) for (let k = 0; k < fewer(5, 3); k++) L.satinblack.push(roundBox(76, 3.4, deep * 0.42, 1, 1).translate(0, -34 + k * 68 / (fewer(5, 3) - 1), -deep * 0.76)); L.satinblack.push(roundBox(60, 74, deep * 0.3, 6, 2).translate(0, 0, -deep * 0.62));
  L.inner.push(plate(circle(0, 0, 49, 32), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, -25));
  for (const x of [-q, q]) for (const y of [-q, q]) { L.bowl.push(cup(r - 1.2, y > 0 ? 22 : 14, 30).translate(x, y, -1)); L.bulb.push(plate(circle(0, 0, 4.6, fewer(10, 6)), 1.4, { e: 0.4, corner: 0, n: 1 }).translate(x, y, y > 0 ? -21 : -13)); }
  // the floodlight's ribs over the two lower bowls
  const ribs = fewer(7, 3); for (const x of [-q, q]) for (let k = 0; k < ribs; k++) { const d = (k - (ribs - 1) / 2) * 38 / ribs, h = Math.sqrt(Math.max(0, 20.5 ** 2 - d * d)); L.clearprism.push(plate(box(x + d - 13 / ribs, x + d + 13 / ribs, -q - h, -q + h, 0), 1.6, { e: 0.7, corner: 0, n: 1 }).translate(0, 0, -2.4)); }
  // the boss where the four bowls meet, with the maker's hexagon
  L.gloss.push(plate([[-12, 0, 2], [0, -12, 2], [12, 0, 2], [0, 12, 2]], 6, { e: 1.4, corner: 2, n: 2 }).translate(0, 0, -6)); { const hex = (k) => Array.from({ length: 6 }, (_, i) => [k * Math.cos((i + 0.5) * Math.PI / 3), k * Math.sin((i + 0.5) * Math.PI / 3), 0]); L.print.push(plate(hex(6), 0.5, { e: 0.15, corner: 0, n: 1, holes: [hex(4.9)] }).translate(0, 0, 0)); }
  L.lens.push(plate(clover(q, r - 0.4), 2.4, { e: 0.8, corner: 0, n: 1 }).translate(0, 0, -0.6));
  for (const [x, y] of [[0, 49.6], [0, -49.6], [49.6, 0], [-49.6, 0]]) L.ringbolt.push(bolt(3.7, 1.4, { sides: 14, socket: 1.7 }).translate(x, y, 1.8));
  if (detail.k > 0.4) L.print.push(flatWord('XL', 6.4, { lean: 0.3, weight: 0.2, wide: 1.2, rise: 0.3, sink: 0.1 }).translate(-16, 49, 2), flatWord(name, name.length > 2 ? 4.6 : 6, { lean: 0.26, weight: 0.24, wide: 1.15, gap: 0.26, rise: 0.3, sink: 0.1 }).translate(name.length > 2 ? 20 : 17, 49, 2));
  return L;
}
/** A hexagon bolt with its washer, standing on z = 0. */
export const hex = (r = 8) => merge([facing(lathe([[[r * 1.55, 0], [r * 1.5, 1.2], [r * 0.8, 1.4]]], { segs: fewer(18, 8) }), 0, 0), bolt(r, r * 0.7, { sides: 6 }).translate(0, 0, 1)]);
