// This watch's own materials, beside the kit's steels (M): the lagoon blue dial, its white print and lume, the hands, the
// red arrow, the blue scale on the movement, the deer leather. One place, so that parts built separately match. A part
// that needs a map of its own clones the material here and adds the map; it does not change the colour or roughness.
//
// Lume. What glows on the real watch has its own material with userData.lume = { color, strength }, by the maker's picture
// in the dark: the hour and minute hands' panels bright green, the twelve wedges in the rail about half as bright, the
// hour figures faintly. The print, the date figures, the small seconds and the date hand stay dark.
import * as THREE from '../../vendor/three.module.js';

// sRGB, sampled on the maker's pictures (research file, Colours)
export const COL = {
  dial: 0x6f9db0,       // lagoon blue, matte: the maker's render runs from #81aebe where the light falls to #6f9aab
  print: 0xeef2f1,      // rails, date figures, wording
  numeral: 0xeef1ee,    // the raised hour figures: on the maker's pictures the same white as the print
  wedge: 0xdfe3d0,      // the lume wedges: a very pale yellow green
  panel: 0xf0f2e4,      // the hands' lume by day
  red: 0xb3171b,        // the date hand's arrow
  engrave: 0x6a6d71,    // the floor of an engraving in steel
  scale: 0x2b5c9c,      // the power reserve's print and hand on the bridge
  glow: '#25dc62', glowWedge: '#2fd07c',
  leather: 0x7a5743, leatherDeep: 0x4d3427, leatherEdge: 0x3f2b22, lining: 0x8a6a52, thread: 0xd9c7a8,
};

// The display case, the light readers see, is nearly black between its lamps, and a flat mirror shows one small patch of it,
// so in the case the mirror steel never falls under a soft panel's light: brighter above than below, LEAST its two ends.
// Night dims a metal there through envMapIntensity alone, so the panel is scaled by it: CASE_DAY is what the case gives
// this steel by day (kit/display.js, GAIN). In the studio a flat plate turned from the lamps would go near black too, so it
// gets a share of the same, STUDIO, scaled by the room, which night dims. On the wrist the room is real light all round
// and nothing is added.
const LEAST = [0.22, 0.5], CASE_DAY = 1 / 8, STUDIO = 0.6;
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

/** A mirror metal m (a copy: it is changed) with that least light. */
export function mirrorSteel(m, key = 'steel', [low, high] = LEAST) {
  const least = { value: 0 };
  m.onBeforeRender = (_, scene) => { least.value = onWrist(scene) ? 0 : m.envMap ? Math.min(1, m.envMapIntensity / CASE_DAY) : STUDIO * Math.min(1, scene.environmentIntensity) ** 2; };
  m.onBeforeCompile = (s) => {
    s.uniforms.caseLeast = least;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float caseLeast;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 leastRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 leastLit = caseLeast * mix( ${low.toFixed(2)}, ${high.toFixed(2)}, smoothstep( -0.4, 0.4, leastRay.y + 0.3 * leastRay.z ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastLit * leastLit );`);
  };
  m.customProgramCacheKey = () => `oris 473 ${key}`;
  return m;
}

/**
 * The dial's blue in the light at hand. The studio's white room lifts a matte face by about a fifth over what the display
 * case gives it, and the lagoon blue went to baby blue there: in the studio its colour is taken down by STUDIO_DIAL (linear).
 * A material's onBeforeRender is not copied by clone(), so the dial calls this on its own copy.
 */
const STUDIO_DIAL = 0.65;
export function dialLight(m) {
  const own = m.color.clone();
  m.onBeforeRender = (_, scene) => { m.color.copy(own).multiplyScalar(m.envMap || onWrist(scene) ? 1 : STUDIO_DIAL); };
  return m;
}

/** F: this watch's materials, made once per build. */
export function makeFinish(M) {
  const matte = (color, roughness = 0.8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...more });
  const F = {
    // the parts get these two in place of the kit's (index.js)
    polished: mirrorSteel(M.polished.clone()),
    polishedAO: mirrorSteel(M.polishedAO.clone()),
    // dial
    dial: new THREE.MeshPhysicalMaterial({ color: COL.dial, roughness: 0.72, metalness: 0, specularIntensity: 0.45 }),
    print: matte(COL.print, 0.6),
    numeral: matte(COL.numeral, 0.7),
    wedge: matte(COL.wedge, 0.7),
    // hands: pale steel, satin rather than mirror: on the maker's pictures they run from white to light grey, never black
    hand: new THREE.MeshPhysicalMaterial({ color: 0xe6e8ea, metalness: 1, roughness: 0.3 }),
    panel: matte(COL.panel, 0.65),
    red: new THREE.MeshPhysicalMaterial({ color: COL.red, roughness: 0.45, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
    // movement and back
    engrave: matte(COL.engrave, 0.7, { metalness: 0.4 }),
    scale: matte(COL.scale, 0.5),
    // pin ends and other parts a millimetre across: a mirror that small breaks up into sparks, so they are a fine satin
    small: new THREE.MeshPhysicalMaterial({ color: 0xc9cbce, metalness: 1, roughness: 0.3, vertexColors: true }),
    // what shows down a gap between links or inside a slot: steel in shadow
    dark: new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.6, roughness: 0.6, envMapIntensity: 0.25 }),
    // the strap; strap.js adds the grain and colour maps to clones of these
    leather: new THREE.MeshPhysicalMaterial({ color: COL.leather, roughness: 0.62, metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.55 }),
    leatherEdge: matte(COL.leatherEdge, 0.5),
    lining: matte(COL.lining, 0.82),
    thread: matte(COL.thread, 0.75),
  };
  F.hand.userData.sparkle = { room: 'sharp' };
  F.panel.userData.lume = { color: COL.glow, strength: 0.6 };
  F.wedge.userData.lume = { color: COL.glowWedge, strength: 0.1 };
  F.numeral.userData.lume = { color: COL.glowWedge, strength: 0.035 };
  for (const [k, m] of Object.entries(F)) m.name = `oris ${k}`;
  return F;
}
