// The Plum Fumé's dial: garnet glass over a hammered silver blank that is stamped with a domed top, so that the glass is thin in the
// middle and deep at the edge ("which allows the enamel to have greater depth, and therefore depth of colour, around the outer
// edge", the maker's page). Nothing here is a painted gradient: enamel.js follows the light down through the glass to the silver
// and back, and the colour is what the glass on that way lets through.
import * as THREE from '../../vendor/three.module.js';
import { lathe, rng } from '../../kit/geo.js';
import { makeEnamel, moundData, moundTex, slopes, waveData } from '../anordain-model-1-porcelain/enamel.js';
import { kept } from '../../kit/kept.js';
import { paintPlum } from './plum-print.js';

// NOT IN DIMS, [E] from DSC07649.webp (the loose dial) and the page's front picture: the disc's edge and how its rim rounds off
const EDGE = 18.1, FALL = 17.3, DROP = 0.2, REACH = 18.2;
// The glass, mm. Its depth is not published: the middle and the edge were set so that the colours below meet the pictures.
const MIDDLE = 0.125, RIM = 0.34;
const GARNET = [9.5, 11, 10.2];        // what it swallows of red, green and blue a mm
const FIRST = 0xff90a7;                // the silver through the first, even coat: [R] the flashes keep one pink at every radius of the front picture, green 0.17 and blue 0.31 of red
const TILT = 0.15;                     // how far a facet leans, on average, each way: [E] from how many of them flash at once

/**
 * The hammered silver: a mosaic of small facets, each about 0.3 by 0.12 mm, rising a little to the right as in the front picture, and
 * each tilted its own way. A facet that finds a lamp lights up whole, which is what the macro pictures show; its edges are soft.
 */
function hammered(size, mm) {
  const rand = rng(23), cols = Math.round(mm / 0.3), rows = Math.round(mm / 0.12), cells = [];
  const bell = () => (rand() + rand() + rand() + rand() - 2) * 1.73;
  for (let n = 0; n < cols * rows; n++) {
    const turn = 0.22 + 0.5 * (rand() - 0.5);
    cells.push([((n / cols | 0) % 2) / 2 + 0.5 + 0.9 * (rand() - 0.5), 0.5 + 0.9 * (rand() - 0.5), Math.cos(turn), Math.sin(turn), TILT * bell(), TILT * bell()]);
  }
  const out = new Uint16Array(size * size * 4), half = THREE.DataUtils.toHalfFloat, w = mm / cols, h = mm / rows;
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = (i + 0.5) * mm / size, y = (j + 0.5) * mm / size, c0 = Math.floor(x / w), r0 = Math.floor(y / h);
    let sum = 0, sx = 0, sy = 0, up = 0;
    for (let r = r0 - 2; r <= r0 + 2; r++) for (let c = c0 - 2; c <= c0 + 1; c++) {
      const f = cells[((r + rows) % rows) * cols + (c + cols) % cols], dx = x - (c + f[0]) * w, dy = y - (r + f[1]) * h;
      const u = (dx * f[2] + dy * f[3]) / 0.17, v = (dy * f[2] - dx * f[3]) / 0.062, k = Math.exp(-1.7 * (u * u + v * v)) + 1e-9;
      sum += k; sx += k * f[4]; sy += k * f[5]; up += k * (f[4] * dx + f[5] * dy);
    }
    out[o] = half(sx / sum); out[o + 1] = half(sy / sum); out[o + 2] = half(up / sum); out[o + 3] = half(1);
  }
  return out;
}

export async function buildDial({ D, F, frozen, report }) {
  const group = new THREE.Group();
  const began = performance.now();
  const [art, moundPic, peelPic, reliefPic] = await kept('anordain-model-1-plum-fume', 'dial', [], () => {
    const c = document.createElement('canvas'); c.width = c.height = 4096;
    paintPlum(c, REACH);
    return [
      c,
      moundData(c, 2 * REACH, 0.03),
      { data: waveData(256, 11, [[1, 3, 0.002], [6, 14, 0.0018]]), width: 256, height: 256 },
      { data: hammered(1024, 13), width: 1024, height: 1024 },
    ];
  });
  const top = (r) => D.dialTop - DROP * Math.pow(Math.max(0, r - FALL) / (EDGE - FALL), 2);
  const enamel = makeEnamel({
    R: EDGE, hole: D.centreHole, top, thick: [MIDDLE, 0.5 * (RIM - MIDDLE), 0.5 * (RIM - MIDDLE)], absorb: GARNET,
    base: { color: FIRST, metal: true, roughness: 0.17, relief: slopes(reliefPic.data, reliefPic.width), reliefMm: 13, reliefUp: 1 },
    peel: { texture: slopes(peelPic.data, peelPic.width), mm: 11, amount: 1 },
    coat: 0.8, studio: 0.18, art, mound: moundTex(moundPic.data, moundPic.width), artR: REACH, print: { color: 0xcdb083, metal: 0.55, roughness: 0.46, coat: 0.35, height: 0.045, edge: 0.03, shade: 0.75 },
  });
  const low = top(EDGE), silver = new THREE.MeshPhysicalMaterial({ color: 0xd8d6d2, metalness: 1, roughness: 0.3 });
  const disc = new THREE.Mesh(lathe([[[D.centreHole, D.moveTop], [EDGE, D.moveTop]], [[EDGE, D.moveTop], [EDGE, low]], [[D.centreHole, top(D.centreHole)], [D.centreHole, D.moveTop]]], { segs: 128 }), silver);
  disc.name = 'silver blank'; disc.receiveShadow = true;
  group.add(enamel.mesh, disc);
  report.dial = { texture: art.width, pixelsPerMm: +(art.width / (2 * REACH)).toFixed(1), paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: enamel.dispose };
}
