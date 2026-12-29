// The running gear in numbers: where its joints are and how it moves. Plain node can run it; the page, the bake and the checks all use this one.
// mm in the truck's own frame (dims.js); the driver's side (+z) is written down, the other side is its mirror image.
//
// [M] Ford's figures (2026 technical specifications): travel 13.0 in. in front, 14.0 in. behind. [R] read off photographs: how far a wheel hangs down
// off two side views of a Raptor in the air (213 to 223 mm in front, 239 to 259 mm behind, by the wheelbase); joints off wheel-off, lift and chassis
// photographs, good to about 20 mm. [E] estimated: spring rates, the weight's height.
import { WHEELBASE, TIRE } from './dims.js';
import * as K from '../rigid.js';

const IN = 25.4, X = WHEELBASE;
export const TRAVEL = { front: { all: 13 * IN, droop: 215, bump: 13 * IN - 215 }, rear: { all: 14 * IN, droop: 240, bump: 14 * IN - 240 } };
export const FRONT = {
  lower: [[-215, -88, 338], [165, -96, 342]], lowerBall: [-8, -150, 835],
  upper: [[-215, 388, 462], [75, 342, 462]], upperBall: [33, 395, 730],
  hub: [0, 0, TIRE.front], tieOut: [-150, 10, 858], tieIn: [-195, 24, 374],
  shaftOut: [0, 0, 806], shaftIn: [0, 12, 306], shockFoot: [-94, -112, 660], shockHead: [-96, 500, 520],
  bar: [290, -34, 486], barEnd: [84, 62, 545], linkFoot: [78, -84, 556],
};
export const REAR = {
  hub: [X, 0, TIRE.rear], lowerIn: [X - 860, -34, 545], lowerOut: [X - 70, -58, 500], upperIn: [X - 640, 118, 385], upperOut: [X - 58, 148, 285],
  track: [[X + 135, 95, 490], [X + 135, 42, -655]],
  shockFoot: [X - 112, -136, 700], shockHead: [X - 214, 418, 520], pinion: [X - 330, 26, 20], out: [X - 1290, 34, 20],
};
const { sub, far, go, about, unit, round, swing, aim, hang, times, turn, solve, STILL } = K;
const LOW = unit(sub(FRONT.lower[1], FRONT.lower[0])), UP = unit(sub(FRONT.upper[1], FRONT.upper[0])), PIN = far(FRONT.upperBall, FRONT.lowerBall), TIE = far(FRONT.tieOut, FRONT.tieIn), AXIS = [0, 0, 1];

/** One front corner of the driver's side. t: how far the hub stands above its place at ride height, against the frame; rack: how far the rack
 *  has moved towards this side. Returns each part's move by name. */
export function frontCorner(t = 0, rack = 0) {
  const F = FRONT, inner = [F.tieIn[0], F.tieIn[1], F.tieIn[2] + rack], u0 = sub(F.upperBall, F.lowerBall);
  const at = ([a, b, c]) => { const lower = round(F.lower[0], about(LOW, a)), upper = round(F.upper[0], about(UP, b)), P = go(lower, F.lowerBall), Q = go(upper, F.upperBall), u = sub(Q, P), R = times(about(unit(u), c), swing(u0, u)); return { lower, upper, P, Q, knuckle: { R, t: sub(P, turn(R, F.lowerBall)) } }; };
  const s = solve((x) => { const q = at(x), k = q.knuckle; return [far(q.P, q.Q) - PIN, far(go(k, F.tieOut), inner) - TIE, go(k, F.hub)[1] - t]; }, [-t / 500, -t / 268, rack / 150], [1e-5, 1e-5, 1e-5]), q = at(s.x), k = q.knuckle;
  const foot = go(q.lower, F.shockFoot), cv = go(k, F.shaftOut), length = far(F.shaftOut, F.shaftIn), dir = unit(sub(F.shaftIn, cv));
  // the inner joint slides in its cup, so the shaft keeps its length
  const cup = [F.shaftIn[0], F.shaftIn[1], F.shaftIn[2]], slid = (() => { const d = sub(cv, cup), e = Math.hypot(d[0], d[1]), z = Math.sqrt(length * length - e * e); return [cup[0], cup[1], cv[2] - z]; })(); void dir;
  const link = go(q.lower, F.linkFoot), arm = barArm(link);
  return { off: s.off, lower: q.lower, upper: q.upper, knuckle: k, tie: aim(F.tieIn, F.tieOut, inner, go(k, F.tieOut)), rack: { R: K.ONE, t: [0, 0, rack] }, shaft: aim(F.shaftIn, F.shaftOut, slid, cv), slide: slid[2] - cup[2],
    shockLow: aim(F.shockFoot, F.shockHead, foot, F.shockHead), shockTop: hang(F.shockFoot, F.shockHead, foot, F.shockHead), shock: far(foot, F.shockHead), bar: arm, link: aim(F.linkFoot, F.barEnd, link, go(arm, F.barEnd)), hub: go(k, F.hub), axle: turn(k.R, AXIS) };
}
/** The stabilizer bar's arm turns about the bar until the drop link, which keeps its length, fits between them. */
function barArm(foot) { const F = FRONT, L = far(F.linkFoot, F.barEnd), s = solve(([a]) => [far(go(round(F.bar, about(AXIS, a)), F.barEnd), foot) - L], [0], [1e-5]); return round(F.bar, about(AXIS, s.x[0])); }

const ROD = (a, b) => far(a, b), REARLINKS = ['lower', 'upper'].flatMap(n => [1, -1].map(s => { const f = (p) => (s < 0 ? K.flip(p) : p); return { name: n + (s < 0 ? '-' : '+'), frame: f(REAR[n + 'In']), axle: f(REAR[n + 'Out']) }; }));
const MID = [X, 0, 0];
/** The rear axle with its driver's wheel at height l and the other at r. Four links and the track bar hold it: one more than two motions leave room for,
 *  so on the truck the rubber in the links' ends gives a little when the axle rolls. Here the misfit is shared out so that it is least. */
export function rearAxle(l = 0, r = 0) {
  const h = (l + r) / 2, roll = Math.asin(Math.max(-0.9, Math.min(0.9, (r - l) / (2 * TIRE.rear)))), G = REAR.track;
  const at = ([x, z, yaw, pitch]) => { const R = times(times(about([0, 1, 0], yaw), about([1, 0, 0], roll)), about(AXIS, pitch)); return { R, t: sub([X + x, h, z], turn(R, MID)) }; };
  const s = solve((q) => { const m = at(q); return [...REARLINKS.map(L => far(go(m, L.axle), L.frame) - ROD(L.axle, L.frame)), 3 * (far(go(m, G[1]), G[0]) - far(G[0], G[1]))]; }, [0, 0, 0, 0], [1e-4, 1e-4, 1e-7, 1e-7]), axle = at(s.x), out = { axle, off: s.off, hubs: { '+': go(axle, REAR.hub), '-': go(axle, K.flip(REAR.hub)) }, across: turn(axle.R, AXIS) };
  for (const L of REARLINKS) out[L.name] = aim(L.frame, L.axle, L.frame, go(axle, L.axle)); out.track = aim(G[0], G[1], G[0], go(axle, G[1]));
  for (const k of ['+', '-']) { const f = k === '+' ? (p) => p : K.flip, foot = go(axle, f(REAR.shockFoot)), F = f(REAR.shockFoot), H = f(REAR.shockHead); out['shockLow' + k] = aim(F, H, foot, H); out['shockTop' + k] = hang(F, H, foot, H); out['shock' + k] = far(foot, H); }
  // the shaft: a tube that hangs from the transfer case and a stub from the axle that slides in it
  const p = go(axle, REAR.pinion); out.shaft = aim(REAR.out, REAR.pinion, REAR.out, p); out.stub = hang(REAR.out, REAR.pinion, REAR.out, p); out.slide = far(REAR.out, p) - far(REAR.out, REAR.pinion); return out;
}
/** Everything at once. pose: { fl, fr, rl, rr: hub heights against the frame; rack }. Names end in + on the driver's side, - on the other. */
export function movesOf({ fl = 0, fr = 0, rl = 0, rr = 0, rack = 0 } = {}) {
  const A = frontCorner(fl, rack), B = frontCorner(fr, -rack), R = rearAxle(rl, rr), out = {};
  for (const n of ['lower', 'upper', 'knuckle', 'tie', 'rack', 'shaft', 'shockLow', 'shockTop', 'bar', 'link']) { out['f-' + n + '+'] = A[n]; out['f-' + n + '-'] = K.flipped(B[n]); }
  for (const n of ['lower+', 'lower-', 'upper+', 'upper-', 'shockLow+', 'shockLow-', 'shockTop+', 'shockTop-']) out['r-' + n] = R[n];
  // the rubber stops over the axle give way once its pads come up to them
  for (const [k, f] of [['+', (p) => p], ['-', K.flip]]) out['r-stop' + k] = { R: K.ONE, t: [0, Math.max(0, go(R.axle, f([X + 6, 60, 566]))[1] - 151), 0] };
  out['r-axle'] = R.axle; out['r-track'] = R.track; out['r-shaft'] = R.shaft; out['r-stub'] = R.stub;
  return { parts: out, wheels: [A.knuckle, K.flipped(B.knuckle), R.axle, R.axle], shocks: [A.shock, B.shock, R['shock+'], R['shock-']], off: [A.off, B.off, R.off], still: STILL };
}
