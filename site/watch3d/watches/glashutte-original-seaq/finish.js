// The SeaQ's own finishes, beside the kit's steels (M). One place, so that parts built separately match.
// A part that needs a map of its own (the dial's print, the insert's scale) clones the material here and adds the map;
// it does not change the colour, metalness or roughness. If a finish reads wrong in a part, say so; do not retune it
// in the part. Where each colour was sampled: research/watch3d/glashutte-original-seaq.md, "Colours".
import * as THREE from '../../vendor/three.module.js';
import { paleRoom } from './room.js';

// Colours as sRGB hex.
export const COL = {
  // Dial: galvanic blue under lacquer, sunray brushed. The maker's render reads #001632 in the dark wedges, #0b2540 to
  // #203b58 over most of it and #305375 in the lit ones; reviewers' daylight pictures are lighter and a little redder.
  dialCentre: 0x1f4a76,
  dialMid: 0x143659,
  dialEdge: 0x0a1f3a,
  insert: 0x0e2643,       // the bezel's ceramic: glossy, the dial's blue, a shade darker and flatter
  print: 0xeef1f4,        // dial print and the insert's scale: white
  dateDisc: 0x10294a,     // "white date on blue background"
  lumeDay: 0xf3f4ef,      // the filling of the markers and hands by day: white, barely warm
  lumeNight: '#3b77d8',   // its glow. With the kit's halo on top it reads (79, 190, 255), as the fillings do in the dark picture
  rehaut: 0x7d848b,       // the tall satin ring round the dial
};
const GLOW = { color: COL.lumeNight, strength: 0.8 };

export function makeFinish(M, renderer) {
  const F = {};
  // The bracelet's polished steel: the kit's, mirroring a pale room of its own (room.js says why).
  F.bright = M.polishedAO.clone();
  F.bright.envMap = paleRoom(renderer); F.bright.envMapIntensity = 1; F.bright.roughness = 0.12;
  // Dial base; dial.js clones it, paints the colour and print and adds the sunray's anisotropy.
  // Hardly any clear lacquer: it mirrors the lamps white, and turned the dial grey where it faced the main one.
  F.dial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.7, roughness: 0.42, clearcoat: 0.04, clearcoatRoughness: 0.3,
    specularIntensity: 0.12, envMapIntensity: 1.0,
  });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.dateDisc = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.6, specularIntensity: 0.15 });
  // Applied numerals, bars and hands: polished rhodium, softened so that small bevels do not go black or blow out.
  F.applied = M.rhodium.clone(); F.applied.roughness = 0.2;
  F.hand = M.rhodium.clone(); F.hand.roughness = 0.16;
  // Everything that glows shares this: white by day, sky blue in the night view. The insert's numerals, bars and dots
  // do NOT glow (the lume pictures show only its triangle), so they are F.print.
  F.lume = M.lume.clone();
  F.lume.color.setHex(COL.lumeDay);
  F.lume.userData.lume = { ...GLOW };
  // Ceramic insert: glossy, no metal in it. bezel.js clones it. Its mirror image of the studio's lamps is held well
  // below a real ceramic's: at full strength it whites out a sixth of the ring, and the triangle with it.
  // No clear coat: its sharp image of a lamp stayed a bright white dot at night, where only the lume may shine.
  F.ceramic = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.16, specularIntensity: 0.4, envMapIntensity: 0.8,
  });
  F.rehaut = new THREE.MeshPhysicalMaterial({ color: COL.rehaut, metalness: 0.9, roughness: 0.5 });
  // Grain without a direction: the hollows of the bezel's teeth, the crown's end face, the floor of the clasp's plaque.
  F.grain = new THREE.MeshPhysicalMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.5 });
  // The matt floor of the case-back medallion, darker than the bright satin relief that stands on it.
  F.medalFloor = new THREE.MeshPhysicalMaterial({ color: 0x828387, metalness: 1, roughness: 0.72 });
  F.relief = M.satin.clone(); F.relief.roughness = 0.4; F.relief.color.set(0xe2e3e4);
  // Black for gaps that must read as depth: screw slots, the space between links, the bottom of a hole.
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });
  return F;
}
