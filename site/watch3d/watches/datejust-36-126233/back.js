// The screwed case back, all steel and plain (a Datejust 36 has nothing engraved outside). Ring sizes are shares of the
// outer radius read off caseback-2.jpg (the 41 mm sibling, same style); depths from jubilee-side-1.jpg.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, flatRing } from '../../kit/geo.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { D } from './dims.js';

const TEETH = 144;        // NOT IN DIMS: dims has 76; caseback-2 has a 7.8 px pitch on a 182 px radius, about 147
const DISC_R = 9.7;       // NOT IN DIMS: flat disc, 0.60 of the outer radius
const BAND_IN = [12.6, -1.66], BAND_OUT = [13.45, -0.95]; // NOT IN DIMS: the sloping toothed band, [r, z]
const RIDGE = 0.3;        // NOT IN DIMS: tooth height off the band

/** The maker's-key teeth: sharp roofs running down the sloping band, pointed at both ends. */
function teeth() {
  const dr = BAND_OUT[0] - BAND_IN[0], dz = BAND_OUT[1] - BAND_IN[1], l = Math.hypot(dr, dz), nr = dz / l, nz = -dr / l;
  // rows across the band: [share along it, height] for a ridge line and for a valley line
  const ridge = [[0, 0], [0.02, 0], [0.16, RIDGE], [0.84, RIDGE], [0.98, 0], [1, 0]];
  const valley = [[0, 0], [0.18, 0], [0.2, 0], [0.8, 0], [0.82, 0], [1, 0]];
  const pos = [], col = [];
  const at = (j, i) => {
    const top = j & 1, [s, h] = (top ? ridge : valley)[i], a = Math.PI * j / TEETH;
    const r = BAND_IN[0] + dr * s + nr * h, z = BAND_IN[1] + dz * s + nz * h;
    const g = i === 0 || i === 5 ? 0.85 : top && h > 0 ? 1 : 0.42;
    return { p: [r * Math.cos(a), r * Math.sin(a), z], g };
  };
  const tri = (...v) => { for (const q of v) { pos.push(...q.p); col.push(q.g, q.g, q.g); } };
  for (let j = 0; j < 2 * TEETH; j++) for (let i = 0; i < 5; i++) {
    const a = at(j, i), b = at(j + 1, i), c = at(j + 1, i + 1), d = at(j, i + 1);
    // anticlockwise seen from the back and outside
    tri(a, b, c); tri(a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}

export function buildBack({ M, report }) {
  const group = new THREE.Group();
  const segs = 192, R = D.backR, z = D.backZ;
  const satin = lathe([
    [[13.65, -0.93], [14.7, -0.85]],          // satin ring
    [[14.92, -0.66], [15.92, -0.52]],         // satin rim
    [[R, 0.2], [0, 0.2]],                     // closed inside the mid-case
  ], { segs });
  const polished = lathe([
    [[DISC_R, z], [DISC_R + 0.08, z + 0.035], [DISC_R + 0.16, z + 0.02]], // edge of the disc
    [[DISC_R + 0.16, z + 0.02], [12.5, -1.71], BAND_IN],                  // sloping ring
    [BAND_OUT, [13.53, -0.99], [13.6, -0.98], [13.65, -0.93]],
    [[14.7, -0.85], [14.78, -0.83], [14.8, -0.76]],
    [[14.8, -0.76], [14.81, -0.69], [14.85, -0.665], [14.92, -0.66]],     // the step between ring and rim
    [[15.92, -0.52], [16.06, -0.47], [16.15, -0.37], [R, -0.22], [R, 0.2]],
  ], { segs });
  // planar UVs: U runs along X, the grain from 9 to 3 o'clock
  const disc = flatRing(0, DISC_R, z, { segs, down: true, tile: BRUSH_TILE });
  const cut = teeth();
  group.add(new THREE.Mesh(satin, M.satin), new THREE.Mesh(polished, M.polished), new THREE.Mesh(disc, M.brushed), new THREE.Mesh(cut, M.polishedAO));
  if (Math.abs(z - Math.min(...[satin, polished, disc, cut].map(g => (g.computeBoundingBox(), g.boundingBox.min.z)))) > 0.01)
    (report.warnings ||= []).push('back: lowest point is not backZ');
  return { group };
}
