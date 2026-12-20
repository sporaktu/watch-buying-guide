// This watch's own colours and the one place the lume is declared. The steel is the kit's (M.polished, M.brushed, M.satin,
// M.polishedAO, M.rehaut, M.gasket); what is added here is the green lacquer of the dial, the white of its print and of the
// applied markers' inlays, and the colour the lume glows at night. Numbers are sRGB read off the maker's pictures
// (research/watch3d/oyster-perpetual-41-sonnet.md, "Measured on the pictures").
//
// Lume. Rolex's Chromalight: the hour markers' inlays and the hour and minute hands' inlays glow blue for hours. The
// seconds hand carries no lume, as on the real watch. The glowing parts are all M.lume and nothing else on this watch
// is. The tag below is what the night view reads; no part sets it, so there is one place to change it.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  // Lacquer: the maker says six layers, varnished and polished. In the front picture the face is #005e32 at its middle and
  // #004c28 at its edge (a soft darkening to the rim); the flat dial picture without a crystal reads #0f6a3e. The model is
  // lit by the kit's studio and sits under a crystal, so the base is set to the flat picture's value.
  dial: '#0f6a3e',        // [R] the face
  dialEdge: '#0a5230',    // [R] the darkening towards the rim (the dial painter blends to this)
  print: '#f1f2ee',       // [R] pad-printed wording and the minute track: white, a hair off pure
  rehautGreen: '#aebdb5', // [R] the rehaut ring seen through the crystal: pale, greyed green
  lumeDay: '#fbfcf9',     // [R] the inlays of markers and hands in daylight: white (the maker's pictures read 240-248 each channel)
  glow: '#2e9bff',        // [R] Chromalight blue, from the maker's glow picture (it reads blue-cyan there)
};

const lin = (hex) => new THREE.Color(hex);

/** Tag the kit's lume material and return this watch's own materials. Call once per build; parts clone before giving a map. */
export function makeFinish(M) {
  M.lume.color.set(COL.lumeDay);   // the day colour of the inlays: white, not the kit's cream
  M.lume.userData.lume = { color: COL.glow, strength: 1 };
  const F = {
    // The dial's face: a lacquer is smooth and takes a soft, wide highlight. dial.js gives a clone its colour map.
    lacquer: new THREE.MeshPhysicalMaterial({ color: lin(COL.dial), roughness: 0.34, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.18 }),
    // White print: matte, a little raised over the lacquer.
    print: new THREE.MeshStandardMaterial({ color: lin(COL.print), roughness: 0.55, metalness: 0 }),
  };
  // Polished steel for the case flanks, the bracelet's polished sides and the clasp's caps. The kit's M.polished is a hard mirror
  // (roughness 0.055) and the big bright wall of the studio fills these long flat faces with white; a touch more roughness and
  // a slightly darker steel keep the highlights their shape instead of clipping them. The bezel has its own, in bezel.js.
  F.flank = M.polished.clone();
  F.flank.color.multiplyScalar(0.8); F.flank.roughness = 0.14;
  F.flankAO = M.polishedAO.clone();
  F.flankAO.color.multiplyScalar(0.8); F.flankAO.roughness = 0.14;
  for (const [k, m] of Object.entries(F)) m.name = `oyster-perpetual-41-sonnet ${k}`;
  return F;
}
