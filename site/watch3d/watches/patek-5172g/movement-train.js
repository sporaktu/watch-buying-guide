// The going train: the balance with its four Gyromax weights and its spring, the pallets, the escape wheel and the gilt wheels, each on its own axis and at its
// own speed, all told by the clock the hands read. Read off the maker's straight picture of the bare calibre at each part's height (tools/grid.py).
// Wheels that a hand's arbor carries keep the hand's speed: the driving wheel goes round once a minute under the small seconds at 9 o'clock.
import * as THREE from '../../vendor/three.module.js';
import { lathe, TAU } from '../../kit/geo.js';
import { beat, hairspring, wheel as kitWheel } from '../../kit/finishes.js';
import { H, AXES, TEETH } from './movement-data.js';
import { Bag, smooth, slab, circle, gear, arcPts, at } from './movement-parts.js';

const DEG = Math.PI / 180;
const SWING = 4.5;                                              // the balance's turn either way, radians [E]
const FORK = 0.085;                                             // the pallets' turn either way [E]
const ARM = [[0.5, 0.2], [2, 0.27], [3, 0.36], [3.5, 0.44], [3.85, 0.56], [4.12, 0.9]];     // [R] half the width of a balance arm at each radius
const wide = (r) => { for (let i = 1; i < ARM.length; i++) if (r <= ARM[i][0]) return ARM[i - 1][1] + (ARM[i][1] - ARM[i - 1][1]) * (r - ARM[i - 1][0]) / (ARM[i][0] - ARM[i - 1][0]); return ARM[ARM.length - 1][1]; };

export async function buildTrain({ S, frozen }) {
  const group = new THREE.Group();
  /** A group on one of the axes, filled from its own bag. */
  const turning = (name, axis, fill) => { const g = new THREE.Group(), bag = new Bag(); g.name = name; g.position.set(axis[0], axis[1], 0); fill(bag); bag.into(g, name); group.add(g); return g; };

  // --- the wheels
  const driver = turning('driving wheel', AXES.fourth, (bag) => {
    const T = TEETH.driver, h = H.wheels;
    gear(bag, S, { r: T.r, teeth: T.n, depth: T.deep, rim: 0.42, hub: 0.62, spokes: 5, spokeW: 0.42, z0: h[0], z1: h[1], bevel: 0.03, phase: -3 * DEG });
    gear(bag, S, { r: TEETH.fourth.r, teeth: TEETH.fourth.n, depth: TEETH.fourth.deep, rim: 0.34, hub: 0.6, spokes: 5, spokeW: 0.36, z0: H.fourth[0], z1: H.fourth[1], bevel: 0.03, phase: 20 * DEG });
    bag.add(S.mirror, lathe([[[0.24, 1.3], [0.24, H.cockFourth[0] + 0.05]]], { segs: 20 }));
  });
  const third = turning('third wheel', AXES.third, (bag) => {
    const T = TEETH.third; gear(bag, S, { r: T.r, teeth: T.n, depth: T.deep, rim: 0.42, hub: 0.6, spokes: 5, spokeW: 0.42, z0: H.third[0], z1: H.third[1], bevel: 0.03, phase: 0.3 });
    bag.add(S.mirror, lathe([[[0.2, 1.3], [0.2, 3.7]]], { segs: 16 }));
  });
  const second = turning('second wheel', AXES.centre, (bag) => { const T = TEETH.second; gear(bag, S, { r: T.r, teeth: T.n, depth: T.deep, rim: 0.95, hub: 0.9, spokes: 5, spokeW: 0.5, z0: H.second[0], z1: H.second[1], bevel: 0.04, phase: -1.2 }); });
  const escape = turning('escape wheel', AXES.escape, (bag) => {
    const T = TEETH.escape, w = kitWheel({ r: T.r, teeth: T.n, depth: T.deep, rim: 0.26, hub: 0.4, spokes: 4, spokeW: 0.26, z0: H.escape[0], z1: H.escape[1], bevel: 0.02, club: true });
    bag.add(S.steel(95), w.top).add(S.bevel, w.edge).add(S.mirror, lathe([[[0.15, 1.2], [0.15, 3.0]]], { segs: 14 }));
  });

  // --- the pallets: a flat steel fork with its two rubies let in, its tail under the balance
  const p = AXES.pallet, own = (l) => l.map((q) => [q[0] - p[0], q[1] - p[1], ...q.slice(2)]);
  const fork = turning('pallets', p, (bag) => {
    slab(bag, smooth(own([
      [-4.36, -6.62], [-4.2, -6.4], [-4.215, -6.19], [-4.3, -6.03, 1], [-3.68, -6.07, 1], [-3.63, -5.8, 1], [-4.13, -5.77, 1], [-4.14, -5.69, 1], [-3.62, -5.68], [-3.49, -5.85], [-3.52, -6.1], [-3.715, -6.28], [-3.87, -6.49], [-3.82, -6.95],
      [-3.1, -7.55], [-2.55, -7.72, 1], [-2.42, -7.6, 1], [-2.36, -7.78, 1], [-2.62, -7.92, 1], [-2.5, -8.16, 1], [-2.66, -8.18, 1], [-2.86, -7.92, 1], [-3.3, -7.78], [-3.95, -7.85],
      [-4.4, -8.1], [-4.6, -8.45], [-4.6, -8.76, 1], [-4.78, -8.78, 1], [-5.18, -8.12, 1], [-5.02, -8.22], [-4.78, -8.05], [-4.7, -7.7], [-4.72, -7.0]]), 0.07), { h: H.fork, bevel: 0.014, top: S.steel(95), edge: S.bevel });
    for (const q of [[[-4.46, -5.76], [-3.66, -5.81], [-3.69, -6.05], [-4.64, -5.98]], [[-5.43, -8.07], [-5.215, -8.07], [-4.79, -8.75], [-5.0, -8.84]]]) { const s = slab(null, own(q), { h: [H.fork[0], H.fork[1] - 0.02], bevel: 0.02 }); bag.add(S.ruby, s.top, s.edge); }
  });

  // --- the balance: a gilt ring with four blasted arms, on each a slotted weight that sets the rate
  const B = H.balance, R = 4.39, r = 4.06;
  const ring = [...arcPts([r + 0.05, B[1] - 0.05], 0.05, 180, 90, 0.03), ...arcPts([R - 0.1, B[1] - 0.1], 0.1, 90, 0, 0.04), [R, B[0]], [r, B[0]]];
  const balance = turning('balance', AXES.balance, (bag) => {
    bag.add(S.giltEdge, lathe([ring.concat([ring[0]]).reverse()], { segs: 160 }));
    const holes = [0, 1, 2, 3].map((k) => {
      const a = (18.3 + 90 * k) * DEG, b = a + Math.PI / 2, side = (base, sgn) => { const l = []; for (let q = 0.75; q < 4.03; q += 0.16) l.push(q); l.push(4.03); return l.map((q) => { const w = sgn * Math.asin(Math.min(0.6, wide(q) / q)); return [q * Math.cos(base + w), q * Math.sin(base + w)]; }); };
      const l1 = side(a, 1), l2 = side(b, -1).reverse(), a1 = Math.atan2(l1[l1.length - 1][1], l1[l1.length - 1][0]) / DEG; let a2 = Math.atan2(l2[0][1], l2[0][0]) / DEG; if (a2 < a1) a2 += 360;
      return [...l1, ...arcPts([0, 0], 4.03, a1, a2, 0.25).slice(1, -1), ...l2];
    });
    slab(bag, circle([0, 0], 4.1, 100), { holes, h: [B[0] + 0.12, B[0] + 0.32], bevel: 0.01, holeBevel: 0.025, top: S.pit, edge: S.giltEdge });
    for (const [k, deg] of [[0, 268], [1, 62], [2, 118], [3, 232]]) {                  // [R] which way each weight's slot points
      const c = at(3.54, 18.3 + 90 * k), h = [B[0] + 0.32, B[0] + 0.5], g = 9, out = [...arcPts(c, 0.38, deg + g, deg + 360 - g, 0.07), ...arcPts(c, 0.15, deg + 338, deg + 22, 0.06)];
      slab(bag, out, { h, bevel: 0.03, top: S.giltEdge, edge: S.giltEdge });
      bag.add(S.giltEdge, new THREE.SphereGeometry(0.095, 14, 8).scale(1, 1, 0.8).translate(c[0], c[1], h[1] - 0.02));
    }
    bag.add(S.mirror, lathe([[[0.55, 2.45], [0.55, 2.95], [0.42, 3.05], [0.42, 3.3], [0.14, 3.34], [0.14, 4.2]]], { segs: 28 })).add(S.mirror, lathe([[[0.42, 1.7], [0.42, 1.95]]], { segs: 28 }));
  });
  // its spring, a Breguet: the coils flat, the last one lifted over them to the stud
  const spring = hairspring({ r0: 0.46, r1: 2.13, turns: 12.6, width: 0.032, height: H.spring[1] - H.spring[0], z: H.spring[0], color: 0xaab0ba });
  spring.position.set(AXES.balance[0], AXES.balance[1], 0); group.add(spring);

  const pose = (date) => {
    const b = beat(date, 4), s = b.swing, small = Math.floor(((date.getTime() / 1000) % 60) * 8) / 8 / 60 * TAU, hour = ((date.getTime() / 3.6e6) % 1) * TAU;
    // the driving wheel moves with the small seconds; its neighbours by their teeth
    driver.rotation.z = small; third.rotation.z = -((date.getTime() / 1000 / 450) % 1) * TAU; second.rotation.z = hour;
    escape.rotation.z = -(((b.beats % (2 * TEETH.escape.n)) + b.step) / (2 * TEETH.escape.n)) * TAU;
    const side = b.beats % 2 ? 1 : -1; fork.rotation.z = FORK * side * (2 * b.step - 1);
    balance.rotation.z = SWING * s; spring.userData.wind(SWING * s);
  };
  if (frozen) { fork.rotation.z = 0; escape.rotation.z = 2.5 * DEG - 0.42 * 18 * DEG; }             // as the maker's picture has them
  return { group, tick(date) { if (!frozen) pose(date); }, dispose() { spring.geometry.dispose(); spring.material.dispose(); } };
}
