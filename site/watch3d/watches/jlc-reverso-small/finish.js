// The Reverso's materials beside the kit's (M). index.js makes one set for the metal worn and hands it to every part as F; a change of metal makes a
// new set with new parts. A part that needs a map of its own clones a material here and adds the map; it changes neither the colour nor
// the roughness. (A clone of a lifted() material must be lifted again: three.js does not copy it.) The strap is the exception: it is
// kept through a change of metal, so it uses M, LEATHERS and its own materials, never F.
import * as THREE from '../../vendor/three.module.js';

/** The two metals, sRGB, read off the maker's pictures (medians of lit areas); research/watch3d/jlc-reverso-small.md. */
export const METALS = {
  steel: { steel: true, hand: 0x0f548c, handDeep: 0x0a3a66, emblem: 0xe6e7e8 },           // hands blued: (15,64,112) in the middle tone, (35,98,163) lit
  pink: { gold: 0xf0bfa0, goldDeep: 0xb07a5e, hand: 0xf0bfa0, handDeep: 0xc79a80, emblem: 0xf0bfa0 },   // 18 ct pink gold: hub (243,207,181), sandblasted slope (206,167,148)
};

/**
 * The straps, read off the maker's flat pictures and corrected after each strap was laid beside its own.
 *   base, light   the scales; light where they catch the room     crease   the pale lines between them     thread, lining
 */
export const LEATHERS = {
  blue:    { name: 'blue alligator', kind: 'alligator', base: 0x091d3e, light: 0x203862, crease: 0x56688a, thread: 0x1d3356, lining: 0xd9c29c },
  taupe:   { name: 'taupe alligator', kind: 'alligator', base: 0x573e33, light: 0x6e564c, crease: 0xab9a92, thread: 0x6b5346, lining: 0xd9c29c },
  red:     { name: 'vermilion red alligator', kind: 'alligator', base: 0x850f07, light: 0x9a1718, crease: 0xbc4043, thread: 0x9a1a16, lining: 0xd9c29c },
  carmine: { name: 'carmine red alligator', kind: 'alligator', base: 0x3e0d14, light: 0x55202b, crease: 0x8a5562, thread: 0x57182a, lining: 0xd9c29c },
  green:   { name: 'green alligator', kind: 'alligator', base: 0x002c0d, light: 0x0a4a2a, crease: 0x437a5d, thread: 0x0a4a26, lining: 0xd9c29c },
  black:   { name: 'black alligator', kind: 'alligator', base: 0x0c0b0c, light: 0x232222, crease: 0x757070, thread: 0x171515, lining: 0xd9c29c },
  grey:    { name: 'grey alligator', kind: 'alligator', base: 0x4a3f3e, light: 0x62575a, crease: 0xa1999b, thread: 0x5f5453, lining: 0xd9c29c },
  ostrich: { name: 'light brown ostrich', kind: 'ostrich', base: 0xa9572a, light: 0xc98755, crease: 0x5a2410, thread: 0xdcb87e, lining: 0xd9c29c },
};

/** The dial's colours, alike on every version but for the emblem. */
export const DIAL = { ground: 0xdcdfe3, centre: 0xf3f5f9, ray: 0xc4c7cc, opaline: 0xe2e5e8, ink: 0x050505, printedEmblem: 0xb0b2b4 };

// Where the watch is, for the light drawn below. The room's strength alone can't say: it is 1 in the studio, about an eighth in the display case, and on
// the wrist it falls from 1 to 0.085 as evening comes. So a material looks for the wrist view's room, and there its drawn light follows the strength.
const WHERE = `uniform float onArm;
  #define ROOM_FULL mix( step( 0.6, envMapIntensity ), 1.0, onArm )
  #define ROOM_LIT mix( smoothstep( 0.05, 0.1, envMapIntensity ), min( envMapIntensity, 1.0 ), onArm )
`;
/** Puts `code` in place of the shader's last step, and tells it whether the watch is on the wrist. */
export function drawnLight(m, code, key) {
  const onArm = { value: 0 };
  m.onBeforeCompile = (s) => { s.uniforms.onArm = onArm; s.fragmentShader = WHERE + s.fragmentShader.replace('#include <opaque_fragment>', code); };
  m.onBeforeRender = (renderer, scene) => { onArm.value = scene.children.some((o) => o.name === 'wrist room') ? 1 : 0; };
  m.customProgramCacheKey = () => `reverso ${key}`;
  return m;
}

/**
 * A polished face turned away from every lamp mirrors a nearly black room. The owner's rule is that none may go black, so the darkest
 * reflections are lifted to a deep tone of the metal's own colour while brighter ones keep their value.
 *   studio, box   the least light of the face in the studio and in the display case (on the wrist the studio's)
 *   facet         { lo, hi, box }: for small flat facets, which each show one single spot of the room. The least light then runs from lo to hi
 *                 of the metal's own brightness with the direction the facet mirrors (up and to the left is bright), as in a workshop's
 *                 window light, so that neighbouring facets part into three tones at any angle. box: the share of it in the display case
 *   shaded        the vertex colours darken the least light too, so that a line meant to be dark stays dark
 * Night leaves next to no room at all, and there the lift goes with it.
 * The page's tone curve takes a little off all three channels alike, which turns dark gold to olive; the last line gives it back first.
 */
export function lifted(m, studio = 0.13, box = 0.11, facet = null, shaded = false) {
  const f = (v) => v.toFixed(3);
  return drawnLight(m, `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), room = ROOM_FULL, lit = ROOM_LIT, toe = smoothstep( 0.05, 0.1, envMapIntensity );
        float least = mix( ${f(box)}, ${f(studio)}, room ), mine = max( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
        ${facet ? `vec3 seen = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix );
        least = max( least, mine * mix( ${f(facet.lo)}, ${f(facet.hi)}, smoothstep( 0.3, 0.93, dot( seen, vec3( -0.451, 0.551, 0.702 ) ) ) ) * mix( ${f(facet.box)}, 1.0, room ) );` : ''}
        ${shaded ? 'least *= vColor.r * vColor.r;' : ''}
        least = max( least * lit, 1e-4 );
        float up = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 );
        vec3 deep = pow( diffuseColor.rgb, vec3( 1.0 + 0.55 * clamp( 1.0 - up / mine, 0.0, 1.0 ) ) );      // gold that mirrors gold: redder as it darkens
        outgoingLight = mix( deep / max( dot( deep, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ) * up, outgoingLight * ( up / light ), clamp( light / least, 0.0, 1.0 ) );
        float low = max( min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) ), 0.0 );
        outgoingLight += toe * ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 ); }
      #endif
      #include <opaque_fragment>`, `lifted ${studio} ${box} ${facet ? Object.values(facet).join(' ') : ''} ${shaded}`);
}

/** Shader line for leather and thread: the light a bright room scatters onto their unlit side, which the page's lamps leave nearly
 *  black. keep is a factor in the shader (the shade in a hole). It goes out at night as the lift does. */
export const scattered = (keep = '1.0', studio = 0.24, box = 0.3) => `
  #ifdef USE_ENVMAP
  outgoingLight += diffuseColor.rgb * ${keep} * mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, ROOM_FULL ) * ROOM_LIT;
  #endif
  #include <opaque_fragment>`;

/** How wide a painted picture may be: 4096 pixels, or less where the page has lowered the renderer's limit for a phone. */
export const widest = (renderer) => Math.min(4096, renderer?.capabilities?.maxTextureSize || 4096);

/** metal: 'steel' or 'pink'. */
export function makeFinish(M, metal) {
  const L = METALS[metal], F = { L, metal }, own = [];
  const mat = (name, m) => { F[name] = m; own.push(m); return m; };
  const made = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  const of = (kit, roughness) => (L.steel ? kit.clone() : made(L.gold, roughness));
  // --- the metal the watch is made of
  mat('bright', lifted(of(M.polished, 0.06)));                                   // polished: shoulders, gadroons, sides, crown, bracelet
  mat('brightAO', of(M.polished, 0.06)); F.brightAO.vertexColors = true; lifted(F.brightAO);   // darkened by vertex colours in its corners
  mat('crown', of(M.polished, 0.1)); F.crown.vertexColors = true; lifted(F.crown, 0.2, 0.18, { lo: 0.3, hi: 1.05, box: 0.85 }, true);   // the crown: its low cap a soft run of light, so that the emblem's dark outline shows on it
  mat('flat', lifted(of(M.polished, 0.08), 0.24, 0.2, { lo: 0.24, hi: 0.78, box: 0.8 }));      // broad flat mirrors that show one spot of the room: the plain back, the lugs' fronts. A soft run of light over them
  mat('sharp', lifted(of(M.polished, 0.05), 0.12, 0.1, { lo: 0.16, hi: 1.15, box: 0.72 }));    // small facets
  mat('brushed', lifted(of(M.brushed, 0.34), 0.12, 0.1));                        // straight brushing along U: the case's end faces, the carriage's bevels and outside
  mat('satin', lifted(of(M.satin, 0.3), 0.1, 0.1));                              // undersides, bars
  mat('blast', lifted(made(L.steel ? 0xc6c8ca : 0xe4b59b, 0.55), 0.24, 0.2));   // sandblasted: the gadroons' grooves, the window's slope, the carriage's end walls. Its grain is the part's own map
  mat('engraved', made(L.steel ? 0x77797c : L.goldDeep, 0.5));                   // the floor of an engraving
  // --- hands, emblem
  mat('hand', lifted(made(L.hand, metal === 'steel' ? 0.32 : 0.16), 0.06, 0.05, { lo: 0.2, hi: 1.1, box: 0.8 }));
  mat('emblem', lifted(made(L.emblem, 0.22), 0.3, 0.26, { lo: 0.22, hi: 1.75, box: 0.95 }));      // its face the brightest thing on the dial, its lower bevels dark
  // --- steel whatever the case is, and what is dark
  { const soft = M.polished.clone(); soft.roughness = 0.34; mat('steel', lifted(soft, 0.2, 0.18)); }                                      // the pin in the hands' middle, the sprung balls, the bars: small rounds with one soft light on them. A sharp mirror this small gathers every lamp of the room and glitters like a stone
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
