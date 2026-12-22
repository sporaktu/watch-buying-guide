// The Ludwig's materials beside the kit's (M). index.js makes them once and hands them to every part as F. A part that needs a map of
// its own clones a material here and adds the map; it changes neither the colour nor the roughness. (A clone of a lifted() material
// must be lifted again: three.js does not copy it.)
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the maker's own pictures (medians of lit areas), sRGB; research/watch3d/nomos-ludwig-38-enamel.md. */
export const COL = {
  dial: 0xeeeff1, ink: 0x18181a,                          // front: the dial (247,247,247), its print (33,33,33), both under the glass and the lacquer's shine
  blue: 0x0f4a7e, blueEdge: 0x2a72ad,                     // front: the hands' median (13,74,122), their lit ridge (82,148,194)
  leather: 0x554541, thread: 0x624c44, strapEdge: 0x45362f, lining: 0x664c44,  // front: the strap (81,62,56), its thread (94,67,59); the lining (117,84,75) in the back pictures of both 236 and 237
  rhodium: 0xc3c4c4, gilt: 0xd0a659, jewel: 0xac3c80, screwBlue: 0x1b4f8f,        // DUW4001_Boden_01
};

/**
 * A polished face turned away from every lamp mirrors a nearly black room. The owner's rule is that none may go black, so the darkest
 * reflections are lifted to a grey while brighter ones keep their own value.
 *   studio, box   the least light of the face in the studio and in the display case
 * Night leaves next to no room at all, and there the lift goes with it.
 */
export function lifted(m, studio = 0.16, box = 0.12) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
        outgoingLight *= pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ) / light; }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `ludwig lifted ${studio} ${box}`;
  return m;
}

/**
 * Shader line for leather and thread: the light a bright room scatters onto their unlit side. The maker's strap is an even brown from the lugs
 * down, where the page's lamps leave it nearly black. `keep` is a factor in the shader (the shade in the holes). It goes out at night as the lift does.
 */
export const scattered = (keep = '1.0', studio = 0.3, box = 0.36) => `
  #ifdef USE_ENVMAP
  outgoingLight += diffuseColor.rgb * ${keep} * mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
  #endif
  #include <opaque_fragment>`;

export function makeFinish(M) {
  const F = { COL }, own = [];
  const mat = (name, m) => { F[name] = m; own.push(m); return m; };
  const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  // --- the case, bezel, lugs, crown, back and buckle are all polished steel: the watch has no satin face
  mat('steel', lifted(M.polished.clone()));
  mat('steelAO', M.polished.clone()).vertexColors = true; lifted(F.steelAO);          // darkened by vertex colours in its corners
  mat('steelBack', lifted(M.polished.clone(), 0.4, 0.2));                             // a nearly flat mirror shows one spot of the room; both backs' pictures have it bright
  mat('engraved', metal(0x8b8d90, 0.42));                                             // the floor of an engraved letter
  mat('seat', new THREE.MeshPhysicalMaterial({ color: 0x9b9d9f, metalness: 0.55, roughness: 0.6 }));   // the crystal's speckled seat
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));    // seams, holes, the inside
  mat('gasket', M.gasket.clone());
  // --- hands: tempered blue steel; the pin in the middle is plain steel
  mat('hand', lifted(metal(COL.blue, 0.23), 0.02, 0.02));
  mat('handEdge', lifted(metal(COL.blueEdge, 0.13), 0.03, 0.03));
  mat('pin', lifted(metal(0xd2d3d4, 0.12)));
  // --- movement (237's glass back)
  mat('rhodium', metal(COL.rhodium, 0.3)); mat('rhodiumAO', F.rhodium.clone()).vertexColors = true;    // bridges and main plate; the ribbing is the part's own map
  mat('bevel', lifted(metal(0xd4d5d6, 0.1)));                                         // a bridge's polished edge
  mat('fine', lifted(metal(0xc6c8ca, 0.2)));                                          // plain steel parts
  mat('gilt', lifted(metal(COL.gilt, 0.2), 0.08, 0.08));                              // balance, engraving, escape wheel's train
  mat('screwBlue', lifted(metal(COL.screwBlue, 0.12), 0.03, 0.03));
  mat('jewel', new THREE.MeshPhysicalMaterial({ color: COL.jewel, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
