// This watch's own materials beside the kit's steels (M). One place, so that parts built apart match. A part that needs a
// map of its own clones the material here and adds it; it does not change colour, metalness or roughness.
import * as THREE from '../../vendor/three.module.js';

// Sampled on Casio's front picture unless it says otherwise (research/watch3d/casio-a1000d.md).
export const COL = {
  ground: 0x84857b,      // [R] the display's reflector: a warm grey, a6a79b on the picture, which is what this comes out as under the kit's light
  groundCase: 0xa1a9a8,  // the same in the display case, whose light is warm and lower: without this it came out tan there
  digit: 0x090b0f,       // [R] a lit segment seen straight on: blue-black
  digitSide: 0x0d4a78,   // [R] the same from the side, Helveti's macro 78117: plainly blue
  print: 0x24282c,       // [R] ILLUMINATOR, WATER RESIST
  pearl: 0xc9d2d3,       // [R] the mother-of-pearl's average
  pearlLight: 0xf2f7f7, pearlDark: 0xa9b6b7,   // [R]
  light: '#e4edff',      // [M] "LED: White"; how cool a white is an estimate
};

// Polished steel on this watch is nearly all flat faces, and a flat mirror shows one small patch of the room: between the
// lamps that patch is all but black, in the classic studio and more so in the display case. So the polished steel sees a pale room behind
// the kit's own: slow folds of light grey with two thin dark cards, for each direction (x, y, z) of the reflected ray. The lamps
// and their flashes are the kit's and are added on top of it; nothing polished falls under about 85 of 255 by day.
const PALE = `
float paleRoom( vec3 d, float sides ) {
  float fold = 0.5 + 0.5 * sin( 7.4 * d.y + 2.6 * d.x + 3.4 * d.z + 0.6 + 0.8 * sin( 3.1 * d.x - 2.0 * d.z ) );
  fold = smoothstep( 0.18, 0.86, fold );                                    // sheets of light with soft, near edges
  float a = ( d.y - 0.42 * d.x + 0.21 ) / 0.06, b = ( d.y + 0.65 * d.x - 0.52 ) / 0.045;
  float grey = mix( 0.2, 0.86, fold ) * ( 1.0 - 0.45 * exp( - a * a ) ) * ( 1.0 - 0.4 * exp( - b * b ) );
  // for the guards alone a light either side, the right-hand one taller: from the front their bevels flash, as on Casio's picture
  float tall = d.x > 0.0 ? 0.56 : 0.3;
  return mix( grey, 1.7, sides * smoothstep( 0.8, 0.9, abs( d.x ) ) * ( 1.0 - smoothstep( tall, tall + 0.1, abs( d.y ) ) ) );
}`;
const PALE_DAY = 0.8, PALE_CASE = 0.46;   // how much of it by day in the studio and in the case, whose picture is darker all round
const CASE_DAY = 1 / 8;                    // what the case gives a mirror's envMapIntensity by day (kit/display.js, GAIN); night dims it from there
function mirror(kit, sides = 0) {
  const m = kit.clone(), pale = { value: 0 };
  m.onBeforeRender = (_, scene) => {
    // the room's strength now, 1 by day: the night view dims the scene's room, or the material's own when the case has given it one.
    // On the wrist there is a real room all round, so none.
    const worn = scene.children.some(o => o.name === 'wrist');
    pale.value = worn ? 0 : m.envMap ? PALE_CASE * Math.min(1, m.envMapIntensity / CASE_DAY) : PALE_DAY * Math.min(1, scene.environmentIntensity);
  };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.pale = pale;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float pale;\n${PALE}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 paleLight = pale * paleRoom( transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix ), ${sides.toFixed(1)} ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + paleLight * paleLight );`);
  };
  m.customProgramCacheKey = () => `casio a1000d mirror ${sides}`;
  return m;
}

export function makeFinish(M) {
  const F = {};
  F.polished = mirror(M.polished);               // a clone of it is the kit's plain mirror again: clone() leaves the shader's change behind
  F.guard = mirror(M.polished, 1);               // the guards' upper bevels
  F.edge = mirror(M.polished);                   // the thin bright lines between faces
  F.edge.roughness = 0.12;
  F.brushed = M.brushed.clone();
  F.satin = M.satin.clone();
  // The reflector behind the liquid crystal: matt with a slight sheen. The only thing on this watch that gives light, so the
  // only thing tagged: the LED lights it from behind.
  F.ground = new THREE.MeshPhysicalMaterial({ color: COL.ground, metalness: 0, roughness: 0.62, sheen: 0.2, sheenRoughness: 0.5 });
  F.ground.userData.lume = { color: COL.light, strength: 0.22 };
  const ground = new THREE.Color(COL.ground), groundCase = new THREE.Color(COL.groundCase);
  F.ground.onBeforeRender = () => { F.ground.color.copy(F.ground.envMap ? groundCase : ground); };   // the case gives every material a room of its own
  F.digit = new THREE.MeshStandardMaterial({ color: COL.digit, metalness: 0, roughness: 0.6, envMapIntensity: 0.12, side: THREE.DoubleSide });
  F.digitShadow = new THREE.MeshBasicMaterial({ color: 0x23261f, transparent: true, opacity: 0.17, depthWrite: false });
  F.wash = new THREE.MeshBasicMaterial({ color: 0xf1f5ff, transparent: true, opacity: 0, depthWrite: false });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.dark = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.3, roughness: 0.7 });      // gaps that must read as depth
  return F;
}
