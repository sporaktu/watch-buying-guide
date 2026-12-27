// Polished metal cut in two facets along a ridge: the hands of a dress watch, the long sides of an applied marker.
//
// A flat facet mirrors one small patch of the room. In the studio (env.js) both facets of a hand mostly meet the same grey card, in the display case
// (display.js) the same dark wall, and on the wrist the same pale one: the ridge is lost, and the hand with it. So such a metal brings the piece of a
// room that a watchmaker's photographer sets up for it: a soft box above, a dark table below, a long run from one to the other, and a few things in
// between. That room stands still, in the watch's axes, and what a facet shows of it is worked out at every dot from the direction the dot mirrors, so
// it slides over the metal as the watch turns. Nothing is switched and nothing is kept from an earlier angle.
//
// What else there is to see goes with it: in the case the lamps pass over it, and on the wrist it is the wrist's own room that is seen, bright where
// this one is bright and dim where it is dark. At night it goes out with the rest.
//
// A facet as flat as geometry makes it is one tone from end to end. Real ones are a breath rounded by the polishing: crown() gives the normals that.
import * as THREE from '../vendor/three.module.js';

const num = (v) => v.toFixed(3);
const aim = (up) => { const l = Math.hypot(...up); return `vec2( ${num(up[0] / l)}, ${num(up[1] / l)} )`; };

/** Where the light stands on Rolex's pictures of its hands: a little left of 12. */
export const TWELVE = [-0.34, 0.94];

/** The rooms, each a function of `up`, where its light stands in the plane of the dial. GLSL for the brightness of the direction d (the watch's axes: +Z out of the dial, +Y to 12). */
export const ROOMS = {
  // For the facets of a hand. lean: how far they lean, in degrees; the room is drawn for 13 and stretched for more. a is how high towards the light a facet looks,
  // s how far to the side: a hand that points nearly at the light still has a bright side and a dark one, which a plain lamp would not give it.
  // A soft box from straight ahead to 40 degrees up, brightest in its middle, and a dark ceiling over it; a dark table below, and past its edge the pale floor.
  // The two facets look some 50 degrees apart, so while one leaves the soft box the other comes to it. The window's bar and the lamp on the table move along
  // a hand when the watch is turned sideways.
  hand: (up, lean = 13) => `vec2 up = ${aim(up)}; float r = length( d.xy ), c = dot( d.xy, up ) / max( r, 1e-3 ), s = dot( d.xy, vec2( up.y, - up.x ) );
    float a = ${num(1.12 * 13 / lean)} * degrees( atan( r, d.z ) ) * c / sqrt( c * c + 0.25 );
    float v = mix( 0.05, 0.6, smoothstep( - 9.0, 10.0, a ) );
    v += 0.3 * exp( - pow( ( a - 19.0 - 10.0 * s ) / 9.0, 2.0 ) );
    v *= 1.0 - 0.9 * smoothstep( 23.0, 43.0, a );
    v *= 1.0 - 0.3 * exp( - pow( ( s - 0.16 - 0.004 * a ) / 0.05, 2.0 ) );
    v += 0.1 * exp( - pow( ( a + 30.0 ) / 9.0, 2.0 ) - pow( ( s + 0.12 ) / 0.22, 2.0 ) );
    return v + 0.72 * smoothstep( 46.0, 72.0, a > 0.0 ? a - 6.0 : - a );`,
  // For facets that lean some 50 degrees: they mirror what stands round the watch, a pale wall on one side and a dark one on the other.
  marker: (up) => `vec2 up = ${aim(up)}; float s = dot( d.xy, vec2( up.y, - up.x ) );
    float v = mix( 0.06, 0.98, smoothstep( - 0.42, 0.42, dot( d.xy, up ) ) );
    v *= 0.78 + 0.22 * cos( 5.0 * d.z + 2.0 * s - 0.4 );
    return v + 0.1 * smoothstep( 0.0, 0.6, abs( d.z ) );`,
};

// How much of its own room it shows, how much of the place's, and whether the brightest things in the place are held back too (the wrist has no lamps).
const PLACES = { studio: [1, 0, 0], case: [0.92, 1, 0], wrist: [0.42, 1, 1] };
const CASE_DAY = 1 / 8;       // the strength the display case gives a polished metal's room by day (display.js, GAIN)
const own = { value: 0 }, place = { value: 0 }, through = { value: 0 };    // set by each material just before it is drawn

/** Which light a material is drawn in: the wrist's room, the display case's, or the studio's. */
function where(m, scene) {
  if (scene.children.some((o) => o.name === 'wrist room')) return 'wrist';
  return m.envMap && m.envMap === scene.environment ? 'case' : 'studio';
}

/** A class, because clones must keep it, those too that the date lens and the stage make. */
export class FacetMetal extends THREE.MeshPhysicalMaterial {
  constructor() { super(); this.cut = { light: ROOMS.hand(TWELVE), only: '', roof: '', before: null, key: '' }; }
  copy(from) { super.copy(from); if (from.cut) this.cut = from.cut; return this; }
  onBeforeRender(renderer, scene) {
    const at = where(this, scene), [mine, theirs, dimmed] = PLACES[at];
    const strength = this.envMap ? this.envMapIntensity : scene.environmentIntensity;       // as three.js has it; night dims the one or the other
    own.value = mine * (at === 'case' ? strength / CASE_DAY : strength); place.value = theirs; through.value = dimmed;
  }
  onBeforeCompile(sh, renderer) {
    if (sh.uniforms.cutOwn) return;      // made from another such metal, whose shader work is called below: this one's facets count
    const { light, only, roof, before } = this.cut, vary = `${only ? 'varying float vCut;\n' : ''}${roof ? 'varying vec3 vRoof;\nvarying vec3 vRoofX;\nvarying vec2 vRoofWay;\n' : ''}`;
    Object.assign(sh.uniforms, { cutOwn: own, cutPlace: place, cutThrough: through });
    sh.vertexShader = `${only ? `attribute float ${only};\n` : ''}${vary}${sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${only ? `vCut = abs( ${only} );` : ''}
      ${roof ? 'vRoof = vec3( position.xy, normal.z ); vRoofX = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vRoofWay = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xy;' : ''}`)}`;
    sh.fragmentShader = `${vary}uniform float cutOwn, cutPlace, cutThrough;\nfloat cutRoom( vec3 d ) { ${light} }\n${sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${roof ? `{ ${roof} }` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec3 seen = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        float room = max( 0.0, cutRoom( seen ) );
        vec3 there = reflectedLight.indirectSpecular * cutPlace, mine = diffuseColor.rgb * cutOwn * room;
        // the place is seen as bright as the room lets it: dim where that is dark. A lamp is not held back
        there *= mix( min( 1.0, room ), 1.0, ( 1.0 - cutThrough ) * smoothstep( 0.5, 1.6, max( there.r, there.g ) ) );
        vec3 both = sqrt( there * there + mine * mine );
        reflectedLight.indirectSpecular = ${only ? 'mix( reflectedLight.indirectSpecular, both, step( 0.5, vCut ) )' : 'both'};
        reflectedLight.directSpecular *= 0.3;      // the page's lamps are points: on a mirror they burn a spot no room would show
      }`)}`;
    if (before) before.call(this, sh, renderer);          // a gold's colour goes over the finished steel
  }
  customProgramCacheKey() { const { light, only, roof, key } = this.cut; return `${key}|facet metal ${only} ${light} ${roof}`; }
}

/**
 * `metal` (polished, one of the kit's or a watch's own) as such a metal. light: one of ROOMS. only: the name of a number each corner carries, not 0 on the
 * facets; the rest of the part then mirrors what it did. roof, for a plate that is flat in the model and has its facets only in the light:
 *   lean   how far each of the two leans away from the middle line (the hand's own Y), in degrees
 *   over   how far, in mm, the pale one runs over that line (0)
 *   hub    inside this radius, in mm, the plate is one face that leans towards the light (0); Infinity: all of it is
 */
export function facetMetal(metal, { light = ROOMS.hand(TWELVE), only = '', roof = null, up = TWELVE } = {}) {
  const m = new FacetMetal().copy(metal), tan = roof && num(Math.tan(roof.lean * Math.PI / 180)), hub = roof && roof.hub || 0;
  const mine = Object.prototype.hasOwnProperty.call(metal, 'onBeforeCompile');
  m.cut = { light, only, before: mine ? metal.onBeforeCompile : null, key: mine ? metal.customProgramCacheKey() : '', roof: !roof ? '' : `if ( vRoof.z > 0.95 ) {
      float off = vRoof.x + ${num(roof.over || 0)} * clamp( 6.0 * dot( vRoofWay, ${aim(up)} ), - 1.0, 1.0 ), soft = max( fwidth( vRoof.x ), 0.012 );
      vec3 sides = vRoofX * ( ${tan} * ( smoothstep( - soft, soft, off ) * 2.0 - 1.0 ) + 0.06 * off ), one = ${tan} * ( viewMatrix * vec4( ${aim(up)}, 0.0, 0.0 ) ).xyz;
      normal = normalize( normal + mix( sides, one, ${hub === Infinity ? '1.0' : hub ? `1.0 - smoothstep( ${num(hub)} - 0.02, ${num(hub)}, length( vRoof.xy ) )` : '0.0'} ) + 0.003 * vRoof.y * normalize( cross( normal, vRoofX ) ) );
    }` };
  return m;
}

/**
 * Rounds the facets of a hand that points along +Y, in the light only: no corner moves. A face counts as a facet when it leans to one side by more than 6 and
 * less than 26 degrees. across, along: the degrees a facet's normal turns from its ridge to its edge, and over `length` mm of the hand.
 */
export function crown(g, { across = 4, along = 1.6, length = 10, width = 0.7 } = {}) {
  const p = g.attributes.position, n = g.attributes.normal, DEG = Math.PI / 180;
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i), side = Math.abs(x);
    if (z < 0.9 || side < 0.1) continue;
    const a = Math.sign(x) * (Math.abs(p.getX(i)) / width - 0.5) * across * DEG, b = (p.getY(i) / length) * along * DEG, k = Math.hypot(x + a, y + b, z);
    n.setXYZ(i, (x + a) / k, (y + b) / k, z / k);
  }
  return g;
}
