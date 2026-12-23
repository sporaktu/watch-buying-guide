// Tileable maps of fine scratches running along U: a normal map and a grey "sheen" map, computed as plain bytes so
// kit/work.js can build them off the main thread without pulling three.js into a worker.
// Scratches laid at random also bunch up into broad dark and light bands, which show from afar, long after the scratches
// themselves have become too small to see: steel then looks like wood. So each row is measured against the rows near it
// (LEVEL): the scratches stay and the bands go. TONE is how far the sheen strays from its middle grey, one standard
// deviation in levels of 255, and SLOPE how steep the scratches are; a material's normalScale then sets their depth.
import { rng } from './work.js';

const LEVEL = 10, TONE = 10, SLOPE = 0.35;

export function brushData(size = 512, seed = 7) {
  const r = rng(seed);
  const raw = new Float32Array(size * size), h = new Float32Array(size * size);
  const streaks = size * 70;
  // How a scratch swells and fades along its length, worked out once for each length: there are millions of steps here and
  // every watch waits for them.
  const swells = [];
  const swell = len => swells[len] || (swells[len] = Float64Array.from({ length: len }, (_, k) => Math.sin(Math.PI * k / len)));
  for (let n = 0; n < streaks; n++) {
    const y = (r() * size) | 0, x0 = (r() * size) | 0;
    const len = ((0.12 + r() * r() * 0.88) * size) | 0;
    const a = (r() - 0.5) * (0.4 + r()), w = swell(len), row = y * size;
    for (let k = 0, x = x0; k < len; k++) {
      raw[row + x] += a * w[k];
      if (++x === size) x = 0;
    }
  }
  // the rows near a row, the nearest counting most
  let weights = 0, tone = 0, steep = 0;
  for (let j = -LEVEL; j <= LEVEL; j++) weights += LEVEL + 1 - Math.abs(j);
  for (let y = 0; y < size; y++) for (let j = -LEVEL; j <= LEVEL; j++) {
    const from = ((y + j + size) % size) * size, w = (j ? 0 : 1) - (LEVEL + 1 - Math.abs(j)) / weights;
    for (let x = 0, to = y * size; x < size; x++) h[to + x] += raw[from + x] * w;
  }
  const nrm = new Uint8Array(size * size * 4);
  const col = new Uint8Array(size * size * 4);
  // The rows above and below a row, and the columns beside a column, round the edge of the tile.
  const up = y => ((y + 1) % size) * size, down = y => ((y + size - 1) % size) * size;
  for (let y = 0; y < size; y++) for (let x = 0, at = y * size, a = up(y), b = down(y); x < size; x++) { tone += h[at + x] ** 2; steep += (h[a + x] - h[b + x]) ** 2; }
  tone = TONE / Math.sqrt(tone / h.length); steep = SLOPE / Math.sqrt(steep / h.length);
  for (let y = 0; y < size; y++) {
    const at = y * size, a = up(y), b = down(y);
    for (let x = 0; x < size; x++) {
      const dx = (h[at + (x + 1 === size ? 0 : x + 1)] - h[at + (x ? x - 1 : size - 1)]) * steep / 2;
      const dy = (h[a + x] - h[b + x]) * steep;
      const l = Math.hypot(dx, dy, 1);
      const k = (at + x) * 4;
      nrm[k] = (-dx / l * 0.5 + 0.5) * 255;
      nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255;
      nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255;
      nrm[k + 3] = 255;
      col[k] = col[k + 1] = col[k + 2] = Math.max(0, Math.min(255, 222 + h[at + x] * tone)); col[k + 3] = 255;
    }
  }
  return { value: { nrm, col, size }, transfer: [nrm.buffer, col.buffer] };
}
