// The sleeve on the arm of the wrist view: the cloth wrist-cloth.js cuts, as one mesh with one shader. Fetched only when something is
// worn. The weave, the stitches and the buttons are drawn in the shader from where on the cloth a point is, in true millimetres, and
// fade out where they are finer than the picture.
import * as THREE from '../vendor/three.module.js';
import { join } from './load.js';
import { GARMENTS, PART, makeTailor } from './wrist-cloth.js';

// What each is made of. Colours are linear. weave: 0 jersey, 1 pique, 2 oxford, 3 poplin, 4 worsted twill; pitch: how far apart its
// threads or stitches lie, mm; deep: how much they stand out; fuzz: how much loose fibre catches light at the edges; stitch: how dark
// the sewing thread is beside the cloth.
const CLOTHS = {
  tee: { color: [0.40, 0.405, 0.42], second: [0.23, 0.235, 0.25], weave: 0, pitch: 0.85, deep: 0.13, fuzz: 0.5, stitch: 0.8, button: [0.8, 0.8, 0.8] },
  polo: { color: [0.020, 0.075, 0.048], second: [0.012, 0.050, 0.032], weave: 1, pitch: 1.5, deep: 0.24, fuzz: 0.7, stitch: 0.8, button: [0.1, 0.1, 0.1] },
  oxford: { color: [0.27, 0.40, 0.62], second: [0.60, 0.67, 0.76], weave: 2, pitch: 0.52, deep: 0.07, fuzz: 0.25, stitch: 1.05, button: [0.78, 0.77, 0.72] },
  dress: { color: [0.72, 0.745, 0.785], second: [0.70, 0.725, 0.77], weave: 3, pitch: 0.3, deep: 0.02, fuzz: 0.15, stitch: 0.96, button: [0.80, 0.79, 0.75] },
};
CLOTHS.suit = CLOTHS.dress;
const WOOL = { color: [0.0250, 0.0295, 0.0430], second: [0.0125, 0.0155, 0.0250], weave: 4, pitch: 0.8, deep: 0.1, fuzz: 1.1, stitch: 0.7, button: [0.030, 0.022, 0.018] };

/** The files a garment needs, all of them here when the promise is. */
const tables = {};
export function fetchDrapes(which, sleeve) {
  const G = GARMENTS[which], names = [G[sleeve], G.over && G.over.drape].filter((n) => n && !tables[n]);
  return names.length ? Promise.all(names.map((n) => join(`./wrist-drape-${n}.js`).then((m) => { tables[n] = m.default; }))) : null;
}

/** Whether all it needs has come. */
export const here = (which, sleeve) => [GARMENTS[which][sleeve], GARMENTS[which].over && GARMENTS[which].over.drape].every((n) => !n || tables[n]);

/** The sleeve's mesh. shadow: the shader's own soft shadow, which the skin has too. */
export function makeSleeve(arm, { fine = 1, shadow }) {
  const tailor = makeTailor(arm), V = () => ({ value: new THREE.Vector3() }), N = () => ({ value: 0 });
  const u = { ink: V(), second: V(), dots: V(), weave: { value: new THREE.Vector4() }, more: { value: new THREE.Vector4() }, inkOver: V(), secondOver: V(), dotsOver: V(), weaveOver: { value: new THREE.Vector4() }, sewn: { value: new THREE.Vector4() }, ribs: N() };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, specularIntensity: 0.35, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'wrist sleeve';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cloth; varying vec3 vCloth; flat varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = cloth.xyz; vPart = cloth.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCloth; flat varying float vPart; uniform vec3 ink, second, dots, inkOver, secondOver, dotsOver; uniform vec4 weave, weaveOver, more, sewn; uniform float ribs;
      float dice( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float mist( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( dice( i ), dice( i + vec2( 1, 0 ) ), f.x ), mix( dice( i + vec2( 0, 1 ) ), dice( i + 1.0 ), f.x ), f.y ); }
      const vec2 MEAN[ 5 ] = vec2[ 5 ]( vec2( 0.438, 0.0 ), vec2( 0.636, 0.327 ), vec2( 0.626, 0.5 ), vec2( 0.628, 0.5 ), vec2( 0.534, 0.5 ) );   // thread()'s means: cloth too far off for its weave
      // The surface of the cloth at p, mm (along, round): x how high, 0 to 1, y how much of the second colour.
      vec2 thread( vec2 p, vec4 w ) {
        vec2 q = p / w.y;
        if ( w.x < 0.5 ) {      // jersey: columns of stitches, each a V
          float c = fract( q.y ) - 0.5, side = abs( c ), a = fract( q.x * 1.25 - side * 1.1 ); return vec2( ( 1.0 - 14.0 * ( side - 0.24 ) * ( side - 0.24 ) ) * ( 0.62 + 0.38 * sin( 6.2832 * a ) ), 0.0 );
        } else if ( w.x < 1.5 ) { // pique: a honeycomb
          vec2 r = vec2( q.x, q.y * 0.577 ), a = fract( r ) - 0.5, b = fract( r + 0.5 ) - 0.5; float d = min( dot( a, a * vec2( 1.0, 3.0 ) ), dot( b, b * vec2( 1.0, 3.0 ) ) ); return vec2( smoothstep( 0.0, 0.2, d ), 1.0 - smoothstep( 0.02, 0.16, d ) );
        } else if ( w.x < 3.5 ) { // one thread over, one under; in oxford two finer ones side by side go together
          vec2 c = floor( q ), f = fract( q ) - 0.5; float up = mod( c.x + c.y, 2.0 ), pair = w.x < 2.5 ? 1.0 : 0.0;
          float along = up > 0.5 ? f.x : f.y, over = up > 0.5 ? f.y : f.x; over = pair > 0.5 ? abs( abs( over ) - 0.23 ) * 2.0 : over;
          return vec2( ( 1.0 - 3.0 * over * over ) * ( 1.0 - 1.9 * along * along ), up );
        }
        float t = fract( ( q.x + q.y * 0.9 ) * 0.7071 ) - 0.5, y = sin( 6.2832 * ( q.x - q.y ) * 1.3 );       // twill: slanting ribs
        return vec2( ( 1.0 - 4.0 * t * t ) * ( 0.8 + 0.2 * y ), 0.5 + 0.5 * y );
      }
      float dash( float d, float along ) { float on = smoothstep( 0.62, 0.5, abs( fract( along / 2.6 ) - 0.5 ) * 1.55 ); return on * ( 1.0 - smoothstep( 0.12, 0.34, abs( d ) ) ); }
      float bump; vec2 rise; float sheen; float shade;`)
      .replace('#include <shadowmap_pars_fragment>', shadow)
      .replace('#include <color_fragment>', `
        vec2 at = vCloth.xy; vec2 wide = fwidth( at ); float px = max( wide.x, wide.y ); bool jacket = vPart > 2.5 && vPart < 4.5 || vPart > 5.5;
        vec4 w = jacket ? weaveOver : weave; vec3 one = jacket ? inkOver : ink, two = jacket ? secondOver : second; bump = 0.0; rise = vec2( 0.0 ); sheen = w.w; shade = pow( clamp( vCloth.z, 0.0, 1.0 ), 1.7 );
        bool button = vPart > 1.5 && vPart < 2.5 || vPart > 3.5 && vPart < 4.5; bool ribbed = vPart > 4.5 && vPart < 5.5;
        if ( button ) {
          // four holes, the thread through them, and a turned rim
          vec3 d = vPart > 3.0 ? dotsOver : dots; float size = vPart > 3.0 ? 1.45 : 1.0; vec2 h = at / size; float hole = length( abs( h ) - 1.05 ); vec2 x = vec2( h.x + h.y, h.x - h.y ) * 0.7071;
          float sewn_ = max( 1.0 - smoothstep( 0.22, 0.4, abs( x.x ) ), 1.0 - smoothstep( 0.22, 0.4, abs( x.y ) ) ) * ( 1.0 - smoothstep( 1.2, 1.6, length( h ) ) );
          diffuseColor.rgb = d * ( 0.93 + 0.14 * mist( at * vec2( 0.5, 1.6 ) + 7.0 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, d * 0.12, 1.0 - smoothstep( 0.32, 0.48, hole ) ); diffuseColor.rgb = mix( diffuseColor.rgb, one * 0.9, sewn_ ); sheen = 0.0;
        } else {
          float seen = 1.0 - smoothstep( 0.22, 0.5, px / w.y ), e = 0.07 * w.y; vec2 mean = MEAN[ int( w.x + 0.5 ) ], t = mean;
          if ( ribbed ) {
            float r = at.y / 2.1, far = 1.0 - smoothstep( 0.2, 0.5, px / 2.1 ); bump = 0.0; rise.y = - 0.62 * sin( 6.2832 * r ) * far; shade *= 1.0 - 0.32 * far * ( 0.5 - 0.5 * cos( 6.2832 * r ) );
            t = mix( MEAN[ 0 ], thread( at, vec4( 0.0, 0.7, w.zw ) ), 1.0 - smoothstep( 0.22, 0.5, px / 0.7 ) );
          } else if ( seen > 0.0 ) {
            t = thread( at, w ); vec2 tx = thread( at + vec2( e, 0.0 ), w ), ty = thread( at + vec2( 0.0, e ), w );
            rise = vec2( tx.x - t.x, ty.x - t.x ) / e * w.z * seen; rise = clamp( rise, -1.2, 1.2 ); t = mix( mean, t, seen );
          }
          // yarn is not even: a little lighter and darker along each thread, and a mixture of fibres in the grey and the wool
          float yarn = mist( at * vec2( 0.35, 3.1 ) ) + mist( at * vec2( 2.7, 0.3 ) + 40.0 ) - 1.0, flecks = mist( at * vec2( 0.9, 4.6 ) + 9.0 ) * 0.6 + mist( at * vec2( 0.45, 2.2 ) + 70.0 ) * 0.4, mixed = w.x < 0.5 ? smoothstep( 0.42, 0.72, flecks ) * 0.62 : w.x > 3.5 ? 0.35 * t.y + 0.5 * smoothstep( 0.4, 0.75, flecks ) : t.y;
          float near_ = 1.0 - smoothstep( 0.25, 0.8, px ); mixed = w.x < 0.5 || w.x > 3.5 ? mix( w.x < 0.5 ? 0.26 : 0.4, mixed, near_ ) : mixed;
          diffuseColor.rgb = mix( one, two, clamp( mixed, 0.0, 1.0 ) ) * ( 1.0 + ( w.x > 2.5 && w.x < 3.5 ? 0.025 : 0.08 ) * yarn * near_ ); shade *= 1.0 + 0.32 * ( t.x - ( ribbed ? 0.438 : mean.x ) );
          // sewing: rows of stitches, and the cloth drawn in a little along them
          float sew = 0.0, pull = 0.0, u_ = at.x, v_ = at.y; float close_ = 1.0 - smoothstep( 0.2, 0.55, px );
          #define ROW( d, a ) { float d_ = ( d ), a_ = ( a ); sew = max( sew, dash( d_, a_ ) ); pull += ( 0.7 * exp( - d_ * d_ / 5.0 ) * ( mist( vec2( a_ * 0.55, 3.0 ) ) - 0.5 ) - 0.5 * exp( - d_ * d_ / 0.12 ) ) * close_; }
          if ( vPart > 0.5 && vPart < 1.5 || ribbed && sewn.w > 0.0 ) {
            if ( sewn.w > 0.0 ) { if ( ! ribbed ) { ROW( u_ - sewn.x + 2.2, v_ ) ROW( u_ - sewn.x + 5.4, v_ ) } }     // a hem: two needles
            else { ROW( u_ - 5.5, v_ ) ROW( u_ - sewn.x + 2.0, v_ ) ROW( v_ - sewn.y + 5.5, u_ ) }                      // a cuff: round its edges
          }
          if ( vPart < 0.5 && sewn.w <= 0.0 && sewn.z > 0.0 ) {                                                        // the slit above the cuff, its edge sewn down
            float in_ = 1.0 - smoothstep( 128.0, 129.0, u_ ); if ( in_ > 0.0 ) { ROW( v_ - sewn.z + 3.0, u_ ) ROW( v_ - sewn.z + 22.0, u_ ) float d = v_ - sewn.z - 0.8; shade *= 1.0 - 0.4 * exp( - d * d / 0.5 ) * step( 0.0, d + 0.8 ); }
          }
          if ( vPart > 5.5 ) diffuseColor.rgb = vec3( 0.05, 0.055, 0.075 ) * ( 0.9 + 0.2 * mist( at * vec2( 0.2, 6.0 ) ) );   // the jacket's lining
          diffuseColor.rgb *= mix( 1.0, jacket ? 0.7 : more.x, sew * close_ * 0.55 ); shade *= 1.0 - 0.12 * sew * close_;
          // creases too small for the mesh: where it is worn it is never pressed quite flat
          float s1 = mist( at / vec2( 19.0, 26.0 ) + 3.0 ) + 0.5 * mist( at / vec2( 7.0, 12.0 ) + 11.0 ); bump = 0.42 * pull + ( ribbed ? 0.25 : jacket ? 0.55 : vPart > 0.5 ? 0.35 : 1.0 ) * more.y * s1;
        }
        diffuseColor.rgb *= diffuse; shade = clamp( shade, 0.0, 1.05 );`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = button ? 0.32 : roughness;')
      .replace('#include <normal_fragment_maps>', `{
        vec3 dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition ), rx = cross( dy, normal ), ry = cross( normal, dx ); float det = dot( dx, rx );
        vec3 grad = sign( det ) * ( ( dFdx( bump ) + dot( rise, dFdx( vCloth.xy ) ) ) * rx + ( dFdy( bump ) + dot( rise, dFdy( vCloth.xy ) ) ) * ry );
        normal = normalize( abs( det ) * normal + grad * ( length( dFdx( vCloth.xy ) ) > 8.0 ? 0.0 : 1.0 ) );
      }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          // cloth lets some light through and scatters it: the edge of the light is soft, and loose fibres catch what grazes them
          float edge = pow( 1.0 - saturate( abs( dot( geometryNormal, geometryViewDir ) ) ), 2.5 );
          #if NUM_DIR_LIGHTS > 0
            float nl = dot( geometryNormal, directionalLights[ 0 ].direction ), soft = saturate( ( nl + 0.3 ) / 1.3 ); reflectedLight.directDiffuse += material.diffuseColor * RECIPROCAL_PI * directionalLights[ 0 ].color * max( soft * soft - max( nl, 0.0 ), 0.0 ) * ( button ? 0.0 : 0.8 );
          #endif
          // what is turned from the window gets less of the room's light than its map says: folds would hardly show
          #if NUM_DIR_LIGHTS > 0
            shade *= 0.80 + 0.26 * dot( geometryNormal, directionalLights[ 0 ].direction );
          #endif
          float lit_ = shade * ( gl_FrontFacing ? 1.0 : 0.5 );
          reflectedLight.indirectDiffuse *= lit_ * ( 1.0 + sheen * edge ); reflectedLight.directDiffuse *= mix( 1.0, lit_, 0.7 ) * ( 1.0 + 0.5 * sheen * edge ); reflectedLight.indirectSpecular *= lit_ * ( button ? 1.0 : 0.6 ); reflectedLight.directSpecular *= lit_;
        }`);
  };
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.name = 'wrist sleeve'; mesh.receiveShadow = true; mesh.raycast = () => {};
  const put = (t, C) => { t.value.set(...C); };
  return {
    mesh, as: '', cut: null, tint: m.color,                    // tint: the lamp's colour at dusk
    plain: new THREE.Vector3(),      // cut: what the tailor said of it; plain: its colour as steel mirrors it
    /** Cuts it for a wrist k times the drawn one, its cuff ending at edge (mm along the arm from the middle of the watch). */
    wear(which, sleeve, k, edge) {
      const long = sleeve === 'long', G = GARMENTS[which], C = CLOTHS[which], c = this.cut = tailor.cut({ which, long, k, edge, drapes: tables, fine }), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(c.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.normal, 3)); g.setAttribute('cloth', new THREE.BufferAttribute(c.cloth, 4)); g.setIndex(new THREE.BufferAttribute(c.index, 1));
      mesh.geometry.dispose(); mesh.geometry = g;
      put(u.ink, C.color); put(u.second, C.second); put(u.dots, C.button); u.weave.value.set(C.weave, C.pitch, C.deep, C.fuzz); u.more.value.set(C.stitch, { 0: 0.5, 1: 0.3, 2: 0.75, 3: 0.5 }[C.weave], 0, 0);
      put(u.inkOver, WOOL.color); put(u.secondOver, WOOL.second); put(u.dotsOver, WOOL.button); u.weaveOver.value.set(WOOL.weave, WOOL.pitch, WOOL.deep, WOOL.fuzz);
      const E = long ? G.cuff : G.hem; u.sewn.value.set(E.high, c.slit[0], long && !E.rib ? c.slit[1] : 0, long ? (E.rib ? 1 : 0) : 1);
      const P = G.over ? WOOL : C; this.plain.fromArray(P.color).multiplyScalar(0.7); this.plain.x += 0.3 * P.second[0]; this.plain.y += 0.3 * P.second[1]; this.plain.z += 0.3 * P.second[2];
    },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); },
  };
}
export { PART };
