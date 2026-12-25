// The metals of the Serpenti Tubogas. Every face of case, bezel, crown and bracelet is polished; there is no brushed steel on it.
import * as THREE from '../../vendor/three.module.js';
import { COLORS } from '../../kit/materials.js';

// Bulgari's pink gold: green 0.58 and blue 0.38 of red in linear light, over the middle tones of its own pictures of 102123 and 103708.
export const ROSE = 0xf0bc9c;
// Its yellow gold: green 0.68 and blue 0.30 of red, off 103648 and 101923.
export const YELLOW = 0xf0ca8c;

// A coil of ninety small mirrors shows the stage's dark ground in most of them and reads as gunmetal. So each polished face takes part of
// its light from a plain room of its own: pale walls all round and one dark band a little below the eye, as bright by direction as the ribs
// of Bulgari's own pictures show it (101817 and 103003, front; the brightness of the rib flats against the way they mirror).
// d: the direction mirrored, in the watch's axes (+Z out of the dial, +Y to 12). The room stands still as the watch turns.
const ROOM = `float e = degrees( asin( clamp( d.y, -1.0, 1.0 ) ) ), side = abs( d.x );
float up = 0.42 + 0.27 * smoothstep( 5.0, 24.0, e ) + 0.27 * smoothstep( 24.0, 48.0, e ) - 0.3 * smoothstep( 74.0, 90.0, e );
float down = 0.6 + 0.26 * smoothstep( 18.0, 36.0, - e ) - 0.24 * smoothstep( 70.0, 88.0, - e );
up = mix( max( up, level ), 0.88, smoothstep( 0.35, 0.8, side ) ); down = max( down, level );
float v = e > - 9.0 ? mix( black, up, smoothstep( - 7.0, - 2.0, e ) ) : mix( black, down, smoothstep( 11.0, 17.0, - e ) );
return v * mix( 0.55, 1.0, smoothstep( - 0.6, 0.1, d.z ) );`;

/** The metal m with that room in it. `studio`: how much of what is seen it makes up in the plain light. In the display case and on the wrist,
 *  dark rooms with small lamps, it is laid under what the lamps give: `box` is its brightness there. white: what the metal's brightest
 *  channel shows where the room is brightest. level: the least brightness off the dark band, black: the band's own (flat tops that all
 *  mirror the same place would otherwise go dark together). */
export function roomed(m, { studio = 0.92, box = 0.6, white = 1.02, level = 0, black = 0.012 } = {}) {
  const f = (v) => v.toFixed(3), bright = white / Math.max(m.color.r, m.color.g, m.color.b);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = `float photoRoom( vec3 d, float level, float black ) { ${ROOM} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float plain = smoothstep( 0.45, 0.7, envMapIntensity ), lit = smoothstep( 0.02, 0.1, envMapIntensity );
        vec3 seen = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ), room = diffuseColor.rgb * ${f(bright)} * photoRoom( seen, ${f(level)}, ${f(black)} );
        outgoingLight = mix( outgoingLight + room * ${f(box)} * lit, mix( outgoingLight, room, ${f(studio)} ), plain ); }
      #endif
      #include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `tubogas room ${studio} ${box} ${f(bright)} ${level} ${black}`;
  return m;
}

/** The metals steel, rose and yellow, each { metal, coil (with vertex shading), edge (small facets: markers and hands) }. */
export function makeTrims() {
  const set = (color) => {
    const metal = (roughness, more, room) => roomed(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }), room);
    return { metal: metal(0.055), coil: metal(0.07, { vertexColors: true }), edge: metal(0.06, {}, { level: 0.5, black: 0.22, box: 0.75 }) };
  };
  return { steel: set(COLORS.steel), rose: set(ROSE), yellow: set(YELLOW) };
}
