// The Alpine Eagle 41's own finishes, beside the kit's steels (M). One place, so parts built separately match. A part
// that needs a map of its own clones the material here and adds the map; it does not change the colour, metalness or
// roughness. If a finish reads wrong in a part, say so; do not retune it there. The one exception is the dial's blue:
// dial.js owns it and matches it against Chopard's picture.
//
// Lucent Steel A223: Chopard's own alloy, a little whiter than the usual 316L (aBlogtoWatch: "has a whiter color"), so
// every steel part here is a copy of the kit's steel in a slightly whiter tone, and mirrors this watch's own light room
// (room.js). Use F's steels, not M's.
import * as THREE from '../../vendor/three.module.js';
import { PALE } from './room.js';

// Colours as sRGB hex; where each was sampled is in research/watch3d/alpine-eagle-41.md.
export const COL = {
  steel: 0xd3d4d5,       // Lucent Steel (the kit's steel is #c9cbce)
  // The dial, "Aletsch Blue": what Chopard's front picture SHOWS, for dial.js to match on screen, not to paint.
  dialSeen: 0x34486b,    // the median, the same from the centre to the edge
  dialSeenLight: 0x6881a6, dialSeenDark: 0x152135,   // the crests and the furrows
  dialSeenPress: 0x242b3b,                           // Deployant's darker studio picture
  ringSeen: 0x2c3a54,    // the plain minute ring, #202b3c to #3a4e6d round the circle
  print: 0xe6e8ea,       // the wordmark and the ring's strokes: silver-white
  lumeDay: 0xdfe0e8,     // Super-LumiNova Grade X1 by day: white, very slightly violet
  lumeNight: '#62e0cf',  // its glow: blue-green (d-horobox-02.jpg, the brightest pixels #98e1e1, the body #6cb3b5)
  engrave: 0x4b4749,     // the dark, matt floor of the back ring's lettering
  engraveFloor: 0x909091, // the grained floor of the clasp's
  jewel: 0x9a2f78,       // the jewels read violet-red in Chopard's back picture, rose-red in the press picture
  // (the movement's plating, gilt and rose gold are in movement.js, beside the finishes that use them)
};

// The display case, the light readers see, swaps every room for one that is nearly black between its lamps, and there the
// caps went black again. CASE_FILL is how much of the pale room they keep under it, its greys lifted to CASE_GREY so that
// none falls under mid-grey on screen; the lamps still flash far over that.
const CASE_FILL = 0.62, CASE_GREY = 0.62;
// Night falls in the case and dims a metal through envMapIntensity alone, so the fill is scaled by it: CASE_DAY is what
// the case gives this steel by day (kit/display.js, GAIN). Unscaled, the caps shone all through the fade, then snapped dark.
const CASE_DAY = 1 / 8;
// On the wrist (kit/wrist.js, whose arm is a child of the scene named 'wrist') the room is real daylight or dusk all round,
// so the caps mirror that alone; with the fill they would shine by themselves at dusk.
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

/** Polished steel for the broad flat faces (the caps, the clasp, the flank blocks): it mirrors the pale room. */
function capSteel(kit, room) {
  const m = kit.clone(), fill = { value: 0 };
  m.color.setHex(COL.steel);
  if (!room) return m;
  m.envMap = room.pale; m.envMapIntensity = 1;
  m.onBeforeRender = (_, scene) => { fill.value = m.envMap === room.pale || onWrist(scene) ? 0 : CASE_FILL * Math.min(1, m.envMapIntensity / CASE_DAY); };   // the classic light and full night leave it its own room
  m.onBeforeCompile = (s) => {
    s.uniforms.caseFill = fill;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float caseFill;\n${PALE}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 capRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 capLeast = caseFill * max( ${CASE_GREY.toFixed(2)}, pale( capRay.x, capRay.y, capRay.z ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + capLeast * capLeast );`);
  };
  m.customProgramCacheKey = () => 'alpine eagle cap steel';
  return m;
}

/** room: makeRoom()'s, or nothing for the kit's studio. */
export function makeFinish(M, room) {
  const F = {}, lit = (m, k = 1) => { if (room) { m.envMap = room.steel; m.envMapIntensity = k; } return m; };
  for (const k of ['polished', 'brushed', 'brushedAO', 'satin']) { F[k] = M[k].clone(); F[k].color.setHex(COL.steel); lit(F[k]); }
  F.bright = capSteel(M.polished, room);          // the case's caps and flank blocks, the clasp
  F.polishedAO = capSteel(M.polishedAO, room);   // the links
  // Sand-blasted steel, no direction to it: the crown's field behind the rose, the clasp's blades' flanks.
  F.blasted = lit(new THREE.MeshPhysicalMaterial({ color: COL.steel, metalness: 1, roughness: 0.55 }));
  // Applied numerals, batons and hands: rhodium. Polished is the kit's M.rhodium; this is the matt top of a marker.
  // These two keep the kit's darker studio: in the bright room the hands and numerals lost their facets.
  F.rhodium = M.rhodium.clone();
  F.rhodiumSatin = new THREE.MeshPhysicalMaterial({ color: 0xe6e7e8, metalness: 1, roughness: 0.34, envMapIntensity: 1.3 });
  // The dial's metal. dial.js clones it, paints the blue and gives it the relief's normal map.
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.42, clearcoat: 0, envMapIntensity: 1 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0.15, roughness: 0.5 });
  F.dateDisc = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.62 });
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lumeDay, metalness: 0, roughness: 0.6 });
  F.lume.userData.lume = { color: COL.lumeNight, strength: 1 };          // numerals, batons, hands
  F.lumeRing = F.lume.clone();
  F.lumeRing.userData.lume = { color: COL.lumeNight, strength: 0.85 };   // the twelve squares of the minute ring
  F.engrave = new THREE.MeshStandardMaterial({ color: COL.engrave, metalness: 0.35, roughness: 0.75 });
  // The clasp's CHOPARD: a grained mid-grey floor, 148 of 255 on a cap of 249 [R, f-chopard-06.jpg]. Ours is a shade under
  // that ratio's middle, so that it reads both on a cap mirroring light and on one mirroring the dark.
  F.engraveFloor = new THREE.MeshStandardMaterial({ color: COL.engraveFloor, metalness: 0.35, roughness: 0.75 });
  // Gaps that must read as depth: screw slots, the joint under the bezel, between two links.
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });
  return F;
}
