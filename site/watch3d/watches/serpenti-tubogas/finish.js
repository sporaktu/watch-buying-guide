// The metals of the Serpenti Tubogas. Every face of case, bezel, crown and bracelet is polished; there is no brushed steel on it.
import * as THREE from '../../vendor/three.module.js';

// Bulgari's pictures show its steel a plain light grey, with no blue in it.
export const STEEL = 0xcbcbca;
// Bulgari's pink gold: green 0.58 and blue 0.38 of red in linear light, over the middle tones of its own pictures of 102123 and 103708.
export const ROSE = 0xf0bc9c;
// Its yellow gold: green 0.68 and blue 0.30 of red, off 103648 and 101923.
export const YELLOW = 0xf0ca8c;

// A coil of ninety small mirrors shows the stage's dark ground in most of them and reads as gunmetal. So each polished face takes part of
// its light from a plain room of its own: pale walls all round and one dark band a little below the eye, as bright by direction as the ribs
// of Bulgari's own pictures show it (101817 and 103003, front; the brightness of the rib flats against the way they mirror).
// Two soft uprights, left and right, shade a flat face from side to side as the neck and ribs are shaded there.
// d: the direction mirrored, in the watch's axes (+Z out of the dial, +Y to 12). The room stands still as the watch turns.
const ROOM = `float side = abs( d.x ), e = degrees( asin( clamp( d.y, -1.0, 1.0 ) ) ); e += e < 0.0 ? 9.0 * smoothstep( 0.45, 0.8, side ) : 0.0;
float up = 0.42 + 0.27 * smoothstep( 5.0, 24.0, e ) + 0.27 * smoothstep( 24.0, 48.0, e ) - 0.55 * smoothstep( 54.0, 80.0, e );
float down = 0.6 + 0.34 * smoothstep( 18.0, 36.0, - e ) - 0.3 * smoothstep( 62.0, 88.0, - e );
up = mix( max( up, level ), 0.98, smoothstep( 0.4, 0.68, side ) ); down = max( down, level );
float v = e > - 9.0 ? mix( black, up, smoothstep( - 7.0 + 3.0 * wide, - 2.0 + 5.0 * wide, e ) ) : mix( black, down, smoothstep( 11.0 + 3.0 * wide, 17.0 + 4.0 * wide, - e ) );
v *= 1.0 - 0.2 * smoothstep( - 0.05, 0.3, d.x ) * smoothstep( 0.8, 0.5, side );
v *= 1.0 - 0.25 * exp( - pow( ( d.x + 0.3 ) / 0.09, 2.0 ) ) - 0.14 * exp( - pow( ( d.x - 0.36 ) / 0.08, 2.0 ) );
return v * mix( behind, 1.0, smoothstep( - 0.6, 0.1, d.z ) );`;

// Yellow gold's color by how bright it is seen: nearly orange in the shade, full yellow in the middle, pale in the light. Green and blue as shares of
// red, off Bulgari's fronts 101923-pack-1326035 and 103648-pack-1447968; a single tone all through reads as khaki. It works on what the
// screen will show, so it goes through the stage's tone mapping (three.js, NeutralToneMapping) and back. Lamps' sparks stay as white as they come.
const YELLOW_TONES = `#ifdef USE_ENVMAP
  { vec3 c = gl_FragColor.rgb; float plain = smoothstep( 0.45, 0.7, envMapIntensity ), lit = smoothstep( 0.02, 0.1, envMapIntensity ), v = max( c.r, max( c.g, c.b ) );
    float peak = max( v - 0.04, 0.0 ), shown = peak < 0.76 ? peak : 1.0 - 0.0576 / ( peak - 0.52 ), t = pow( shown, 1.0 / 2.2 );
    t = clamp( t + 4.5 * t * t * t * ( t - mix( 0.84, 0.7, plain ) ) * ( 1.0 - t ), 0.0, 0.995 );      // deeper shade, brighter light
    vec3 tone = pow( t, 2.2 ) * vec3( 1.0, 0.14 + 0.35 * t + 0.39 * t * t, dot( mix( vec3( 0.01, 0.13, 0.42 ), vec3( 0.02, 0.15, 0.52 ), plain ), vec3( 1.0, t, pow( t, 6.0 ) ) ) );
    if ( tone.r > 0.76 ) tone *= ( 0.52 + 0.0576 / ( 1.0 - tone.r ) ) / tone.r;
    tone += tone.b < 0.04 ? sqrt( tone.b / 6.25 ) - tone.b : 0.04;
    gl_FragColor.rgb = mix( c, tone, 0.97 * lit * ( 1.0 - smoothstep( 1.3, 2.6, v ) ) ); }
#endif`;

/** How much of a day's light is left where the watch is: 1 by day and everywhere but on the wrist, where the scene's strength says it. The rooms painted
 *  here are not in the scene, so without this the steel stays as bright by evening as at noon. Below 1 it stands in place of the display case's own dimming,
 *  or the light would be taken twice. lights(m): the material reads it; a clone must ask again. */
const left = { value: 1 };
export function lights(m) {
  m.onBeforeRender = (_, scene) => { left.value = scene.children.some((o) => o.name === 'wrist') ? Math.min(1, scene.environmentIntensity) : 1; };
  return m;
}
/** The shader s with that number in it, as dayLeft. */
export const withLight = (s) => { s.uniforms.dayLeft = left; s.fragmentShader = `uniform float dayLeft;\n${s.fragmentShader}`; };

/** The metal m with that room in it. `studio`: how much of what is seen it makes up in the plain light. In the display case and on the wrist,
 *  dark rooms with small lamps, it is laid under what the lamps give, with a wider dark band: `box` is its brightness there. white: what the metal's brightest
 *  channel shows where the room is brightest. level: the least brightness off the dark band, black: the band's own (flat tops that all
 *  mirror the same place would otherwise go dark together). wide: how much wider the dark band is in those dark rooms, behind: how bright the room is
 *  behind the watch, soft: how much of the room's half light they add. tones: a last word on the color, over all that is laid on the metal. */
export function roomed(m, { studio = 0.92, box = 0.78, white = 1.02, level = 0, black = 0.012, wide = 1, behind = 0.55, soft = 0, tones = '' } = {}) {
  const f = (v) => v.toFixed(3), bright = white / Math.max(m.color.r, m.color.g, m.color.b);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = `float photoRoom( vec3 d, float level, float black, float wide, float behind ) { ${ROOM} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float plain = smoothstep( 0.45, 0.7, envMapIntensity ), lit = smoothstep( 0.02, 0.1, envMapIntensity );
        vec3 seen = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ), turn = fwidth( seen );
        // a curve so tight that a pixel holds the whole room shows the room's mean, or its dark band breaks up into dots
        float drawn = mix( photoRoom( seen, ${f(level)}, ${f(black)}, ( 1.0 - plain ) * ${f(wide)}, ${f(behind)} ), 0.5, smoothstep( 0.12, 0.5, max( turn.y, max( turn.x, turn.z ) ) ) );
        // gold is deeper where it mirrors shade and goes pale where it mirrors light; more so in the dark rooms, where the lamps' own light pales it
        vec3 room = pow( diffuseColor.rgb * ${f(bright)}, vec3( mix( clamp( 3.35 - 3.2 * drawn, 0.62, 2.6 ), mix( 2.1, 0.6, sqrt( drawn ) ), plain ) ) ); room = mix( room, vec3( max( room.r, max( room.g, room.b ) ) ), 0.4 * smoothstep( 0.82, 1.0, drawn ) ) * drawn * dayLeft;
        outgoingLight = mix( outgoingLight * mix( 0.3, 1.0, drawn ) + room * smoothstep( ${f(-soft)}, ${f(0.7 - soft / 2)}, drawn ) * ( dayLeft < 1.0 ? 1.0 : ${f(box)} * lit ), mix( outgoingLight, room, ${f(studio)} ), plain ); }
      #endif
      #include <opaque_fragment>`)}`;
    withLight(s);
    if (tones) s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `${tones}\n#include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => `tubogas room 9${tones ? ' yellow' : ''} ${studio} ${box} ${f(bright)} ${level} ${black} ${wide} ${behind} ${soft}`;
  return lights(m);
}

/** The metals steel, rose and yellow, each { metal, coil (with vertex shading), edge (small facets: markers and hands),
 *  plate (one flat face, the back: a mirror so large would go dark all at once) }. */
export function makeTrims() {
  // Gold's shade is a deep red-gold, never brown: it gets less of the dark band than steel, and more light from behind.
  const GOLD = { wide: 0.3, behind: 0.85, soft: 0.3 };
  const set = (color, own = {}) => {
    const metal = (roughness, more, room) => roomed(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }), { ...own, ...room });
    return { metal: metal(0.055), coil: metal(0.07, { vertexColors: true }), edge: metal(0.06, {}, { level: 0.62, black: own.wide ? 0.58 : 0.4 }),
      plate: metal(0.07, {}, { level: 0.62, black: 0.5, behind: 0.95 }) };
  };
  return { steel: set(STEEL), rose: set(ROSE, GOLD), yellow: set(YELLOW, { ...GOLD, tones: YELLOW_TONES }) };
}
