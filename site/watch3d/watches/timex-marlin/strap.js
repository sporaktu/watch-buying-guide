// The Marlin's strap: thick glossy black leather embossed with small lizard scales, over a pale tan lining, in two pieces, with black painted
// edges, one row of thread along each side, nine punched holes and two loops of the same leather. Where it runs and how thick it is come from
// band.js; the pin buckle is buckle.js.
//
// Each piece is swept along its line. Its leather has one coordinate p all along: 0 to the end on the outside, below 0 round the spring bar and
// on along the inside to where the turned-in end stops, and on the short piece past its end round the buckle's bar and back inside. The scales
// are traced along p as rows whose borders waver, begin and end (scales()), and painted in mm into one relief map for each piece and one for
// the loops: red and green are the slopes, blue the shade in the furrows, alpha the slopes' square, from which the shader knows how much
// relief a far view has averaged away and dulls the gloss by as much.
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';
import { TAU, DEG, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { smooth } from './band.js';
import { scattered } from './finish.js';
import { LINING, timex, plain } from './lettering.js';

// "back" is hewore-2 as work/h2r.png, 11.5 px a mm at the lugs (the 18 mm strap is 207 px); "flat" work/strapflat.png, 23.1 px a mm; "macro" the
// maker's PFB_0004; "lead" the maker's FB_Desktop picture, 24.5 px a mm; "open" work/h3.png, 22.9 px a mm.
const TURN = 6.9;            // NOT IN DIMS: back: the black leather ends 9.2 to 10.3 from the fold's end, so 6.9 from the bar (S.o.turned, 9.2, fits only from the fold's end)
const ROW0 = 2.9;            // NOT IN DIMS: back, d1: the first stitch hole lies 5.3 to 6.1 from the fold's end, so 2.9 from the bar (S.o.stitchAt has 4.4)
const APEX = 3.0;            // NOT IN DIMS: flat: the two rows meet this far from the tip's point, 70 px of 21.8
const NOSE = 2.3;            // NOT IN DIMS: open: the fold at the buckle reaches this far past its bar, about 87 px from the arm's end less 1.4
const BACK_IN = 8.2;         // NOT IN DIMS: [E] the short piece's leather comes this far back inside from the buckle; the cross row holds it
const WORD = { w: 14.5, cap: 3.0, from: 10.2 };        // NOT IN DIMS: back: TIMEX is 499 px of 34.4 wide (not 11.5), and begins this far from the bar
const WORDS = { w: 18.9, cap: 1.68, from: 11.9 };      // NOT IN DIMS: back: GENUINE LEATHER, 650 px of 34.4, ends this far from the bar
const RT = 0.7, RT1 = 0.52, RB = 0.3, STEP = 0.1;      // [E] the rounded edge at the lugs and at the thin end, the lining's corner, the turned-in leather's height over the lining
const PAD0 = 0.16, PAD = 0.8, PAD1 = 0.36;             // NOT IN DIMS: front (work/strapreal.jpg, 48.5 px a mm): the padding stands 0.8 over the stitched edges at 30 mm, next to nothing at the fold; [E] the last: at the thin end
const CLEAR = 0.25, END_Y = 15.9;                      // NOT IN DIMS: front: the strap's end lies 15.6 (6 side) and 16.4 (12 side) from the dial's middle beside the case, where the case leaves room
const CELL = 1.6, SIDE = 8, ROWS = 10.2;               // half the square of leather round a hole, steps along its side, half the painted width
const LONG_MM = 67.5;                                  // the longest run of leather on one map

const STAMP = 0x6a5444;      // [E] back: the letters are a darker, greyish tan, (125,98,76) on (222,197,172); COL.stamp comes out orange on it
const TAN = 0xb2a290;        // NOT IN DIMS: COL.lining comes out (244,206,168) in the studio, too orange; hewore-2 has (227,202,178) in sun, timeandtide-2 (153,136,123) in shade

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

/** gridGeo wound to face the way `out` points at its middle. */
function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = ((ni >> 1) * nj + (nj >> 1)) * 3;
  return dot(g.attributes.normal.array.slice(k, k + 3), out) < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}

// ---------------------------------------------------------------- the lizard's scales
/** Smooth noise from -1 to 1 of one variable. */
const wave = (r, step) => { const v = Array.from({ length: 64 }, () => r() * 2 - 1); return (t) => { const k = t / step + 1000, i = Math.floor(k); return mix(v[i & 63], v[(i + 1) & 63], smooth(k - i)); }; };

/**
 * Rows of scales over p0..p1, as far as `half` to both sides. wide(p) and long(p) are a scale's usual width and length there.
 * Returns the steps along p: each holds the rows' borders at its beginning (a) and end (b) and the rows, whose cells are the rungs across; and
 * the scars, where a row closed or opened in a rounded U against the row beside it.
 */
function scales(r, p0, p1, half, wide, long, every) {
  const dp = 0.125, sway = wave(r, 12), sway2 = wave(r, 7), steps = [], scars = [];
  const cell = (p) => ({ p, tilt: (r() - 0.5) * 0.14, bow: 0.02 + 0.08 * r(), tx: (r() - 0.5) * 0.08, ty: (r() - 0.5) * 0.1, h: (r() - 0.5) * 0.014 });
  const row = (p, want = 1) => ({ cells: [cell(p)], k: 0, want, size: 0.9 + 0.2 * r(), limit: 1.4 + 0.22 * r() });
  const ahead = (q, p) => { while (q.cells[q.cells.length - 1].p < p) { const c = q.cells[q.cells.length - 1]; q.cells.push(cell(c.p + long(c.p) * q.size * (0.84 + 0.32 * r()))); } };
  /** Ends a row at p with a rung. */
  const end = (q, p) => { const near = 0.45 * long(p); while (q.cells.length > 1 && q.cells[q.cells.length - 1].p > p - near) q.cells.pop(); q.cells.push(cell(p)); };
  const split = (i, p) => { end(rows[i], p); xs.splice(i + 1, 0, mix(xs[i], xs[i + 1], 0.44 + 0.12 * r())); rows.splice(i, 1, row(p), row(p)); };
  let xs = [], rows = [], next = p0 + every * (0.3 + 0.5 * r()), act = null;           // act: the row that is closing or opening just now
  for (let x = -half - 2 * wide(p0) * r(); ; x += wide(p0) * (0.9 + 0.2 * r())) { xs.push(x); if (x > half + 1) break; rows.push(row(p0 - r())); }
  for (let p = p0; p < p1; p += dp) {
    const W = wide(p), inside = () => rows.map((_, i) => i).filter((i) => Math.abs((xs[i] + xs[i + 1]) / 2) < half * 0.8);
    // near the lugs the broad rows split in two at a rung
    for (let i = 0; i < rows.length; i++) if ((!act || rows[i] !== act.q) && xs[i + 1] - xs[i] > W * (rows[i].limit + (p < 14 ? 0 : 0.6))) { split(i, p); break; }
    if (p > next && !act) {
      next = p + every * (0.6 + 0.8 * r());
      const all = inside(), i = all[Math.floor(r() * all.length)], spare = (xs[xs.length - 1] - xs[0]) / rows.length / W, side = r() < 0.5 ? 1 : 0;
      if (spare < 1.02) act = { q: rows[i], side, shut: true, from: p, len: 0 };
      else if (r() < 0.5 && xs[i + 1] - xs[i] > 1.15 * W) split(i, p);
      else { const q = row(p, 0.6); xs.splice(i + 1, 0, side ? xs[i] : xs[i + 1]); rows.splice(side ? i : i + 1, 0, q); const x = side ? xs[i] : xs[i + 2]; act = { q, side, shut: false, from: p, w: 0.62 * W, len: 0.85, line: [[p, x]] }; }
    }
    while (xs[0] > -half - 0.6) { xs.unshift(xs[0] - W); rows.unshift(row(p - r())); }
    while (xs[xs.length - 1] < half + 0.6) { xs.push(xs[xs.length - 1] + W); rows.push(row(p - r())); }
    while (xs[1] < -half - 0.6 && (!act || rows[0] !== act.q)) { xs.shift(); rows.shift(); }
    while (xs[xs.length - 2] > half + 0.6 && (!act || rows[rows.length - 1] !== act.q)) { xs.pop(); rows.pop(); }
    if (act && act.shut && !act.len) { const t = (p - act.from) / 4.5, i = rows.indexOf(act.q); act.q.want = mix(1, 0.5, Math.min(1, t)); if (t >= 1) { act.w = xs[i + 1] - xs[i]; act.len = 0.75 * act.w + 0.1; act.from = p; act.line = [[p, xs[i + act.side]]]; } }
    const full = rows.map((q, i) => (xs[i + 1] - xs[i]) / (W * q.want)), b = xs.map((x, i) => {
      const left = i ? full[i - 1] : 1, right = i < rows.length ? full[i] : 1;
      return x + dp * (0.2 * Math.max(-1, Math.min(1, right - left)) + 0.11 * sway(p + 0.9 * x) + 0.05 * sway2(p * 1.3 - 1.7 * x + 40));
    });
    for (let i = 1; i < b.length; i++) if ((!act || rows[i - 1] !== act.q || !act.len) && b[i] < b[i - 1] + 0.3) b[i] = b[i - 1] + 0.3;
    let done = false, at = -1;
    if (act && act.len) { at = rows.indexOf(act.q); const u = Math.min(1, (p + dp - act.from) / act.len), w = act.w * Math.sqrt(Math.max(0, act.shut ? 1 - u * u : 1 - (1 - u) ** 2)); if (act.side) b[at + 1] = b[at] + w; else b[at] = b[at + 1] - w; done = u >= 1;
      const [p2, x2] = act.line[act.line.length - 1], x3 = b[at + act.side]; for (const f of [0.34, 0.67, 1]) act.line.push([mix(p2, p + dp, f), mix(x2, x3, f)]); }
    for (const q of rows) { ahead(q, p + dp + 0.01); if (!act || q !== act.q) q.want = Math.min(1, q.want + dp / 5); }
    steps.push({ p, a: Float32Array.from(xs), b: Float32Array.from(b), lean: Float32Array.from(b, (v, i) => 1 / Math.hypot(1, Math.max(-0.5, Math.min(0.5, (v - xs[i]) / dp)))), rows: rows.slice() });
    if (done) {
      if (act.shut) { end(act.q, p + dp); b.splice(at + act.side, 1); rows.splice(at, 1); }
      scars.push(act.line); act = null;
    }
    xs = b;
  }
  for (const s of steps) for (const q of s.rows) ahead(q, p1 + 1);
  return { p0, dp, steps, scars };
}
/** How deep the furrows between the rows lie at (p, x), as geometry: what shows in the strap's outline. */
function groove(S, p, x) {
  const s = S.steps[Math.min(S.steps.length - 1, Math.max(0, Math.floor((p - S.p0) / S.dp)))], f = Math.min(1, (p - s.p) / S.dp); let d = 9;
  for (let m = 0; m < s.a.length; m++) d = Math.min(d, Math.abs(x - mix(s.a[m], s.b[m], f)) * s.lean[m]);
  let calm = 1; for (const U of S.scars) { const a = U[0], b = U[U.length - 1], c = Math.max(a[0] - p, p - b[0], 0), e = Math.max(Math.min(a[1], b[1]) - x, x - Math.max(a[1], b[1]), 0); calm = Math.min(calm, smooth((Math.hypot(c, e) - 0.3) / 1.6)); }
  return 0.17 * calm * (1 - rise(d, 0.5));
}

// a scale's cut: its shoulders rise from the furrow over about half a millimetre; tables over the distance to the furrow, 1/400 mm apart
const LUT = 1200, PER = 400, bell = (d, w) => Math.exp(-((d / w) ** 2)), rise = (d, w) => { const t = Math.min(1, d / w); return 1 - (1 - t) ** 2; };
const table = (f) => Float32Array.from({ length: LUT }, (_, i) => f(i / PER));
const ACROSS = table((d) => 0.16 * rise(d, 0.6) - 0.12 * bell(d, 0.12)), ALONG = table((d) => 0.034 * rise(d, 0.42) - 0.034 * bell(d, 0.06));        // the rungs are a third as deep as the furrows
const SHADE_A = table((d) => 0.88 * bell(d, 0.17)), SHADE_B = table((d) => 0.42 * bell(d, 0.075)), ROUND = table((d) => 0.1 * Math.max(0, 1 - d / 0.22) ** 2), MID = table((d) => smooth(d / 0.35)), CLOSE = table((d) => 0.2 - 0.12 * bell(d, 0.11) - 0.05 * (1 - rise(d, 0.35)));      // the last: across a row's rounded end

/** The rounded end of a row, U as [p, x] points, pressed into a map by the true distance to it. The patch's middle line lies at x0 and its p = 0 at y. */
function rowEnd(U, x0, y, i0, i1, j0, j1, kx, ky, W, Z, shade) {
  const ps = U.map((v) => v[0]), xs = U.map((v) => v[1]), far = 0.6;
  const top = Math.max(j0, Math.floor((y + Math.min(...ps) - far) * ky)), bottom = Math.min(j1, (y + Math.max(...ps) + far) * ky), left = Math.max(i0, Math.floor((x0 + Math.min(...xs) - far) * kx)), right = Math.min(i1, (x0 + Math.max(...xs) + far) * kx);
  const bw = Math.max(0, Math.ceil(right - left)), bh = Math.max(0, Math.ceil(bottom - top)), near = new Float64Array(bw * bh).fill(far);
  // the distance to the line, one stretch of it after another: only the texels within reach of that stretch are looked at
  for (let k = 1; k < U.length; k++) {
    const pa = ps[k - 1], xa = xs[k - 1], c = ps[k] - pa, e = xs[k] - xa, l2 = c * c + e * e || 1;
    const from = Math.max(left, Math.floor((x0 + Math.min(xa, xs[k]) - far) * kx) - 1), to = Math.min(right, (x0 + Math.max(xa, xs[k]) + far) * kx + 1), last = Math.min(bottom, (y + Math.max(pa, ps[k]) + far) * ky + 1);
    for (let j = Math.max(top, Math.floor((y + Math.min(pa, ps[k]) - far) * ky) - 1); j < last; j++) {
      const a = (j + 0.5) / ky - y - pa, row = (j - top) * bw - left;
      for (let i = from; i < to; i++) {
        const b = (i + 0.5) / kx - x0 - xa, t = Math.max(0, Math.min(1, (a * c + b * e) / l2)), u = a - t * c, v = b - t * e, d = near[row + i];
        if (Math.abs(u) < d && Math.abs(v) < d) near[row + i] = Math.min(d, Math.hypot(u, v));      // no nearer unless both are: the root is only taken then
      }
    }
  }
  for (let j = top; j < bottom; j++) for (let i = left; i < right; i++) {
    const d = near[(j - top) * bw + i - left];
    if (d >= far) continue; const at = j * W + i, k = d * PER | 0; Z[at] = Math.min(Z[at], CLOSE[k] + 0.1 * smooth((d - 0.35) / 0.2)); shade[at] = Math.max(shade[at], 0.9 * SHADE_A[k]);
  }
}

/**
 * Paints a map: `patches` lie on a sheet of w by h mm, each { x0, y0, half, p0, p1, scales, spots }: its middle line at x0, its p0 at y0.
 * A spot is [p, x, ru, rv, turn, deep, dark]: a hollow pressed into the leather.
 */
function relief(r, w, h, px, patches, aniso) {
  const W = Math.round(w * px), H = Math.round(h * px), kx = W / w, ky = H / h, Z = new Float32Array(W * H), shade = new Float32Array(W * H), out = new Uint8Array(W * H * 4);
  // the leather's own grain, finest on top
  const G = 256, grain = new Float32Array(G * G), layer = (cells, a) => { const v = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const u = x / G * cells, t = y / G * cells, i = Math.floor(u), j = Math.floor(t), f = smooth(u - i), g = smooth(t - j), i1 = (i + 1) % cells, j1 = (j + 1) % cells; grain[y * G + x] += a * mix(mix(v[j * cells + i], v[j * cells + i1], f), mix(v[j1 * cells + i], v[j1 * cells + i1], f), g); } };
  layer(26, 0.0034); layer(58, 0.002); const gs = Math.max(1, G / (9 * px));
  for (const q of patches) {
    const S = q.scales, i0 = Math.max(0, Math.round((q.x0 - q.half) * kx)), i1 = Math.min(W, Math.round((q.x0 + q.half) * kx)), j0 = Math.max(0, Math.round(q.y0 * ky)), j1 = Math.min(H, Math.round((q.y0 + q.p1 - q.p0) * ky));
    for (const s of S.steps) for (const o of s.rows) o.k = 0;
    for (let j = j0; j < j1; j++) {
      const p = q.p0 + (j + 0.5) / ky - q.y0, n = Math.min(S.steps.length - 1, Math.max(0, Math.floor((p - S.p0) / S.dp))), s = S.steps[n], f = (p - s.p) / S.dp, line = j * W, gl = (Math.floor(j * gs) % G) * G;
      for (let m = 0; m < s.rows.length; m++) {
        const o = s.rows[m], xa = mix(s.a[m], s.b[m], f), xb = mix(s.a[m + 1], s.b[m + 1], f), wide = Math.max(0.05, xb - xa), C = o.cells, ca = s.lean[m], cb = s.lean[m + 1];
        while (o.k < C.length - 2 && C[o.k + 1].p <= p) o.k++;
        const c = C[o.k], d = C[o.k + 1] || c, pm = p - (c.p + d.p) / 2, from = Math.max(i0, Math.ceil((xa + q.x0) * kx - 0.5)), to = Math.min(i1, Math.ceil((xb + q.x0) * kx - 0.5));
        for (let i = from; i < to; i++) {
          const x = (i + 0.5) / kx - q.x0, t = (x - xa) / wide - 0.5, e = t * wide, bend = 1 - 4 * t * t;
          let dc = Math.abs(p - c.p - c.tilt * e - c.bow * bend), dd = Math.abs(d.p + d.tilt * e + d.bow * bend - p); if (dd < dc) dc = dd;
          let dl = Math.min((x - xa) * ca, (xb - x) * cb); const ic = Math.min(LUT - 1, dc * PER | 0); dl -= ROUND[ic]; const il = dl <= 0 ? 0 : Math.min(LUT - 1, dl * PER | 0);
          Z[line + i] = ACROSS[il] + ALONG[ic] + MID[il] * MID[ic] * (c.h + c.tx * e + c.ty * pm) + grain[gl + (Math.floor(i * gs) % G)];
          shade[line + i] = Math.max(SHADE_A[il], SHADE_B[ic]);
        }
      }
    }
    for (const U of S.scars) rowEnd(U, q.x0, q.y0 - q.p0, i0, i1, j0, j1, kx, ky, W, Z, shade);
    for (const [p, x, ru, rv, turn, deep, dark] of q.spots || []) {
      const R = Math.max(ru, rv), cx = (q.x0 + x) * kx, cy = (q.y0 + p - q.p0) * ky, c = Math.cos(turn), n = Math.sin(turn); if (p < q.p0 - R || p > q.p1 + R) continue;
      for (let j = Math.max(j0, Math.ceil(cy - R * ky)); j <= Math.min(j1 - 1, cy + R * ky); j++) for (let i = Math.max(i0, Math.ceil(cx - R * kx)); i <= Math.min(i1 - 1, cx + R * kx); i++) {
        const a = (j - cy) / ky, b = (i - cx) / kx, u = (a * c + b * n) / ru, v = (b * c - a * n) / rv, k = 1 - u * u - v * v; if (k <= 0) continue;
        const at = j * W + i; Z[at] -= deep * k * k; shade[at] = Math.min(0.97, shade[at] + dark * k * k * (1 - shade[at]));
      }
    }
  }
  const lim = (v) => (v < -1.5 ? -1.5 : v > 1.5 ? 1.5 : v);
  for (let j = 0, e = 0; j < H; j++) { const up = j < H - 1 ? W : 0, dn = j ? W : 0; for (let i = 0; i < W; i++, e += 4) {
    const k = j * W + i, a = lim((Z[i < W - 1 ? k + 1 : k] - Z[i ? k - 1 : k]) * kx / 2), b = lim((Z[k + up] - Z[k - dn]) * ky / 2), n = ((k * 2654435761 >>> 0) / 4294967296);
    out[e] = 127 - 85 * a + n; out[e + 1] = 127 - 85 * b + n; out[e + 2] = 255 * (1 - shade[k]); out[e + 3] = Math.min(255, (a * a + b * b) * 127.5);
  } }
  return raw(out, W, H, aniso);
}
function raw(data, w, h, aniso, { srgb = false, wrap = false } = {}) {
  const t = new THREE.DataTexture(data, w, h); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

export async function buildStrap({ M, F, D, S, renderer, report }) {
  const o = S.o, group = new THREE.Group(), own = []; group.name = 'strap';
  const keep = (x) => { own.push(x); return x; };
  const add = (list, mat, name, shadow = true) => { const m = new THREE.Mesh(merge(list), mat); m.name = name; m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m; };
  const leather = { short: [], long: [], loops: [] }, lining = [], edge = [], thread = [], dark = [], knob = [];
  const L = { short: S.uP, long: o.long }, E = { short: S.shortLine, long: S.longLine }, tip0 = o.long - o.tip;

  // ---------------------------------------------------------------- the surface: a frame at every p, and a height over it
  const oval = (reach, up, down) => {               // half an ellipse round a bar, measured along its length
    const at = (a) => { const c = Math.cos(a); return [Math.sin(a) * reach, c * (c > 0 ? up : down)]; }, run = [0]; let q = at(0);
    for (const a of range(0, Math.PI, 180).slice(1)) { const b = at(a); run.push(run[run.length - 1] + Math.hypot(b[0] - q[0], b[1] - q[1])); q = b; }
    const len = run[180]; return { reach, up, down, len, angle: (d) => { let i = 1; while (i < 180 && run[i] < d) i++; return Math.PI * (i - 1 + (d - run[i - 1]) / (run[i] - run[i - 1])) / 180; } };
  };
  const bar = oval(o.wrapY, o.wrapUp, o.wrapDown), nose = oval(NOSE, o.foldR, o.foldR);
  const nearP = (pc, s) => (pc === 'short' ? smooth((s - S.uP + 4.5) / 4.5) : 0), thin = (s) => smooth((s - 14) / 48);
  const top = (pc, s) => { const t = S.faces(s).top; return t + (o.wrapUp - t) * (1 - smooth(s / 3)) + (o.foldR - t) * nearP(pc, s); };
  const under = (pc, s) => { const u = S.faces(s).under; return u + (o.wrapDown - STEP - u) * (1 - smooth(s / 3)) + (o.foldR - STEP - u) * nearP(pc, s); };
  const lean = (s) => { const d = 1e-3; if (s >= o.long - 1e-6) return { p: s, h: 0, ns: 1, nx: 0 }; const dh = (S.longHalf(Math.min(o.long, s + d)) - S.longHalf(s - d)) / (2 * d), l = Math.hypot(1, dh); return { p: s, h: S.longHalf(s), ns: -dh / l, nx: 1 / l }; };
  const half = { short: (s) => S.width(s) / 2, long: S.longHalf }, FLAT = 0.05;                                  // the inside is padded by no more than this
  const lines = { short: new Map(), long: new Map() }, line = (pc, s) => { let q = lines[pc].get(s); if (!q) lines[pc].set(s, q = E[pc](s)); return q; };
  const frames = { short: new Map(), long: new Map() };
  const frame = (pc, p) => {
    let f = frames[pc].get(p); if (f) return f;
    const along = (q, a, b) => [q.P[0] + q.N[0] * a + q.T[0] * b, q.P[1] + q.N[1] * a + q.T[1] * b];
    if (p >= 0 && p <= L[pc]) { const q = line(pc, p), e = thin(p); f = { O: along(q, top(pc, p), 0), n: q.N, c: mix(mix(PAD0, PAD, smooth((p - 1) / 9)), PAD1, e) * (1 - 0.6 * nearP(pc, p)), r: mix(RT, RT1, e), h: half[pc](p), s: p, nx: pc === 'long' && p > tip0 ? lean(p).nx : 1 }; } else {
      const w = p < 0 ? bar : nose, s0 = p < 0 ? 0 : S.uP, dir = p < 0 ? -1 : 1, d = p < 0 ? -p : p - S.uP;
      if (d <= w.len) {
        const a = w.angle(d), q = line(pc, s0), c = Math.cos(a), n = Math.sin(a), e = c > 0 ? w.up : w.down, k = smooth(a / Math.PI), g = unit([c / e, n / w.reach]), at0 = frame(pc, s0), k0 = Math.sin(a);
        f = { O: along(q, c * e, dir * n * w.reach), n: [q.N[0] * g[0] + q.T[0] * dir * g[1], q.N[1] * g[0] + q.T[1] * dir * g[1]], c: mix(at0.c, FLAT, k), r: mix(at0.r, RB, k), h: at0.h, s: s0, nx: 1, more: p < 0 ? [-q.T[0] * k0, -q.T[1] * k0] : null };
      } else { const s = s0 - dir * (d - w.len), q = line(pc, s); f = { O: along(q, -(under(pc, s) + STEP), 0), n: [-q.N[0], -q.N[1]], c: FLAT, r: RB, h: half[pc](s), s, nx: 1 }; }
    }
    frames[pc].set(p, f); return f;
  };
  /** How far the face lies under its middle at x: the padding falls to the row of stitches, which draws the leather down; the edge outside it is level. */
  const pad = (c, e) => c * (1 - Math.min(1, Math.max(0, (e - o.stitchIn) / 3.3))) ** 2.6;
  const crown = (f, x) => { const e = (f.h - Math.abs(x)) * f.nx; return pad(f.c, e) + (f.c > FLAT * 2 ? 0.13 * bell(e - o.stitchIn, 0.3) * smooth((f.s - 1.5) / 2) * (f.more ? 0 : 1) * (f.nx < 1 || f.s > S.uP ? 1 - smooth((f.s - tip0 + 2) / 2) : 1) : 0); };
  // the fold reaches further towards the edges, where the round case leaves room for it, always CLEAR of the case
  const reach = (() => {
    const q = line('short', 0), end = (x, y) => { let least = 9, low = 99; for (const a of range(0, Math.PI, 36)) { const c = Math.cos(a) * (Math.cos(a) > 0 ? bar.up : bar.down), n = Math.sin(a) * y, Y = q.P[0] + q.N[0] * c - q.T[0] * n, z = q.P[1] + q.N[1] * c - q.T[1] * n; low = Math.min(low, Y); if (z < D.girdleZ + 0.2) least = Math.min(least, Math.hypot(x, Y) - D.bodyR(Math.max(0, z))); } return least >= CLEAR && low >= END_Y; };
    const t = range(0, 9, 36).map((x) => { let y = bar.reach; while (y < 5 && end(x, y + 0.02)) y += 0.02; return y - bar.reach; });
    return (x) => { const k = Math.min(35.999, Math.abs(x) * 4), i = Math.floor(k); return mix(t[i], t[i + 1], k - i); };
  })();
  const outer = { pos: (pc, p, x, drop = 0) => { const f = frame(pc, p), d = crown(f, x) + drop, m = f.more ? reach(x) : 0; return [x, f.O[0] - f.n[0] * d + (m ? f.more[0] * m : 0), f.O[1] - f.n[1] * d + (m ? f.more[1] * m : 0)]; }, face: (pc, p) => frame(pc, p).n, lim: (pc) => (pc === 'short' ? [-bar.len - TURN, S.uP + nose.len + BACK_IN] : [-bar.len - TURN, o.long]) };
  const inner = { pos: (pc, s, x, drop = 0) => { const q = line(pc, s), d = under(pc, s) - FLAT * Math.min(1, Math.abs(x) / 8.2) ** 2.4 - drop; return [x, q.P[0] - q.N[0] * d, q.P[1] - q.N[1] * d]; }, face: (pc, s) => line(pc, s).N.map((v) => -v), lim: (pc) => [0, L[pc]] };
  /** The inside a stitch lies on: the turned-in leather near the bars, else the lining. */
  const inside = { pos: (pc, s, x, drop = 0) => inner.pos(pc, s, x, drop - (s < TURN || (pc === 'short' && s > S.uP - BACK_IN) ? STEP : 0)), face: inner.face };
  const normal = (sf, pc, p, x) => {
    const [a, b] = sf.lim(pc), A = sf.pos(pc, Math.min(b, p + 0.04), x), B = sf.pos(pc, Math.max(a, p - 0.04), x), C = sf.pos(pc, p, x + 0.02), G = sf.pos(pc, p, x - 0.02), u = A.map((v, i) => v - B[i]), w = C.map((v, i) => v - G[i]), f = sf.face(pc, p);
    const n = unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); return n[1] * f[0] + n[2] * f[1] < 0 ? n.map((v) => -v) : n;
  };

  // ---------------------------------------------------------------- where each bit of leather lies on its map
  const MAPS = { long: { w: 4 * ROWS, h: LONG_MM, cut: 47.9, from: outer.lim('long')[0] }, short: { w: 4 * ROWS, h: LONG_MM, from: outer.lim('short')[0] }, loops: { w: 54, h: 12.6 } };
  MAPS.short.cut = MAPS.short.from + 53; const LAP = 0.5;
  const uvOf = (pc, second, p, x, t) => { const m = MAPS[pc]; t[0] = (ROWS * (second ? 3 : 1) + x) / m.w; t[1] = (second ? p - m.cut + LAP : p - m.from + LAP) / m.h; };

  // NOT IN DIMS: how large the scales are, in mm across and along the strap. front (work/strapreal.jpg): rows 1.95 wide on the long piece; on the short one 2.8 beside the lug, each
  // splitting in two 5 to 7 from the bar, 1.7 after that; the rungs stand 0.93 apart on the 6 side and 0.76 to 0.85 on the 12 side as seen from the front, on leather that slopes 40
  // degrees: 1.0 to 1.15 along it. The first ones lie 2 to 3 from the bar. back: 2.7 to 3.0 by 1.5 on the turned-in ends. flat: 2.2 by 1.5 under the buckle
  const wide = (pc) => (p) => (pc === 'long' ? mix(2.7, 1.86, smooth((p + 7.5) / 4)) + 0.2 * smooth((p - 50) / 25) : mix(2.75, 1.66, smooth((p - 3) / 5)) + 0.4 * smooth((p - 66) / 8));
  const long = (p) => (p < -bar.len - 0.5 ? 1.5 : p < -0.6 ? 2.6 : mix(1.65, 0.96, smooth((p + 0.6) / 4)) + 0.24 * smooth((p - 60) / 20));
  const G = { long: scales(rng(8), MAPS.long.from - 1, o.long + 2, ROWS, wide('long'), long, 5.5), short: scales(rng(23), MAPS.short.from - 1, S.uP + nose.len + BACK_IN + 1, ROWS, wide('short'), long, 6) };

  // ---------------------------------------------------------------- stations along each piece; at the tip they lean with the outline
  const straight = (pc, p) => ({ p, h: frame(pc, p).h, ns: 0, nx: 1 });
  const upTo = (a, b, step) => range(a, b, Math.max(1, Math.round((b - a) / step))).slice(1);
  const holeRun = [];
  S.holeS.forEach((h, i) => { const p = holeRun[holeRun.length - 1]; if (i) holeRun.push(...(p < MAPS.long.cut && h > MAPS.long.cut ? [...upTo(p, MAPS.long.cut, 1.5), ...upTo(MAPS.long.cut, h - CELL, 1.5)] : upTo(p, h - CELL, 1.4))); else holeRun.push(h - CELL); holeRun.push(...range(h - CELL, h + CELL, SIDE).slice(1)); });
  const tail = range(0, 1, 34).slice(1).map((t) => tip0 + o.tip * (1 - (1 - t) ** 2.1));
  const wrap = (w, from, dir) => range(0, w.len, 18).map((d) => from + dir * d);
  const st = {
    long: [...range(-bar.len - TURN, -bar.len, 5).slice(0, -1), ...wrap(bar, 0, -1).reverse(), ...upTo(0, 3, 0.5), ...upTo(3, S.holeS[0] - CELL, 1.1), ...holeRun.slice(1), ...upTo(holeRun[holeRun.length - 1], tip0, 1), ...tail].map((p) => (p > tip0 ? lean(p) : straight('long', p))),
    short: [...range(-bar.len - TURN, -bar.len, 5).slice(0, -1), ...wrap(bar, 0, -1).reverse(), ...upTo(0, 3, 0.5), ...upTo(3, MAPS.short.cut, 1.1), ...upTo(MAPS.short.cut, S.uP - 4.5, 1.1), ...upTo(S.uP - 4.5, S.uP - o.slotBack, 0.6), ...range(0, 1, 9).slice(1).map((t) => S.uP - o.slotBack + o.slotBack * t * t), ...wrap(nose, S.uP, 1).slice(1), ...range(0, 1, 9).slice(1).map((t) => S.uP + nose.len + o.slotBack * (1 - (1 - t) ** 2)), ...upTo(S.uP + nose.len + o.slotBack, S.uP + nose.len + BACK_IN, 1.2)].map((p) => straight('short', p)),
  };
  /** Half the tang's slot at p of the short piece: cut through the fold, round at both ends. */
  const slot = (p) => { const d = Math.min(p - S.uP + o.slotBack, S.uP + nose.len + o.slotBack - p); return d <= 0 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot ** 2 - (o.slot - d) ** 2); };
  const strip = (h) => Math.min(CELL, 0.3 * h);

  /** One side of a face between stations a and b, from x0(station) out to where the edge's rounding begins, and with `corner` round it. */
  const panel = (list, sf, pc, T, a, b, sign, x0, corner, uv) => {
    if (b <= a) return; const NF = sf === outer ? 34 : 11, NC = corner ? 6 : 0, nj = NF + NC, cr = (q) => corner ? frame(pc, q.p).r : RB;
    const spot = (i, j) => { const q = T[a + i], r = cr(q), p1 = q.p - q.ns * r, xi = Math.max(0, q.h - q.nx * r); if (j < NF) { const f = j / (NF - 1); return [p1, mix(Math.min(x0(q), xi * 0.9), xi, f), 0, 0, p1, 0]; } const w = 90 * DEG * (j - NF + 1) / NC, n = r * Math.sin(w); return [p1 + q.ns * n, xi + q.nx * n, r * (1 - Math.cos(w)), w, p1 + q.ns * r * w, xi + q.nx * r * w]; };
    const f = sf.face(pc, T[(a + b) >> 1].p), g = sheet(b - a + 1, nj, (i, j, out) => { const [p, x, d, w] = spot(i, j), v = sf.pos(pc, p, sign * x, d + (sf === outer ? groove(G[pc], p, sign * x) * Math.cos(w) : 0)); out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; }, (i, j, t) => { const [p, x, , w, tp, tx] = spot(i, j); uv(w ? tp : p, sign * (w ? tx : x), t); }, [0, f[0], f[1]]);
    for (let i = 0; i <= b - a; i++) for (let j = 0; j < nj; j++) {
      const [p, x, , w] = spot(i, j), q = T[a + i]; let n = normal(sf, pc, p, sign * x);
      if (w) { const e = line(pc, frame(pc, p).s), c = Math.cos(w), s = Math.sin(w); n = unit([n[0] * c + sign * q.nx * s, n[1] * c + e.T[0] * q.ns * s, n[2] * c + e.T[1] * q.ns * s]); }
      g.attributes.normal.setXYZ(i * nj + j, ...n);
    }
    list.push(g);
  };
  /** The long piece's middle strip between stations a and b, cut round every hole. */
  const middle = (list, sf, T, a, b, uv) => {
    const flat = (i0, i1) => { if (i1 <= i0) return; const f = sf.face('long', T[(i0 + i1) >> 1].p), n = SIDE + 1, at = (i, j) => [T[i0 + i].p - T[i0 + i].ns * (sf === outer ? frame('long', T[i0 + i].p).r : RB), strip(T[i0 + i].h) * (2 * j / SIDE - 1)], x = (i, j) => { const [p, v] = at(i, j), q = T[i0 + i], xi = Math.max(0, q.h - q.nx * (sf === outer ? frame('long', q.p).r : RB)); return [p, Math.sign(v) * Math.min(Math.abs(v), xi * 0.9 * Math.abs(2 * j / SIDE - 1))]; };
      const g = sheet(i1 - i0 + 1, n, (i, j, out) => { const [p, y] = x(i, j), v = sf.pos('long', p, y, sf === outer ? groove(G.long, p, y) : 0); out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; }, (i, j, t) => uv(...x(i, j), t), [0, ...f]);
      for (let i = 0; i <= i1 - i0; i++) for (let j = 0; j < n; j++) g.attributes.normal.setXYZ(i * n + j, ...normal(sf, 'long', ...x(i, j)));
      list.push(g); };
    let i0 = a;
    for (const h of S.holeS) {
      const i = T.findIndex((q) => Math.abs(q.p - (h - CELL)) < 1e-6); if (i < a || i + SIDE > b) continue;
      flat(i0, i); i0 = i + SIDE;
      const ring = [[1, 0], [0.5, 0], [0, 0, 0.3], [0, 0.02, 0.16], [0, 0.07, 0.05], [0, 0.17, 0]];              // [share of the way out to the square, how far pressed in, distance from the lip]
      const spot = (k, [e, , w = 0]) => { const m = k % (4 * SIDE), side = Math.floor(m / SIDE), t = (m % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][side], c = CELL * e + (o.holeR + w) * (1 - e) / Math.hypot(u, v); return [h + u * c, v * c]; };
      const f = sf.face('long', h), n = ring.length, g = sheet(4 * SIDE + 1, n, (k, j, out) => { const [p, y] = spot(k, ring[j]), v = sf.pos('long', p, y, ring[j][1] + (sf === outer ? groove(G.long, p, y) * ring[j][0] : 0)); out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; }, (k, j, t) => uv(...spot(k, ring[j]), t), [0, ...f]);
      for (let k = 0; k <= 4 * SIDE; k++) for (let j = 0; j < 3; j++) g.attributes.normal.setXYZ(k * n + j, ...normal(sf, 'long', ...spot(k, ring[j])));
      list.push(g);
    }
    flat(i0, b);
  };

  // ---------------------------------------------------------------- the two pieces
  const TILE = 9, linUV = (p, x, t) => { t[0] = p / TILE; t[1] = x / TILE; };
  for (const pc of ['short', 'long']) {
    const T = st[pc], cut = T.findIndex((q) => Math.abs(q.p - MAPS[pc].cut) < 1e-6), from = pc === 'short' ? slot : null, x0 = pc === 'short' ? (q) => from(q.p) : (q) => strip(q.h);
    if (cut < 0) report.warnings.push(`strap: no station at the ${pc} map's cut`);
    const two = [[0, cut, false], [cut, T.length - 1, true]];
    for (const [a, b, second] of two) { const uv = (p, x, t) => uvOf(pc, second, p, x, t); for (const e of [1, -1]) panel(leather[pc], outer, pc, T, a, b, e, x0, true, uv); if (pc === 'long') middle(leather.long, outer, T, a, b, uv); }
    // the lining, from the turned-in leather on
    const end = pc === 'short' ? S.uP - BACK_IN : o.long, K = [straight(pc, TURN), ...T.filter((q) => q.p > TURN + 0.2 && q.p < end - (pc === 'short' ? 0.2 : -1))]; if (pc === 'short') K.push(straight(pc, end));
    for (const e of [1, -1]) panel(lining, inner, pc, K, 0, K.length - 1, e, pc === 'short' ? () => 0 : x0, false, linUV);
    if (pc === 'long') middle(lining, inner, K, 0, K.length - 1, linUV);
    // the painted edge: the wall with the seam between its layers, and the lining's corner
    const O = T.filter((q) => q.p >= 0 && q.p <= L[pc]), prof = [[0, 0], [0.3, 0.012], [0.5, 0], [0.54, 0.045], [0.58, 0], [0.8, 0.012], [1, 0]], put = (out, v) => { out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; };
    for (const e of [1, -1]) {
      edge.push(sheet(O.length, prof.length, (i, j, out) => { const q = O[i], [t, d] = prof[j], x = e * Math.max(0, q.h - q.nx * d), p = q.p - q.ns * d, a = outer.pos(pc, p, x, frame(pc, q.p).r - 0.01), b = inside.pos(pc, p, x, RB - 0.01); put(out, a.map((v, k) => mix(v, b[k], t))); }, null, [e, 0, 0]));
      edge.push(sheet(K.length, 6, (i, j, out) => { const q = K[i], w = j * 18 * DEG, d = RB * (1 - Math.cos(w)); put(out, inner.pos(pc, q.p - q.ns * d, e * Math.max(0.002, q.h - q.nx * d), RB * (1 - Math.sin(w)))); }, null, [e * 0.7, ...inner.face(pc, K[K.length >> 1].p).map((v) => v * 0.7)]));
      for (const [w, p0, dir] of [[bar, 0, -1], ...(pc === 'short' ? [[nose, S.uP, 1]] : [])]) { const ps = wrap(w, p0, dir), c = line(pc, p0).P; edge.push(sheet(ps.length, 3, (i, j, out) => { const f = frame(pc, ps[i]), v = outer.pos(pc, ps[i], e * f.h, f.r - 0.01), k = [1, 0.5, 0.03][j]; put(out, [v[0], mix(c[0], v[1], k), mix(c[1], v[2], k)]); }, null, [e, 0, 0])); }
      if (pc === 'short') { const ps = T.filter((q) => slot(q.p) > 0 || Math.abs(q.p - S.uP + o.slotBack) < 1e-6).map((q) => q.p); dark.push(sheet(ps.length, 3, (i, j, out) => { const f = frame(pc, ps[i]), c = line(pc, f.s).P, v = outer.pos(pc, ps[i], e * slot(ps[i]), 0.02), k = [1, 0.5, 0.03][j]; put(out, [v[0], mix(c[0], v[1], k), mix(c[1], v[2], k)]); }, null, [-e, 0, 0])); }
    }
    // the cut end of the turned-in leather, and the walls of the holes
    for (const [s, k] of [[TURN, 1], ...(pc === 'short' ? [[S.uP - BACK_IN, -1]] : [])]) { const q = line(pc, s), h = half[pc](s) - RB; edge.push(sheet(13, 2, (i, j, out) => { const x = h * (i / 6 - 1); put(out, inner.pos(pc, s, x, j ? 0.05 : -STEP)); }, null, [0, q.T[0] * k, q.T[1] * k])); }
    if (pc === 'long') for (const h of S.holeS) if (Math.abs(S.sP - h) < 2.5) { const f = outer.face(pc, h); dark.push(sheet(2, 25, (i, j, out) => { const a = TAU * j / 24; put(out, inner.pos(pc, h + i * Math.cos(a), i * Math.sin(a), 0.1)); }, null, [0, f[0], f[1]])); }        // flat: over the fold no steel shows through the hole
    if (pc === 'long') for (const h of S.holeS) dark.push(sheet(33, 2, (i, j, out) => { const a = TAU * i / 32, s = h + o.holeR * Math.cos(a), x = o.holeR * Math.sin(a); put(out, j ? outer.pos(pc, s, x, 0.16) : inner.pos(pc, s, x, 0.16)); }, null, [-1, 0, 0]));
  }
  for (const g of dark) { const u = g.attributes.uv; u.array.fill(0); }

  // ---------------------------------------------------------------- the stitches, black outside and tan inside, each from hole to hole
  const spots = { short: [], long: [] }, black = new THREE.Color(F.COL.thread), tan = new THREE.Color(F.COL.threadIn), r1 = rng(1965);
  const place = (pc, s, x, ...rest) => spots[pc].push([s, x, ...rest]);
  const sew = (pc, path, even, faces, seen = () => true) => {
    const run = [0]; path.forEach((q, i) => { if (i) run.push(run[i - 1] + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1])); });
    const total = run[run.length - 1], n = even ? 2 * Math.round(total / o.stitch / 2) : Math.round(total / o.stitch), point = (d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const t = (d - run[i - 1]) / (run[i] - run[i - 1]); return path[i - 1].map((v, k) => mix(v, path[i][k], t)); };
    const one = (a, b, face) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], out = face > 0, sf = out ? outer : inside, R = out ? 0.24 : 0.165, NI = 9, NJ = 6, w = (r1() - 0.5) * 0.06, f = sf.face(pc, a[0]);
      const g = sheet(NI, NJ, (i, j, v) => {
        const t = 0.5 - 0.5 * Math.cos(Math.PI * i / (NI - 1)), th = Math.PI * (j / (NJ - 1) * 1.24 - 0.12), full = Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.24, y = (out ? 0.13 : 0.1) * (1 - 2 * t) + w + R * full * Math.cos(th), g0 = (out ? 0.1 : 0.05) + (out ? 0.8 : 0.9) * t;
        const up = (out ? -0.27 : -0.1) + (out ? 0.13 : 0.08) * Math.sin(Math.PI * t) ** 0.4 + R * 0.95 * full * Math.sin(th), p = sf.pos(pc, a[0] + d[0] * l * g0 + e[0] * y, a[1] + d[1] * l * g0 + e[1] * y, -up); v[0] = p[0]; v[1] = p[1]; v[2] = p[2];
      }, (i, j, t) => { t[0] = l * i / (NI - 1) / 0.85; t[1] = j / (NJ - 1); }, [0, f[0], f[1]]);
      const c = out ? black : tan, col = new Float32Array(NI * NJ * 3); for (let k = 0; k < NI * NJ; k++) { const m = 0.8 + 0.2 * Math.sin(Math.PI * (k % NJ) / (NJ - 1)); col[k * 3] = c.r * m; col[k * 3 + 1] = c.g * m; col[k * 3 + 2] = c.b * m; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); thread.push(g);
    };
    for (let k = 0; k <= n; k++) {
      const a = point(total * k / n), b = point(Math.min(total, total * k / n + 0.1)), c = point(Math.max(0, total * k / n - 0.1)), way = Math.atan2(b[1] - c[1], b[0] - c[0]), far = 0.8 + 0.4 * r1();
      if (faces.includes(1)) { place(pc, ...a, 0.5, 0.36, way + 0.3, 0.14 * far, 0.85); place(pc, ...a, 0.5, 1.15, way + 0.4 * (r1() - 0.5), 0.035 * far, 0); }
      const q = line(pc, a[0]), v = inside.pos(pc, a[0], a[1], -0.012), f = inside.face(pc, a[0]);                                  // the hole on the inside
      dark.push(sheet(2, 9, (i, j, t) => { const w = TAU * j / 8, y = i * 0.17 * Math.cos(w), x = i * 0.12 * Math.sin(w); t[0] = v[0] + x; t[1] = v[1] + q.T[0] * y; t[2] = v[2] + q.T[1] * y; }, null, [0, f[0], f[1]]));
      if (k < n) for (const face of faces) if (face < 0 || seen(a, b2(k))) one(a, b2(k), face);
    }
    function b2(k) { return point(total * (k + 1) / n); }
    if (faces.includes(1)) for (const d of range(0, total, Math.ceil(total / 0.3))) {       // the leather along the row is dragged down, dark and rough
      const [s, x] = point(d), out = d < 0.1 || d > total - 0.1 ? 0 : 1; place(pc, s, x, 0.5, 0.5, 0, 0.03, 0.3 * out);
      for (let k = 0; k < 2; k++) place(pc, s + (r1() - 0.5) * 0.4, x + (r1() - 0.5) * 0.75, 0.13 + 0.16 * r1(), 0.09 + 0.1 * r1(), Math.PI * r1(), (r1() - 0.35) * 0.07 * out, 0.35 * r1() * out);
    }
  };
  const covered = 2 * S.half - o.long + 11;                        // from here on the long piece hides the short piece's rows
  for (const e of [1, -1]) sew('short', range(ROW0, S.uP - 0.9, 60).map((s) => [s, e * (half.short(s) - o.stitchIn)]), false, [1, -1], (a, b) => b[0] < covered);
  { const s = S.uP - o.crossAt, h = half.short(s) - o.stitchIn; sew('short', range(-h, h, 8).map((x) => [s, x]), false, [-1]); }
  const row = [...range(ROW0, tip0, 60).map(straight.bind(null, 'long')), ...tail.map(lean)].map((q) => [q.p - q.ns * o.stitchIn, q.h - q.nx * o.stitchIn]).filter((q, i) => i < 61 || (q[1] > 0.35 && q[0] < o.long - APEX));
  row.push([o.long - APEX, 0]); sew('long', [...row, ...row.slice(0, -1).reverse().map(([s, x]) => [s, -x])], true, [1, -1]);
  for (const h of S.holeS) place('long', h, 0, 1.35, 1.35, 0, 0.05, 0.1);                                                                    // the punch drew the leather in
  { const h = S.holeS[o.inUse]; place('long', h + 0.5, 0, 1.7, 1.3, 0, 0.06, 0.25); }

  // ---------------------------------------------------------------- the loops: the first sewn into the short piece, the second free on it
  const loopY = [0, 6.3], rims = [];
  o.loops.forEach((back, nth) => {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, fl = frame('long', s), h = Math.max(fl.h, half.short(u)), air = 0.06, X = h + air, hi = S.lift(s) + top('long', s) + air, R = fl.r + 0.35, w = o.loopW / 2, bev = 0.34, fixed = nth === 0;
    const low = fixed ? -0.1 : -(under('short', u) + (back < BACK_IN + w ? STEP : 0)) - air, thinner = fixed ? 0.6 : 0.8, path = [], put = (x, y, nx, ny) => path.push([x, y, nx, ny]);
    const fall = (x) => pad(fl.c, h - Math.abs(x)) * 0.8, xi = X - R, dome = (x) => { const d = (fall(x + 0.05) - fall(x - 0.05)) / 0.1, l = Math.hypot(1, d); return [d / l, 1 / l]; }, r2 = 0.45, a0 = Math.atan2(...dome(xi));
    const round = (e) => range(a0, Math.PI / 2, 8).map((a) => [e * (xi + R * Math.sin(a)), hi - fall(xi) - R * Math.cos(a0) + R * Math.cos(a), e * Math.sin(a), Math.cos(a)]), foot = (e) => range(0, 90, 5).map((a) => [e * (X - r2 + r2 * Math.cos(a * DEG)), low + r2 - r2 * Math.sin(a * DEG), e * Math.cos(a * DEG), -Math.sin(a * DEG)]);
    for (const x of range(0, X - r2, 4).slice(0, -1)) put(x, low, 0, -1);
    path.push(...foot(1).reverse(), ...round(1).reverse()); for (const x of range(xi, -xi, 16).slice(1, -1)) put(x, hi - fall(x), ...dome(x)); path.push(...round(-1), ...foot(-1)); for (const x of range(-X + r2, 0, 4).slice(1)) put(x, low, 0, -1);
    const n = path.length, run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) + o.loopT * Math.hypot(p[2] - path[i - 1][2], p[3] - path[i - 1][3])); });
    const pos = (i, a, t, out) => { const p = path[i], d = t * mix(1, thinner / o.loopT, smooth(-p[3])), y = p[1] + p[3] * d; out[0] = p[0] + p[2] * d; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const up = [0, q.N[0], q.N[1]], T = o.loopT, cols = [...range(90, 0, 4).map((a) => [-(w - bev) - bev * Math.sin(a * DEG), T - bev + bev * Math.cos(a * DEG), -(w - bev) - bev * a * DEG]), ...range(-(w - bev), w - bev, 6).slice(1, -1).map((a) => [a, T, a]), ...range(0, 90, 4).map((a) => [w - bev + bev * Math.sin(a * DEG), T - bev + bev * Math.cos(a * DEG), w - bev + bev * a * DEG])];
    const mid = run[n - 1] / 2, mw = MAPS.loops.w, mh = MAPS.loops.h;
    leather.loops.push(sheet(n, cols.length, (i, j, out) => pos(i, cols[j][0], cols[j][1], out), (i, j, t) => { t[0] = (mw / 2 + run[i] - mid) / mw; t[1] = (loopY[nth] + 3.15 + cols[j][2]) / mh; }, up));
    rims.push(sheet(n, 2, (i, j, out) => pos(i, (w - 0.1) * (2 * j - 1), 0, out), null, up.map((v) => -v)));
    for (const k of [1, -1]) rims.push(sheet(n, 4, (i, j, out) => { const [a, t] = [[w - 0.1, 0], [w, 0.1], [w - 0.015, (T - bev) * 0.55], [w, T - bev + 0.01]][j]; pos(i, k * a, t, out); }, null, [0, q.T[0] * k, q.T[1] * k]));
  });

  // ---------------------------------------------------------------- the quick-release bar's knob, standing in a small slot on the inside of each piece
  for (const pc of ['short', 'long']) {
    const s = o.release, x = 5.2, c = inside.pos(pc, s, x), f = inside.face(pc, s), A = new THREE.Vector3(1, 0, 0), C = new THREE.Vector3(0, f[0], f[1]), m = new THREE.Matrix4().makeBasis(A, C.clone().cross(A), C).setPosition(...c);       // [E] how far to the side it stands
    knob.push(lathe([[[0.42, -0.3], [0.42, 0.35], [0.5, 0.5], [0.68, 0.6], [0.74, 0.72], [0.74, 0.95], [0.67, 1.1], [0.5, 1.2], [0.25, 1.25], [0.001, 1.26]]], { segs: 28 }).applyMatrix4(m));
    dark.push(sheet(2, 25, (i, j, t) => { const w = TAU * j / 24, a = i * 1.5 * Math.cos(w), b = i * 0.72 * Math.sin(w); const v = inside.pos(pc, s + b, x + a, -0.012); t[0] = v[0]; t[1] = v[1]; t[2] = v[2]; }, null, [0, f[0], f[1]]));
  }

  // ---------------------------------------------------------------- the maps
  const began = performance.now(), most = Math.min(4096, renderer.capabilities.maxTextureSize), px = Math.min(44, most / LONG_MM), r = rng(47900);
  const piece = (pc, end) => { const m = MAPS[pc]; return [{ x0: ROWS, y0: 0, half: ROWS, p0: m.from - LAP, p1: m.cut + LAP, scales: G[pc], spots: spots[pc] }, { x0: 3 * ROWS, y0: 0, half: ROWS, p0: m.cut - LAP, p1: Math.min(end + 0.9, m.cut - LAP + LONG_MM), scales: G[pc], spots: spots[pc] }]; };
  const maps = {
    long: relief(r, MAPS.long.w, MAPS.long.h, px, piece('long', o.long), M.maxAniso), short: relief(r, MAPS.short.w, MAPS.short.h, px, piece('short', S.uP + nose.len + BACK_IN), M.maxAniso),
    loops: relief(r, MAPS.loops.w, MAPS.loops.h, Math.min(px, most / MAPS.loops.w), loopY.map((y, i) => ({ x0: 27, y0: y, half: 27, p0: -3.15, p1: 3.12, scales: scales(rng(31 + 7 * i), -12, 4.5, 27, () => 1.9, () => 1.05, 3) })), M.maxAniso),
  };
  // the lining's fine nap and pores
  const nap = 384, hgt = new Float32Array(nap * nap); for (const [cells, a] of [[48, 0.006], [96, 0.005], [16, 0.006]]) { const v = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1); for (let y = 0; y < nap; y++) for (let x = 0; x < nap; x++) { const u = x / nap * cells, t = y / nap * cells, i = Math.floor(u), j = Math.floor(t), f = smooth(u - i), g = smooth(t - j); hgt[y * nap + x] += a * mix(mix(v[j * cells + i], v[j * cells + (i + 1) % cells], f), mix(v[((j + 1) % cells) * cells + i], v[((j + 1) % cells) * cells + (i + 1) % cells], f), g); } }
  const bumps = (w, hs, k, grey) => { const n = new Uint8Array(w * w * 4), c = new Uint8Array(w * w * 4); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const e = (y * w + x) * 4, a = -(hs[y * w + (x + 1) % w] - hs[y * w + (x + w - 1) % w]) * k, b = -(hs[((y + 1) % w) * w + x] - hs[((y + w - 1) % w) * w + x]) * k, l = Math.hypot(a, b, 1); n[e] = 127.5 + 127 * a / l; n[e + 1] = 127.5 + 127 * b / l; n[e + 2] = 127.5 + 127 / l; n[e + 3] = c[e + 3] = 255; c[e] = c[e + 1] = c[e + 2] = 255 * grey(hs[y * w + x]); } return { normalMap: keep(raw(n, w, w, M.maxAniso, { wrap: true })), map: keep(raw(c, w, w, M.maxAniso, { wrap: true, srgb: true })) }; };
  const napMaps = bumps(nap, hgt, nap / TILE / 2, (h) => Math.min(1, 0.95 + h * 4));
  const twist = Float32Array.from({ length: 48 * 48 }, (_, i) => Math.abs(Math.sin(Math.PI * ((i % 48) * 2 + Math.floor(i / 48)) / 48))), twistMaps = bumps(48, twist.map((v) => v * 0.09), 24, (h) => 0.6 + 0.4 * (h / 0.09));
  const paintMs = Math.round(performance.now() - began);

  // ---------------------------------------------------------------- the words pressed into the lining, on a small sheet of their own
  const ST = { w: 20, rows: [[4, WORD], [2.6, WORDS]], px: 50 }, sh = ST.rows[0][0] + ST.rows[1][0], cw = ST.w * ST.px, ch = Math.round(sh * ST.px), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const x2 = cv.getContext('2d', { willReadFrequently: true }); x2.fillStyle = '#000'; x2.fillRect(0, 0, cw, ch); x2.fillStyle = '#fff'; x2.filter = 'blur(2px)';
  x2.setTransform(ST.px, 0, 0, -ST.px, cw / 2, 2 * ST.px); timex(x2, WORD.cap, { weight: 0.15, width: WORD.w }); x2.setTransform(ST.px, 0, 0, -ST.px, cw / 2, (4 + 1.3) * ST.px); plain(x2, LINING.short, WORDS.cap, { weight: 0.17, fit: WORDS.w });
  const ink = x2.getImageData(0, 0, cw, ch).data, sc = new Uint8Array(cw * ch * 4), sn = new Uint8Array(cw * ch * 4), val = (i, j) => ink[(Math.min(ch - 1, Math.max(0, j)) * cw + Math.min(cw - 1, Math.max(0, i))) * 4] / 255;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const e = ((ch - 1 - j) * cw + i) * 4, a = (val(i + 1, j) - val(i - 1, j)) * 1.9, b = (val(i, j - 1) - val(i, j + 1)) * 1.9, l = Math.hypot(a, b, 1), v = val(i, j); sc[e] = sc[e + 1] = sc[e + 2] = 255; sc[e + 3] = Math.min(255, 235 * smooth(v * 1.25)); sn[e] = 127.5 + 127 * a / l; sn[e + 1] = 127.5 + 127 * b / l; sn[e + 2] = 127.5 + 127 / l; sn[e + 3] = 255; }
  const stamp = {};
  for (const [pc, k, mid, y0, hh] of [['long', 1, WORD.from + WORD.w / 2, 1 - 2 / sh, 2], ['short', -1, WORDS.from + WORDS.w / 2, 1.3 / sh, 1.3]]) {       // back: both read from 12 towards 6, their tops towards 9
    const f = inner.face(pc, mid); stamp[pc] = [sheet(33, 9, (i, j, t) => { const v = inner.pos(pc, mid + k * ST.w / 2 * (i / 16 - 1), -hh * 0.97 * (j / 4 - 1), -0.015); t[0] = v[0]; t[1] = v[1]; t[2] = v[2]; }, (i, j, t) => { t[0] = i / 32; t[1] = y0 + hh * 0.97 / sh * (j / 4 - 1); }, [0, f[0], f[1]])];
  }

  // ---------------------------------------------------------------- materials
  /** Glossy leather whose relief, shade and lost detail come from its map (see relief()). */
  const hide = (map) => {
    const m = keep(new THREE.MeshPhysicalMaterial({ color: F.COL.leather, normalMap: keep(map), metalness: 0, roughness: 0.36, specularIntensity: 1, clearcoat: 0.5, clearcoatRoughness: 0.2 }));
    m.onBeforeCompile = (s) => {
      fade(s);
      const swap = (name, text) => { s.fragmentShader = s.fragmentShader.replace(`#include <${name}>`, text); };
      swap('color_fragment', '#include <color_fragment>\nvec4 hide = texture2D( normalMap, vNormalMapUv );\nvec2 leant = ( hide.xy - 0.5 ) * 3.0;\nfloat lost = max( 0.0, hide.w * 2.0 - dot( leant, leant ) - 0.012 );\ndiffuseColor.rgb *= mix( 0.35, 1.0, hide.z );');
      swap('normal_fragment_maps', 'normal = normalize( normal + normalize( tbn[0] ) * leant.x + normalize( tbn[1] ) * leant.y );');
      swap('clearcoat_normal_fragment_begin', 'vec3 clearcoatNormal = normal;');
      swap('roughnessmap_fragment', '#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.8, roughnessFactor, hide.z );');
      swap('lights_physical_fragment', '#include <lights_physical_fragment>\nmaterial.roughness = min( 1.0, sqrt( sqrt( pow4( material.roughness ) + lost ) ) );\nmaterial.clearcoatRoughness = min( 1.0, sqrt( sqrt( pow4( material.clearcoatRoughness ) + lost ) ) );\nmaterial.clearcoat *= hide.z;');
      swap('opaque_fragment', `outgoingLight *= mix( 0.22, 1.0, hide.z );\n${scattered('hide.z')}`);
    };
    m.customProgramCacheKey = () => 'marlin lizard 2'; return fading(m);
  };
  const inRoom = (m, studio, box, key) => { m.onBeforeCompile = (p) => { fade(p); p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', scattered('1.0', studio, box)); }; m.customProgramCacheKey = () => `marlin ${key} 2`; return keep(fading(m)); };
  add(leather.long, hide(maps.long), 'strap-long'); add(leather.short, hide(maps.short), 'strap-short'); add(leather.loops, hide(maps.loops), 'strap-loops');
  add(lining, inRoom(new THREE.MeshPhysicalMaterial({ color: TAN, ...napMaps, metalness: 0, roughness: 0.8, specularIntensity: 0.4 }), 0.16, 0.18, 'lining'), 'strap-lining');
  const cut = add(edge, inRoom(new THREE.MeshPhysicalMaterial({ color: F.COL.strapEdge, metalness: 0, roughness: 0.62, specularIntensity: 0.32 }), 0.3, 0.36, 'edge'), 'strap-edges');
  add(rims, cut.material, 'strap-loops, edges');       // named after the loops: the wrist view slides the strap through them by these names
  add(dark, keep(new THREE.MeshStandardMaterial({ color: 0x0b0a0a, metalness: 0, roughness: 0.85, side: THREE.DoubleSide })), 'strap-holes', false);
  add(thread, inRoom(new THREE.MeshPhysicalMaterial({ vertexColors: true, ...twistMaps, metalness: 0, roughness: 0.65, specularIntensity: 0.6 }), 0.3, 0.36, 'thread'), 'strap-stitches', false);
  const pressed = inRoom(new THREE.MeshStandardMaterial({ color: STAMP, map: keep(raw(sc, cw, ch, M.maxAniso, { srgb: true })), normalMap: keep(raw(sn, cw, ch, M.maxAniso)), metalness: 0, roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0.16, 0.18, 'stamp');
  for (const pc of ['long', 'short']) add(stamp[pc], pressed, `strap-${pc}, stamp`, false).renderOrder = 2;       // each named after its half: the wrist view slides the 6 o'clock half, and its word must go with it
  add(knob, F.steel, 'strap-release');

  let triangles = 0; group.traverse((m) => { if (!m.isMesh) return; triangles += m.geometry.index.count / 3; const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { report.warnings.push(`strap: ${m.name} has a point that is no number`); break; } });
  report.strap = { ...S.summary, triangles, paintMs, mapPx: +px.toFixed(1), rows: G.long.steps[160].rows.length };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
