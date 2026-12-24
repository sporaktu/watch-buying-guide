// Placeholder with a first rough outline: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { H, AXES } from './movement-data.js';
import { Bag, smooth, slab, sink, circle, screw, pin, jewel, engrave, arcPts } from './movement-parts.js';

export async function buildBridges({ S }) {
  const group = new THREE.Group(), bag = new Bag();
  slab(bag, circle([0, 0], 14.8, 200), { h: [0, H.floor], top: S.perlage, edge: S.bevel });
  const pp = [...arcPts([0, 0], 14.1, 44, 95), [-1.35, 14.05, 1], [-0.6, 12.8], [0.5, 12.2], [1.1, 11.8], [1.2, 11.2], [0.95, 10.75, 1], [2.1, 9.95], [2.6, 9.2], [3.3, 9.0], [4.3, 9.15], [6.45, 8.9, 1], [6.9, 9.55], [7.6, 9.7], [8.9, 9.3], [10.25, 9.85, 1]].map((p, i, l) => (i === 0 ? [p[0], p[1], 1] : p));
  slab(bag, smooth(pp), { holes: [sink(AXES.hammer, 0.58), sink([4.93, 9.8], 0.48), sink([1.6, 10.97], 0.2), sink([5.98, 9.68], 0.2)], h: H.bridges, top: S.stripes, edge: S.bevel });
  jewel(bag, S, AXES.hammer, 0.58, H.bridges[1] - 0.02); screw(bag, S, [4.93, 9.8], 0.48, H.screw - 0.02, 108); pin(bag, S, [1.6, 10.97], 0.2, H.bridges[1]); pin(bag, S, [5.98, 9.68], 0.2, H.bridges[1]);
  slab(bag, smooth([[-10.7, -8.5, 1], [-9, -7], [-7.4, -7.5], [-6.7, -8.2], [-6.4, -10.5], [-5.9, -12], [-6, -13, 1], [-9.4, -10.6]]), { h: [H.low[0], 3.3], top: S.stripes, edge: S.bevel });
  engrave(bag, S.cut, [[[1.2, 12.9], [1.35, 13.6], [1.75, 13.55], [1.9, 13.3], [1.7, 13.15], [1.28, 13.2]], [[2.2, 12.8], [2.6, 13.5], [2.75, 12.7]]], H.bridges[1], 0.11);
  bag.into(group, 'bridges'); return { group };
}
