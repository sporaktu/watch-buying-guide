// The light on the Land-Dweller's dial, for all that is white on it: the plate, the date disc and the lume, which must stay one white in every room.
//
// The plate shows Rolex's own colours (families/rolex-sunray.js): it takes from the light how much there is, never its colour. A plain material takes both,
// so on the wrist, under a warm lamp, the disc went tan and the lume cream beside a dial that stayed white. dialLit() lights them as the plate is lit.
import { DAY, SENT } from '../rolex-sunray.js';

// three's Neutral tone curve, as the screen will show a light
const SHOWN = `vec3 shown( vec3 c ) {
      float low = min( c.r, min( c.g, c.b ) );
      c -= low < 0.08 ? low - 6.25 * low * low : 0.04;
      float top = max( c.r, max( c.g, c.b ) );
      if ( top < 0.76 ) return c;
      float seen = 1.0 - 0.0576 / ( top - 0.52 );
      return mix( vec3( seen ), c * seen / top, 1.0 / ( 0.15 * ( top - seen ) + 1.0 ) );
    }`;
// The display case gives a white dial two thirds of the studio's light, which showed it at 236 where Rolex has 248. By day it is lifted to the studio's, no
// further; a hand's shadow and the night, which leave far less light, stay as they are. The case is told by the room's strength, as in kit/gems.js.
const LIFT = 1.55;
const RAISED = `float raised( float day, float room ) {
      return mix( day, max( day, min( day * ${LIFT.toFixed(2)}, 1.0 ) ), ( 1.0 - smoothstep( 0.1, 0.45, room ) ) * smoothstep( 0.15, 0.45, day ) );
    }`;
// Near white the stage's tone curve squeezes a pattern, and where less light falls it does not, so there the grooves stood out twice as strong as Rolex shows
// them. So white is taken as it will be seen in this light, and every tone keeps its share of it.
const KEPT = `vec3 kept( vec3 tone, float day ) {
      const vec3 white = vec3( 0.93 );
      return shown( sent( shown( sent( white ) * day ) * tone / white ) / day );
    }`;
/** sent(), shown(), raised() and kept(), for a shader that has none of them yet. */
export const DIAL_LIGHT = `${SENT}\n${SHOWN}\n${RAISED}\n${KEPT}`;

/**
 * Gives a matt material the plate's light in place of its own. lamp: { value: the date disc's colour as it is now }: at dusk the wrist view dims paint by
 * way of its colour (kit/wrist.js), but leaves lume out, which then outshone the dial. seen: the colour to be seen by day, for a material whose own colour
 * and picture only shade it; without it the material's own colour is what is seen.
 */
export function dialLit(m, lamp, seen = null) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    s.uniforms.uLamp = lamp;
    if (seen) s.uniforms.uSeen = { value: seen };
    s.fragmentShader = `uniform vec3 uLamp;\n${seen ? 'uniform vec3 uSeen;\n' : ''}${DIAL_LIGHT}\n${s.fragmentShader.replace('#include <opaque_fragment>', `{
          const vec3 LUM = vec3( 0.2126, 0.7152, 0.0722 );
          float fallen = dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, LUM ) / max( dot( diffuseColor.rgb, LUM ), 1e-3 );
          float day = raised( max( fallen * 0.934 * dot( uLamp, LUM ) / ${DAY}, 1e-3 ), envMapIntensity );       // 0.934: the plate's own white
          vec3 tone = ${seen ? 'uSeen * diffuseColor.rgb / max( diffuse, 1e-3 )' : 'diffuseColor.rgb'};
          outgoingLight = sent( kept( tone, day ) ) * day + totalEmissiveRadiance;
        }
        #include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `${key}|land-dweller dial light ${!!seen}`;
  return m;
}

/** Glass that mirrors the room without its colour. The date lens stands over a white disc and only adds light: a warm room in it made the disc tan again. */
export function colourless(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = vec3( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `${key}|land-dweller colourless`;
  m.needsUpdate = true;
  return m;
}
