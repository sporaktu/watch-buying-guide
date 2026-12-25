// The Happy Sport's own finishes, beside the kit's (M). One place, so parts built separately match. A part that needs a map of its own
// clones the material here with F.copy(m) and adds the map; it does not change the colour, metalness or roughness. If a finish reads wrong
// in a part, say so; do not retune it there. (A plain clone() loses what is written into the shader: always F.copy.)
//
//   F.steel, F.rose, F.yellow     a metal each: { polished, polishedAO, satin, hand, floor }
//       polished    case, bezel, crown, links, clasp, buckle; polishedAO the same with vertex colours for shade in corners
//       satin       the wrist side of the links and clasp, the back's inner ring; uv in mm / BRUSH_TILE with U along the grain, as M.satin
//       hand        numerals, hands: flat faces a shade softer than polished
//       floor       the floor of an engraving
//   F.metals(model) => { body, trim }: the metals of a version. body: case, lugs, back, outer links, clasp, buckle. trim: bezel, wall,
//       crown, studs, centre links, numerals, hands, the stones' settings
//   F.dark, F.gasket              seams, holes, screw slots
//   F.lightOf(m, scene)           'studio', 'case' or 'wrist': which light a material is in now
import * as THREE from '../../vendor/three.module.js';
import { ROOM } from './room.js';

// sRGB. Steel: Chopard's Lucent Steel, a little whiter than the kit's. Golds: the ratio of the three channels, in linear light, over the
// middle tones of the bezels: rose 1 : .69 : .46 (278608-6002), yellow 1 : .73 : .28 (278608-4001). [R] research/watch3d/happy-sport-33.md
export const COL = { steel: 0xd3d4d5, rose: 0xecc9a9, yellow: 0xedd089, engrave: 0x47484c, jewel: 0xb0285c, ink: 0x16204e, inkBlack: 0x15161a };

// The display case is nearly black between its lamps, and wide polished faces went black there. FILL of this watch's own room stays under
// them, never less than LEAST; the lamps flash far over that. On the wrist the room is real light all round, and the fill is off.
const FILL = 0.6, LEAST = 0.2, CASE_DAY = 1 / 8;       // CASE_DAY: the strength kit/display.js gives a polished metal by day
const worn = (scene) => scene.children.some((o) => o.name === 'wrist');

export function makeFinish(M, room) {
  const own = [], keep = (m) => { own.push(m); return m; };
  const lightOf = (m, scene) => (worn(scene) ? 'wrist' : m.envMap && m.envMap !== room.texture ? 'case' : 'studio');

  /** Puts a metal in this watch's light. gold: dark reflections in gold are redder than bright ones, as in the maker's pictures. */
  function light(m, { gold = false, fill = FILL, k = 1 } = {}) {
    const u = { value: 0 }, before = m.onBeforeCompile;
    m.envMap = room.texture; m.envMapIntensity = k;
    m.onBeforeRender = (_, scene) => { u.value = lightOf(m, scene) === 'case' ? fill * Math.min(1, m.envMapIntensity / CASE_DAY / k) : 0; };
    m.onBeforeCompile = (s, r) => {
      if (before) before.call(m, s, r);
      s.uniforms.caseFill = u;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float caseFill;\n${ROOM}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { vec3 ray = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
            vec3 least = caseFill * max( ${LEAST.toFixed(2)}, room( ray ) ) * diffuseColor.rgb;
            reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`)
        .replace('#include <opaque_fragment>', `${gold ? `
          { float top = max( max( diffuseColor.r, diffuseColor.g ), diffuseColor.b ), peak = max( max( outgoingLight.r, outgoingLight.g ), outgoingLight.b );
            vec3 hue = pow( diffuseColor.rgb / max( top, 1e-3 ), vec3( mix( 1.65, 0.75, smoothstep( 0.0, 0.95, peak ) ) ) );
            outgoingLight = mix( outgoingLight, hue * peak, 0.85 ); }` : ''}
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `happy sport metal ${gold} ${LEAST}`;
    m.userData.lit = { gold, fill, k };
    return m;
  }
  /** A copy that keeps its place in the light. The part that asks for it frees it. */
  const copy = (m, more = {}) => { const c = m.clone(); if (m.userData.lit) { c.onBeforeCompile = () => {}; light(c, m.userData.lit); } return Object.assign(c, more); };

  const metal = (color, gold) => {
    const phys = (roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
    const satin = M.satin.clone(); satin.color.setHex(color);
    return {
      name: gold || 'steel',
      polished: keep(light(phys(0.05), { gold: !!gold })),
      polishedAO: keep(light(phys(0.05, { vertexColors: true }), { gold: !!gold })),
      satin: keep(light(satin, { gold: !!gold, fill: 0.7 })),
      hand: keep(light(phys(0.16), { gold: !!gold, fill: 0.75 })),
      floor: keep(new THREE.MeshStandardMaterial({ color: gold ? new THREE.Color(color).multiplyScalar(0.3) : COL.engrave, metalness: 0.4, roughness: 0.7 })),
    };
  };
  const F = { steel: metal(COL.steel, ''), rose: metal(COL.rose, 'rose'), yellow: metal(COL.yellow, 'yellow'), COL, copy, lightOf, light };
  F.dark = keep(new THREE.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0.3, roughness: 0.75 }));
  F.gasket = keep(new THREE.MeshStandardMaterial({ color: 0x121316, metalness: 0, roughness: 0.85 }));
  F.metals = (model) => ({ body: model && model.metal === 'rose' ? F.rose : F.steel, trim: !model || model.metal === 'steel' ? F.steel : model.metal === 'steel-yellow' ? F.yellow : F.rose });
  F.all = own;
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
