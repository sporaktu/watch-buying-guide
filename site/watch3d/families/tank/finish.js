// The Tank's metals, inks and leathers beside the kit's materials (M). makeFinishes() makes one set for each metal the family is sold in,
// once for the life of the watch; build.js hands every part the set of the version worn as F. A part that needs a map of its own clones a
// material here and adds the map; it never changes one. (A clone of a lifted() material must be lifted again: three.js does not copy it.)
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, rng } from '../../kit/geo.js';
import { SENT } from '../rolex-sunray.js';
import { OURS, makeRooms } from './rooms.js';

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
/** [R] gold's colour on the maker's fronts at a brightness of 0.15, 0.25, 0.4, 0.55, 0.7, 0.82 and 0.92, as shares of that brightness: deep and
 *  brown in the dark, pale in the light, and deeper on brushed bars than on polished sides. WGTA0211, 0343, 0342; WGTA0011, 0010. */
const AT = [0.15, 0.25, 0.4, 0.55, 0.7, 0.82, 0.92];
const HUES = {
  yellow: [[1.68, 0.88, 0.2], [1.62, 0.89, 0.225], [1.394, 0.945, 0.335], [1.26, 0.971, 0.502], [1.19, 0.981, 0.624], [1.141, 0.987, 0.72], [1.1, 0.993, 0.77]],
  rose: [[1.75, 0.83, 0.47], [1.69, 0.845, 0.49], [1.477, 0.9, 0.596], [1.345, 0.931, 0.662], [1.244, 0.955, 0.737], [1.158, 0.971, 0.832], [1.12, 0.979, 0.865]],
  yellowBrushed: [[1.75, 0.865, 0.13], [1.668, 0.886, 0.158], [1.502, 0.926, 0.245], [1.371, 0.956, 0.358], [1.279, 0.97, 0.479], [1.245, 0.975, 0.527], [1.2, 0.985, 0.573]],
  roseBrushed: [[1.9, 0.8, 0.3], [1.774, 0.832, 0.377], [1.619, 0.871, 0.455], [1.457, 0.908, 0.564], [1.367, 0.929, 0.632], [1.313, 0.94, 0.671], [1.28, 0.95, 0.7]],
};
const vec = (c) => `vec3( ${c.map((v) => v.toFixed(3)).join(', ')} )`;
const hue = (id) => (id ? HUES[id].slice(1).reduce((t, c, i) => `mix( ${t}, ${vec(c)}, smoothstep( ${AT[i]}, ${AT[i + 1]}, seen ) )`, vec(HUES[id][0])) : 'vec3( 1.0 )');
/** In a room of our own (rooms.js) the metal shows just what the room says: what the light has become is measured against the metal's own colour,
 *  given the colour gold has at that brightness, and sent back through the stage's tone curve. tankRoom is 1 only while the material wears that
 *  room: the display case and the wrist hang up theirs. By night the usual way takes over again. */
const SENT_ON = SENT.replace('vec3 sent(', 'vec3 tankSent(');
const RAW = 'vec3 tankRaw = outgoingLight;';
const OWN = (id) => `if ( tankRoom > 0.0 ) {
        float seen = clamp( dot( tankRaw, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( dot( diffuse, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ), 0.0, 0.96 );
        outgoingLight = mix( outgoingLight, tankSent( min( ${hue(id)} * seen, vec3( 0.97 ) ) ), tankRoom * smoothstep( 0.35, 0.7, envMapIntensity ) );
      }`;
/** Tells the shader of `m` whether it wears its own room. The stage's lamps would lay one white sheet over such a face; a tenth of them is left. */
export function roomed(m, s, lamps = 'reflectedLight.directSpecular *= 1.0 - 0.9 * tankRoom;') {
  s.uniforms.tankRoom = { get value() { return OURS.has(m.envMap) ? 1 : 0; } };
  s.fragmentShader = `uniform float tankRoom;\n${SENT_ON}\n${s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n  ${lamps}`)}`;
}
/** The brushed metals: the same depth, and on the wrist less of a step between a bar that looks up and one that looks down. The kit's own
 *  changes to the shader stay. */
const EVEN = `
  #ifdef USE_ENVMAP
  { float seen = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ); outgoingLight *= mix( 1.0, 0.68 * pow( seen, -0.5 ), step( 0.6, envMapIntensity ) ); }
  #endif`;
/** The kit's scratches are a hundredth of a millimetre and melt into one tone from arm's length, where the maker's pictures still show fine
 *  light lines of 0.05 to 0.15 mm, a tenth of the light up and down [R] WSTA0106-1, WSTA0105-1. This is a grey tile of those: noise drawn out
 *  along the grain, every row begun at a place of its own. */
const TILE = 512, TILE_MM = 9;
function streaks() {
  const r = rng(1917), n = TILE, h = new Float32Array(n * n);
  for (const [wide, long, much] of [[1, 32, 0.6], [2, 32, 0.8], [2, 64, 0.6], [4, 64, 0.45]]) for (let row = 0; row < n; row += wide) {
    const cells = n / long, v = Array.from({ length: cells }, () => r() * 2 - 1), from = r() * n;
    for (let x = 0; x < n; x++) {
      const at = ((x + from) % n) / long, i = Math.floor(at), f = at - i, e = f * f * (3 - 2 * f), t = much * (v[i % cells] * (1 - e) + v[(i + 1) % cells] * e);
      for (let w = 0; w < wide; w++) h[(row + w) * n + x] += t;
    }
  }
  const d = new Uint8Array(n * n * 4); let sum = 0; for (const v of h) sum += v * v;
  const k = 40 / Math.sqrt(sum / h.length);
  for (let i = 0; i < n * n; i++) { d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = Math.max(0, Math.min(255, 128 + h[i] * k)); d[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
/** lines: { map, k }, the streaks and how far they go up and down; gold: whose colours it takes. */
function deepened(m, lines, gold) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '', fine = `vec2( ${(BRUSH_TILE / TILE_MM).toFixed(4)}, ${(BRUSH_TILE / TILE_MM / m.map.repeat.y).toFixed(4)} )`;
  m.onBeforeCompile = function (s, r) {
    before?.call(this, s, r); s.uniforms.tankLines = { value: lines.map };
    s.fragmentShader = `uniform sampler2D tankLines;\n${s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>\n  diffuseColor.rgb *= 1.0 + ${(2 * lines.k).toFixed(3)} * ( texture2D( tankLines, vMapUv * ${fine}, - 0.7 ).r - 0.5 );`)
      .replace('#include <opaque_fragment>', `${RAW}\n${EVEN}\n${DEPTH}\n#ifdef USE_ENVMAP\n${OWN(gold && `${gold}Brushed`)}\n#endif\n#include <opaque_fragment>`)}`;
    roomed(this?.isMaterial ? this : m, s);
  };
  m.customProgramCacheKey = () => `tank evened ${gold} ${lines.k} ${key}`;
  return m;
}

/**
 * A polished face turned away from every lamp mirrors a nearly black room, and none may go black: the darkest reflections are lifted to a
 * deep tone of the metal's own colour while brighter ones keep their value. That tone is brightest where the face looks at the viewer and
 * falls away to its edges, as in the maker's pictures, whose rounded sides run 100, 204, 244, 248, 241, 189, 142 across [R] WGTA0303-1. studio, box: the least light of the face in the studio (and on
 * the wrist) and in the display case. Night leaves next to no room at all, and there the lift goes with it.
 */
export function lifted(m, studio = 0.12, box = 0.1) {
  const f = (v) => v.toFixed(3), gold = m.userData.gold || null;
  m.onBeforeCompile = function (s) {
    roomed(this?.isMaterial ? this : m, s);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      ${RAW}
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
      #ifdef USE_ENVMAP
      ${OWN(gold)}
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `tank lifted ${studio} ${box} ${gold}`;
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

/** { steel, rose, yellow, platinum }, each: polished, polishedAO, soft, brushed, brushedAO, satin, engraved, dark, gasket. line: the case's,
 *  which chooses the rooms of its sides and bars. A clone that must stay in the kit's studio sets its envMap to null. */
export function makeFinishes(M, renderer = null, line = 'must') {
  const own = [], mat = (m) => { own.push(m); return m; }, bent = /^(francaise|americaine|skeleton)$/.test(line), sides = bent ? 'broad' : 'polish', bars = line === 'francaise' ? 'satin' : bent ? 'bentBar' : 'bar', grain = line === 'francaise' ? 0.26 : bent ? 0.6 : 0.4, rooms = makeRooms(renderer, [...new Set([sides, bars, 'polish', 'satin', 'band', 'hide', ...(bent ? ['facets'] : [])])]);
  const lines = mat(streaks()); lines.anisotropy = M.maxAniso || 1;
  const dark = mat(new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside
  const sets = {};
  for (const [name, c] of Object.entries(METALS)) {
    const gold = HUES[name] ? name : null, inRoom = (m, room) => { if (rooms) m.envMap = rooms[room]; m.userData = { ...m.userData, gold, ...(name === 'platinum' && { alloy: name }) }; return m; };
    const metal = (roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color: c.base, metalness: 1, roughness, ...more });
    const tint = (m, room, k) => { const t = m.clone(); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; t.color.set(c.base); return mat(deepened(inRoom(t, room), { map: lines, k }, gold)); };   // the kit's brushed steel in this metal's colour
    sets[name] = {
      name, base: c.base, hideRoom: rooms ? rooms.hide : null, crownRoom: rooms ? rooms.facets : null,      // what the strap and the Américaine's crown mirror in the studio
      polished: mat(lifted(inRoom(metal(0.09), sides), 0.24)),
      polishedAO: mat(lifted(inRoom(metal(0.09, { vertexColors: true }), 'polish'), 0.24)),      // darkened by vertex colours in its corners
      soft: mat(lifted(inRoom(metal(0.2), 'polish'), 0.14, 0.12)),                         // small round things, or each mirrors the whole room in small
      brushed: tint(M.brushed, bars, grain), brushedAO: tint(M.brushedAO, 'band', 0.24), satin: tint(M.satin, 'satin', 0.18),
      engraved: mat(new THREE.MeshPhysicalMaterial({ color: c.deep, metalness: 1, roughness: 0.45 })),
      dark, gasket: M.gasket,
    };
  }
  return { sets, dispose() { for (const m of own) m.dispose(); rooms?.dispose(); } };
}
