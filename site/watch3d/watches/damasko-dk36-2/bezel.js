// The fixed bezel, the flat sapphire level with its top, and the steel ring between the dial and the glass.
import * as THREE from '../../vendor/three.module.js';
import { lathe, arc, merge, flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
import { leastLight } from './finish.js';

const mesh = (g, m, name, shadow = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = shadow; return o; };
/** A cross-section [r, z] anticlockwise as separate smooth runs, each corner of it rounded by its third number. */
function corners(pts, steps = 5) {
  const runs = [], n = pts.length; let from = pts[0].slice(0, 2);
  for (let i = 1; i < n - 1; i++) {
    const a = pts[i - 1], p = pts[i], b = pts[i + 1], e = p[2] || 0.03, u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const s = [p[0] + u[0] / lu * e, p[1] + u[1] / lu * e], t = [p[0] + v[0] / lv * e, p[1] + v[1] / lv * e], bend = [];
    for (let k = 0; k <= steps; k++) { const w = k / steps, q = (c) => s[c] * (1 - w) ** 2 + 2 * p[c] * w * (1 - w) + t[c] * w * w; bend.push([q(0), q(1)]); }
    runs.push([from, s], bend); from = t;
  }
  runs.push([from, pts[n - 1].slice(0, 2)]);
  return runs;
}

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), t = D.glassTop, dark = F.deep.clone(); dark.side = THREE.DoubleSide;
  // anticlockwise: in under the foot, up the band, over the slope and the flat ring, down the crystal's seat
  const steel = lathe(corners([[17.5, D.bezelZ0], [D.bezelR, D.bezelZ0, 0.12], [D.bezelR - 0.05, D.bezelSlopeZ, 0.16], [D.bezelFlat, t, 0.16], [D.bezelIn, t, 0.07], [D.bezelIn, t - 1.2]]), { segs: 540 });
  group.add(mesh(steel, F.blast, 'bezel ring'));
  // the steel ring round the dial, leaning out as it rises, turned rather than blasted
  const ring = lathe([[[D.rehautR, D.rehautZ], [D.dialR + 0.02, D.scaleZ - 0.05]].map(p => p)], { segs: 240 });
  const rehaut = leastLight(new THREE.MeshPhysicalMaterial({ name: 'dial ring', color: 0x8b8c90, metalness: 1, roughness: 0.42 }), 0.9);
  group.add(mesh(ring, rehaut, 'dial ring', false));
  group.add(mesh(merge([lathe([[[D.bezelIn + 0.02, t - 0.16], [D.bezelIn + 0.02, D.rehautZ - 0.1]]], { segs: 160 }), flatRing(D.rehautR - 0.02, D.bezelIn + 0.03, D.rehautZ, { segs: 160 })]), dark, 'crystal seal', false));
  // the sapphire: a small polished chamfer round its edge, flat faces, only its reflections drawn
  const r = D.glassR, c = 0.14;
  const o1 = mesh(lathe([[[r, t - 0.5], [r, t - c]], [[r, t - c], [r - c, t + 0.005]], [[r - c, t + 0.005], [0, t + 0.005]]], { segs: 160 }), F.glass, 'crystal', false);
  const o2 = mesh(lathe([[[D.rehautR, t - D.glassThick], [0, t - D.glassThick]]], { segs: 96 }), F.glassInner, 'crystal inside', false);
  o1.renderOrder = 11; o2.renderOrder = 10;
  group.add(o1, o2);
  return { group };
}
