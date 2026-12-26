// A bounding-volume tree over triangles, for tools/bake/rays.js. Splits by the surface-area rule, in 16 bins.

/** No branch is longer than this: the rays' own stack holds 40. */
export const DEEPEST = 36;

/** tris: Float32Array, 9 numbers each. Returns { nodes: Float32Array (8 each: low corner, first child or first triangle; high corner,
 *  how many triangles, 0 for a fork), order: Uint32Array }. The numbers of a node that are counts are written as whole numbers. */
export function plant(tris) {
  const n = tris.length / 9, order = new Uint32Array(n), lo = new Float32Array(3 * n), hi = new Float32Array(3 * n), mid = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    order[i] = i;
    for (let a = 0; a < 3; a++) {
      const p = tris[9 * i + a], q = tris[9 * i + 3 + a], r = tris[9 * i + 6 + a];
      const l = Math.min(p, q, r), h = Math.max(p, q, r); lo[3 * i + a] = l; hi[3 * i + a] = h; mid[3 * i + a] = (l + h) / 2;
    }
  }
  const nodes = new Float32Array(16 * Math.max(1, n)), whole = new Uint32Array(nodes.buffer), BINS = 16;
  let used = 1; const stack = [[0, 0, n, 0]]; let depth = 0;
  const cnt = new Uint32Array(BINS), bl = new Float32Array(3 * BINS), bh = new Float32Array(3 * BINS), right = new Float64Array(BINS);
  while (stack.length) {
    const [at, from, to, deep] = stack.pop(); depth = Math.max(depth, deep);
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    const c0 = [Infinity, Infinity, Infinity], c1 = [-Infinity, -Infinity, -Infinity];
    for (let k = from; k < to; k++) {
      const i = 3 * order[k];
      if (lo[i] < x0) x0 = lo[i]; if (lo[i + 1] < y0) y0 = lo[i + 1]; if (lo[i + 2] < z0) z0 = lo[i + 2];
      if (hi[i] > x1) x1 = hi[i]; if (hi[i + 1] > y1) y1 = hi[i + 1]; if (hi[i + 2] > z1) z1 = hi[i + 2];
      for (let a = 0; a < 3; a++) { const m = mid[i + a]; if (m < c0[a]) c0[a] = m; if (m > c1[a]) c1[a] = m; }
    }
    const o = 8 * at; nodes[o] = x0; nodes[o + 1] = y0; nodes[o + 2] = z0; nodes[o + 4] = x1; nodes[o + 5] = y1; nodes[o + 6] = z1;
    const count = to - from, leaf = () => { whole[o + 3] = from; whole[o + 7] = count; };
    if (count <= 2) { leaf(); continue; }
    // Long rows of like slivers split off a few at a time: once the levels left are only just enough, halve by place instead.
    if (deep + Math.ceil(Math.log2(count)) >= DEEPEST) {
      const wide = [0, 1, 2].map((a) => c1[a] - c0[a]), a = wide.indexOf(Math.max(...wide)), half = from + to >> 1;
      order.subarray(from, to).sort((p, q) => mid[3 * p + a] - mid[3 * q + a] || p - q);
      whole[o + 3] = used; whole[o + 7] = 0; stack.push([used + 1, half, to, deep + 1], [used, from, half, deep + 1]); used += 2; continue;
    }
    let best = Infinity, axis = -1, where = 0;
    for (let a = 0; a < 3; a++) {
      const wide = c1[a] - c0[a]; if (!(wide > 0)) continue;
      const k = BINS / wide * 0.99999; cnt.fill(0); bl.fill(Infinity); bh.fill(-Infinity);
      for (let q = from; q < to; q++) {
        const i = 3 * order[q], b = Math.floor((mid[i + a] - c0[a]) * k), j = 3 * b; cnt[b]++;
        for (let c = 0; c < 3; c++) { if (lo[i + c] < bl[j + c]) bl[j + c] = lo[i + c]; if (hi[i + c] > bh[j + c]) bh[j + c] = hi[i + c]; }
      }
      const area = (l, h) => { const x = h[0] - l[0], y = h[1] - l[1], z = h[2] - l[2]; return x * y + y * z + z * x; };
      const grow = (l, h, b) => { for (let c = 0; c < 3; c++) { if (bl[3 * b + c] < l[c]) l[c] = bl[3 * b + c]; if (bh[3 * b + c] > h[c]) h[c] = bh[3 * b + c]; } };
      let l = [Infinity, Infinity, Infinity], h = [-Infinity, -Infinity, -Infinity], s = 0;
      for (let b = BINS - 1; b > 0; b--) { if (cnt[b]) { grow(l, h, b); s += cnt[b]; } right[b] = s ? s * area(l, h) : 0; }
      l = [Infinity, Infinity, Infinity]; h = [-Infinity, -Infinity, -Infinity]; s = 0;
      for (let b = 0; b < BINS - 1; b++) {
        if (cnt[b]) { grow(l, h, b); s += cnt[b]; }
        if (!s || s === count) continue;
        const cost = s * area(l, h) + right[b + 1]; if (cost < best) { best = cost; axis = a; where = b; }
      }
    }
    const whole2 = (x1 - x0) * (y1 - y0) + (y1 - y0) * (z1 - z0) + (z1 - z0) * (x1 - x0);
    let i = from;
    if (axis < 0) { if (count <= 8) { leaf(); continue; } i = from + to >> 1; }
    else {
      if (count <= 6 && best >= (count - 1) * whole2) { leaf(); continue; }
      const k = BINS / (c1[axis] - c0[axis]) * 0.99999, z = c0[axis]; let j = to - 1;
      while (i <= j) { if (Math.floor((mid[3 * order[i] + axis] - z) * k) <= where) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t; } }
    }
    whole[o + 3] = used; whole[o + 7] = 0; stack.push([used + 1, i, to, deep + 1], [used, from, i, deep + 1]); used += 2;
  }
  return { nodes: nodes.subarray(0, 8 * used), order, depth };
}
