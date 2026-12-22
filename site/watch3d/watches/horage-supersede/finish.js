// This watch's finishes, beside the kit's (M). One place, so parts built apart match. A part that needs a map of its own clones a
// material here and adds the map; it does not change the colour, metalness or roughness. If a finish reads wrong, say so. Two
// exceptions: dial.js owns the dial's blue, movement.js the plating and gilding.
import * as THREE from '../../vendor/three.module.js';
import { PALE } from './room.js';

// sRGB hex. Where each was sampled: research/watch3d/horage-supersede.md.
export const COL = {
  steel: 0xd0d1d3,                       // 904L, a shade whiter than the kit's 316L (#c9cbce)
  dialSeen: 0x2c538b, dialSeenLight: 0x4174b5, dialSeenDark: 0x0f2c4c,   // the dial as daylight photos show it
  dialMakerLight: 0x0189c9, dialMakerDark: 0x06182c,                     // and in the maker's studio picture
  print: 0xeef1f4,
  lumeDay: 0xdfe8e4,                     // white with a breath of green
  lumeNight: '#5aa9ff', pipNight: '#6dff8e',                             // blue on dial and hands, green on the bezel's pip [M]
  orange: 0xf0641e, dateDisc: 0xe4e6e8, dateInk: 0x15181c,
  grey: 0xb2b4b6,                        // the bezel's blasted ring
  jewel: 0x8d2f78,
};

// The display case, the light readers see, swaps every room for one nearly black between its lamps, and there broad flat
// mirrors go black. FILL is how much of the pale room they keep under it, its greys lifted to LEAST; the lamps flash far over it.
// Night dims a metal through envMapIntensity alone, so the fill follows that: CASE_DAY is what the case gives this steel by day.
const FILL = 0.6, LEAST = 0.5, CASE_DAY = 1 / 8;
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');   // there the room is real daylight all round

// BANDS: the bezel's polished quarter is one shallow cone, so a plain room leaves it one flat grey that reads as matte. Photographs show it
// running from black to white along its arc, the frosted marks light on the dark part and dark on the light. So its room is hung with soft
// strips, about 25 degrees apart: some of the arc is always on one and some always between.
const BANDS = `
  float band = smoothstep( 0.2, 0.85, 0.5 + 0.5 * cos( 13.0 * ( 0.72 * capRay.x - 0.69 * capRay.y ) + 1.3 ) );
  float strip = mix( 0.1, 1.15, band );`;

function broad(kit, room, keep = FILL, banded = false) {
  const m = kit.clone(), fill = { value: 0 }, own = { value: 0 };
  m.color.setHex(COL.steel);
  if (!room) return m;
  m.envMap = room.pale; m.envMapIntensity = 1;
  m.onBeforeRender = (_, scene) => { own.value = m.envMap === room.pale ? 1 : 0; fill.value = m.envMap === room.pale || onWrist(scene) ? 0 : keep * Math.min(1, m.envMapIntensity / CASE_DAY); };
  m.onBeforeCompile = (s) => {
    s.uniforms.caseFill = fill; s.uniforms.ownRoom = own;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float caseFill;\nuniform float ownRoom;\n${PALE}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 capRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 capLeast = caseFill * max( ${LEAST.toFixed(2)}, pale( capRay.x, capRay.y, capRay.z ) ) * diffuseColor.rgb;${banded ? `${BANDS}
        capLeast *= strip; reflectedLight.indirectSpecular *= mix( 1.0, strip, ownRoom );` : ''}
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + capLeast * capLeast );`);
  };
  m.customProgramCacheKey = () => 'horage broad steel' + (banded ? ' banded' : '');
  return m;
}

/** room: makeRoom()'s, or nothing for the kit's studio (node checks). */
export function makeFinish(M, room) {
  const F = {}, lit = (m) => { if (room) { m.envMap = room.steel; m.envMapIntensity = 1; } return m; };
  for (const k of ['polished', 'brushed', 'brushedAO', 'satin']) { F[k] = M[k].clone(); F[k].color.setHex(COL.steel); lit(F[k]); }
  F.bright = broad(M.polished, room);        // broad flat polished faces on the case and clasp
  F.polishedAO = broad(M.polishedAO, room);  // the same with vertex shade: centre links and end links
  F.insert = broad(M.polished, room, FILL, true);  // the bezel's polished quarter
  F.spark = M.polished.clone(); F.spark.color.setHex(COL.steel);   // small facets (bezel teeth, crown): the kit's darker studio, so they cut black and white
  F.frost = lit(new THREE.MeshPhysicalMaterial({ color: COL.steel, metalness: 1, roughness: 0.5 }));   // the teeth's end facets
  F.blasted = lit(new THREE.MeshPhysicalMaterial({ color: COL.grey, metalness: 1, roughness: 0.62 })); // the bezel's sunk grey ring
  F.rehaut = F.brushed.clone(); F.rehaut.vertexColors = true;   // glass.js colours it: the dial it mirrors
  F.rhodium = M.rhodium.clone();             // markers, hands, date frame
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.75, roughness: 0.4, clearcoat: 0, envMapIntensity: 1 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0.05, roughness: 0.55 });
  F.dateDisc = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.55 });
  F.orange = new THREE.MeshPhysicalMaterial({ color: 0xe04a0a, metalness: 0, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lumeDay, metalness: 0, roughness: 0.65 });
  F.lume.userData.lume = { color: COL.lumeNight, strength: 1 };
  F.pip = F.lume.clone(); F.pip.userData.lume = { color: COL.pipNight, strength: 0.9 };
  F.engrave = new THREE.MeshStandardMaterial({ color: 0x55575a, metalness: 0.5, roughness: 0.7 });       // floor of a cut letter
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });        // joints, screw slots
  return F;
}
