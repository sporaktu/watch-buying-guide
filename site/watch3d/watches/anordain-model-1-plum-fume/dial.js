// The Plum Fumé's dial: garnet glass over a hammered silver blank that is stamped with a domed top, so that the glass is thin in the
// middle and deep at the edge ("which allows the enamel to have greater depth, and therefore depth of colour, around the outer
// edge", the maker's page). Nothing here is a painted gradient: enamel.js follows the light down through the glass to the silver
// and back, and the colour is what the glass on that way lets through.
import * as THREE from '../../vendor/three.module.js';
import { lathe, rng } from '../../kit/geo.js';
import { makeEnamel, slopes, waveMap } from '../anordain-model-1-porcelain/enamel.js';
import { paintPlum } from './plum-print.js';

// NOT IN DIMS, [E] from DSC07649.webp (the loose dial) and the page's front picture: the disc's edge and how its rim rounds off
const EDGE = 18.1, FALL = 17.3, DROP = 0.2, REACH = 18.2;
// The glass, mm. Its depth is not published: the middle and the edge were set so that the colours below meet the pictures.
const MIDDLE = 0.11, RIM = 0.5;
const GARNET = [2.2, 15, 9.5];           // what it swallows of red, green and blue a mm

/** The hammered silver: short level dents side by side, 0.2 to 0.5 mm long, as the streaks in the front picture and the macros show. */
function hammered(size, mm) {
  const rand = rng(23), H = new Float32Array(size * size), list = [];
  for (let i = 0; i < 90; i++) {
    const kx = Math.round((rand() - 0.5) * 2 * 26), ky = Math.round((18 + 34 * rand()) * (rand() < 0.5 ? -1 : 1));
    list.push([kx, ky, 2 * Math.PI * rand(), 1 / Math.hypot(kx, ky)]);
  }
  for (const [kx, ky, ph, a] of list) for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o++) H[o] += a * Math.cos(2 * Math.PI * (kx * i + ky * j) / size + ph);
  let rms = 0; for (const v of H) rms += v * v; rms = Math.sqrt(rms / H.length);
  // dents with soft ridges between them: the high places are drawn sharper than the low ones
  for (let o = 0; o < H.length; o++) { const v = H[o] / rms; H[o] = 0.011 * (v > 0 ? 1.5 * Math.tanh(v / 1.5) + 0.12 * v * v : v * 0.8); }
  const out = new Uint16Array(size * size * 4), half = THREE.DataUtils.toHalfFloat, d = 2 * mm / size, at = (i, j) => H[((j + size) % size) * size + (i + size) % size];
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    out[o] = half((at(i + 1, j) - at(i - 1, j)) / d); out[o + 1] = half((at(i, j + 1) - at(i, j - 1)) / d); out[o + 2] = half(at(i, j)); out[o + 3] = half(1);
  }
  return slopes(out, size);
}

export async function buildDial({ D, F, frozen, report }) {
  const group = new THREE.Group(), art = document.createElement('canvas');
  art.width = art.height = 4096;
  const began = performance.now();
  paintPlum(art, REACH);
  const top = (r) => D.dialTop - DROP * Math.pow(Math.max(0, r - FALL) / (EDGE - FALL), 2);
  const enamel = makeEnamel({
    R: EDGE, hole: D.centreHole, top, thick: [MIDDLE, 0.3 * (RIM - MIDDLE), 0.7 * (RIM - MIDDLE)], absorb: GARNET,
    base: { color: 0xf4f2ee, metal: true, roughness: 0.3, relief: hammered(512, 13), reliefMm: 13, reliefTurn: 0.12 },
    peel: { texture: waveMap(256, 11, [[1, 3, 0.002], [6, 14, 0.0018]]), mm: 11, amount: 1 },
    art, artR: REACH, print: { color: 0xd8b878, metal: 0.55, roughness: 0.46, coat: 0.35, height: 0.045, edge: 0.03, shade: 0.75 },
  });
  const low = top(EDGE), silver = new THREE.MeshPhysicalMaterial({ color: 0xd8d6d2, metalness: 1, roughness: 0.3 });
  const disc = new THREE.Mesh(lathe([[[D.centreHole, D.moveTop], [EDGE, D.moveTop]], [[EDGE, D.moveTop], [EDGE, low]], [[D.centreHole, top(D.centreHole)], [D.centreHole, D.moveTop]]], { segs: 128 }), silver);
  disc.name = 'silver blank'; disc.receiveShadow = true;
  group.add(enamel.mesh, disc);
  report.dial = { texture: art.width, pixelsPerMm: +(art.width / (2 * REACH)).toFixed(1), paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: enamel.dispose };
}
