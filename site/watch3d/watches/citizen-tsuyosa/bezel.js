// The bezel: a brushed neck, then a ring with an upright edge and one broad polished slope in to the crystal; inside it the crystal's
// gasket and the ledge the crystal sits on. Turned. The rehaut inside is dial.js's.
import * as THREE from '../../vendor/three.module.js';
import { lathe, arc } from '../../kit/geo.js';
import { D } from './dims.js';

const EASE = 0.07;     // [R] the bezel's edges are softly broken: they draw a fine bright line (1260_4)
const SLOPE = Math.atan2(D.bezelTop - D.bezelWideZ, D.bezelR - D.bezelInR);

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  add(lathe([[[D.grooveR, D.topZ - 0.1], [D.grooveR, D.topZ + 0.12], [D.grooveR, D.bezelZ0 - 0.1], [D.grooveR, D.bezelZ0 + 0.1]]], { segs: 220, shade: (r, z, p, t) => [0.4, 0.75, 0.6, 0.35][Math.round(t * 3)] }), F.brushedAO, 'bezel neck');
  const R = D.bezelR, zw = D.bezelWideZ, r1 = D.bezelInR, zt = D.bezelTop, up = Math.PI / 2 - SLOPE;   // the slope faces `up` from +X
  const wide = arc(R - EASE, zw - EASE * Math.tan(up / 2), EASE, 0, up, 5), top = arc(r1 + EASE * 0.7, zt - EASE * 1.25, EASE, up, Math.PI * 0.75, 6);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], a = wide[wide.length - 1], b = top[0];
  add(lathe([
    [[D.grooveR - 0.1, D.bezelZ0], [R - 0.05, D.bezelZ0]],
    [[R - 0.05, D.bezelZ0], [R - 0.012, D.bezelZ0 + 0.014], [R, D.bezelZ0 + 0.05], [R, D.bezelZ0 + 0.09], [R, zw - 0.12], ...wide, mix(a, b, 0.03), mix(a, b, 0.5), mix(a, b, 0.97), ...top],
    [top[top.length - 1], [r1 - 0.02, zt - 0.22], [r1 - 0.02, D.glassUnder - 0.1]],
  ], { segs: 260 }), F.polished, 'bezel');
  add(lathe([[[r1, zt - 0.2], [D.glassR - 0.02, zt - 0.2]]], { segs: 160 }), M.gasket, 'bezel gasket');
  // The ledge under the crystal's rim: steel in the shade, seen as the thin grey ring outside the rehaut.
  add(lathe([[[r1, D.rehautZ + 0.01], [D.rehautR - 0.06, D.rehautZ + 0.01]]], { segs: 160 }), F.rehaut, 'bezel ledge');
  return { group };
}
