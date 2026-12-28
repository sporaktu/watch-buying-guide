// The domed sapphire over the dial and the brushed rehaut round it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, DEG } from '../../kit/geo.js';
import { D as DATE } from './dims.js';

const BLUE = [0.16, 0.34, 0.56];   // what the foot of the rehaut mirrors of the dial
const dome = (r, zEdge, zTop, R) => { const s = (R * R + (zTop - zEdge) ** 2) / (2 * (zTop - zEdge)); return zTop - (s - Math.sqrt(s * s - r * r)); };

/** D: the watch's sizes, tint(k, mark): the rehaut's colour from its top (0) to its foot (1), mark 1 beside an hour marker. The Date's own unless given. */
export async function buildGlass({ M, F, report, D = DATE, tint: paint = (k, mark) => BLUE.map((v) => 1 + (v - 1) * (0.85 * k ** 0.7 * (1 - 0.6 * mark))) }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; if (order) m.renderOrder = order; group.add(m); return m; };
  const R = D.glassR, e = 0.32, segs = 200, inTop = D.glassUnderZ + 0.45;

  // Turned: the grain runs round it. The dial lies at its foot, so its lower part mirrors blue, and the hour markers a pale block each.
  const ring = lathe([Array.from({ length: 7 }, (_, i) => [D.rehautR1 + (D.rehautR0 - D.rehautR1) * i / 6, D.rehautZ1 + (D.dialZ - 0.15 - D.rehautZ1) * i / 6])], { segs: 360 });
  const p = ring.attributes.position, tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const deg = Math.atan2(p.getX(i), p.getY(i)) / DEG, off = Math.abs(deg - 30 * Math.round(deg / 30)), k = 1 - Math.max(0, Math.min(1, (p.getZ(i) - D.dialZ) / (D.rehautZ1 - D.dialZ)));
    const mark = Math.max(0, Math.min(1, 3.4 - off));
    paint(k, mark).forEach((v, j) => { tint[3 * i + j] = v; });
  }
  ring.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  add(ring, F.rehaut, 'rehaut');
  add(lathe([[[R + 0.16, D.rehautZ1], [D.rehautR1 - 0.02, D.rehautZ1]]], { segs: 160 }), F.frost, 'glass seat');
  add(lathe([[[D.insertR0 + 0.02, D.insertZ0 - 0.02], [D.insertR0 + 0.02, D.rehautZ1 - 0.02]]], { segs }), F.bright, 'glass wall');   // the bore the glass sits in: without it a low look goes right through
  add(lathe([[[R + 0.16, D.glassEdgeZ - 0.32], [R - 0.01, D.glassEdgeZ - 0.32]]], { segs: 160 }), F.engrave, 'glass gasket');

  // Outside: a bevelled edge standing just over the bezel, then the dome. Inside: a flatter dome.
  const quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const zE = D.glassEdgeZ + 0.12, n = 16, top = [], under = [];
  for (let i = 0; i <= n; i++) top.push([(R - e) * (1 - i / n), dome((R - e) * (1 - i / n), zE + 0.06, D.glassTopZ, R - e)]);
  for (let i = 0; i <= n; i++) under.push([(R - 0.04) * i / n, dome((R - 0.04) * i / n, D.glassUnderZ, inTop, R - 0.04)]);
  add(lathe([[[R, D.glassUnderZ], [R, zE - 0.12]], [[R, zE - 0.12], [R - e, zE + 0.06]]], { segs }), M.crystal, 'crystal edge', 20);
  add(lathe([top], { segs: 128 }), quiet(M.crystal, 0.045), 'crystal', 20);
  add(lathe([under], { segs: 128 }), quiet(M.crystalInner, 0.015), 'crystal underside', 19);
  if (top[0][1] >= D.glassTopZ) report.warnings.push('glass: the dome is upside down');
  return { group };
}
