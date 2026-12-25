// The sapphire: hardly arched across the watch as the front is, with a narrow polished bevel along its edge. It fills the foot of the window's slope.
// Two shells, both adding only their reflections: the upper face with its edge, and the under face seen through it. The kit's own low reflection is kept.
import * as THREE from '../../vendor/three.module.js';
import { GLASS_CORNER, crystalZ, frame, span, Skin } from './case.js';

const GAP = 0.015, BEVEL = 0.11, BEVEL_DROP = 0.09;      // [E] room to the window's wall; the bevel, about as wide as the dark line round the dial on the front picture

export async function buildCrystal({ M, D, report }) {
  const group = new THREE.Group(); group.name = 'crystal';
  const X = D.glassX - GAP, Y = D.glassY - GAP, r = GLASS_CORNER - GAP, shares = span(-1, 1, 8).slice(1, -1);
  const rim = frame(X, Y, r, shares, 5), top = frame(X - BEVEL, Y - BEVEL, r - BEVEL, shares, 5), bottom = (x) => crystalZ(x) - D.glassT, n = rim.length;
  const tilt = (x) => 2 * (D.glassTop - D.glassEdge) * x / D.glassX ** 2, rings = [1, 0.9, 0.75, 0.55, 0.35, 0.15, 0];
  const outside = new Skin(), inside = new Skin(), across = (loop, z, side) => (i, j) => { const t = rings[i], x = loop[j][0] * t, y = loop[j][1] * t; return { p: [x, y, z(x)], n: [side * tilt(x), 0, side], uv: [x / 20 + 0.5, y / 20 + 0.5] }; };
  outside.grid(rings.length, n, across(top, crystalZ, 1), { closed: true });
  outside.grid(2, n, (i, j) => { const [x, y, nx, ny] = (i ? rim : top)[j]; return { p: [x, y, crystalZ(top[j][0]) - (i ? BEVEL_DROP : 0)], n: [nx * BEVEL_DROP, ny * BEVEL_DROP, BEVEL], uv: [j / n, i] }; }, { closed: true });
  outside.grid(2, n, (i, j) => { const [x, y, nx, ny] = rim[j]; return { p: [x, y, i ? bottom(x) : crystalZ(top[j][0]) - BEVEL_DROP], n: [nx, ny, 0], uv: [j / n, i] }; }, { closed: true });
  inside.grid(rings.length, n, across(rim, bottom, -1), { closed: true });
  for (const [name, skin, m] of [['crystal, outside', outside, M.crystal], ['crystal, inside', inside, M.crystalInner]]) { const o = new THREE.Mesh(skin.geometry(), m); o.name = name; group.add(o); }
  const triangles = outside.triangles + inside.triangles, least = bottom(X);
  if (triangles > 3000) report.warnings.push(`crystal: ${triangles} triangles, over 3000`);
  if (least - D.handsTop < 0.08) report.warnings.push(`crystal: its under side is ${(least - D.handsTop).toFixed(2)} from the hands' pin at its edge`);
  report.crystal = { triangles, draws: 2 };
  return { group };
}
