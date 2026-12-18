// Watch-specific colours and materials for the Rolex GMT-Master II 126720VTNR ("Sprite").
// Colours sampled directly from official Rolex renders (front.png, three-quarter.jpg) and lume.jpg.
// Steel finishes (M.polished, M.brushed, M.satin, M.rhodium) stay unchanged from kit/materials.js.
import * as THREE from '../../vendor/three.module.js';

export const PALETTE = {
  cerachromGreen: '#005224',   // [R] deep Rolex Sprite green matching dark-gloss ceramic on front.png & three-quarter.jpg
  cerachromBlack: '#040506',   // [R] deep gloss black ceramic upper bezel half (18–24–6), matching black lacquer dial
  bezelPlatinum: '#c6cbd2',    // [R] recessed frosted satin grey-white platinum PVD moulded bezel numerals (not bright flat white)
  gmtGreen: '#006734',         // [R] green lacquer 24-hour GMT hand shaft (sampled directly on front.png)
  dialBlack: '#030304',        // [R] gloss black lacquer dial plate
  dialInk: '#f3f2ec',          // [R] crisp white dial print (including GMT-MASTER II)
  dateBg: '#f4f3ee',           // [R] matte white date disc
  dateInk: '#141517',          // [R] crisp black date numerals
  chromalight: '#12b8ff',      // [R] Chromalight blue glow sampled from lume.jpg (median mid-glow hue #02c7ff)
};

/**
 * Configure M.lume for night view and return watch-specific materials.
 * Tagged materials glow in the night view; untagged materials go dark.
 * Call once inside index.js build(), before building any part.
 */
export function makeFinish(M) {
  // Tag M.lume BEFORE any part clones it, so markers and all 4 hands' lume glow Chromalight blue at night.
  // Bezel numerals do NOT use M.lume (they do not glow on the real watch).
  M.lume.userData.lume = { color: PALETTE.chromalight, strength: 1.0 };

  const gmtGreen = new THREE.MeshPhysicalMaterial({
    name: 'gmtGreenLacquer',
    color: PALETTE.gmtGreen,
    metalness: 0.05,
    roughness: 0.22,
    clearcoat: 0.7,
    clearcoatRoughness: 0.14,
  });

  return { gmtGreen };
}
