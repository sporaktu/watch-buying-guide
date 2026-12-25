// The strap's sewing: thick waxed thread in slanting stitches along both edges, seen on the outer leather and on the lining, each stitch a
// little body of its own. Two needles go through every slit, so both faces show the same slant: seen from outside, a stitch that starts
// out from the bar drifts to the left. One geometry holds all the stitches of a piece, so that the wrist view can bend it with the leather.
import * as THREE from '../../vendor/three.module.js';
import { TAU } from '../../kit/geo.js';

const RINGS = 6, ROUND = 6;          // rings along a stitch, corners round it: 84 triangles each
/** Stitches: rows of [from, to] pairs. seat(u, n, up): the place u along the row (0 to 1 from slit to slit), n mm to its side and up mm
 *  over the leather's face, as [x, y, z]. wide, high: half the thread's width and height at its fullest. */
export function sewing(rows, { wide = 0.195, high = 0.15 } = {}) {
  let count = 0; for (const r of rows) count += r.n;
  const V = (RINGS + 2) * ROUND, P = new Float32Array(count * V * 3), U = new Float32Array(count * V * 2), ix = new Uint32Array(count * (RINGS + 1) * ROUND * 6);
  let k = 0, i = 0;
  for (const row of rows) for (let j = 0; j < row.n; j++) {
    const base = k, odd = 0.93 + 0.14 * ((Math.sin((j + 1) * 12.9898 + row.seed) * 43758.5453) % 1 + 1) % 1;       // no two alike
    for (let a = 0; a < RINGS + 2; a++) {
      const t = a / (RINGS + 1), e = Math.max(0.03, Math.sin(Math.PI * (0.06 + 0.88 * t))), u = -0.03 + 1.06 * t, fat = e ** 0.36 * odd, up = -0.17 + 0.19 * e ** 0.6;
      for (let b = 0; b < ROUND; b++, k++) {
        const w = TAU * b / ROUND, p = row.seat(j, u, row.slant * (1 - 2 * t) + Math.cos(w) * wide * fat, up + Math.sin(w) * high * fat);
        P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2]; U[k * 2] = t; U[k * 2 + 1] = b / ROUND * 2;
      }
    }
    for (let a = 0; a < RINGS + 1; a++) for (let b = 0; b < ROUND; b++) {
      const c = base + a * ROUND + b, d = base + a * ROUND + (b + 1) % ROUND, q = row.flip ? [c, d, c + ROUND, d, d + ROUND, c + ROUND] : [c, c + ROUND, d, d, c + ROUND, d + ROUND];
      for (const v of q) ix[i++] = v;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
  return g;
}
