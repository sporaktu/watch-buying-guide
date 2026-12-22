// The crown at 4 o'clock: thirty coarse teeth with round valleys, then a smooth polished collar and a plain polished end, faintly
// domed. Nothing is engraved on it (1260_4, 1260_9). Turned about +Z, then laid along D.crownA with its foot in the scoop.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D, DEG } from './dims.js';

const TEETH_END = 20.62;       // [R] the teeth stop here, along the axis (1260_9: a third of what stands out is smooth)
const DEEP = 0.3;              // [R] a valley's depth
const END_R = 2.18;            // [R] the end's radius: 0.83 of the crown's (1260_4)

export async function buildCrown({ F, report }) {
  const group = new THREE.Group(), R = D.crownR, x0 = D.crownX0, x1 = D.crownX1, n = D.crownTeeth;
  // A tooth: a narrow rounded land, a wide round valley. Teeth run out in a slope at both ends.
  const valley = (phi) => Math.pow(Math.abs(Math.sin(phi * n / 2)), 0.7);
  const teeth = lathe([[[R - 0.02, x0], [R, x0 + 0.35], [R, x0 + 1.1], [R, TEETH_END - 0.2], [R - 0.05, TEETH_END - 0.06], [R - 0.14, TEETH_END]]],
    { segs: n * 12, mod: (r, z, phi) => [r - DEEP * (1 - valley(phi)) * Math.min(1, Math.max(0, (TEETH_END - z) / 0.12)), z], shade: (r, z, phi) => 0.35 + 0.65 * valley(phi) });
  const collar = lathe([[[R - 0.34, TEETH_END - 0.02], [R - 0.14, TEETH_END]], [[R - 0.14, TEETH_END], [R - 0.11, TEETH_END + 0.08], [R - 0.13, x1 - 0.4], [R - 0.2, x1 - 0.24], [END_R + 0.02, x1 - 0.09]],
    [[END_R + 0.02, x1 - 0.09], [END_R, x1 - 0.06], [END_R - 0.06, x1 - 0.035]], [[END_R - 0.06, x1 - 0.035], [1.6, x1 - 0.016], [0.9, x1 - 0.005], [0, x1]]], { segs: n * 6, shade: () => 1 });
  const g = merge([teeth, collar]);
  g.rotateY(Math.PI / 2); g.rotateZ((90 - D.crownA) * DEG); g.translate(0, 0, D.crownZ);
  const m = new THREE.Mesh(g, F.polishedAO); m.name = 'crown'; group.add(m);
  if (x1 - TEETH_END < 0.3) (report.warnings = report.warnings || []).push('crown: no smooth collar is left');
  return { group };
}
