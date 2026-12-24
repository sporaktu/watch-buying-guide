// The Calatrava's materials beside the kit's (M). index.js makes one set for the version worn and hands it to every part as F; a change of
// version makes a new set with new parts. A part that needs a map of its own clones a material here and adds the map; it changes neither
// the colour nor the roughness. (A clone of a lifted() material must be lifted again: three.js does not copy it.)
import * as THREE from '../../vendor/three.module.js';

/**
 * Colours, sRGB, read off the maker's own pictures (medians of lit areas); research/watch3d/patek-6119.md. The gold is the ratio of its three
 * channels in linear light over the middle tones of the side, back and front pictures: green 0.565, blue 0.29 of red, alike in all three.
 */
export const LOOKS = {
  rose: {
    gold: 0xf0ba8a, goldDeep: 0xb47c55,                    // 18 ct 5N rose gold; goldDeep is the floor of an engraving
    dial: 0xe9e2d9, ink: 0x15110f, ring: 0xe0a878,         // silvery grained (232,223,215); black print; the ring round the seconds dial
    leather: 0x5e2f22, leatherLight: 0x8a5a44, crease: 0xb07a55, thread: 0x4a2a1e, lining: 0x9d8273,   // shiny chocolate brown
    dialName: 'silvery grained',
  },
  white: {
    gold: 0xd9d7d4, goldDeep: 0x8c8a88,                    // 18 ct white gold, a touch warmer than steel
    dial: 0x3c383a, ink: 0xe9e7e6, ring: 0xb9b6b4,         // charcoal, vertical satin (58,53,55); white print
    leather: 0x141212, leatherLight: 0x3a3637, crease: 0x0a0909, thread: 0x121011, lining: 0xc2a389,   // shiny black; the lining is tan
    dialName: 'charcoal satin',
  },
};

/**
 * A polished face turned away from every lamp mirrors a nearly black room. The owner's rule is that none may go black, so the darkest
 * reflections are lifted to a deep tone of the metal's own colour while brighter ones keep their value.
 *   studio, box   the least light of the face in the studio and in the display case (on the wrist the studio's)
 * Night leaves next to no room at all, and there the lift goes with it.
 */
export function lifted(m, studio = 0.13, box = 0.11) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
        float up = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 );
        vec3 own = diffuseColor.rgb / max( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
        outgoingLight = mix( own * up, outgoingLight * ( up / light ), clamp( light / least, 0.0, 1.0 ) ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `6119 lifted ${studio} ${box}`;
  return m;
}

/** Shader line for leather and thread: the light a bright room scatters onto their unlit side, which the page's lamps leave nearly
 *  black. keep is a factor in the shader (the shade in a hole). It goes out at night as the lift does. */
export const scattered = (keep = '1.0', studio = 0.24, box = 0.3) => `
  #ifdef USE_ENVMAP
  outgoingLight += diffuseColor.rgb * ${keep} * mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
  #endif
  #include <opaque_fragment>`;

/** model: one of dims.js's MODELS. */
export function makeFinish(M, model) {
  const L = LOOKS[model.metal], F = { L, metal: model.metal }, own = [];
  const mat = (name, m) => { F[name] = m; own.push(m); return m; };
  const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  // --- case, lugs, bezel, crown, back ring, buckle: all of it polished gold
  mat('gold', lifted(metal(L.gold, 0.06)));
  mat('goldAO', metal(L.gold, 0.06, { vertexColors: true })); lifted(F.goldAO);      // darkened by vertex colours in its corners
  mat('goldFlat', lifted(metal(L.gold, 0.1), 0.34, 0.2));                            // broad flat mirrors that show one spot of the room: the back's ring
  mat('goldSharp', lifted(metal(L.gold, 0.045), 0.1, 0.09));                         // small facets: hobnails, markers, hands
  mat('goldSatin', lifted(metal(L.gold, 0.3), 0.1, 0.1));                            // the buckle's underside, spring bars
  mat('engraved', metal(L.goldDeep, 0.45));                                          // the floor of an engraved or stamped mark
  // --- steel and what is dark
  mat('steel', lifted(M.polished.clone()));                                          // the pinion's tip in the hands' middle
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside
  mat('gasket', M.gasket.clone());
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
