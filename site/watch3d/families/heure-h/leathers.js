// The leathers of the Heure H's straps: color, grain, thread and painted edge, read off the maker's own fronts [R]; and the grain itself,
// made here as a small tile of slopes that repeats. No three.js: node can load it.
import { rng } from '../../kit/geo.js';

export const LEATHERS = {
  etoupe: { hide: 0x9d8d83, grain: 'smooth', depth: 0.35, rough: 0.52, thread: 0xe9e3d8, edge: 0x5b4c42 },
  gold: { hide: 0xd29063, grain: 'pressed', depth: 0.85, rough: 0.5, thread: 0xefe6d6, edge: 0x7c3f1d },
  black: { hide: 0x262426, grain: 'pressed', depth: 0.62, rough: 0.5, thread: 0x1b1a1c, edge: 0x131213 },
  natural: { hide: 0xcc8b61, grain: 'smooth', depth: 0.22, rough: 0.42, thread: 0xefe6d6, edge: 0x6a381a },
};
export const LINING = 0xb79a7c;                  // [E] no picture shows the inside
export const TILE = 22, PX = 1024;               // the tile: this many mm, this many pixels

/**
 * The studio's key lamp stands over 12, so the half of a strap above the case came out more than twice as bright as the half below it. On the
 * maker's fronts the two differ by a sixth [R]. From KNEE up the lamps' light on the leather is held back to the power HOLD. It goes by the
 * strap's own curve and not by the grain's slopes, so the grain keeps its light and dark. The kit has no setting for this.
 */
const KNEE = 1.0, HOLD = 0.2;
export function even(m) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {
      const vec3 EYE = vec3( 0.2126, 0.7152, 0.0722 );
      float lit = dot( reflectedLight.indirectDiffuse, EYE ) / max( dot( diffuseColor.rgb, EYE ), 1e-3 );
      for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) lit += dot( directionalLights[ i ].color, EYE ) * max( dot( nonPerturbedNormal, directionalLights[ i ].direction ), 0.0 ) * RECIPROCAL_PI;
      float held = lit > ${KNEE.toFixed(2)} ? pow( lit / ${KNEE.toFixed(2)}, ${(HOLD - 1).toFixed(2)} ) : 1.0;
      reflectedLight.directDiffuse *= held; reflectedLight.indirectDiffuse *= held; reflectedLight.directSpecular *= held; reflectedLight.indirectSpecular *= held;
    }
    #endif`);
  };
  m.customProgramCacheKey = () => `heure h leather ${KNEE} ${HOLD}`;
  return m;
}

const smooth = (t) => t * t * (3 - 2 * t), made = new Map();
/** Smooth noise of n by n cells on the tile, closing on itself. */
function noise(r, n) {
  const g = Float32Array.from({ length: n * n }, () => r() * 2 - 1), out = new Float32Array(PX * PX);
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const u = (x / PX) * n, v = (y / PX) * n, i = u | 0, j = v | 0, a = smooth(u - i), b = smooth(v - j), k = (i + 1) % n, l = (j + 1) % n;
    out[y * PX + x] = (g[j * n + i] * (1 - a) + g[j * n + k] * a) * (1 - b) + (g[l * n + i] * (1 - a) + g[l * n + k] * a) * b;
  }
  return out;
}
/** Epsom's pressed grain: soft uneven cushions in rows that run across the strap on a slope, with furrows between them [R].
 *  along, across: how many on the tile, along the strap (the picture's x) and across it (its y). lean: how many rows the slope climbs over one
 *  tile, a whole number so that the tile still closes on itself. wave: slow noise that bends the rows. */
function cushions(r, along, across, lean, wave) {
  const at = Array.from({ length: along * across }, () => [0.25 + 0.5 * r(), 0.15 + 0.7 * r(), 0.7 + 0.6 * r()]), out = new Float32Array(PX * PX), wrap = (k, n) => ((k % n) + n) % n;
  const du = TILE / along, dv = TILE / across, tilt = Math.atan(lean / along), c0 = Math.cos(tilt), s0 = Math.sin(tilt);      // a cell in mm, and the rows' slope
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const w = wave[y * PX + x], v = (y / PX) * across + 0.25 * w, u = (x / PX) * along - (lean * v) / across + 0.55 * w, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, top = 1;
    for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) {
      const c = at[wrap(j + q, across) * along + wrap(i + p + lean * Math.floor((j + q) / across), along)], f = j + q + c[1] - v, g = f * dv, h = (i + p + c[0] - u) * du + (lean * f * du) / across;
      const d = Math.hypot(h * c0 - g * s0, 0.6 * (h * s0 + g * c0));                      // across the row, and along it
      if (d < a) { b = a; a = d; top = c[2]; } else if (d < b) b = d;
    }
    const e = Math.min(1, (b - a) / 0.95); out[y * PX + x] = top * Math.sin((e * Math.PI) / 2) ** 0.8;
  }
  return out;
}
/** RGBA bytes of a normal map for one grain. */
export function grain(kind) {
  if (made.has(kind)) return made.get(kind);
  const r = rng(kind === 'pressed' ? 1996 : 419), h = new Float32Array(PX * PX), soft = noise(r, 18), fine = noise(r, 240);
  if (kind === 'pressed') { const c = cushions(r, 20, 12, 11, noise(r, 12)); for (let i = 0; i < h.length; i++) h[i] = 0.15 * c[i] + 0.005 * fine[i] + 0.02 * soft[i]; }
  else { const mid = noise(r, 92); for (let i = 0; i < h.length; i++) h[i] = 0.02 * soft[i] + 0.007 * mid[i] + 0.005 * fine[i]; }
  const out = new Uint8Array(PX * PX * 4), k = PX / TILE / 2, m = PX - 1;
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const a = -(h[y * PX + ((x + 1) & m)] - h[y * PX + ((x - 1) & m)]) * k, b = -(h[((y + 1) & m) * PX + x] - h[((y - 1) & m) * PX + x]) * k, l = Math.hypot(a, b, 1), e = 4 * (y * PX + x);
    out[e] = 127.5 + (127 * a) / l; out[e + 1] = 127.5 + (127 * b) / l; out[e + 2] = 127.5 + 127 / l; out[e + 3] = 255;
  }
  made.set(kind, out);
  return out;
}
