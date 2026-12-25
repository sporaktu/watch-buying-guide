// The Santos-Dumont's crown, built along +Z and laid along +X: a foot, a ring of sixteen beads, a polished cone and collar, and a smooth, pointed
// cabochon. [M] the stone; [R] shapes off WSSA0085-03 and the front pictures; [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { TAU } from '../../kit/geo.js';
import { Skin, groupOf, freeing } from '../../families/santos/case.js';

export default function (size) {
  const { D } = size;
  function buildCrown({ M, metals, model }) {
    const L = D.crownX1 - D.crownX0, xb = D.crownBeadX - D.crownX0, s = D.crownStoneR, S = metals.of(model.metal), body = new Skin(), gem = new Skin(), back = new Skin();
    /** Turns [radius, x, the normal's angle from the axis in degrees] about the axis. */
    const turn = (skin, run, segs = 72) => skin.grid(segs + 1, run.length, (i, j) => { const a = TAU * i / segs, [r, x, d] = run[j], e = d * Math.PI / 180; return { p: [r * Math.cos(a), r * Math.sin(a), x], n: [Math.sin(e) * Math.cos(a), Math.sin(e) * Math.sin(a), Math.cos(e)], u: [a, x] }; });
    const flat = (r0, r1, x, d) => [[r0, x, d], [r1, x, d]], r0 = D.crownR0, rb = D.crownBeadR, w = 0.2;
    turn(back, flat(r0 - 0.1, 0.3, 0, 180), 40);
    // foot, the disc the beads stand on, the cone up to the collar, and the collar's rounded lip round the stone
    turn(body, [[r0 - 0.1, 0, 180], [r0, 0.1, 90], [r0, xb - w, 90]]);
    turn(body, flat(r0, rb, xb - w, 180)); turn(body, [[rb, xb - w, 90], [rb, xb + w, 90]]);
    const cone = [[rb, xb + w], [D.crownR1 + 0.28, L - 0.42]], k = Math.atan2(cone[1][1] - cone[0][1], cone[0][0] - cone[1][0]) * 180 / Math.PI;
    turn(body, [[rb, xb + w, 90 - k], [cone[1][0], cone[1][1], 90 - k]]);
    turn(body, [[cone[1][0], cone[1][1], 90], [cone[1][0], L - 0.16, 90], [cone[1][0] - 0.04, L - 0.05, 55], [cone[1][0] - 0.13, L, 8], [s + 0.07, L, 0], [s + 0.02, L - 0.04, -55], [s, L - 0.2, -90]]);
    // beads: whole little balls, half sunk in the disc's rim
    const B = 10, bead = D.beadR;
    for (let q = 0; q < D.beads; q++) {
      const at = TAU * (q + 0.5) / D.beads, c = [rb * Math.cos(at), rb * Math.sin(at), xb];
      body.grid(2 * B + 1, B + 1, (i, j) => { const f = Math.PI * j / B, g = TAU * i / (2 * B), n = [Math.sin(f) * Math.cos(g), Math.sin(f) * Math.sin(g), Math.cos(f)]; return { p: n.map((v, h) => c[h] + bead * v), n }; });
    }
    // the cabochon: a bullet, steep at the collar and rounded at the point
    const h = D.crownStoneX - D.crownX1, N = 22, prof = Array.from({ length: N + 1 }, (_, j) => { const t = j / N; return [s * Math.pow(Math.cos(t * Math.PI / 2), 0.86), L - 0.1 + (h + 0.1) * Math.sin(t * Math.PI / 2)]; });
    gem.grid(65, N + 1, (i, j) => {
      const a = TAU * i / 64, p = prof[j], q0 = prof[Math.max(0, j - 1)], q1 = prof[Math.min(N, j + 1)], dr = q1[0] - q0[0], dx = q1[1] - q0[1], l = Math.hypot(dr, dx), n = j === N ? [0, 1] : [dx / l, -dr / l];
      return { p: [p[0] * Math.cos(a), p[0] * Math.sin(a), p[1]], n: [n[0] * Math.cos(a), n[0] * Math.sin(a), n[1]], u: [a, p[1]] };
    });
    const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(D.crownX0, 0, D.crownZ), put = (skin) => new Skin().add(skin, lay);
    return freeing(groupOf('crown', put(body).mesh('crown', S.crown), put(gem).mesh('crown stone', metals.stone(model.metal)), put(back).mesh('crown, back', M.dark)));
  }
  return { buildCrown };
}
