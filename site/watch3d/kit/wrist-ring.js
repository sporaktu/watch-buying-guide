// The metal of the rings on the hand. A polished band is a mirror, and what fills most of it is not the room but the hand: the finger
// it sits on and the two beside it. The map the metal mirrors (wrist-room.js) is taken at the watch and knows nothing of those, so
// they are worked out here: three round fingers side by side, looked for along each mirrored line, in the light that falls on them there.
import * as THREE from '../vendor/three.module.js';

/** skin: { value }, the skin's colour as the steel mirrors it; own: the finger's radius, in the ring's own measure. */
export function ringMetal(skin, own) {
  const m = new THREE.MeshStandardMaterial({ metalness: 1 }), toRing = { value: new THREE.Matrix4() };
  m.customProgramCacheKey = () => 'wrist ring';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { toRing, skinOf: skin, own: { value: own } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 toRing; uniform vec3 skinOf; uniform float own;')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
      {
        // in the ring's axes: x across the hand, y along the finger, z out of its back
        vec3 p = ( toRing * vec4( - vViewPosition, 1.0 ) ).xyz, d = normalize( mat3( toRing ) * reflect( - geometryViewDir, geometryNormal ) );
        float near = 1e3, a = max( dot( d.xz, d.xz ), 1e-4 ), is = 0.0; vec3 n = vec3( 0.0, 0.0, 1.0 );
        for ( int i = -1; i <= 1; i ++ ) {
          float r = own * ( i == 0 ? 0.985 : 0.95 ); vec2 o = p.xz - vec2( float( i ) * own * 2.12, i == 0 ? 0.0 : - 0.10 * own );
          float b = dot( o, d.xz ), k = b * b - a * ( dot( o, o ) - r * r ), t = ( - b - sqrt( max( k, 0.0 ) ) ) / a;
          if ( b < 0.0 && k > 0.0 && t > 0.0 && t < near ) { near = t; n = vec3( o.x + d.x * t, 0.0, o.y + d.z * t ) / r; is = smoothstep( 0.0, 0.10 * a * r * r, k ) * smoothstep( 4.6 * own, 3.4 * own, abs( p.y + d.y * t ) ); }
        }
        if ( is > 0.0 ) {
          // darker where the finger dips towards its neighbour, and close under the band
          float shade = mix( 0.42, 1.0, smoothstep( -0.1, 0.75, n.z ) ) * mix( 0.55, 1.0, smoothstep( 0.0, 0.35 * own, near ) );
          radiance = mix( radiance, skinOf * getIBLIrradiance( normalize( n * mat3( toRing ) ) ) * RECIPROCAL_PI * shade, is );
        }
      }
      #endif`);
  };
  /** Called for each drawing of the mesh that wears it. */
  m.userData.place = function () { toRing.value.copy(this.modelViewMatrix).invert(); };
  return m;
}
