// Case back: solid, screwed in. Everything below z = 0 inside D.backR, down to D.backZ on its flat plateau.
// From the case inward, as the photograph of the back shows it (research picture P5):
//   a short upright polished wall and a rounded corner; a satin cone brushed in circles; a thin polished ledge;
//   the ring of teeth the case-back tool grips, each a small four-sided pyramid; a second satin cone; and the flat
//   plateau, brushed in straight lines, with the engraving round its edge, a fine engraved circle and a plain centre.
// Engraving, reading clockwise with the letters' tops towards the edge: shield, TUDOR GENEVE, shield,
// CALIBRE MANUFACTURE, and the same again. Nothing else is written on the real back.
//
// Built facing +Z, as if it were a dial, inside a group turned half a turn about Y: lettering drawn the normal way
// then reads correctly from behind. Heights below are therefore measured down from the mid-case (h = -z).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { drawShield } from './emblem.js';

/** The back's own figures, mm. All measured on P5 (see NOTES in the builder's report) except backR and backZ. */
export const BACK = {
  teeth: 142,            // counted round the whole ring on P5: 139 to 145
  toothR0: 14.65,        // the pyramids' inner points...
  toothR1: 15.6,         // ...and outer points; the apex stands midway
  toothRise: 0.36,       // apex above the cone the teeth stand on
  plateauR: 13.28,       // the flat plateau ends here; its edge is rounded over to 13.4
  lineR: 10.55,          // the fine engraved circle
  lineW: 0.07,
  textR: 11.8,           // middle of the lettering
  cap: 0.95,             // height of the capitals
  shieldH: 1.18,
  shieldGap: 0.58,       // between a shield and the lettering beside it
  wordGap: 0.66,
  tudorAt: 67,           // TUDOR GENEVE is centred here and opposite, degrees clockwise from 12 seen from behind
  grainAt: 167,          // the plateau's brushing runs along this direction (same measure): 13 degrees off 12 to 6
  cutDepth: 0.05,        // depth of the engraving
  tuck: 0.15,            // how far the edge wall runs up into the case
};
const WORDS = ['TUDOR GENEVE', 'CALIBRE MANUFACTURE'];

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

// ---------------------------------------------------------------------------------------------
// The engraver's capitals: a wide roman with thick stems, hairlines and bracketed serifs, drawn as this model's own
// outlines (only Jost is bundled, and a system serif would differ between machines). Each glyph is drawn in a box
// `w` wide and 1 tall, +Y up, with fills that may overlap: the result is only ever used as a mask.

const K = 0.185, H = 0.072, S = 0.055;   // thick stroke, hairline, serif thickness
const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
/** A bracketed serif across the end of a stem that spans x0..x1: at height y, growing up (dir 1) or down (-1). */
function serif(x, x0, x1, y, dir, l = 0.1, r = 0.1) {
  const b = 0.075;
  x.beginPath();
  x.moveTo(x0 - l, y); x.lineTo(x1 + r, y); x.lineTo(x1 + r, y + dir * S * 0.75);
  x.quadraticCurveTo(x1 + 0.012, y + dir * S, x1, y + dir * (S + b));
  x.lineTo(x0, y + dir * (S + b));
  x.quadraticCurveTo(x0 - 0.012, y + dir * S, x0 - l, y + dir * S * 0.75);
  x.closePath(); x.fill();
}
/** An upright stem from x0, `t` thick, with serifs: foot and head are [left, right] overhangs, or null for none. */
function stem(x, x0, t, { y0 = 0, y1 = 1, foot = [0.1, 0.1], head = [0.1, 0.1] } = {}) {
  box(x, x0, y0, x0 + t, y1);
  if (foot) serif(x, x0, x0 + t, y0, 1, foot[0], foot[1]);
  if (head) serif(x, x0, x0 + t, y1, -1, head[0], head[1]);
}
/** A sloping stroke between two centres, `t` thick measured level. */
const diag = (x, xa, ya, xb, yb, t) => poly(x, [[xa - t / 2, ya], [xa + t / 2, ya], [xb + t / 2, yb], [xb - t / 2, yb]]);
/** A hairline arm from x0 to x1 whose lower edge is at y, ending in an upright beak `len` long (dir 1 up, -1 down). */
function arm(x, x0, x1, y, dir, len) {
  box(x, Math.min(x0, x1), y, Math.max(x0, x1), y + H);
  const e = Math.sign(x1 - x0), base = dir > 0 ? y : y + H;
  x.beginPath();
  x.moveTo(x1, base); x.lineTo(x1, base + dir * len); x.lineTo(x1 - e * 0.045, base + dir * len);
  x.quadraticCurveTo(x1 - e * 0.055, base + dir * (H + 0.01), x1 - e * 0.16, base + dir * H);
  x.lineTo(x1 - e * 0.16, base);
  x.closePath(); x.fill();
}
/** A bowl standing on a stem: from xs out to xc + rx, between heights yb and yt, `t` thick at its widest. */
function bowl(x, xs, xc, rx, yb, yt, t = K) {
  const cy = (yb + yt) / 2, ry = (yt - yb) / 2;
  x.beginPath();
  x.moveTo(xs, yt); x.lineTo(xc, yt); x.ellipse(xc, cy, rx, ry, 0, Math.PI / 2, -Math.PI / 2, true); x.lineTo(xs, yb); x.closePath();
  x.moveTo(xs, yt - H); x.lineTo(xc, yt - H); x.ellipse(xc, cy, rx - t, ry - H, 0, Math.PI / 2, -Math.PI / 2, true); x.lineTo(xs, yb + H); x.closePath();
  x.fill('evenodd');
}
/** An open round (C, G): the ring from angle a0 round by the left to a1, thick at the sides and thin top and bottom. */
function round(x, cx, rx, a0, a1) {
  x.beginPath();
  x.ellipse(cx, 0.5, rx, 0.515, 0, a0, a1, false);
  x.ellipse(cx, 0.5, rx - K, 0.515 - H, 0, a1, a0, true);
  x.closePath(); x.fill();
}
const X0 = 0.14;   // where a letter's first stem starts, leaving room for its serif
const T2 = H * 1.3;   // the thin stems of M, N and U

const GLYPH = {
  A: { w: 1.16, draw(x) {
    diag(x, 0.17, 0, 0.515, 1, T2); diag(x, 0.95, 0, 0.55, 1, K * 1.08);
    box(x, 0.27, 0.3, 0.82, 0.3 + H);
    serif(x, 0.17 - T2 / 2, 0.17 + T2 / 2, 0, 1, 0.12, 0.12); serif(x, 0.95 - K * 0.54, 0.95 + K * 0.54, 0, 1, 0.1, 0.1);
  } },
  B: { w: 1.04, draw(x) {
    stem(x, X0, K, { foot: [0.1, 0], head: [0.1, 0] });
    bowl(x, X0 + K - 0.01, 0.55, 0.31, 0.5, 1); bowl(x, X0 + K - 0.01, 0.55, 0.4, 0, 0.5 + H);
  } },
  C: { w: 1.06, draw(x) {
    round(x, 0.53, 0.5, 0.7, TAU - 0.72);
    poly(x, [[0.868, 0.985], [0.93, 0.985], [0.93, 0.68], [0.885, 0.7]]);
  } },
  D: { w: 1.12, draw(x) {
    stem(x, X0, K, { foot: [0.1, 0], head: [0.1, 0] });
    bowl(x, X0 + K - 0.01, 0.56, 0.48, 0, 1);
  } },
  E: { w: 0.94, draw(x) {
    stem(x, X0, K, { foot: [0.1, 0], head: [0.1, 0] });
    arm(x, X0 + K - 0.01, 0.85, 1 - H, -1, 0.24); arm(x, X0 + K - 0.01, 0.88, 0, 1, 0.28);
    box(x, X0 + K - 0.01, 0.5 - H / 2, 0.6, 0.5 + H / 2); poly(x, [[0.56, 0.37], [0.61, 0.37], [0.61, 0.63], [0.56, 0.63]]);
  } },
  F: { w: 0.88, draw(x) {
    stem(x, X0, K, { head: [0.1, 0] });
    arm(x, X0 + K - 0.01, 0.84, 1 - H, -1, 0.24);
    box(x, X0 + K - 0.01, 0.5 - H / 2, 0.58, 0.5 + H / 2); poly(x, [[0.54, 0.37], [0.59, 0.37], [0.59, 0.63], [0.54, 0.63]]);
  } },
  G: { w: 1.12, draw(x) {
    round(x, 0.53, 0.5, 0.7, TAU - 0.95);
    poly(x, [[0.868, 0.985], [0.93, 0.985], [0.93, 0.68], [0.885, 0.7]]);
    box(x, 0.79, 0.05, 0.79 + K, 0.42); serif(x, 0.79, 0.79 + K, 0.45, -1, 0.11, 0.11);
  } },
  I: { w: 0.5, draw(x) { stem(x, 0.25 - K / 2, K); } },
  L: { w: 0.94, draw(x) {
    stem(x, X0, K, { foot: [0.1, 0] });
    arm(x, X0 + K - 0.01, 0.88, 0, 1, 0.3);
  } },
  M: { w: 1.34, draw(x) {
    stem(x, 0.16, T2, { head: [0.1, 0] }); stem(x, 1.06, K, { head: [0, 0.1] });
    diag(x, 0.16 + K * 0.6, 1, 0.64, 0.02, K * 1.16); diag(x, 0.665, 0.02, 1.07, 1, T2 * 1.05);
  } },
  N: { w: 1.14, draw(x) {
    stem(x, 0.16, T2, { head: [0.1, 0] }); stem(x, 0.93, T2, { foot: null });
    diag(x, 0.16 + K * 0.62, 1, 0.93 + T2 - K * 0.6, 0, K * 1.2);
  } },
  O: { w: 1.14, draw(x) {
    x.beginPath();
    x.ellipse(0.57, 0.5, 0.52, 0.515, 0, 0, TAU, false); x.closePath();
    x.ellipse(0.57, 0.5, 0.52 - K, 0.515 - H, 0, 0, TAU, false); x.closePath();
    x.fill('evenodd');
  } },
  R: { w: 1.1, draw(x) {
    stem(x, X0, K, { head: [0.1, 0] });
    bowl(x, X0 + K - 0.01, 0.52, 0.36, 0.47, 1);
    diag(x, 0.57, 0.5, 0.92, 0, K * 1.18); serif(x, 0.92 - K * 0.59, 0.92 + K * 0.59, 0, 1, 0, 0.1);
  } },
  T: { w: 1.02, draw(x) {
    stem(x, 0.51 - K / 2, K, { head: null });
    arm(x, 0.5, 0.97, 1 - H, -1, 0.26); arm(x, 0.52, 0.05, 1 - H, -1, 0.26);
  } },
  U: { w: 1.08, draw(x) {
    const l0 = X0, l1 = X0 + K, r1 = 0.94, r0 = r1 - T2, yj = 0.38;
    stem(x, l0, K, { y0: yj, foot: null }); stem(x, r0, T2, { y0: yj, foot: null });
    x.beginPath();
    x.moveTo(l0, yj); x.ellipse((l0 + r1) / 2, yj, (r1 - l0) / 2, yj + 0.012, 0, Math.PI, TAU, false);
    x.lineTo(r0, yj); x.ellipse((l1 + r0) / 2, yj, (r0 - l1) / 2, yj + 0.012 - H, 0, TAU, Math.PI, true);
    x.closePath(); x.fill();
  } },
  V: { w: 1.14, draw(x) {
    diag(x, 0.2, 1, 0.575, 0, K * 1.08); diag(x, 0.97, 1, 0.6, 0, T2);
    serif(x, 0.2 - K * 0.54, 0.2 + K * 0.54, 1, -1, 0.1, 0.1); serif(x, 0.97 - T2 / 2, 0.97 + T2 / 2, 1, -1, 0.12, 0.12);
  } },
};

/**
 * Where everything stands round the ring: one letter size and one letter spacing for all four runs, the same gap
 * either side of every shield, and the spacing chosen so that the circle closes. The two kinds of run then take
 * unequal shares of the circle, as on the watch (about 72 and 108 degrees).
 * Returns { items: [{ kind, ch, deg, w }], tracking, sectors }, angles clockwise from 12 seen from behind.
 */
function layout() {
  const B = BACK, shieldW = 0.84 * B.shieldH;
  const letters = WORDS.map(w => [...w].filter(ch => ch !== ' '));
  const natural = letters.map(l => l.reduce((s, ch) => s + GLYPH[ch].w * B.cap, 0));
  const joins = WORDS.map(w => w.length - 1 - 2 * (w.split(' ').length - 1));   // letter-to-letter gaps inside words
  const spaces = WORDS.map(w => w.split(' ').length - 1);
  const half = Math.PI * B.textR;
  const fixed = 2 * shieldW + 4 * B.shieldGap + (spaces[0] + spaces[1]) * B.wordGap + natural[0] + natural[1];
  const tracking = (half - fixed) / (joins[0] + joins[1]);
  const runLen = (i) => natural[i] + joins[i] * tracking + spaces[i] * B.wordGap;
  const items = [];
  // start so that the first TUDOR GENEVE is centred on tudorAt
  let s = B.tudorAt * DEG * B.textR - runLen(0) / 2 - B.shieldGap - shieldW;
  const sectors = [];
  for (let rep = 0; rep < 2; rep++) {
    for (let i = 0; i < 2; i++) {
      items.push({ kind: 'shield', deg: (s + shieldW / 2) / B.textR / DEG });
      sectors.push((shieldW + 2 * B.shieldGap + runLen(i)) / B.textR / DEG);
      s += shieldW + B.shieldGap;
      const chars = [...WORDS[i]];
      chars.forEach((ch, k) => {
        if (ch === ' ') { s += B.wordGap; return; }
        const w = GLYPH[ch].w * B.cap;
        items.push({ kind: 'letter', ch, deg: (s + w / 2) / B.textR / DEG });
        s += w + (chars[k + 1] && chars[k + 1] !== ' ' ? tracking : 0);
      });
      s += B.shieldGap;
    }
  }
  return { items, tracking, sectors: sectors.slice(0, 2) };
}

// ---------------------------------------------------------------------------------------------
// The plateau's two maps. The engraving is drawn once as a mask, softened into a height (a flat floor with sloping
// walls; a hairline becomes a V), and baked with the kit's own brushing into a colour map and a normal map.
// The layout is the same after half a turn, so the maps hold only half the plateau, cut along the grain where a seam
// cannot show, and each half of the plateau uses them: twice the pixels a millimetre for the same memory.

function plateauMaps(M, renderer, plan) {
  const B = BACK;
  const W = Math.min(4096, renderer.capabilities.maxTextureSize), Hh = W / 2;
  const halfU = B.plateauR + 0.32, k = W / (2 * halfU), margin = Hh / k - (B.plateauR + 0.07);
  const g = B.grainAt * DEG, sg = Math.sin(g), cg = Math.cos(g);

  // In software: a large even-odd fill with curves has come out blank on a card-backed canvas (GMT-Master II notes).
  const c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const x = c.getContext('2d', { willReadFrequently: true });
  // Millimetres on the back (x right, y up, seen from behind) to pixels: u along the grain, v across it, row 0 at v = 0.
  x.setTransform(k * sg, -k * cg, k * cg, k * sg, W / 2, k * margin);
  x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  x.lineWidth = B.lineW; x.beginPath(); x.arc(0, 0, B.lineR, 0, TAU); x.stroke();
  for (const it of plan.items) {
    x.save();
    x.translate(B.textR * Math.sin(it.deg * DEG), B.textR * Math.cos(it.deg * DEG));
    x.rotate(-it.deg * DEG);
    if (it.kind === 'shield') drawShield(x, 0, 0, B.shieldH, 0.075);
    else { const gl = GLYPH[it.ch]; x.scale(B.cap, B.cap); x.translate(-gl.w / 2, -0.5); gl.draw(x); }
    x.restore();
  }
  const src = x.getImageData(0, 0, W, Hh).data, n = W * Hh;
  let a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = src[i * 4] / 255;
  // Two box blurs each way: a tent about as wide as the cut's sloping wall.
  const R = Math.max(1, Math.round(0.011 * k)), win = 2 * R + 1;
  const blurRows = (from, to) => {
    for (let y = 0; y < Hh; y++) {
      const o = y * W; let sum = 0;
      for (let i = -R; i <= R; i++) sum += from[o + Math.min(W - 1, Math.max(0, i))];
      for (let i = 0; i < W; i++) {
        to[o + i] = sum / win;
        sum += from[o + Math.min(W - 1, i + R + 1)] - from[o + Math.max(0, i - R)];
      }
    }
  };
  const blurCols = (from, to) => {
    for (let i = 0; i < W; i++) {
      let sum = 0;
      for (let y = -R; y <= R; y++) sum += from[Math.min(Hh - 1, Math.max(0, y)) * W + i];
      for (let y = 0; y < Hh; y++) {
        to[y * W + i] = sum / win;
        sum += from[Math.min(Hh - 1, y + R + 1) * W + i] - from[Math.max(0, y - R) * W + i];
      }
    }
  };
  blurRows(a, b); blurRows(b, a); blurCols(a, b); blurCols(b, a);
  // a is now the cut, 0 on the surface to 1 on a floor. Ease it so walls leave the surface and the floor softly.
  for (let i = 0; i < n; i++) { const m = a[i]; a[i] = m * m * (3 - 2 * m); }

  // The kit's brushing, read (never written) at the scale the satin finish uses it: BRUSH_TILE mm a tile, U along the grain.
  const bn = M.brushN.image, bc = M.brushC.image, bs = bn.width, satin = M.satin.normalScale.x;
  const step = bs / (BRUSH_TILE * k);            // kit texels to one of ours
  const nrm = new Uint8Array(n * 4), col = new Uint8Array(n * 4);
  const cut = B.cutDepth * k / 2;                // height difference between neighbours two apart, as a slope
  for (let y = 0; y < Hh; y++) {
    const ty = y * step, y0 = Math.floor(ty) % bs, y1 = (y0 + 1) % bs, fy = ty - Math.floor(ty);
    const ym = Math.max(0, y - 1) * W, yp = Math.min(Hh - 1, y + 1) * W, o = y * W;
    for (let i = 0; i < W; i++) {
      const tx = i * step, x0 = Math.floor(tx) % bs, x1 = (x0 + 1) % bs, fx = tx - Math.floor(tx);
      const p00 = (y0 * bs + x0) * 4, p10 = (y0 * bs + x1) * 4, p01 = (y1 * bs + x0) * 4, p11 = (y1 * bs + x1) * 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const gx = (bn.data[p00] * w00 + bn.data[p10] * w10 + bn.data[p01] * w01 + bn.data[p11] * w11) / 127.5 - 1;
      const gy = (bn.data[p00 + 1] * w00 + bn.data[p10 + 1] * w10 + bn.data[p01 + 1] * w01 + bn.data[p11 + 1] * w11) / 127.5 - 1;
      const gz = (bn.data[p00 + 2] * w00 + bn.data[p10 + 2] * w10 + bn.data[p01 + 2] * w01 + bn.data[p11 + 2] * w11) / 127.5 - 1;
      const grey = bc.data[p00] * w00 + bc.data[p10] * w10 + bc.data[p01] * w01 + bc.data[p11] * w11;
      const m = a[o + i];
      // the surface falls by cutDepth where m is 1, so its height is -cutDepth * m and the normal leans up the slope;
      // the floor of a cut is not brushed, so the grain fades there
      const sx = gx * satin / gz * (1 - 0.7 * m) + cut * (a[o + Math.min(W - 1, i + 1)] - a[o + Math.max(0, i - 1)]);
      const sy = gy * satin / gz * (1 - 0.7 * m) + cut * (a[yp + i] - a[ym + i]);
      const l = Math.hypot(sx, sy, 1), q = (o + i) * 4;
      nrm[q] = (sx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (sy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[q + 3] = 255;
      col[q] = col[q + 1] = col[q + 2] = grey * (1 - 0.45 * m * m * m);   // the floor is dark, the walls keep their light col[q + 3] = 255;
    }
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };
  // (u, v) of a point on the back for the half on the +v side of the cut; the other half uses the point opposite.
  const uv = (px, py) => {
    const gu = px * sg + py * cg, gv = -px * cg + py * sg;
    return [0.5 + gu * k / W, (gv + margin) * k / Hh];
  };
  return { map: tex(col, true), normalMap: tex(nrm, false), uv, pxPerMm: k, size: [W, Hh], g };
}

/** The flat plateau as two half discs that share the maps. */
function plateauGeo(maps, h) {
  const R = BACK.plateauR, segs = 96, pos = [], nor = [], uvs = [], idx = [];
  const sg = Math.sin(maps.g), cg = Math.cos(maps.g);
  for (let half = 0; half < 2; half++) {
    const base = pos.length / 3, sign = half ? -1 : 1;
    const put = (px, py) => {
      pos.push(px, py, h); nor.push(0, 0, 1);
      const t = maps.uv(sign * px, sign * py); uvs.push(t[0], t[1]);
    };
    put(0, 0);
    for (let j = 0; j <= segs; j++) {
      // round from the grain's direction by the side this half lies on
      const a = Math.PI * j / segs, cu = Math.cos(a) * sign, cv = Math.sin(a) * sign;
      put(R * (cu * sg - cv * cg), R * (cu * cg + cv * sg));
    }
    for (let j = 0; j < segs; j++) idx.push(base, base + 1 + j, base + 2 + j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  return geo;
}

// ---------------------------------------------------------------------------------------------
// The teeth: one small pyramid to a tooth, its four corners on the cone it stands on (two on the circles where the
// ring starts and ends, two shared with its neighbours midway), and the bare cone in the gaps between.
// Flat faces with their own normals, so every facet catches the light on its own. The colour darkens the valleys.

function teethGeo(coneH) {
  const B = BACK, N = B.teeth, step = TAU / N;
  const Ri = B.toothR0, Ro = B.toothR1, Rm = (Ri + Ro) / 2;
  const hi = coneH(Ri), ho = coneH(Ro), hm = coneH(Rm), ha = hm + B.toothRise;
  const pos = [], nor = [], uvs = [], col = [];
  const P = (r, a, h, shade) => ({ p: [r * Math.cos(a), r * Math.sin(a), h], uv: [a * Rm / BRUSH_TILE, r / BRUSH_TILE], shade });
  const tri = (a, b, c) => {
    const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2];
    const vx = c.p[0] - a.p[0], vy = c.p[1] - a.p[1], vz = c.p[2] - a.p[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nz < 0) { [b, c] = [c, b]; nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz);
    for (const q of [a, b, c]) { pos.push(...q.p); nor.push(nx / l, ny / l, nz / l); uvs.push(...q.uv); col.push(q.shade, q.shade, q.shade); }
  };
  const low = 0.62, tip = 0.82;
  for (let k = 0; k < N; k++) {
    const a0 = k * step, ac = a0 + step / 2, a1 = a0 + step;
    const I = P(Ri, ac, hi, tip), O = P(Ro, ac, ho, tip), A = P(Rm, ac, ha, 1);
    const L = P(Rm, a0, hm, low), R = P(Rm, a1, hm, low);
    tri(I, L, A); tri(I, A, R); tri(O, A, L); tri(O, R, A);
    tri(P(Ri, a0, hi, tip), I, L); tri(I, P(Ri, a1, hi, tip), R);
    tri(P(Ro, a0, ho, tip), L, O); tri(O, R, P(Ro, a1, ho, tip));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

/** Points of a quarter round between two points of a profile, bulging away from the corner `c`. */
function fillet(a, c, b, n = 5) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}

export async function buildBack({ M, renderer, frozen, report }) {
  void frozen;   // nothing on the back moves
  const group = new THREE.Group();
  group.name = 'case back';
  const face = new THREE.Group();
  face.name = 'case back, facing the wrist';
  face.rotation.y = Math.PI;
  group.add(face);

  const B = BACK, top = -D.backZ, edge = D.backR, segs = B.teeth * 2;
  // The cone that runs from the plateau's rounded edge down under the teeth to the ledge.
  const coneR0 = B.plateauR + 0.12, coneH0 = top - 0.05, coneR1 = B.toothR1, coneH1 = 0.88;
  const coneH = (r) => coneH0 + (coneH1 - coneH0) * (r - coneR0) / (coneR1 - coneR0);

  // Profiles are [r, h], listed from the edge wall inward so that they face down and out (towards the wrist).
  // Polished: the wall that runs up into the case with its rounded corner, the ledge outside the teeth, and the lid
  // that closes the top so nothing shows through.
  const bandR1 = edge - 0.14, bandH1 = 0.275, bandR0 = B.toothR1 + 0.32, bandH0 = 0.735;
  const polished = lathe([
    [[edge, -B.tuck], [edge, 0.14], ...fillet([edge, 0.17], [edge, 0.262], [bandR1, bandH1], 6)],
    [[bandR0, bandH0], [bandR0 - 0.05, bandH0 + 0.03], [bandR0 - 0.075, bandH1 + 0.56], [bandR0 - 0.1, coneH1 - 0.03], [bandR0 - 0.13, coneH1 - 0.006], [bandR0 - 0.17, coneH1], [B.toothR1, coneH1]],
    [[0, -B.tuck], [edge, -B.tuck]],
  ], { segs });

  // Satin, brushed in circles: the cone outside the ledge (bowed a little) and the cone inside the teeth, with the
  // plateau's rounded edge.
  const band = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; band.push([bandR1 + (bandR0 - bandR1) * u, bandH1 + (bandH0 - bandH1) * u + 0.02 * 4 * u * (1 - u)]); }
  const satin = lathe([
    band,
    [[B.toothR0, coneH(B.toothR0)], [coneR0 + 0.04, coneH(coneR0 + 0.04)], ...fillet([coneR0, coneH0], [B.plateauR + 0.07, top], [B.plateauR, top], 6)],
  ], { segs });

  const plan = layout();
  const maps = plateauMaps(M, renderer, plan);
  const plateauMat = M.satin.clone();
  plateauMat.name = 'case back plateau';
  plateauMat.map = maps.map; plateauMat.normalMap = maps.normalMap;
  plateauMat.normalScale = new THREE.Vector2(1, 1);   // the satin's own strength is baked into the map

  face.add(
    mesh(polished, M.polished, 'case back wall, ledge and lid'),
    mesh(satin, M.satin, 'case back cones'),
    mesh(teethGeo(coneH), M.brushedAO, 'case back teeth'),
    mesh(plateauGeo(maps, top), plateauMat, 'case back plateau'),
  );

  if (report) {
    let tris = 0;
    group.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.back = {
      teeth: B.teeth, triangles: tris, engraving: ['shield', WORDS[0], 'shield', WORDS[1], 'shield', WORDS[0], 'shield', WORDS[1]],
      capHeight: B.cap, tracking: +plan.tracking.toFixed(3), sectorsDeg: plan.sectors.map(s => +s.toFixed(1)),
      map: maps.size, pixelsPerMm: +maps.pxPerMm.toFixed(1),
    };
    if (maps.pxPerMm < 100) report.warnings.push(`back: the engraving has only ${maps.pxPerMm.toFixed(0)} pixels a millimetre`);
    if (plan.tracking < 0.02 || plan.tracking > 0.3) report.warnings.push(`back: the lettering does not fit the ring (spacing ${plan.tracking.toFixed(3)} mm)`);
    if (Math.abs(plan.sectors[0] + plan.sectors[1] - 180) > 0.01) report.warnings.push('back: the engraving does not close the circle');
    if (Math.abs(top + D.backZ) > 1e-9 || coneH(B.toothR0) + B.toothRise > top) report.warnings.push('back: the plateau is not the lowest point');
  }
  return { group };
}
