// The Royal Oak's own materials, for either metal, and the light room its polished faces mirror.
// Brushed and satin steel are the kit's (kit/brushed.js); gold is the same metal tinted.
// makeFinish(M, renderer, metal) -> F, one set shared by every part; F.dispose() frees the room.
import * as THREE from '../../vendor/three.module.js';

// The polished bevels are the point of this watch. In the maker's front picture the facets of the bezel facing 12, 3, 6
// and 9 are white and the four between them run from grey to near black; as the watch turns they change over [R]. A
// bevel seen from the front mirrors the room's horizon on its own side, so the room is written that way: bright walls
// towards 12, 3, 6 and 9, soft dark corners between them that never reach black, a light ceiling and a grey floor.
// Directions are in the watch's axes (+Z out of the dial, +Y to 12). The room stands still while the camera goes round.
const ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float r = max( length( d.xy ), 1e-4 ), four = ( d.x * d.x * d.x * d.x + d.y * d.y * d.y * d.y ) / ( r * r * r * r ); // 1 on an axis, 0.5 between (pow of a negative number is undefined)
  float wall = mix( 0.13, 1.35, smoothstep( 0.56, 0.86, four ) );
  wall *= 1.0 - 0.3 * smoothstep( 0.0, 0.9, - d.y / r );                       // a little lighter towards 12
  wall += 0.35 * bar( four, 0.5, 0.515, 0.01 );                                // a thin light down the middle of each corner
  wall = mix( wall, 0.3, 0.75 * bar( d.z, 0.42, 0.52, 0.04 ) );                // a dark line under the ceiling
  float ceiling = 0.5 + 0.45 * smoothstep( - 0.5, 0.6, d.y + 0.4 * d.x );
  float v = mix( wall, ceiling, smoothstep( 0.5, 0.75, d.z ) );
  v = mix( v, 0.42 + 0.35 * smoothstep( - 0.4, 0.6, d.y ), smoothstep( - 0.35, - 0.75, d.z ) );
  v += 2.4 * bar( d.x, - 0.62, - 0.4, 0.03 ) * bar( d.y, 0.28, 0.6, 0.03 ) * step( 0.0, d.z ); // two lamps for the flashes
  v += 1.8 * bar( d.x, 0.3, 0.55, 0.03 ) * bar( d.y, - 0.5, - 0.2, 0.03 ) * step( d.z, 0.0 );
  v *= 1.0 + 0.11 * sin( 19.0 * d.x + 6.0 * d.z ) * sin( 17.0 * d.y - 5.0 * d.z );                // slow waves, so that no flat facet is one even grey
  return v * vec3( 1.0, 0.996, 0.99 );
}`;

/** Bake a room, given as GLSL `vec3 room( vec3 d )`, into an environment map; the caller disposes of the target. */
export function bakeRoom(renderer, source) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${source}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}

export const YELLOW = 0xe2bc7c;      // [R] 18 ct yellow gold: the maker's middle tone (220,181,114) is warmer than it looks beside the dial
const GOLD_FLOOR = 0x3a2408;          // [R] the maker's darkest gold is a warm brown (132,98,43); without a floor it turned olive
export const PINK = 0xe2a67e;        // [R] the pink gold bridges and rotor
export const LUME_DAY = '#f2f3ee';   // [R] white by day
export const LUME_NIGHT = '#8dffa8'; // [E] Super-LumiNova [P]; no picture of it glowing was found, green assumed

/**
 * Polished metal that always mirrors a share of the watch's own room, whatever light the stage has it in. The display
 * case (kit/display.js) swaps every room for small lamps in the dark: the bevels flash there, but between two lamps a
 * whole facet went black. The share is added as light of the metal's own, so the stage puts it out at night. A class,
 * because the parts make copies, and a copy must keep it.
 */
const SHARE = 0.36;                  // [E]
class MirrorMaterial extends THREE.MeshPhysicalMaterial {
  copy(source) { super.copy(source); this.room = source.room || null; return this; }
  onBeforeCompile(shader) {
    shader.uniforms.ownRoom = { value: this.room };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform samplerCube ownRoom;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef ENVMAP_TYPE_PMREM
  totalEmissiveRadiance *= diffuseColor.rgb * textureLod( ownRoom, transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix ), roughnessToMip( material.roughness ) ).rgb;
#else
  totalEmissiveRadiance = vec3( 0.0 );   // no room to read: add nothing, or the steel turns pale and flat
#endif`);
  }
  customProgramCacheKey() { return 'royal-oak-mirror'; }
}
function mirrorOf(from, color, room, roughness = 0.07) {
  const m = new MirrorMaterial();
  THREE.MeshPhysicalMaterial.prototype.copy.call(m, from);
  if (color !== null) m.color.set(color);
  m.roughness = roughness; m.room = room; m.envMap = room;
  if (room) { m.envMapIntensity = 1 - SHARE; m.emissive.set(0xffffff); m.emissiveIntensity = SHARE; }
  m.userData = { ...m.userData, sparkle: { strength: 1 / (1 - SHARE) } };   // the case's lamps at their full strength
  return m;
}

/** Bead-blasted metal: a fine sandy grain (0.035 mm) that stays with the metal, and fades out where it is too small to see. */
function sandy(m) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSand = position / 0.035;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSand;
vec3 sandAt( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
vec3 sand( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( sandAt( i ), sandAt( i + vec3( 1, 0, 0 ) ), f.x ), mix( sandAt( i + vec3( 0, 1, 0 ) ), sandAt( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( sandAt( i + vec3( 0, 0, 1 ) ), sandAt( i + vec3( 1, 0, 1 ) ), f.x ), mix( sandAt( i + vec3( 0, 1, 1 ) ), sandAt( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 w = fwidth( vSand ); float seen = 1.0 - smoothstep( 0.5, 1.6, max( w.x, max( w.y, w.z ) ) );
  normal = normalize( normal + 0.5 * seen * ( sand( vSand + 500.0 ) - 0.5 ) );
}`);
  };
  m.customProgramCacheKey = () => 'royal-oak-sandy';
  return m;
}

const GRAIN_FINE = 1.7, GRAIN_DEPTH = 0.2;   // [R] the brushing's lines, this many times closer than the kit's, and their depth (the kit's is 0.42)

/** metal: 'steel' or 'gold', the metal of case, bezel and bracelet. */
export function makeFinish(M, renderer, metal = 'steel') {
  const room = renderer ? bakeRoom(renderer, ROOM) : null, gold = metal === 'gold';
  const copy = (from, color) => {
    const m = from.clone();
    if (color !== null) m.color.set(color);
    return m;
  };
  const bright = room && room.texture;
  const body = gold ? YELLOW : null;
  // Brushed faces are the light ones in the maker's pictures, near white beside the dark bevels; the kit's steel came out
  // mid grey there. The gain is on the colour.
  // The kit's grain is drawn finer and shallower here: at its own size and depth it showed as hard black and white lines from
  // near, where the maker's brushing is a close, soft satin [R] steel-front-ap-hires-2.
  const fine = (t) => { const c = t.clone(); c.repeat.set(1, GRAIN_FINE); c.needsUpdate = true; own.push(c); return c; };
  const own = [], lines = fine(M.brushC), scratches = fine(M.brushN);
  const satin = (from) => { const m = copy(from, body); m.map = lines; m.normalMap = scratches; m.normalScale.setScalar(GRAIN_DEPTH); m.color.multiplyScalar(gold ? 1.3 : 1.35); if (gold) { m.emissive.set(GOLD_FLOOR); m.emissiveIntensity = 0.8; } return m; };
  const pinkSatin = copy(M.brushed, PINK);
  const lume = M.lume.clone();
  lume.color.set(LUME_DAY);
  lume.userData.lume = { color: LUME_NIGHT, strength: 0.8 };
  const F = {
    metal,
    // case, bezel, bracelet
    polished: mirrorOf(M.polished, body, bright),        // every mirror-polished bevel
    polishedAO: mirrorOf(M.polishedAO, body, bright),    // the same with grey vertex colours (black without them)
    brushed: satin(M.brushed),       // grain along U, UVs in mm / BRUSH_TILE
    brushedAO: satin(M.brushedAO),   // the same with grey vertex colours
    blasted: sandy(new THREE.MeshStandardMaterial({ color: gold ? 0xb8995a : 0x96989a, metalness: 1, roughness: 0.62, envMap: room && room.texture })), // the underside
    // white gold: bezel screws on both watches; markers, hands and monogram on the steel one
    white: mirrorOf(M.polished, 0xdcdcdb, bright),
    marker: mirrorOf(M.polished, gold ? YELLOW : 0xcfd1d3, bright, 0.17),   // softer: on bevels a pixel wide a true mirror breaks into beads
    // the movement's pink gold: bridges, balance, rotor
    pink: mirrorOf(M.polished, PINK, bright),
    pinkBrushed: pinkSatin,
    lume,
    room: room && room.texture,
    dispose() { if (room) room.dispose(); own.forEach(t => t.dispose()); },
  };
  return F;
}
