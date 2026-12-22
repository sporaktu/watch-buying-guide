// The hands of the Serica 8315-2, from the dial up: the 24-hour hand (a thin stem with a white ring round a burnt orange
// disc), the broad-arrow hour hand, the long tapering minute hand, and the needle seconds hand with its lozenge tail and
// pierced hub. White lacquer with softened edges; cream lume lies in the hour and minute hands' frames.
// Millimetres. Every hand is drawn pointing at 12 (+Y) and turned about Z. Lengths and heights are dims.js's; the outlines
// between them were read here, at half brightness on the maker's front picture and off a macro of the hubs.
// The time comes from the Date given to tick(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge, xform, polyArea } from '../../kit/geo.js';
import { D, HANDS } from './dims.js';
import { cornerOutline, geometry, held, roundEdge, sweep } from './dial.js';

const BEAT = 8;                         // 28,800 beats an hour: eight steps of the seconds hand a second
const EDGE = 0.055, LIP = 0.025;        // rounding of a hand's outer edge, and of the frame's edge round the lume
const SUNK = 0.045, DOME = 0.065;       // the lume's edge lies this far down in the frame, and its middle rises by this much
const AIR = 0.1;

/** Mirror a right-hand edge, listed from the tail up: a closed anticlockwise outline. */
const mirrored = (right) => [...right, ...right.filter(p => Math.abs(p[0]) > 1e-6).reverse().map(p => [-p[0], ...p.slice(1)])];

/** A flat face at z inside an outline of [x, y, ...], with an optional opening. */
function face(outer, z, hole = null, up = true) {
  const v = p => new THREE.Vector2(p[0], p[1]), all = hole ? [...outer, ...hole] : outer, P = [], N = [], U = [], idx = [];
  for (const p of all) { P.push(p[0], p[1], z); N.push(0, 0, up ? 1 : -1); U.push(p[0], p[1]); }
  let area = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer.map(v), hole ? [hole.map(v)] : [])) {
    const A = all[a], B = all[b], C = all[c], twice = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    area += Math.abs(twice) / 2;
    if ((twice > 0) === up) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const want = polyArea(outer) - (hole ? polyArea(hole) : 0);
  if (Math.abs(area - want) > 0.01) faults.push(`hands: a face at z ${z.toFixed(2)} covers ${area.toFixed(2)} mm2, not ${want.toFixed(2)}`);
  return geometry(P, N, U, idx);
}
let faults = [];

/** A flat hand from z0 to z1 with softened edges; `opening` cuts a window in it and lays the lume there. */
function plate(outline, [z0, z1], { opening = null, edge = EDGE, dome = 0.17 } = {}) {
  const ring = cornerOutline(outline), body = [sweep(ring, [[0, z0, 1, 0], ...roundEdge(0, z1, edge)]), face(ring(0), z0, null, false)];
  if (!opening) return { body: [...body, face(ring(edge), z1)] };
  const hole = cornerOutline(opening), low = z1 - SUNK, rise = [];
  body.push(face(ring(edge), z1, hole(-LIP)));
  body.push(sweep(hole, [[-LIP, z1, 0, 1], [-LIP * 0.3, z1 - LIP * 0.3, -1, 1], [0, z1 - LIP, -1, 0], [0, low - 0.03, -1, 0]]));
  for (let i = 0; i <= 5; i++) { const u = 1 - i / 5; rise.push([-0.004 + (dome + 0.004) * i / 5, low + DOME * (1 - u * u), 2 * DOME * u / dome, 1]); }
  return { body, lume: [sweep(hole, rise), face(hole(dome), low + DOME)] };
}

/** A turned disc round (0, y), its upper edge rounded. */
const disc = (r, [z0, z1], { y = 0, r0 = 0, edge = EDGE, segs = 72 } = {}) => xform(lathe([
  [[r0, z0], [r, z0]], [[r, z0], ...roundEdge(0, z1, edge).map(([d, z]) => [r - d, z]), [r0, z1]],
], { segs }), { t: [0, y, 0] });

function hand(name, pieces) {
  const g = new THREE.Group();
  g.name = name;
  for (const [part, mat, list, cast] of pieces) {
    const m = new THREE.Mesh(merge(list), mat);
    m.name = `${name} ${part}`; m.castShadow = cast; m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/** A broad arrow on a neck that widens to a kite-shaped body, whose lower point is the tail. */
function hourHand(F, M) {
  const h = HANDS.hour, tip = h.tip + 0.08, side = 0.602, foot = -0.38;      // the rounding takes 0.08 off the point
  const barbX = (tip - h.barb) * side, neck = h.neckHalf + 0.01, widest = 1.44, tail = 1.64;
  const outline = mirrored([[0, -tail, 0.05], [widest, foot, 0.05], [neck, h.notch, 0.04], [barbX, h.barb, 0.05], [0, tip, 0.08]]);
  // The window runs parallel to the frame: offsets of the arrow's two sides and of its hollow underside.
  const under = (h.notch - h.barb) / (barbX - neck), mid = h.notch + under * neck + h.frame * Math.hypot(1, under), inX = h.frame * Math.hypot(1, side);
  const x = ((tip - mid) * side - inX) / (1 - under * side);
  const window = mirrored([[0, mid], [x, mid - under * x, 0.05], [0, tip - inX / side, 0.05]]);
  const p = plate(outline, D.hourZ, { opening: window, dome: 0.22 });
  return hand('hour hand', [['frame', F.lacquer, p.body, true], ['lume', M.lume, p.lume, false]]);
}

/** A long spear: widest at the centre, straight to a short point, with a pointed tail. */
function minuteHand(F, M) {
  const h = HANDS.minute, at = (y) => 0.945 - 0.0543 * y, neck = h.tip - 0.85, low = h.lume1 - 0.85, w = (y) => at(y) - h.frame;
  const outline = mirrored([[0, -h.tail - 0.05, 0.04], [at(0), 0.02, 0.05], [at(neck), neck, 0.12], [0, h.tip + 0.02, 0.03]]);
  const window = mirrored([[w(h.lume0), h.lume0, 0.05], [w(low), low, 0.3], [0, h.lume1, 0.06]]);
  const p = plate(outline, D.minuteZ, { opening: window, dome: 0.17 });
  return hand('minute hand', [['frame', F.lacquer, p.body, true], ['lume', M.lume, p.lume, false]]);
}

/** Points of a circle about the centre, from angle a to b in radians. */
const bend = (r, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const g = a + (b - a) * i / n; return [r * Math.cos(g), r * Math.sin(g)]; });

function secondsHand(F, M) {
  const h = HANDS.seconds, [z0, z1] = D.secondsZ, HUB = 0.645, near = 0.155, start = 0.2;     // half widths where needle and tail leave the hub
  const right = [[0, -h.tail, 0.03], [h.tailHalf, -h.tail + 0.29, 0.04], ...bend(HUB, -Math.acos(start / HUB), Math.acos(near / HUB)), [h.half + 0.008, h.tip, 0.03]];
  const p = plate(mirrored(right), D.secondsZ, { edge: 0.035 });
  // The collar the hand is pressed on by, and the pinhole in it.
  const cap = D.capTop, collar = lathe([[[0.31, z1 - 0.01], [0.3, z1 + 0.03], [0.3, cap - 0.05], [0.285, cap - 0.015], [0.25, cap]], [[0.25, cap], [0.17, cap]], [[0.17, cap], [0.135, cap - 0.03], [0.125, z1 - 0.06]]], { segs: 48 });
  const hole = lathe([[[0.14, z1 - 0.05], [0, z1 - 0.05]]], { segs: 24 });
  const pin = lathe([[[0.075, z1 - 0.06], [0.075, cap - 0.13], [0.05, cap - 0.11], [0, cap - 0.105]]], { segs: 24 });
  void z0;
  return hand('seconds hand', [['needle', F.lacquer, [...p.body, collar], true], ['pinhole', M.dark, [hole, pin], false]]);
}

function gmtHand(F) {
  const h = HANDS.gmt, [z0, z1] = D.gmtZ, HUB = 1.3, far = h.at - h.ring + 0.1;
  const stem = plate([[-h.half, 1.1], [h.half, 1.1], [h.half, far], [-h.half, far]], [z0 + 0.01, z1 - 0.02], { edge: 0.045 });
  const c = (h.ring + h.fill) / 2, half = (h.ring - h.fill) / 2, round = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; round.push([c + half * Math.cos(a), z1 - 0.06 + 0.06 * Math.sin(a)]); }
  const at = (g) => xform(g, { t: [0, h.at, 0] });
  const ring = at(lathe([[[h.fill, z0], [h.ring, z0]], [[h.ring, z0], ...round, [h.fill, z0]]], { segs: 96 }));
  const under = z1 - 0.065, fill = at(lathe([[[h.fill + 0.02, under], [h.fill * 0.6, under + 0.018], [h.fill * 0.3, under + 0.026], [0, under + 0.028]], [[0, z0 + 0.005], [h.fill + 0.02, z0 + 0.005]]], { segs: 96 }));
  const orange = held(F.orange.clone(), 'disc', { most: 0.06, lamps: 0.15, coat: true });      // no pale sheen at a slant
  return hand('24-hour hand', [['stem and ring', F.lacquer, [disc(HUB, D.gmtZ, { segs: 96 }), ...stem.body, ring], true], ['disc', orange, [fill], false]]);
}

export function buildHands({ M, F, report }) {
  faults = [];
  const group = new THREE.Group(), gmt = gmtHand(F), hour = hourHand(F, M), minute = minuteHand(F, M), seconds = secondsHand(F, M);
  // The pipes the hands sit on, standing still: dark, as the gaps between the hands are.
  const post = new THREE.Mesh(lathe([[[0.46, D.dialZ - 0.05], [0.46, D.secondsZ[0] + 0.03]]], { segs: 48 }), M.dark);
  post.name = 'hand post';
  group.add(gmt, hour, minute, seconds, post);

  // The stack, off the shapes themselves.
  let below = -Infinity, under = '';
  for (const h of [gmt, hour, minute, seconds]) {
    const box = new THREE.Box3().setFromObject(h);
    if (box.min.z - below < AIR - 1e-6) faults.push(`hands: the ${h.name} is only ${(box.min.z - below).toFixed(3)} above the ${under}`);
    below = box.max.z; under = h.name;
  }
  report?.warnings.push(...faults);

  const turn = (h, degrees) => { h.rotation.z = -degrees * DEG; };
  /** Local time on the hour, minute and seconds hands; UTC on the 24-hour hand, once round a day with 0 h at the top. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    const u = now.getUTCHours() + now.getUTCMinutes() / 60 + s / 3600;
    turn(seconds, Math.floor(s * BEAT + 1e-6) / BEAT * 6); turn(minute, m * 6); turn(hour, h * 30); turn(gmt, u * 15);
  }
  return { group, tick };
}
