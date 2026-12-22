// The Overseas's own finishes, beside the kit's steels (M): the three blues of its dial, the 22k gold of its rotor, the
// date's white. One place, so that parts built separately match. A part that needs a map of its own clones the material
// here and adds the map; it does not change the colour, metalness or roughness.
import * as THREE from '../../vendor/three.module.js';

// Sampled on the maker's front picture and checked on a dealer's daylight pictures (research file, Colours). sRGB hex.
export const COL = {
  sun: 0x00469a,        // the sunburst where the light catches it; it falls to 0x003168 and near black away from it
  sunDeep: 0x002c62,
  track: 0x003a78,      // the sunken circular-satin minutes track
  velvet: 0x0c4a86,     // the matte flange that carries the seconds
  print: 0xe9eef4,      // white print, a little cool
  printFlange: 0xcbdcee, // the seconds on the matt flange read paler blue
  date: 0xf1f1ee,       // the date disc
  ink: 0x16171a,        // the date's figures
  gold: 0xd9a75a,       // 22k rotor, lit field
  goldMetal: 0xe5be82, goldBright: 0xeec98c, // the same as a metal's own colour, which the room multiplies: field; rim and collar
  goldDeep: 0x9c6c2c,   // the same in its shade
  fill: 0xb07a2c,       // gold paint in the bridges' engraving
  engrave: 0x55585c,    // the floor of an engraving in steel
  // the two straps supplied with it
  rubber: 0x1b2b45, leather: 0x1c2b49, leatherThread: 0xc9ccd0, lining: 0x23262c,
};

// The display case, the light readers see, is nearly black between its lamps, and a flat mirror shows one small patch of
// it: the links' flanks, the case's sides and the crown's cap went black. On dealers' pictures they run from light to mid
// grey. So in the case the mirror steel never falls under a soft panel's light, brighter above than below, LEAST its two
// ends; the lamps still flash far over it.
const LEAST = { flat: [0.13, 0.5], bezel: [0.13, 0.32] };   // the bezel's cone keeps more of its dark: that is what shows its notches
// Night falls in the case and dims a metal through envMapIntensity alone, so the panel is scaled by it: CASE_DAY is what
// the case gives this steel by day (kit/display.js, GAIN).
const CASE_DAY = 1 / 8;
// On the wrist (kit/wrist.js, whose arm is a child of the scene named 'wrist') the room is real daylight or dusk all round.
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

/** The kit's mirror steel m (a copy: it is changed) with that least light, key of LEAST. more(shader): a change of its own to the shader. */
export function mirrorSteel(m, key, more) {
  const least = { value: 0 }, [low, high] = LEAST[key].map(v => v.toFixed(2));
  // The studio lights this steel from the scene, so an envMap of its own means the case has put its room on it.
  m.onBeforeRender = (_, scene) => { least.value = m.envMap && !onWrist(scene) ? Math.min(1, m.envMapIntensity / CASE_DAY) : 0; };
  m.onBeforeCompile = (s) => {
    s.uniforms.caseLeast = least;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float caseLeast;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 leastRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 leastLit = caseLeast * mix( ${low}, ${high}, smoothstep( -0.4, 0.4, leastRay.y + 0.3 * leastRay.z ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastLit * leastLit );`);
    if (more) more(s);
  };
  m.customProgramCacheKey = () => `overseas ${key}`;
  return m;
}

export function makeFinish(M) {
  const F = {};
  // The parts get these two in place of the kit's (index.js).
  F.polished = mirrorSteel(M.polished.clone(), 'flat');
  F.polishedAO = mirrorSteel(M.polishedAO.clone(), 'flat');
  // Lacquer over a brushed sunburst: blue metal under a clear coat. The dial adds its grain and colour maps.
  // specularIntensity and envMapIntensity are held down so the dial stays blue when it turns to the bright lamps.
  F.sun = new THREE.MeshPhysicalMaterial({
    color: COL.sun, metalness: 0.72, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.18, envMapIntensity: 0.9,
  });
  F.track = new THREE.MeshPhysicalMaterial({ color: COL.track, metalness: 0.7, roughness: 0.38, clearcoat: 0.2, clearcoatRoughness: 0.25, envMapIntensity: 0.85 });
  F.velvet = new THREE.MeshPhysicalMaterial({ color: COL.velvet, metalness: 0.05, roughness: 0.9, specularIntensity: 0.16 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.6 });
  F.date = new THREE.MeshStandardMaterial({ color: COL.date, metalness: 0, roughness: 0.7 });
  F.ink = new THREE.MeshStandardMaterial({ color: COL.ink, metalness: 0, roughness: 0.6 });
  // Hands and markers: white gold, whiter than the case's steel and a little softer than a mirror. On the maker's pictures
  // their facets run from white to mid grey and never go black, as a mirror's do. Tagged so that they still flash in the
  // display-case light.
  F.whiteGold = new THREE.MeshPhysicalMaterial({ color: 0xeceef1, metalness: 1, roughness: 0.24 });
  F.whiteGold.userData.sparkle = { room: 'sharp' };
  // The rotor: a sandblasted field, a satin rim and polished facets, all one 22k gold.
  // The field is part diffuse (metalness under 1): blasted metal scatters light all ways, so it keeps its colour when the
  // watch is tipped and does not go brown.
  F.goldBlast = new THREE.MeshPhysicalMaterial({ color: COL.gold, metalness: 0.72, roughness: 0.6 });
  F.goldSatin = new THREE.MeshPhysicalMaterial({
    color: COL.gold, metalness: 1, roughness: 0.34, anisotropy: 0.75, anisotropyRotation: Math.PI / 2,
    normalMap: M && M.brushN, normalScale: new THREE.Vector2(0.45, 0.45),
  });
  F.goldPolish = new THREE.MeshPhysicalMaterial({ color: COL.gold, metalness: 1, roughness: 0.12 });
  // What shows down a gap between links or inside the lug's slot: steel in shadow.
  F.dark = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.6, roughness: 0.6, envMapIntensity: 0.25 });
  // The quick-release levers: bead-blasted, darker than the case.
  F.lever = new THREE.MeshPhysicalMaterial({ color: 0x8d9094, metalness: 1, roughness: 0.5 });
  return F;
}
