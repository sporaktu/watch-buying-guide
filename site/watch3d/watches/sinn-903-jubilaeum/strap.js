// The light brown shell cordovan strap from the box: two padded pieces with cream saddle stitching and dark painted edges,
// and the two keepers. Where it runs and how thick it is come from strapband.js; the pin buckle on its end is buckle.js.
//
// A piece is swept along its line from cross-sections: a flat stitched margin, a shoulder and the padding between; a
// rounded painted edge down each side; the lining underneath. At the spring bar the leather wraps round the bar, at the
// buckle the short piece's end is folded round the pivot bar and cut away in the middle for the tang. The holes in the
// long piece are real: the skin and the lining are cut by the map's alpha and a dark tube joins them.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { solveStrap, strapFaces, strapWidth, longHalf } from './strapband.js';

const TAN = [138, 96, 65], TAN_DEEP = [110, 73, 47];        // [R] box picture: (164,115,78) in the light, (139,88,49) out of it
const THREAD = 0xe6dccb, EDGE = 0x1d1815, LINING = 0x98795a;  // [R] cream thread, dark edge paint; [E] the lining
const EDGE_R = 0.35, FOLD_IN = 6, FLAP = 8;                   // [E] edge rounding; the rise to the fold; the flap folded back
const MAP = { w: 4096, h: 1536, s0: -4, len: 122, half: 11.4 };   // two strips, short piece above, long below

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; };

/** gridGeo, wound to face the way out(i, j) points, with tangents along its uv's u where the map has relief. */
function sheet(ni, nj, pos, uv, out, tangents = false) {
  let g = gridGeo(ni, nj, pos, uv);
  const mi = ni >> 1, mj = nj >> 1, k = (mi * nj + mj) * 3, n = g.attributes.normal.array, o = out(mi, mj);
  if (n[k] * o[0] + n[k + 1] * o[1] + n[k + 2] * o[2] < 0) g = gridGeo(ni, nj, pos, uv, { flip: true });
  if (tangents) {
    const p = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, T = new Float32Array(ni * nj * 4);
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const a = (Math.min(ni - 1, i + 1) * nj + j) * 3, b = (Math.max(0, i - 1) * nj + j) * 3, q = i * nj + j, c = q * 3;
      const t = [p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]], d = t[0] * N[c] + t[1] * N[c + 1] + t[2] * N[c + 2];
      for (let m = 0; m < 3; m++) t[m] -= d * N[c + m];
      const l = Math.hypot(...t) || 1;
      // v grows with x: the sign that makes cross(N, T) * w point along +x
      const s = N[c + 1] * t[2] - N[c + 2] * t[1];
      T.set([t[0] / l, t[1] / l, t[2] / l, s >= 0 ? 1 : -1], q * 4);
    }
    void U;
    g.setAttribute('tangent', new THREE.BufferAttribute(T, 4));
  }
  return g;
}

export async function buildStrap({ F, M, report }) {
  void F;
  const S = solveStrap(), o = S.o, group = new THREE.Group();
  group.name = 'strap';
  report.warnings.push(...S.failures.map(f => `strap: ${f}`));
  report.strap = S.summary;

  // ---------------------------------------------------------------- the two pieces as cross-sections
  const faces = {
    short: (s) => { const f = strapFaces(s, o), r = smooth((s - (S.uP - FOLD_IN)) / FOLD_IN), b = smooth((s - (S.uP - FLAP)) / FLAP);
      return { top: f.top + (o.foldR - f.top) * r, pad: f.pad, under: f.under + (s > S.uP - FLAP ? 0.12 + (o.foldR - 0.12 - f.under) * b : 0) }; },
    long: (s) => strapFaces(s, o),
  };
  const lines = { short: S.shortLine, long: S.longLine };
  const at = (piece, s, x, off, out) => { const q = lines[piece](s); out[0] = x; out[1] = q.P[0] + q.N[0] * off; out[2] = q.P[1] + q.N[1] * off; };
  const nrm = (piece, s, k) => { const q = lines[piece](s); return [0, q.N[0] * k, q.N[1] * k]; };
  const uvOf = (piece, s, x, out) => { out[0] = (s - MAP.s0) / MAP.len; out[1] = (piece === 'short' ? 0.75 : 0.25) + x / (4 * MAP.half); };
  /** Padding: none on the margin, full past the shoulder. h is the half width there. */
  const padAt = (h, x) => smooth((h - Math.abs(x) - o.padMargin) / o.padShoulder);

  // the outline: where each piece's edge runs, with its normal, from the bar to the end
  const outline = (piece) => {
    const L = [];
    if (piece === 'short') for (const s of [...range(0, S.uP - o.slotBack - 0.4, 62), ...range(S.uP - o.slotBack, S.uP, 26)]) L.push([s, strapWidth(s, o) / 2]);
    else { const a = o.long - o.tip; for (const s of range(0, a - 0.6, 92)) L.push([s, longHalf(s, o)]); for (const t of range(0, 1, 40)) { const s = a + o.tip * (1 - Math.pow(1 - t, 2.2)); L.push([s, longHalf(s, o)]); } }
    return L.map(([s, h], i) => {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const last = piece === 'long' && i === L.length - 1;
      return { s, h, ns: last ? 1 : -(b[1] - a[1]) / l, nx: last ? 0 : (b[0] - a[0]) / l };
    });
  };
  const inset = (p, d) => [p.s - p.ns * d, Math.max(0, p.h - p.nx * d)];

  const skin = [], lining = [], edge = [], tube = [];
  const COLS = range(0, 1, 26);
  const slotStart = S.uP - o.slotBack;
  /** Half the slot's width at s on the short piece: a round end, then parallel. */
  const slotAt = (s) => { const d = s - slotStart; return d <= 0 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot * o.slot - (o.slot - d) ** 2); };

  for (const piece of ['short', 'long']) {
    const O = outline(piece), f = faces[piece], ni = O.length;
    const rows = O.map(p => { const [s, h] = inset(p, EDGE_R); return { s, h, full: p.h }; });
    const from = piece === 'short' ? (s) => slotAt(s) : () => 0;
    for (const side of [1, -1]) {
      const X = (r, j) => { const a = from(r.s); return side * (a + (r.h - a) * COLS[j]); };
      skin.push(sheet(ni, COLS.length, (i, j, out) => { const r = rows[i], x = X(r, j), q = f(r.s); at(piece, r.s, x, q.top + q.pad * padAt(r.full, x), out); }, (i, j, u) => uvOf(piece, rows[i].s, X(rows[i], j), u), (i) => nrm(piece, rows[i].s, 1), true));
      const nl = 5, XL = (r, j) => { const a = from(r.s); return side * (a + (r.h - a) * j / (nl - 1)); };
      lining.push(sheet(ni, nl, (i, j, out) => { const r = rows[i]; at(piece, r.s, XL(r, j), -f(r.s).under, out); }, (i, j, u) => uvOf(piece, rows[i].s, XL(rows[i], j), u), (i) => nrm(piece, rows[i].s, -1)));
      // the edge: a rounded corner, the wall, a rounded corner
      const prof = []; for (const a of range(0, 90, 5)) prof.push([a, 1]); for (const a of range(90, 0, 5)) prof.push([a, -1]);
      edge.push(sheet(ni, prof.length, (i, j, out) => {
        const p = O[i], q = f(p.s), [a, k] = prof[j], c = Math.cos(a * Math.PI / 180), sn = Math.sin(a * Math.PI / 180), d = EDGE_R * (1 - sn);
        const [s, h] = inset(p, d);
        at(piece, s, side * h, k > 0 ? q.top - EDGE_R * (1 - c) : -q.under + EDGE_R * (1 - c), out);
      }, null, (i) => [side * Math.max(0.2, O[i].nx), 0, 0]));
      // round the spring bar, and on the short piece round the buckle's bar
      const wraps = [{ s: 0, R: o.barWrap, dir: -1, x0: 0 }];
      if (piece === 'short') wraps.push({ s: S.uP, R: o.foldR, dir: 1, x0: o.slot });
      for (const w of wraps) {
        const q = lines[piece](w.s), h = strapWidth(w.s, o) / 2, A = range(0, Math.PI, 18);
        const put = (a, r, x, out) => { const c = Math.cos(a) * r, t = Math.sin(a) * r * w.dir; out[0] = x; out[1] = q.P[0] + q.N[0] * c + q.T[0] * t; out[2] = q.P[1] + q.N[1] * c + q.T[1] * t; };
        const outw = (a) => { const t = [0, 0, 0]; put(a, 1, 0, t); return [0, t[1] - q.P[0], t[2] - q.P[1]]; };
        const wx = (j) => side * (w.x0 + (h - EDGE_R - w.x0) * j / 6);
        skin.push(sheet(A.length, 7, (i, j, out) => put(A[i], w.R, wx(j), out), (i, j, u) => uvOf(piece, w.s + w.dir * Math.min(3.5, A[i] * w.R), wx(j), u), (i) => outw(A[i]), true));
        const cp = [...range(0, 90, 5).map(a => [h - EDGE_R * (1 - Math.sin(a * Math.PI / 180)), w.R - EDGE_R * (1 - Math.cos(a * Math.PI / 180))]), [h, 0.02]];
        edge.push(sheet(A.length, cp.length, (i, j, out) => put(A[i], cp[j][1], side * cp[j][0], out), null, () => [side, 0, 0]));
        if (w.x0) edge.push(sheet(A.length, 2, (i, j, out) => put(A[i], j ? w.R : 0.02, side * w.x0, out), null, () => [-side, 0, 0]));
      }
      if (piece === 'short') {   // the slot's walls
        const s = range(0, 1, 22).map(t => slotStart + o.slotBack * t * t);
        edge.push(sheet(s.length, 2, (i, j, out) => { const q = f(s[i]); at(piece, s[i], side * slotAt(s[i]), j ? q.top + q.pad : -q.under, out); }, null, () => [-side, 0, 0]));
      }
    }
  }
  // the holes' walls
  for (const s of S.holeS) {
    const q = strapFaces(s, o), A = 26, r = o.holeR + 0.02;
    const h = longHalf(s, o), top = q.top + q.pad * padAt(h, 0);
    tube.push(gridGeo(A + 1, 2, (i, j, out) => { const a = 2 * Math.PI * i / A; at('long', s + r * Math.cos(a), r * Math.sin(a), j ? top : -q.under, out); }, null, {}));
  }

  // ---------------------------------------------------------------- the stitching
  const thread = [], pits = { short: [], long: [] };
  const stitchLine = (piece, side) => {   // the thread's line as points [s, x], inset from the outline
    const P = outline(piece).map(p => { const [s, h] = [p.s - p.ns * o.stitchIn, p.h - p.nx * o.stitchIn]; return [s, h]; }).filter(p => p[1] > 0.6 && p[0] >= o.tackAt);
    return P.filter(p => piece === 'long' || p[0] <= S.uP - o.shortStitchEnd).map(([s, h]) => [s, side * h]);
  };
  const sew = (piece, side) => {
    const P = stitchLine(piece, side), acc = [0];
    for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const total = acc[acc.length - 1], n = Math.round(total / o.stitch), step = total / n;
    const point = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
    const one = (c, dir, len) => {
      const lean = side * 0.16, d = [dir[0] * Math.cos(lean) - dir[1] * Math.sin(lean), dir[0] * Math.sin(lean) + dir[1] * Math.cos(lean)], e = [-d[1], d[0]];
      const wide = 0.33, tall = 0.27, q = faces[piece](c[0]);
      thread.push(sheet(11, 9, (i, j, out) => {
        const a = -1 + 2 * i / 10, w = Math.sqrt(Math.max(0, 1 - a ** 6)), b = Math.PI * j / 8, l = a * len / 2;
        const s = c[0] + d[0] * l + e[0] * wide * w * Math.cos(b), x = c[1] + d[1] * l + e[1] * wide * w * Math.cos(b), h = strapWidth(s, o) / 2;
        const f = faces[piece](s);
        at(piece, s, x, f.top + f.pad * padAt(Math.max(h, Math.abs(x)), x) + tall * (w * Math.sin(b) - 0.35 * a * a) - 0.03, out);
      }, null, () => nrm(piece, c[0], 1)));
      for (const k of [-1, 1]) pits[piece].push([c[0] + d[0] * k * len / 2, c[1] + d[1] * k * len / 2]);
      void q;
    };
    for (let k = 0; k < n; k++) {
      const a = point(k * step), b = point((k + 1) * step), l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tack = k === 0 || (piece === 'short' && k === n - 1);
      if (tack) for (const t of [-0.32, 0.32]) one([c[0] - dir[1] * t, c[1] + dir[0] * t], dir, step * 0.8); else one(c, dir, step * 0.8);
    }
    return P;
  };
  const grooves = [];
  for (const piece of ['short', 'long']) for (const side of [1, -1]) grooves.push([piece, sew(piece, side)]);

  // ---------------------------------------------------------------- the keepers
  const keeper = [], keeperEdge = [];
  for (const back of o.keepers) {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, half = strapWidth(u, o) / 2 + 0.35;
    const low = -strapFaces(u, o).under - 0.15, hi = S.lift(s) + strapFaces(s, o).top + strapFaces(s, o).pad + 0.12, R = 1.3;
    // the band's inner path round both pieces, anticlockwise in (x, off), with its outward normals
    const path = [];
    for (const [cx, cy, a0] of [[half - R, hi - R, 0], [-half + R, hi - R, 90], [-half + R, low + R, 180], [half - R, low + R, 270]])
      for (const a of range(a0, a0 + 90, 7)) { const r = a * Math.PI / 180; path.push([cx + R * Math.cos(r), cy + R * Math.sin(r), Math.cos(r), Math.sin(r)]); }
    // long flat runs between the corners need points of their own for the slight crown
    const full = []; path.forEach((p, i) => { const n = path[(i + 1) % path.length], l = Math.hypot(n[0] - p[0], n[1] - p[1]); full.push(p); if (l > 2) for (let k = 1; k < 8; k++) full.push(p.map((v, c) => v + (n[c] - v) * k / 8)); });
    full.push(full[0]);
    const w = o.keeperW / 2, T = o.keeperT;
    const pos = (i, a, t, out) => { const p = full[i], swell = p[3] > 0.99 ? 0.12 * (1 - (p[0] / half) ** 2) : 0, x = p[0] + p[2] * t, y = p[1] + p[3] * (t + swell); out[0] = x; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const outw = (i) => { const p = full[i]; return [p[2], q.N[0] * p[3], q.N[1] * p[3]]; };
    // across the band: a flat strip, a pressed line along each edge, the edge itself rounded and painted
    const face = []; for (const a of range(-1, 1, 28)) { const d = (Math.abs(a) * (w - 0.3) - (w - 1.05)) / 0.16; face.push([a * (w - 0.3), T - 0.09 * Math.exp(-d * d)]); }
    keeper.push(sheet(full.length, face.length, (i, j, out) => pos(i, face[j][0], face[j][1], out), (i, j, t) => { t[0] = 0.02 + 0.9 * i / full.length; t[1] = 0.75 + face[j][0] / (4 * MAP.half); }, outw, true));
    for (const k of [1, -1]) {
      const e = [...range(0, 90, 4).map(a => [w - 0.3 + 0.3 * Math.sin(a * Math.PI / 180), T - 0.3 + 0.3 * Math.cos(a * Math.PI / 180)]), [w, 0]];
      keeperEdge.push(sheet(full.length, e.length, (i, j, out) => pos(i, k * e[j][0], e[j][1], out), null, () => [0, q.T[0] * k, q.T[1] * k]));
    }
  }

  // ---------------------------------------------------------------- the leather
  const px = MAP.w / MAP.len, py = MAP.h / (4 * MAP.half);
  const c = document.createElement('canvas'); c.width = MAP.w; c.height = MAP.h;
  const x = c.getContext('2d', { willReadFrequently: true });
  // shell cordovan has no grain: slow clouds of lighter and darker tan, and long faint streaks from the glazing
  const R = rng(903), N = 96, noise = Array.from({ length: N * N }, () => R());
  const cloud = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j), g = (p, q) => noise[(((q % N) + N) % N) * N + ((p % N) + N) % N]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  const sw = 512, sh = 192, small = document.createElement('canvas'); small.width = sw; small.height = sh;
  const y = small.getContext('2d', { willReadFrequently: true }), im = y.createImageData(sw, sh);
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
    const u = i / sw * MAP.len, v = j / sh * 4 * MAP.half, t = 0.55 * cloud(u / 9, v / 5) + 0.3 * cloud(u / 3 + 40, v / 1.6 + 11) + 0.15 * cloud(u / 14 + 7, v / 0.5 + 3);
    const k = Math.min(1, Math.max(0, (t - 0.25) * 1.1));
    for (let q = 0; q < 3; q++) im.data[(j * sw + i) * 4 + q] = TAN_DEEP[q] + (TAN[q] - TAN_DEEP[q]) * (0.45 + 0.75 * k);
    im.data[(j * sw + i) * 4 + 3] = 255;
  }
  y.putImageData(im, 0, 0);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(small, 0, 0, MAP.w, MAP.h);
  // canvas y runs down and the texture is flipped, so x (mm) grows upward on the canvas
  const cx = (s) => (s - MAP.s0) * px, cy = (piece, v) => MAP.h * (piece === 'short' ? 0.25 : 0.75) - v * py;
  const H = document.createElement('canvas'), hs = 0.5; H.width = MAP.w * hs; H.height = MAP.h * hs;
  const z = H.getContext('2d', { willReadFrequently: true }); z.fillStyle = '#fff'; z.fillRect(0, 0, H.width, H.height); z.scale(hs, hs);
  for (const [piece, P] of grooves) for (const [g, style, wide] of [[x, 'rgba(70,38,18,0.28)', 0.95], [z, 'rgba(0,0,0,0.5)', 0.9]]) {
    g.strokeStyle = style; g.lineWidth = wide * py; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    P.forEach(([s, v], i) => (i ? g.lineTo(cx(s), cy(piece, v)) : g.moveTo(cx(s), cy(piece, v)))); g.stroke();
  }
  for (const piece of ['short', 'long']) for (const [s, v] of pits[piece]) for (const [g, style, r] of [[x, 'rgba(40,20,10,0.8)', 0.3], [z, 'rgba(0,0,0,0.6)', 0.4]]) { g.fillStyle = style; g.beginPath(); g.ellipse(cx(s), cy(piece, v), r * px, r * py, 0, 0, 7); g.fill(); }
  for (const s of S.holeS) {
    x.fillStyle = 'rgba(45,24,12,0.55)'; x.beginPath(); x.ellipse(cx(s), cy('long', 0), 1.12 * px, 1.12 * py, 0, 0, 7); x.fill();
    x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx(s), cy('long', 0), o.holeR * px, o.holeR * py, 0, 0, 7); x.fill(); x.restore();
    z.fillStyle = 'rgba(0,0,0,0.5)'; z.beginPath(); z.ellipse(cx(s), cy('long', 0), 1.25 * px, 1.25 * py, 0, 0, 7); z.fill();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  // relief from the grooves and pits, as slopes in millimetres
  const W = H.width, Hh = H.height, src = z.getImageData(0, 0, W, Hh).data, nrmC = document.createElement('canvas'); nrmC.width = W; nrmC.height = Hh;
  const nx = nrmC.getContext('2d'), ni = nx.createImageData(W, Hh), DEEP = 0.14, hx = px * hs, hy = py * hs;
  const ht = (i, j) => src[(Math.min(Hh - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) * 4] / 255 * DEEP;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const a = -(ht(i + 2, j) - ht(i - 2, j)) / 4 * hx, b = (ht(i, j + 2) - ht(i, j - 2)) / 4 * hy, m = Math.hypot(a, b, 1), k = (j * W + i) * 4;
    ni.data[k] = (a / m * 0.5 + 0.5) * 255; ni.data[k + 1] = (b / m * 0.5 + 0.5) * 255; ni.data[k + 2] = (0.5 / m + 0.5) * 255; ni.data[k + 3] = 255;
  }
  nx.putImageData(ni, 0, 0);
  const normalMap = new THREE.CanvasTexture(nrmC); normalMap.anisotropy = M.maxAniso;

  const leather = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, normalMap, roughness: 0.46, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.3, alphaTest: 0.5 });
  const liningMat = new THREE.MeshStandardMaterial({ color: LINING, alphaMap: null, map, roughness: 0.8, metalness: 0, alphaTest: 0.5 });
  liningMat.color.set(0xf2e2d0);
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: EDGE, roughness: 0.5, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x3a2214, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  const threadMat = new THREE.MeshStandardMaterial({ color: THREAD, roughness: 0.75, metalness: 0 });
  group.add(
    mesh(merge([...skin, ...keeper]), leather, 'strap-leather'), mesh(merge(lining), liningMat, 'strap-lining'),
    mesh(merge([...edge, ...keeperEdge]), edgeMat, 'strap-edges'), mesh(merge(tube), holeMat, 'strap-holes'), mesh(merge(thread), threadMat, 'strap-stitching'),
  );
  bothSides(group, 'strap-leather', 'strap-edges');      // the free keeper stands open once the strap is off the wrist
  return { group };
}
