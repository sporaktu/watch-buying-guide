// The diamonds of the set bezel (bezel-diamonds.js): their cut and the light in them. A stone this close to the eye is not a pale faceted
// button: light goes in, is turned round by the facets behind and comes out elsewhere. So the shader follows each ray through the stone's own
// 57 planes, as the wrist view's rings do, but out into a plain painted room instead of the stage's, whose dark ground would turn small stones grey.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { lights, withLight } from './finish.js';

// The cut, for a girdle of radius 1: table 57 %, crown 34.5 degrees, pavilion 40.75, lower halves 77 %. [E] the usual proportions
const TAU = Math.PI * 2, RAD = Math.PI / 180, TABLE = 0.57, STAR = 0.78, LOW = 0.23, CROWN = Math.tan(34.5 * RAD), DEPTH = Math.tan(40.75 * RAD), RIM = 0.02;
const TOP = RIM + (1 - TABLE) * CROWN;

/** { faces: [[corner, ...], ...] of what is seen from above, planes: [x, y, z, w] of all 57 facets }. */
function cut() {
  const at = (r, i, z) => [r * Math.cos(i * TAU / 16), r * Math.sin(i * TAU / 16), z], cos = Math.cos(TAU / 16), faces = [], planes = [];
  const plane = ([a, b, c]) => { const n = cross(a, b, c), d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2]; return d < 0 ? [-n[0], -n[1], -n[2], -d] : [...n, d]; };
  const T = (i) => at(TABLE, i, TOP), S = (i) => at(STAR, i, TOP - (STAR * cos - TABLE) * CROWN), G = (i, s = 1) => at(1, i, s * RIM), L = (i) => at(LOW, i, -RIM - (1 - LOW * cos) * DEPTH), tip = [0, 0, -RIM - DEPTH];
  const facet = (f) => { planes.push(plane(f)); faces.push(f); };
  facet([0, 2, 4, 6, 8, 10, 12, 14].map(T));
  for (let i = 0; i < 16; i += 2) {
    facet([T(i), S(i + 1), T(i + 2)]); facet([T(i), S(i - 1), G(i), S(i + 1)]); planes.push(plane([tip, L(i + 1), G(i, -1)]));
    for (const j of [i, i + 1]) {
      facet([S(i + 1), G(j), G(j + 1)]); planes.push(plane([L(i + 1), G(j + 1, -1), G(j, -1)]));
      faces.push([G(j), G(j, -1), G(j + 1, -1), G(j + 1)], [G(j, -1), at(0.72, j, -0.28), at(0.72, j + 1, -0.28), G(j + 1, -1)]);      // the girdle, and the stone's foot in the metal
    }
  }
  return { faces, planes };
}
function cross(a, b, c) {
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  return n.map((q) => q / l);
}
const { faces, planes } = cut();

/** All the stones as one geometry. list: [{ at: [x, y, z] of the girdle's middle, turn: a quaternion (z out of the table), r: the radius }].
 *  The table is a hair uneven, each stone's its own way, or a lamp of the display case, whose glints follow the drawn faces (kit/display.js),
 *  would fill it whole. The light inside is worked out from `place` and `facet`, which know nothing of that. */
export function stones(list) {
  const P = [], N = [], place = [], facet = [], seat = [], v = new THREE.Vector3(), rand = rng(7);
  for (const { at, turn, r } of list) {
    const put = (f, n, lift = [0, 0, 0]) => f.forEach((p, i) => {
      v.set(p[0], p[1], p[2] + lift[i]).multiplyScalar(r).applyQuaternion(turn); P.push(v.x + at[0], v.y + at[1], v.z + at[2]);
      v.set(...n).applyQuaternion(turn); N.push(v.x, v.y, v.z); place.push(...p); facet.push(...n); seat.push(turn.x, turn.y, turn.z, turn.w);
    });
    const ring = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * TAU / 8; return [0.3 * Math.cos(a), 0.3 * Math.sin(a), TOP]; }), up = [0, 0, 1], rough = ring.map(() => (rand() - 0.5) * 0.09), high = (rand() - 0.5) * 0.05;
    faces.forEach((f, k) => {
      if (!k) { f.forEach((p, i) => { const j = (i + 1) % 8, h = (i + 7) % 8; put([[0, 0, TOP], ring[i], ring[j]], up, [high, rough[i], rough[j]]); put([ring[i], p, f[j]], up, [rough[i], 0, 0]); put([ring[h], p, ring[i]], up, [rough[h], 0, rough[i]]); }); return; }
      let n = cross(...f); const out = n[0] * f[0][0] + n[1] * f[0][1] + n[2] * f[0][2] > 0; if (!out) n = n.map((q) => -q);
      for (let i = 1; i < f.length - 1; i++) put(out ? [f[0], f[i], f[i + 1]] : [f[0], f[i + 1], f[i]], n);
    });
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, size] of [['position', P, 3], ['normal', N, 3], ['place', place, 3], ['facet', facet, 3], ['seat', seat, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, size));
  return g;
}

// What a ray that leaves the stone sees, by its direction w (+Z out of the dial, +Y to 12; it stands still as the watch turns): a white room with
// dark places in it, a few small lamps, darkness below the dial and where whoever looks stands in the light.  [R, by eye] the maker's close-ups
const ROOM = `float a = sin( 6.0 * w.x + 2.0 * w.y + 0.4 ) + sin( 5.5 * w.y - 3.0 * w.x + 1.3 ) + 0.7 * sin( 11.0 * w.x - 8.0 * w.y + 4.0 * w.z );
float v = mix( 0.1, 1.35, smoothstep( - 1.5, 0.3, a ) ) * mix( 0.5, 1.0, smoothstep( - 0.2, 0.35, w.z ) );
v *= 1.0 - 0.5 * smoothstep( 0.93, 0.985, - dot( w, look ) );
return v + 3.0 * smoothstep( 0.86, 0.97, sin( 9.0 * w.x + 1.7 ) * sin( 8.0 * w.y - 0.6 ) );`;

/** The stones' material. metal: the colour a ray meets that leaves through the stone's underside. box: how bright the painted room is in the
 *  display case, where the lamps' glints come on top (kit/display.js); strength as in its sparkle tag. */
export function stoneMaterial(metal, { box = 0.5, strength = 0.8 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0 });
  m.userData.sparkle = { gem: true, strength };
  m.customProgramCacheKey = () => `tubogas stone 3 ${box}`;
  m.onBeforeCompile = (s) => {
    s.uniforms.facets = { value: planes.map((p) => new THREE.Vector4(...p)) }; s.uniforms.seatTone = { value: metal };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 place, facet; attribute vec4 seat; varying vec3 vPlace, vFacet, vFar; varying mat3 vSeat;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPlace = place; vFacet = facet; vFar = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        vec3 q = seat.xyz; float w = seat.w; mat3 own = mat3( modelMatrix ); own /= length( own[ 0 ] );
        vSeat = own * mat3( 1.0 - 2.0 * ( q.y * q.y + q.z * q.z ), 2.0 * ( q.x * q.y + w * q.z ), 2.0 * ( q.x * q.z - w * q.y ), 2.0 * ( q.x * q.y - w * q.z ), 1.0 - 2.0 * ( q.x * q.x + q.z * q.z ), 2.0 * ( q.y * q.z + w * q.x ), 2.0 * ( q.x * q.z + w * q.y ), 2.0 * ( q.y * q.z - w * q.x ), 1.0 - 2.0 * ( q.x * q.x + q.y * q.y ) );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 facets[ ${planes.length} ]; uniform vec3 seatTone; varying vec3 vPlace, vFacet, vFar; varying mat3 vSeat;
      float stoneRoom( vec3 w, vec3 look ) { ${ROOM} }`)
      .replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      {
        vec3 look = normalize( vFar - cameraPosition ), n = normalize( vFacet ), e = normalize( look * vSeat ), p = vPlace; if ( dot( n, e ) > 0.0 ) n = - n;
        float w = 1.0 - 0.172 - 0.828 * pow( 1.0 + dot( n, e ), 5.0 );
        vec3 sum = vec3( ( 1.0 - w ) * stoneRoom( vSeat * reflect( e, n ), look ) ), d = refract( e, n, 1.0 / 2.417 );
        for ( int i = 0; i < 6; i ++ ) {
          float t = 1e3; vec3 f = vec3( 0.0, 0.0, 1.0 );
          for ( int j = 0; j < ${planes.length}; j ++ ) { float r = dot( d, facets[ j ].xyz ); if ( r > 1e-4 ) { float q = ( facets[ j ].w - dot( p, facets[ j ].xyz ) ) / r; if ( q < t ) { t = q; f = facets[ j ].xyz; } } }
          p += d * max( t, 0.0 );
          float c = dot( d, f ), turned = ( 1.0 - c * c ) * 5.842;
          if ( turned < 0.995 ) {      // steep enough to get out; the rest goes on round
            float back = 0.172 + 0.828 * pow( 1.0 - sqrt( 1.0 - turned ), 5.0 );
            if ( f.z < 0.0 ) sum += w * ( 1.0 - back ) * seatTone * 0.35;
            else {
              vec3 r = refract( d, - f, 2.401 ), g = refract( d, - f, 2.417 ), b = refract( d, - f, 2.448 ); if ( dot( b, b ) < 0.5 ) b = g; if ( dot( g, g ) < 0.5 ) g = r;
              sum += w * ( 1.0 - back ) * vec3( stoneRoom( vSeat * r, look ), stoneRoom( vSeat * g, look ), stoneRoom( vSeat * b, look ) );
            }
            w *= back; if ( w < 0.04 ) break;
          }
          d = reflect( d, f );
        }
        // by day the room is all there; in the display case dimmer, under the lamps; at night gone; on the wrist it goes down with the light (finish.js)
        outgoingLight = min( sum, vec3( 6.0 ) ) * ( dayLeft < 1.0 ? dayLeft : mix( ${box.toFixed(3)} * smoothstep( 0.02, 0.1, envMapIntensity ), 1.0, smoothstep( 0.45, 0.7, envMapIntensity ) ) );
      }
      #endif
      #include <opaque_fragment>`); withLight(s);
  };
  return lights(m);
}
