// The bezel: a domed polished ring that follows the case's bow along its length, the wall inside it, and the crystal over it. The ring
// is a part of its own (one section carried round the drop), so that another bezel can take its place.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { through } from '../../kit/through.js';
import { D, dropAt, footZ, lipZ, crystalZ } from './dims.js';

const N = 300, TAU = Math.PI * 2;

// The face from the band's top to the crest: [share of the bezel's width, share of the rise].  [R] the side picture's outline at 12 and 6
const face = through([[0, 0], [0.012, 0.09], [0.035, 0.2], [0.08, 0.31], [0.2, 0.475], [0.4, 0.67], [0.6, 0.835], [0.76, 0.95], [0.87, 1]]);
const CREST = 0.87;

/** The section at f: rows of [share of the width, height], from under the foot, up the band, over the face and down to the lip. */
export const ROWS = (() => {
  const rows = [[0.1, 'foot', 0.02], [0.02, 'foot', 0], [0.004, 'foot', 0.03], [0, 'foot', 0.09], [0, 'foot', 0.4], [0, 'foot', 0.75], [0, 'foot', D.bandH - 0.06]];
  for (const t of [0, 0.006, 0.014, 0.024, 0.036, 0.052, 0.075, 0.105, 0.15, 0.2, 0.27, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.81, CREST]) rows.push([t, 'face', face(t)]);
  for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; rows.push([CREST + (1 - CREST) * Math.sin(a), 'roll', 1 - Math.cos(a)]); }
  return rows;
})();
/** A point of the ring: row i, f radians from 12 o'clock. */
export function ringAt(i, f, out) {
  const [t, kind, v] = ROWS[i], o = dropAt(D.RIM, f), p = dropAt(D.OPENING, f), foot = footZ(o[1]), base = foot + D.bandH, top = lipZ(f) + D.roll;
  out[0] = o[0] + (p[0] - o[0]) * t; out[1] = o[1] + (p[1] - o[1]) * t;
  out[2] = kind === 'foot' ? foot + v : kind === 'face' ? base + (top - base) * v : top - D.roll * v;
  return out;
}

function buildBezel({ model, trim }) {
  const group = new THREE.Group(); group.name = 'bezel'; const metal = trim(model).metal;
  const a = new THREE.Mesh(gridGeo(ROWS.length, N, (i, j, out) => ringAt(i, TAU * j / N, out), null, { closedJ: true }), metal); a.name = 'bezel ring'; group.add(a);
  const wall = gridGeo(5, N, (i, j, out) => {
    const f = TAU * j / N, z = lipZ(f) + 0.02, q = dropAt(D.OPENING, f, D.dialInset * i / 4); out[0] = q[0]; out[1] = q[1]; out[2] = z + (D.dialZ - 0.12 - z) * i / 4;
  }, null, { closedJ: true });
  const b = new THREE.Mesh(wall, metal); b.name = 'bezel wall'; group.add(b);
  return { group };
}

function buildCrystal({ M }) {
  const group = new THREE.Group(); group.name = 'crystal';
  const dome = (inset, drop) => gridGeo(26, 160, (i, j, out) => {
    const f = TAU * j / 160, p = dropAt(D.OPENING, f, inset), t = Math.sin(i / 25 * Math.PI / 2);
    out[0] = D.C[0] + (p[0] - D.C[0]) * t; out[1] = D.C[1] + (p[1] - D.C[1]) * t; out[2] = crystalZ(out[0], out[1]) - drop;
  }, null, { closedJ: true, flip: true });
  const clear = (m, strength) => { const c = m.clone(); c.specularIntensity = strength; return c; }, glass = [clear(M.crystal, 0.022), clear(M.crystalInner, 0.01)];
  const top = new THREE.Mesh(dome(0.02, 0), glass[0]), low = new THREE.Mesh(dome(0.1, D.crystal.thick), glass[1]);
  top.name = 'crystal'; low.name = 'crystal inner'; top.renderOrder = 6; low.renderOrder = 5; group.add(low, top);
  return { group, dispose() { for (const m of glass) m.dispose(); } };
}
export default { buildBezel, buildCrystal };
