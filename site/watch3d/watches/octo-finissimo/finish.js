// The Octo Finissimo's own materials, and the light room its polished steel mirrors.
// makeFinish(M, renderer) -> F, one set shared by every part; F.dispose() frees the room. Without a renderer (node) the
// steels mirror whatever the scene has.
//
// Why a room of its own. This watch is flat mirrors: a flat face shows one small patch of its surroundings, all at once. In
// the kit's dim studio most of them went dark together, and in the display case a face between two lamps is black. In the
// maker's pictures they run from white to mid-grey and turn over as the watch moves. So polished steel mirrors ROOM, and in
// the display case it keeps a share of it under the lamps (FILL), which still flash far over it.
import * as THREE from '../../vendor/three.module.js';
import { BrushedMaterial } from '../../kit/brushed.js';

export const COL = {
  steel: 0xd2d3d5,      // [R] a shade whiter than the kit's steel
  dial: 0x101215,       // [R] the matt black lacquer: the maker's front picture reads #101113 to #1b1c1e
  print: 0xe9eaeb,      // [R] small-seconds marks, SWISS MADE
  rhodium: 0xe2e3e5,    // [R] applied numerals, batons, name, hands
  flange: 0xb9babb,     // [R] the blasted ring round the dial
  engrave: 0x77797d,    // [R] the grey floor of the case back's letters
  ceramic: 0x0a0b0d,    // [R] the crown's insert
  gilt: 0xd2a24a,       // [R] gilt letters, balance and wheels of the movement
};

// Brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3); 1 is a white wall.
// A corner facet of the lugs, seen from the front, looks along its own diagonal just under the horizon; the slim bevel above
// it looks along the horizon; the octagon round the bezel and the bracelet's tongues look nearly straight out to the front.
// Never under 0.28, so that no facet is a hole; every border is at least 3 degrees soft.
const ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float panel( float a, float c, float h ) { float q = abs( mod( degrees( a ) - c + 540.0, 360.0 ) - 180.0 ); return 1.0 - smoothstep( h - 3.5, h + 3.5, q ); }
vec3 room( vec3 d ) {
  float flat_ = length( d.xy ), a = atan( d.y, d.x );
  // walls: white panels of unequal width with dark ones between, so that a facet goes from white to dark within a few
  // degrees of turning and two neighbours seldom match; in the front view the upper lugs are white and the lower ones dark
  float wall = 0.42 + 1.23 * ( panel( a, 50.0, 17.0 ) + panel( a, 124.0, 17.0 ) + panel( a, 190.0, 12.0 ) + 0.85 * panel( a, 250.0, 11.0 ) + 0.8 * panel( a, 304.0, 7.0 ) + 0.9 * panel( a, 6.0, 9.0 ) );
  wall *= 0.92 + 0.18 * d.y + 0.25 * d.z;
  wall *= 1.0 - 0.35 * bar( d.z + 0.10 * sin( 3.0 * a ), - 0.44, - 0.26, 0.05 );                    // a dark skirting under the horizon
  // ahead: a pale screen with three slanting dark cards, for the octagon and the tongues to flash against
  float ahead = 0.92 + 0.22 * d.y - 0.12 * d.x;
  ahead = mix( ahead, 0.36, bar( d.x + 0.42 * d.y, 0.17, 0.31, 0.03 ) );
  ahead = mix( ahead, 0.40, bar( d.x - 0.55 * d.y, - 0.44, - 0.30, 0.03 ) );
  ahead = mix( ahead, 0.42, bar( d.y - 0.25 * d.x, - 0.42, - 0.24, 0.04 ) );
  float v = mix( ahead, wall, smoothstep( 0.42, 0.72, flat_ ) );
  // behind, for the underside and the bracelet's inside
  float back = 0.62 + 0.26 * sin( 4.0 * d.y + 2.0 * d.x + 0.6 );
  v = mix( v, back, smoothstep( - 0.35, - 0.7, d.z ) );
  // lamps
  v += 2.3 * bar( d.x, - 0.66, - 0.44, 0.03 ) * bar( d.y, 0.40, 0.70, 0.03 ) * smoothstep( - 0.05, 0.05, d.z );
  v += 1.7 * bar( d.x, 0.52, 0.64, 0.03 ) * bar( d.y, - 0.30, 0.55, 0.04 ) * smoothstep( - 0.05, 0.05, d.z );
  v += 1.3 * bar( d.y, 0.86, 0.96, 0.03 );
  return max( v, 0.28 ) * vec3( 0.992, 0.997, 1.0 );
}`;

/** Bake a room given as GLSL `vec3 room( vec3 d )` into an environment map. The caller disposes of the target. */
function bake(renderer, source) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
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

const FILL = 0.5;            // [E] share of the room kept under the display case's lamps
const CASE_DAY = 1 / 8;      // what the case gives polished metal by day (kit/display.js, GAIN); night dims it from there
const onWrist = (scene) => !!scene && !!scene.children && scene.children.some(o => o.name === 'wrist');

/**
 * Polished steel with a room of its own. In the classic light its envMap is that room. In the display case the stage swaps
 * the envMap; then FILL of the room is laid under the lamps, dimmed as the case is dimmed when night falls. On the wrist the
 * real room is light all round, so nothing is added. A class, because parts make copies and a copy must keep all this.
 */
class Mirror extends THREE.MeshPhysicalMaterial {
  constructor(p) { super(p); this.own = null; this.fill = { value: 0 }; }
  copy(src) { super.copy(src); this.own = src.own || null; this.fill = { value: 0 }; return this; }
  onBeforeRender(renderer, scene) {
    this.fill.value = !this.own || this.envMap === this.own || onWrist(scene) ? 0 : FILL * Math.min(1, this.envMapIntensity / CASE_DAY);
  }
  onBeforeCompile(s) {
    s.uniforms.ownRoom = { value: this.own }; s.uniforms.ownFill = this.fill;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform samplerCube ownRoom;\nuniform float ownFill;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef ENVMAP_TYPE_PMREM
  if ( ownFill > 0.0 ) {
    vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
    vec3 least = ownFill * diffuseColor.rgb * textureLod( ownRoom, ray, roughnessToMip( material.roughness ) ).rgb;
    reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least );
  }
#endif`);
  }
  customProgramCacheKey() { return 'octo-finissimo-mirror'; }
}

/**
 * The bezel's satin. On a cone brushed outwards a lamp shows as bright sectors, where the grain lies square to the half-way
 * direction between lamp and eye. Bulgari's front picture has three, at 12, half past 4 and half past 7: two soft lamps,
 * left and right of the camera. The site's rooms are too even to draw them, so these two are worked out here, as a share of
 * the light already on the face: they turn with the view, in every light, and go dark with the rest at night.
 */
class Swept extends BrushedMaterial {
  onBeforeCompile(s) {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef USE_ANISOTROPY
  {
    vec2 off = vec2( 1.0 );
    for ( int i = 0; i < 2; i ++ ) {
      vec3 lamp = normalize( ( viewMatrix * vec4( i == 0 ? 0.878 : - 0.878, 0.319, 0.358, 0.0 ) ).xyz );
      float t = dot( normalize( material.anisotropyB ), normalize( lamp + geometryViewDir ) ) / ${SWEEP.width.toFixed(3)};
      off[ i ] = 1.0 - exp( - 0.5 * t * t );
    }
    float sweep = mix( ${SWEEP.dark.toFixed(3)}, ${SWEEP.light.toFixed(3)}, 1.0 - off.x * off.y );
    reflectedLight.indirectSpecular *= sweep; reflectedLight.directSpecular *= sweep;
  }
#endif`);
  }
  customProgramCacheKey() { return 'octo-finissimo-swept'; }
}
const SWEEP = { dark: 0.5, light: 1.1, width: 0.14 };   // [R] share of the light between and in the sectors; how wide they are

/** A fine tooth without direction (blasted steel, the dial's grained lacquer): bumps `size` mm across that lean the
 *  normal by `depth`, fixed to the part and faded out where they are smaller than a pixel. A class, for the same reason. */
class Grained extends THREE.MeshPhysicalMaterial {
  constructor(p, size = 0.05, depth = 0.4) { super(p); this.grain = { value: new THREE.Vector2(size, depth) }; }
  copy(src) { super.copy(src); this.grain = { value: src.grain ? src.grain.value.clone() : new THREE.Vector2(0.05, 0.4) }; return this; }
  onBeforeCompile(s) {
    s.uniforms.grain = this.grain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTooth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTooth = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTooth;
uniform vec2 grain;
vec3 toothAt( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ) - 0.5; }
vec3 toothOn( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( toothAt( i ), toothAt( i + vec3( 1, 0, 0 ) ), f.x ), mix( toothAt( i + vec3( 0, 1, 0 ) ), toothAt( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( toothAt( i + vec3( 0, 0, 1 ) ), toothAt( i + vec3( 1, 0, 1 ) ), f.x ), mix( toothAt( i + vec3( 0, 1, 1 ) ), toothAt( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
// three sizes of bump, each on a lattice turned away from the others, so no rows show
vec3 tooth( vec3 p ) {
  const mat3 A = mat3( 0.36, 0.48, - 0.8, - 0.8, 0.6, 0.0, 0.48, 0.64, 0.6 ), B = mat3( 0.6, - 0.64, 0.48, 0.0, 0.6, 0.8, - 0.8, - 0.48, 0.36 );
  return 0.6 * toothOn( A * p ) + 0.6 * toothOn( B * p * 1.37 + 11.0 ) + 0.45 * toothOn( A * B * p * 2.1 + 29.0 );
}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 q = vTooth / grain.x + 700.0, w = fwidth( vTooth / grain.x );
  float seen = 1.0 - smoothstep( 0.45, 1.5, max( w.x, max( w.y, w.z ) ) );
  normal = normalize( normal + grain.y * seen * tooth( q ) );
}`);
  }
  customProgramCacheKey() { return 'octo-finissimo-grained'; }
}

const GRAIN_DEPTH = 0.22;   // [R] how deep the kit's brushing is cut here (its own is 0.28)

export function makeFinish(M, renderer) {
  const baked = renderer ? bake(renderer, ROOM) : null, room = baked && baked.texture;
  const lit = (m) => { if (room) { m.envMap = room; m.envMapIntensity = 1; } return m; };
  const mirrorOf = (color, roughness, ao = false) => {
    const m = lit(new Mirror({ color, metalness: 1, roughness }));
    m.vertexColors = ao; m.own = room;
    return m;
  };
  const satin = (from, gain, copy = from.clone()) => {
    const m = lit(copy);
    m.color.setHex(COL.steel).multiplyScalar(gain); m.normalScale.setScalar(GRAIN_DEPTH);
    return m;
  };
  const F = {
    // case, bezel, bracelet, clasp: the two finishes of the watch
    polished: mirrorOf(COL.steel, 0.07),              // every mirror face
    polishedAO: mirrorOf(COL.steel, 0.07, true),      // the same with grey vertex colours (needs them: black without)
    brushed: satin(M.brushed, 0.94),                  // satin; UVs in mm / BRUSH_TILE with U along the grain
    swept: satin(M.brushed, 0.94, new Swept({}).copy(M.brushed)),   // the same on the bezel's cone, with its bright sectors
    brushedAO: satin(M.brushedAO, 0.94),
    fine: satin(M.satin, 0.92),                       // the clasp's blades
    // dial furniture and hands: rhodium plated, polished
    rhodium: mirrorOf(COL.rhodium, 0.1),
    print: new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.6 }),
    dial: new Grained({ color: COL.dial, metalness: 0, roughness: 0.66, specularIntensity: 0.32, envMapIntensity: 0.35 }, 0.085, 0.42),
    blasted: lit(new Grained({ color: COL.flange, metalness: 1, roughness: 0.5 }, 0.05, 0.7)),
    ceramic: new THREE.MeshPhysicalMaterial({ color: COL.ceramic, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
    engrave: new THREE.MeshStandardMaterial({ color: COL.engrave, metalness: 0.7, roughness: 0.62 }),
    shadow: new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.75 }),   // the floor of a gap
    room,
    dispose() { if (baked) baked.dispose(); },
  };
  return F;
}
