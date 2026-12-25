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
const ROOM = `float a = degrees( atan( d.y, abs( d.z ) + 1e-4 ) ), side = abs( d.x );
float v = a > - 27.0 ? mix( 0.24, mix( 0.56, 0.95, smoothstep( - 8.0, 20.0, a ) ), smoothstep( - 30.0, - 11.0, a ) ) : mix( 0.24, 0.88, smoothstep( - 28.0, - 50.0, a ) );
v = mix( v, 0.8, smoothstep( 0.45, 0.8, side ) ) * ( 1.0 - 0.55 * smoothstep( 0.42, 0.55, side ) * ( 1.0 - smoothstep( 0.62, 0.8, side ) ) );
return v * mix( 0.86, 1.0, smoothstep( - 0.5, 0.2, d.z ) );`;

/** The metal m with that room in it: `studio` and `box` say how much of what is seen it makes up, in the plain light and in the display case. */
export function roomed(m, studio = 0.62, box = 0.4, bright = 1.45) {
  const f = (v) => v.toFixed(3);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = `float photoRoom( vec3 d ) { ${ROOM} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float plain = smoothstep( 0.45, 0.7, envMapIntensity ), lit = smoothstep( 0.04, 0.12, envMapIntensity );
        vec3 seen = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix );
        outgoingLight = mix( outgoingLight, diffuseColor.rgb * ${f(bright)} * mix( min( envMapIntensity * 1.6, 0.62 ), 1.0, plain ) * photoRoom( seen ), lit * mix( ${f(box)}, ${f(studio)}, plain ) ); }
      #endif
      #include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `tubogas room ${studio} ${box} ${bright}`;
  return m;
}

/** The metals steel, rose and yellow, each { metal, coil (with vertex shading), edge (small facets: markers and hands) }. */
export function makeTrims() {
  const set = (color) => {
    const metal = (roughness, more) => roomed(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }));
    return { metal: metal(0.055), coil: metal(0.07, { vertexColors: true }), edge: metal(0.06) };
  };
  return { steel: set(COLORS.steel), rose: set(ROSE), yellow: set(YELLOW) };
}
