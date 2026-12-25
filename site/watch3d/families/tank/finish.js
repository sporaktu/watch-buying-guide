// The Tank's metals, inks and leathers beside the kit's materials (M). makeFinishes() makes one set for each metal the family is sold in,
// once for the life of the watch; build.js hands every part the set of the version worn as F. A part that needs a map of its own clones a
// material here and adds the map; it never changes one. (A clone of a lifted() material must be lifted again: three.js does not copy it.)
import * as THREE from '../../vendor/three.module.js';

/** Colours, sRGB, read off the maker's pictures; research/watch3d/cartier-tank.md. deep: the floor of an engraving. */
export const METALS = {
  steel: { base: 0xcbccce, deep: 0x6f7072 },
  rose: { base: 0xf0c4a2, deep: 0xb08062 },
  yellow: { base: 0xecce9a, deep: 0xa0804c },
  platinum: { base: 0xd6d6d4, deep: 0x7c7c7a },
};

/** Gold is no one colour: in the maker's pictures its shade is deep (blue to red 0.41 in yellow gold, 0.53 in rose) and its lights are pale (0.83,
 *  0.87), where a renderer's gold keeps one tint throughout [R] WGTA0211-1, WGTA0011-1. The tint is raised to a power that falls as the light
 *  grows; the light itself stays. Yellow gold keeps its colour further into the light than rose gold; the shader tells it by its tint, so clones and
 *  painted parts follow by themselves. Steel and platinum have next to no tint, so it does nothing to them. */
const DEPTH = `{ vec3 tint = max( diffuseColor.rgb / max( max( diffuseColor.r, diffuseColor.g ), max( diffuseColor.b, 1e-4 ) ), vec3( 0.02 ) ), luma = vec3( 0.2126, 0.7152, 0.0722 );
        float was = dot( outgoingLight, luma ), seen = pow( clamp( was, 0.0, 1.0 ), 0.4545 ), yellow = 1.0 - smoothstep( 0.387, 0.41, tint.b );
        outgoingLight *= pow( tint, vec3( mix( mix( 0.55, -0.6, smoothstep( 0.4, 1.0, seen ) ), mix( 0.75, -0.55, smoothstep( 0.55, 0.98, seen ) ), yellow ) ) );
        outgoingLight *= was / max( dot( outgoingLight, luma ), 1e-5 ); }`;
/** The brushed metals: the same depth, and in the bright rooms less of a step between a bar that looks up and one that looks down. The maker's
 *  two bars are 198 and 185 [R] WSTA0106-1; the studio's lamps made them 233 and 129. The kit's own changes to the shader stay. */
const EVEN = `
  #ifdef USE_ENVMAP
  { float seen = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ); outgoingLight *= mix( 1.0, 0.68 * pow( seen, -0.5 ), step( 0.6, envMapIntensity ) ); }
  #endif`;
function deepened(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '';
  m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${EVEN}\n${DEPTH}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `tank evened ${key}`;
  return m;
}

/**
 * A polished face turned away from every lamp mirrors a nearly black room, and none may go black: the darkest reflections are lifted to a
 * deep tone of the metal's own colour while brighter ones keep their value. That tone is brightest where the face looks at the viewer and
 * falls away to its edges, as in the maker's pictures, whose rounded sides run 100, 204, 244, 248, 241, 189, 142 across [R] WGTA0303-1. studio, box: the least light of the face in the studio (and on
 * the wrist) and in the display case. Night leaves next to no room at all, and there the lift goes with it.
 */
export function lifted(m, studio = 0.12, box = 0.1) {
  const f = (v) => v.toFixed(3);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), room = step( 0.6, envMapIntensity ), lit = smoothstep( 0.05, 0.1, envMapIntensity );
        float front = clamp( dot( normalize( normal ), normalize( vViewPosition ) ), 0.0, 1.0 ), turn = mix( mix( 0.75, 1.5, smoothstep( 0.6, 0.98, front ) ), mix( 0.3, 2.6, smoothstep( 0.6, 1.0, front ) ), room );
        float least = max( mix( ${f(box)}, ${f(studio)}, room ) * turn * lit, 1e-4 );
        float up = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 );
        outgoingLight = mix( diffuseColor.rgb / max( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ) * up, outgoingLight * ( up / light ), clamp( light / least, 0.0, 1.0 ) );
        float low = max( min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) ), 0.0 );
        outgoingLight += lit * ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 ); }
      #endif
      ${DEPTH}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `tank lifted ${studio} ${box}`;
  return m;
}

/** Shader line for leather and thread: the light a bright room scatters onto their unlit side, which the page's lamps leave nearly black.
 *  keep is a factor in the shader (the shade in a hole). It goes out at night as the lift does. */
export const scattered = (keep = '1.0', studio = 0.24, box = 0.3) => `
  #ifdef USE_ENVMAP
  outgoingLight += diffuseColor.rgb * ${keep} * mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
  #endif
  #include <opaque_fragment>`;

/** How wide a painted picture may be: 4096 pixels, or less where the page has lowered the renderer's limit for a phone. */
export const widest = (renderer, most = 4096) => Math.min(most, renderer?.capabilities?.maxTextureSize || most);

/** { steel, rose, yellow, platinum }, each: polished, polishedAO, soft, brushed, brushedAO, satin, engraved, dark, gasket. */
export function makeFinishes(M) {
  const own = [], mat = (m) => { own.push(m); return m; };
  const dark = mat(new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside
  const sets = {};
  for (const [name, c] of Object.entries(METALS)) {
    const metal = (roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color: c.base, metalness: 1, roughness, ...more });
    const tint = (m) => { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.color.set(c.base); return mat(deepened(k)); };   // the kit's brushed steel in this metal's colour
    sets[name] = {
      name, base: c.base,
      polished: mat(lifted(metal(0.09), 0.24)),
      polishedAO: mat(lifted(metal(0.09, { vertexColors: true }), 0.24)),      // darkened by vertex colours in its corners
      soft: mat(lifted(metal(0.2), 0.14, 0.12)),                         // small round things, or each mirrors the whole room in small
      brushed: tint(M.brushed), brushedAO: tint(M.brushedAO), satin: tint(M.satin),
      engraved: mat(new THREE.MeshPhysicalMaterial({ color: c.deep, metalness: 1, roughness: 0.45 })),
      dark, gasket: M.gasket,
    };
  }
  return { sets, dispose() { for (const m of own) m.dispose(); } };
}
