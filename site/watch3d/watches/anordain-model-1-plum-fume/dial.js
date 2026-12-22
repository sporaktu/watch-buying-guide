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
const MIDDLE = 0.125, RIM = 0.34;
const GARNET = [8.5, 12, 11.8];        // what it swallows of red, green and blue a mm
const FIRST = 0xffc6c8;                // the silver through the first, even coat: [E] from the flashes, (124, 78, 85) at their brightest in the front picture

/** The hammered silver: separate short dents, each about 0.35 by 0.15 mm and struck at its own depth, rising a little to the right as in the front picture. */
function hammered(size, mm) {
  const rand = rng(23), H = new Float32Array(size * size), px = size / mm, cols = Math.round(mm / 0.31), rows = Math.round(mm / 0.2);
  for (let n = 0; n < cols * rows; n++) {
    const x = ((n % cols) + ((n / cols | 0) % 2) / 2 + 1.1 * (rand() - 0.5)) * size / cols, y = ((n / cols | 0) + 1.1 * (rand() - 0.5)) * size / rows;
    const a = (0.12 + 0.09 * rand()) * px, b = (0.055 + 0.035 * rand()) * px, turn = 0.1 + 0.7 * (rand() - 0.5), co = Math.cos(turn), si = Math.sin(turn), deep = b * (0.35 + rand()), R = Math.ceil(2.6 * a);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = (i * co + j * si) / a, v = (j * co - i * si) / b, q = u * u + v * v;
      if (q < 7) H[((Math.round(y) + j + 2 * size) % size) * size + (Math.round(x) + i + 2 * size) % size] -= deep * Math.exp(-0.5 * q);
    }
  }
  // the steepness that spreads the flashes as in the pictures: 0.17 on average
  let sum = 0; const dy = (o) => H[(o + size) % H.length] - H[o], dx = (o) => H[o % size === size - 1 ? o - size + 1 : o + 1] - H[o];
  for (let o = 0; o < H.length; o++) sum += dx(o) ** 2 + dy(o) ** 2;
  const k = 0.17 / Math.sqrt(sum / H.length) / px;
  let mean = 0; for (const v of H) mean += v / H.length;
  for (let o = 0; o < H.length; o++) H[o] = (H[o] - mean) * k;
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
    R: EDGE, hole: D.centreHole, top, thick: [MIDDLE, 0.5 * (RIM - MIDDLE), 0.5 * (RIM - MIDDLE)], absorb: GARNET,
    base: { color: FIRST, metal: true, roughness: 0.17, relief: hammered(512, 13), reliefMm: 13, reliefUp: 1 },
    peel: { texture: waveMap(256, 11, [[1, 3, 0.002], [6, 14, 0.0018]]), mm: 11, amount: 1 },
    coat: 0.8, art, artR: REACH, print: { color: 0xcdb083, metal: 0.55, roughness: 0.46, coat: 0.35, height: 0.045, edge: 0.03, shade: 0.75 },
  });
  const low = top(EDGE), silver = new THREE.MeshPhysicalMaterial({ color: 0xd8d6d2, metalness: 1, roughness: 0.3 });
  const disc = new THREE.Mesh(lathe([[[D.centreHole, D.moveTop], [EDGE, D.moveTop]], [[EDGE, D.moveTop], [EDGE, low]], [[D.centreHole, top(D.centreHole)], [D.centreHole, D.moveTop]]], { segs: 128 }), silver);
  disc.name = 'silver blank'; disc.receiveShadow = true;
  group.add(enamel.mesh, disc);
  report.dial = { texture: art.width, pixelsPerMm: +(art.width / (2 * REACH)).toFixed(1), paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: enamel.dispose };
}
