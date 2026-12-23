// The brown leather strap of the steel and gold watch (79363N-0002 and -0008): nap leather with cream stitches, the shaped pad the watch lies
// on, a strip across each end of the pad that the strap runs under, two keepers, a pointed tail, and Tudor's shared folding clasp.
//
// The loop, the lap and the clasp's place come from families/tudor/hybrid-line.js, whose long piece starts at 12 o'clock. Here it is the
// other way about: Tudor's upright picture has the keepers 36 mm from the bar at 12, so the short piece with the clasp hangs there and the
// tail comes from 6. Everything is therefore built in that file's axes and turned half round the dial's axis at the end.
//
// Wrist view: 'strap 12, ...' and 'strap 6, ...' are the two halves, each with its end of the pad. The middle of the pad, 'pad, ...', never
// moves: it counts as the case back, for it is what lies on the wrist.
//
// [R] 79363n-0002_upright-ob.png at 18.42 px a mm, set by the 22 mm between the lugs; 79363n-0002_band-c.png at 28.4. The case there is 47.4
// from lug tip to lug tip, ours 50, so all that lies beyond the lugs is 1.3 further out here. The nap's contrast is set by eye against the front, where Tudor's leather is an even 50 39 34.
// [E] estimate: every thickness, and the pad's inside.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { DEG } from '../../kit/loop.js';
import { foldingClasp } from '../../families/tudor/folding-clasp.js';
import hybrid from '../../families/tudor/hybrid-line.js';
import { BACK } from './back.js';
import { D, lugTop, lugUnder } from './dims.js';

const FIGURES = {
  segments: 73, head: 14, heading0: -46 * DEG, bar: [22.5, 0.95], barR: 0.9, reach: 2.05,
  widths: [[0, 21.7], [8, 21.5], [15, 20.8], [24, 20.1], [36, 19.0], [48, 18.1], [60, 17.7], [200, 17.7]],     // [R]
  thickBar: 3.2, thickLug: 3.0, thickEnd: 2.3, padRise: 5, padFlat: 6, padEnd: 30, crown: [0.12, 0.08],         // [E]
  clasp: 64,                              // [R] keepers 36.5 from the bar, and 27.6 more to the lettered bar's lower edge
  tip: 37, tail: 18,                      // [R] the pointed tail
  keepers: [[14.6, 20.7], [21.6, 27.6]], keeperHalf: 10.45, keeperT: 1.4,      // [R] places and width
  holes: [-11.4, -18.05, -24.7, -31.35], holeR: 0.68,                          // [R] 6.65 apart
};
export const PAD = {
  half: [[0, 22.8], [3, 22.6], [6, 21.95], [9, 21.0], [12.4, 20.0], [15.5, 19.05], [18.6, 18.1], [21.7, 17.2], [24.8, 16.2], [28, 15.2], [30.6, 14.65], [33, 14.55], [40, 14.5]],   // [R] half its width at v from the middle
  end: 38.3, corner: 1.2,                 // [R]
  air: 0.06, thick: 2.0,                  // [E] two leathers, a felt between: 2 mm
  flat: 16.5, meets: 5.5,                 // it is flat under the back out to `flat`, and lies against the strap from `meets` mm past the bar
  split: 21.5,                            // the wrist view moves what is beyond this
  strip: [31.7, 38.3], stripT: 1.1,       // [R] from, to; [E] thickness
  cross: [33.4, 36.3],                    // [R] the double stitches at each end of a strip
};
const STITCH = { pitch: 3.35, len: 2.75, r: 0.27, inset: 2.0, from: 5.6, padInset: 1.8 };   // [R] band picture
const PX = 768, TILE = 24, ROUND = 0.45;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const table = (T) => (x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; return mix(T[i][1], T[i + 1][1], clamp((x - T[i][0]) / (T[i + 1][0] - T[i][0]))); };

const size = {
  D: { lugGap: D.lugGap, wallR: 20.3, backR: D.backR, backEdgeR: BACK.plateauR + 0.1, backZ: D.backZ }, lugTop, lugUnder,
  own: (part, name, value) => ({ ...value, ...FIGURES }),
};

/** The strap's line with the pad laid along it. Pure maths. */
export function solveBund(o) {
  const line = hybrid(size), L = line.solveHybrid({ ...line.HYBRID, ...o }), P = PAD, failures = [...L.failures];
  // the pad's upper face on one side: flat, then bending down till it lies under the strap
  const under = (u) => L.at(u, -L.o.down - P.air), z0 = D.backZ - P.air, a = [P.flat, z0], b = under(P.meets), c = under(P.meets + 0.1);
  const l = Math.hypot(c[0] - b[0], c[1] - b[1]), reach = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.05, tb = [(c[0] - b[0]) / l * reach, (c[1] - b[1]) / l * reach], raw = [[0, z0]];
  for (let k = 0; k <= 40; k++) { const t = k / 40, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; raw.push([h[0] * a[0] + h[1] * reach + h[2] * b[0] + h[3] * tb[0], h[0] * a[1] + h[2] * b[1] + h[3] * tb[1]]); }
  for (let u = P.meets + 0.5; u < P.meets + 26; u += 0.5) raw.push(under(u));
  const run = [0]; for (let k = 1; k < raw.length; k++) run.push(run[k - 1] + Math.hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1]));
  const spot = (v) => { let k = 0; while (k < run.length - 2 && run[k + 1] < v) k++; const f = (v - run[k]) / (run[k + 1] - run[k]); return [mix(raw[k][0], raw[k + 1][0], f), mix(raw[k][1], raw[k + 1][1], f)]; };
  /** v along the pad from the middle, h off its upper face -> [y, z] */
  const padAt = (v, h) => {
    const w = Math.abs(v), s = v < 0 ? -1 : 1, p = spot(w), q = spot(w + 0.4), r = w < 0.4 ? [-spot(0.4 - w)[0], z0] : spot(w - 0.4), ty = q[0] - r[0], tz = q[1] - r[1], n = Math.hypot(ty, tz);
    return [s * (p[0] - tz / n * h), p[1] + ty / n * h];
  };
  const shape = table(P.half), padHalf = (v) => { const d = P.end - Math.abs(v), w = shape(Math.abs(v)); return d < P.corner ? w - P.corner + Math.sqrt(Math.max(0, P.corner ** 2 - (P.corner - d) ** 2)) : w; };
  const uOf = (v) => v - run[41] + P.meets;               // past `meets` the pad runs with the strap
  // the pointed tail with rounded sides
  const halfAt = (s, long) => { const w = L.width(s) / 2, d = L.lenLong - s; if (!long || d >= L.o.tail) return w; const t = clamp(d / L.o.tail), v = w * (1 - (1 - t) ** 2), r = 1.3; return Math.max(0.02, d < r ? Math.min(v, Math.sqrt(Math.max(0, r * r - (r - d) ** 2))) : v); };

  // --- what must hold: the pad clear of the case back, the lugs, the strap; bent no sharper than leather bends
  const need = (ok, text) => { if (!ok) failures.push(text); };
  let back = Infinity, lugs = Infinity, strap = Infinity, bend = Infinity;
  for (let v = 0; v <= P.end; v += 0.25) {
    const [y, z] = padAt(v, 0), ey = BACK.plateauR + 0.1, slope = (0 - D.backZ) / (D.backR - ey);
    back = Math.min(back, y < ey ? D.backZ - z : y < D.backR ? D.backZ + (y - ey) * slope - z : y < 20.4 ? 0 - z : Infinity);
    if (y < D.lugTipY) lugs = Math.min(lugs, lugUnder(y) - z);
    let near = Infinity, side = 1; for (let u = -L.o.reach; u < 20; u += 0.1) { const [sy, sz] = L.at(u, -L.o.down), e = Math.hypot(sy - y, sz - z); if (e < near) { near = e; const f = L.frame(u); side = Math.sign((sy - y) * f.ny + (sz - z) * f.nz); } }
    if (y > 20.4) strap = Math.min(strap, near * side);
    if (v > 1) { const p = padAt(v - 0.5, 0), q = padAt(v + 0.5, 0), a1 = Math.atan2(z - p[1], y - p[0]), a2 = Math.atan2(q[1] - z, q[0] - y); if (Math.abs(a2 - a1) > 1e-4) bend = Math.min(bend, 0.5 / Math.abs(a2 - a1)); }
  }
  need(back > 0.03, `the pad comes within ${back.toFixed(2)} of the case back`);
  need(lugs > 0.1, `the pad comes within ${lugs.toFixed(2)} of the lugs`);
  need(strap > 0.03, `the pad comes within ${strap.toFixed(2)} of the strap`);
  need(bend > P.thick + 0.8, `the pad bends to a radius of ${bend.toFixed(2)}`);
  const r2 = (v) => +v.toFixed(2);
  return { ...L, halfAt, padAt, padHalf, uOf, failures, summary: { ...L.summary, padBack: r2(back), padLugs: r2(lugs), padStrap: r2(strap), padBend: r2(bend), padLow: r2(padAt(0, -P.thick)[1]), stripFrom: r2(uOf(P.strip[0])), failures } };
}

/** The leather: a short uneven nap, dark between and paler where it is rubbed. [R] median 54 41 34, darkest tenth 20 11 4, palest 95 74 63. */
function nap() {
  const n = PX * PX, R = rng(79363), H = new Float32Array(n), colour = new Uint8Array(4 * n), normal = new Uint8Array(4 * n);
  for (const [cells, much] of [[12, 0.08], [64, 0.1], [192, 0.4], [384, 0.7]]) {
    const g = Float32Array.from({ length: cells * cells }, () => R() + R() - 1), at = (i, j) => g[(j % cells) * cells + i % cells], e = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const fx = x / PX * cells, fy = y / PX * cells, i = Math.floor(fx), j = Math.floor(fy), u = e(fx - i), v = e(fy - j); H[y * PX + x] += much * mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); }
  }
  const order = Float32Array.from(H).sort(), lo = order[n * 0.1 | 0], hi = order[n * 0.9 | 0], me = order[n / 2 | 0];
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const i = y * PX + x, h = H[i], t = h < me ? -Math.min(1.25, (me - h) / (me - lo)) : Math.min(1.4, (h - me) / (hi - me));
    [[53, 21, 27], [47, 19, 24], [44, 18, 22]].forEach(([m, d, p], k) => { colour[4 * i + k] = 0.8 * Math.max(3, t < 0 ? m + t * d : m + t * p); });
    const dx = (H[y * PX + (x + 1) % PX] - H[y * PX + (x + PX - 1) % PX]) * 1.5, dy = (H[((y + 1) % PX) * PX + x] - H[((y + PX - 1) % PX) * PX + x]) * 1.5, l = 1 / Math.hypot(dx, dy, 1);
    normal[4 * i] = 127.5 - 127.5 * dx * l; normal[4 * i + 1] = 127.5 - 127.5 * dy * l; normal[4 * i + 2] = 127.5 + 127.5 * l; normal[4 * i + 3] = colour[4 * i + 3] = 255;
  }
  return { colour, normal };
}
function texture(data, aniso, srgb) {
  const t = new THREE.DataTexture(data, PX, PX, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
/** Half the dial's axis round: see the head of this file. */
const turned = (g) => { g.rotateZ(Math.PI); return g; };

/** Rows from a to b: close together at both ends, and one each side of every cut. */
function rows(a, b, step, cuts = [], fineEnd = 0) {
  const at = [];
  for (const k of [0, 0.05, 0.14, 0.28, ROUND]) at.push(a + k, b - k);
  for (let k = 0, n = Math.ceil((b - a - 2 * ROUND) / step); k <= n; k++) at.push(mix(a + ROUND, b - ROUND, k / n));
  for (let d = ROUND; d < fineEnd; d += 0.25) at.push(b - d);
  return at.filter((s) => !cuts.some((c) => Math.abs(c - s) < 0.15)).concat(cuts).sort((p, q) => p - q).filter((s, i, all) => !i || s - all[i - 1] > 0.02);
}
const eased = (d, r = ROUND) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)));

/**
 * A length of leather: at(s, h) -> [y, z], half(s), low(s) and high(s) its two faces, s from a to b. Its section is a flat slab with rounded
 * edges. holes: s of round holes through its middle. Returns one closed body, and where its rows are.
 */
function slab({ at, half, low, high, a, b, flip = false, holes = [], r = 0.68, step = 0.8, tone = () => 1, fineEnd = 0, crown = () => 0 }) {
  const Q = 1.1, st = rows(a, b, step, holes.flatMap((c) => [c - Q, c + Q]), fineEnd), X = [0.35, 0.65, 0.88];
  const face = (s, x) => high(s) + crown(s) * (1 - Math.min(1, Math.abs(x) / half(s)) ** 2);
  const section = (s) => {
    const off = eased(Math.min(s - a, b - s)), w = Math.max(0.03, half(s) - off * 0.4), e = Math.min(ROUND, w * 0.6), f = w - e, q = Math.min(Q, f * 0.3), h0 = low(s) + off, top = (x) => face(s, x) - off;
    const xs = X.map((k) => mix(q, f, k)), arc = (n, from, cx, ch) => Array.from({ length: n + 1 }, (_, k) => { const t = from + Math.PI / 2 * k / n; return [cx + e * Math.cos(t), ch + e * Math.sin(t)]; });
    const right = [[q, h0], ...xs.map((x) => [x, h0]), ...arc(3, -Math.PI / 2, f, h0 + e), ...arc(4, 0, f, top(f) - e), ...xs.slice().reverse().map((x) => [x, top(x)]), [q, top(q)]];
    return [...right, ...right.slice().reverse().map(([x, h]) => [-x, h])];
  };
  const R = st.map(section), n = R[0].length, topQuad = n / 2 - 1, lowQuad = n - 1, put = (s, x, h, o) => { const p = at(s, h); o[0] = x; o[1] = p[0]; o[2] = p[1]; };
  const run = R.map((c) => { const t = [0]; for (let k = 1; k <= n; k++) t.push(t[k - 1] + Math.hypot(c[k % n][0] - c[k - 1][0], c[k % n][1] - c[k - 1][1])); const m = (t[topQuad] + t[topQuad + 1]) / 2; return t.map((v) => v - m); });
  const edge = (s, x, h) => tone(s, x) * (h < high(s) - ROUND * 0.7 && h > low(s) + 0.1 && Math.abs(x) > half(s) - 0.3 ? 0.6 : 1);      // the cut edges are darker
  const body = gridGeo(st.length, n, (i, j, o) => put(st[i], R[i][j][0], R[i][j][1], o), (i, j, o) => { o[0] = run[i][j] / TILE; o[1] = st[i] / TILE; }, { closedJ: true, flip, color: (i, j, o) => { o[0] = o[1] = o[2] = edge(st[i], ...R[i][j]); } });
  const list = [body];
  if (holes.length) {
    const ix = body.index.array, keep = [], gone = new Set();
    st.forEach((s, i) => { if (i < st.length - 1 && holes.some((c) => s > c - Q - 1e-6 && st[i + 1] < c + Q + 1e-6)) for (const j of [topQuad, lowQuad]) gone.add(i * n + j); });
    for (let k = 0; k < ix.length; k += 6) if (!gone.has(k / 6)) for (let m = 0; m < 6; m++) keep.push(ix[k + m]);
    body.setIndex(keep);
    const m = 32, spot = (i, j) => { const t = 2 * Math.PI * (i % m) / m, x = Math.cos(t), y = Math.sin(t), k = Q / Math.max(Math.abs(x), Math.abs(y)); return j ? [r * x, r * y] : [k * x, k * y]; }, uv = (p, c, o) => { o[0] = p[0] / TILE; o[1] = (c + p[1]) / TILE; };
    for (const c of holes) {
      const top = (s, x) => face(s, x);
      list.push(gridGeo(m, 2, (i, j, o) => { const [x, y] = spot(i, j); put(c + y, x, top(c + y, x), o); }, (i, j, o) => uv(spot(i, j), c, o), { closedI: true, flip, color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 0.7 : 1; } }));
      list.push(gridGeo(m, 2, (i, j, o) => { const [x, y] = spot(i, j); put(c + y, x, low(c + y), o); }, (i, j, o) => uv(spot(i, j), c, o), { closedI: true, flip: !flip, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.8; } }));
      list.push(gridGeo(m, 2, (i, j, o) => { const [x, y] = spot(i, 1); put(c + y, x, j ? low(c + y) : top(c + y, x), o); }, (i, j, o) => { o[0] = i / m * 0.18; o[1] = j * 0.1; }, { closedI: true, flip, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.45; } }));
    }
  }
  for (const [i, back] of [[0, !flip], [st.length - 1, flip]]) {
    const mh = R[i].reduce((t, p) => t + p[1], 0) / n;
    list.push(gridGeo(2, n, (k, j, o) => put(st[i], R[i][j][0] * (k ? 1 : 0.02), mix(mh, R[i][j][1], k ? 1 : 0.02), o), (k, j, o) => { const [x, h] = R[i][j % n]; o[0] = x * k / TILE; o[1] = h * k / TILE; }, { closedJ: true, flip: !back, color: (k, j, o) => { o[0] = o[1] = o[2] = 0.6; } }));
  }
  return { list, body, st, n };
}

/** A band of leather across: line of [x, h, nx, nh] (inside, anticlockwise with x to the right), from u0 to u1. */
function hoop(at, line, u0, u1, t, closed) {
  const e = 0.35, W = u1 - u0, cross = [[0, 0], [0, t - e], [0.1, t - 0.1], [e, t], [W / 2, t + 0.05], [W - e, t], [W - 0.1, t - 0.1], [W, t - e], [W, 0], [0, 0]], run = [0];
  for (let k = 1; k <= line.length; k++) { const p = line[k % line.length], q = line[k - 1]; run.push(run[k - 1] + Math.hypot(p[0] + p[2] * t - q[0] - q[2] * t, p[1] + p[3] * t - q[1] - q[3] * t)); }
  const thin = (n) => (closed && n[3] < -0.3 ? mix(1, 0.5, Math.min(1, (-n[3] - 0.3) / 0.6)) : 1);          // a keeper is thin against the wrist
  const put = (i, j, q) => { const n = line[j], k = cross[i][1] * thin(n), p = at(u0 + cross[i][0], n[1] + n[3] * k); q[0] = n[0] + n[2] * k; q[1] = p[0]; q[2] = p[1]; };
  const tone = (i) => (cross[i][1] < 0.05 ? 0.35 : cross[i][1] < t - 0.2 ? 0.65 : 1);
  const list = [gridGeo(cross.length, line.length, put, (i, j, q) => { q[0] = run[j] / TILE; q[1] = (cross[i][0] + cross[i][1]) / TILE; }, { closedJ: closed, color: (i, j, q) => { q[0] = q[1] = q[2] = tone(i); } })];
  if (!closed) for (const [j, flip] of [[0, true], [line.length - 1, false]]) {
    const n = line[j], c = at(u0 + W / 2, n[1] + n[3] * t / 2);
    list.push(gridGeo(2, cross.length, (k, i, q) => { put(i, j, q); if (!k) { q[0] = mix(n[0] + n[2] * t / 2, q[0], 0.02); q[1] = mix(c[0], q[1], 0.02); q[2] = mix(c[1], q[2], 0.02); } }, (k, i, q) => { q[0] = cross[i][0] / TILE; q[1] = cross[i][1] / TILE; }, { flip, color: (k, i, q) => { q[0] = q[1] = q[2] = 0.6; } }));
  }
  return list;
}

/** One stitch from a to b, each [s, x], on the face h(s, x): two plies twisted, its ends going down into the leather. */
function stitch(at, h, a, b, random, out, flip = false) {
  const m = 11, sides = 6, ply = STITCH.r * 0.66, turn = STITCH.r * 0.42, ds = b[0] - a[0], dx = b[1] - a[1], l = Math.hypot(ds, dx), us = ds / l, ux = dx / l, phase = random() * 6, lean = 0.07 + 0.05 * random();
  for (const side of [0, Math.PI]) out.push(gridGeo(m, sides, (i, j, q) => {
    const t = i / (m - 1) * 2 - 1, end = Math.abs(t) ** 7, w = phase + side + t * 4.2, c = 2 * Math.PI * j / sides, rr = ply * (1 - 0.45 * end), across = turn * Math.cos(w) + rr * Math.cos(c) + lean * t * l * 0.5, up = turn * Math.sin(w) + rr * Math.sin(c) + STITCH.r * 0.7 - 0.42 * end;
    const S = (a[0] + b[0]) / 2 + us * t * l / 2 - ux * across, X = (a[1] + b[1]) / 2 + ux * t * l / 2 + us * across, p = at(S, h(S, X) + up); q[0] = X; q[1] = p[0]; q[2] = p[1];
  }, (i, j, q) => { q[0] = j / sides; q[1] = i / m; }, { closedJ: true, flip, color: (i, j, q) => { const t = Math.abs(i / (m - 1) * 2 - 1); q[0] = q[1] = q[2] = (1 - 0.5 * t ** 5) * (0.78 + 0.22 * Math.sin(2 * Math.PI * j / sides)); } }));
}
/** Stitches at even steps along a path of [s, x]: give(a, b) for each. */
function along(path, give) {
  const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const all = len[len.length - 1], n = Math.max(1, Math.round(all / STITCH.pitch)), step = all / n, half = STITCH.len * step / STITCH.pitch / 2;
  const spot = (d) => { let i = 0; while (i < len.length - 2 && len[i + 1] < d) i++; const f = (d - len[i]) / (len[i + 1] - len[i]); return [mix(path[i][0], path[i + 1][0], f), mix(path[i][1], path[i + 1][1], f)]; };
  for (let k = 0; k < n; k++) give(spot((k + 0.5) * step - half), spot((k + 0.5) * step + half));
}
const path = (a, b, f) => Array.from({ length: Math.ceil(Math.abs(b - a) / 0.8) + 1 }, (_, k, all = Math.ceil(Math.abs(b - a) / 0.8)) => { const s = mix(a, b, k / all); return [s, f(s)]; });

let solved = null;
const solve = () => (solved ||= solveBund());

export async function buildStrap({ M, report }) {
  const L = solve(), o = L.o, P = PAD, group = new THREE.Group(), grain = nap(), R = rng(8);
  group.name = 'strap';
  const leather = new THREE.MeshPhysicalMaterial({ color: 0xffffff, specularIntensity: 0.2, roughness: 0.9, metalness: 0, vertexColors: true, map: texture(grain.colour, M.maxAniso, true), normalMap: texture(grain.normal, M.maxAniso, false) });
  const thread = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xd9d2ba), roughness: 0.8, metalness: 0, vertexColors: true });
  leather.name = 'strap leather'; thread.name = 'strap thread';
  const add = (list, m, name) => { const mesh = new THREE.Mesh(turned(Array.isArray(list) ? merge(list) : list), m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); };
  const N = { long: 'strap 6', short: 'strap 12' };

  // the two pieces
  const low = () => -o.down, high = (s) => L.top(Math.max(0, s)), crown = (s) => L.crown(Math.max(0, s));
  const stripIn = L.uOf(P.strip[0]), stripOut = L.uOf(P.strip[1]);
  const ways = { long: { len: L.lenLong, at: (s, h) => L.at(s, h + L.lift(s)) }, short: { len: L.lenShort, at: (s, h) => L.at(2 * L.half - s, h) } };
  for (const kind of ['long', 'short']) {
    const long = kind === 'long', { len, at } = ways[kind], half = (s) => L.halfAt(Math.max(0, s), long), sewn = [], flip = !long;
    const shade = (s) => (s < 3 ? 0.6 + 0.4 * clamp((s + o.reach) / 5) : s > stripIn - 0.5 && s < stripOut + 0.4 ? 0.5 : 1);
    add(slab({ at, half, low, high, crown, a: -o.reach, b: len, flip, holes: long ? o.holes.map((a) => L.uClasp + a) : [], r: o.holeR, tone: shade, fineEnd: long ? 4 : 0 }).list, leather, `${N[kind]}, leather`);
    const face = (s, x) => high(s) + crown(s) * (1 - Math.min(1, Math.abs(x) / half(s)) ** 2), give = (a, b) => stitch(at, face, a, b, R, sewn, flip);
    for (const q of [1, -1]) {
      if (long) { const last = len - 2.9; along(path(STITCH.from, last, (s) => q * Math.max(0.35, L.halfAt(s + (len - s < o.tail ? 1.1 : 0), true) - STITCH.inset + (len - s < o.tail ? 0.5 : 0))), give); }
      else along(path(STITCH.from, len - 2, (s) => q * (half(s) - STITCH.inset)), give);
      give([STITCH.from - 0.35, q * (half(5) - 0.05)], [STITCH.from - 0.35, q * (half(5) - 2.75)]);          // [R] across the edge where the row begins
    }
    add(sewn, thread, `${N[kind]}, stitches`);
  }

  // the pad: one body, cut in three so that the wrist view can lay its ends round
  const pad = slab({ at: L.padAt, half: L.padHalf, low: () => -P.thick, high: () => 0, a: -P.end, b: P.end, step: 0.7 }), cols = pad.n + 1, near = (v) => pad.st.reduce((m, s, i) => (Math.abs(s - v) < Math.abs(pad.st[m] - v) ? i : m), 0);
  const cut = [0, near(-P.split), near(P.split), pad.st.length - 1], caps = [pad.list[1], null, pad.list[2]], names = [N.short, 'pad', N.long];
  const threads = [[], [], []], strips = [[], [], []];
  const lies = (v, x) => (Math.abs(v) > P.strip[0] && Math.abs(v) < P.strip[1] && Math.abs(x) > 12.4 ? P.stripT : 0);
  for (const q of [1, -1]) {
    const edge = (v) => q * (L.padHalf(clamp(v, -P.end + P.corner, P.end - P.corner)) - STITCH.padInset);
    along(path(-P.end + 1.2, P.end - 1.2, edge), (a, b) => { const v = (a[0] + b[0]) / 2; stitch(L.padAt, () => lies(v, 14), a, b, R, threads[v < -P.split ? 0 : v > P.split ? 2 : 1]); });
    for (const s of [-1, 1]) for (const v of P.cross) stitch(L.padAt, () => P.stripT, [s * v, q * 14.3], [s * v, q * 12.2], R, threads[s < 0 ? 0 : 2]);
  }
  // the strips: from one edge of the pad over the strap to the other
  const um = (stripIn + stripOut) / 2, over = L.top(um) + L.crown(um) + o.down + P.air + 0.1, w0 = L.width(um) / 2 + 0.25, arch = [];
  // flat on the pad, up beside the strap round a hollow wider than the strip is thick (or its upper face would fold into itself), and over
  const foot = P.stripT + 0.15, brow = 0.8, wall = w0 + 0.35, h0 = 0.02;
  for (let k = 0; k <= 4; k++) arch.push([mix(14.45, wall + foot, k / 4), h0, 0, 1]);
  for (let k = 1; k <= 8; k++) { const t = Math.PI / 2 * k / 8; arch.push([wall + foot - foot * Math.sin(t), h0 + foot * (1 - Math.cos(t)), Math.sin(t), Math.cos(t)]); }
  for (let k = 0; k <= 8; k++) { const t = Math.PI / 2 * k / 8; arch.push([wall - brow + brow * Math.cos(t), over - brow + brow * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  for (let k = 1; k <= 8; k++) arch.push([(wall - brow) * (1 - k / 8), over, 0, 1]);
  arch.push(...arch.slice(0, -1).reverse().map(([x, h, nx, nh]) => [-x, h, -nx, nh]));
  for (const s of [0, 2]) strips[s] = hoop(L.padAt, arch, ...(s ? P.strip : [-P.strip[1], -P.strip[0]]), P.stripT, false);
  for (let k = 0; k < 3; k++) {
    const i0 = cut[k], i1 = cut[k + 1], g = new THREE.BufferGeometry(), ix = [];
    for (const [name, a] of Object.entries(pad.body.attributes)) g.setAttribute(name, new THREE.BufferAttribute(a.array.slice(i0 * cols * a.itemSize, (i1 + 1) * cols * a.itemSize), a.itemSize));
    for (const v of pad.body.index.array.subarray(i0 * pad.n * 6, i1 * pad.n * 6)) ix.push(v - i0 * cols);
    g.setIndex(ix);
    add([g, ...(caps[k] ? [caps[k]] : []), ...strips[k]], leather, `${names[k]}, pad leather`);
    add(threads[k], thread, `${names[k]}, pad stitches`);
  }

  // the two keepers
  const hoops = [];
  for (const [a0, a1] of o.keepers) {
    const u0 = L.uClasp + a0, u1 = L.uClasp + a1, u = (u0 + u1) / 2, hi = L.lift(u) + L.top(u) + L.crown(u) + 0.12, lo = -o.down - 0.06, w = o.keeperHalf - o.keeperT, r = 0.8, line = [];
    for (const [cx, ch, t0] of [[w - r, lo + r, -Math.PI / 2], [w - r, hi - r, 0], [-w + r, hi - r, Math.PI / 2], [-w + r, lo + r, Math.PI]]) for (let k = 0; k <= 7; k++) { const t = t0 + Math.PI / 2 * k / 7; line.push([cx + r * Math.cos(t), ch + r * Math.sin(t), Math.cos(t), Math.sin(t)]); }
    hoops.push(...hoop(L.at, line, u0, u1, o.keeperT, true));
  }
  add(hoops, leather, `${N.short}, keepers`);
  add([1, -1].map((q) => { const g = new THREE.CylinderGeometry(o.barR, o.barR, D.lugGap + 0.3, 24, 1); g.rotateZ(Math.PI / 2); g.translate(0, q * o.bar[0], o.bar[1]); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * g.attributes.position.count).fill(0.2), 3)); return g; }), M.brushedAO, 'spring bars');

  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.strap = { ...L.summary, triangles, draws: group.children.length };
  for (const f of L.failures) report.warnings.push(`strap: ${f}`);
  return { group };
}

export async function buildClasp({ M, report }) {
  const L = solve(), c = foldingClasp({ M, width: 2 * L.halfAt(L.uClasp, true), place: L.place, low: L.low, top: L.claspTop, name: 'strap 12' });
  c.group.traverse((m) => { if (m.isMesh) turned(m.geometry); });
  report.clasp = { triangles: c.triangles, engraving: 'TUDOR', inside: 'estimate' };
  for (const f of c.failures) report.warnings.push(`clasp: ${f}`);
  return { group: c.group };
}
