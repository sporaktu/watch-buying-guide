// Pure pixel synthesis for the GMT-Master II ceramic bezel insert (bezel.js), separated from three.js and the DOM so
// kit/work.js can run it off the main thread.
import { rng } from '../../kit/work.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a + (b - a) * t;

/** Box blur of a square float image, in place, by running sums. The columns are summed side by side, a row at a time: walked one by one, each step is a new line of memory. */
function boxBlur(a, tmp, size, rad, passes) {
  const w = 2 * rad + 1, last = size - 1, sum = new Float64Array(size);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < size; y++) {
      const o = y * size, end = o + last;
      let s = 0;
      for (let i = -rad; i <= rad; i++) s += a[o + Math.min(last, Math.max(0, i))];
      for (let i = o, next = o + rad + 1, past = o - rad; i <= end; i++, next++, past++) {
        tmp[i] = s / w;
        s += a[next < end ? next : end] - a[past > o ? past : o];
      }
    }
    sum.fill(0);
    for (let y = -rad; y <= rad; y++) {
      const o = Math.min(last, Math.max(0, y)) * size;
      for (let i = 0; i < size; i++) sum[i] += tmp[o + i];
    }
    for (let y = 0; y < size; y++) {
      const o = y * size, next = Math.min(last, y + rad + 1) * size, past = Math.max(0, y - rad) * size;
      for (let i = 0; i < size; i++) {
        const s = sum[i];
        a[o + i] = s / w;
        sum[i] = s + (tmp[next + i] - tmp[past + i]);
      }
    }
  }
}

/**
 * Turns the rasterised scale mask (md) and two-tone paint base (cd) into the insert's final colour, normal and surface
 * RGBA pixel buffers. Mutates cd in place and returns { value: { cd, nd, sd }, transfer }.
 */
export function paintInsert({ md, cd, tex, half, sunk, wall, coat, finish }) {
  const n = tex * tex, pxmm = tex / (2 * half);
  const mask = new Float32Array(n), floor = new Float32Array(n);
  for (let i = 0; i < n; i++) mask[i] = floor[i] = md[i * 4] / 255;
  boxBlur(floor, new Float32Array(n), tex, wall, 3);

  // height in mm: 0 on the ceramic, falling inside the outline to -sunk, steep at the lip and easing onto the floor
  const r = rng(24), grain = new Float32Array(n), H = floor;
  for (let i = 0; i < n; i++) {
    if (mask[i] <= 0) { H[i] = 0; continue; }
    const f = clamp01(floor[i] * 2 - 1);
    grain[i] = r() - 0.5;
    if (i > tex) grain[i] = 0.55 * grain[i] + 0.25 * grain[i - 1] + 0.2 * grain[i - tex];
    H[i] = -sunk * (1 - (1 - f) * (1 - f)) + 0.012 * grain[i] * f;
  }

  const nd = new Uint8ClampedArray(n * 4), sd = new Uint8ClampedArray(n * 4);
  const cer = finish.ceramic, fig = finish.figure, k = pxmm / 2;
  for (let y = 0; y < tex; y++) {
    const up = y > 0 ? -tex : 0, down = y < tex - 1 ? tex : 0;
    for (let xx = 0; xx < tex; xx++) {
      const i = y * tex + xx, j = i * 4, m = mask[i];
      nd[j] = 128; nd[j + 1] = 128; nd[j + 2] = 255; nd[j + 3] = 255;
      sd[j] = 255; sd[j + 1] = Math.round(mix(cer.rough, fig.rough, m) * 255); sd[j + 2] = Math.round(mix(cer.metal, fig.metal, m) * 255); sd[j + 3] = 255;
      if (m <= 0) continue;
      // slope of the height field; the canvas's rows run downward, the texture's V upward
      const dx = (H[i + (xx < tex - 1 ? 1 : 0)] - H[i - (xx > 0 ? 1 : 0)]) * k;
      const dv = (H[i + up] - H[i + down]) * k;
      const l = Math.hypot(dx, dv, 1);
      nd[j] = Math.round((-dx / l * 0.5 + 0.5) * 255);
      nd[j + 1] = Math.round((-dv / l * 0.5 + 0.5) * 255);
      nd[j + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
      const w = 1 + H[i] / sunk;                      // 1 at the lip of the recess, 0 on its floor
      const tone = (1 - 0.16 * clamp01(w)) * (1 + 0.22 * grain[i]);
      for (let c = 0; c < 3; c++) cd[j + c] = Math.round(mix(cd[j + c], Math.min(255, coat[c] * tone), m));
    }
  }
  return { value: { cd, nd, sd }, transfer: [cd.buffer, nd.buffer, sd.buffer] };
}
