// The Happy Sport's own finishes, beside the kit's (M). One place, so parts built separately match. A part that needs a map of its own
// clones the material here with F.copy(m) and adds the map; it does not change the colour, metalness or roughness. If a finish reads wrong
// in a part, say so; do not retune it there. (A plain clone() loses what is written into the shader: always F.copy.)
//
//   F.steel, F.rose, F.yellow     a metal each: { polished, dome, link, polishedAO, satin, hand, groove, floor }. Steel is the kit's M.polished and
//       M.satin with settings: a room of this watch's (room.js), a color. What the kit has no setting for comes from the Datejust's shared helpers,
//       calm() for the lamps and keepLight() for the display case. Gold, and metal that stands over the dial, carry this file's own light()
//       polished    case, bezel, crown, links, clasp, buckle; polishedAO the same with vertex colours for shade in corners
//       dome        the bezel: polished, in a room of its own, black from 2 to 5 and 7 to 10 o'clock (room.js)
//       link        the bracelet's links: polished, in a room that gives each one a run from gray to white and a dark line
//       satin       the wrist side of the links and clasp, the back's inner ring; uv in mm / BRUSH_TILE with U along the grain, as M.satin
//       hand        numerals, hands: flat faces a shade softer than polished
//       groove      the cut down the middle of the centre links: grey steel in the shade of its own walls
//       floor       the floor of an engraving
//   F.metals(model) => { body, trim }: the metals of a version. body: case, lugs, back, outer links, clasp, buckle. trim: bezel, wall,
//       crown, studs, centre links, numerals, hands, the stones' settings
//   F.dark, F.gasket              seams, holes, screw slots
//   F.lightOf(m, scene)           'studio', 'case' or 'wrist': which light a material is in now
//   F.overDial(m)                 lets a polished copy that stands over the dial mirror it: the wall round it and the stones' settings show the
//       numerals, the track and the rays of the guilloche, as in the maker's pictures. dial.js gives the picture of itself: F.dialSeen
import * as THREE from '../../vendor/three.module.js';
import { calm } from '../../families/datejust/finish.js';
import { keepLight } from '../../families/datejust/caselight.js';
import { ROOM, roomOf } from './room.js';
import { D } from './dims.js';

// sRGB. Steel: Chopard's Lucent Steel, a little whiter than the kit's. Golds: the ratio of the three channels, in linear light, over the
// middle tones of the bezels: rose 1 : .69 : .46 (278608-6002), yellow 1 : .73 : .28 (278608-4001). [R] research/watch3d/happy-sport-33.md
export const COL = { steel: 0xd3d4d5, rose: 0xecc9a9, yellow: 0xedd089, engrave: 0x47484c, jewel: 0xb0285c, ink: 0x16204e, inkBlack: 0x15161a };

// The display case is nearly black between its lamps, and wide polished faces went black there. FILL of this watch's own room stays under
// them, never less than LEAST; the lamps flash far over that. On the wrist the room is real light all round, and the fill is off.
const FILL = 0.7, LEAST = 0.13, CASE_DAY = 1 / 8;       // CASE_DAY: the strength kit/display.js gives a polished metal by day
const GLARE = 0.5;              // the share of the studio's hard lamps taken off steel: they lay on the links as white sheets
const IN_CASE = [1.6, 1.5, 1.8];    // the display case keeps a dim copy of each room under its lamps (caselight.js): how much brighter than the Datejust's
const worn = (scene) => scene.children.some((o) => o.name === 'wrist');

export function makeFinish(M, room, domeRoom = room, linkRoom = room) {
  const rooms = [room, domeRoom, linkRoom];
  const own = [], keep = (m) => { own.push(m); return m; };
  const lightOf = (m, scene) => (worn(scene) ? 'wrist' : m.envMap && !rooms.some((r) => r.texture === m.envMap) ? 'case' : 'studio');

  // the dial as the metal over it sees it: a map from above, half its width in mm, and none until the dial is there
  const dialSeen = { map: { value: null }, half: { value: 13 }, there: { value: 0 } };
  const OVER = `
    uniform sampler2D dialSeen; uniform float dialHalf, dialThere; varying vec3 vOver; varying mat3 vOverIn;
    /** What a mirrored ray meets in the dial, a: how much of it is dial. ray and the place in the world's axes. */
    vec4 dialMet( vec3 ray, vec3 lit ) {
      vec3 d = normalize( ray * vOverIn ); float down = ( vOver.z - ${D.dialZ.toFixed(2)} ) / max( - d.z, 1e-3 );
      vec2 p = vOver.xy + d.xy * down; float in1 = dialThere * smoothstep( 0.0, 0.05, - d.z ) * ( 1.0 - smoothstep( 12.3, 12.6, length( p ) ) );
      float blur = log2( 1.0 + 0.25 * down );
      return vec4( texture2D( dialSeen, p / ( 2.0 * dialHalf ) + 0.5, blur ).rgb * lit, in1 );
    }`;

  /** Puts a metal in this watch's light. gold: dark reflections in gold are redder than bright ones, as in the maker's pictures. */
  function light(m, { gold = false, fill = FILL, k = 1, over = false, whose = 0 } = {}) {
    const u = { value: 0 }, before = m.onBeforeCompile;
    m.envMap = rooms[whose].texture; m.envMapIntensity = k;
    m.onBeforeRender = (_, scene) => { dialSeen.there.value = dialSeen.map.value ? 1 : 0; u.value = lightOf(m, scene) === 'case' ? fill * Math.min(1, m.envMapIntensity / CASE_DAY / k) : 0; };
    m.onBeforeCompile = (s, r) => {
      if (before) before.call(m, s, r);
      s.uniforms.caseFill = u;
      if (over) {
        Object.assign(s.uniforms, { dialSeen: dialSeen.map, dialHalf: dialSeen.half, dialThere: dialSeen.there });
        // the place and the axes on the watch: a setting stands in turning groups of its own, so both go by way of the watch's frame
        s.uniforms.watchIn = m.userData.watchIn;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 watchIn; varying vec3 vOver; varying mat3 vOverIn;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOver = ( watchIn * modelMatrix * vec4( position, 1.0 ) ).xyz; vOverIn = transpose( mat3( watchIn ) );');
      }
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float caseFill;\n${ROOM}\n${over ? OVER : ''}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { vec3 ray = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
            vec3 least = caseFill * max( ${LEAST.toFixed(2)}, room( ray, ${whose.toFixed(1)} ) ) * diffuseColor.rgb;
            reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least );
            ${over ? `vec3 lit = max( textureLod( envMap, envMapRotation * ( vOverIn * vec3( 0.0, 0.0, 1.0 ) ), 6.0 ).rgb * envMapIntensity, vec3( caseFill ) );
            vec4 met = dialMet( ray, lit ); reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, met.rgb * diffuseColor.rgb, met.a );
            reflectedLight.directSpecular *= 1.0 - met.a;` : ''} }`)
        .replace('#include <opaque_fragment>', `${gold ? `
          { float top = max( max( diffuseColor.r, diffuseColor.g ), diffuseColor.b ), peak = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
            vec3 hue = pow( diffuseColor.rgb / max( top, 1e-3 ), vec3( mix( 1.65, 0.75, smoothstep( 0.0, 0.95, peak ) ) ) );
            outgoingLight = mix( outgoingLight, hue * peak, 0.85 ); }` : ''}
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `happy sport metal ${gold} ${LEAST} ${over} ${whose}`;
    m.userData.lit = { gold, fill, k, over, whose };
    return m;
  }
  /** The kit's steel in one of this watch's rooms. */
  function kitLight(m, { whose = 0, glare = GLARE } = {}) {
    m.envMap = rooms[whose].texture; m.envMapIntensity = 1; m.color.setHex(COL.steel);
    keepLight(calm(m, glare), roomOf(whose, IN_CASE[whose]), `happy sport room ${whose}`);
    m.userData.lit = { kit: true, whose, glare, gold: false };
    return m;
  }
  /** A copy that keeps its place in the light. The part that asks for it frees it. */
  const copy = (m, more = {}) => {
    const c = m.clone(), { lit } = m.userData;
    if (lit) { c.onBeforeCompile = () => {}; (lit.kit ? kitLight : light)(c, lit); if (lit.kit) c.color.copy(m.color); }
    return Object.assign(c, more);
  };

  /** Lets a polished copy mirror the dial. Its mesh must be in the scene when it is drawn. */
  const overDial = (m) => {
    const u = m.userData.watchIn = { value: new THREE.Matrix4() }, lit = { ...m.userData.lit, fill: FILL, over: true };
    m.onBeforeCompile = () => {}; light(m, lit);
    const was = m.onBeforeRender;
    m.onBeforeRender = (r, scene, camera, geometry, object, group) => {
      was.call(m, r, scene, camera, geometry, object, group);
      let top = object; while (top.parent && top.name !== 'watch') top = top.parent;       // the watch's own group: index.js, kit/versions.js
      u.value.copy(top.matrixWorld).invert();
    };
    return m;
  };

  const metal = (color, gold) => {
    const phys = (roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
    const satin = gold && M.satin.clone(); if (gold) satin.color.setHex(color);
    const kit = !gold && { polished: keep(kitLight(M.polished.clone())), dome: keep(kitLight(M.polished.clone(), { whose: 1 })), link: keep(kitLight(M.polished.clone(), { whose: 2 })), polishedAO: keep(kitLight(M.polishedAO.clone())), satin: keep(kitLight(M.satin.clone())) };
    return {
      name: gold || 'steel',
      ...(kit || {
        polished: keep(light(phys(0.05), { gold: true })),
        dome: keep(light(phys(0.05), { gold: true, whose: 1 })),
        link: keep(light(phys(0.05), { gold: true, whose: 2 })),
        polishedAO: keep(light(phys(0.05, { vertexColors: true }), { gold: true })),
        satin: keep(light(satin, { gold: true })),
      }),
      hand: keep(light(phys(0.16), { gold: !!gold, fill: 0.75 })),
      groove: keep(light(phys(0.42, { color: new THREE.Color(color).multiplyScalar(0.5) }), { gold: !!gold, fill: 0.7 })),
      floor: keep(new THREE.MeshStandardMaterial({ color: gold ? new THREE.Color(color).multiplyScalar(0.3) : COL.engrave, metalness: 0.4, roughness: 0.7 })),
    };
  };
  const F = { steel: metal(COL.steel, ''), rose: metal(COL.rose, 'rose'), yellow: metal(COL.yellow, 'yellow'), COL, copy, lightOf, light, overDial, dialSeen };
  F.dark = keep(new THREE.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0.3, roughness: 0.75 }));
  F.gasket = keep(new THREE.MeshStandardMaterial({ color: 0x121316, metalness: 0, roughness: 0.85 }));
  F.metals = (model) => ({ body: model && model.metal === 'rose' ? F.rose : F.steel, trim: !model || model.metal === 'steel' ? F.steel : model.metal === 'steel-yellow' ? F.yellow : F.rose });
  F.all = own;
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
