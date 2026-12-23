// Polished steel that the display case does not turn black. The case, the light readers see, takes a watch's own rooms away and
// brings one that is nearly black between its lamps (kit/display.js). A tall flat flank mirrors one patch of that room: below the
// crown it read 32 of 255, a hole beside the brushed steel, and the sides of the links and the clasp 39 to 49. Rolex's side view has
// them pale, with one dark line along the flank's top edge [R].
//
// A STATED TRICK, the Alpine Eagle's (watches/alpine-eagle-41/finish.js): in the case this steel keeps a dim copy of the room it
// mirrors in the studio, under the lamps, which still flash far over it. It is off in the studio light, at full night, and on the
// wrist, where the room is daylight all round; as night falls it fades with the case.
const FILL = 0.3;            // how much of its own room it keeps: by eye, a step under the brushed steel beside it
const LEAST = 0.4;           // that room's dark lines are lifted to this, or a flank that meets one goes black from edge to edge
const CASE_DAY = 1 / 8;      // envMapIntensity the case gives this steel by day (kit/display.js, GAIN)

/** Changes `m` in place. light: its own room as text (datejust/rooms.js, LIGHTS). A clone() of m loses this. */
export function keepLight(m, light, name) {
  const own = m.envMap, fill = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  const onWrist = (scene) => scene.children.some((o) => o.name === 'wrist room');
  m.onBeforeRender = (_, scene) => { fill.value = m.envMap === own || onWrist(scene) ? 0 : FILL * Math.min(1, m.envMapIntensity / CASE_DAY); };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.uniforms.caseFill = fill;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float caseFill;${light}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if ( caseFill > 0.0 ) {
        vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 least = caseFill * max( ${LEAST.toFixed(2)}, room( ray ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`);
  };
  m.customProgramCacheKey = () => `${key}|explorer case light ${name}`;
  return m;
}
