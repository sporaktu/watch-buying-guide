// The strap of the 007 First Light: black, grey and beige woven polyamide [M], in the NATO style but in two halves. Each is
// folded round its own spring bar, and nothing passes under the case: Omega's film turns the watch over and the back is
// clear, lug to lug [V]. From the 12 o'clock lugs the first half carries the 007 keeper, the FIRST LIGHT keeper and the
// titanium pin buckle [M][V]; the half from 6 o'clock carries the OMEGA keeper and the holes, passes through the buckle and
// both keepers over the first half, and ends in a shallow curve just past the 007 keeper [V].
//
// Real millimetres, in the watch's axes (the strap is not inside the scaled head). Everything is placed by `s`, the way
// along the strap's middle line from the 12 o'clock bar round the wrist to the 6 o'clock one. solveStrap() lays the line
// out and checks it in plain numbers, and buildStrap() pushes every failure into the report's warnings.
//
// Marks: [M] Omega's page; [R] its front picture (24.35 px/mm); [V] its product film, scaled by the strap's width;
// [E] estimated (NOTES.md, Estimates).
import * as THREE from '../../vendor/three.module.js';
import { DEG, rng } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { D, STRAP, REAL, PLAN } from './dims.js';
import { omegaOutline } from './logo.js';
import { gunPath } from './mark.js';

const T = 1.0;                      // [E] thickness of one layer
const OVER = 1.03;                  // from one layer's middle to the next's
const EDGE = 0.4;                   // [E] radius of the woven edge
const BAR_R = 0.75;                 // [E] the spring bar's radius
const TILE = 9;                     // mm of strap one tile of the weave covers: a whole number of floats
const COLOURS = { black: [34, 34, 36], dark: [66, 66, 68], grey: [128, 128, 131], beige: [192, 148, 92] };   // [R] lit tops of the yarns, sRGB
// Places along the strap: s from the 12 o'clock bar, or `from6` from the 6 o'clock one.
const AT = {
  tail: 12.5,                       // [V] the tail's tip, just on the case side of the 007 keeper
  k007: 17, kFirst: 32,             // [V] 15 apart
  buckle: 52,                       // [V] the buckle's bar, 20 on from FIRST LIGHT
  hinge: 63.5,                      // [E] the pin's hinge, under the holed half
  hole: 55.2, holeStep: 7, holes: 5,  // [V] the hole the pin is in, and those beyond it
  from6: { omega: 16, fold: 19 },   // [R] the OMEGA keeper, which also holds the end of the fold
  fold12: 10,                       // [V] the 12 o'clock half's fold ends before the tail's tip
};

/** A smooth line through points (Catmull-Rom), as points `step` apart. */
function smooth(pts, step) {
  const fine = [], N = pts.length;
  for (let i = 0; i + 1 < N; i++) {
    const b = pts[i], c = pts[i + 1], a = pts[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], d = pts[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.1));
    for (let k = 0; k < n; k++) { const t = k / n; fine.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  fine.push(pts[N - 1]);
  const at = [0]; for (let i = 1; i < fine.length; i++) at.push(at[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const length = at[at.length - 1], n = Math.round(length / step), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = length * i / n; while (k < fine.length - 2 && at[k + 1] < s) k++;
    const f = (s - at[k]) / (at[k + 1] - at[k]); out.push([0, 1].map(j => fine[k][j] + (fine[k + 1][j] - fine[k][j]) * f));
  }
  return { points: out, length };
}
/** Points with their way along (t) and outward side (n): the line runs from 12 o'clock down round the wrist to 6. */
const framed = (pts) => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { p, t, n: [-t[1], t[0]] };
});
const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function solveStrap() {
  const [barY, barZ] = REAL.springBar(), rb = BAR_R + T / 2 + 0.04;
  const on = (deg) => [barY + rb * Math.cos(deg * DEG), barZ + rb * Math.sin(deg * DEG)];
  // the middle line, from the outer side of the 12 o'clock bar round a wrist about 60 wide [E] to the 6 o'clock one
  const half = [on(30), on(15), [barY + rb + 0.55, barZ - 1.6], [27.8, -4.2], [29.4, -9.2], [30.0, -16], [29.8, -24], [28.6, -32], [25.6, -39.5], [20, -45.7], [13, -49.4], [6, -51], [0, -51.4]];
  const { points, length } = smooth([...half, ...half.slice(0, -1).reverse().map(([y, z]) => [-y, z])], 0.3);
  const line = framed(points);
  const at = (s) => {
    const x = Math.min(line.length - 1.001, Math.max(0, s / length * (line.length - 1))), i = Math.floor(x), f = x - i, a = line[i], b = line[i + 1], mix = (k) => [0, 1].map(j => a[k][j] + (b[k][j] - a[k][j]) * f);
    const t = mix('t'), l = Math.hypot(...t); return { p: mix('p'), t: t.map(v => v / l), n: [-t[1] / l, t[0] / l] };
  };
  const off = (s, h) => { const f = at(s); return [f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h]; };
  /** One end's fold at 12 o'clock: up the inner side from `end`, round the bar, to where the middle line begins. */
  const fold = (end) => { const p = []; for (let s = end; s > 7; s -= 0.8) p.push(off(s, -OVER)); for (let a = 215; a > 35; a -= 10) p.push(on(a)); return p; };
  const run = (a, b, h) => { const n = Math.ceil((b - a) / 0.5); return Array.from({ length: n + 1 }, (_, i) => { const s = a + (b - a) * i / n; return off(s, h(s)); }); };
  const halves = {
    twelve: framed(smooth([...fold(AT.fold12), ...run(0, AT.hinge - 0.6, () => 0)], 0.3).points),
    // over the first half from the hinge to its tip, down to the middle line beyond
    six: framed(smooth([...run(AT.tail, length, (s) => OVER * (1 - ease((s - AT.hinge - 1) / 8))), ...fold(AT.from6.fold).reverse().map(([y, z]) => [-y, z])], 0.3).points),
  };
  const failures = [], every = [...halves.twelve, ...halves.six].map(f => f.p);
  const near = (y) => Math.min(...every.map(p => Math.hypot(p[0] - y, p[1] - barZ)));
  if (Math.min(near(barY), near(-barY)) < BAR_R + T / 2 - 0.05) failures.push('the strap runs through a spring bar');
  if (Math.max(near(barY), near(-barY)) > BAR_R + T / 2 + 0.2) failures.push('the strap does not go round the spring bars');
  const wall = 20.3 * PLAN;
  if (every.some(([y, z]) => z > -20 && Math.abs(y) < wall + T / 2 - 0.05)) failures.push('the strap runs into the case, or under its back');
  if (STRAP.width > REAL.between() - 0.3) failures.push('the strap is too wide for the lugs');
  const inside = length + 2 * barY;      // the way round inside: the strap and the case between its bars
  if (inside < 150 || inside > 215) failures.push(`the loop is ${inside.toFixed(0)} mm round inside, not a wrist`);
  if (AT.hole + AT.holeStep * AT.holes > length - 22) failures.push('the holes run into the OMEGA keeper');
  return { at, halves, length, failures, summary: { length: +length.toFixed(1), inside: +inside.toFixed(1) } };
}

/** The woven cloth's colour and relief: one tile across the strap's width and TILE along it. Columns of short floats, each
 *  column set a third of a float on from the last, which is what makes the cloth look ribbed at a slant [R]. */
function weave(M) {
  const W = 1024, H = 448, c = document.createElement('canvas'), nc = document.createElement('canvas'); c.width = nc.width = W; c.height = nc.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data, nx = nc.getContext('2d'), nimg = nx.createImageData(W, H), nd = nimg.data;
  const COLS = 52, COL = STRAP.width / COLS, FLOAT = 0.75, frac = (v) => v - Math.floor(v), R = rng(21);
  const tone = Float32Array.from({ length: COLS * 12 }, () => 0.9 + 0.2 * R());
  const stripe = []; { let a = 0; for (const [w, name] of STRAP.stripes) { stripe.push([a += w, COLOURS[name]]); } }
  const colourOf = Array.from({ length: COLS }, (_, i) => (stripe.find(([end]) => (i + 0.5) * COL < end) || stripe[stripe.length - 1])[1]);   // a column is one yarn, one colour
  const HT = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5) / W * STRAP.width, v = (j + 0.5) / H * TILE, col = Math.min(COLS - 1, Math.floor(u / COL)), a = frac(u / COL), y = v / FLOAT + col / 3, b = frac(y);
    const h = HT[j * W + i] = Math.sqrt(Math.sin(Math.PI * a)) * Math.pow(Math.sin(Math.PI * b), 0.3);
    const o = (j * W + i) * 4, k = (0.34 + 0.72 * h) * tone[col * 12 + (Math.floor(y) % 12)];
    for (let q = 0; q < 3; q++) d[o + q] = Math.min(255, colourOf[col][q] * k); d[o + 3] = 255;
  }
  const mm = W / STRAP.width;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = (j * W + i) * 4, at = (a, b) => HT[((b + H) % H) * W + Math.min(W - 1, Math.max(0, a))];
    const gx = (at(i + 1, j) - at(i - 1, j)) * mm / 2 * 0.09, gy = (at(i, j + 1) - at(i, j - 1)) * mm / 2 * 0.09, l = Math.hypot(gx, gy, 1);
    nd[o] = 127.5 - 127.5 * gx / l; nd[o + 1] = 127.5 - 127.5 * gy / l; nd[o + 2] = 127.5 + 127.5 / l; nd[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); nx.putImageData(nimg, 0, 0);
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = M.maxAniso; return t; };
  return { map: tex(c, true), normal: tex(nc, false) };
}

/** A strip of cloth along framed points; `tip` rounds its first end off over that many millimetres. Its two faces have points
 *  at FACE as well as at the edges: the wrist view looks for a strap within 9 mm of the middle (kit/wrist.js, measure) and lays
 *  it on the arm by what it finds there. */
const FACE = [6, 0, -6];
function band(F, tip = 0) {
  const hw = STRAP.width / 2, ht = T / 2, e = EDGE, corner = (cx, ch, a0) => Array.from({ length: 5 }, (_, k) => { const a = a0 + k / 4 * Math.PI / 2; return [cx + e * Math.cos(a), ch + e * Math.sin(a), Math.cos(a), Math.sin(a)]; });
  const sec = [...corner(hw - e, ht - e, 0), ...FACE.map(x => [x, ht, 0, 1]), ...corner(-hw + e, ht - e, Math.PI / 2), ...corner(-hw + e, -ht + e, Math.PI), ...FACE.map(x => [-x, -ht, 0, -1]), ...corner(hw - e, -ht + e, 1.5 * Math.PI)]; sec.push(sec[0]);
  const P = [], N = [], U = [], I = [], m = sec.length; let s = 0;
  F.forEach((f, k) => {
    if (k) s += Math.hypot(f.p[0] - F[k - 1].p[0], f.p[1] - F[k - 1].p[1]);
    const w = s < tip ? Math.sqrt(1 - (1 - Math.max(0.01, s / tip)) ** 2) : 1;
    for (const [cx, h, nx, nh] of sec) { P.push(cx * w, f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h); N.push(nx, f.n[0] * nh, f.n[1] * nh); U.push(0.5 + cx * w / STRAP.width, s / TILE); }
  });
  for (let k = 0; k + 1 < F.length; k++) for (let j = 0; j + 1 < m; j++) { const a = k * m + j, c = a + m; I.push(a, c, a + 1, a + 1, c, c + 1); }
  for (const k of [0, F.length - 1]) {
    const base = P.length / 3, f = F[k], out = k ? 1 : -1;
    for (let j = 0; j < m; j++) { const v = k * m + j; P.push(...P.slice(v * 3, v * 3 + 3)); N.push(0, f.t[0] * out, f.t[1] * out); U.push(U[v * 2], U[v * 2 + 1]); }
    for (let j = 1; j < m - 2; j++) k ? I.push(base, base + j + 1, base + j) : I.push(base, base + j, base + j + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

/** Lay a part drawn flat (x across, y along the strap from s0, z outward from the middle line) round the strap. */
function lay(g, at, s0) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const f = at(s0 + p.getY(i)), h = p.getZ(i), ny = n.getY(i), nz = n.getZ(i);
    p.setXYZ(i, p.getX(i), f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h); n.setXYZ(i, n.getX(i), f.t[0] * ny + f.n[0] * nz, f.t[1] * ny + f.n[1] * nz);
  }
  return g;
}

export function buildStrap({ M, report }) {
  const { at, halves, length, failures, summary } = solveStrap();
  report.strap = summary; report.warnings.push(...failures.map(f => `strap: ${f}`));
  const group = new THREE.Group(); group.name = 'strap';
  const buckle = new THREE.Group(); buckle.name = 'buckle'; group.add(buckle);
  const add = (g, m, name, into = group) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = !m.transparent; o.receiveShadow = true; into.add(o); return o; };
  const t0 = performance.now(), { map, normal } = weave(M), paintMs = performance.now() - t0;
  const cloth = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, normalMap: normal, roughness: 0.75, metalness: 0, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x8a8a8a) }); cloth.name = 'strap cloth';
  add(band(halves.twelve), cloth, 'strap, 12 o\'clock half');
  add(band(halves.six, 2.6), cloth, 'strap, 6 o\'clock half');

  // the holes in the 6 o'clock half: a dark well with a pressed rim
  const dark = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }); dark.name = 'strap holes';
  const lift = (s) => OVER * (1 - ease((s - AT.hinge - 1) / 8)) + T / 2;
  for (let i = 0; i <= AT.holes; i++) { const s = AT.hole + i * AT.holeStep; const g = new THREE.RingGeometry(0, 0.95, 28, 4), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, lift(s + p.getY(j)) + 0.03);      // follows the cloth where it steps down
    add(lay(g, at, s), dark, 'strap hole').castShadow = false;
  }

  const barM = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 1, roughness: 0.35 }); barM.name = 'strap spring bars';
  const [by, bz] = REAL.springBar();
  for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(BAR_R, BAR_R, REAL.between() + 0.4, 20).rotateZ(Math.PI / 2).translate(0, s * by, bz); add(g, barM, 'spring bar'); }

  /** A mark painted on a face: `paint` draws in millimetres, +y up; `turn` sets it to be read from 12 o'clock. */
  const mark = (w, h, z, s, turn, paint, color, name, into) => {
    const c = document.createElement('canvas'), k = 56; c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2); x.fillStyle = '#fff'; paint(x);
    const alphaMap = new THREE.CanvasTexture(c); alphaMap.anisotropy = M.maxAniso;
    const m = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.6, transparent: true, alphaMap, depthWrite: false }); m.name = name;
    const g = new THREE.PlaneGeometry(w, h); if (turn) g.rotateZ(Math.PI); add(lay(g.translate(0, 0, z), at, s), m, name, into);
  };

  // the keepers: polished loops, round two layers. h0 and h1 are the layers' faces
  const rr = (s, w, h0, h1, r) => { const a = w / 2; s.moveTo(-a + r, h0); s.lineTo(a - r, h0); s.quadraticCurveTo(a, h0, a, h0 + r); s.lineTo(a, h1 - r); s.quadraticCurveTo(a, h1, a - r, h1); s.lineTo(-a + r, h1); s.quadraticCurveTo(-a, h1, -a, h1 - r); s.lineTo(-a, h0 + r); s.quadraticCurveTo(-a, h0, -a + r, h0); return s; };
  const KW = 22.6, LEN = 2.5, WALL = 0.5;            // [V]
  const keeper = (s, h0, h1, name) => {
    const shape = rr(new THREE.Shape(), KW, h0 - WALL, h1 + WALL, 0.8); shape.holes.push(rr(new THREE.Path(), KW - 2 * 0.6, h0, h1, 0.35));
    const g = new THREE.ExtrudeGeometry(shape, { depth: LEN - 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -(LEN - 0.2) / 2);
    add(lay(g.rotateX(Math.PI / 2), at, s), M.polished, name); return h1 + WALL + 0.012;
  };
  const steel = 0x55575b, low = -T / 2 - 0.1, high = OVER + T / 2 + 0.12;
  mark(9, 2.2, keeper(AT.k007, low, high, 'keeper 007'), AT.k007, true, (x) => gunPath(x, 1.35), steel, 'keeper 007 mark');
  mark(21, 2.2, keeper(AT.kFirst, low, high, 'keeper FIRST LIGHT'), AT.kFirst, true, (x) => letters(x, 'FIRST LIGHT', 1.3, { weight: 600, fit: 18.6 }), steel, 'keeper FIRST LIGHT mark');
  const s6 = length - AT.from6.omega;
  mark(12, 2.2, keeper(s6, -OVER - T / 2 - 0.1, T / 2 + 0.12, 'keeper OMEGA'), s6, false, (x) => letters(x, 'OMEGA', 1.35, { weight: 400, fit: 8.6 }), steel, 'keeper OMEGA mark');

  // the buckle: a wide bar over the strap, waisted up to a point behind a raised Ω, arms falling away round the strap's
  // edges to the hinge under it, and the pin up through the hole on to the bar
  const ti = M.brushed.clone(); ti.color.multiplyScalar(0.86); ti.name = 'buckle titanium';
  const BW = 23.4, z0 = high + 0.02, z1 = z0 + 1.15, a = BW / 2;
  const bar = new THREE.Shape(); bar.moveTo(-a, 1.9); bar.lineTo(-0.95, 1.9); bar.lineTo(-0.95, 1.0); bar.lineTo(0.95, 1.0); bar.lineTo(0.95, 1.9); bar.lineTo(a, 1.9); bar.lineTo(a, -1.7);
  bar.bezierCurveTo(6.5, -1.8, 5.2, -3.3, 0, -3.35); bar.bezierCurveTo(-5.2, -3.3, -6.5, -1.8, -a, -1.7);
  const ext = { bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelOffset: -0.15, bevelSegments: 2, curveSegments: 20 };
  add(lay(new THREE.ExtrudeGeometry(bar, { depth: z1 - z0 - 0.3, ...ext }).translate(0, 0, z0 + 0.15), at, AT.buckle), ti, 'buckle bar', buckle);
  const L = AT.hinge - AT.buckle, side = [[-1.7, z1], [1.9, z1], [L * 0.55, 1.7], [L + 1.2, 0.75], [L + 1.2, -0.75], [L - 1.2, -0.75], [L * 0.5, 0.1], [1.2, z0 - 0.3], [-1.7, z0 - 0.3]];
  for (const q of [-1, 1]) {
    const arm = new THREE.ExtrudeGeometry(new THREE.Shape(side.map(([y, z]) => new THREE.Vector2(y, z))), { depth: 0.7, ...ext, curveSegments: 2 });
    arm.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))).translate(q > 0 ? a - 0.85 : -a + 0.15, 0, 0);
    add(lay(arm, at, AT.buckle), ti, 'buckle arm', buckle);
  }
  add(lay(new THREE.CylinderGeometry(0.5, 0.5, BW - 1, 16, 20).rotateZ(Math.PI / 2), at, AT.hinge), ti, 'buckle hinge', buckle);
  // the pin, a flat bar on a line of its own: from the hinge up through the hole and down on to the buckle's bar
  const h = AT.hole - AT.buckle, pin = smooth([[L, 0.35], [h + 1.5, 0.9], [h, 1.7], [h - 0.9, z1 + 0.1], [1.5, z1 + 0.05]], 0.25).points, bent = framed(pin), PG = [];
  const quad = (p, q, r, s) => PG.push(...p, ...q, ...r, ...p, ...r, ...s), P2 = (f, x, z) => [x, f.p[0] - f.n[0] * z, f.p[1] - f.n[1] * z];
  for (let i = 0; i + 1 < bent.length; i++) { const A = bent[i], B = bent[i + 1], c = [[-0.8, -0.4], [0.8, -0.4], [0.8, 0.4], [-0.8, 0.4]]; for (let k = 0; k < 4; k++) { const [x0, y0] = c[k], [x1, y1] = c[(k + 1) % 4]; quad(P2(A, x0, y0), P2(A, x1, y1), P2(B, x1, y1), P2(B, x0, y0)); } }
  { const E = bent[bent.length - 1]; quad(P2(E, -0.8, -0.4), P2(E, 0.8, -0.4), P2(E, 0.8, 0.4), P2(E, -0.8, 0.4)); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(PG, 3)); pg.computeVertexNormals(); pg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(PG.length / 3 * 2), 2));
  const pinM = M.polished.clone(); pinM.name = 'buckle pin'; pinM.side = THREE.DoubleSide;
  add(lay(pg, at, AT.buckle), pinM, 'buckle pin', buckle);
  const omega = new THREE.ExtrudeGeometry(new THREE.Shape(omegaOutline(2.5, 6).map(p => new THREE.Vector2(...p))), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 });
  add(lay(omega.rotateZ(Math.PI).translate(0, -1.05, z1), at, AT.buckle), M.polished, 'buckle omega', buckle);

  report.strap.paintMs = Math.round(paintMs);
  if (paintMs > 2000) report.warnings.push(`strap: painting took ${Math.round(paintMs)} ms, over 2000`);
  return { group };
}
