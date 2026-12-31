// The sleeve on the arm of the wrist view: the cloth wrist-cloth.js cuts, as one mesh with one shader. Fetched only when something is
// worn. The weave, the stitches and the buttons are drawn in the shader from where on the cloth a point is, in true millimetres, and
// fade out where they are finer than the picture.
import * as THREE from '../vendor/three.module.js';
import { join } from './load.js';
import { GARMENTS, PART, makeTailor } from './wrist-cloth.js';

const lin = (hex, by = 1) => [16, 8, 0].map((n) => { const c = ((hex >> n) & 255) / 255; return by * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); });
// What each is made of. Colours are linear. weave: 0 jersey, 1 pique, 2 oxford, 3 poplin, 4 worsted twill, 5 fleece; pitch: how far apart its
// threads or stitches lie, mm; deep: how much they stand out; fuzz: how much loose fibre catches light at the edges; stitch: how dark
// the sewing thread is beside the cloth; rough and shine: of its surface, where it is not plain cotton. as: how it is cut (wrist-cloth.js).
const JERSEY = { weave: 0, pitch: 0.85, deep: 0.13, fuzz: 0.5, stitch: 0.8, button: [0.8, 0.8, 0.8] }, OXFORD = { weave: 2, pitch: 0.52, deep: 0.07, fuzz: 0.25, stitch: 1.05, button: [0.78, 0.77, 0.72] };
const POPLIN = { weave: 3, pitch: 0.3, deep: 0.02, fuzz: 0.15, stitch: 0.96, button: [0.80, 0.79, 0.75] }, CREPE = { weave: 3, pitch: 0.34, deep: 0.03, fuzz: 0.5, stitch: 0.94, rough: 0.56, shine: 0.5, button: [0.80, 0.78, 0.74] };
const FLANNEL = { weave: 4, pitch: 0.62, deep: 0.06, fuzz: 0.8, stitch: 0.8, button: [0.06, 0.05, 0.045] }, PILE = { weave: 5, pitch: 2.4, deep: 0.36, fuzz: 1.5, stitch: 0.75, button: [0, 0, 0] };
const GREY = { ...JERSEY, color: [0.40, 0.405, 0.42], second: [0.23, 0.235, 0.25] }, GREEN = { color: [0.020, 0.075, 0.048], second: [0.012, 0.050, 0.032], weave: 1, pitch: 1.5, deep: 0.24, fuzz: 0.7, stitch: 0.8, button: [0.1, 0.1, 0.1] };
const BLUE = { ...OXFORD, color: [0.27, 0.40, 0.62], second: [0.60, 0.67, 0.76] }, WHITE = { ...POPLIN, color: [0.72, 0.745, 0.785], second: [0.70, 0.725, 0.77] };
const plain = (kind, hex, second = 0.82, more) => ({ ...kind, color: lin(hex), second: lin(hex, second), ...more });
// What is on it. figure: 1 stripes along the sleeve, 2 gingham, 3 lines both ways in two colours, 4 plaid, 5 stripes round it, 6 small flowers, 7 dots,
// 8 pinstripe, 9 glen check; then how far apart it repeats and how wide its lines are (or how large a dot is), mm; and its two colours.
const on = (kind, figure, every, wide, one, two = one) => ({ ...kind, figure: [figure, every, wide, 0], one: lin(one), two: lin(two) });
const WOOLLEN = { weave: 4, pitch: 0.8, deep: 0.1, fuzz: 1.1, stitch: 0.7, button: [0.030, 0.022, 0.018] }, wool = (hex, second, button, more) => ({ ...WHITE, wool: { ...WOOLLEN, color: lin(hex), second: lin(hex, second), ...(button ? { button } : {}), ...more } });
const NAVY = { ...WHITE, wool: { ...WOOLLEN, color: [0.0290, 0.0350, 0.0530], second: [0.0160, 0.0200, 0.0330] } };
const TATTERSALL = on(plain(POPLIN, 0xefe8d4, 0.97), 3, 9, 0.8, 0x33603f, 0x98352f), SNOW = plain(JERSEY, 0xe9e9e6, 0.86, { stitch: 0.93 });
const all = (as, list) => Object.fromEntries(Object.entries(list).map(([k, c]) => [k, { as, ...c }]));
export const CLOTHS = {
  short: all('tee', { gray: GREY, white: SNOW, navy: plain(JERSEY, 0x252f4c, 0.6), breton: on(plain(JERSEY, 0xe8e4d9, 0.86), 5, 15, 5, 0x252f50), green: { ...GREEN, as: 'polo' }, oxford: { ...BLUE, as: 'oxford' } }),
  long: all('tee', { gray: GREY, black: plain(JERSEY, 0x2a2a2d, 0.55), olive: plain(JERSEY, 0x64634f, 0.62), breton: on(plain(JERSEY, 0xe6decb, 0.86), 5, 15, 5, 0x252f50), green: { ...GREEN, as: 'polo' }, oxford: { ...BLUE, as: 'oxford' } }),
  dress: all('dress', { white: WHITE, blue: plain(POPLIN, 0xafc5e4, 1.06), bengal: on(WHITE, 1, 6.4, 3.2, 0x4f7ab8), fine: on(WHITE, 1, 3.2, 0.8, 0x7d828f), gingham: on(WHITE, 2, 6.4, 3.2, 0x22335f), black: plain(POPLIN, 0x26262a, 0.75, { button: [0.03, 0.03, 0.032], stitch: 0.8 }) }),
  rolled: all('rolled', { chambray: { ...OXFORD, pitch: 0.42, color: lin(0x5b7ca8), second: lin(0xc3cfdf), stitch: 1.25 }, white: { ...OXFORD, color: [0.72, 0.74, 0.77], second: [0.68, 0.70, 0.735], stitch: 0.95 }, olive: plain(FLANNEL, 0x6a6953, 0.7, { fuzz: 0.4 }), bengal: on(WHITE, 1, 6.4, 3.2, 0x4f7ab8), tattersall: TATTERSALL, plaid: on(plain(FLANNEL, 0xa62f2f, 0.75), 4, 46, 15, 0x1a2140, 0xe9dfc8) }),
  blouse: all('blouse', { ivory: plain(CREPE, 0xefe3cd, 0.97), blush: plain(CREPE, 0xe3b9b0, 0.95), black: plain(CREPE, 0x29282b, 0.8, { button: [0.03, 0.03, 0.032] }), dots: on(plain(CREPE, 0x222e55, 0.9, { button: [0.03, 0.035, 0.07] }), 7, 9, 2.3, 0xf0eee6), flowers: on(plain(CREPE, 0xf1e6d0, 0.97), 6, 13, 5.4, 0xc4506a, 0x5d7f52), stripe: on(plain(CREPE, 0xf1f0ea, 0.98), 1, 9, 2.4, 0x86aed6) }),
  suit: all('suit', { navy: NAVY, charcoal: wool(0x3a3b40, 0.5), gray: wool(0x94959b, 0.62, [0.16, 0.15, 0.14]), brown: wool(0x5e4b3d, 0.55, [0.06, 0.035, 0.02]), pinstripe: { ...NAVY, wool: on(NAVY.wool, 8, 11, 0.7, 0xb9bfd0) }, glen: wool(0x9c9c9b, 0.72, [0.05, 0.05, 0.052], { figure: [9, 34, 17, 0], one: lin(0x2c2c30), two: lin(0x50617f) }) }),
  fleece: all('fleece', { oatmeal: plain(PILE, 0xcfc4ae, 0.86), gray: plain(PILE, 0x7f8287, 0.8), navy: plain(PILE, 0x27304a, 0.75), forest: plain(PILE, 0x35483c, 0.75), rust: plain(PILE, 0x91563c, 0.8), black: plain(PILE, 0x2b2b2d, 0.7) }),
};

/** The files a cloth needs, all of them here when the promise is. */
const tables = {}, cutOf = (style, cloth) => GARMENTS[CLOTHS[style][cloth].as], need = (style, cloth) => { const G = cutOf(style, cloth); return [style === 'short' ? G.short : G.long, G.over && G.over.drape].filter(Boolean); };
export function fetchDrapes(style, cloth) {
  const names = need(style, cloth).filter((n) => !tables[n]);
  return names.length ? Promise.all(names.map((n) => join(`./wrist-drape-${n}.js`).then((m) => { tables[n] = m.default; }))) : null;
}
/** Whether all it needs has come. */
export const here = (style, cloth) => need(style, cloth).every((n) => tables[n]);

/** The sleeve's mesh. shadow: the shader's own soft shadow, which the skin has too. */
export function makeSleeve(arm, { fine = 1, shadow }) {
  const tailor = makeTailor(arm), V = () => ({ value: new THREE.Vector3() }), N = () => ({ value: 0 });
  const u = { ink: V(), second: V(), dots: V(), weave: { value: new THREE.Vector4() }, more: { value: new THREE.Vector4() }, inkOver: V(), secondOver: V(), dotsOver: V(), weaveOver: { value: new THREE.Vector4() }, sewn: { value: new THREE.Vector4() }, ribs: N(), figure: { value: new THREE.Vector4() }, one_: V(), two_: V(), figureOver: { value: new THREE.Vector4() }, oneOver: V(), twoOver: V() };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, specularIntensity: 0.35, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  m.customProgramCacheKey = () => 'wrist sleeve';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cloth; varying vec3 vCloth; flat varying float vPart;\n#ifdef FIGURED\nattribute float run; varying float vRun;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = cloth.xyz; vPart = cloth.w;\n#ifdef FIGURED\nvRun = run;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCloth; flat varying float vPart; uniform vec3 ink, second, dots, inkOver, secondOver, dotsOver; uniform vec4 weave, weaveOver, more, sewn; uniform float ribs;
      #ifdef FIGURED
        varying float vRun; uniform vec4 figure, figureOver; uniform vec3 one_, two_, oneOver, twoOver;
      #endif
      float dice( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float mist( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( dice( i ), dice( i + vec2( 1, 0 ) ), f.x ), mix( dice( i + vec2( 0, 1 ) ), dice( i + 1.0 ), f.x ), f.y ); }
      #ifdef PILE
        const vec2 MEAN[ 6 ] = vec2[ 6 ]( vec2( 0.438, 0.0 ), vec2( 0.636, 0.327 ), vec2( 0.626, 0.5 ), vec2( 0.628, 0.5 ), vec2( 0.534, 0.5 ), vec2( 0.5, 0.4 ) );
        // a brushed pile: small soft tufts of no one size, with a fine down on them that lies no one way
        vec2 pile( vec2 q ) {
          vec2 a = q + 0.7 * vec2( mist( q * 0.9 ), mist( q * 0.9 + 17.0 ) ), b = vec2( a.x * 0.8 - a.y * 0.6, a.x * 0.6 + a.y * 0.8 );
          float tuft = 0.62 * mist( a * 1.25 ) + 0.38 * mist( b * 2.3 + 4.0 ), down = 0.6 * mist( b.yx * 4.7 + 9.0 ) + 0.4 * mist( a * 9.1 + 31.0 );
          return vec2( clamp( 0.5 + 1.25 * ( tuft - 0.5 ) + 0.4 * ( down - 0.5 ), 0.0, 1.0 ), clamp( 1.0 - 0.85 * tuft - 0.35 * down, 0.0, 1.0 ) );
        }
      #else
      const vec2 MEAN[ 5 ] = vec2[ 5 ]( vec2( 0.438, 0.0 ), vec2( 0.636, 0.327 ), vec2( 0.626, 0.5 ), vec2( 0.628, 0.5 ), vec2( 0.534, 0.5 ) );   // thread()'s means: cloth too far off for its weave
      #endif
      // The surface of the cloth at p, mm (along, round): x how high, 0 to 1, y how much of the second colour.
      vec2 thread( vec2 p, vec4 w ) {
        vec2 q = p / w.y;
        #ifdef PILE
          if ( w.x > 4.5 ) return pile( q );
        #endif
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
      #ifdef FIGURED
        // How much of a place of width f lies in lines w wide, every e apart: never a shimmer, only a tint, where they are finer than the picture.
        float line( float v, float e, float w, float f ) { float d = abs( fract( v / e + 0.5 ) - 0.5 ) * e, s = max( 0.6 * f, 0.05 ); return mix( smoothstep( 0.5 * w + s, 0.5 * w - s, d ), w / e, smoothstep( 0.45, 1.0, f / e ) ); }
        vec3 printed( vec3 c, vec2 q, vec2 f, vec4 g, vec3 a, vec3 b ) {
          float e = g.y, w = g.z; q += 0.05 * vec2( mist( q * vec2( 0.4, 5.0 ) ), mist( q * vec2( 5.0, 0.4 ) + 9.0 ) );      // dyed yarn has no ruled edge
          if ( g.x < 1.5 ) return mix( c, a, line( q.y, e, w, f.y ) );
          if ( g.x < 2.5 ) return mix( c, a, 0.47 * ( line( q.x, e, w, f.x ) + line( q.y, e, w, f.y ) ) );
          if ( g.x < 3.5 ) {
            float x = line( q.x, 2.0 * e, w, f.x ), y = line( q.y, 2.0 * e, w, f.y ), x2 = line( q.x + e, 2.0 * e, w, f.x ), y2 = line( q.y + e, 2.0 * e, w, f.y );
            c = mix( c, a, 0.55 * ( x + y ) * ( 1.0 - 0.25 * x * y ) ); return mix( c, b, 0.55 * ( x2 + y2 ) * ( 1.0 - 0.25 * x2 * y2 ) );
          }
          if ( g.x < 4.5 ) {      // broad dark bands, a narrow one beside them, and a pale line down the open ground
            vec2 dark = vec2( max( line( q.x, e, w, f.x ), line( q.x - 0.27 * e, e, 0.16 * w, f.x ) ), max( line( q.y, e, w, f.y ), line( q.y - 0.27 * e, e, 0.16 * w, f.y ) ) ), pale = vec2( line( q.x - 0.5 * e, e, 0.12 * w, f.x ), line( q.y - 0.5 * e, e, 0.12 * w, f.y ) );
            c = mix( c, a, 0.5 * dark.x ); c = mix( c, a, 0.58 * dark.y ); return mix( c, b, 0.5 * max( pale.x, pale.y ) + 0.2 * pale.x * pale.y );
          }
          if ( g.x < 5.5 ) return mix( c, a, line( q.x, e, w, f.x ) );
          if ( g.x < 7.5 ) {
            float s = 0.7 * max( f.x, f.y ) + 0.05, far = smoothstep( 0.3, 0.8, max( f.x, f.y ) / w ); vec2 k = q / e; k.x += 0.5 * mod( floor( k.y ), 2.0 ); vec2 i = floor( k ), h = ( fract( k ) - 0.5 ) * e;
            if ( g.x > 6.5 ) return mix( c, a, mix( smoothstep( 0.5 * w + s, 0.5 * w - s, length( h ) ), 0.785 * w * w / ( e * e ), far ) );
            // five petals round an eye, and two leaves; each turned its own way and a little out of line
            h -= ( vec2( dice( i ), dice( i + 7.0 ) ) - 0.5 ) * 0.32 * e; float size = 0.8 + 0.4 * dice( i + 3.0 ), t = atan( h.y, h.x ) + 6.2832 * dice( i + 11.0 ), r = length( h ) / size, rim = 0.5 * w * ( 0.66 + 0.34 * abs( cos( 2.5 * t ) ) );
            vec2 l = mat2( cos( t - atan( h.y, h.x ) ), - sin( t - atan( h.y, h.x ) ), sin( t - atan( h.y, h.x ) ), cos( t - atan( h.y, h.x ) ) ) * h / size; l.x = abs( l.x ) - 0.72 * w; l.y += 0.18 * w;
            c = mix( c, b, smoothstep( 1.0 + s, 1.0 - s, length( l / vec2( 0.30 * w, 0.13 * w ) ) ) * ( 1.0 - far ) + 0.06 * far );
            c = mix( c, mix( a, a * 1.5 + 0.06, smoothstep( 0.25 * w, 0.5 * w, r ) ), mix( smoothstep( rim + s, rim - s, r ), 0.11, far ) ); return mix( c, vec3( 0.75, 0.50, 0.12 ), smoothstep( 0.12 * w + s, 0.12 * w - s, r ) * ( 1.0 - far ) );
          }
          if ( g.x < 8.5 ) return mix( c, a, line( q.y, e, w, f.y ) * mix( 0.45 + 0.55 * smoothstep( 0.35, 0.6, abs( fract( q.x / 1.3 ) - 0.5 ) * 2.0 ), 0.7, smoothstep( 0.4, 1.0, f.x ) ) * 0.62 );
          // glen check: blocks of small checks and of fine lines, with a thin line of colour over them
          vec2 on_ = vec2( line( q.x, e, w, f.x ), line( q.y, e, w, f.y ) ); float s1 = line( q.x, 2.8, 1.4, f.x ), s2 = line( q.y, 2.8, 1.4, f.y ), hound = mix( 0.5 * ( s1 + s2 ), max( s1 * s2, 0.8 * step( 0.5, fract( ( q.x + q.y ) / 2.8 ) ) * max( s1, s2 ) ), 1.0 - smoothstep( 0.5, 1.4, max( f.x, f.y ) ) );
          c = mix( c, a, mix( mix( 0.16, 0.5 * s1 + 0.08, on_.y ), mix( 0.5 * s2 + 0.08, 0.95 * hound, on_.y ), on_.x ) * 0.8 ); return mix( c, b, 0.55 * max( line( q.x - 0.5 * e, e, 0.9, f.x ), line( q.y - 0.5 * e, e, 0.9, f.y ) ) );
        }
      #endif
      float bump; vec2 rise; float sheen; float shade;`)
      .replace('#include <shadowmap_pars_fragment>', shadow)
      .replace('#include <color_fragment>', `
        vec2 at = vCloth.xy; vec2 wide = fwidth( at ); float px = max( wide.x, wide.y ); bool jacket = vPart > 2.5 && vPart < 4.5 || vPart > 5.5;
        #ifdef PILE
          jacket = false; bool bound = vPart > 6.5;
        #endif
        vec4 w = jacket ? weaveOver : weave; vec3 one = jacket ? inkOver : ink, two = jacket ? secondOver : second;
        #ifdef FIGURED
          { vec4 g = jacket ? figureOver : figure; if ( g.x > 0.5 ) { vec2 q = vec2( vRun, at.y ), f = vec2( fwidth( vRun ), wide.y ) + 0.02; vec3 a = jacket ? oneOver : one_, b = jacket ? twoOver : two_; if ( vPart < 1.5 || vPart > 2.5 && vPart < 3.5 || vPart > 4.5 && vPart < 5.5 ) { one = printed( one, q, f, g, a, b ); two = printed( two, q, f, g, a * 0.92, b * 0.92 ); } } }
        #endif
        bump = 0.0; rise = vec2( 0.0 ); sheen = w.w; shade = pow( clamp( vCloth.z, 0.0, 1.0 ), 1.7 );
        bool button = vPart > 1.5 && vPart < 2.5 || vPart > 3.5 && vPart < 4.5; bool ribbed = vPart > 4.5 && vPart < 5.5;
        if ( button ) {
          // four holes, the thread through them, and a turned rim
          vec3 d = vPart > 3.0 ? dotsOver : dots; float size = vPart > 3.0 ? 1.45 : 1.0; vec2 h = at / size; float hole = length( abs( h ) - 1.05 ); vec2 x = vec2( h.x + h.y, h.x - h.y ) * 0.7071;
          float sewn_ = max( 1.0 - smoothstep( 0.22, 0.4, abs( x.x ) ), 1.0 - smoothstep( 0.22, 0.4, abs( x.y ) ) ) * ( 1.0 - smoothstep( 1.2, 1.6, length( h ) ) );
          diffuseColor.rgb = d * ( 0.93 + 0.14 * mist( at * vec2( 0.5, 1.6 ) + 7.0 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, d * 0.12, 1.0 - smoothstep( 0.32, 0.48, hole ) ); diffuseColor.rgb = mix( diffuseColor.rgb, one * 0.9, sewn_ ); sheen = 0.0;
        } else {
          float seen = 1.0 - smoothstep( 0.15, 0.34, px / w.y ), e = 0.07 * w.y; vec2 mean = MEAN[ int( w.x + 0.5 ) ], t = mean;
          if ( ribbed ) {
            float r = at.y / 2.1, far = 1.0 - smoothstep( 0.2, 0.5, px / 2.1 ); bump = 0.0; rise.y = - 0.62 * sin( 6.2832 * r ) * far; shade *= 1.0 - 0.32 * far * ( 0.5 - 0.5 * cos( 6.2832 * r ) );
            t = mix( MEAN[ 0 ], thread( at, vec4( 0.0, 0.7, w.zw ) ), 1.0 - smoothstep( 0.15, 0.34, px / 0.7 ) );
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
            #ifdef ROLLED
            else { ROW( u_ - sewn.x + 5.5, v_ ) ROW( v_ - sewn.y + 5.5, u_ ) }      // the cuff wrong way round: its edge is the upper one
            #else
            else { ROW( u_ - 5.5, v_ ) ROW( u_ - sewn.x + 2.0, v_ ) ROW( v_ - sewn.y + 5.5, u_ ) }                      // a cuff: round its edges
            #endif
          }
          if ( vPart < 0.5 && sewn.w <= 0.0 && sewn.z > 0.0 ) {                                                        // the slit above the cuff, its edge sewn down
            float in_ = 1.0 - smoothstep( 128.0, 129.0, u_ ); if ( in_ > 0.0 ) { ROW( v_ - sewn.z + 3.0, u_ ) ROW( v_ - sewn.z + 22.0, u_ ) float d = v_ - sewn.z - 0.8; shade *= 1.0 - 0.4 * exp( - d * d / 0.5 ) * step( 0.0, d + 0.8 ); }
          }
          #ifdef BUTTONED
            // the buttonhole, a bar of close stitches along the cuff that the button does not quite hide; and on a turned-up sleeve the slit's edge
            if ( vPart > 0.5 && vPart < 1.5 ) { vec2 h = vec2( abs( u_ - more.z ), v_ - sewn.y + 11.5 ); if ( more.w > 0.0 ) h.x = min( h.x, abs( u_ - more.w ) ); float bar = ( 1.0 - smoothstep( 0.55, 0.95, h.x ) ) * ( 1.0 - smoothstep( 7.6, 8.2, abs( h.y ) ) ); sew = max( sew, bar * ( 0.7 + 0.3 * sin( v_ * 12.0 ) ) ); shade *= 1.0 - 0.45 * bar * ( 1.0 - smoothstep( 0.1, 0.3, h.x ) ) * close_; }
          #endif
          #ifdef PILE
            if ( bound ) {      // the elastic band sewn round the edge: smooth, ribbed across, drawn in by its stitches
              float r = at.y / 1.15; rise = vec2( 0.0, - 0.35 * sin( 6.2832 * r ) * ( 1.0 - smoothstep( 0.2, 0.5, px / 1.15 ) ) ); diffuseColor.rgb = mix( one, two, 0.5 ) * 0.74 * ( 0.94 + 0.12 * mist( at * vec2( 0.3, 4.0 ) ) ); shade *= 1.0 + 0.14 * cos( 6.2832 * r ) * ( 1.0 - smoothstep( 0.2, 0.5, px / 1.15 ) ); sheen = 0.2; ROW( u_ - sewn.x + 2.4, v_ )
            }
            if ( vPart > 5.5 && ! bound ) diffuseColor.rgb = mix( one, two, 0.7 ) * 0.8;
          #else
          if ( vPart > 5.5 ) diffuseColor.rgb = vec3( 0.05, 0.055, 0.075 ) * ( 0.9 + 0.2 * mist( at * vec2( 0.2, 6.0 ) ) );   // the jacket's lining
          #endif
          diffuseColor.rgb *= mix( 1.0, jacket ? 0.7 : more.x, sew * close_ * 0.55 ); shade *= 1.0 - 0.12 * sew * close_;
          // creases too small for the mesh: where it is worn it is never pressed quite flat
          // (long and soft, and more along the sleeve than round it, since it is pulled that way)
          float s1 = mist( vec2( at.x + 0.5 * at.y, at.y - 0.3 * at.x ) / vec2( 52.0, 19.0 ) + 3.0 ) + 0.4 * mist( vec2( at.x - 0.4 * at.y, at.y + 0.2 * at.x ) / vec2( 27.0, 12.0 ) + 11.0 ); bump = 0.42 * pull + ( ribbed ? 0.25 : jacket ? 0.55 : vPart > 0.5 ? 0.35 : 1.0 ) * more.y * s1;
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
            float nl = dot( geometryNormal, directionalLights[ 0 ].direction ), soft = saturate( ( nl + 0.3 ) / 1.3 ), held = 1.0; vec3 sent = RECIPROCAL_PI * directionalLights[ 0 ].color;
            #ifdef HELD
              held = held_;
            #endif
            reflectedLight.directDiffuse += material.diffuseColor * sent * max( soft * soft - max( nl, 0.0 ), 0.0 ) * ( button ? 0.0 : 0.8 ) * mix( 0.3, 1.0, held );
            // the loose fibre on it, lit from the side: much on wool and fleece, next to none on poplin. It is of the cloth's own colour, but paler
            float nap = pow( 1.0 - saturate( abs( dot( geometryNormal, geometryViewDir ) ) ), 2.0 ) * saturate( nl + 0.3 ); reflectedLight.directDiffuse += sent * held * nap * sheen * ( 1.1 * material.diffuseColor + 0.010 );
            reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * sheen * ( 0.25 * material.diffuseColor + 0.006 );      // and from all round: what keeps dark wool from going black in its folds
          #endif
          // what is turned from the window gets less of the room's light than its map says: folds would hardly show
          #if NUM_DIR_LIGHTS > 0
            shade *= 0.80 + 0.26 * dot( geometryNormal, directionalLights[ 0 ].direction );
          #endif
          float lit_ = shade * ( gl_FrontFacing ? 1.0 : 0.5 );
          reflectedLight.indirectDiffuse *= lit_ * ( 1.0 + sheen * edge ); reflectedLight.directDiffuse *= mix( 1.0, lit_, 0.7 ) * ( 1.0 + 0.5 * sheen * edge ); reflectedLight.indirectSpecular *= lit_ * ( button ? 1.0 : 0.6 ); reflectedLight.directSpecular *= lit_;
        }`);
  };
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.name = 'wrist sleeve'; mesh.receiveShadow = mesh.castShadow = true; mesh.raycast = () => {};
  const put = (t, C) => { t.value.set(...C); };
  // Inside a cuff that lies over a watch it is dark: thin veils stand across it, one behind another, so that whatever is further in is darker.
  const veil = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x0a0807, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); veil.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); veil.name = 'wrist cuff dark'; veil.renderOrder = 4; veil.raycast = () => {}; veil.visible = false; mesh.add(veil);
  let was = {}; const G4 = (t, v) => t.value.set(...(v || [0, 0, 0, 0]));
  return {
    mesh, veil, as: '', cut: null,
    plain: new THREE.Vector3(),      // cut: what the tailor said of it; plain: its colour as steel mirrors it
    /** Whether its cuff goes to `to` over a watch: wrist-cloth.js, goes(). */
    goes: (style, cloth, k, bulk, to) => tailor.goes({ which: CLOTHS[style][cloth].as, k, bulk, to }),
    /** Cuts it for a wrist k times the drawn one, its cuff ending at edge (mm along the arm from the middle of the watch); bulk: the watch it goes over, or null. */
    wear(style, cloth, k, edge, bulk = null) {
      const C = CLOTHS[style][cloth], long = style !== 'short', G = GARMENTS[C.as], J = C.wool, key = [C.as, long, k, edge].join();
      if (key !== was.key || bulk !== was.bulk) { this.cut = tailor.cut({ which: C.as, long, k, edge, drapes: tables, fine, bulk }); was = { key, bulk }; }      // another colour of the same is the same shape
      const c = this.cut, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(c.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.normal, 3)); g.setAttribute('cloth', new THREE.BufferAttribute(c.cloth, 4)); g.setIndex(new THREE.BufferAttribute(c.index, 1));
      const figured = !!(C.figure || J && J.figure), E = long ? G.cuff : G.hem, buttoned = !!(long && E.button);
      if (figured) g.setAttribute('run', new THREE.BufferAttribute(c.run, 1));
      mesh.geometry.dispose(); mesh.geometry = g;
      for (const [d, yes] of [['FIGURED', figured], ['PILE', C.weave === 5], ['BUTTONED', buttoned], ['ROLLED', !!G.roll]]) if (yes !== (d in (m.defines ||= {}))) { if (yes) m.defines[d] = ''; else delete m.defines[d]; m.needsUpdate = true; }
      m.roughness = C.rough || 0.9; m.specularIntensity = C.shine || 0.35;
      put(u.ink, C.color); put(u.second, C.second); put(u.dots, C.button); u.weave.value.set(C.weave, C.pitch, C.deep, C.fuzz); u.more.value.set(C.stitch, [0.5, 0.3, 0.75, 0.5, 0.6, 0.4][C.weave], !buttoned ? 0 : E.high * (E.buttons === 2 ? 0.28 : 0.5), buttoned && E.buttons === 2 ? E.high * 0.72 : 0);
      if (C.figure) { G4(u.figure, C.figure); put(u.one_, C.one); put(u.two_, C.two); } else G4(u.figure);
      if (J) { put(u.inkOver, J.color); put(u.secondOver, J.second); put(u.dotsOver, J.button); u.weaveOver.value.set(J.weave, J.pitch, J.deep, J.fuzz); if (J.figure) { G4(u.figureOver, J.figure); put(u.oneOver, J.one); put(u.twoOver, J.two); } else G4(u.figureOver); }
      u.sewn.value.set(G.roll ? G.roll.high : E.high, c.slit[0], buttoned ? c.slit[1] : 0, long ? (E.rib ? 1 : 0) : 1);
      const P = J || C, share = [0, 0, 0.45, 0, 0.33, 0.2, 0.05, 0.05, 0.05, 0.3][P.figure ? P.figure[0] : 0] || (P.figure ? P.figure[2] / P.figure[1] : 0), mean = (i) => (0.7 * P.color[i] + 0.3 * P.second[i]) * (1 - share) + (P.one ? P.one[i] * share : 0);
      this.plain.set(mean(0), mean(1), mean(2));
      veil.visible = !!c.mouth; if (c.mouth) {
        const p = [], ix = []; for (const ring of [...c.mouth].reverse()) { const o = p.length / 3, n = ring.length; p.push(ring[0][0], 0, 0); for (const q of ring) p.push(...q); for (let j = 0; j < n; j++) ix.push(o, o + 1 + j, o + 1 + (j + 1) % n); }      // the furthest in first
        veil.geometry.dispose(); veil.geometry = new THREE.BufferGeometry(); veil.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); veil.geometry.setIndex(ix);
      }
    },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); veil.geometry.dispose(); veil.material.dispose(); },
  };
}
export { PART };
