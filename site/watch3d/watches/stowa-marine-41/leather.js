// The black calf strap: two softly padded pieces with painted edges, a line of twisted black cord along each side, a warm grey-brown
// lining with the pressed script Stowa, punched holes and two keepers. Where everything lies comes from leather-band.js.
// Each piece is four sheets swept along its line: the outer leather, the two painted edges, the lining. The outer leather runs on round
// the spring bar (and round the end link on the short piece). Two sets of coordinates: uv repeats a tile of creases over the leather;
// uv1 is a plan of both pieces, which carries the shade in the grooves, the holes (cut out by alpha) and the script on the lining.
// [R] maker-gallery-2.png through its solved camera, strap-leather-black.png, maker-front.png; [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { SCRIPT } from './script-mark.js';
import { solveLeather } from './leather-band.js';

const TILE = 12.5, NAP = 9;                      // mm a tile of creases, and of the lining's grain, covers
const EDGE = 0.9;                               // [R] how far in from the side the painted edge begins
const GROOVE = { deep: 0.2, wide: 0.42 };       // [R] the cord lies in a groove
const CORD = { step: 1.05, len: 1.6, r: 0.29, slant: 0.36 };        // [R] outside: one turn of the twist after the other
const DASH = { step: 2.1, len: 1.7, r: 0.22, slant: 0.12 };         // [R] inside: single stitches with gaps
const FOLD = 5;                                 // [R] the black leather comes round the bar and 5 mm up the inside
const PRESS = { cap: 5.3, s: 18, x: 1.2 };      // [R] the script in the lining: capitals 5.3 tall, its middle's place
const ROWS = { side: 54.2, tack: 60.3, tip: 98.5 };                 // [R] where the side stitches end, and the cord round the short piece's end
const COLOR = { calf: 0x19191b, edge: 0x161617, lining: 0x8b7f75, thread: 0x1d1d1e };     // [R]

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const bell = (d, w) => Math.exp(-d * d / (w * w));

export function buildLeather({ M, F, report }) {
  const S = solveLeather(), o = S.o, group = new THREE.Group(), own = []; group.name = 'strap';
  const out = { calf: [], edge: [], lining: [], thread: [], steel: [], tube: [] };
  const P0 = -7, LEN = S.long + 3 - P0, HALF = o.width / 2 + 0.3;                 // the plan: mm along from P0, half a width
  const put = (g, uvs, uv1) => { g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); return g; };
  const col0 = o.width / 2 - EDGE, stitchX = o.width / 2 - o.stitchIn;            // places across are for the full width and shrink with it

  const pieces = {
    short: { row: 0.75, line: S.shortLine, half: (s) => S.width(s) / 2, end: S.uEnd, holes: [], stop: ROWS.side },
    long: { row: 0.25, line: S.longLine, half: S.longHalf, end: S.long, holes: S.holeS, stop: ROWS.tip },
  };
  for (const [name, p] of Object.entries(pieces)) {
    const pad = (s) => (o.padEnd + (o.pad - o.padEnd) * (1 - smooth((s - 22) / 34))) * smooth((s - 1.5) / 7);
    const tip = (s) => (name === 'long' ? smooth((o.tipL + 1 - (S.long - s)) / 3) : 0);
    /** The outer face over its edge height, at s and x (x at full width): the padding, the groove, the dents round the holes. */
    const swell = (s, x) => {
      const a = Math.abs(x) / stitchX, g = s < o.stitchAt - 1 || s > p.stop + 1 ? 0 : GROOVE.deep * bell(Math.abs(x) - stitchX, GROOVE.wide);
      let z = pad(s) * (a < 1 ? 1 - a ** 5 : 0) - g;
      for (const h of p.holes) { const d = Math.hypot(s - h, x); if (d < 4) z -= 0.42 * bell(Math.max(0, d - o.holeR * 0.8), 1.15); }
      return z * (1 - tip(s) * 0.6);
    };
    // --- the stations along the piece: round the bar, along it, and round the end link on the short one
    const list = [], bar = p.line(0), add = (s, c, n, along, round) => list.push({ s, c, n, along, round });
    const ring = (q, R, k) => (a) => { const c = Math.cos(a), t = Math.sin(a) * k; return { n: [q.N[0] * c + q.T[0] * t, q.N[1] * c + q.T[1] * t], c: [q.P[0] + R * (q.N[0] * c + q.T[0] * t), q.P[1] + R * (q.N[1] * c + q.T[1] * t)] }; };
    const round0 = ring(bar, o.barWrap, -1);
    for (const a of range(Math.PI, 0, 16).slice(0, -1)) { const r = round0(a); add(0, r.c, r.n, -a * o.barWrap, true); }
    const stops = new Set(range(0, p.end - (name === 'long' ? o.tipL : 0), 84).map((v) => +v.toFixed(3)));
    for (const h of p.holes) for (const d of range(-2.8, 2.8, 14)) if (h + d < S.long - o.tipL) stops.add(+(h + d).toFixed(3));
    if (name === 'long') for (const t of range(0, 1, 30)) stops.add(+(S.long - o.tipL * (1 - t) ** 1.9).toFixed(4));
    const along = [...stops].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.004);
    for (const s of along) { const q = p.line(s), t = S.faces(s).top - pad(s); add(s, [q.P[0] + q.N[0] * t, q.P[1] + q.N[1] * t], q.N, s, false); }
    if (name === 'short') { const q = p.line(p.end), f = S.faces(p.end), R = (f.top - pad(p.end) + f.under) / 2, m = (f.top - pad(p.end) - f.under) / 2, r1 = ring({ ...q, P: [q.P[0] + q.N[0] * m, q.P[1] + q.N[1] * m] }, R, 1); for (const a of range(0, Math.PI, 12).slice(1)) { const r = r1(a); add(p.end, r.c, r.n, p.end + a * R, true); } }
    const scale = (s) => Math.max(0.002, (p.half(s) - EDGE * Math.min(1, p.half(s) / 3)) / col0);
    const across = [...new Set([0, 0.5, 1, 1.5, 2.1, 3, 4.4, 6, 7.4, 8.1, ...[-0.65, -0.35, -0.15, 0, 0.15, 0.35, 0.6].map((d) => stitchX + d), col0].filter((v) => v <= col0 + 1e-9).flatMap((v) => [v, -v]))].sort((a, b) => a - b);
    const nj = across.length;

    /** A sheet with both sets of coordinates; the grid is turned over if it came out facing the line. */
    const sheet = (ni, nk, pos, uv, plan, away) => {
      let g = gridGeo(ni, nk, pos, uv); const k = (ni >> 1) * nk + (nk >> 1), n = g.attributes.normal, w = away(ni >> 1);
      if (n.getX(k) * w[0] + n.getY(k) * w[1] + n.getZ(k) * w[2] < 0) g = gridGeo(ni, nk, pos, uv, { flip: true });
      const b = new Float32Array(ni * nk * 2), q = [0, 0]; for (let i = 0; i < ni; i++) for (let j = 0; j < nk; j++) { plan(i, j, q); b[(i * nk + j) * 2] = (q[0] - P0) / LEN; b[(i * nk + j) * 2 + 1] = p.row + q[1] / (4 * HALF); }
      return put(g, uv, b);
    };
    out.calf.push(sheet(list.length, nj, (i, j, v) => {
      const t = list[i], x = across[j], z = t.round ? 0 : swell(t.s, x); v[0] = x * scale(t.s); v[1] = t.c[0] + t.n[0] * z; v[2] = t.c[1] + t.n[1] * z;
    }, (i, j, v) => { v[0] = list[i].along / TILE; v[1] = across[j] / TILE; }, (i, j, v) => { v[0] = list[i].along; v[1] = across[j]; }, (i) => [0, ...list[i].n]));

    // --- the painted edges, and the round ends of the wraps
    const ang = range(Math.PI / 2, -Math.PI / 2, 10), side = (s) => [p.half(s), p.half(s) - col0 * scale(s)];
    for (const k of [1, -1]) {
      out.edge.push(sheet(along.length, ang.length, (i, j, v) => {
        const s = along[i], q = p.line(s), f = S.faces(s), t = f.top - pad(s), m = (t - f.under) / 2, r = (t + f.under) / 2, [h, e] = side(s), z = m + r * Math.sin(ang[j]);
        v[0] = k * (h - e + e * Math.abs(Math.cos(ang[j])) ** 0.62); v[1] = q.P[0] + q.N[0] * z; v[2] = q.P[1] + q.N[1] * z;
      }, (i, j, v) => { v[0] = along[i] / TILE; v[1] = j / 40; }, (i, j, v) => { v[0] = P0 + 0.5; v[1] = 0; }, () => [k, 0, 0]));
      const cap = (r, R, A, s) => out.edge.push(sheet(A.length, 7, (i, j, v) => {
        const a = r(A[i]), d = R * Math.sin(Math.PI / 2 * j / 6), [h, e] = side(s), c = r.middle;
        v[0] = k * (h - e + e * Math.cos(Math.PI / 2 * j / 6) ** 0.62); v[1] = c[0] + a.n[0] * d; v[2] = c[1] + a.n[1] * d;
      }, (i, j, v) => { v[0] = i / 40; v[1] = j / 40; }, (i, j, v) => { v[0] = P0 + 0.5; v[1] = 0; }, () => [k, 0, 0]));
      cap(Object.assign((a) => round0(a), { middle: bar.P }), o.barWrap, range(0, Math.PI, 14), 0);
      if (name === 'short') { const q = p.line(p.end), f = S.faces(p.end), t = f.top - pad(p.end), m = (t - f.under) / 2, P = [q.P[0] + q.N[0] * m, q.P[1] + q.N[1] * m]; cap(Object.assign(ring({ ...q, P }, 1, 1), { middle: P }), (t + f.under) / 2, range(0, Math.PI, 14), p.end); }
    }
    // --- the lining, with a shallow groove for its stitches
    const inner = across.filter((_, j) => j % 2 === 0 || Math.abs(Math.abs(across[j]) - stitchX) < 0.4);
    out.lining.push(sheet(along.length, inner.length, (i, j, v) => {
      const s = along[i], q = p.line(s), z = -S.faces(s).under + (s > o.stitchAt && s < p.stop ? 0.07 * bell(Math.abs(inner[j]) - stitchX, 0.4) : 0);
      v[0] = inner[j] * scale(s); v[1] = q.P[0] + q.N[0] * z; v[2] = q.P[1] + q.N[1] * z;
    }, (i, j, v) => { v[0] = along[i] / NAP; v[1] = inner[j] / NAP; }, (i, j, v) => { v[0] = along[i]; v[1] = inner[j]; }, (i) => { const n = p.line(along[i]).N; return [0, -n[0], -n[1]]; }));
    // --- the walls of the holes
    for (const h of p.holes) out.tube.push(gridGeo(29, 3, (a, j, v) => {
      const b = TAU * a / 28, s = Math.min(S.long, h + o.holeR * Math.cos(b)), q = p.line(s), z = j === 0 ? S.faces(s).top - pad(s) + swell(s, 0) + 0.03 : j === 1 ? 0 : -S.faces(s).under - 0.01;
      v[0] = o.holeR * Math.sin(b); v[1] = q.P[0] + q.N[0] * z; v[2] = q.P[1] + q.N[1] * z;
    }));

    // --- the cord: half an egg for each turn of its twist, a little across the line, the ends sunk in the leather
    const lobe = (s, x, dx, face, c) => {                          // dx: the line runs across (1) or along (0)
      const N = 6, J = 5, base = (u, w) => (face > 0 ? S.faces(u).top - pad(u) + swell(u, w) : -S.faces(u).under - 0.03);
      const pos = (i, j, v) => {
        const t = 2 * i / N - 1, r = c.r * Math.sqrt(Math.max(0.0025, 1 - t * t)), a = Math.PI * (-0.12 + 1.24 * j / J), along = t * c.len / 2, off = r * Math.cos(a) + along * c.slant * face;
        const u = Math.min(p.end - 0.01, Math.max(0, s + (dx ? off : along))), w = x + (dx ? along : off), q = p.line(u), z = base(u, w) + face * (r * Math.sin(a) - 0.02 - 0.12 * t * t);
        v[0] = w * scale(u) ; v[1] = q.P[0] + q.N[0] * z; v[2] = q.P[1] + q.N[1] * z;
      };
      const q = p.line(s); out.thread.push(sheet(N + 1, J + 1, pos, (i, j, v) => { v[0] = i / N; v[1] = j / J; }, (i, j, v) => { v[0] = v[1] = 0; }, () => [0, q.N[0] * face, q.N[1] * face]));
    };
    for (const k of [1, -1]) {
      for (let s = o.stitchAt; s <= p.stop; s += CORD.step) lobe(s, k * stitchX, 0, 1, CORD);
      for (let s = o.stitchAt + 0.6; s <= p.stop; s += DASH.step) lobe(s, k * stitchX, 0, -1, DASH);
    }
    if (name === 'short') {
      for (let x = -stitchX + 1; x < stitchX - 0.5; x += DASH.step) lobe(ROWS.side, x, 1, -1, DASH);
      for (const f of [1, -1]) for (let x = -col0 + 0.3; x <= col0; x += CORD.step) lobe(ROWS.tack, x, 1, f, CORD);
      const q = p.line(ROWS.tack), f = S.faces(ROWS.tack), h = p.half(ROWS.tack), t = f.top - pad(ROWS.tack);        // and round the edges
      for (const k of [1, -1]) for (const a of range(-0.5, 0.5, 2)) out.thread.push(put(new THREE.SphereGeometry(1, 8, 6).scale(0.26, 0.26, 0.62).rotateX(0.3 * k).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, q.T[0], q.T[1]), new THREE.Vector3(0, q.N[0], q.N[1]))).translate(k * (h - 0.05), q.P[0] + q.N[0] * ((t - f.under) / 2 + a * 1.5), q.P[1] + q.N[1] * ((t - f.under) / 2 + a * 1.5)), 0, new Float32Array(63 * 2)));
    }
    // --- the little lever of the quick-release bar, on the leather's return
    const kx = name === 'short' ? 1 : -1, s = 1.7, q = p.line(s), u = -S.faces(s).under;
    const knob = lathe([[[0.35, 0], [0.35, 0.3]], [[0.35, 0.3], [0.62, 0.34], [0.7, 0.45], [0.66, 0.62], [0.4, 0.74], [0, 0.78]]], { segs: 20 }), n = new THREE.Vector3(0, -q.N[0], -q.N[1]);
    out.steel.push(knob.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(kx * (o.width / 2 - 2.6), q.P[0] + q.N[0] * u, q.P[1] + q.N[1] * u));
  }

  // --------------------------------------------------------------------------------------------------- the two keepers
  for (const u of S.keeperU) {
    const q = S.loop(u), s = 2 * S.half - u, T = o.keeperT, w = o.keeperW / 2, hx = S.width(u) / 2 + 0.28, low = -S.faces(u).under - 0.14, high = S.lift(s) + S.faces(s).top + 0.12, R = 1.3, path = [], e = 0.36;
    const corner = (cx, cy, a) => { for (const b of range(a, a + Math.PI / 2, 8)) path.push([cx + R * Math.cos(b), cy + R * Math.sin(b), Math.cos(b), Math.sin(b)]); };
    const straight = (x0, x1, y, ny) => { for (const x of range(x0, x1, 5).slice(1, -1)) path.push([x, y, 0, ny]); };
    corner(hx - R, low + R, -Math.PI / 2); corner(hx - R, high - R, 0); straight(hx - R, R - hx, high, 1); corner(R - hx, high - R, Math.PI / 2); corner(R - hx, low + R, Math.PI); straight(R - hx, hx - R, low, -1);
    // its section, once round: the outer face a little rounded, painted edges, the inner face
    const sec = [], bow = (a) => T - 0.12 * (a / w) ** 2;
    for (const a of range(-(w - e), w - e, 8)) sec.push([a, bow(a)]);
    const n = path.length, run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(path[i % n][0] - path[i - 1][0], path[i % n][1] - path[i - 1][1]));
    const pos = (list) => (i, j, v) => { const c = path[i % n], [a, d] = list[j], x = c[0] + c[2] * d, y = c[1] + c[3] * d; v[0] = x; v[1] = q.P[0] + q.N[0] * y + q.T[0] * a; v[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const top = path.findIndex((c) => c[3] > 0.999) + 3;
    const band = (list, to, dir) => {
      const make = (flip) => gridGeo(n, list.length, pos(list), (i, j, v) => { v[0] = run[i] / TILE + 0.3; v[1] = list[j][0] / TILE; }, { closedI: true, flip });
      let g = make(false); const k = top * list.length + (list.length >> 1), N = g.attributes.normal, d = dir[0] * (N.getY(k) * q.N[0] + N.getZ(k) * q.N[1]) + dir[1] * (N.getY(k) * q.T[0] + N.getZ(k) * q.T[1]); if (d < 0) g = make(true);
      const b = new Float32Array(g.attributes.uv.count * 2); for (let i = 0; i < b.length; i += 2) { b[i] = 0.5 / LEN; b[i + 1] = 0.5; } to.push(put(g, 0, b));      // a plain spot of the plan
    };
    band(sec, out.calf, [1, 0]);
    for (const k of [1, -1]) band([...range(0, Math.PI / 2, 5).map((a) => [k * (w - e + e * Math.sin(a)), bow(w - e) - e * (1 - Math.cos(a))]), [k * w, 0.15], [k * (w - 0.12), 0]], out.edge, [0.2, k]);
    band([[-w + 0.12, 0], [w - 0.12, 0]], out.edge, [-1, 0]);
  }

  // --------------------------------------------------------------------------------------------------- maps
  const r = rng(1927), began = performance.now();
  const noise = (size, cells) => { const g = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1), a = new Float32Array(size * size);
    for (let y = 0; y < size; y++) { const v = y / size * cells, j = Math.floor(v), b = smooth(v - j), j0 = j % cells * cells, j1 = (j + 1) % cells * cells; for (let x = 0; x < size; x++) { const u = x / size * cells, i = Math.floor(u), t = smooth(u - i), i0 = i % cells, i1 = (i + 1) % cells; a[y * size + x] = (g[j0 + i0] * (1 - t) + g[j0 + i1] * t) * (1 - b) + (g[j1 + i0] * (1 - t) + g[j1 + i1] * t) * b; } }
    return a; };
  const texture = (size, fill, srgb) => { const t = new THREE.DataTexture(fill, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; own.push(t); return t; };
  /** A normal map from heights in mm over a tile of `mm`. */
  const slopes = (size, mm, ht) => { const n = new Uint8Array(size * size * 4), k = size / mm / 2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = -(ht[y * size + (x + 1) % size] - ht[y * size + (x + size - 1) % size]) * k, b = -(ht[(y + 1) % size * size + x] - ht[(y + size - 1) % size * size + x]) * k, l = Math.hypot(a, b, 1), e = (y * size + x) * 4; n[e] = (a / l * 0.5 + 0.5) * 255; n[e + 1] = (b / l * 0.5 + 0.5) * 255; n[e + 2] = (0.5 / l + 0.5) * 255; n[e + 3] = 255; }
    return texture(size, n); };
  // the calf's creases [R]: a net of fine folds, half a millimetre to one apart, longer across the strap, some deep and some hardly there
  const Z = 1024, NX = 26, NY = 19, seedX = Float32Array.from({ length: NX * NY }, () => r()), seedY = Float32Array.from({ length: NX * NY }, () => r()), warp = noise(Z, 40), warp2 = noise(Z, 40), force = noise(Z, 22), soft = noise(Z, 60), pore = noise(Z, 230), ht = new Float32Array(Z * Z);
  for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) {
    const k = y * Z + x, u = x / Z * NX + warp[k] * 0.32, v = y / Z * NY + warp2[k] * 0.32, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = ((j + q + NY) % NY) * NX + (i + p + NX) % NX, d = (i + p + seedX[c] - u) ** 2 + (j + q + seedY[c] - v) ** 2; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const gap = Math.sqrt(b) - Math.sqrt(a);
    ht[k] = -0.03 * Math.exp(-((gap / 0.13) ** 2)) * Math.max(0.12, 0.55 + force[k] * 0.75) + 0.012 * Math.min(1, gap) + soft[k] * 0.004 + pore[k] * 0.0022;
  }
  const crease = slopes(Z, TILE, ht);
  const Q = 512, nap = noise(Q, 120), nap2 = noise(Q, 34), lin = new Float32Array(Q * Q); for (let i = 0; i < lin.length; i++) lin[i] = nap[i] * 0.006 + nap2[i] * 0.006;
  const grain = slopes(Q, NAP, lin);

  const W = 4096, H = 1700, kx = W / LEN, ky = H / (4 * HALF);
  const plan = (ground, draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = ground; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    for (const name of ['short', 'long']) { x.save(); x.setTransform(kx, 0, 0, -ky, -P0 * kx, (1 - pieces[name].row) * H); draw(x, name, pieces[name]); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (const h of pieces[name].holes) { x.beginPath(); x.arc(h, 0, o.holeR, 0, TAU); x.fill(); } x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.anisotropy = M.maxAniso; own.push(t); return t; };
  const rows = (x, p, w, style) => { x.strokeStyle = style; x.lineWidth = w; for (const k of [1, -1]) { x.beginPath(); x.moveTo(o.stitchAt - 0.5, k * stitchX); x.lineTo(p.stop + 0.5, k * stitchX); x.stroke(); } };
  const shade = plan('#fff', (x, name, p) => {
    for (const [w, a] of [[1.5, 0.14], [1.1, 0.2], [0.8, 0.25]]) rows(x, p, w, `rgba(0,0,0,${a})`);
    for (const h of p.holes) { const g = x.createRadialGradient(h, 0, o.holeR * 0.9, h, 0, 2.6); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(0.35, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(h, 0, 2.6, 0, TAU); x.fill(); }
  });
  const inside = plan('#fff', (x, name, p) => {
    for (const [w, a] of [[1.1, 0.12], [0.7, 0.2]]) rows(x, p, w, `rgba(30,22,16,${a})`);
    // the black leather's return at the bar and at the end link
    x.fillStyle = '#2a2a2c'; x.fillRect(-8, -HALF, FOLD + 8, 2 * HALF); if (name === 'short') x.fillRect(ROWS.tack + 0.3, -HALF, 20, 2 * HALF);
    // the script: a pressed outline. Its tops lie towards 9 o'clock at 12 and towards 3 at 6, so that it reads from the wrist on both
    const up = name === 'short' ? -1 : 1; x.save(); x.transform(-PRESS.cap, 0, 0, up * PRESS.cap, PRESS.s, -up * PRESS.x);
    const path = new Path2D(); for (const { p: q } of SCRIPT) { for (let i = 0; i < q.length; i += 2) if (i) path.lineTo(q[i], q[i + 1]); else path.moveTo(q[0], q[1]); path.closePath(); }
    x.fillStyle = 'rgba(60,45,35,0.06)'; x.fill(path, 'evenodd');
    x.translate(0.007, 0.007); x.strokeStyle = 'rgba(255,250,240,0.5)'; x.lineWidth = 0.02; x.stroke(path); x.translate(-0.007, -0.007); x.strokeStyle = 'rgba(48,36,28,0.72)'; x.lineWidth = 0.019; x.stroke(path);
    x.restore();
  });
  report.leatherPaintMs = Math.round(performance.now() - began);

  // --------------------------------------------------------------------------------------------------- materials and meshes
  const mat = (m) => { own.push(m); return m; };
  const calf = mat(new THREE.MeshPhysicalMaterial({ color: COLOR.calf, map: shade, alphaTest: 0.5, normalMap: crease, metalness: 0, roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.45 }));
  const lining = mat(new THREE.MeshStandardMaterial({ color: COLOR.lining, map: inside, alphaTest: 0.5, normalMap: grain, metalness: 0, roughness: 0.92 }));
  const paint = mat(new THREE.MeshPhysicalMaterial({ color: COLOR.edge, metalness: 0, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }));
  const thread = mat(new THREE.MeshPhysicalMaterial({ color: COLOR.thread, metalness: 0, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 }));
  const wall = mat(new THREE.MeshStandardMaterial({ color: 0x131314, metalness: 0, roughness: 0.9, side: THREE.DoubleSide }));
  const add = (list, m, name, cast = true) => { const o3 = new THREE.Mesh(merge(list), m); o3.name = name; o3.castShadow = cast; o3.receiveShadow = true; group.add(o3); return o3; };
  add(out.calf, calf, 'strap leather'); add(out.lining, lining, 'strap lining', false); add(out.edge, paint, 'strap edges');
  add(out.thread, thread, 'strap stitches', false); add(out.tube, wall, 'strap holes', false); add(out.steel, F.steel, 'strap levers', false);
  return { group, dispose: () => { for (const m of own) m.dispose(); } };
}
