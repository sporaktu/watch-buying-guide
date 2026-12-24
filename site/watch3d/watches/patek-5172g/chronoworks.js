// The stopwatch's works, every lever a part of its own on its own axis, moved by chrono.js as Patek's patents tell it (EP 2 241 945 the hammers,
// EP 2 251 747 clutch and blocker, EP 1 953 612 the minutes). Outlines are points read off the maker's straight picture at each part's height
// (tools/grid.py), in the frame of movement-data.js; what runs on unseen under a bridge is closed as simply as it can be [E].
//   upper pusher   the start lever along the crown side turns and its hook pulls the column wheel on by a tooth
//   running        a gap lets the clutch lever's beak in: its wheel drops into the stopwatch wheel, and the lever's horn takes the blocker off;
//                  a column carries the hammers' beak, both hammers off their hearts
//   stopped        a column lifts the clutch out, the blocker's shoe holds the stopwatch wheel; the hammers fall on their bolt and wait
//   lower pusher   draws the bolt: the hammers fall on the hearts and turn both hands home
//   each minute    the snail under the stopwatch wheel has lifted the gold rocker by a tooth's width and lets it drop
import * as THREE from '../../vendor/three.module.js';
import { lathe, TAU } from '../../kit/geo.js';
import { H, AXES, TEETH, CLUTCH_SWING } from './movement-data.js';
import { Bag, smooth, slab, note, circle, screw, pin, jewel, gear, arcPts, at, domed } from './movement-parts.js';
import { plate, centred } from '../../kit/finishes.js';
import { COLUMNS, COUNTER } from './chrono.js';

const DEG = Math.PI / 180;
const HAMMER = 0.14, BLOCK = -0.076, ROCKER = -0.07, START = -0.055, RESET = 0.14;   // how far each lever turns, radians [E]; the clutch: CLUTCH_SWING
const HEART = [0.5, 1.02];                                       // a heart's least and greatest radius [E], hidden under the bridges
const BEAKS = 152;                                               // where round the column wheel the clutch lever's beak stands [R], degrees
const hole = (c, r) => circle(c, r + 0.025, Math.max(24, Math.round(r * 64)));

export async function buildWorks({ S, frozen }) {
  const group = new THREE.Group(), still = new Bag();
  /** A lever or wheel turning about axis; fill gets its bag and a function that moves points read in the calibre's frame to the axis. */
  const turning = (name, axis, fill) => {
    const g = new THREE.Group(), bag = new Bag(), own = (l) => l.map((q) => [q[0] - axis[0], q[1] - axis[1], ...q.slice(2)]);
    g.name = name; g.position.set(axis[0], axis[1], 0); fill(bag, own, (c) => [c[0] - axis[0], c[1] - axis[1]]); bag.into(g, name); group.add(g); return g;
  };
  /** A cam's outline: radius r(turn 0..1) anticlockwise. */
  const cam = (r, n = 90) => Array.from({ length: n }, (_, i) => at(r(i / n), 360 * i / n));
  /** A heart whose low point looks in the direction deg. */
  const heart = (deg) => cam((t) => { let d = Math.abs(t * 360 - ((deg % 360) + 360) % 360); if (d > 180) d = 360 - d; return HEART[0] + (HEART[1] - HEART[0]) * d / 180; });

  // --- column wheel: ratchet, six columns, the black-polished cap with its screw in a polished cone
  const column = turning('column wheel', AXES.column, (bag) => {
    const teeth = 2 * COLUMNS, saw = []; for (let i = 0; i < teeth; i++) { const a = 360 * i / teeth + BEAKS; saw.push(at(2.3, a), at(2.26, a + 8), at(2.12, a + 19), at(1.96, a + 29)); }
    slab(bag, saw, { h: H.ratchet, bevel: 0.03, top: S.steel(95), edge: S.bevel });
    for (let i = 0; i < COLUMNS; i++) { const a = BEAKS + 60 * i; slab(bag, [...arcPts([0, 0], 2.14, a - 13, a + 13, 0.1), ...arcPts([0, 0], 1.25, a + 15, a - 15, 0.1)], { h: H.columns, bevel: 0.03, top: S.steel(95), edge: S.bevel }); }
    bag.add(S.mirror, lathe([[[1.1, H.ratchet[1]], [1.1, H.cap[0]]]], { segs: 40 }));
    const c = plate(circle([0, 0], 2.23, 128), { holes: [circle([0, 0], 0.96, 64)], z0: H.cap[0], z1: H.cap[1], bevel: 0.07, holeBevel: 0.01, steps: 4 }); note(bag, circle([0, 0], 2.23, 72), H.cap); bag.add(S.cap, domed(c.top, [0, 0], 2.23, 0.2)).add(S.bevel, c.edge);
    bag.add(S.bevel, lathe([[[0.96, H.cap[1]], [0.72, H.cap[1] - 0.14], [0.7, H.cap[1] - 0.16]]], { segs: 64 }));
    screw(bag, S, [0, 0], 0.68, H.cap[1] - 0.01, -29, { deep: 0.2, slot: 0.24 });
  });

  // --- the stopwatch wheel with its snail below and its heart above
  const snail = [2.02, 2.52], feelAt = 30;                                          // radii [E]; the direction the feeler touches it from
  const stop = turning('stopwatch wheel', AXES.centre, (bag) => {
    const T = TEETH.stop, w = [[54, 21], [126, 23], [198, 21], [262, 24]].map(([a, b]) => { const r0 = 1.72, r1 = 2.55; return [...arcPts([0, 0], r1, a - b + 4, a + b - 4, 0.18), ...arcPts([0, 0], r0, a + b - 1, a - b + 1, 0.18)]; }), t = [], p = 360 / T.n;
    for (let i = 0; i < T.n; i++) t.push(at(T.r - T.deep, i * p - 0.36 * p), at(T.r, i * p - 0.07 * p), at(T.r, i * p + 0.07 * p), at(T.r - T.deep, i * p + 0.36 * p));
    const g = plate(t, { holes: w, z0: H.wheels[0], z1: H.wheels[1], bevel: 0, holeBevel: 0.035, steps: 2 }); note(bag, circle([0, 0], T.r, 90), H.wheels, w);
    bag.add(S.gilt, centred(g.top, [0, 0])).add(S.giltEdge, g.edge);
    slab(bag, cam((k) => snail[0] + (snail[1] - snail[0]) * ((((feelAt / 360 - k) % 1) + 1) % 1), 120), { h: H.snail, bevel: 0.03, holes: [120, 175, 215, 262].map((a) => circle(at(1.62, a), 0.2, 20)), holeBevel: 0.03, top: S.cream, edge: S.bevel });
    slab(bag, heart(0), { h: H.hearts, bevel: 0.03, top: S.mirror, edge: S.bevel }); bag.add(S.mirror, lathe([[[0.2, 3.7], [0.2, H.bridges[0] + 0.1]]], { segs: 20 }));
  });

  // --- the clutch lever, grained steel, its beak on the column wheel; it carries its wheel and turns about the fourth wheel's axis
  const fourth = AXES.fourth, C = H.clutch;
  const clutchScrew = [-9.89, 3.58], clutchPins = [[-9.99, 5.95], [-9.72, 2.62]];
  const clutch = turning('clutch lever', fourth, (bag, own, to) => {
    const out = [[-2.4, 9.97, 1], [-3.42, 10.45], [-4.11, 10.76], [-5.03, 10.99], [-5.95, 11.05], [-6.88, 10.99], [-7.65, 10.8], [-8.49, 10.38], [-9.26, 9.8], [-9.95, 9.11], [-10.34, 8.42], [-10.57, 7.72], [-10.65, 7.03], [-10.57, 6.42], [-10.42, 5.72], [-10.22, 5.11], [-10.22, 4.84],
      [-10.45, 4.49], [-10.76, 4.11], [-10.95, 3.65], [-10.95, 3.18], [-10.8, 2.72], [-10.42, 2.34], [-9.95, 2.15], [-9.49, 2.09], [-9.11, 2.15], [-8.57, 2.38], [-7.95, 2.48], [-7.18, 2.38], [-6.49, 2.07], [-5.88, 1.61], [-5.45, 1.07], [-5.25, 0.42], [-5.26, -0.2], [-5.49, -0.74], [-5.92, -1.16], [-6.49, -1.35], [-7.03, -1.35], [-7.57, -1.2], [-8.03, -0.89], [-8.38, -0.51], [-8.57, -0.2, 1],
      [-8.53, -0.66], [-8.38, -1.2], [-8.35, -1.66], [-8.75, -2.1], [-9.02, -2.8], [-8.95, -3.5], [-8.5, -4.05], [-7.76, -4.3], [-7.0, -4.05], [-6.55, -3.45], [-6.35, -2.9], [-5.65, -2.24], [-5.03, -1.78], [-4.57, -1.2], [-4.26, -0.43], [-4.18, 0.34], [-4.3, 1.03], [-4.53, 1.61], [-4.88, 2.15], [-4.99, 2.42], [-4.95, 2.8], [-4.65, 3.34], [-4.18, 3.72], [-3.65, 3.99], [-3.11, 4.11], [-2.72, 4.34], [-1.88, 4.53, 1],
      [-2.34, 4.76], [-2.88, 4.84], [-3.42, 4.82], [-4.03, 4.65], [-4.65, 4.45], [-5.26, 4.28], [-5.95, 4.22], [-6.65, 4.15], [-7.26, 4.18], [-7.95, 4.42], [-8.57, 4.84], [-9.11, 5.42], [-9.45, 6.03], [-9.61, 6.65], [-9.65, 7.26], [-9.53, 7.95], [-9.26, 8.57], [-8.8, 9.11], [-8.18, 9.65], [-7.49, 10.07], [-6.8, 10.3], [-6.03, 10.38], [-5.26, 10.3], [-4.49, 10.11], [-3.8, 9.84], [-3.18, 9.45], [-2.74, 9.07, 1]];
    slab(bag, smooth(own(out), 0.14), { holes: [hole(to(clutchScrew), 0.5), ...clutchPins.map((p) => hole(to(p), 0.17)), hole(to(AXES.clutch), 0.7)], h: C, bevel: 0.1, holeBevel: 0.06, top: S.steel(95), edge: S.bevel });
    slab(bag, own([[-2.6, 9.9], [-2.38, 9.86], [-1.9, 9.52], [-2.08, 9.2], [-2.7, 9.1]]), { h: [C[0] - 0.1, C[1] - 0.06], bevel: 0.03, top: S.blast, edge: S.bevel });     // the beak itself, a step lower
    screw(bag, S, to(clutchScrew), 0.5, C[1] + 0.04, -15, { deep: 0.2 }); for (const p of clutchPins) pin(bag, S, to(p), 0.17, C[1]); jewel(bag, S, to(AXES.clutch), 0.46, C[1] - 0.01, { chaton: 0.23 });
  });
  const idler = new THREE.Group();
  { const T = TEETH.clutch, bag = new Bag(); gear(bag, S, { r: T.r, teeth: T.n, depth: T.deep, rim: 0.42, hub: 0.55, spokes: 5, spokeW: 0.42, z0: H.wheels[0], z1: H.wheels[1], bevel: 0.03, phase: 34 * DEG }); idler.position.set(AXES.clutch[0] - fourth[0], AXES.clutch[1] - fourth[1], 0); bag.into(idler, 'clutch wheel'); clutch.add(idler); }

  // --- the blocker: one arm under the clutch lever's horn, the other round the stopwatch wheel with the shoe at its end
  const K = [4.38, 4.6], pivot = [2.45, 5.0], eccentric = [-1.96, 3.66];
  const blocker = turning('blocking lever', pivot, (bag, own, to) => {
    slab(bag, smooth(own([[-2.42, 3.42], [-2.1, 3.12], [-1.7, 3.05], [-1.44, 3.25], [-1.04, 3.7], [-0.44, 4.16], [0.16, 4.56], [0.7, 4.66], [1.25, 4.4], [1.6, 3.95], [1.74, 3.45], [1.95, 3.03], [2.47, 2.79], [2.95, 2.42], [3.37, 1.95], [3.68, 1.42], [3.84, 0.95], [3.82, 0.47], [3.68, 0.34, 1], [3.66, -0.32], [3.63, -0.87, 1], [3.84, -0.87], [4.03, -0.58], [4.1, -0.05], [4.13, 0.63], [4.03, 1.26], [3.79, 1.89], [3.42, 2.47], [2.95, 2.95], [2.47, 3.37], [2.32, 3.68], [2.37, 3.95], [2.68, 4.26], [3.05, 4.58], [3.21, 5.0], [3.12, 5.42], [2.85, 5.72], [2.45, 5.82], [1.95, 5.68], [1.45, 5.3], [1.05, 5.56], [0.58, 5.72, 1], [-0.04, 5.03], [-0.44, 4.76], [-0.97, 4.5], [-1.57, 4.25], [-2.08, 4.12], [-2.42, 3.8]]), 0.1),
      { holes: [hole(to(eccentric), 0.34), hole(pivot.map(() => 0), 0.52), hole(to([0.84, 5.28]), 0.17)], h: K, bevel: 0.055, holeBevel: 0.02, top: S.steel(113), edge: S.bevel });
    screw(bag, S, to(eccentric), 0.34, C[1] - 0.06, 22, { deep: 0.4 }); pin(bag, S, to([0.84, 5.28]), 0.17, K[1]);
    bag.add(S.rose, lathe([[[0.52, K[0]], [0.52, K[1] - 0.03], [0.48, K[1] + 0.02], [0.4, K[1] + 0.02], [0.34, K[1] - 0.02], [0.33, K[1] - 0.12]]], { segs: 40 })); screw(bag, S, [0, 0], 0.32, K[1] - 0.03, 84, { deep: 0.2 });
  });

  // --- the hammers: the seconds' above, the minutes' below it, one axis under the big ruby
  const M = [4.44, 4.6], arm = [4.48, 4.84];
  const hammers = turning('hammers', AXES.hammer, (bag, own, to) => {
    const beak = [[2.02, 6.4], [1.55, 6.42], [1.2, 6.9], [0.93, 6.98], [0.88, 6.7], [1.05, 6.25]];
    slab(bag, smooth(own([[2.12, 9.5], [2.24, 8.9], [2.26, 8.4], [2.24, 7.82], [2.39, 7.49], [2.39, 7.16], [2.22, 6.77], ...beak, [0.56, 6.07], [0.2, 6.08, 1], [0.61, 5.7], [1.05, 5.45], [1.4, 5.24], [1.42, 4.95], [1.24, 4.37], [1.1, 3.79], [1.0, 3.16], [0.89, 2.58], [0.72, 2.05], [0.56, 1.5], [0.5, 1.0], [0.5, 0.55, 1], [0.5, -0.5, 1], [0.78, -0.56], [1.02, -0.3], [1.05, 0.5], [1.03, 1.34], [1.13, 1.79], [1.26, 2.21], [1.5, 2.58], [1.57, 3.05], [1.68, 3.58], [1.95, 4.26], [2.21, 4.79], [2.58, 5.37], [2.95, 5.89], [3.06, 5.99], [3.44, 6.43], [3.89, 6.77], [4.44, 7.16], [5.0, 7.43], [5.19, 7.49, 1], [5.06, 7.74], [4.9, 7.98], [4.53, 8.16], [4.22, 8.1], [3.94, 8.13], [3.72, 8.32], [3.56, 8.6], [3.56, 8.88], [3.72, 9.12], [3.95, 9.45], [4.02, 9.95], [3.78, 10.55], [3.04, 10.88], [2.35, 10.6], [2.06, 10.0]]), 0.12),
      { holes: [hole(to([2.97, 6.99]), 0.46)], h: H.hammers, bevel: 0.09, holeBevel: 0.02, top: S.steel(95), edge: S.bevel });
    screw(bag, S, to([2.97, 6.99]), 0.46, H.hammers[1] + 0.02, 80, { deep: 0.18 }); bag.add(S.mirror, lathe([[[0, 5.0], [0.18, 5.0], [0.23, 4.95], [0.23, 4.5]].reverse()], { segs: 28 }).translate(...to([4.63, 7.78]), 0));
    slab(bag, smooth(own([[2.2, 9.7], [2.5, 8.2], [2.9, 6.6], [3.25, 5.88, 1], [3.92, 6.49, 1], [3.6, 8.2], [3.9, 9.7], [3.04, 10.7]])), { h: M, bevel: 0.03, top: S.steel(95), edge: S.bevel });
    // the minutes' arm, whose face falls on the counter's heart from above, and the satin hook that the bolt holds
    slab(bag, smooth(own([[3.25, 5.88, 1], [3.92, 6.49, 1], [4.11, 6.1], [4.61, 5.66], [5.28, 5.18], [6.0, 4.82], [6.67, 4.52], [6.89, 4.27], [7.22, 3.71], [7.62, 3.22], [8.2, 2.95], [8.7, 2.6], [8.72, 2.29, 1], [7.5, 2.29, 1], [7.06, 2.99], [6.67, 3.6], [6.39, 3.93], [5.89, 4.13], [5.33, 4.43], [4.72, 4.82], [4.11, 5.27], [3.56, 5.66]])), { h: arm, bevel: 0.08, top: S.steel(113), edge: S.bevel });
    slab(bag, smooth(own([[5.72, 5.54, 1], [7.17, 5.93, 1], [6.83, 5.49], [6.61, 5.04], [6.64, 4.77], [6.94, 4.64], [7.5, 4.64], [8.11, 4.71, 1], [8.22, 4.16, 1], [7.67, 4.1], [7.33, 3.99], [7.17, 3.71, 1], [6.8, 4.25], [6.5, 4.5], [6.06, 4.77], [6.19, 5.04], [6.17, 5.27], [5.94, 5.43]]), 0.1), { h: [4.5, 4.78], bevel: 0.02, top: S.blast, edge: S.bevel });
  });
  // the bolt that holds them, drawn down by the lower pusher
  const bolt = turning('bolt', [7.01, 6.2], (bag) => { bag.add(S.mirror, lathe([[[0.17, 3.5], [0.17, 4.72], [0.13, 4.78], [0, 4.79]]], { segs: 24 })).add(S.steel(95), lathe([[[0.38, 3.45], [0.38, 3.78], [0.34, 3.82], [0.17, 3.82]]], { segs: 28 })); });

  // --- the minute counter: the saw-toothed wheel with its heart, the gold rocker that feeds it, its jumper
  const counter = turning('minute counter', AXES.minute, (bag) => {
    const T = TEETH.counter, p = 360 / T.n, saw = []; for (let i = 0; i < T.n; i++) { const a = i * p; saw.push(at(T.r - T.deep, a), at(T.r, a + 0.72 * p), at(T.r - 0.02, a + 0.8 * p), at(T.r - T.deep, a + 0.93 * p)); }
    const g = plate(saw, { z0: H.counter[0], z1: H.counter[1], bevel: 0, steps: 2 }); note(bag, circle([0, 0], T.r, 72), H.counter); bag.add(S.cream, centred(g.top, [0, 0])).add(S.bevel, g.edge);
    slab(bag, heart(90), { h: [arm[0], arm[1]], bevel: 0.03, top: S.mirror, edge: S.bevel }); bag.add(S.mirror, lathe([[[0.2, 3.7], [0.2, H.bridges[0] + 0.1]]], { segs: 20 }));
  });
  const R = [4.06, 4.3];
  const rocker = turning('minute rocker', AXES.mid, (bag, own, to) => {
    slab(bag, smooth(own([[3.45, 4.55], [3.6, 4.62], [4.0, 4.26], [4.32, 4.15], [4.74, 4.21], [5.05, 4.55, 1], [5.95, 4.1, 1], [5.68, 3.79], [5.47, 3.32], [5.26, 2.89], [5.13, 2.42], [5.03, 1.89], [5.03, 1.26], [5.18, 0.68], [5.58, 0.11], [6.05, -0.58], [6.53, -1.47], [7.0, -2.6], [7.5, -3.3], [7.4, -3.95], [6.85, -4.0], [6.6, -3.4], [6.47, -1.89], [5.95, -0.95], [5.47, -0.21], [5.05, 0.26], [4.63, 0.53], [4.1, 0.7], [3.6, 0.72], [2.32, 1.18, 1], [2.36, 1.42, 1], [3.6, 1.3], [4.1, 1.24], [4.53, 0.88], [4.74, 0.86], [4.84, 1.05], [4.84, 1.79], [4.68, 2.11], [4.47, 2.11], [4.25, 1.72], [4.02, 1.42], [3.9, 1.62], [4.21, 2.21], [4.24, 2.89], [4.05, 3.42], [3.68, 4.05]]), 0.1), { h: R, bevel: 0.05, top: S.roseSteel, edge: S.rose });
    { const c = to([4.82, 3.55]), g = plate(circle([0, 0], 0.59, 48), { z0: 4.2, z1: 4.37, bevel: 0.04, steps: 3 }); for (const x of [domed(g.top, [0, 0], 0.59, 0.2), g.edge]) { x.translate(c[0], c[1], 0); bag.add(S.cap, x); } }
  });
  slab(still, smooth([[4.18, 0.34], [4.62, -0.03], [5.26, -0.78], [5.8, -1.66], [6.26, -2.6], [6.6, -3.3], [6.45, -3.4], [6.12, -2.75], [5.75, -1.95], [5.3, -1.2], [4.75, -0.45], [4.12, 0.12]]), { h: [3.75, 4.0], bevel: 0.04, top: S.roseSteel, edge: S.rose });     // the blade spring below it
  { const l = [[3.42, 4.2], [3.95, 3.1], [4.35, 2.1], [4.75, 1.15], [5.15, 0.1], [5.55, -1.1], [6.0, -2.3], [6.5, -3.5]], w = 0.03; slab(still, smooth([...l.map((q) => [q[0] - w, q[1] - w * 0.4]), ...l.slice().reverse().map((q) => [q[0] + w, q[1] + w * 0.4])]), { h: [4.31, 4.35], bevel: 0.008, top: S.steel(113), edge: S.steel(113) }); }     // and the wire
  const jump = [10.95, 1.55];
  slab(still, smooth([[8.17, 4.68], [8.56, 4.93], [9.17, 4.88], [10.0, 4.43], [10.65, 3.6], [11.45, 2.4], [11.6, 1.6], [11.45, 0.7], [11.2, -0.2], [10.6, -0.6], [9.9, -0.4], [9.6, 0.3], [9.8, 1.0], [10.1, 1.6], [9.9, 2.3], [9.35, 2.95], [8.8, 3.4], [8.2, 3.6]]), { h: [3.5, 4.12], bevel: 0.09, holes: [hole([8.92, 4.3], 0.46), hole([9.83, 3.5], 0.26), hole([10.53, 0.31], 0.48)], holeBevel: 0.04, top: S.steel(113), edge: S.bevel });
  screw(still, S, [8.92, 4.3], 0.46, 4.16, 72); screw(still, S, [10.53, 0.31], 0.48, 4.16, 5); still.add(S.dark, new THREE.CircleGeometry(0.28, 24).translate(9.83, 3.5, 3.7));
  const jumper = turning('counter jumper', jump, (bag, own) => {
    slab(bag, smooth(own([[9.95, 2.95, 1], [10.05, 3.2], [10.44, 3.08], [10.8, 2.8], [11.19, 2.5], [11.3, 2.05], [11.45, 1.6], [11.2, 1.1], [10.7, 1.1], [10.42, 1.55], [10.44, 1.95], [10.42, 2.3], [10.3, 2.6], [10.12, 2.75]]), 0.1), { h: [4.2, 4.42], bevel: 0.04, holes: [hole([0, 0], 0.38)], holeBevel: 0.02, top: S.blast, edge: S.bevel });
    bag.add(S.rose, lathe([[[0, 4.46], [0.34, 4.46], [0.39, 4.42], [0.39, 4.2]].reverse()], { segs: 36 }));
  });

  // --- springs and their feet
  slab(still, smooth([[10.4, -0.81, 1], [10.94, -0.31], [11.25, 0.25], [11.4, 0.72], [11.72, 1.13], [11.8, 1.62], [12.3, 1.62], [12.34, 1.2], [12.26, 0.25], [12.19, -0.69], [12.0, -1.75], [11.97, -2.1], [12.06, -2.5], [12.06, -3.0], [11.88, -4.0, 1], [11.66, -3.8], [11.2, -2.75]]), { h: arm, bevel: 0.09, holes: [hole([11.36, -0.9], 0.5), hole([11.73, 0.62], 0.17), hole([11.5, -2.1], 0.17)], holeBevel: 0.03, top: S.steel(113), edge: S.bevel });
  slab(still, smooth([[10.95, -0.9], [11.5, 0.5], [12.05, 0.4], [11.95, -1.6], [11.85, -3.3], [11.4, -2.5]]), { h: [H.low[1], arm[0] + 0.02], bevel: 0, top: S.bevel, edge: S.bevel });
  screw(still, S, [11.36, -0.9], 0.5, arm[1] + 0.04, -45, { deep: 0.25 }); pin(still, S, [11.73, 0.62], 0.17, arm[1]); pin(still, S, [11.5, -2.1], 0.17, arm[1]);
  const root = [12.05, 1.5];
  const hammerSpring = turning('hammer spring', root, (bag, own) => slab(bag, smooth(own([[4.62, 8.16, 1], [5.56, 8.13], [6.56, 7.79], [7.72, 7.43], [8.67, 6.93], [9.78, 6.21], [10.56, 5.43], [11.1, 4.85], [11.76, 3.87], [12.27, 2.64], [12.32, 1.62], [12.2, 1.3], [11.92, 1.3], [11.86, 1.93], [11.81, 2.85], [11.4, 3.77], [10.84, 4.69], [10.39, 4.99], [9.67, 5.77], [8.89, 6.32], [8.06, 6.77], [7.0, 7.21], [6.0, 7.54], [5.2, 7.76], [4.92, 7.98]])), { h: [arm[0] + 0.02, arm[1] - 0.02], bevel: 0.05, top: S.steel(113), edge: S.bevel }));
  slab(still, smooth([[6.55, 9.4], [6.8, 9.3], [7.8, 8.35], [8.9, 7.45], [10.0, 6.15], [11.0, 4.6], [11.62, 2.9], [11.62, 2.0], [11.48, 2.0], [11.42, 2.8], [10.75, 4.5], [9.8, 5.98], [8.72, 7.28], [7.65, 8.2], [6.6, 9.1]]), { h: [4.0, 4.4], bevel: 0.04, top: S.steel(113), edge: S.bevel });                        // the second hammer spring, lower
  // the clutch's spring and its foot
  slab(still, smooth([[-14.13, 1.2, 1], [-13.67, 0.66], [-12.95, -0.01], [-12.13, -0.57], [-11.2, -0.98], [-10.38, -1.24], [-9.95, -1.27], [-9.72, -1.04], [-9.72, -0.78], [-9.5, -0.68], [-9.32, -0.8], [-8.78, -1.48, 1], [-9.26, -2.2], [-9.54, -2.76, 1], [-10.13, -2.81], [-11, -2.66], [-11.92, -2.38], [-12.79, -1.97], [-13.56, -1.52], [-14.12, -1.15, 1]]), { h: [4.62, 4.86], bevel: 0.08, holes: [hole([-13.46, -0.6], 0.2), hole([-10.06, -2.11], 0.2), hole([-11.96, -1.5], 0.5)], holeBevel: 0.09, top: S.steel(95), edge: S.bevel });
  slab(still, smooth([[-14.0, 0.8, 1], [-12.95, -0.25], [-11.5, -1.0], [-11.5, -2.3], [-12.79, -1.8], [-14.0, -1.0, 1]]), { h: [H.deck, 4.64], bevel: 0, top: S.bevel, edge: S.bevel });
  pin(still, S, [-13.46, -0.6], 0.2, 4.86); pin(still, S, [-10.06, -2.11], 0.2, 4.86); screw(still, S, [-11.96, -1.5], 0.5, 4.88, -40, { deep: 0.2 });
  const foot = [-9.6, -0.75];
  const clutchSpring = turning('clutch spring', foot, (bag, own) => slab(bag, smooth(own([[-9.72, -0.98], [-9.78, -0.52], [-10.23, 0.09], [-10.9, 1.12], [-11.41, 2.4], [-11.64, 3.84], [-11.6, 4.98], [-11.42, 6.11], [-11.12, 7.03], [-10.8, 7.95], [-10.62, 8.86, 1], [-10.68, 7.95], [-10.86, 7.03], [-11.2, 6.11], [-11.42, 4.86], [-11.45, 3.84], [-11.24, 2.4], [-10.74, 1.17], [-9.87, -0.11], [-9.4, -0.72]])), { h: [4.62, 4.84], bevel: 0.03, top: S.steel(95), edge: S.bevel }));
  // the blocker's spring on its three-cornered foot
  const bar = [-6.57, 7.42], bend = [-4.95, 6.5];
  slab(still, smooth([[-7.57, 8.68, 1], [-6.88, 9.1, 1], [-5.95, 8.18], [-5.03, 7.15], [-4.99, 6.72], [-4.75, 6.45], [-4.95, 6.22], [-5.72, 6.32], [-6.18, 6.49], [-6.88, 6.57], [-7.34, 6.88], [-7.45, 7.34], [-7.38, 7.8], [-7.4, 8.34]]), { h: [H.low[1], 3.95], bevel: 0.09, holes: [hole(bar, 0.5), hole([-6.9, 8.44], 0.2), hole([-5.6, 6.88], 0.2)], holeBevel: 0.06, top: S.steel(17), edge: S.bevel });
  screw(still, S, bar, 0.5, 3.99, 22); pin(still, S, [-6.9, 8.44], 0.2, 3.95); pin(still, S, [-5.6, 6.88], 0.2, 3.95);
  const blockSpring = turning('blocker spring', bend, (bag, own) => slab(bag, smooth(own([[-5.1, 6.4], [-4.7, 6.62], [-4.4, 6.38], [-2.6, 6.0], [-1.0, 5.6], [-0.1, 5.36], [0.0, 5.18, 1], [-1.0, 5.36], [-2.6, 5.72], [-4.5, 6.12], [-4.95, 6.22]])), { h: [3.75, 4.32], bevel: 0.03, top: S.steel(17), edge: S.bevel }));
  // the clutch lever's stop, half hidden under it
  slab(still, smooth([[-9.6, 8.2], [-9.1, 8.1], [-8.75, 7.6], [-8.75, 7.1], [-8.62, 6.6], [-8.3, 6.05, 1], [-9.05, 5.35, 1], [-9.6, 5.9], [-10.1, 6.6], [-10.2, 7.6]]), { h: [H.low[1], 4.05], bevel: 0.08, holes: [hole([-9.18, 6.12], 0.2)], holeBevel: 0.05, top: S.steel(17), edge: S.bevel }); pin(still, S, [-9.18, 6.12], 0.2, 4.05);

  // --- round the column wheel: the start lever's hook, the ratchet's jumper with its long spring, the bracket under the bridge
  const hook = turning('start hook', AXES.column, (bag, own) => slab(bag, smooth(own([[-3.45, 11.05], [-3.25, 11.4], [-2.85, 11.52], [-2.6, 11.35], [-2.2, 11.28], [-1.6, 11.42], [-1.2, 11.85], [-0.7, 12.6], [0.8, 12.4], [1.5, 11.5], [1.05, 11.0], [0.8, 10.72], [0, 10.72], [-0.6, 10.68], [-1.2, 10.45], [-1.9, 10.05], [-2.5, 9.95], [-3.1, 10.35]])), { h: [H.ratchet[0], H.ratchet[1] - 0.02], bevel: 0.04, top: S.blast, edge: S.bevel }));
  slab(still, smooth([[-0.8, 12.85], [-1.0, 12.5], [-1.05, 12.15], [-0.9, 11.9], [-0.6, 11.76], [-0.3, 11.7], [1.15, 11.72, 1], [1.6, 12.4], [0.2, 13.2]]), { h: [3.95, 4.26], bevel: 0.07, holes: [hole([-0.32, 12.32], 0.2)], holeBevel: 0.05, top: S.steel(113), edge: S.bevel }); pin(still, S, [-0.32, 12.32], 0.2, 4.26);
  slab(still, smooth([[-11.5, 8.0, 1], [-10.9, 8.9], [-9.6, 10.0], [-8.3, 10.7], [-6.8, 11.0], [-5.2, 11.03], [-3.3, 10.95], [-1.6, 11.02], [-0.48, 11.0, 1], [-0.42, 10.76, 1], [-1.1, 10.72], [-2.5, 10.45], [-4.5, 10.5], [-6, 10.45], [-7.6, 10.1], [-9, 9.3], [-10.2, 8.1], [-10.9, 7.2, 1]]), { h: [3.95, 4.35], bevel: 0.05, top: S.steel(17), edge: S.bevel });
  slab(still, smooth([[-7.9, 11.0], [-5.8, 11.22], [-3.34, 11.57], [-1.9, 11.88], [-1.7, 11.76], [-1.82, 11.6], [-3.3, 11.3], [-5.8, 10.95], [-7.6, 10.75]]), { h: [3.2, 3.6], bevel: 0.05, top: S.steel(17), edge: S.bevel });
  slab(still, smooth([[-3.2, 9.5], [-3.05, 8.6], [-3.02, 8.15], [-2.85, 7.5], [-2.6, 6.9], [-2.3, 6.4], [-2.05, 6.15], [-1.85, 6.25], [-1.74, 6.72], [-2.02, 7.1], [-2.37, 7.7], [-2.46, 8.2], [-2.43, 8.9], [-2.25, 9.4]]), { h: [3.2, 3.75], bevel: 0.07, top: S.steel(95), edge: S.bevel });
  slab(still, circle([2.2, 7.16], 0.52, 36), { h: [H.deck, 2.8], bevel: 0.08, top: S.steel(95), edge: S.bevel, holes: [hole([2.2, 7.16], 0.36)], holeBevel: 0.04 }); jewel(still, S, [2.2, 7.16], 0.36, 2.78);

  // --- the pushers' two levers along the crown side
  const startAxis = [12.68, 3.2], L = [3.72, 4.1];
  const stud = (bag, c, h) => bag.add(S.mirror, lathe([[[0, h - 0.06], [0.1, h], [0.3, h - 0.02], [0.36, h - 0.07], [0.42, h - 0.07], [0.46, h - 0.01], [0.6, h - 0.01], [0.64, h - 0.05], [0.64, h - 0.6]].reverse()], { segs: 44 }).translate(c[0], c[1], 0));
  const start = turning('start lever', startAxis, (bag, own, to) => {
    slab(bag, smooth(own([[6.7, 9.95], [7.11, 9.54], [7.78, 9.1], [8.67, 8.27], [9.44, 7.43], [10.17, 6.27], [10.84, 5.4], [11.45, 4.1], [11.72, 3.1], [12.0, 2.2], [12.37, 1.2], [12.68, 0.1], [12.63, -1.13], [12.47, -1.84], [12.58, -2.46], [12.68, -3.17], [12.45, -4.6], [12.32, -5.0], [12.07, -5.62], [12.17, -6.3], [12.68, -6.66], [13.3, -6.5], [13.5, -5.9], [13.34, -5.2], [13.4, -4.7], [13.54, -3.78], [13.75, -2.46], [13.96, -1.43], [13.95, 0.2], [13.75, 2.24], [13.6, 3.67], [13.19, 4.28], [12.88, 4.89], [11.96, 6.62], [10.84, 8.2], [9.9, 9.5], [8.7, 10.4], [7.4, 10.6]]), 0.16), { h: L, bevel: 0.1, holes: [hole([0, 0], 0.7), hole(to([13.29, -1.95]), 0.32)], holeBevel: 0.08, top: S.steel(113), edge: S.bevel });
    screw(bag, S, [0, 0], 0.7, L[1] + 0.03, -80); bag.add(S.dark, new THREE.CircleGeometry(0.34, 28).translate(...to([13.29, -1.95]), L[0] + 0.08)); pin(bag, S, to([13.29, -1.95]), 0.16, L[1] - 0.12); stud(bag, to([12.73, -5.82]), L[1] + 0.2);
  });
  const reset = turning('reset lever', [12.9, 2.6], (bag, own, to) => {
    slab(bag, smooth(own([[11.98, 6.75, 1], [12.47, 6.83], [13.05, 6.62], [13.3, 6.11], [13.2, 5.5], [12.9, 4.9], [13.0, 3.4], [12.7, 2.4], [12.1, 2.5], [11.6, 4.0], [11.3, 5.4]])), { h: [3.1, 3.5], bevel: 0.08, top: S.steel(113), edge: S.bevel }); stud(bag, to([12.62, 6.1]), 3.68);
  });

  still.into(group, 'works');

  let chrono = null;
  const pose = () => {
    const w = chrono.works(), t = chrono.read(), sec = t.seconds * DEG;
    column.rotation.z = -w.column * TAU / (2 * COLUMNS);
    clutch.rotation.z = -CLUTCH_SWING * w.clutch; clutchSpring.rotation.z = -0.087 * w.clutch;
    blocker.rotation.z = BLOCK * w.block; blockSpring.rotation.z = 0.038 * w.block;
    hammers.rotation.z = HAMMER * w.hammer; hammerSpring.rotation.z = -0.038 * w.hammer; bolt.position.z = -0.42 * w.bolt;
    stop.rotation.z = sec; counter.rotation.z = t.minutes * DEG;
    rocker.rotation.z = ROCKER * ((((sec / TAU) % 1) + 1) % 1);
    start.rotation.z = START * w.push; reset.rotation.z = RESET * w.bolt; hook.position.x = AXES.column[0] + 0.9 * w.push;
  };
  return {
    group,
    follow(c) { chrono = c; if (!frozen) pose(); },
    tick(date) { if (!chrono) return; if (!frozen) idler.rotation.z = -Math.floor(((date.getTime() / 1000) % (60 * TEETH.clutch.n)) * 8) / 8 / 60 * TAU * TEETH.driver.n / TEETH.clutch.n; pose(); },
  };
}
