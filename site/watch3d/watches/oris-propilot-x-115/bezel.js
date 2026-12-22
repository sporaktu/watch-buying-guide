// The bezel with its 120 leaning flutes, the slotted flange between crystal and dial, and the front crystal.
import * as THREE from '../../vendor/three.module.js';
import { lathe, DEG, BRUSH_TILE } from '../../kit/geo.js';
import { D } from './dims.js';
import { ribbed } from './solid.js';

export function buildBezel({ M, F }) {
  const group = new THREE.Group();
  const add = (g, m, { name = '', cast = true } = {}) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = cast; group.add(o); return o; };

  // --- bezel: a foot, the fluted cone, a steep narrow rim and the wide brushed face
  const cone = ribbed([[D.fluteLowR, D.fluteLowZ], [D.fluteR, D.fluteZ]], { n: D.flutes, share: 0.26, depth: 0.2, lean: -D.fluteLean * DEG, at: D.fluteLean * DEG, bevel: 0.035 });
  add(cone.rib, F.ti); add(cone.groove, F.tiBlast);
  const cb = 0.05, A = [D.faceOutR, D.faceOutZ], B = [D.faceBreakR, D.faceBreakZ], C = [D.faceInR, D.faceInZ];
  const to = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
  add(lathe([[to(A, B, cb), to(B, A, cb)], [to(B, C, cb), to(C, B, 0.08)]], { segs: 240 }), F.ti);
  add(lathe([
    [[D.bezelR - 0.05, D.fluteLowZ - 0.12], [D.fluteLowR, D.fluteLowZ]],           // the foot's upper corner
    [[A[0], A[1] - 0.12], A, to(A, B, cb)], [to(B, A, cb), B, to(B, C, cb)],       // both edges of the rim
    [to(C, B, 0.08), [C[0], C[1] - 0.05], [C[0], C[1] - 0.12]],
  ], { segs: 240 }), F.edge);
  const edges = add(cone.edge, F.edge); edges.castShadow = false;
  // the foot, the underside, the groove floors' way in under the rim, and the wall down to the flange
  add(lathe([
    [[D.bezelR, D.bezelLowZ + 0.2], [D.bezelR, D.fluteLowZ - 0.17], [D.bezelR - 0.05, D.fluteLowZ - 0.12]],
    [[D.bezelR - 0.7, D.bezelLowZ + 0.15], [D.bezelR - 0.05, D.bezelLowZ + 0.15], [D.bezelR, D.bezelLowZ + 0.2]],
  ], { segs: 240 }), F.ti);
  add(lathe([[[D.bezelR - 0.68, D.bezelLowZ - 0.5], [D.bezelR - 0.68, D.bezelLowZ + 0.2]]], { segs: 160 }), F.gap);   // the dark line all round between the bezel and what lies under it
  add(lathe([[[D.fluteR - 0.02, D.fluteZ - 0.25], [A[0], A[1] - 0.12]], [[D.fluteLowR - 0.3, D.fluteLowZ - 0.05], [D.bezelR - 0.05, D.fluteLowZ - 0.12]].reverse(), [[C[0], C[1] - 0.12], [D.flangeTopR + 0.12, D.flangeTopZ - 0.1]]], { segs: 160 }), F.tiBlast);

  // --- flange: blasted like the dial, slots in its outer part
  const slope = ribbed([[D.flangeTopR + 0.1, D.flangeTopZ + 0.06], [D.flangeBreakR, D.flangeBreakZ]], { n: D.flangeRibs, share: 0.13, depth: 0.13, lean: 1.8 * DEG, at: -1.8 * DEG + 90 * DEG, bevel: 0.03, across: 4 });
  const pits = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / BRUSH_TILE, p.getY(i) / BRUSH_TILE); return g; };
  add(pits(slope.rib), F.flange); add(pits(slope.groove), F.dial); add(pits(slope.edge), F.flange);
  add(pits(lathe([[[D.flangeBreakR, D.flangeBreakZ], [D.flangeLowR, D.flangeLowZ]], [[D.flangeBreakR + 0.12, D.flangeBreakZ - 0.13], [D.flangeBreakR, D.flangeBreakZ]]], { segs: 180 })), F.flange);

  // --- crystal, domed on both sides
  const dome = (r, z0, z1) => Array.from({ length: 15 }, (_, i) => { const t = 1 - i / 14; return [Math.max(0.001, r * t), z1 - (z1 - z0) * t * t]; });
  add(lathe([[[D.glassR, D.glassEdgeZ - 0.12], [D.glassR, D.glassEdgeZ]], dome(D.glassR, D.glassEdgeZ, D.glassTop)], { segs: 120 }), M.crystal, { name: 'crystal outer', cast: false });
  add(lathe([dome(D.glassR - 0.1, D.glassInEdge, D.glassInTop)], { segs: 120 }), M.crystalInner, { name: 'crystal inner', cast: false });
  return { group };
}
