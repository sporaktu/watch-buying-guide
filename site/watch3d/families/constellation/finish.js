// The metals of the Constellation. Each is one set with the same names, so a part asks for `satin` or `polished` and never for a colour:
//
//   polished    a mirror in this watch's own light room (rooms.js)
//   polishedAO  the same for a part that carries grey vertex colours (kit/link.js's pieces): without them it draws black
//   satin       brushed metal in this watch's own even room, with its grain (needs uv in mm)
//   satinAO     the same with grey vertex colours
//   facet       cut faces too small for a true mirror: markers, hands, star, omega, date ring, gem holders
//
//   steel       the kit's own; white: white gold, a hair warmer; sedna: Omega's 18K rose alloy; yellow: 18K yellow gold
//
// Colours are read off the maker's front pictures [R]: Sedna runs from (222,165,141) on the brushed bezel's dark side over (244,194,168)
// to (252,220,203) on the polished claws; yellow from (226,177,119) over (245,203,143) to (252,224,184).
import * as THREE from '../../vendor/three.module.js';
import { MIRROR, makeRooms } from './rooms.js';

const TONE = {   // of: the metal's colour; floor: the light it keeps where it mirrors nothing (put out at night by the stage)
  white: { of: 0xeeece8, pale: 0xf4f3f1, floor: 0x1c1c1c, gain: 1 },
  sedna: { of: 0xeabca4, pale: 0xf6cfb8, floor: 0x4a2414, gain: 1.12 },
  yellow: { of: 0xecc389, pale: 0xf8dda6, floor: 0x4a3008, gain: 1.12 },
};
const IN_CASE = 0.4;       // [E] how much of this watch's own room the polish keeps in the display case, which is dark between its lamps
const LAMPS = 0.6;         // [E] and how much it returns of the case's lamps, read sharp (its blurred ones show their blur as streaks in a flat mirror)
const SATIN_FLOOR = 0.06;   // [R] light the satin keeps on its unlit side: in the maker's pictures the half towards 6 is the same light grey

/** Polished metal in the watch's own room. In the display case it mirrors the lamps there, and under them that room again, dimmed. */
function mirror(from, rooms, { colour = null, gain = 1, floor = 0xffffff, rough = 0.09 } = {}) {
  const m = from.clone();
  m.roughness = rough;
  if (colour) m.color.set(colour).multiplyScalar(gain);
  if (rooms) m.envMap = rooms.map;
  m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: LAMPS } };
  m.emissive.set(floor); m.emissiveIntensity = IN_CASE;
  // Drawn as light of its own, so night puts it out with the rest. The case turns the room's strength down to an eighth, which tells it from the studio
  // and the wrist: there the metal mirrors a whole room and nothing is added.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = MIRROR.replace('vec3 room(', 'vec3 caseRoom(') + '\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_ENVMAP
  totalEmissiveRadiance *= ( 1.0 - smoothstep( 0.3, 0.7, envMapIntensity ) ) * caseRoom( reflect( - inverseTransformDirection( normalize( vViewPosition ), viewMatrix ), inverseTransformDirection( normal, viewMatrix ) ) );
#endif
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;
#endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef USE_ENVMAP
  // [R] the stage's hard lamps burnt the claw at the upper right to a bluish white on every metal; the room above has soft ones of its own.
  // The display case keeps its lamps: their glints are what makes the polish live there.
  reflectedLight.directSpecular *= mix( 1.0, 0.2, smoothstep( 0.3, 0.7, envMapIntensity ) );
#endif`);
  };
  return m;
}

/** Brushed metal with a floor under its dark side; the floor carries the grain and the painted shade in the joints. */
function brushed(from, rooms, { colour = null, gain = 1, floor = 0xffffff, level = SATIN_FLOOR } = {}) {
  const m = from.clone();
  if (rooms) m.envMap = rooms.satin;
  if (colour) m.color.set(colour).multiplyScalar(gain);
  if (m.normalScale) m.normalScale = m.normalScale.clone().multiplyScalar(1.5);      // [R] the maker's pictures show the strokes plainly at this size
  m.emissive.set(floor); m.emissiveIntensity = level; m.emissiveMap = m.map;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;
#endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directSpecular *= 0.3;      // the stage's one hard lamp, warm and near the eye's side, burnt the links by 12 to a flat cream`);
  };
  return m;
}

function facet(from, hex, floor, level) {
  const m = from.clone();
  m.color.set(hex); m.roughness = 0.3;
  m.emissive.set(floor); m.emissiveIntensity = level;
  return m;
}

/** The sets { steel, white, sedna, yellow } and what frees them. */
export function makeFinish(M, renderer) {
  const rooms = renderer ? makeRooms(renderer) : null;
  const set = (t) => {
    const c = t ? { colour: t.of, gain: t.gain, floor: t.pale } : {};
    const satin = t ? { ...c, gain: t.gain * 1.09, floor: t.of } : {};      // [R] twelve places on the gold bezels were 11 of 255 too dark on average
    return {
      polished: mirror(M.polished, rooms, c), polishedAO: mirror(M.polishedAO, rooms, c),
      satin: brushed(M.satin, rooms, satin), satinAO: brushed(M.brushedAO, rooms, satin),
      facet: t ? facet(M.polished, t.pale, t.floor, 1) : facet(M.polished, 0xf2f2f2, 0xffffff, 0.08),
    };
  };
  const metals = { steel: set(null), white: set(TONE.white), sedna: set(TONE.sedna), yellow: set(TONE.yellow) };
  return {
    rooms, metals,
    dispose() { for (const s of Object.values(metals)) for (const m of Object.values(s)) m.dispose(); if (rooms) rooms.dispose(); },
  };
}

/** A part's own copy of a shared material: clone() leaves the shader's additions behind, this takes them along. */
export function copyOf(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  return c;
}

/** The side of a canvas on this device: n, or what the kit allows a phone (docs/watch3d-phones.md). */
export const fit = (renderer, n) => (renderer ? Math.min(n, renderer.capabilities.maxTextureSize) : n);
