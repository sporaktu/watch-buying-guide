// The bezel: a domed ring that follows the case's bow along its length, the wall inside it, and the crystal over it. The ring is a
// part of its own (one section carried round the drop), so that another bezel can take its place.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { D, dropAt, footZ, lipZ, crystalZ } from './dims.js';

const N = 220, TAU = Math.PI * 2;

function buildBezel({ model, trim }) {
  const group = new THREE.Group(); group.name = 'bezel'; const metal = trim(model).metal;
  // [share of the way from the outer edge to the opening, share of the rise from the band's top to the lip, or mm from the foot]
  const run = [[0.12, 'z', 0], [0, 'z', 0], [0, 'z', D.bandH - 0.1], [0.03, 'r', 0.06], [0.12, 'r', 0.24], [0.28, 'r', 0.52], [0.5, 'r', 0.8], [0.72, 'r', 0.96], [0.88, 'r', 1], [0.97, 'r', 0.97], [1, 'r', 0.9]];
  const ring = gridGeo(run.length, N, (i, j, out) => {
    const f = TAU * j / N, [q, kind, v] = run[i], o = dropAt(D.RIM, f), p = dropAt(D.OPENING, f), foot = footZ(o[1]), lip = lipZ(p[1]);
    out[0] = o[0] + (p[0] - o[0]) * q; out[1] = o[1] + (p[1] - o[1]) * q; out[2] = kind === 'z' ? foot + v : foot + D.bandH + (lip - foot - D.bandH) * v;
  }, null, { closedJ: true, flip: true });
  const a = new THREE.Mesh(ring, metal); a.name = 'bezel ring'; group.add(a);
  const wall = gridGeo(4, N, (i, j, out) => { const f = TAU * j / N, p = dropAt(D.OPENING, f), z = lipZ(p[1]) - 0.1, q = dropAt(D.OPENING, f, D.dialInset * i / 3); out[0] = q[0]; out[1] = q[1]; out[2] = z + (D.dialZ - 0.1 - z) * i / 3; }, null, { closedJ: true, flip: true });
  const b = new THREE.Mesh(wall, metal); b.name = 'bezel wall'; group.add(b);
  return { group };
}

function buildCrystal({ M }) {
  const group = new THREE.Group(); group.name = 'crystal';
  const dome = (inset, drop) => gridGeo(24, 120, (i, j, out) => { const f = TAU * j / 120, p = dropAt(D.OPENING, f, inset), t = Math.sin(i / 23 * Math.PI / 2); out[0] = D.C[0] + (p[0] - D.C[0]) * t; out[1] = D.C[1] + (p[1] - D.C[1]) * t; out[2] = crystalZ(out[0], out[1]) - drop; }, null, { closedJ: true, flip: false });
  const top = new THREE.Mesh(dome(0.02, 0), M.crystal), low = new THREE.Mesh(dome(0.1, D.crystal.thick), M.crystalInner);
  top.name = 'crystal'; low.name = 'crystal inner'; top.renderOrder = 6; low.renderOrder = 5; group.add(low, top);
  return { group };
}
export default { buildBezel, buildCrystal };
