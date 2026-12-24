// The Calatrava's back: the fine groove under the bowl, the plain polished ring (a flat band, a crease, a slope down to the glass), the sapphire
// standing out of it, and behind the glass a gold lip round the movement so that nothing is open. The real ring carries no words.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { calm } from './bezel.js';
import { roomy, glow, KEEP } from './case.js';

// NOT IN DIMS: [R] the straight backs of both versions, unrolled round the middle at 39.4 px a mm: the ring ends at 16.12 (dims: 15.72); from there to 15.76
// one looks through the glass's sloping edge, which the side pictures show leaning in at 45 degrees; a gold lip lies behind the glass at 15.35 to 15.5
const RING_IN = 16.12, GLASS_FOOT = 16.05, LIP = [15.36, 15.5];

export function buildBack({ M, F, D, report }) {
  const group = new THREE.Group(), own = []; group.name = 'back';
  const add = (g, m, name, glass = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); };
  // NOT IN DIMS: [R] side picture: the groove over the ring is 0.05 wide (dims: 0.12, with its rounded lips)
  const [a0, b, c, d, e] = D.backRing, a = [a0[0] - 0.02, D.bowl[D.bowl.length - 1][1] - 0.05], lip = [a0[0], a[1] - 0.02], zIn = d[1] + (e[1] - d[1]) * (d[0] - RING_IN) / (d[0] - e[0]);
  const bulge = (p, q, h, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - h * 4 * t * (1 - t)]; });
  // [R] both backs: what shows through the glass's sloping edge is the ring's own gold, with a bright line where the slope meets the glass's face
  const seat = [[[LIP[1] + 0.02, -0.76], [15.72, -0.8]], [[15.72, -0.8], [15.75, -0.84], [15.79, -0.86], [15.83, -0.85]], [[15.83, -0.85], [GLASS_FOOT + 0.05, -1.36]]];
  // a big light over the upper left as one looks at the back: the flat band runs from near white there to brown at the lower right [R]
  const metal = roomy(F.gold.clone(), { box: 0.5, shade: KEEP, floor: 'mix( 0.27, 1.9, smoothstep( -0.32, 0.42, 0.64 * way.x + 0.77 * way.y ) )' }); own.push(metal);
  // --- the ring, listed from the glass outwards; each of its two broad faces is a hair fuller in the middle, as a polished one is
  const hold = -0.76, runs = [
    [[RING_IN, hold], [RING_IN, zIn + 0.03]], [[RING_IN, zIn + 0.03], [RING_IN + 0.01, zIn + 0.008], [RING_IN + 0.03, zIn]],
    bulge([RING_IN + 0.03, zIn], d, 0.018), bulge(d, c, 0.026), [c, [c[0] + 0.08, c[1] + 0.03], [b[0] - 0.02, b[1] - 0.05], b, lip, a], [a, [18.3, a[1]]],
    // behind the glass: the seat, and the lip round the movement
    [[LIP[0], -0.6], [LIP[0], hold - 0.03]], [[LIP[0], hold - 0.03], [(LIP[0] + LIP[1]) / 2, hold - 0.045], [LIP[1], hold - 0.03]], [[LIP[1], hold - 0.03], [LIP[1] + 0.02, hold]],
  ];
  add(merge([glow(lathe(runs, { segs: 144 })), glow(lathe([[[D.backJoint - 0.03, a[1] - 0.05], [D.backJoint - 0.03, -0.75]]], { segs: 144 }), 0.3, 0.4), glow(lathe(seat, { segs: 120 }), (x, y) => (Math.hypot(x, y) > 15.74 && Math.hypot(x, y) < 15.84 ? 1.8 : 0.62))]), metal, 'back ring');
  add(lathe([[[GLASS_FOOT + 0.02, zIn + 0.1], [RING_IN + 0.02, zIn + 0.1]]], { segs: 120 }), F.gasket, 'back gasket');
  // --- the glass, a clear plate: face on it adds next to nothing
  const glass = calm(M.crystal.clone(), 0.045); own.push(glass);
  const z = D.backGlassZ, R = D.backGlassR, foot = zIn + 0.1, dome = (r) => z + 0.03 * (r / R) ** 2, lean = [[R - 0.16, dome(R - 0.16)], [R - 0.06, z + 0.045], [R + 0.02, z + 0.11], [GLASS_FOOT, z + 0.44], [GLASS_FOOT, foot]];
  add(lathe([Array.from({ length: 9 }, (_, i) => { const r = (R - 0.16) * i / 8; return [r, dome(r)]; }), lean], { segs: 128 }), glass, 'crystal back', 18);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  if (triangles > 12000) report.warnings.push(`back: ${triangles} triangles, over 12000`);
  if (z + D.backGlassT > D.moveBottom - 0.2) report.warnings.push('back: the glass touches the movement');
  report.back = { triangles };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
