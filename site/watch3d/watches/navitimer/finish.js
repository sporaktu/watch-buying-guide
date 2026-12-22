// The Navitimer's polished steel in the display case.
//
// A flat polished face shows one small patch of the room, and the display case, the light readers see, is a dark room with
// small lamps (kit/display.js). There the polished links, the crown's cap and the ends of the pushers read 18 to 25 of 255 in
// the set views, no lighter than the page behind them. So under the lamps every polished face keeps a dim room of its own:
// slow waves of grey, never black. The lamps still flash far over it. In the classic light, at night and on the wrist it is off.
import * as THREE from '../../vendor/three.module.js';

const FILL = 1;          // how strong that room is beside the case's own
const CASE_DAY = 1 / 8;  // envMapIntensity of polished steel in the case by day (kit/display.js, GAIN); night dims a metal through it alone

// Brightness by direction, in the watch's axes: five bands round the 3-9 axis, as the bracelet runs, from a dark grey (about
// 85 of 255 on screen) to a pale one, so that polished steel keeps its darks and lights and a link a few degrees round from
// the next shows another tone. Toward 3 and 9, where that angle closes up, they are folds instead.
const DIM = `
uniform float caseFill;
float dimRoom( vec3 d ) {
  float a = atan( d.y, d.z ) + 0.4 * d.x;
  float round = 0.5 + 0.5 * sin( 5.0 * a + 0.5 ), wall = 0.5 + 0.5 * sin( 6.0 * d.y + 4.0 * d.z );
  float v = mix( round, wall, smoothstep( 0.75, 0.95, abs( d.x ) ) );
  return mix( 0.15, 0.8, v * v * ( 3.0 - 2.0 * v ) );
}`;

const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');   // kit/wrist.js: there the room is light all round

/** Gives a polished steel its dim room. The material is changed in place: a build's kit materials are its own copies. */
function dimRoom(m) {
  const fill = { value: 0 };
  m.onBeforeRender = (_, scene) => { fill.value = !m.envMap || onWrist(scene) ? 0 : FILL * Math.min(1, m.envMapIntensity / CASE_DAY); };
  m.onBeforeCompile = (s) => {
    s.uniforms.caseFill = fill;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DIM}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 dimLeast = caseFill * dimRoom( transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + dimLeast * dimLeast );`);
  };
  m.customProgramCacheKey = () => 'navitimer polished steel';
}

export function finishSteel(M) {
  dimRoom(M.polished);
  dimRoom(M.polishedAO);
  // The frosted floor of the clasp's engraved B: the same pale grey whichever way the plate shines.
  M.frosted = new THREE.MeshStandardMaterial({ color: 0xc4c6c9, metalness: 0.55, roughness: 0.6, vertexColors: true });
}
