// The Santos-Dumont's alligator strap: domed, with large square scales, sewn along the edges and lined in beige calfskin, two loops on the half at 12.
// How a strap is swept, holed and sewn: families/santos/strap.js. Its line: strapline.js there, with the figures of dims.js.
//
// At each lug a dark gray plate shows between the lining and the case, with a window on one side where the spring bar can be drawn back by a small ball.
import * as THREE from '../../vendor/three.module.js';
import { strapOf } from '../../families/santos/strap.js';
import makeLine from '../../families/santos/strapline.js';
import { works, rounded } from '../../families/santos/plates.js';
import { STRAPS } from './models.js';

/** [R] the maker's pictures of WSSA0085 (front) and WSSA0046 (front and back), less the slope; [E] estimate. */
const FIGURES = {
  pad: [0.85, 0.22],                     // [E] how far the outside falls to its edges, at the lugs and at the end
  wraps: [], row: 3.4, inset: 2, pitch: 2.8, thread: 0.24, rowEnd: 8.6, apex: 3, crossRow: true,   // [R]
  creases: {
    short: [{ at: -5, splits: [] }, { at: 8.6, splits: [[-1.6, 0.05], [7.6, 0]] }, { at: 21.5, splits: [[3.6, -0.02], [-6.6, 0.02]] }, { at: 35, splits: [[-0.8, 0.03]] }],
    long: [{ at: -5, splits: [] }, { at: 10.4, splits: [[-5.6, -0.03], [1.6, 0.05]] }, { at: 23, splits: [[-2.6, 0.03], [3.7, 0.04]] }, { at: 36, splits: [[-5, 0], [2.4, 0.02]] }],
  },
};

export default function (size) {
  const { D } = size, { S } = size.part(makeLine), cut = D.slotY + 0.05, foot = 1.75;
  const dress = Object.fromEntries(Object.entries(STRAPS).map(([k, v]) => [k, { ...v, lining: '#8d7a65', under: '#a99a82' }]));

  function ends({ M, metals }) {
    const steel = metals.steel, W = works(S.base, ['gray', 'steel', 'dark']), u0 = -1.55, u1 = 1.15, w = D.lugX - 0.3, top = -S.faces(0).under + 0.3;
    // [R] 2.7 along the strap; at one end 2.6 more, with the window: 6.4 long, 1.9 across
    const H = -foot - 0.12, x0 = 2.2;
    const flip = (base) => (u) => { const q = base(u); return { P: [-q.P[0], q.P[1]], T: [-q.T[0], q.T[1]], N: [-q.N[0], q.N[1]] }; }, L = works(flip(S.base), ['gray', 'steel', 'dark']);
    for (const [V, s] of [[W, 1], [L, -1]]) {      // the window lies towards 9 on the half at 12, towards 3 on the other
      const X = (l) => l.map(([x, u, r]) => [-s * x, u, r]);
      V.slab({ outline: rounded(X([[-w, u0, 0.6], [-w, u1], [x0 - 0.6, u1, 0.35], [x0, u1 + 2.6, 0.5], [w, u1 + 2.6], [w, u1 + 2.15], [x0 + 0.95, u1 + 2.15, 0.45], [x0 + 0.95, u1 + 0.25, 0.45], [w, u1 + 0.25], [w, u0, 0.6]])), top, low: H, skins: ['gray', 'gray', 'gray'], e: 0.1 });
      for (const [h, n] of [[0.55, -1], [0.53, 1]]) V.B.dark.sheet([[x0 + 0.5, w], [x0 + 0.5, w]].map((q, i) => q.map((x) => V.B.dark.v(V.at(-s * x, u1 + (i ? 2.4 : 0), top - h), V.dir(0, 0, 0, n), 0.5))));      // closed above too
      const u = u1 + 1.1, h = H + 0.72, m = -s;      // the spring bar in the window: a tube, its thinner end, the ball that draws it back
      V.rod('steel', u, h, [[[m * (x0 + 0.9), 0.46], [m * 6.3, 0.46]], [[m * 6.3, 0.46], [m * 6.3, 0.26]], [[m * 6.3, 0.26], [m * 7.3, 0.26]], [[m * 7.3, 0.26], [m * 7.3, 0.46]], [[m * 7.3, 0.46], [m * (w + 0.2), 0.46]]]);
      const q = V.at(m * 5.7, u, h - 0.62), r = 0.62, rows = Array.from({ length: 9 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const a = Math.PI * i / 8, b = Math.PI * j / 8, n = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), -Math.cos(a)]; return V.B.steel.v([q[0] + r * n[0], q[1] + r * n[1], q[2] + r * n[2]], n); }));
      V.B.steel.sheet(rows);
    }
    const gray = new THREE.MeshStandardMaterial({ color: '#4b4c4e', roughness: 0.55, metalness: 0.15 }), mats = { gray, steel: steel.polishedAO, dark: M.dark };
    return Object.assign([...W.meshes('strap end', mats), ...L.meshes('strap end 6', mats)], { own: [gray] });
  }
  return strapOf(size, FIGURES, { straps: dress, ends, cut, foot });
}
