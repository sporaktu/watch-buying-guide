// The metals of the Serpenti Tubogas. Every face of case, bezel, crown and bracelet is polished; there is no brushed steel on it.
import * as THREE from '../../vendor/three.module.js';
import { COLORS } from '../../kit/materials.js';

// Bulgari's pink gold: green 0.58 and blue 0.38 of red in linear light, over the middle tones of its own pictures of 102123 and 103708.
export const ROSE = 0xf0bc9c;

/** trims.steel and trims.rose: { metal, coil (with vertex shading), edge (small facets: markers and hands) }. */
export function makeTrims(M) {
  const set = (color) => {
    const metal = (roughness, more) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
    return { metal: metal(0.055), coil: metal(0.07, { vertexColors: true }), edge: metal(0.06) };
  };
  return { steel: set(COLORS.steel), rose: set(ROSE) };
}
