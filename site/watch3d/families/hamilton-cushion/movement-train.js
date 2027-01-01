// What moves in the H-42, and what it turns in: the gilt train, escape wheel, pallet fork, balance and spring, with the jewels, the regulator and
// the shock setting over the balance. Every part is built about its own axis, so that it can turn; movement.js turns them.
import * as THREE from '../../vendor/three.module.js';
import { hairspring } from '../../kit/finishes.js';
import { Heap, clubs, gear, openings, ring, slab, turned } from './movement-shapes.js';
import { BALANCE, BALANCEWHEEL, DEG, H, JEWELS, PALLET, SHOCK, SMALL, SPRING, WHEELS } from './movement-data.js';
import { FORK, KEY, LYRE, REGLOW, REGTOP, STONES, STUD, STUDBLOCK } from './movement-outlines.js';
import { oneScrew } from './movement-winding.js';

const O = [0, 0], less = (loops, at) => loops.map((l) => l.map((p) => [p[0] - at[0], p[1] - at[1]]));
const placed = (name, at, ...list) => { const g = new THREE.Group(); g.name = name; g.position.set(at[0], at[1], 0); g.add(...list); return g; };

/** A wheel with its arbor, whose upper pivot is what shines in the jewel. */
function wheel(key, name, S) {
  const w = WHEELS[key], j = JEWELS[key], face = new Heap(), axle = new Heap(), edge = key === 'centre' ? new Heap() : face, lo = w.h - w.thick;
  const line = key === 'escape' ? clubs(w.tip, w.root, w.teeth) : gear(O, w.tip, w.root, w.teeth, { form: 'pointed' });
  slab({ top: face, edge }, line, { z: w.h, foot: lo, ease: key === 'centre' ? 0.018 : 0, dark: 0.5, holes: openings(0.62, w.rim, w.arms, w.arm, w.turn, w.arm * 1.25).map((loop) => ({ loop, foot: lo, ease: key === 'centre' ? 0.018 : 0 })) });
  const p = j.pivot, top = j.h - 0.03;
  turned(axle, O, [[[0, top], [p * 0.55, top - 0.01], [p, top - 0.06]], [[p, top - 0.06], [p, w.h + 0.12]], [[p, w.h + 0.12], [0.3, w.h + 0.1]], [[0.3, w.h + 0.1], [0.3, w.h - 0.3]]], { segs: 20 });
  const list = [face.mesh(key === 'escape' ? `${name}, steel` : `${name}, gilt`, key === 'escape' ? S.ring : S.gilt), axle.mesh(`${name}, arbor`, S.polish)]; if (edge !== face) list.push(edge.mesh(`${name}, edges`, S.giltEdge));
  return placed(name, w.at, ...list);
}

/** A jewel: a flat ring, an oil cup that goes down to the hole, a turned line between them. Clear stone: darker and redder where it is deep. */
function stone(name, j, S) {
  const h = new Heap(), r = j.stone, z = j.h, p = j.pivot + 0.012;
  turned(h, j.at, [[[p, z - 0.3], [p, z - 0.2]], [[p, z - 0.2], [r * 0.3, z - 0.17], [r * 0.45, z - 0.11], [r * 0.58, z - 0.025], [r * 0.62, z]], [[r * 0.62, z], [r * 0.93, z]], [[r * 0.93, z], [r, z - 0.05], [r, z - 0.2]]], { segs: 40, tint: [0.2, [0.45, 0.8], [1, 1.1], 0.75] });
  return h.mesh(name, S.ruby);
}

function fork(S) {
  const f = new Heap(), s = new Heap(), axle = new Heap(), z = H.fork;
  slab({ top: f, edge: f }, less(FORK, PALLET)[0], { z, foot: z - 0.13, ease: 0.02 });
  for (const l of less(STONES, PALLET)) slab({ top: s, edge: s }, l, { z: z + 0.03, foot: z - 0.17, ease: 0.015, dark: 0.6 });
  const p = JEWELS.pallet.pivot, top = JEWELS.pallet.h - 0.03; turned(axle, O, [[[0, top], [p * 0.6, top - 0.01], [p, top - 0.05]], [[p, top - 0.05], [p, z]]], { segs: 16 });
  return placed('pallet fork', PALLET, f.mesh('pallet fork, steel', S.plain), s.mesh('pallet fork, stones', S.ruby), axle.mesh('pallet fork, arbor', S.polish));
}

function balance(S) {
  const w = BALANCEWHEEL, rim = new Heap(), arms = new Heap(), staff = new Heap(), z = w.h, lo = z - w.thick;
  turned(rim, O, [[[w.in, lo], [w.in, z - 0.16]], [[w.in, z - 0.16], [w.flat - 0.015, z - 0.008]], [[w.flat - 0.015, z - 0.008], [w.flat, z], [w.r - 0.03, z]], [[w.r - 0.03, z], [w.r, z - 0.03]], [[w.r, z - 0.03], [w.r, lo]]], { segs: 160, tint: [[0.5, 0.85], 0.95, 1, 1, [0.95, 0.5]] });
  const inner = ring(O, w.in + 0.05, 120); slab({ top: arms, edge: arms }, inner, { z: H.arms, foot: H.arms - 0.14, ease: 0, holes: openings(0.75, w.in - 0.12, w.arms, w.arm, w.turn, w.armWide).map((loop) => ({ loop, foot: H.arms - 0.14, ease: 0.012 })) });
  turned(staff, O, [[[0.1, H.spring[1] + 0.25], [0.3, H.spring[1] + 0.22]], [[0.3, H.spring[1] + 0.22], [0.52, H.spring[1] + 0.1], [0.52, H.arms + 0.05]], [[0.52, H.arms + 0.05], [0.7, H.arms + 0.04], [0.7, H.arms]]], { segs: 32 });
  return placed('balance', BALANCE, rim.mesh('balance, rim', S.giltEdge), arms.mesh('balance, arms', S.giltFrost), staff.mesh('balance, staff and collet', S.polish));
}

/** The balance spring: thirteen coils, then the last one bends out and runs round through the key to the stud, where it stays still. The kit's own
 *  spring, whose coils wind and unwind between the two ends, on this line instead of its plain spiral. */
function spring(S) {
  const s = SPRING, line = [], turn = s.turns * 2 * Math.PI, end = s.from * DEG, per = 56, n = s.turns * per;
  for (let i = 0; i <= n; i++) line.push([s.r0 + (s.r1 - s.r0) * i / n, end - turn * (1 - i / n), i / n]);
  line.push([s.r1 + 0.02, (s.from + 1.5) * DEG, 1], [s.last - 0.03, (s.from + 4) * DEG, 1], [s.last, (s.from + 6) * DEG, 1]);
  for (let a = s.from + 9; a <= s.stud; a += 4) line.push([s.last, a * DEG, 1]);
  const P = [], N = [], T = [], [z0, z1] = H.spring, w = s.wide / 2, at = (q, k) => [(q[0] + k * w) * Math.cos(q[1]), (q[0] + k * w) * Math.sin(q[1])];
  const dir = line.map((q, i) => { const a = at(line[Math.max(0, i - 1)], 0), b = at(line[Math.min(line.length - 1, i + 1)], 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
  const put = (i, k, z, m) => { P.push(...at(line[i], k), z); N.push(...m); T.push(line[i][2]); };
  for (let i = 0; i + 1 < line.length; i++) for (const [ka, za, kb, zb, side, up] of [[-1, z0, -1, z1, -1, 0], [-1, z1, 1, z1, 0, 1], [1, z1, 1, z0, 1, 0]]) {
    const m = (q) => [dir[q][0] * side, dir[q][1] * side, up]; for (const [q, k, z] of [[i, ka, za], [i + 1, ka, za], [i + 1, kb, zb], [i, ka, za], [i + 1, kb, zb], [i, kb, zb]]) put(q, k, z, m(q));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('finTurn', new THREE.Float32BufferAttribute(T, 1));
  const mesh = hairspring({ turns: 1, segs: 3, color: S.spring }); mesh.geometry.dispose(); mesh.geometry = g; mesh.name = 'balance spring'; mesh.position.set(BALANCE[0], BALANCE[1], 0);
  return mesh;
}

/** The regulator: its ring with the forked tail over a band with two jaws, which hold the gilt key the spring runs through. */
function regulator(S) {
  const top = new Heap(), band = new Heap(), key = new Heap(), g = new THREE.Group(); g.name = 'regulator';
  const shape = (loops) => [loops[0], loops.slice(1)];
  { const [l, h] = shape(REGTOP); slab({ top, edge: band }, l, { z: H.regulator, foot: H.band - 0.01, ease: 0.025, holes: h.map((loop) => ({ loop, foot: H.band - 0.01, ease: 0.025 })) }); }
  { const [l, h] = shape(REGLOW); slab({ top, edge: band }, l, { z: H.band, foot: H.band - 0.11, ease: 0.025, holes: h.map((loop) => ({ loop, foot: -0.35, ease: 0.02 })) }); }
  const c = [6.02, -3.54], z = H.regulator - 0.01;
  slab({ top: key, edge: key }, KEY[0], { z, foot: H.spring[0], ease: 0.025, holes: [{ loop: ring(c, 0.15, 24), foot: z - 0.06, ease: 0.015 }] });
  turned(key, c, [[[0, z - 0.02], [0.07, z - 0.025]], [[0.07, z - 0.025], [0.08, z - 0.05], [0.15, z - 0.06]]], { segs: 24, tint: [1, 0.5] });
  g.add(top.mesh('regulator, faces', S.plain), band.mesh('regulator, edges', S.polish), key.mesh('regulator key with the curb pins', S.giltEdge));
  return g;
}

function stud(S) {
  const h = new Heap(), b = new Heap(), z = H.studHolder;
  slab({ top: h, edge: h }, STUD[0], { z, foot: z - 0.12, ease: 0.025, holes: STUD.slice(1).map((loop) => ({ loop, foot: z - 0.12, ease: 0.02 })) });
  const c = [8.95, -1.47], t = H.stud + 0.03;
  slab({ top: b, edge: b }, STUDBLOCK[0], { z: t, foot: H.spring[0] - 0.05, ease: 0.04, holes: [{ loop: ring(c, 0.04, 12), foot: t - 0.06, ease: 0.015 }] }); b.tint = 0.15; b.flat(ring(c, 0.05, 12), [], t - 0.06);
  return [h.mesh('stud holder', S.polish), b.mesh('stud', S.plain)];
}

/** The shock setting: its block, the cap jewel, and the gilt spring that holds the jewel down. */
function shock(S) {
  const block = new Heap(), cap = new Heap(), [r0, r1] = SHOCK.ring, z = H.shockRing, c = SHOCK.cap, k = H.capJewel;
  turned(block, BALANCE, [[[c + 0.01, -0.34], [0.84, -0.34]], [[0.84, -0.34], [0.84, -0.2]], [[0.84, -0.2], [r0, -0.17]], [[r0, -0.17], [r0, z - 0.02], [r0 + 0.02, z]], [[r0 + 0.02, z], [r1 - 0.02, z]], [[r1 - 0.02, z], [r1, z - 0.02], [r1, -0.4]], [[r1, -0.3], [1.34, -0.3]]], { segs: 72, tint: [0.3, 0.4, 0.55, [0.45, 1], 1, [1, 0.35], 0.2] });
  turned(cap, BALANCE, [[[0, k], [c * 0.5, k - 0.008], [c * 0.86, k - 0.03]], [[c * 0.86, k - 0.03], [c, k - 0.1], [c, k - 0.24]]], { segs: 48, tint: [[0.72, 1.05], [0.95, 0.55]] });
  const lyre = new Heap(); LYRE.filter((l) => l.length > 20).forEach((l) => slab({ top: lyre, edge: lyre }, l, { z: H.lyre, foot: H.lyre - 0.05, ease: 0.012, dark: 0.7, holes: LYRE.filter((q) => q.length <= 20).map((loop) => ({ loop, foot: H.lyre - 0.05, ease: 0.01 })) }));
  return [block.mesh('shock setting', S.polish), cap.mesh('cap jewel', S.ruby), lyre.mesh('shock spring', S.giltEdge)];
}

export function buildTrain({ S }) {
  const group = new THREE.Group(), e = SMALL.eccentric;
  const centre = wheel('centre', 'center wheel', S), third = wheel('third', 'third wheel', S), fourth = wheel('fourth', 'fourth wheel', S), escape = wheel('escape', 'escape wheel', S), lever = fork(S), bal = balance(S), coil = spring(S);
  group.add(centre, third, fourth, escape, lever, bal, coil, ...Object.entries({ centre: 'center wheel', third: 'third wheel', fourth: 'fourth wheel', escape: 'escape wheel', pallet: 'pallet fork' }).map(([k, n]) => stone(`jewel of the ${n}`, JEWELS[k], S)),
    regulator(S), oneScrew('regulator screw', S, [{ ...e, h: H.eccentric }], { slot: 0.2, deep: 0.2, chamfer: 0.04, foot: 0.3 }), ...stud(S), ...shock(S));
  return {
    group, coil, moving: [bal, lever, coil],
    pose(p) {
      centre.rotation.z = p.centre * DEG; third.rotation.z = p.third * DEG; fourth.rotation.z = p.fourth * DEG; escape.rotation.z = p.escape * DEG;
      lever.rotation.z = p.fork * DEG; bal.rotation.z = p.balance * DEG; coil.userData.wind(p.balance * DEG);
    },
  };
}
