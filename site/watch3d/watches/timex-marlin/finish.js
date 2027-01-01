// The Marlin's materials beside the kit's (M). index.js makes them once and hands them to every part as F. A part that needs a map of its own
// clones a material here and adds the map. (A clone of a lifted() material must be lifted again: three.js does not copy it.)
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';

/** Colours read off the pictures (medians of lit areas), sRGB; research/watch3d/timex-marlin.md. */
export const COL = {
  dial: 0xc9c4ba,             // front: the silver runs from (145,138,130) in shade to (186,182,173) in light, a warm grey
  dialRim: 0xd6d1c7,          // dial: the rolled rim, always the lightest part
  ink: 0x17171a,              // the minute marks, TIMEX and the code
  marker: 0x1a1a1c, markerLip: 0xcbbb9f,      // dial: the numerals' gloss black, and the warm bright edge round each
  hand: 0x1b1c20,             // quillandpad-17: blackened hands, (51,53,58) in full light
  leather: 0x141416, crease: 0x060607,        // front: (44,44,44) median with its shine; the furrows between the scales
  lining: 0xc4a789, stamp: 0x6e4a33, threadIn: 0xd8c0a4,       // hewore-2 (227,202,178) in sun, timeandtide-2 (153,136,123) in shade: a pale tan
  thread: 0x0f0f11, strapEdge: 0x17171a,
};

/**
 * A polished face turned away from every lamp mirrors a nearly black room. The owner's rule is that none may go black, and in the maker's pictures the
 * watch stands in a tent of white cloth: its steel is bright where it mirrors the sides, darker where it mirrors the camera. So the darkest
 * reflections are lifted to such a room, in neutral greys, while brighter ones keep their own value.
 *   studio, box   the room's middle brightness in the studio and in the display case
 * Night leaves next to no room at all, and there the lift goes with it; on the wrist it goes down as the light does (kit/left.js).
 */
export function lifted(m, studio = 0.16, box = 0.17) {
  m.onBeforeCompile = (s) => {
    fade(s);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        vec3 to = inverseTransformDirection( reflect( - normalize( vViewPosition ), normal ), viewMatrix );
        float round = atan( to.y, to.x ), sides = 1.0 - smoothstep( 0.15, 0.95, abs( to.z ) );
        float room = 0.62 + sides * ( 1.35 + 0.75 * sin( 2.0 * round + 0.9 ) + 0.4 * sin( 5.0 * round + 2.0 ) );
        float least = room * mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity / left ) ) * smoothstep( 0.05, 0.1, envMapIntensity / left ) * left;
        float lit = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 );
        outgoingLight = mix( vec3( 1.0, 0.992, 0.978 ) * lit, outgoingLight * lit / light, light / lit ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `marlin lifted 2 ${studio} ${box}`;
  return fading(m);
}

/**
 * Shader line for leather and thread: the light a bright room scatters onto their unlit side, without which the page's lamps leave them nearly black.
 * `keep` is a factor in the shader (the shade in the holes). It goes out at night as the lift does, so the shader must fade() and its material be fading().
 */
export const scattered = (keep = '1.0', studio = 0.3, box = 0.36) => `
  #ifdef USE_ENVMAP
  outgoingLight += diffuseColor.rgb * ${keep} * mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity / left ) ) * smoothstep( 0.05, 0.1, envMapIntensity / left ) * left;
  #endif
  #include <opaque_fragment>`;

export function makeFinish(M) {
  const F = { COL }, own = [];
  const mat = (name, m) => { F[name] = m; own.push(m); return m; };
  const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  // --- the maker: "Case Finish: Polished". Case, slope, lugs, crown and buckle are all mirror polished; only the middle of the back is turned satin
  mat('steel', lifted(M.polished.clone()));
  mat('steelAO', M.polished.clone()).vertexColors = true; lifted(F.steelAO);          // darkened by vertex colours in its corners
  mat('steelBack', lifted(M.polished.clone(), 0.34, 0.2));                            // a nearly flat mirror shows one spot of the room
  mat('engraved', metal(0x8b8d90, 0.42));                                             // the floor of a stamped or cut letter
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));    // seams, holes, the inside
  mat('gasket', M.gasket.clone());
  // --- hands: blackened metal, half glossy, with bevelled edges; the tube in the middle is bare steel
  mat('hand', new THREE.MeshPhysicalMaterial({ color: COL.hand, metalness: 0.55, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.12 }));
  mat('pin', lifted(metal(0xd2d3d4, 0.14)));
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
