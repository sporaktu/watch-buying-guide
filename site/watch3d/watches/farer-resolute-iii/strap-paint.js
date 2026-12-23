// Pure leather-strip pixel synthesis for the Farer Resolute III strap (strap.js), separated from three.js and the DOM
// so kit/work.js can paint all seven strips off the main thread in parallel.
import { rng } from '../../kit/work.js';

export const GROOVE_W = 0.5;
export const PIT_R = 0.34, PIT_D = 0.26;
export const CREASE_W = 0.36, CREASE_D = 0.1;
export const HOLE_DISH = 0.07, HOLE_RIM = 0.7;
export const STAMP_D = 0.11;
export const XH = 10.75, LEATHER_ROWS = 768;
export const RELIEF = 1.0;
export const PEBBLE = 0.56, PEBBLE_X = 1.26, PEBBLE_D = 0.1, PEBBLE_EDGE = 0.27, PEBBLE_STEP = 0.05, PEBBLE_PORE = 0.008;
export const NAP_TILE = 512, NAP_PX = 2 * XH / LEATHER_ROWS;
const NAP_BASE = 0.898, NAP_PATCH = 0.06, NAP_FIBRE = 0.05, NAP_RELIEF = 0.012;

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const toSRGB = new Uint8Array(1024);
for (let i = 0; i < 1024; i++) {
  const v = i / 1023;
  toSRGB[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
}

/** Smooth noise, 0..1, the same on every load: f(x, y), and f.row(y) for the same along one row, which is faster. */
function makeNoise(seed) {
  const r = rng(seed), n = 64, g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const f = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * n, y1 = ((yi + 1) & 63) * n;
    return (g[y0 + x0] * (1 - u) + g[y0 + x1] * u) * (1 - v) + (g[y1 + x0] * (1 - u) + g[y1 + x1] * u) * v;
  };
  f.row = (y) => {
    const yi = Math.floor(y), fy = y - yi, v = fy * fy * (3 - 2 * fy), y0 = (yi & 63) * n, y1 = ((yi + 1) & 63) * n, line = new Float64Array(n + 1);
    for (let k = 0; k < n; k++) line[k] = g[y0 + k] * (1 - v) + g[y1 + k] * v;
    line[n] = line[0];
    return (x) => { const xi = Math.floor(x), fx = x - xi, u = fx * fx * (3 - 2 * fx), k = xi & 63; return line[k] * (1 - u) + line[k + 1] * u; };
  };
  return f;
}

/** Pebbles: cells cs by cx mm, one point somewhere in each. */
function pebbleField(seed, cs, cx, edge = 0) {
  const N = 128, r = rng(seed), jx = new Float32Array(N * N), jy = new Float32Array(N * N), tint = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { jx[i] = 0.1 + 0.8 * r(); jy[i] = 0.1 + 0.8 * r(); tint[i] = r(); }
  const PX = new Float32Array(9), PY = new Float32Array(9), DD = new Float32Array(9);
  const CU = new Float64Array(9), CV = new Float64Array(9), CT = new Float32Array(9);
  let lastU = NaN, lastV = NaN;
  const field = (s, x) => {
    const u = s / cs, v = x / cx, iu = Math.floor(u), iv = Math.floor(v);
    if (iu !== lastU || iv !== lastV) {
      lastU = iu; lastV = iv;
      for (let dj = -1, q = 0; dj <= 1; dj++) {
        const row = ((iv + dj) & 127) * N;
        for (let di = -1; di <= 1; di++, q++) {
          const k = row + ((iu + di) & 127);
          CU[q] = iu + di + jx[k]; CV[q] = iv + dj + jy[k]; CT[q] = tint[k];
        }
      }
    }
    let d1 = 1e9, at = 0;
    for (let q = 0; q < 9; q++) {
      const px = (CU[q] - u) * cs, py = (CV[q] - v) * cx, d = px * px + py * py;
      PX[q] = px; PY[q] = py; DD[q] = d;
      if (d < d1) { d1 = d; at = q; }
    }
    let e = 1e9, dome = 1;
    for (let q = 0; q < 9; q++) {
      if (q === at) continue;
      const ax = PX[q] - PX[at], ay = PY[q] - PY[at], d = (DD[q] - d1) / (2 * Math.sqrt(ax * ax + ay * ay) + 1e-9);
      if (d < e) e = d;
      if (edge && d < edge) { const w = 1 - d / edge; dome *= 1 - w * w; }
    }
    field.tint = CT[at]; field.dome = dome;
    return e;
  };
  field.tint = 0; field.dome = 1;
  return field;
}

function granoloBase(seed) {
  const cells = pebbleField(seed, PEBBLE, PEBBLE_X, PEBBLE_EDGE), grain = makeNoise(seed + 1), cloud = makeNoise(seed + 2);
  const warpA = makeNoise(seed + 3), warpB = makeNoise(seed + 4), fineA = makeNoise(seed + 5), fineB = makeNoise(seed + 6);
  return {
    step: PEBBLE_STEP, fill: 0.95,
    coarse: (s, x, o) => {
      const ws = s + 0.21 * (warpA(s * 1.57, x) - 0.5) + 0.1 * (fineA(s * 4.1, x * 4.1) - 0.5);
      const wx = x + 0.32 * (warpB(s * 1.57, x) - 0.5) + 0.1 * (fineB(s * 4.1, x * 4.1) - 0.5);
      cells(ws, wx);
      const depth = 0.5 + 0.5 * smooth(1.7 * cloud(s * 1.3 + 9, x * 0.9) - 0.3);
      o.h = -PEBBLE_D * depth * (1 - cells.dome);
      o.m = 0.9 + 0.1 * (0.5 * cells.tint + 0.5 * cloud(s * 0.14, x * 0.14));
      o.k = 0;
    },
    fineRow: (x) => {
      const a = grain.row(x * 7.3), b = grain.row(x * 17.1);
      return (s, o) => { o.f = -PEBBLE_PORE * (0.6 * a(s * 7.3) + 0.4 * b(s * 17.1)); };
    },
  };
}

function suedeBase(seed, fibres) {
  const lay = makeNoise(seed + 1), lie = makeNoise(seed + 2), N = NAP_TILE, shift = rng(seed + 3);
  const offS = N * shift(), offX = Math.floor(N * shift());
  return {
    step: 0.25, fill: NAP_BASE,
    coarse: (s, x, o) => {
      const p = 0.6 * (lay(s / 7 + 3.1, x / 4.5 + 1.7) - 0.5) + 0.4 * (lie(s / 3.3, x / 2.4) - 0.5);
      o.h = 0; o.k = 0;
      o.m = NAP_BASE * (1 + NAP_PATCH * clamp(p / 0.22, -1, 1));
    },
    fineRow: (x) => {
      const row = (((Math.round((x + XH) / NAP_PX - 0.5) + offX) % N) + N) % N * N;
      return (s, o) => {
        const u = s / NAP_PX + offS, iu = Math.floor(u), w = u - iu, k = ((iu % N) + N) % N;
        const f = fibres[row + k] * (1 - w) + fibres[row + (k + 1) % N] * w;
        o.f = NAP_RELIEF * f; o.t = 1 + NAP_FIBRE * f;
      };
    },
  };
}

function liningBase(seed, from) {
  const cells = pebbleField(seed, 0.3, 0.27), cloud = makeNoise(seed + 1), fine = makeNoise(seed + 2);
  return {
    step: 0, fill: 0.95,
    fineRow: (x) => {
      const grain = fine.row(x * 14), shade = cloud.row(x * 0.2);
      return (s, o) => {
        const e = cells(s, x), q = e / 0.05, c = 1 / (1 + q * q);
        o.f = -0.016 * c - 0.004 * grain(s * 14);
        o.t = s < from ? 1 : 0.92 + 0.06 * shade(s * 0.2) + 0.02 * cells.tint;
        o.d = 0.1 * c * c;
      };
    },
  };
}

/** Distance from (s, x) to the segment a-b. */
function segDist(s, x, a, b) {
  const us = b[0] - a[0], ux = b[1] - a[1], l2 = us * us + ux * ux;
  const t = l2 > 0 ? clamp(((s - a[0]) * us + (x - a[1]) * ux) / l2, 0, 1) : 0;
  const ds = s - a[0] - us * t, dx = x - a[1] - ux * t;
  return Math.sqrt(ds * ds + dx * dx);
}

/** Soften a field a (w by h) in place by a bell sx texels wide along and sy across (standard deviations). */
function gaussBlur(a, w, h, sx, sy) {
  const bell = (sd) => {
    const r = Math.max(1, Math.ceil(3 * sd)), k = new Float32Array(2 * r + 1);
    let t = 0;
    for (let q = -r; q <= r; q++) t += k[q + r] = sd > 0.05 ? Math.exp(-q * q / (2 * sd * sd)) : q ? 0 : 1;
    for (let q = 0; q < k.length; q++) k[q] /= t;
    return k;
  };
  const kx = bell(sx), ky = bell(sy), nx = kx.length, ny = ky.length, rx = (nx - 1) / 2, ry = (ny - 1) / 2;
  const b = new Float32Array(a.length), t = new Float64Array(w), wide = w + 2 * rx, row = new Float32Array(wide);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let i = 0; i < wide; i++) row[i] = a[o + clamp(i - rx, 0, w - 1)];
    t.fill(0);
    let q = 0;
    for (; q + 3 < nx; q += 4) {
      const k0 = kx[q], k1 = kx[q + 1], k2 = kx[q + 2], k3 = kx[q + 3];
      for (let x = 0, i = q; x < w; x++, i++) t[x] = t[x] + k0 * row[i] + k1 * row[i + 1] + k2 * row[i + 2] + k3 * row[i + 3];
    }
    for (; q < nx; q++) { const k0 = kx[q]; for (let x = 0, i = q; x < w; x++, i++) t[x] += k0 * row[i]; }
    b.set(t, o);
  }
  const line = (y) => clamp(y, 0, h - 1) * w;
  for (let y = 0; y < h; y++) {
    t.fill(0);
    let q = 0;
    for (; q + 3 < ny; q += 4) {
      const k0 = ky[q], k1 = ky[q + 1], k2 = ky[q + 2], k3 = ky[q + 3];
      const i0 = line(y - ry + q), i1 = line(y - ry + q + 1), i2 = line(y - ry + q + 2), i3 = line(y - ry + q + 3);
      for (let x = 0; x < w; x++) t[x] = t[x] + k0 * b[i0 + x] + k1 * b[i1 + x] + k2 * b[i2 + x] + k3 * b[i3 + x];
    }
    for (; q < ny; q++) { const k0 = ky[q], i0 = line(y - ry + q); for (let x = 0; x < w; x++) t[x] += k0 * b[i0 + x]; }
    a.set(t, y * w);
  }
}

/** Soften a field a (w by h) in place: the mean over rx to either side, then over ry up and down. */
export function boxBlur(a, w, h, rx, ry) {
  const b = new Float32Array(a.length), kx = 1 / (2 * rx + 1), ky = 1 / (2 * ry + 1), sum = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let t = 0;
    for (let q = -rx; q <= rx; q++) t += a[o + clamp(q, 0, w - 1)];
    for (let x = 0; x < w; x++) { b[o + x] = t * kx; t += a[o + Math.min(w - 1, x + rx + 1)] - a[o + Math.max(0, x - rx)]; }
  }
  for (let q = -ry; q <= ry; q++) {
    const o = clamp(q, 0, h - 1) * w;
    for (let x = 0; x < w; x++) sum[x] += b[o + x];
  }
  for (let y = 0; y < h; y++) {
    const o = y * w, next = Math.min(h - 1, y + ry + 1) * w, past = Math.max(0, y - ry) * w;
    for (let x = 0; x < w; x++) {
      const t = sum[x];
      a[o + x] = t * ky;
      sum[x] = t + (b[next + x] - b[past + x]);
    }
  }
}

/**
 * Paints one strip into its own colour, normal, optional shadow and optional pressed-depth (G) buffers,
 * ready to be transferred back to the page and copied into the atlas.
 */
export function paintStripJob({ strip, marks, P, holeR, wantShadow, wantG }) {
  const W = strip.W, RH = strip.rows, { mmU, mmV, s0, s1 } = strip, n = W * RH;
  const H = new Float32Array(n), G = new Float32Array(n), tone = new Float32Array(n), dark = new Float32Array(n);
  const base = P.kind === 'suede' ? suedeBase(P.seed, P.fibres) : P.kind === 'lining' ? liningBase(P.seed, P.from) : granoloBase(P.seed);
  const fill = base.fill;
  const pyA = clamp(Math.floor((XH - (P.xMost || XH)) / mmV), 0, RH), pyB = RH - pyA;
  const pxA = clamp(Math.floor(((P.sFrom === undefined ? s0 : P.sFrom) - s0) / mmU), 0, W);

  const box = (a, b, half) => {
    if (Math.max(a[0], b[0]) + half < s0 || Math.min(a[0], b[0]) - half > s1) return null;
    return [clamp(Math.floor((Math.min(a[0], b[0]) - half - s0) / mmU), 0, W - 1), clamp(Math.ceil((Math.max(a[0], b[0]) + half - s0) / mmU), 0, W - 1),
      clamp(Math.floor((Math.min(a[1], b[1]) - half + XH) / mmV), 0, RH - 1), clamp(Math.ceil((Math.max(a[1], b[1]) + half + XH) / mmV), 0, RH - 1)];
  };
  const press = (a, b, half, depth, flat = 0) => {
    const q = box(a, b, half);
    if (!q) return;
    for (let py = q[2]; py <= q[3]; py++) {
      for (let px = q[0]; px <= q[1]; px++) {
        const d = segDist(s0 + (px + 0.5) * mmU, -XH + (py + 0.5) * mmV, a, b);
        const g = depth * (1 - smooth((d - flat) / (half - flat)));
        if (g > G[py * W + px]) G[py * W + px] = g;
      }
    }
  };
  for (const line of marks.grooves || []) for (let k = 1; k < line.length; k++) press(line[k - 1], line[k], GROOVE_W, P.grooveD);
  for (const line of marks.creases || []) for (let k = 1; k < line.length; k++) press(line[k - 1], line[k], CREASE_W, CREASE_D);
  for (const p of marks.pits || []) press(p, p, PIT_R, PIT_D);
  for (const s of marks.holes || []) press([s, 0], [s, 0], holeR + HOLE_RIM, HOLE_DISH, holeR);
  for (const st of marks.stamps || []) {
    const m = st.mask, hs = m.w / (2 * m.k), hx = m.h / (2 * m.k), q = box([st.sc - hs, st.xc - hx], [st.sc + hs, st.xc + hx], 0);
    if (!q) continue;
    for (let py = q[2]; py <= q[3]; py++) {
      for (let px = q[0]; px <= q[1]; px++) {
        const r = st.read * (s0 + (px + 0.5) * mmU - st.sc), up = st.up * (-XH + (py + 0.5) * mmV - st.xc);
        const fx = m.w / 2 + r * m.k - 0.5, fy = m.h / 2 - up * m.k - 0.5, ix = Math.floor(fx), iy = Math.floor(fy);
        if (ix < 0 || iy < 0 || ix >= m.w - 1 || iy >= m.h - 1) continue;
        const u = fx - ix, v = fy - iy, k = iy * m.w + ix;
        const g = STAMP_D * smooth(((m.a[k] * (1 - u) + m.a[k + 1] * u) * (1 - v) + (m.a[k + m.w] * (1 - u) + m.a[k + m.w + 1] * u) * v) * 1.15);
        if (g > G[py * W + px]) G[py * W + px] = g;
      }
    }
  }

  const pitch = base.step || 0.1, cu = Math.max(1, Math.round(pitch / mmU)), cv = Math.max(1, Math.round(pitch / mmV));
  const Wc = Math.ceil((W - 1) / cu) + 2, Rc = Math.ceil((RH - 1) / cv) + 2, nc = Wc * Rc;
  let Hc = null, Mc = null, Kc = null, wide = null;
  if (base.step) {
    Hc = new Float32Array(nc); Mc = new Float32Array(nc).fill(fill); Kc = new Float32Array(nc);
    const o = { h: 0, m: 1, k: 0 }, iA = Math.max(0, Math.floor(pyA / cv) - 1), iB = Math.min(Rc, Math.ceil(pyB / cv) + 2);
    for (let i = iA; i < iB; i++) {
      const x = -XH + (i * cv + 0.5) * mmV;
      for (let j = 0, q = i * Wc; j < Wc; j++, q++) { base.coarse(s0 + (j * cu + 0.5) * mmU, x, o); Hc[q] = o.h; Mc[q] = o.m; Kc[q] = o.k; }
    }
    if (P.soft) {
      const sd = (mm, c) => { const r = Math.round(P.soft / mm), full = ((2 * r + 1) ** 2 - 1) / 6 - c * c / 6; return Math.sqrt(Math.max(0, full)) / c; };
      gaussBlur(Hc, Wc, Rc, sd(mmU, cu), sd(mmV, cv));
    }
  }
  if (P.flattenWide) {
    wide = new Float32Array(nc);
    for (let i = 0; i < Rc; i++) { const row = Math.min(RH - 1, i * cv) * W; for (let j = 0; j < Wc; j++) wide[i * Wc + j] = G[row + Math.min(W - 1, j * cu)]; }
    boxBlur(wide, Wc, Rc, Math.round(0.3 / (cu * mmU)), Math.round(0.3 / (cv * mmV)));
  }

  const jx = new Int32Array(W), wx = new Float32Array(W);
  for (let px = 0; px < W; px++) { jx[px] = Math.floor(px / cu); wx[px] = px / cu - jx[px]; }
  const rowH = new Float32Array(Wc), rowM = new Float32Array(Wc), rowK = new Float32Array(Wc), rowW = new Float32Array(Wc);
  const o = { f: 0, t: 1, d: 0 }, valley = P.valley, flatten = P.flatten, flattenWide = P.flattenWide || 0;
  tone.fill(fill);
  for (let py = pyA; py < pyB; py++) {
    const x = -XH + (py + 0.5) * mmV, i0 = Math.floor(py / cv), wy = py / cv - i0, a = i0 * Wc, b = a + Wc;
    if (Hc) for (let j = 0; j < Wc; j++) { rowH[j] = Hc[a + j] * (1 - wy) + Hc[b + j] * wy; rowM[j] = Mc[a + j] * (1 - wy) + Mc[b + j] * wy; rowK[j] = Kc[a + j] * (1 - wy) + Kc[b + j] * wy; }
    if (wide) for (let j = 0; j < Wc; j++) rowW[j] = wide[a + j] * (1 - wy) + wide[b + j] * wy;
    const fine = base.fineRow ? base.fineRow(x) : null;
    for (let px = pxA, i = py * W + pxA; px < W; px++, i++) {
      const j = jx[px], w = wx[px];
      let h = 0, m = 1, k = 0;
      if (Hc) { h = rowH[j] * (1 - w) + rowH[j + 1] * w; m = rowM[j] * (1 - w) + rowM[j + 1] * w; k = rowK[j] * (1 - w) + rowK[j + 1] * w; }
      if (valley) k = Math.max(k, valley.dark * smooth((-h - valley.from) / valley.over));
      if (fine) { fine(s0 + (px + 0.5) * mmU, o); h += o.f; m *= o.t; k += o.d; }
      const g = G[i], keep = 1 - flatten * Math.min(1, (g + (wide ? flattenWide * (rowW[j] * (1 - w) + rowW[j + 1] * w) : 0)) / 0.08);
      H[i] = h * keep - g; tone[i] = m; dark[i] = valley ? k * keep : k;
    }
  }
  for (const s of marks.holes || []) {
    const reach = holeR + 0.5;
    if (s + reach < s0 || s - reach > s1) continue;
    for (let py = Math.floor((XH - reach) / mmV); py <= Math.ceil((XH + reach) / mmV); py++) {
      for (let px = clamp(Math.floor((s - reach - s0) / mmU), 0, W - 1); px <= clamp(Math.ceil((s + reach - s0) / mmU), 0, W - 1); px++) {
        const ds = s0 + (px + 0.5) * mmU - s, dx = -XH + (py + 0.5) * mmV, d = Math.sqrt(ds * ds + dx * dx), w = 1 - smooth((d - holeR - 0.15) / 0.35);
        H[py * W + px] += (-HOLE_DISH - H[py * W + px]) * w;
      }
    }
  }

  const colour = new Uint8Array(n * 4), normal = new Uint8Array(n * 4), shadow = wantShadow ? new Uint8Array(n) : null;
  const deep = P.deep, d0 = deep[0], d1 = deep[1], d2 = deep[2];
  const gU = RELIEF * strip.kU / (2 * mmU), gV = RELIEF * strip.kV / (2 * mmV);
  const flat = toSRGB[Math.round(1023 * fill)];
  for (let py = 0; py < RH; py++) {
    if (py < pyA || py >= pyB) {
      for (let px = 0, q = py * W * 4; px < W; px++, q += 4) { colour[q] = colour[q + 1] = colour[q + 2] = flat; colour[q + 3] = 255; normal[q] = normal[q + 1] = 127; normal[q + 2] = normal[q + 3] = 255; }
      if (shadow) shadow.fill(255, py * W, (py + 1) * W);
      continue;
    }
    const up = Math.min(RH - 1, py + 1) * W, down = Math.max(0, py - 1) * W;
    for (let px = 0; px < W; px++) {
      const i = py * W + px, q = i * 4;
      const du = (H[py * W + Math.min(W - 1, px + 1)] - H[py * W + Math.max(0, px - 1)]) * gU;
      const dv = (H[up + px] - H[down + px]) * gV;
      const l = 127.5 / Math.sqrt(du * du + dv * dv + 1);
      normal[q] = 127.5 - du * l; normal[q + 1] = 127.5 - dv * l; normal[q + 2] = 127.5 + l; normal[q + 3] = 255;
      const pressed = Math.min(1, 3 * G[i]), k = Math.min(1, dark[i] + P.pressDark * pressed), m = 1023 * Math.min(1, tone[i]);
      if (k === 0) colour[q] = colour[q + 1] = colour[q + 2] = toSRGB[Math.round(m)];
      else { colour[q] = toSRGB[Math.round(m * (1 - k + k * d0))]; colour[q + 1] = toSRGB[Math.round(m * (1 - k + k * d1))]; colour[q + 2] = toSRGB[Math.round(m * (1 - k + k * d2))]; }
      colour[q + 3] = 255;
      if (shadow) shadow[i] = 255 * (1 - Math.min(0.8, 0.35 * dark[i] + 0.8 * pressed));
    }
  }
  const cuts = [...(marks.cuts || []), ...(marks.holes || []).map(s => ({ a: [s, 0], b: [s, 0], r: holeR }))];
  for (const cut of cuts) {
    const q = box(cut.a, cut.b, cut.r + 0.2);
    if (!q) continue;
    for (let py = q[2]; py <= q[3]; py++) {
      for (let px = q[0]; px <= q[1]; px++) {
        const d = segDist(s0 + (px + 0.5) * mmU, -XH + (py + 0.5) * mmV, cut.a, cut.b);
        const at = (py * W + px) * 4 + 3;
        colour[at] = Math.min(colour[at], 255 * clamp(0.5 + (d - cut.r) / 0.08, 0, 1));
      }
    }
  }
  const transfer = [colour.buffer, normal.buffer];
  if (shadow) transfer.push(shadow.buffer);
  if (wantG) transfer.push(G.buffer);
  return { value: { colour, normal, shadow, G: wantG ? G : null }, transfer };
}
