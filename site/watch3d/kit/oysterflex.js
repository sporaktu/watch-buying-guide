// Rolex's Oysterflex: the elastomer strap of the gold sports watches, for any watch that wears one. Two pieces run from the lugs to
// the clasp's screws. Each has a broad rib along its middle, side walls that thin out towards the clasp, and on the wrist side a
// hollow with two long cushions. At the clasp the rib runs on as a tongue between the clasp's two wings and holds the screw.
//
// solveOysterflex(spec) is pure maths (no three.js, no canvas), so node can check it; buildOysterflex makes the meshes from it.
// s runs along a piece from its end face against the case (0) to the clasp's screw (S.pin) and a little on, to the tongue's end.
// h is the height off the line it follows, away from the wrist; x is across. The figures of the 12 o'clock piece are solved; the
// 6 o'clock one is the same turned half a turn.
//
// Where the figures come from: [R] read off a picture (Rolex's front of 126655-0002 at 45.81 px a mm; its side view and film of the
// Oysterflex; Time+Tide's view from beneath of the same strap on a Daytona), [E] estimate. The blade inside is not built.
import * as THREE from '../vendor/three.module.js';
import { DEG, solveLoop } from './loop.js';
import { merge, rng } from './geo.js';
import { letters } from './type.js';

/** What every Oysterflex has in common, mm. A watch gives the rest (see solveOysterflex) and may replace any of these. */
const COMMON = {
  heading0: -21 * DEG,         // [R] fitted, with the drape below, to the maker's side view of the 126655, the shoulders level with the lugs beside the case
  play: 0.1,                   // [R] air to the lug, each side
  rise: 0.6,                   // [R] the rib stands this far above the shoulders
  crown: 0.12,                 // [E] and is bowed across by this much
  ribNear: 8.95, ribFrom: 26,  // [R] width of the rib, the same up to here; it then narrows to the clasp's middle row
  up: [2.0, 1.0], down: [2.1, 1.6], thinTo: 40,   // [R] from the line to the shoulder and to the wrist side, at the case and at the clasp
  // The wrist side: behind the walls stands a body, set in by `rim`. By the case it is a solid block; from there two cushions run on,
  // crisp at their edges and forked at their ends, with a hollow between them; then a step, and the flat end that carries the name.
  rim: 1.25,
  body: { foot: 3.9, most: 5.0, mostAt: [8, 13], last: 1.6, nose: 2.0, under: 0.25 },   // [R] how far it stands below the walls' edge: at the end face, at most, where, and at the cushions' end; the round of its end
  cushion: { from: 5.0, to: 0.66, at: 0.42, half: 1.5, inner: 0.5, outer: 1.3, flare: 0.45, hollow: 1.2, notch: 1.1 },   // [R] from, to (a share of the piece) and place across; [E] the rest
  corner: 0.55, cornerIn: 0.35,   // [R] rounds of the outer and the inner long edges
  shoulderBack: 1.95,          // [R] the shoulders stop this far short of the screw: just clear of the wings
  tongueOn: 1.45, tongueR: 1.62,  // the tongue ends this far beyond the screw, rounded about it
  word: { from: 7.5, to: 24.5, cap: 1.75 },       // [R] OYSTERFLEX, moulded into the wall on the crown's side at 6 o'clock
  name: { back: 13.5, long: 9.5, half: 7.6 },       // [R] and ROLEX with its coronet on the wrist side, ending this far before the screw
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * Solve one strap. spec:
 *   gap          between the lugs
 *   endY, topZ   where the end face stands (|y|, away from the round of the case) and the height of the shoulders there
 *   wall         radius of the case's round wall between the lugs, which the end face follows
 *   pin          [y, z] of the clasp's screw; the strap reaches it level
 *   endWidth     its width at the clasp;  row: the width between the clasp's wings
 *   and anything of COMMON that is to differ
 */
export function solveOysterflex(spec) {
  const o = { ...COMMON, ...spec, cushion: { ...COMMON.cushion, ...spec.cushion }, body: { ...COMMON.body, ...spec.body }, word: { ...COMMON.word, ...spec.word }, name: { ...COMMON.name, ...spec.name } };
  const c0 = Math.cos(o.heading0), s0 = Math.sin(o.heading0);
  // the line starts `up` below the shoulder's edge, measured square to it
  const pin0 = [o.endY + s0 * o.up[0], o.topZ - c0 * o.up[0]], N = 60;
  // Two unknowns, two aims: solveLoop's own brings the end to the clasp's middle, the length brings the screw to its depth.
  const run = (pitch) => solveLoop({ pitch, segments: N, head: o.pin[0], pin0, heading0: o.heading0, base: 0.251, peak: 0.347, spread: 0.206, second: 1.074, maxTurn: 12 * DEG, ...(o.drape || {}) });
  let lo = 0.6, hi = 1.3, L = null;
  const deep = (p) => { try { L = run(p); return L.pins[N][1] - o.pin[1]; } catch { return NaN; } };
  while (Number.isNaN(deep(lo)) && lo < hi) lo += 0.02;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (deep(m) > 0) lo = m; else hi = m; }
  const off = deep((lo + hi) / 2), pitch = (lo + hi) / 2, pin = pitch * N;
  const mids = L.heading.map((h, k) => (k ? (L.heading[k - 1] + h) / 2 : h));
  mids.push(-Math.PI);
  /** The line at s: its place, its direction (ty, tz) and the way off the wrist (ny, nz). */
  const frame = (s) => {
    let y, z, th;
    if (s >= pin) { y = L.pins[N][0] - (s - pin); z = L.pins[N][1]; th = -Math.PI; }
    else { const v = Math.max(0, s) / pitch, k = Math.min(N - 1, Math.floor(v)), f = v - k, a = L.pins[k], b = L.pins[k + 1]; y = mix(a[0], b[0], f); z = mix(a[1], b[1], f); th = mix(mids[k], mids[k + 1], f); }
    const c = Math.cos(th), t = Math.sin(th);
    return { y, z, ty: c, tz: t, ny: -t, nz: c };
  };
  const thin = (s) => smooth(s / o.thinTo), W0 = o.gap - 2 * o.play, shoulder = pin - o.shoulderBack;
  const S = {
    o, L, pin, pitch, frame, off, shoulder, end: pin + o.tongueOn,
    half: (s) => mix(W0, o.endWidth, clamp(s / shoulder)) / 2,
    rib: (s) => mix(o.ribNear, o.row - 0.16, smooth((s - o.ribFrom) / (shoulder - o.ribFrom))) / 2,
    up: (s) => mix(o.up[0], o.up[1], thin(s)),
    down: (s) => mix(o.down[0], o.down[1], thin(s)),
    hollow: [o.cushion.from, o.cushion.to * pin],
  };
  /** How far the body stands below the walls' edge at s. */
  S.foot = (s) => {
    const b = o.body, [m0, m1] = b.mostAt, end = S.hollow[1], nose = s < b.nose ? b.nose - Math.sqrt(b.nose ** 2 - (b.nose - s) ** 2) : 0;
    return (s < m1 ? mix(b.foot, b.most, smooth(s / m0)) : mix(b.most, b.last, clamp((s - m1) / (end - m1)))) - nose;
  };
  /**
   * The point of the watch at (s, h, x): [y, z]. By the case the piece is drawn out to an upright end face: above the walls' edge it
   * follows the round wall of the case, below that it is straight across.
   */
  S.at = (s, h, x = 0) => {
    const f = frame(s), near = clamp(1 - s / 9);
    if (!near) return [f.y + f.ny * h, f.z + f.nz * h];
    const g = frame(0), round = Math.max(o.endY, Math.abs(x) < o.wall ? Math.sqrt(o.wall * o.wall - x * x) : 0);
    const face = mix(round, o.wall, smooth((-S.down(0) - h) / 0.8));
    const push = (face - (g.y + g.ny * h)) / g.ty * near;
    return [f.y + f.ny * h + f.ty * push, f.z + f.nz * h + f.tz * push];
  };
  /** The section at s as a list of corners [x, h, radius], from the middle of the wrist side out to the right and up to the rib. */
  S.section = (s, tongue = false) => {
    const q = o.cushion, up = S.up(s), rib = S.rib(s), W = tongue ? rib : S.half(s), [c0, c1] = S.hollow;
    let low = -S.down(s), top = up + o.rise;
    if (s > pin) { const r = Math.cbrt(Math.max(0.01, o.tongueR ** 3 - (s - pin) ** 3)); low = Math.max(low, -r); top = Math.min(top, r); }   // squarer than a circle: it all but meets the cover
    const solid = smooth((c0 - s) / 0.35), on = s <= c1 ? 1 : smooth((c1 + 0.3 - s) / 0.3), sunk = smooth((s - c0 + 0.35) / 0.35) * smooth((c1 + 1.7 - s) / 0.3);
    const foot = S.foot(Math.min(s, c1)), block = low - foot + o.body.under, dip = q.notch * Math.exp(-(((s - c0 + 0.45) / 0.3) ** 2));
    const crest = mix(low, mix(low - foot, block + dip, solid), on), mid = mix(mix(low, block + dip, solid * on), low + q.hollow, sunk);
    const fork = 1 + q.flare * (Math.exp(-(((s - c0) / 0.8) ** 2)) + Math.exp(-(((s - c1) / 0.8) ** 2)));
    const wi = W - Math.min(o.rim, W * 0.18), cx = Math.min(q.at * S.half(s), wi * 0.52), half = Math.min(q.half * fork, wi * 0.3), ledge = low + 0.12 * on;
    const r = Math.min(o.corner, (top - low) * 0.2), ri = Math.min(o.cornerIn, (top - low) * 0.2), edge = Math.min(up, top - 0.02), rc = Math.min(0.3, 0.1 + foot * 0.1);
    return [
      [0, mid, 0], [cx - half - q.inner, mid, 0.2], [cx - half, crest, rc],
      [mix(cx + half, wi - 0.75, solid), crest, rc], [mix(Math.min(cx + half + q.outer, wi - 0.3), wi - 0.3, solid), ledge, 0.2],
      [wi, ledge - 0.02 * on, 0.1], [wi + 0.12, low, 0.05], [W, low, ri],
      ...(tongue ? [[W, top, 0.18]] : [[W, up, r], [rib + 0.06, edge, 0.1], [rib, top, 0.18]]),
      [0, top + (tongue || s > pin ? 0 : 1) * o.crown + (tongue ? o.crown * clamp(1 - (s - shoulder) / 2) : 0), 0],
    ];
  };
  return S;
}

/** Everything that must hold. Returns { failures, summary }. */
export function checkOysterflex(S, { lugTop, backR, bezel } = {}) {
  const { o, L, pin, frame } = S, bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(L.seam[0]) < 0.01, `the two halves miss each other by ${L.seam[0].toFixed(3)}`);
  need(Math.abs(S.off) < 0.02, `the line reaches the screw ${S.off.toFixed(3)} too high`);
  let bend = 99, back = 0;
  for (let s = 0.5; s < pin; s += 0.5) {
    const a = frame(s - 0.5), b = frame(s + 0.5), turn = Math.atan2(a.ty * b.tz - a.tz * b.ty, a.ty * b.ty + a.tz * b.tz);
    if (turn > 1e-6) back++;
    if (Math.abs(turn) > 1e-6) bend = Math.min(bend, 1 / Math.abs(turn));
  }
  need(!back, `it bends away from the wrist at ${back} places`);
  need(bend > 9, `it bends to a radius of ${bend.toFixed(1)}`);
  need(S.half(S.shoulder) >= o.row / 2 + 1, 'the shoulders are hardly wider than the rib at the clasp');
  need(S.hollow[1] + 1.7 < pin - o.name.back, 'the cushions run into the name');
  const top = (s, h) => S.at(s, h, S.half(s));
  // Level with the lugs where it leaves the case, and never sunk between them; further out the lug tops curve down and the strap stands above them
  // (Rolex's own side view shows it).
  let step = 0, proud = 0;
  if (lugTop) for (let s = 0; s <= 3; s += 0.5) { const p = top(s, S.up(s)), d = p[1] - lugTop(p[0]); proud = Math.max(proud, d); step = Math.max(step, s <= 1 ? Math.abs(d) : -d); }
  need(step < 0.45 && proud < 1.3, `beside the case the shoulders stand ${step.toFixed(2)} off the lugs, ${proud.toFixed(2)} above them further out`);
  if (backR) { const p = S.at(0, -S.down(0), 0); need(p[1] > 0 || p[0] > backR + 0.2, 'the end runs into the case back'); }
  { const deep = Math.min(...Array.from({ length: 12 }, (_, k) => S.at(k / 4, -S.down(k / 4) - S.foot(k / 4), 4)[0])); need(!backR || deep > backR + 0.5, `the body comes within ${(deep - backR).toFixed(2)} of the case back`); }
  if (bezel) for (let s = 0; s < 6; s += 0.25) { const p = S.at(s, S.up(s) + o.rise + o.crown, 0); if (p[0] < bezel.r && p[1] > bezel.z - 0.15) { bad.push(`the rib touches the bezel at y ${p[0].toFixed(1)}`); break; } }
  const n = (v) => +v.toFixed(2);
  return { failures: bad, summary: { failures: bad, piece: n(pin), loop: n(2 * L.length), tightest: n(bend), lugStep: n(step), lugProud: n(proud), width: [n(2 * S.half(0)), n(2 * S.half(S.shoulder))], thick: [n(S.up(0) + S.down(0) + o.rise), n(S.up(pin) + S.down(pin) + o.rise)], through: n(S.up(10) + S.down(10) + S.foot(10) + o.rise + o.crown) } };
}

// ---------------------------------------------------------------------------------------------------------------------------
// meshes

const GRAIN = 3;   // mm covered by one repeat of the fine moulded grain

/** Corners [x, h, r] to a line with every corner rounded in STEPS steps, so that each section has the same number of points. */
function rounded(corners, STEPS = 4) {
  const out = [], n = corners.length;
  corners.forEach(([x, h, r], i) => {
    if (!r || i === 0 || i === n - 1) { out.push([x, h]); return; }
    const toward = (p) => { const dx = p[0] - x, dh = p[1] - h, l = Math.hypot(dx, dh) || 1e-6, k = Math.min(r, l * 0.45) / l; return [x + dx * k, h + dh * k]; };
    const a = toward(corners[i - 1]), b = toward(corners[i + 1]);
    for (let k = 0; k <= STEPS; k++) { const t = k / STEPS, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * x + t * t * b[0], u * u * a[1] + 2 * u * t * h + t * t * b[1]]); }
  });
  return out;
}
/** The half ring with its pieces across the strap cut into split[i] each, so that the end by the case can follow the round of its wall. */
const across = (half, split) => (split ? half.flatMap(([x, h], i) => (i + 1 < half.length ? Array.from({ length: split[i] }, (_, k) => [x + (half[i + 1][0] - x) * k / split[i], h + (half[i + 1][1] - h) * k / split[i]]) : [[x, h]])) : half);

/** The whole ring at s: the right half as solved, then its mirror image. Closed, without a repeated point. */
function ringAt(S, s, tongue, split) {
  const right = across(rounded(S.section(s, tongue)), split);
  return [...right, ...right.slice(1, -1).reverse().map(([x, h]) => [-x, h])];
}

/** A height drawn on a canvas, `depth` mm deep where it is painted, as a normal map with the grain in it, and as a map of its shade. */
function sunk(w, h, px, depth, draw, grain) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff';
  x.save(); x.scale(px, px); x.translate(w / 2, h / 2); x.scale(1, -1); draw(x); x.restore();
  const W = c.width, H = c.height, src = x.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
  const at = (i, j) => src[(clamp(j, 0, H - 1) * W + clamp(i, 0, W - 1)) * 4] / 255;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let v = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) v += at(i + a, j + b); m[j * W + i] = v / 9; }
  const N = new Uint8Array(W * H * 4), K = new Uint8Array(W * H * 4), hgt = (i, j) => -depth * m[clamp(j, 0, H - 1) * W + clamp(i, 0, W - 1)];
  const g = grain.image.data, gs = grain.image.width;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const row = H - 1 - j;      // the canvas counts down, the texture up
    const q = ((Math.floor(row / px / GRAIN * gs) % gs) * gs + (Math.floor(i / px / GRAIN * gs) % gs)) * 4;
    let nx = -(hgt(i + 1, j) - hgt(i - 1, j)) * px / 2 + (g[q] / 127.5 - 1), ny = (hgt(i, j + 1) - hgt(i, j - 1)) * px / 2 + (g[q + 1] / 127.5 - 1);
    const l = Math.hypot(nx, ny, 1), k = (row * W + i) * 4, shade = Math.round(255 * (1 - 0.45 * m[j * W + i]));
    N[k] = 127.5 + 127.5 * nx / l; N[k + 1] = 127.5 + 127.5 * ny / l; N[k + 2] = 127.5 + 127.5 / l; N[k + 3] = 255;
    K[k] = K[k + 1] = K[k + 2] = shade; K[k + 3] = 255;
  }
  return [N, K].map((d) => { const t = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}
/** The fine grain of the mould, as a tiling normal map. */
function grainMap() {
  const n = 256, r = rng(350501), raw = Float32Array.from({ length: n * n }, () => r() - 0.5), h = new Float32Array(n * n), w = (v) => (v + n) % n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += raw[w(y + b) * n + w(x + a)] * (a || b ? 1 : 2); h[y * n + x] = s / 5; }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const nx = (h[y * n + w(x - 1)] - h[y * n + w(x + 1)]) * 0.9, ny = (h[w(y - 1) * n + x] - h[w(y + 1) * n + x]) * 0.9, l = Math.hypot(nx, ny, 1), k = (y * n + x) * 4;
    d[k] = 127.5 + 127.5 * nx / l; d[k + 1] = 127.5 + 127.5 * ny / l; d[k + 2] = 127.5 + 127.5 / l; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** Where sections are taken: close together where the shape changes, and within the round of each end. */
function stations(from, to, fine) {
  const out = [];
  for (let s = from; s < to - 1e-6;) { out.push(s); s += fine.some(([a, b]) => s >= a - 0.12 && s < b) ? 0.12 : 0.9; }
  out.push(to);
  return out;
}

/**
 * Builds the strap: { group, piece } with the two pieces, named 'strap, 12' and 'strap, 6', and the bars that hold them between the
 * lugs. S as solveOysterflex returns it; bar: the metal of those bars; coronet(x, cx, cy, h): draws Rolex's coronet on a canvas;
 * size: the letter moulded in the wrist side; code: Rolex's part number there.
 */
export function buildOysterflex({ S, bar, coronet, size = 'E', code = '350501', color = 0x1b1a1c }) {
  const { o } = S, group = new THREE.Group(), grain = grainMap();
  const base = { color, metalness: 0, roughness: 0.6, specularIntensity: 0.55 };
  const rubber = new THREE.MeshPhysicalMaterial({ ...base, normalMap: grain, normalScale: new THREE.Vector2(0.35, 0.35) });
  rubber.name = 'Oysterflex';
  rubber.userData.sparkle = { strength: 1.1 };   // the display case gives matt parts about half its room, and black sinks into its ground

  const ROUND = 0.4, start = [[0, 0.1], [0.1, 0.03], [0.25, 0]];   // the end face's edge: [s, how far the section is drawn in]
  const fine = [[0.3, 2.2], [S.hollow[0] - 1.4, S.hollow[0] + 2], [S.hollow[1] - 2, S.hollow[1] + 2]];
  // The body and its cushions are soft: `give` is the way from each point of them to the edge of the walls, where the strap ends once
  // they are pressed quite flat (kit/wrist.js presses them on the wrist).
  const giveOf = (s, h, x) => { const low = -S.down(s); if (h >= low) return [0, 0, 0]; const a = S.at(s, h, x), b = S.at(s, low, x); return [0, b[0] - a[0], b[1] - a[1]]; };
  const soft = (g, G) => g.setAttribute('give', new THREE.BufferAttribute(new Float32Array(G), 3));
  /** A run of rings as an indexed shape with its own normals; `skip` leaves out cells, `uv` replaces the grain's. */
  const loft = (rows, { skip = null, only = null, uv = null } = {}) => {
    const n = rows[0].ring.length, P = new Float32Array(rows.length * (n + 1) * 3), U = new Float32Array(rows.length * (n + 1) * 2), index = [], all = [], G = [];
    rows.forEach(({ s, ring, draw = 0 }, j) => {
      let run = 0;
      for (let i = 0; i <= n; i++) {
        const [x0, h0] = ring[i % n], cx = 0, ch = (S.up(s) - S.down(s)) / 2, x = x0 - Math.sign(x0 - cx) * Math.min(Math.abs(x0), draw), h = h0 - Math.sign(h0 - ch) * Math.min(Math.abs(h0 - ch), draw);
        if (i) run += Math.hypot(x0 - ring[i - 1][0], h0 - ring[i - 1][1]);
        const [y, z] = S.at(s, h, x), k = j * (n + 1) + i, t = uv ? uv(x0, h0, s) : [run / GRAIN, s / GRAIN];
        P.set([x, y, z], k * 3); U.set(t, k * 2); G.push(...giveOf(s, h, x));
      }
    });
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      all.push(a, d, b, a, c, d);
      const cell = [rows[j].s, rows[j + 1].s, rows[j].ring[i], rows[j].ring[(i + 1) % n]];
      if ((skip && skip(...cell)) || (only && !only(...cell))) continue;
      index.push(a, d, b, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); soft(g, G);
    // normals from every cell, those left out too, so that a lettered part joins the rest without a seam; and across the ring's own
    g.setIndex(all); g.computeVertexNormals();
    const N = g.attributes.normal;
    for (let j = 0; j < rows.length; j++) { const a = j * (n + 1), b = a + n, v = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...v) || 1; for (const k of [a, b]) N.setXYZ(k, v[0] / l, v[1] / l, v[2] / l); }
    g.setIndex(index);
    return g;
  };
  /** A flat end: the ring at s filled in; way 1 faces on along the strap, -1 back towards the case. */
  const cap = ({ s, ring, draw = 0 }, way) => {
    const ch = (S.up(s) - S.down(s)) / 2, pts = ring.map(([x, h]) => [x - Math.sign(x) * Math.min(Math.abs(x), draw), h - Math.sign(h - ch) * Math.min(Math.abs(h - ch), draw)]);
    const g = new THREE.BufferGeometry(), P = [], U = [], G = [];
    for (const [x, h] of pts) { const [y, z] = S.at(s, h, x); P.push(x, y, z); U.push(x / GRAIN, h / GRAIN); G.push(...giveOf(s, h, x)); }
    const idx = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), []).flatMap(([a, b, c]) => (way > 0 ? [a, c, b] : [a, b, c]));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); soft(g, G);
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };

  /** The end by the case follows its round wall, so it is filled in rows across, from each point of the ring to its mirror image. */
  const seat = ({ s, ring, draw = 0 }) => {
    const n = ring.length, half = n / 2, K = 24, ch = (S.up(s) - S.down(s)) / 2, P = [], U = [], G = [], idx = [];
    for (let i = 0; i <= half; i++) for (let k = 0; k <= K; k++) {
      const [x0, h0] = ring[i], x = Math.max(0, x0 - draw) * (1 - 2 * k / K), h = h0 - Math.sign(h0 - ch) * Math.min(Math.abs(h0 - ch), draw), [y, z] = S.at(s, h, x);
      P.push(x, y, z); U.push(x / GRAIN, h / GRAIN); G.push(...giveOf(s, h, x));
    }
    for (let i = 0; i < half; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + 1, c = a + K + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); soft(g, G);
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };

  // The rings of the body, up to its shoulders' end, whose edge is rounded; and of the tongue beyond.
  const split = rounded(S.section(0)).map(([x], i, r) => (i + 1 < r.length ? Math.max(1, Math.ceil(Math.abs(r[i + 1][0] - x) / 1.2)) : 1));
  const last = S.shoulder, row = (s, tongue, draw = 0) => ({ s, ring: ringAt(S, s, tongue, tongue ? null : split), draw });
  const body = [...start.map(([s, d]) => row(s, false, d)), ...stations(0.4, last - ROUND, fine).map((s) => row(s, false))];
  // the shoulders end in a round corner: the section's sides come in, the rib stays
  const narrowed = (s, by) => { const c = S.section(s).map(([x, h, r]) => [x, h, r]), W = S.half(s), rib = S.rib(s); for (const p of c) if (p[0] > rib + 0.1) p[0] = Math.max(rib + 0.1, p[0] - by * (p[0] - rib) / (W - rib)); const right = across(rounded(c), split); return { s, ring: [...right, ...right.slice(1, -1).reverse().map(([x, h]) => [-x, h])] }; };
  for (let k = 1; k <= 5; k++) { const a = k / 5 * Math.PI / 2; body.push(narrowed(last - ROUND + ROUND * Math.sin(a), ROUND * (1 - Math.cos(a)))); }
  const tongue = [last - 0.6, ...stations(last + 0.01, S.pin, [])].map((s) => row(s, true)), R = o.tongueOn;
  for (let k = 1; k <= 8; k++) tongue.push(row(S.pin + R * Math.sin(k / 8 * Math.PI / 2), true));

  // the letters, on the 6 o'clock piece alone: that piece is turned half a turn, so its crown side is x < 0 here
  const w = o.word, wordH = [-S.down(w.to) + 0.42, S.up(w.to) - 0.62], wallCell = (s0, s1, a, b) => s0 >= w.from - 1e-6 && s1 <= w.to + 1e-6 && a[0] < 0 && b[0] < 0 && Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) > 0.8;
  const q = o.name, n1 = S.pin - q.back + q.long, n0 = S.pin - q.back, floorCell = (s0, s1, a, b) => s0 >= n0 - 1e-6 && s1 <= n1 + 1e-6 && Math.max(Math.abs(a[0]), Math.abs(b[0])) <= S.half(s0) - o.rim + 0.02 && Math.max(a[1], b[1]) < 0;
  const bodyRows = (extra) => { const set = [...body, ...extra.filter((s) => !body.some((r) => Math.abs(r.s - s) < 1e-6)).map((s) => row(s, false))]; return set.sort((a, b) => a.s - b.s); };
  const rows6 = bodyRows([w.from, w.to, n0, n1]);

  const turned = (g) => { const w = g.getAttribute('give'); for (let i = 0; i < w.count; i++) w.setXYZ(i, -w.getX(i), -w.getY(i), w.getZ(i)); return g.rotateZ(Math.PI); };
  const mesh = (g, m, name) => { const k = new THREE.Mesh(g, m); k.name = name; k.castShadow = k.receiveShadow = true; k.userData.cut = true; return k; };   // cut: sold in lengths (kit/wrist.js)
  const ends = () => [seat(body[0]), cap(body[body.length - 1], 1), loft(tongue), cap(tongue[tongue.length - 1], 1)];
  group.add(mesh(merge([loft(body), ...ends()]), rubber, 'strap, 12'));
  group.add(mesh(turned(merge([loft(rows6, { skip: (...c) => wallCell(...c) || floorCell(...c) }), ...ends()])), rubber, 'strap, 6'));

  const lettered = (wide, high, px, depth, draw, name, cells, uv) => {
    const [normalMap, map] = sunk(wide, high, px, depth, draw, grain), m = new THREE.MeshPhysicalMaterial({ ...base, map, normalMap, normalScale: new THREE.Vector2(0.8, 0.8) });
    m.name = name; m.userData.sparkle = rubber.userData.sparkle;
    group.add(mesh(turned(loft(rows6, { only: cells, uv })), m, name));
  };
  const longW = w.to - w.from, highW = 4.4;
  lettered(longW, highW, 48, 0.22, (x) => { x.translate(0, 0.05); letters(x, 'OYSTERFLEX', w.cap, { weight: 500, fit: longW * 0.86 }); }, 'strap, 6, OYSTERFLEX', wallCell,
    (x, h, s) => [(w.to - s) / longW, 0.5 + (h - (S.up(s) - S.down(s)) / 2) / highW]);
  lettered(2 * q.half, q.long, 64, 0.18, (x) => {
    if (coronet) coronet(x, 0, 2.9, 2.2);
    x.save(); x.translate(0, 0.35); letters(x, 'ROLEX', 1.7, { weight: 600, fit: 8 }); x.restore();
    x.save(); x.translate(0, -1.5); letters(x, code, 0.9, { weight: 500 }); x.restore();
    x.save(); x.translate(0, -3.3); letters(x, size, 1.5, { weight: 500 }); x.restore();
  }, 'strap, 6, ROLEX', floorCell, (x, h, s) => [0.5 + x / (2 * q.half), (n1 - s) / q.long]);

  // the spring bars: only their ends show, in the hair of air beside each lug
  const [by, bz] = S.at(2.6, 0.1), bars = [1, -1].map((k) => new THREE.CylinderGeometry(0.75, 0.75, o.gap - 0.02, 20).rotateZ(Math.PI / 2).translate(0, k * by, bz));
  const held = mesh(merge(bars), bar, 'strap bars'); held.userData.cut = false;
  group.add(held);
  let triangles = 0; group.traverse((k) => { if (k.geometry) triangles += k.geometry.index.count / 3; });
  return { group, triangles };
}
