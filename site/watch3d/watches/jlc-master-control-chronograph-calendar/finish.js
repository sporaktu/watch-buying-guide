// This watch's finishes, beside the kit's (M). One place, so parts built separately match. A part that needs a map of its own
// clones the material and adds the map; it does not change colour, metalness or roughness. If a finish reads wrong, say so.
//
// Which steel is which:
//   F.polished    sloping and round polished faces: the bezel, lug bevels, crown, pushers' edges, crystal seat, screws
//   F.bright      broad flat or nearly flat mirrors: lug tops, pushers' faces, the bracelet's capsules and bars, end links, clasp tile, case-back cone
//   F.brushed     the flank, the brushed centre pieces, the clasp's plates (needs UVs in mm / BRUSH_TILE, U along the grain)
//   F.satin       the plain wall inside the bezel, the bracelet's wrist side
//   F.blasted     grained floors: the case back's two panels, the emblem's floor on crown and tile
//   ...AO         the same with vertex colours for shade in corners (1 open, 0 shut in)
import * as THREE from '../../vendor/three.module.js';
import { PALE } from './room.js';

// sRGB hex, sampled on the maker's 8000 px pictures; research/watch3d/jlc-master-control-chronograph-calendar.md.
export const COL = {
  steel: 0xcdcfd1,
  dialSeen: 0xe2e3e3, dialSeenEdge: 0xcfd0d0,      // what the field SHOWS, for dial.js to match on screen, not to paint
  dateRingSeen: 0xd8d9d9,
  print: 0x15171a,                                 // black, very slightly blue
  printRed: 0xc4243a, printBlue: 0x3e5577,         // 60, 30, 31 and the triangle; day and month
  blueLit: 0x34609f, blueDeep: 0x112049,           // the blued hands where they catch light and where they do not
  sky: 0x20375e, moon: 0xe1e2e1,
  lumeDay: 0xf0f1ee, lumeNight: '#7fe3a1',         // [E] no picture of it lit: the usual green-white of Super-LumiNova
  rotorSeen: 0xcf9f7c, rotorDark: 0x7f4d3c, rotorRim: 0xe0c09c,   // pink gold: light and dark stripe, and the heavy rim
  bridgeSeen: 0xdcdddd, gilt: 0xc98a3c, screwBlue: 0x3b6ea6, ruby: 0x6b2440,
};

// The display case, the light readers see, swaps every room for one nearly black between its lamps, where a broad flat mirror
// goes black. CASE_FILL is how much of the pale room such a face keeps under it, never less than CASE_LEAST.
const CASE_FILL = 0.6, CASE_LEAST = 0.32;
const CASE_DAY = 1 / 8;       // envMapIntensity the case gives this steel by day (kit/display.js, GAIN): night fades the fill with it
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');   // real daylight all round there: no fill

// On the wrist the room is real daylight, and steel that mirrors a wooden table and skin went taupe from edge to edge. The maker's
// steel is a cool neutral, so there, and only there, most of the tint is taken out of what it mirrors, it is lifted a little, and
// the broad mirrors keep some of the pale room. At dusk the kit warms it again: it looks for the 0.7152 below in onBeforeCompile.
const WRIST = { grey: 0.72, lift: 1.22, fill: 0.5 };
const wristUniform = (m) => {
  const worn = { value: 0 }, before = m.onBeforeRender;
  m.onBeforeRender = function (r, scene, ...rest) { worn.value = onWrist(scene) ? 1 : 0; before.call(m, r, scene, ...rest); };
  return worn;
};

function brightSteel(kit, room, { color = COL.steel, day = 1, keep = CASE_FILL, least = CASE_LEAST, home = room && room.pale, wrist = WRIST.fill } = {}) {
  const m = kit.clone(), fill = { value: 0 };
  m.color.setHex(color);
  if (!room) return m;
  m.envMap = home; m.envMapIntensity = day;
  m.onBeforeRender = (_, scene) => {
    fill.value = m.envMap === home ? 0 : onWrist(scene) ? wrist * Math.min(1, m.envMapIntensity) : keep * Math.min(1, m.envMapIntensity / CASE_DAY);
  };
  const worn = wristUniform(m);
  m.onBeforeCompile = (s) => {
    s.uniforms.caseFill = fill; s.uniforms.worn = worn;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float caseFill, worn;\n${PALE}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 fillRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 fillLeast = caseFill * max( ${least.toFixed(2)}, pale( fillRay.x, fillRay.y, fillRay.z ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, vec3( ${WRIST.lift} * dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) ), ${WRIST.grey} * worn );
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + fillLeast * fillLeast );`);
  };
  m.customProgramCacheKey = () => `jlc chronograph calendar bright steel ${least}`;
  return m;
}

/** The other steels: the kit's shader, made neutral on the wrist only. A clone() loses this and is merely tinted there. */
function wornNeutral(m) {
  const worn = wristUniform(m), was = m.customProgramCacheKey;
  m.onBeforeCompile = (s) => {
    s.uniforms.worn = worn;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float worn;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, vec3( ${WRIST.lift} * dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) ), ${WRIST.grey} * worn );`);
  };
  m.customProgramCacheKey = () => `${was.call(m)} jlc chronograph calendar worn`;
  return m;
}

/** room: makeRoom()'s, or nothing for the kit's studio. */
export function makeFinish(M, room) {
  const F = {}, lit = (m, k = 1) => { if (room) { m.envMap = room.steel; m.envMapIntensity = k; } return m; };
  for (const k of ['brushed', 'brushedAO', 'satin']) { F[k] = M[k].clone(); F[k].color.setHex(COL.steel); lit(F[k]); wornNeutral(F[k]); }
  // The bracelet's flat centre pieces: the same satin in the room with the dark cards. In the white one each was a single tone, and looked matt.
  F.brushedFlat = M.brushed.clone(); F.brushedFlat.color.setHex(COL.steel); lit(F.brushedFlat); if (room) F.brushedFlat.envMap = room.pale; wornNeutral(F.brushedFlat);
  // Sloping and round polish catches the case's lamps by itself: a weaker floor, so that no arc of it goes black.
  for (const k of ['polished', 'polishedAO']) F[k] = brightSteel(M[k], room, { home: room && room.steel, keep: 0.4, least: 0.27, wrist: 0.35 });
  F.bright = brightSteel(M.polished, room);
  F.brightAO = brightSteel(M.polishedAO, room);
  F.blasted = wornNeutral(lit(new THREE.MeshPhysicalMaterial({ color: COL.steel, metalness: 1, roughness: 0.56 })));

  // Applied markers, the 12, the emblem, the windows' frame, the polished half of the dauphine hands and the date hand: rhodium, a
  // shade darker than the silver dial in the pale room, whose grey bars cross the facets as they turn. They sparkle in the case,
  // over a weaker fill than the case steel gets, so that light and dark facets still trade places. Never clone (see brightSteel).
  F.rhodium = brightSteel(M.rhodium, room, { color: 0xd9dbde, day: 0.6, keep: 0.42, least: 0.34, wrist: 0 });
  F.rhodium.userData.sparkle = { room: 'sharp', strength: 1, gem: false };
  F.rhodiumBrushed = new THREE.MeshPhysicalMaterial({ color: 0xe0e1e2, metalness: 1, roughness: 0.34, envMapIntensity: 1.1 });   // the hands' other half

  // The blued hands: a blue that is nearly black where nothing lights it. Metal with a clear, tight reflection.
  F.blued = new THREE.MeshPhysicalMaterial({ color: 0x24539c, metalness: 0.92, roughness: 0.24, clearcoat: 0.25, clearcoatRoughness: 0.12, envMapIntensity: 1.15 });
  if (room) { F.blued.envMap = room.pale; F.blued.envMapIntensity = 0.85; }                             // one even blue from every side, as on the pictures

  // The dial's silver. dial.js clones these and adds its own sunray, azure and relief maps.
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.44, envMapIntensity: 1 });
  F.dialMatt = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.62, envMapIntensity: 1 });   // the date ring
  F.disc = new THREE.MeshStandardMaterial({ color: 0xf1f2f1, metalness: 0, roughness: 0.6 });          // day and month discs
  F.sky = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.36, envMapIntensity: 0.9 });     // the moon disc's blue, from a map
  F.moon = new THREE.MeshPhysicalMaterial({ color: COL.moon, metalness: 0.9, roughness: 0.3, envMapIntensity: 1 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });

  // Four dots and the strip on the hour and minute hands: nothing else on this watch glows.
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lumeDay, metalness: 0, roughness: 0.6 });
  F.lume.userData.lume = { color: COL.lumeNight, strength: 1 };
  F.lumeStrip = F.lume.clone();
  F.lumeStrip.userData.lume = { color: COL.lumeNight, strength: 0.7 };

  F.engrave = new THREE.MeshStandardMaterial({ color: 0x6c6e70, metalness: 0.5, roughness: 0.6 });     // the floor of shallow cut lettering
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.3, roughness: 0.7 });      // gaps that must read as depth
  return F;
}
