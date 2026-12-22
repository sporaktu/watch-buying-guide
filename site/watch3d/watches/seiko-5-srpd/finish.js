// The SRPD's own finishes, beside the kit's steels (M). One place, so that parts built separately match. A part that
// needs a map of its own clones the material here and adds the map; it does not change colour, metalness or roughness.
// If a finish reads wrong in a part, say so; do not retune it in the part.
// Where each colour was sampled: research/watch3d/seiko-5-srpd.md, "Colours".
import * as THREE from '../../vendor/three.module.js';

// What changes from version to version (dial, print, metals, insert) is in models.js; these are the same on all of them.
export const COL = {
  lumeDay: 0xf1f1e8,      // LumiBrite by day: white, barely cream
  lumeNight: '#5cf08a',   // its glow: green
  wheel: 0xf0f1f0,        // day and date wheels
  ink: 0x15171a,
  sunday: 0xc92f3c,       // the day wheel's SUN / DOM
  saturday: 0x2456a8,     // and its SAT / SAB
  tail: 0x0b0c0f,         // its hub and tail: black
};

/** look: the colours of the version being built, one entry of models.js. */
export function makeFinish(M, look) {
  const F = {};
  // Dial: blue sunray under little lacquer (a strong clear coat mirrors the lamps and turns the dial grey).
  F.dial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.7, roughness: 0.42, clearcoat: 0.04, clearcoatRoughness: 0.3,
    specularIntensity: 0.12, envMapIntensity: 1.0,
  });
  F.chapter = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.5, specularIntensity: 0.2 });
  F.wall = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.18 });
  F.print = new THREE.MeshStandardMaterial({ color: look.print, metalness: 0, roughness: 0.55 });
  F.wheel = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.6, specularIntensity: 0.15 });
  // Applied markers, SEIKO, the 5 and the hands: polished, softened so that small bevels do not go black or blow out.
  const metal = (hex, roughness) => { const m = M.rhodium.clone(); m.color.setHex(hex); m.roughness = roughness; return m; };
  F.applied = metal(look.rim, 0.2); F.applied.color.multiplyScalar(0.8);      // the maker's front shows grey steel round the lume, not white
  F.logo = metal(look.logo, 0.26); F.logo.color.multiplyScalar(1.25);          // SEIKO and the 5 stand almost white in the maker's front
  F.hand = metal(look.hand, 0.17);
  // Everything that glows shares this: the eleven plots, the hour and minute hands and the disc on the seconds hand's
  // tail. The bezel's triangle does NOT glow (reviewers miss it), so the insert's scale is plain print.
  F.lume = M.lume.clone(); F.lume.color.setHex(COL.lumeDay);
  F.lume.userData.lume = { color: COL.lumeNight, strength: 0.75 };
  F.seconds = new THREE.MeshPhysicalMaterial({ color: look.seconds, metalness: 0.1, roughness: 0.35 });
  F.tail = new THREE.MeshPhysicalMaterial({ color: COL.tail, metalness: 0.2, roughness: 0.35, specularIntensity: 0.6 });
  // Insert: anodised aluminium, satin with a fine metallic grain; no clear coat (its image of a lamp stays white at night).
  F.insert = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.45, roughness: 0.42, specularIntensity: 0.4, envMapIntensity: 0.9 });
  // Steel without a grain direction: the crown's end face, hollows between the bezel's ribs, bead-blasted corners.
  F.grain = new THREE.MeshPhysicalMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.42 });
  // Black for gaps that must read as depth: pin holes, slots, the space between links.
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });
  return F;
}
