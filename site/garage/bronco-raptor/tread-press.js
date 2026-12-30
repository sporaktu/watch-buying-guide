// A tire on rough ground: the tread gives way to what it stands on and wraps round an edge, the sidewalls bulge beside it. Plain numbers in the hub's own
// axes; `pose` is a stance from pose.js.
import * as K from '../rigid.js';
import { giveOf, TIRES } from './stance.js';

const N = 160, M = 13, ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Moves the corners of tire geometry `g` (round, unloaded) of wheel w to where the ground lets them be. */
export function pressTire(g, w, pose) {
  const T = TIRES[pose.stance.tire] || TIRES.ko2, high = pose.scene.high, p = g.attributes.position, half = T.w * 0.45, side = w & 1 ? -1 : 1, z0 = side * (w < 2 ? 939 : 943), base = { R: side > 0 ? K.ONE : [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], t: [w < 2 ? 0 : 2949, 0, z0] };
  const m = K.after(pose.body, K.after(pose.wheels[w], base)), R = m.R, at = m.t, crown = (z) => T.r - 7 * Math.min(1.2, Math.abs(z) / half) ** 4;
  // how far the tread gives way, all round and across, evened out a little as its steel belts do
  let U = new Float32Array(N * M); for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < M; j++) { const z = half * (2 * j / (M - 1) - 1); U[i * M + j] = giveOf(high, at, R, c, s, z, crown(z)); } }
  const hard = U; for (let round = 0; round < 6; round++) { const V = new Float32Array(N * M); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const f = (a, b) => U[((a + N) % N) * M + Math.max(0, Math.min(M - 1, b))]; V[i * M + j] = Math.max(hard[i * M + j], 0.96 * (0.25 * f(i, j) + 0.2 * (f(i - 1, j) + f(i + 1, j)) + 0.175 * (f(i, j - 1) + f(i, j + 1)))); } U = V; }
  const deep = U.reduce((a, b) => Math.max(a, b), 0); if (!deep) return 0;
  const give = (a, z) => { const x = ((a / (2 * Math.PI)) % 1 + 1) % 1 * N, y = Math.max(0, Math.min(M - 1.001, (z / half + 1) / 2 * (M - 1))), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (q, r) => U[(q % N) * M + r]; return (f(i, j) * (1 - v) + f(i, j + 1) * v) * (1 - u) + (f(i + 1, j) * (1 - v) + f(i + 1, j + 1) * v) * u; }, BEAD = 246;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y); if (r <= BEAD) continue; const a = Math.atan2(y, x), u = give(a, z); if (u < 0.01) continue;
    const t = (r - BEAD) / (T.r - 24 - BEAD), c = x / r, s = y / r, k = ease(t), low = Math.max(u * k, r > BEAD + 40 ? giveOf(high, at, R, c, s, z, r) : 0), q = r - low, out = Math.abs(z) > half * 0.8 ? Math.sign(z) * Math.min(38, 0.55 * u) * Math.sin(Math.PI * Math.min(1, t)) : 0;
    p.setXYZ(i, c * q, s * q, z + out);
  }
  p.needsUpdate = true; g.computeBoundingSphere(); return deep;
}
