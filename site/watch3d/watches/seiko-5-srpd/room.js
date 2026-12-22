// What this watch's polished steel mirrors in the plain light: the kit's own studio with a pale cloth hung behind and below
// the watch. The studio is lit for the front; the case's underside, the back's ring and the clasp's ends face away from its
// lamps and mirrored bare dark walls, so they read as black where the dealer's back view shows bright steel. The lamps are the
// kit's own; only the bare walls between them and the two black cards are a little paler. The display case and the wrist view put their own rooms in place of this one.
import * as THREE from '../../vendor/three.module.js';
import { buildStudio } from '../../kit/env.js';

const WALL = 0.13;                  // the walls at their darkest (the kit's: 0.07), so that no facet of the crown guards or flanks goes black
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The cloth's light in direction (x, y, z), over the studio's walls: brightest high and to 3 o'clock, so that a flat face shades across. */
const cloth = (x, y, z) => smooth(-0.02, -0.4, z) * (0.3 + 0.17 * y + 0.1 * x + 0.05 * Math.sin(5 * y + 2 * x));

/** Returns { texture, dispose }; texture is for a polished material's envMap. */
export function paleStudio(renderer) {
  const studio = buildStudio(), g = new THREE.SphereGeometry(59.5, 64, 48), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i) / 59.5, p.getY(i) / 59.5, p.getZ(i) / 59.5], v = Math.max(WALL + 0.16 * ((y + 1) / 2) ** 1.5, cloth(x, y, z));
    col.set([v * 0.98, v * 0.99, v * 1.02], 3 * i);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // the studio's two black cards showed as a black oblong on the plain flank at 9: a dark grey here
  for (const o of studio.children) if (o.isMesh && !o.material.vertexColors && o.material.color.getHex() === 0) o.material.color.setScalar(WALL * 0.8);
  studio.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(studio, 0, 0.1, 200, { size: 512 });
  pmrem.dispose();
  studio.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return { texture: target.texture, dispose: () => target.dispose() };
}
