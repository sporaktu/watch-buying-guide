// The case back: closed steel. From outside in: a wide band falling from the case's underside, brushed round; a narrow
// cone; the ring of pointed teeth the opening tool grips; and a flat centre brushed in straight lines, with Tudor's
// lettering engraved in a ring between two fine circles.
//
// Radii: read off fratello_caseback_01.jpg (a 36 mm steel Royal), unrolled and scaled to the 40. The whole ring is read off a
// second picture, teddy_Tudor_Royal_36mm_TT_M2836C1A3_0002_6.jpg: shield, TUDOR GENEVE, shield, CALIBRE MANUFACTURE, twice
// round. A dealer's picture of a 40 (M2840D1A0-0004, taken with the band unhooked) reads the same. Beside the ring, on the case itself, stands the
// reference without its M and its last four: 2840D1A0 there, 2836C1A3 on the picture of the 36.
//
// Built facing +Z in a group turned half a turn about the 12-6 line, so here +X is on the right as you look at the back
// with 12 up, and a height h is -z on the watch.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, TAU, DEG, BRUSH_TILE } from '../../kit/geo.js';
import { drawShield } from './emblem.js';
import { wearer } from './finish.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;

  const TOP = -D.backZ;             // height of the flat centre, the lowest point of the watch
  // One design in all sizes: radii and lettering are given for the 40 and go with the ring of teeth, heights with the depth of the back.
  // The 40's teeth stand further out than the lettering calls for, so its dims.js gives K, and the measures below, itself.
  const K = own('back', 'K', D.backCoinR / 14), V = TOP / 2.8;
  const BAND_R = 15.0 * K, BAND_H = 1.65 * V;   // [R] inner edge of the brushed band; [E] its height
  const FLAT_R = own('back', 'FLAT_R', D.backCoinR0);      // edge of the raised middle with the lettering. Inside the teeth: a cone falls from it to them
  const FOOT_H = own('back', 'FOOT_H', 1.95 * V);              // [E] where the cone meets the teeth
  const TEETH = own('back', 'TEETH', 132);                // [R] counted over 91 degrees in view: 128 to 136
  const VALLEY_R = D.backCoinR0 + 0.12 * K;
  const PEAK_H = own('back', 'PEAK_H', 2.42 * V), VALLEY_H = own('back', 'VALLEY_H', TOP - 0.05);   // [E] each tooth's end slopes in from its point to the flat centre
  const GRAIN = 19 * DEG;           // [R] the straight grain, anticlockwise from 3 o'clock

  // ---- lettering: an engraver's roman, wide, with slab serifs. Box 1 high, w wide, +Y up.
  const S = 0.17, H = 0.085, F = 0.07;      // stem, hairline, serif
  const rect = (x, a, b, c, d) => { x.beginPath(); x.rect(a, b, c - a, d - b); x.fill(); };
  const poly = (x, ...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const slant = (x, x0, x1, w) => poly(x, [x0, 0], [x0 + w, 0], [x1 + w, 1], [x1, 1]);
  /** A stem with small brackets into its serifs. */
  function stem(x, a, { top = true, foot = true } = {}) {
    rect(x, a, 0, a + S, 1);
    const k = 0.05;
    for (const [on, y, s] of [[top, 1 - F, -1], [foot, F, 1]]) if (on) poly(x, [a - k, y], [a, y + s * k], [a + S, y + s * k], [a + S + k, y]);
  }
  /** A closed round letter: thick at left (l) and right (r), thin at top and bottom. */
  function round(x, cx, rx, l, r) {
    x.beginPath();
    x.ellipse(cx, 0.5, rx, 0.52, 0, 0, TAU);
    x.closePath();
    x.moveTo(cx + rx - r, 0.5);
    x.ellipse(cx + (l - r) / 2, 0.5, rx - (l + r) / 2, 0.52 - H, 0, 0, TAU);
    x.closePath();
    x.fill('evenodd');
  }
  /** The bowl of B, D, R: from the stem at a, round to the right, between y0 and y1. */
  function bowl(x, a, cx, rx, y0, y1) {
    const cy = (y0 + y1) / 2, ry = (y1 - y0) / 2;
    x.beginPath();
    x.moveTo(a, y0); x.lineTo(cx, y0); x.ellipse(cx, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2); x.lineTo(a, y1); x.closePath();
    x.moveTo(a + S * 0.9, y0 + H); x.lineTo(cx, y0 + H); x.ellipse(cx, cy, rx - S, ry - H, 0, -Math.PI / 2, Math.PI / 2); x.lineTo(a + S * 0.9, y1 - H); x.closePath();
    x.fill('evenodd');
  }
  /** C and G: the round letter with its right side open. */
  function open(x) {
    x.save();
    x.beginPath(); x.rect(-1, -1, 4, 4); x.rect(0.62, 0.3, 2, 0.38); x.clip('evenodd');
    round(x, 0.5, 0.5, S, H);
    x.restore();
    rect(x, 0.85, 0.66, 0.92, 1);
  }
  const GLYPH = {
    A: [1.0, (x) => { slant(x, 0.13, 0.42, H * 1.1); slant(x, 0.68, 0.38, S * 1.1); rect(x, 0.24, 0.28, 0.76, 0.28 + H); rect(x, 0, 0, 0.35, F); rect(x, 0.6, 0, 1, F); }],
    B: [0.9, (x) => { stem(x, 0.1); bowl(x, 0.1, 0.44, 0.34, 0.51 - H / 2, 1); bowl(x, 0.1, 0.46, 0.42, 0, 0.51 + H / 2); rect(x, 0, 0, 0.3, F); rect(x, 0, 1 - F, 0.3, 1); }],
    C: [0.93, (x) => { open(x); rect(x, 0.85, 0.02, 0.92, 0.3); }],
    D: [0.96, (x) => { stem(x, 0.1); bowl(x, 0.1, 0.44, 0.52, 0, 1); rect(x, 0, 0, 0.3, F); rect(x, 0, 1 - F, 0.3, 1); }],
    E: [0.84, (x) => { stem(x, 0.1); rect(x, 0, 1 - H, 0.78, 1); rect(x, 0, 0, 0.83, H); rect(x, 0.2, 0.47, 0.57, 0.47 + H); rect(x, 0.71, 0.7, 0.78, 1); rect(x, 0.76, 0, 0.83, 0.32); rect(x, 0.51, 0.36, 0.58, 0.67); }],
    F: [0.8, (x) => { stem(x, 0.1); rect(x, 0, 1 - H, 0.78, 1); rect(x, 0.2, 0.47, 0.57, 0.47 + H); rect(x, 0.71, 0.7, 0.78, 1); rect(x, 0.51, 0.36, 0.58, 0.67); rect(x, 0, 0, 0.4, F); }],
    G: [1.0, (x) => { open(x); rect(x, 0.73, 0.02, 0.73 + S, 0.46); rect(x, 0.6, 0.46 - F, 1, 0.46); }],
    I: [0.41, (x) => { stem(x, 0.12); rect(x, 0, 0, 0.41, F); rect(x, 0, 1 - F, 0.41, 1); }],
    L: [0.78, (x) => { stem(x, 0.1); rect(x, 0, 0, 0.77, H); rect(x, 0.7, 0, 0.77, 0.36); rect(x, 0, 1 - F, 0.38, 1); }],
    M: [1.16, (x) => { rect(x, 0.13, 0, 0.13 + H, 1); rect(x, 0.86, 0, 0.86 + S, 1); slant(x, 0.47, 0.11, S * 1.1); slant(x, 0.55, 0.88, H); rect(x, 0, 0, 0.35, F); rect(x, 0.74, 0, 1.15, F); rect(x, 0, 1 - F, 0.25, 1); rect(x, 0.92, 1 - F, 1.15, 1); }],
    N: [1.0, (x) => { rect(x, 0.13, 0, 0.13 + H, 1); rect(x, 0.79, 0, 0.79 + H, 1); slant(x, 0.69, 0.1, S * 1.1); rect(x, 0, 0, 0.35, F); rect(x, 0, 1 - F, 0.25, 1); rect(x, 0.66, 1 - F, 1, 1); }],
    O: [1.0, (x) => round(x, 0.5, 0.5, S, S)],
    R: [1.0, (x) => { stem(x, 0.1); bowl(x, 0.1, 0.47, 0.38, 0.47, 1); poly(x, [0.44, 0.5], [0.64, 0.5], [0.94, 0.02], [0.74, 0.02]); rect(x, 0, 0, 0.39, F); rect(x, 0, 1 - F, 0.3, 1); rect(x, 0.73, 0, 1.01, F); }],
    T: [0.96, (x) => { stem(x, 0.395, { top: false }); rect(x, 0, 1 - H, 0.96, 1); rect(x, 0, 0.68, 0.07, 1); rect(x, 0.89, 0.68, 0.96, 1); rect(x, 0.25, 0, 0.71, F); }],
    U: [0.98, (x) => {
      x.beginPath();
      x.moveTo(0.12, 1); x.lineTo(0.12, 0.35); x.ellipse(0.49, 0.35, 0.37, 0.37, 0, Math.PI, TAU); x.lineTo(0.86, 1);
      x.lineTo(0.775, 1); x.lineTo(0.775, 0.35); x.ellipse(0.5325, 0.35, 0.2425, 0.27, 0, TAU, Math.PI, true); x.lineTo(0.29, 1); x.closePath(); x.fill();
      rect(x, 0, 1 - F, 0.41, 1); rect(x, 0.65, 1 - F, 0.98, 1);
    }],
    V: [1.0, (x) => { slant(x, 0.42, 0.11, S * 1.1); slant(x, 0.47, 0.79, H * 1.1); rect(x, 0, 1 - F, 0.4, 1); rect(x, 0.65, 1 - F, 1, 1); }],
  };

  // ---- the engraved ring, unrolled: half a turn, laid down twice
  const CAP = 1.03 * K;                 // [R] letter height
  const SHIELD_H = 1.44 * K;            // [R]
  const HALF_LEN = Math.PI * D.backTextR;
  const R0 = 10.3 * K, R1 = FLAT_R;
  const CIRCLES = [10.5 * K, 13.08 * K].filter((r) => r < R1);    // [R] the two fine circles; on the 40 the edge of the middle is the outer one
  const FIRST = 264;                // [R] degrees clockwise from 12, seen from behind, to the centre of the first shield
  const PHRASES = ['TUDOR GENEVE', 'CALIBRE MANUFACTURE'];
  const UNREAD = own('back', 'UNREAD', []);   // spaced but not engraved: a word no photograph of the size confirms
  const WORD = 0.55 * K, BESIDE = 0.49 * K; // [R] mm: word space, and shield edge to letter

  /** Letter centres in mm along the half ring, with one letter space chosen so that the half closes. */
  function layout() {
    const shieldW = 0.76 * SHIELD_H;
    let fixed = 2 * shieldW + 4 * BESIDE, gaps = 0;
    for (const s of PHRASES) for (const w of s.split(' ').entries()) {
      fixed += [...w[1]].reduce((a, c) => a + GLYPH[c][0] * CAP, 0) + (w[0] ? WORD : 0);
      gaps += w[1].length - 1;
    }
    const gap = (HALF_LEN - fixed) / gaps, items = [];
    let u = 0;
    for (const s of PHRASES) {
      items.push({ shield: true, u });
      u += shieldW / 2 + BESIDE;
      s.split(' ').forEach((w, i) => {
        if (i) u += WORD;
        [...w].forEach((c, k) => { if (k) u += gap; items.push({ c, u, plain: UNREAD.includes(w) }); u += GLYPH[c][0] * CAP; });
      });
      u += BESIDE + shieldW / 2;
    }
    return { items, gap };
  }

  /** The cut as two maps: colour with how much of the plain steel it covers, and the slopes of its walls. */
  function engraving(M) {
    const W = 4096, HT = 336, k = W / HALF_LEN, kv = HT / (R1 - R0);
    const c = document.createElement('canvas');
    c.width = W; c.height = HT;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, W, HT);
    x.fillStyle = '#fff';
    x.setTransform(k, 0, 0, -kv, 0, HT);       // mm along the ring, mm out from R0
    const mid = D.backTextR - R0;
    for (const it of layout().items) if (!it.plain) for (const shift of it.shield ? [0, HALF_LEN] : [0]) {   // the first shield straddles the seam
      x.save();
      if (it.shield) { x.translate(it.u + shift, mid + 0.02); drawShield(x, 0, 0, SHIELD_H); }
      else { x.translate(it.u, mid - CAP / 2); x.scale(CAP, CAP); GLYPH[it.c][1](x); }
      x.restore();
    }
    for (const r of CIRCLES) x.fillRect(-1, r - R0 - 0.035, HALF_LEN + 2, 0.07);

    const src = x.getImageData(0, 0, W, HT).data;
    let m = new Float32Array(W * HT);
    for (let j = 0; j < HT; j++) for (let i = 0; i < W; i++) m[(HT - 1 - j) * W + i] = src[(j * W + i) * 4] / 255;   // row 0 is the inner edge
    const blur = (a, du, dv) => {
      const o = new Float32Array(a.length);
      for (let j = 0; j < HT; j++) for (let i = 0; i < W; i++) {
        const j0 = Math.max(0, j - dv), j1 = Math.min(HT - 1, j + dv), i0 = (i - du + W) % W, i1 = (i + du) % W;
        o[j * W + i] = (a[j0 * W + i0] + a[j * W + i] + a[j1 * W + i1]) / 3;
      }
      return o;
    };
    for (let n = 0; n < 2; n++) m = blur(blur(m, 1, 0), 0, 1);

    const DEPTH = 0.055, col = new Uint8Array(W * HT * 4), nrm = new Uint8Array(W * HT * 4);
    for (let j = 0; j < HT; j++) for (let i = 0; i < W; i++) {
      const q = j * W + i, e = q * 4, v = m[q];
      const du = (m[j * W + (i + 1) % W] - m[j * W + (i - 1 + W) % W]) * 0.5 * k;
      const dv = (m[Math.min(HT - 1, j + 1) * W + i] - m[Math.max(0, j - 1) * W + i]) * 0.5 * kv;
      const nx = DEPTH * du, ny = DEPTH * dv, l = Math.hypot(nx, ny, 1);
      nrm[e] = (nx / l * 0.5 + 0.5) * 255; nrm[e + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[e + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[e + 3] = 255;
      const wall = Math.min(1, Math.hypot(du, dv) * 0.075), g = 255 * (1 - 0.3 * v);
      col[e] = col[e + 1] = col[e + 2] = g;
      col[e + 3] = 255 * Math.max(wall, 0.38 * v);
    }
    const tex = (data, srgb) => {
      const t = new THREE.DataTexture(data, W, HT, THREE.RGBAFormat);
      t.wrapS = THREE.RepeatWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.anisotropy = M.maxAniso;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.needsUpdate = true;
      return t;
    };
    return { map: tex(col, true), normalMap: tex(nrm, false) };
  }

  /** A flat ring with u running clockwise along it (two turns of the map) and v outward: the map's own frame. */
  function textRing(z) {
    const n = 160, P = [], N = [], U = [], idx = [];
    for (let j = 0; j <= n; j++) {
      const a = (90 - FIRST) * DEG - TAU * j / n;
      for (const [r, v] of [[R0, 0], [R1, 1]]) { P.push(r * Math.cos(a), r * Math.sin(a), z); N.push(0, 0, 1); U.push(2 * j / n, v); }
      if (j < n) { const q = j * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    return g;
  }

  // ---- the reference, cut in the case's flat underside: round-ended strokes in a box 0.62 wide and 1 high, +Y up
  const DIGIT = {
    0: [[[0, 0.3], [0, 0.7], [0.31, 1], [0.62, 0.7], [0.62, 0.3], [0.31, 0], [0, 0.3]]], 1: [[[0.1, 0.78], [0.34, 1], [0.34, 0]]],
    2: [[[0, 0.72], [0.31, 1], [0.62, 0.72], [0, 0], [0.62, 0]]], 3: [[[0, 0.84], [0.31, 1], [0.6, 0.76], [0.28, 0.54], [0.62, 0.27], [0.31, 0], [0, 0.16]]],
    4: [[[0.46, 0], [0.46, 1], [0, 0.3], [0.64, 0.3]]], 6: [[[0.54, 0.95], [0.08, 0.5], [0, 0.28], [0.31, 0], [0.62, 0.28], [0.31, 0.56], [0.04, 0.36]]],
    8: [[[0.31, 0.54], [0.05, 0.77], [0.31, 1], [0.57, 0.77], [0.31, 0.54], [0, 0.27], [0.31, 0], [0.62, 0.27], [0.31, 0.54]]],
    A: [[[0, 0], [0.31, 1], [0.62, 0]], [[0.12, 0.32], [0.5, 0.32]]], C: [[[0.62, 0.82], [0.33, 1], [0, 0.7], [0, 0.3], [0.33, 0], [0.62, 0.18]]],
    D: [[[0, 0], [0, 1], [0.3, 1], [0.62, 0.7], [0.62, 0.3], [0.3, 0], [0, 0]]], S: [[[0.6, 0.84], [0.31, 1], [0.03, 0.76], [0.6, 0.27], [0.31, 0], [0, 0.16]]],
  };
  const STAMP = { r: 18.8, cap: 0.95, pitch: 0.89, at: 39, line: 0.19 };     // [R] for the 40, mm: the picture's ring set to backR; at: degrees clockwise from 12, seen from behind
  /** A strip of the underside with the reference in it, following the back's edge, and its picture. */
  function stamp(code, aniso) {
    const k = D.backR / 17.4, r = STAMP.r * k, H = 1.4 * STAMP.cap * k, L = (code.length + 0.4) * STAMP.pitch * k, px = 110 / k;
    const c = document.createElement('canvas'); c.width = Math.round(L * px); c.height = Math.round(H * px);
    const x = c.getContext('2d'), s = STAMP.cap * k;
    x.setTransform(px, 0, 0, -px, 0, H * px); x.lineCap = x.lineJoin = 'round';
    for (const [colour, wide, shift] of [['rgba(255,255,255,0.55)', 1.5, -0.03], ['rgba(38,38,40,0.9)', 1, 0]]) {       // the cut, dark, with a lit lip under it
      x.strokeStyle = colour; x.lineWidth = STAMP.line * k * wide;
      [...code].forEach((ch, i) => { for (const line of DIGIT[ch] || []) {
        const at = ([a, b]) => [((i + 0.7) * STAMP.pitch - 0.31 * STAMP.cap + a * STAMP.cap) * k, (H - s) / 2 + b * s + shift * k];
        x.beginPath(); x.moveTo(...at(line[0]));
        for (let q = 1; q < line.length - 1; q++) { const p = at(line[q]), n = at(line[q + 1]), soft = '03689CS2'.includes(ch) && !(ch === '2' && q > 2); if (soft) x.quadraticCurveTo(...p, (p[0] + n[0]) / 2, (p[1] + n[1]) / 2); else x.lineTo(...p); }
        x.lineTo(...at(line[line.length - 1])); x.stroke();
      } });
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
    const n = 16, P = [], N = [], U = [], idx = [];
    for (let j = 0; j <= n; j++) {
      const a = (90 - STAMP.at) * DEG + L / r * (0.5 - j / n);
      for (const [q, v] of [[r - H / 2, 0], [r + H / 2, 1]]) { P.push(q * Math.cos(a), q * Math.sin(a), 0.006); N.push(0, 0, 1); U.push(j / n, v); }
      if (j < n) { const q = j * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
    return { g, map };
  }

  /** The teeth: two flat sides and a sloping end each, darker down in the valleys. */
  function teeth() {
    const P = [], N = [], U = [], C = [], pitch = TAU / TEETH;
    const at = (r, a, h) => [r * Math.cos(a), r * Math.sin(a), h];
    const face = (pts, shade) => {
      const [a, b, c] = pts, e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
      for (let i = 1; i < pts.length - 1; i++) for (const q of [0, i, i + 1]) {
        P.push(...pts[q]); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(pts[q][0] / BRUSH_TILE, pts[q][1] / BRUSH_TILE); C.push(shade[q], shade[q], shade[q]);
      }
    };
    for (let i = 0; i < TEETH; i++) {
      const a = i * pitch, l = a - pitch / 2, r = a + pitch / 2, lo = FOOT_H - 0.02;
      face([at(VALLEY_R, l, lo), at(D.backCoinR, a, lo), at(D.backCoinR, a, PEAK_H), at(VALLEY_R, l, VALLEY_H)], [0.35, 0.7, 1, 0.6]);
      face([at(D.backCoinR, a, lo), at(VALLEY_R, r, lo), at(VALLEY_R, r, VALLEY_H), at(D.backCoinR, a, PEAK_H)], [0.7, 0.35, 0.6, 1]);
      face([at(VALLEY_R, l, VALLEY_H), at(D.backCoinR, a, PEAK_H), at(VALLEY_R, r, VALLEY_H)], [0.9, 1, 0.9]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  }

  async function buildBack({ M, coat }) {
    const group = new THREE.Group();
    group.name = 'back';
    const own = [];
    const add = (name, geo, mat, cast = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.name = name; m.castShadow = cast; m.receiveShadow = true;
      own.push(geo); group.add(m);
      return m;
    };

    // Runs go from the outside in, so they face out of the back.
    const run = (...p) => p;
    const low = FOOT_H < BAND_H;      // the 40's band rises straight to the teeth, the others' to an edge and up a cone
    add('back-band', merge([
      lathe([run([D.backR, -0.02], [D.backR - 0.03, 0.08])], { segs: 384 }),
      ...(low ? [
        lathe([run([D.backR - 0.03, 0.08], [D.backCoinR + 0.12, FOOT_H - 0.04])], { segs: 384 }),
        lathe([run([D.backCoinR + 0.12, FOOT_H - 0.04], [D.backCoinR + 0.03, FOOT_H + 0.02], [VALLEY_R - 0.02, FOOT_H + 0.02])], { segs: 384 }),
        lathe([run([VALLEY_R + 0.02, VALLEY_H - 0.01], [FLAT_R + 0.13, TOP - 0.06])], { segs: 384 }),
      ] : [
        lathe([run([D.backR - 0.03, 0.08], [16.2 * K, 0.89 * V], [BAND_R + 0.05, BAND_H - 0.03])], { segs: 384 }),
        lathe([run([BAND_R + 0.05, BAND_H - 0.03], [BAND_R - 0.05, BAND_H + 0.03])], { segs: 384 }),
        lathe([run([BAND_R - 0.05, BAND_H + 0.03], [D.backCoinR - 0.1, FOOT_H + 0.03], [VALLEY_R - 0.02, FOOT_H + 0.03])], { segs: 384 }),
      ]),
    ]), M.brushed, true);

    const toothSteel = M.polishedAO.clone();
    toothSteel.roughness = 0.2;
    add('back-teeth', teeth(), toothSteel);

    const flat = lathe([run([R1 + 0.13, TOP - 0.06], [R1, TOP], [6 * K, TOP], [0.001, TOP])], { segs: 128 });
    const p = flat.attributes.position, uv = flat.attributes.uv, cs = Math.cos(GRAIN), sn = Math.sin(GRAIN);
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i);
      uv.setXY(i, (a * cs + b * sn) / BRUSH_TILE, (b * cs - a * sn) / BRUSH_TILE);
    }
    add('back-centre', flat, M.brushed, true);

    const cut = engraving(M);
    const cutSteel = new THREE.MeshPhysicalMaterial({
      color: 0xc9cbce, metalness: 1, roughness: 0.24, map: cut.map, normalMap: cut.normalMap,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    add('back-engraving', textRing(TOP + 0.006), cutSteel);

    group.rotation.y = Math.PI;
    const metal = wearer([...group.children], coat), stamps = new Map();
    /** The version's own reference beside the back; a made-up one keeps that of the watch it is made from. */
    const wear = (model) => {
      metal.wear(model);
      const code = (model.of || model.ref).slice(1, 9);
      if (!stamps.has(code)) {
        const { g, map } = stamp(code, M.maxAniso);
        const ink = new THREE.MeshPhysicalMaterial({ map, metalness: 0.4, roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        const m = add('back-reference', g, ink); stamps.set(code, m);
      }
      for (const [c, m] of stamps) m.visible = c === code;
    };
    const dispose = () => { metal.dispose(); own.forEach(g => g.dispose()); toothSteel.dispose(); cutSteel.dispose(); cut.map.dispose(); cut.normalMap.dispose(); for (const m of stamps.values()) { m.material.map.dispose(); m.material.dispose(); } };
    return { group, dispose, wear };
  }

  const backLayout = layout;   // for the node check

  return { buildBack, backLayout };
};
