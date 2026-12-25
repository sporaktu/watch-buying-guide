// The light on the Happy Sport 33's dial, numerals and hands. Chopard's pictures show all three as satin: pale, hardly apart in tone, never black
// or burnt out. So a shader here sends the colour of the picture, times how much light falls there. three's own light says how much, shadows and
// lamps with it; DAY of it is the studio's on a flat dial from in front.
//   SENT, FALLS   GLSL for a shader that ends before <opaque_fragment>
//   satin(F, m)   a copy of a metal's `hand` finish for the numerals and the hands: { m, turn }, turn the angle its mesh is turned by about z
export const DAY = 1.63;

export const SENT = `
/** The light that has to leave a surface for the screen to show c: three's Neutral tone curve turned round. */
vec3 sent( vec3 c ) {
  float top = max( c.r, max( c.g, c.b ) );
  if ( top > 0.76 ) {
    float seen = min( top, 0.95 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
    c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
  }
  float low = min( c.r, min( c.g, c.b ) );
  return c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 );
}
const vec3 EYE = vec3( 0.2126, 0.7152, 0.0722 );`;
/** float here: how much light falls. A little too little is lifted, too much climbs only a little, so nothing goes grey and no lamp washes it out. */
export const FALLS = `
      float here = dot( totalDiffuse, EYE ) / max( dot( diffuseColor.rgb, EYE ) * ( 1.0 - metalnessFactor ), 1e-4 ) / ${DAY.toFixed(4)};
      here = mix( here, pow( here, 0.6 ), smoothstep( 0.15, 0.6, here ) ); if ( here > 1.0 ) here = 1.0 + 0.12 * ( 1.0 - exp( 1.0 - here ) );`;
/** Watch axes for the fragment shader: vX to 3, vY to 12, in the camera's frame. */
export const AXES = ['varying vec3 vAt, vX, vY;', `
      vAt = position; vX = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vY = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );`];

// A third of what these pieces show is the room they mirror; the rest is satin, paler where a face looks up to 12. [R] the flat tops on 278608-3002_01
// read 188 to 217 of 255, palest at 11, 12 and 1; the gold ones stand nearer their full colour. Faces turned to 6 are nearly black there.
// Steel on a silver dial is pale on pale: there Chopard's pieces stand out by a dark line all round, thickest towards 6, by a run from light to gray
// across each hand (228 to 199, 217 to 181), and by going darker than the dial when the watch is tipped. EDGE: how wide the cut edge is, mm [R].
export const EDGE = (metal) => (metal.userData.lit.gold ? 0 : 0.05);
const MIRROR = 0.34;
export function satin(F, metal) {
  const gold = metal.userData.lit.gold, m = F.copy(metal, { metalness: MIRROR, roughness: 0.26 }), turn = { value: 0 };
  m.onBeforeCompile = () => {}; F.light(m, { fill: 0, k: 0.8 });
  const lit = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    lit(s, r); s.uniforms.turn = turn;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${AXES[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>${AXES[1]}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${AXES[0]} uniform float turn;${SENT}`).replace('#include <opaque_fragment>', `{
      mat3 own = mat3( vX, vY, cross( vX, vY ) ); mat2 back = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) );
      vec3 eye = normalize( vViewPosition ) * own, face = normalize( normal * own ), d = reflect( - eye, face );
      float up = ( back * d.xy ).y / max( length( d.xy ), 1e-4 ) * degrees( acos( clamp( d.z, -1.0, 1.0 ) ) );
      float tone = ${gold ? 'mix( 0.93, 1.24, smoothstep( -16.0, 28.0, up ) ) * 1.1' : 'mix( 0.6, 1.24, smoothstep( -34.0, 24.0, up ) )'};${FALLS}
      float under = ${gold ? '1.0 - 0.72 * smoothstep( 0.3, 0.8, - ( back * face.xy ).y )' : 'mix( 1.0, mix( 0.09, 0.4, smoothstep( -0.2, 0.9, ( back * face.xy ).y ) ), smoothstep( 0.35, 0.7, length( face.xy ) ) )'};
      outgoingLight = ( sent( diffuseColor.rgb * tone ) * here * ${(1 - MIRROR).toFixed(2)} + totalSpecular ) * under;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `happy sport satin ${!!gold}`;
  return { m, turn };
}
