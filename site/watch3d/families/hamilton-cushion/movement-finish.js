// The finishes of the H-42, all of them the kit's metals with settings. What the pictures show [R]: bridges brushed straight up and down with a
// fine pale grain, their outer slope, their sunk floors and the main plate frosted, sinks and broken edges polished; the ratchet wheel flat and
// pale with one soft gradient; the crown wheel's ring turned, its core finer and darker; screw heads turned in rings; the train gilt.
// The display case dims every part rougher than 0.2 by nearly half (kit/display.js); `sparkle` gives these their own share, or the bridges go dull.
// The shade between the storeys is kit/movement-shade.js, laid over these in movement.js.
import * as THREE from '../../vendor/three.module.js';
import { makeFinishes } from '../../kit/finishes.js';
import { rng } from '../../kit/geo.js';

const DEG = Math.PI / 180;

export function makeMetals(M) {
  const K = makeFinishes(M), made = [];
  const keep = (m, sparkle) => { if (sparkle) m.userData.sparkle = sparkle; made.push(m); return m; };
  const steel = (roughness, color, sparkle, more = {}) => { const m = M.polished.clone(); m.roughness = roughness; if (color) m.color.set(color); m.vertexColors = true; Object.assign(m, more); return keep(m, sparkle); };
  const gold = (roughness, color, sparkle) => { const m = K.gold.clone(); m.roughness = roughness; m.color.set(color); m.vertexColors = true; return keep(m, sparkle); };
  const S = {
    bridge: keep(K.brushed({ angle: 90 * DEG, fine: 0.007, color: 0xe6e6e5, roughness: 0.35, tone: 0.26, relief: 0.06 }), { strength: 0.85 }),
    lever: keep(K.brushed({ angle: -48 * DEG, fine: 0.007, color: 0xa9aaab, roughness: 0.38, tone: 0.26, relief: 0.05 }), { strength: 0.65 }),      // the pallet bridge, brushed aslant
    frost: steel(0.56, 0xc4c5c7, { strength: 0.75 }),
    polish: steel(0.13, 0xe4e5e7, { room: 'sharp', strength: 0.9 }),
    plain: steel(0.24, 0xdfe0e2, { strength: 0.85 }),                         // satin steel: regulator, click, stud
    ratchet: steel(0.27, 0xe2e3e4, { strength: 0.9 }),
    ring: keep(K.grain({ ownCentre: true, fine: 0.024, color: 0xe0e1e3, roughness: 0.3, anisotropy: 0.5, tone: 0.13, relief: 0.05 }), { strength: 0.9 }),
    core: keep(K.grain({ ownCentre: true, fine: 0.02, color: 0xc2c3c5, roughness: 0.4, anisotropy: 0.25, tone: 0.12, relief: 0.04 }), { strength: 0.75 }),
    turned: keep(K.grain({ ownCentre: true, fine: 0.03, color: 0xdcdde0, roughness: 0.27, tone: 0.2, relief: 0.08 }), { strength: 0.85 }),
    gilt: keep(K.grain({ ownCentre: true, fine: 0.022, color: 0xe8d8a6, roughness: 0.32, anisotropy: 0.45, tone: 0.1, relief: 0.04 }), { strength: 0.85 }),
    giltEdge: gold(0.2, 0xecd8a0, { strength: 0.95 }),                       // satin, not mirror: a gilt mirror in a dark room goes olive
    giltFrost: gold(0.46, 0xd2b67c, { strength: 0.8 }),
    ruby: keep(Object.assign(K.ruby.clone(), { vertexColors: true }), { strength: 0.8 }),
    dark: keep(Object.assign(M.polished.clone(), { roughness: 0.34 }), { strength: 0.5 }),
    spring: 0x8b8f98,
  };
  S.ruby.color.set(0x8a3e6e); S.ruby.emissive.set(0x5c2c50); S.ruby.emissiveIntensity = 0.38; S.ruby.roughness = 0.28; S.ruby.clearcoat = 0.3; S.dark.color.set(0x77787c);
  // the blasted floors: a tile of small random leans, so that the matt metal glitters a little as it turns. Coordinates are in mm
  const N = 128, d = new Uint8Array(N * N * 4), roll = rng(7001);
  for (let i = 0; i < N * N; i++) { d[4 * i] = 128 + (roll() - 0.5) * 150; d[4 * i + 1] = 128 + (roll() - 0.5) * 150; d[4 * i + 2] = 225; d[4 * i + 3] = 255; }
  for (const i of [0, N - 1, N * (N - 1), N * N - 1]) { d[4 * i] = d[4 * i + 1] = 128; }      // the corner lies flat: walls are milled, not blasted, and take their one texel from there
  const blasted = new THREE.DataTexture(d, N, N); blasted.wrapS = blasted.wrapT = THREE.RepeatWrapping; blasted.repeat.set(1 / 2.6, 1 / 2.6); blasted.magFilter = THREE.LinearFilter; blasted.minFilter = THREE.LinearMipmapLinearFilter; blasted.generateMipmaps = true; blasted.needsUpdate = true;
  S.frost.normalMap = blasted; S.frost.normalScale.set(0.42, 0.42);
  S.dispose = () => { blasted.dispose(); for (const m of made) m.dispose(); for (const m of [K.gold, K.rose, K.blued, K.ruby, K.shadow]) m.dispose(); };
  return S;
}
