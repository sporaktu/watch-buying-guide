// The metal of the rings on the hand. A polished band is a mirror, and what fills most of it is not the room but the hand: the finger
// it sits on and the two beside it. The map the metal mirrors (wrist-room.js) is taken at the watch and knows nothing of those, so
// they are worked out here: three round fingers side by side, looked for along each mirrored line, in the light that falls on them there.
//
// Worn for years it is a mirror still, but a hazed one: thousands of fine scratches in every direction, a few deeper, some dents. Each
// is a small slope in the metal, and they are kept as slopes in one tile that is laid round the band (WORN, a branch of the shader).
// Where they are too fine to be seen one by one they spread the light: a soft glow round the sharp picture, which stays.
import * as THREE from '../vendor/three.module.js';

const LONG = 19.2, WIDE = 4.8;      // what the tile covers, in millimetres: round the band and along the finger
/** The tile: which way the metal leans in each place, round the band and along the finger, each from -1 to 1; made once. */
let tile = null;
function scratches() {
  if (tile) return tile;
  const w = 1024, h = 256, high = new Float32Array(w * h), px = h / WIDE; let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const press = (x, y, much) => { const i = (((y | 0) % h + h) % h) * w + ((x | 0) % w + w) % w; high[i] += much; };
  /** One scratch: a groove with a little wall of metal thrown up beside it. */
  const scratch = (long, wide, deep) => {
    let x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI * 2; const bend = (rnd() - 0.5) * 0.9 / long, n = long * px;
    for (let i = 0; i < n; i++) { const c = Math.cos(a), s = Math.sin(a), d = deep * Math.sin(Math.PI * (i + 0.5) / n) ** 0.5; for (let q = -wide - 1; q <= wide + 1; q++) press(x - s * q, y + c * q, Math.abs(q) <= wide ? -d : 0.35 * d); x += c; y += s; a += bend / px; }
  };
  for (let i = 0; i < 1500; i++) scratch(0.2 + 0.8 * rnd() ** 2, 0, 0.06 + 0.24 * rnd() ** 2);
  for (let i = 0; i < 90; i++) scratch(0.5 + 1.3 * rnd(), i % 3 ? 0 : 1, 0.55 + 0.45 * rnd());
  // dents, and how years of them leave the whole face a little uneven
  for (const [count, from, to, deep] of [[14, 0.08, 0.2, 1.0], [70, 0.5, 1.1, 0.3]]) for (let i = 0; i < count; i++) {
    const cx = rnd() * w, cy = rnd() * h, r = (from + (to - from) * rnd()) * px, d = deep * (0.4 + 0.6 * rnd()) * (deep < 1 && i % 2 ? -1 : 1) * r * 0.10;
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const q = (x * x + y * y) / r / r; if (q < 1) press(cx + x, cy + y, -d * (1 - q) ** 2); }
  }
  const data = new Uint8Array(w * h * 4), at = (x, y) => high[((y + h) % h) * w + (x + w) % w];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; for (const [k, d] of [[0, at(x + 1, y) - at(x - 1, y)], [1, at(x, y + 1) - at(x, y - 1)]]) data[i + k] = 127.5 + 127.5 * Math.max(-1, Math.min(1, -d)); data[i + 3] = 255; }
  tile = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.magFilter = THREE.LinearFilter; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true;
  return tile;
}

/** skin: { value }, the skin's colour as the steel mirrors it; own: the finger's radius, in the ring's own measure. */
export function ringMetal(skin, own) {
  const m = new THREE.MeshStandardMaterial({ metalness: 1 }), toRing = { value: new THREE.Matrix4() }, marks = { value: null };
  m.customProgramCacheKey = () => 'wrist ring';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { toRing, skinOf: skin, own: { value: own }, marks });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 toRing; uniform vec3 skinOf; uniform float own;\n#ifdef WORN\nuniform sampler2D marks;\n#define EDGE 0.55\n#else\n#define EDGE 0.10\n#endif')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef WORN
      {
        vec3 p = ( toRing * vec4( - vViewPosition, 1.0 ) ).xyz; float a = atan( p.x, p.z ); vec2 at = vec2( a * own * ${(1 / LONG).toFixed(5)}, p.y * ${(1 / WIDE).toFixed(5)} + 0.5 );
        // the join of the angle is under the finger; its step would ask for the smallest picture of the tile there
        vec2 dx = dFdx( at ), dy = dFdy( at ); dx.x = abs( dx.x ) > 0.5 ? 0.0 : dx.x; dy.x = abs( dy.x ) > 0.5 ? 0.0 : dy.x;
        vec2 lean = textureGrad( marks, at, dx, dy ).xy * 2.0 - 1.0; lean *= 0.55;
        mat3 back = transpose( mat3( toRing ) ); normal = normalize( normal + normalize( back * vec3( cos( a ), 0.0, - sin( a ) ) ) * lean.x + normalize( back * vec3( 0.0, 1.0, 0.0 ) ) * lean.y );
      }
      #endif`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
      {
        #ifdef WORN
          // the scratches too fine to be seen: a soft glow, and in it the sharp picture
          radiance = mix( radiance, getIBLRadiance( geometryViewDir, geometryNormal, 0.34 ), 0.55 );
        #endif
        // in the ring's axes: x across the hand, y along the finger, z out of its back
        vec3 p = ( toRing * vec4( - vViewPosition, 1.0 ) ).xyz, d = normalize( mat3( toRing ) * reflect( - geometryViewDir, geometryNormal ) );
        float near = 1e3, a = max( dot( d.xz, d.xz ), 1e-4 ), is = 0.0; vec3 n = vec3( 0.0, 0.0, 1.0 );
        for ( int i = -1; i <= 1; i ++ ) {
          float r = own * ( i == 0 ? 0.985 : 0.95 ); vec2 o = p.xz - vec2( float( i ) * own * 2.12, i == 0 ? 0.0 : - 0.10 * own );
          float b = dot( o, d.xz ), k = b * b - a * ( dot( o, o ) - r * r ), t = ( - b - sqrt( max( k, 0.0 ) ) ) / a;
          if ( b < 0.0 && k > 0.0 && t > 0.0 && t < near ) { near = t; n = vec3( o.x + d.x * t, 0.0, o.y + d.z * t ) / r; is = smoothstep( 0.0, EDGE * a * r * r, k ) * smoothstep( 4.6 * own, 3.4 * own, abs( p.y + d.y * t ) ); }
        }
        if ( is > 0.0 ) {
          // darker where the finger dips towards its neighbour, and close under the band
          float shade = mix( 0.42, 1.0, smoothstep( -0.1, 0.75, n.z ) ) * mix( 0.55, 1.0, smoothstep( 0.0, 0.35 * own, near ) );
          radiance = mix( radiance, skinOf * getIBLIrradiance( normalize( n * mat3( toRing ) ) ) * RECIPROCAL_PI * shade, is );
        }
      }
      #endif`);
  };
  /** worn: years on the hand, or as it left the shop. */
  m.userData.wear = (worn) => { if (worn === !!(m.defines && 'WORN' in m.defines)) return; if (worn) { marks.value = scratches(); m.defines = { ...m.defines, WORN: '' }; } else { const { WORN, ...rest } = m.defines; m.defines = rest; } m.needsUpdate = true; };
  /** Called for each drawing of the mesh that wears it. */
  m.userData.place = function () { toRing.value.copy(this.modelViewMatrix).invert(); };
  return m;
}
