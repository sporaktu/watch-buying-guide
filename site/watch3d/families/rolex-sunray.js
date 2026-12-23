// The dials Rolex brushes in rays, and the plate that shows a dial in the colours of Rolex's own pictures: for the Datejust and the Oyster
// Perpetual (families/datejust/dial.js, families/oyster-perpetual/dial.js). A ground is named by the colour that must be seen, and the
// shader works back from it.
import * as THREE from '../vendor/three.module.js';

// Colours are Rolex's own, read off its pictures, so the shader is told what must be seen and works back from it:
// through the stage's tone curve (three's Neutral) and through the light that falls on a matt white dial by day, DAY.
export const DAY = '1.630';                      // [R] that light, from the white dial with numerals and the middle of the ombré one, which agree within 1%
// The lamp the brushed dials mirror stands at the upper left, so the pale fans run to 1:30 and to 7:30 as on Rolex's fronts, which are seen from 6.2
// degrees under square on. It stands near: that bends both fans toward it (`bend`), leaves its own side of the dial lighter (`side`) and lays a weak
// glare there (`glare`), all three counted at the dial's edge. Half of a fan's light is its narrow core, five times as steep as the rest (`core`).
// One set of figures for all 19 brushed dials of the Datejust, fitted to about 8,500 spots on the fronts [R].
export const LAMP = 'vec3( -0.5236, 0.6896, 0.5 )';
const NEAR = { bend: 0.24, side: 0.2, glare: 0.12, core: 5 };
const STROKE = { lean: 0.04, tone: 0.32 }; // [E] how much one stroke of the brushing turns from the next, and differs in tone

/** The light that has to leave a surface for the screen to show a linear colour: three's Neutral tone curve turned back. White is out of reach, it stops at 247 of 255. */
export const SENT = `vec3 sent( vec3 c ) {
    float top = max( c.r, max( c.g, c.b ) );
    if ( top > 0.76 ) {
      float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
      c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
    }
    float low = min( c.r, min( c.g, c.b ) );
    return c + ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 );
  }`;
/** The same for a colour named here. */
export function sent(hex) {
  let c = new THREE.Color(hex).toArray();
  const top = Math.max(...c);
  if (top > 0.76) {
    const seen = Math.min(top, 0.93), peak = 0.0576 / (1 - seen) + 0.52, grey = 1 - 1 / (0.15 * (peak - seen) + 1);
    c = c.map((v) => Math.max((v * seen / top - seen * grey) / (1 - grey), 0) * peak / seen);
  }
  const low = Math.min(...c), add = low < 0.04 ? Math.sqrt(low / 6.25) - low : 0.04;
  return new THREE.Color(...c.map((v) => v + add));
}

// The ground's colour, as it is seen, at a point `at` of the dial (mm; `ray` is the way there from the middle), seen from `eye` under `lamp`, all along
// the dial's axes. Sunray: the dial is brushed in rays, and a groove mirrors a lamp when it lies square to the way half between lamp and
// eye. So there are two pale fans, across that way, and they swing round as the watch turns. Their width does not grow as the lamp
// comes to stand in the mirror, where a real dial would flash white all over. The eye is taken from the dial's centre: Rolex's pictures are shot
// from afar, and from close by the way to it would bend both fans once more.
/** GLSL of a sunray ground on a dial of this radius: groundAt(). Its uniforms: uDark, uPale, uFan. */
export const sunrayGround = (dialR) => `uniform vec3 uDark; uniform vec3 uPale; uniform float uFan;
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      vec2 lean = normalize( eye + lamp ).xy;
      float out_ = min( length( at ) / ${dialR.toFixed(2)}, 1.0 ), toward = dot( lean, ray ) / max( length( lean ), 0.12 ), across = toward - ${NEAR.bend.toFixed(3)} * out_;
      float square_ = pow( max( 1e-5, 1.0 - across * across ), uFan ), fan = 0.5 * square_ + 0.5 * pow( square_, ${NEAR.core.toFixed(1)} );
      fan += ${NEAR.glare.toFixed(3)} * out_ * pow( max( toward, 0.0 ), 2.0 );
      return mix( uDark, uPale, fan ) * ( 1.0 + ${NEAR.side.toFixed(3)} * out_ * toward );
    }`;

// The strokes of the brushing, three sizes of them: as wide at the edge as in the middle (their number doubles outward, one count fading into
// the next) and a mm or two long, each starting where it likes. Strokes finer than a screen dot fade out.
const BRUSHED = `
  float chance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 43.7 ); }
  float stroke( float id, float level, float far, float longer ) {
    float s = far / longer + 7.0 * chance( vec2( id, level * 31.0 + longer ) ), i = floor( s );
    return mix( chance( vec2( id + 0.5, i + level * 57.0 ) ), chance( vec2( id + 0.5, i + 1.0 + level * 57.0 ) ), smoothstep( 0.0, 1.0, s - i ) ) - 0.5;
  }
  float strokes( float turn, float far, float wide, float longer, float dot_ ) {
    float level = log2( max( far, 0.4 ) * 6.2832 / wide ), low = floor( level ), up = level - low, sum = 0.0;
    for ( int u = 0; u < 2; u ++ ) {
      float at = low + float( u ), n = floor( exp2( at ) + 0.5 ), p = turn * n, i = floor( p );
      sum += mix( stroke( mod( i, n ), at, far, longer ), stroke( mod( i + 1.0, n ), at, far, longer ), smoothstep( 0.0, 1.0, p - i ) ) * ( u == 0 ? 1.0 - up : up );
    }
    return sum * ( 1.0 - smoothstep( 0.45, 1.3, dot_ / wide ) );
  }`;

/**
 * The plate: m, a lit material of its own, is made to show the ground in place of its paint. It has no gloss of its own: that washed a tipped
 * dial out, and the crystal has some. map: the plan, one thing to a channel, 255 for none of it: red the print, green the shade round what stands
 * on the dial. ground: { name, uniforms (uInk among them), glsl (SENT and groundAt()) }. dark: dark print on a pale ground. half: half the map's
 * width, mm. rim: the shadow of the bezel's edge: { r, high, key, soft, ground and ink: what those two keep of their light in it }.
 * window: lines that colour the sides of a date window, `declare` what they need; ink: the print's colour; key: names the program.
 */
export function seenPlate(m, { map, ground, sunray, dark, half, dialZ, rim, key, declare = '', window = [''], ink = 'uInk' }) {
  Object.assign(m, { map, clearcoat: 0, specularIntensity: 0, roughness: 1 });
  const vary = 'varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;\n';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ground.uniforms);
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vDialX = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vDialY = ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; vDialN = normal;
      vDialEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${dialZ.toFixed(2)}, 1.0 ) ).xyz;`);
    s.fragmentShader = `${vary}${ground.glsl}${declare}${sunray ? BRUSHED : ''}\n${s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 plan = texture2D( map, vMapUv, - 0.8 );')
      .replace('#include <opaque_fragment>', `{
          vec2 at = ( vMapUv - 0.5 ) * ${(2 * half).toFixed(4)}, ray = normalize( at + 1e-4 );
          float far = length( at ), dots = length( fwidth( at ) ) * 0.7071;
          vec3 dialZ = cross( vDialX, vDialY ), look = normalize( vDialEye ), lamp = ${LAMP};
          vec3 eye = vec3( dot( look, vDialX ), dot( look, vDialY ), dot( look, dialZ ) );
          lamp = vec3( dot( lamp, vDialX ), dot( lamp, vDialY ), dot( lamp, dialZ ) );
          vec3 facing = normalize( vDialN );
          float cut = 1.0 - smoothstep( 0.9, 0.985, facing.z );       // the sides of the date window
          ${sunray ? `
        float turn = atan( at.y, at.x ) / 6.2832 + 0.5;
        float brush = 0.7 * strokes( turn, far, 0.035, 0.8, dots ) + 0.3 * strokes( turn, far, 0.06, 1.3, dots ) + 0.16 * strokes( turn, far, 0.15, 4.0, dots );
        vec3 tone = groundAt( at, normalize( ray + vec2( - ray.y, ray.x ) * brush * ${STROKE.lean.toFixed(3)} ), eye, lamp ) * ( 1.0 + ${STROKE.tone.toFixed(3)} * brush );
        // its frame: the upper and the lower side are pale, the lower more, the left and the right one dark [R]
        tone = mix( tone, mix( uDark, uPale, facing.z < 0.2 ? 0.1 : 0.12 + 0.9 * abs( facing.y ) + 0.25 * facing.y ), cut );` : `
        vec3 tone = groundAt( at, ray, eye, lamp );
        ${window.join('\n        ')}`}
          vec3 key = ${rim.key};
          key = vec3( dot( key, vDialX ), dot( key, vDialY ), dot( key, dialZ ) );
          float rim = smoothstep( ${(-rim.soft).toFixed(2)}, ${rim.soft.toFixed(2)}, length( at + key.xy / max( key.z, 0.25 ) * ${rim.high.toFixed(1)} ) - ${rim.r.toFixed(2)} );
          tone *= 1.0 - ${(1 - rim.ground).toFixed(3)} * rim;
          // The light on a matt white dial, which has the hands' shadows and the night in it, over that of the day.
          float lit = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY};
          // The ink lies over the brushing. A thin dark line, averaged in light with the ground beside it, would come out pale.
          outgoingLight = mix( ${ink} * ( 1.0 - ${(1 - rim.ink).toFixed(3)} * rim ), sent( tone ) * plan.g, pow( plan.r, ${dark ? '1.5' : '1.0'} ) ) * lit;
        }
        #include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `${key} ${ground.name} ${dark}`;
  return m;
}
