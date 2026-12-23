// The Ludwig's two backs. Ref. 236 (model.glass false): a closed, gently domed, polished steel back with NOMOS GLASHUETTE across its middle and
// LUDWIG 5027 round its lower edge. Ref. 237 (model.glass true): a polished ring with LUDWIG 7295 at 6 round a flat sapphire, and behind the
// glass a deep polished wall down to the movement. Read off maker/back.jpg and glass/237-back.jpg, each scaled by its own seam (D.backR).
// Built facing +Z, as you hold the watch to read its back, with heights h = -z; the group is turned half a turn at the end, so nothing is mirrored.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { calm } from './bezel.js';
import { engraving } from './crown.js';
import { nomos, town, monoArc } from './lettering.js';

const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), SEGS = 256;

export async function buildBack({ M, F, D, model, report }) {
  const group = new THREE.Group(), glass = !!(model && model.glass), H = (r) => -D.backFace(r); group.name = 'back';
  const add = (g, m, name, order = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !order; o.renderOrder = order; group.add(o); return o; };

  // --- the edge: an upright side in the case's opening and a rounded corner. NOT IN DIMS: [R] both pictures: the seam is two dark lines 0.14 apart, at 15.62 and
  // 15.48; the outer one is the joint (15.63 to 15.72), the inner one is built as a groove 0.05 wide where the face begins
  const R = D.backR - 0.02, RIM = 15.45, e = 0.05, h0 = H(RIM), steel = [], shade = [], full = { segs: SEGS, shade: () => 1 };
  const corner = span(0, Math.PI / 2, 6).map((a) => [R - e + e * Math.cos(a), h0 - e + e * Math.sin(a)]);
  steel.push(lathe([[[R, -0.05], [R, 0.05], ...corner, [RIM + 0.055, h0], [RIM + 0.05, h0 - 0.02]]], full));
  add(merge([lathe([[[R - 0.004, -0.3], [R - 0.004, 0]]], { segs: SEGS }), lathe([[[RIM + 0.06, h0 - 0.02], [RIM - 0.01, h0 - 0.02]]], { segs: SEGS })]), F.dark, 'back joint');

  // --- the face
  const inner = glass ? D.windowR + 0.06 : 0, rows = span(0, 1, 44).map((t) => { const r = glass ? RIM + (inner - RIM) * t * t : RIM * (1 - t); return [r, H(r)]; });
  steel.push(lathe([rows], full));
  const face = (x, y) => { const r = Math.hypot(x, y) || 1e-6, s = (H(r - 0.01) - H(r + 0.01)) / 0.02, l = Math.hypot(1, s); return [[x, y, H(r)], [s * x / r / l, s * y / r / l, 1 / l]]; };

  if (glass) {
    // the ring's inner edge, the dark hairline of the glass's seal
    const h1 = H(inner), low = -(D.backZ + D.backGlassT), W = D.windowR;
    steel.push(lathe([[[inner, h1], [inner - 0.012, h1 - 0.012], [inner - 0.015, h1 - 0.05]]], full));
    add(lathe([[[inner + 0.02, h1 - 0.05], [W - 0.03, h1 - 0.05]]], { segs: SEGS }), F.gasket, 'back glass seal');
    // behind the glass: the polished wall, in two steps as the picture has it, and the dark gap round the movement
    // NOT IN DIMS: [R] 237's picture, by radius: glass edge 12.35 to 12.2, a dark line at 12.1, a grey mirroring band to 11.75, dark to the movement. [E] their depths
    const deep = -(D.moveBottom + 0.02), a = W - 0.12, floor = deep - 0.62;      // the gap's floor lies under the heads of the two case screws, which reach over it
    shade.push(lathe([[[W + 0.02, low - 0.01], [a, low - 0.01]], [[a, low - 0.01], [a - 0.03, low - 0.1], [a - 0.04, low - 0.22]], [[a - 0.04, low - 0.22], [a - 0.13, low - 0.24]], [[a - 0.13, low - 0.24], [a - 0.3, deep]]], { segs: SEGS, shade: (r, h) => (r > a - 0.01 ? 1 : h > low - 0.23 ? 0.3 : 0.6 + 0.4 * Math.max(0, (h - deep) / (low - deep))) }));
    add(merge([lathe([[[a - 0.29, deep + 0.01], [a - 0.29, floor]], [[a - 0.28, floor], [D.moveR - 0.02, floor]]], { segs: SEGS })]), F.dark, 'back shadow');
    // the sapphire, standing 0.08 out of its ring
    const top = -D.backZ, shell = (m, k) => calm(m.clone(), k);
    add(lathe([[[W, h1 - 0.05], [W, top - 0.09], [W - 0.12, top - 0.004], [W - 0.15, top]], [[W - 0.15, top], [0, top]]], { segs: SEGS }), shell(M.crystal, 0.05), 'crystal back', 20);
    const under = lathe([[[W - 0.02, low], [0, low]]], { segs: 160 }); add(under, shell(M.crystalInner, 0.02), 'crystal back inner', 19);
  }
  add(merge(steel), F.steelBack, 'back polished'); if (shade.length) add(merge(shade), F.steelAO, 'back wall');

  // --- the engraving, all of it cut 0.13 wide. NOT IN DIMS: [R] every figure below off the two pictures, at 23.87 and 23.77 px a mm
  const cuts = glass
    ? [{ w: 10.9, h: 2.4, cx: 0, cy: -13.45, px: 150, cells: [48, 12], draw: (x) => monoArc(x, 'LUDWIG 7295', 13.81, 180, 0.83, { inward: true, weight: 0.15, span: 42.9 }) }]
    : [{ w: 13.3, h: 3.9, cx: 0, cy: -0.1, px: 150, cells: [48, 14], draw: (x) => {
      x.save(); x.translate(0, 0.87); nomos(x, 1.49, { weight: 0.125 }); x.restore();
      x.save(); x.translate(0.07, -1.22); town(x, 1.01, { weight: 0.125 }); x.restore();
    } }, { w: 10.9, h: 2.9, cx: -0.33, cy: -10.75, px: 150, cells: [40, 12], draw: (x) => monoArc(x, 'LUDWIG 5027', 11.3, 181.7, 0.93, { inward: true, weight: 0.14, span: 49.6 }) }];
  for (let i = 0; i < cuts.length; i++) {
    const { mesh } = await engraving(F, { ...cuts[i], at: face, deep: 0.05, seed: 11 + i, keep: ['nomos-ludwig-38-enamel', `back engraving ${glass ? 'glass' : 'steel'} ${i + 1}`, []] });
    mesh.name = `back engraving ${i + 1}`; group.add(mesh);
  }

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  report.back = { triangles };
  if (triangles > 60000) report.warnings.push(`back: ${triangles} triangles, over 60000`);
  group.rotation.y = Math.PI;
  return { group };
}
