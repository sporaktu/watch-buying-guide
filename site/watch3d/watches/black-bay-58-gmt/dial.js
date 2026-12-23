// The dial of the Black Bay 58 GMT: the domed black plate with its gilt print, the applied markers, the date behind
// its sloped window, and the polished rehaut up to D.rehautZ. The hands are hands.js's.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. The print was measured on the maker's front picture from the
// middle of the minute ring, letter by letter, and carries the same 1.01 for depth as the figures in dims.js.
// All lettering is this file's own drawing: no font is used.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, flatRing, merge } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { D, dialTop } from './dims.js';
import { drawShield, shield } from './emblem.js';
import { COL } from './finish.js';

const HALF = 14.6;                 // half-extent of the dial canvases, mm
const SIZE = 4096, SURF_SIZE = 2048;
const K = 1.01;                    // depth factor for sizes read off the picture, as in dims.js

// The two paint sets. Surface canvas: red is height, green roughness, blue metalness.
const COLOUR = { dial: COL.dial, print: COL.printTrack, block: COL.printBlock, logo: COL.printLogo, text: COL.printText };
const SURFACE = { dial: 'rgb(110,140,0)', print: 'rgb(165,105,150)' };

// ---------------------------------------------------------------------------------------------
// print

const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
function radial(x, deg, r0, r1, w) {
  const a = polar(r0, deg), b = polar(r1, deg);
  x.lineWidth = w; x.lineCap = 'butt';
  x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
}

/**
 * The sans capitals, as strokes `t` thick in a box `w` wide and `h` tall whose lower left corner is the origin.
 * a and b are the stroke's middle at the left and right edge, c and d at the foot and the top.
 */
const SANS = {
  A: (x, { w, h, a, b, c, m }) => { x.moveTo(a * 0.8, -c); x.lineTo(m, h - c * 0.9); x.lineTo(w - a * 0.8, -c); x.moveTo(w * 0.2, h * 0.31); x.lineTo(w * 0.8, h * 0.31); void b; },
  C: (x, { w, h, a, c }) => { const q = (w - a * 1.7) / (1 + Math.cos(0.62)); x.ellipse(a + q, h / 2, q, h / 2 - c * 0.85, 0, 0.62, TAU - 0.62); },
  D: (x, { h, a, b, c, d, m }) => { x.moveTo(a, c); x.lineTo(m * 0.9, c); x.bezierCurveTo(b * 1.03, c, b * 1.03, d, m * 0.9, d); x.lineTo(a, d); x.closePath(); void h; },
  E: (x, { w, h, a, c, d }) => { x.moveTo(w, c); x.lineTo(a, c); x.lineTo(a, d); x.lineTo(w * 0.98, d); x.moveTo(a, h * 0.52); x.lineTo(w * 0.94, h * 0.52); },
  G: (x, { w, h, a, b, c, m }) => { x.ellipse(m, h / 2, m - a, h / 2 - c * 0.85, 0, 0.66, TAU - 0.62); x.lineTo(b, h * 0.45); x.lineTo(w * 0.53, h * 0.45); },
  H: (x, { h, a, b }) => { x.moveTo(a, 0); x.lineTo(a, h); x.moveTo(b, 0); x.lineTo(b, h); x.moveTo(a, h * 0.53); x.lineTo(b, h * 0.53); },
  I: (x, { h, m }) => { x.moveTo(m, 0); x.lineTo(m, h); },
  M: (x, { h, a, b, c, m }) => { x.moveTo(a, -c); x.lineTo(a, h - c * 0.6); x.lineTo(m, c * 0.6); x.lineTo(b, h - c * 0.6); x.lineTo(b, -c); },
  N: (x, { h, a, b, c }) => { x.moveTo(a, -c); x.lineTo(a, h - c * 0.6); x.lineTo(b, c * 0.6); x.lineTo(b, h + c); },
  O: (x, { h, a, c, m }) => { x.ellipse(m, h / 2, m - a, h / 2 - c * 0.85, 0, 0, TAU); },
  R: (x, { w, h, a, b, d }) => {
    const y = h * 0.47, e = b - w * 0.04;
    x.moveTo(a, 0); x.lineTo(a, d); x.lineTo(w * 0.55, d); x.bezierCurveTo(e * 1.09, d, e * 1.09, y, w * 0.55, y); x.lineTo(a, y);
    x.moveTo(w * 0.5, y); x.bezierCurveTo(w * 0.7, y, w * 0.74, h * 0.25, w - a * 1.1, -a);
  },
  S: (x, { w, h, a, b, c, d, m }) => {
    x.moveTo(b * 0.98, h * 0.7); x.bezierCurveTo(b * 0.95, d + h * 0.035, a * 1.5, d + h * 0.035, a * 1.5, h * 0.71);
    x.bezierCurveTo(a * 1.5, h * 0.5, b, h * 0.57, b, h * 0.27); x.bezierCurveTo(b, c - h * 0.045, a, c - h * 0.045, a, h * 0.31); void m; void w;
  },
  T: (x, { w, h, d, m }) => { x.moveTo(0, d); x.lineTo(w, d); x.moveTo(m, 0); x.lineTo(m, h); },
  V: (x, { w, h, a, c, m }) => { x.moveTo(a * 0.8, h + c); x.lineTo(m, c * 0.9); x.lineTo(w - a * 0.8, h + c); },
  W: (x, { w, h, a, c, m }) => { x.moveTo(a * 0.7, h + c); x.lineTo(w * 0.27, c * 0.6); x.lineTo(m, h - c * 0.6); x.lineTo(w * 0.73, c * 0.6); x.lineTo(w - a * 0.7, h + c); },
};
const SHARP = new Set(['A', 'M', 'N', 'V', 'W', 'R']);      // diagonals run past the box and are cut level at its edge
function capital(x, ch, w, h, t) {
  x.save();
  if (SHARP.has(ch)) { x.beginPath(); x.rect(-0.02 * h, 0, w + 0.04 * h, h); x.clip(); }
  x.lineWidth = t; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 6;
  x.beginPath();
  SANS[ch](x, { w, h, a: t / 2, b: w - t / 2, c: t / 2, d: h - t / 2, m: w / 2 });
  x.stroke();
  x.restore();
}
/** A line of capitals on a baseline; `at` holds each letter's left and right edge as read off the picture. */
function capitals(x, str, base, h, t, at) {
  [...str.replace(' ', '')].forEach((ch, i) => {
    const [l, r] = at[i];
    x.save(); x.translate(l * K, base * K); capital(x, ch, (r - l) * K, h * K, t); x.restore();
  });
}
/** Capitals along the lower edge of the dial, read from inside: the word's middle at clock angle `deg`. */
function curved(x, str, r, deg, h, t, widths, gap) {
  const total = widths.reduce((s, v) => s + v, 0) + gap * (widths.length - 1);
  let at = -total / 2;
  [...str].forEach((ch, i) => {
    const a = deg - (at + widths[i] / 2) / r * 360 / TAU, p = polar(r, a);
    x.save(); x.translate(p[0], p[1]); x.rotate((180 - a) * TAU / 360); x.translate(-widths[i] / 2, -h / 2);
    capital(x, ch, widths[i], h, t); x.restore();
    at += widths[i] + gap;
  });
  return total;
}

// TUDOR: slab serif, each letter 1 tall, in the widths and gaps of the print.
const S = 0.12, STEM = 0.235;
/** A stem from the foot to the top with bracketed slabs; `foot` and `head` give how far each slab runs out left and right. */
function stem(x, l, foot, head) {
  const r = l + STEM, q = 0.055;
  box(x, l, 0, r, 1);
  for (const [slab, y, s] of [[foot, 0, 1], [head, 1, -1]]) {
    if (!slab) continue;
    x.beginPath();
    x.moveTo(l - slab[0], y); x.lineTo(l - slab[0], y + s * S); x.lineTo(l - Math.min(q, slab[0]), y + s * S);
    x.quadraticCurveTo(l, y + s * S, l, y + s * (S + q)); x.lineTo(r, y + s * (S + q));
    x.quadraticCurveTo(r, y + s * S, r + Math.min(q, slab[1]), y + s * S); x.lineTo(r + slab[1], y + s * S); x.lineTo(r + slab[1], y);
    x.closePath(); x.fill();
  }
}
const SLAB = {
  T: { w: 0.97, draw(x, w) {
    const m = w / 2;
    stem(x, m - STEM / 2, [0.185, 0.185], null);
    box(x, 0, 1 - S, w, 1);
    for (const s of [-1, 1]) {      // the bar's ends hang down
      const e = m + s * m;
      x.beginPath(); x.moveTo(e, 1); x.lineTo(e, 0.67); x.lineTo(e - s * 0.1, 0.67);
      x.quadraticCurveTo(e - s * 0.13, 0.86, e - s * 0.25, 1 - S); x.lineTo(e - s * 0.25, 1); x.closePath(); x.fill();
    }
  } },
  U: { w: 1.08, draw(x, w) {
    const l0 = 0.15, l1 = l0 + STEM, r1 = w - 0.13, r0 = r1 - 0.165, y = 0.36;
    box(x, l0, y - 0.01, l1, 1); box(x, r0, y - 0.01, r1, 1);
    box(x, 0, 1 - S, l1 + 0.11, 1); box(x, r0 - 0.15, 1 - S, w, 1);
    x.beginPath();
    x.moveTo(l0, y); x.ellipse((l0 + r1) / 2, y, (r1 - l0) / 2, y + 0.02, 0, Math.PI, TAU);
    x.lineTo(r0, y); x.ellipse((l1 + r0) / 2, y, (r0 - l1) / 2, y - 0.12, 0, TAU, Math.PI, true);
    x.closePath(); x.fill();
  } },
  D: { w: 1.02, draw(x, w) {
    const l = 0.15, i = l + STEM - 0.02;
    stem(x, l, [0.15, 0], [0.15, 0]);
    x.beginPath();
    x.moveTo(i, 1); x.lineTo(0.5, 1); x.bezierCurveTo(0.84, 1, w, 0.79, w, 0.5); x.bezierCurveTo(w, 0.21, 0.84, 0, 0.5, 0); x.lineTo(i, 0); x.closePath();
    x.moveTo(i, 1 - S); x.lineTo(0.47, 1 - S); x.bezierCurveTo(0.68, 1 - S, 0.77, 0.73, 0.77, 0.5); x.bezierCurveTo(0.77, 0.27, 0.68, S, 0.47, S); x.lineTo(i, S); x.closePath();
    x.fill('evenodd');
  } },
  O: { w: 1.08, draw(x, w) {
    x.beginPath();
    x.ellipse(w / 2, 0.5, w / 2, 0.525, 0, 0, TAU);
    x.moveTo(w - 0.265, 0.5); x.ellipse(w / 2, 0.5, w / 2 - 0.265, 0.525 - S, 0, 0, TAU);
    x.fill('evenodd');
  } },
  R: { w: 1.07, draw(x, w) {
    const l = 0.15, i = l + STEM - 0.02, e = 1.0, c = e - 0.2, y = 0.44;
    stem(x, l, [0.15, 0.13], [0.15, 0]);
    x.beginPath();
    x.moveTo(i, 1); x.lineTo(0.62, 1); x.bezierCurveTo(0.88, 1, e, 0.9, e, 0.72); x.bezierCurveTo(e, 0.54, 0.88, y, 0.62, y); x.lineTo(i, y); x.closePath();
    x.moveTo(i, 1 - S); x.lineTo(0.6, 1 - S); x.bezierCurveTo(0.74, 1 - S, c, 0.83, c, 0.72); x.bezierCurveTo(c, 0.61, 0.74, y + S, 0.6, y + S); x.lineTo(i, y + S); x.closePath();
    x.fill('evenodd');
    x.beginPath();        // the leg: a straight diagonal that ends in a slab to the right
    x.moveTo(0.42, y + 0.05); x.lineTo(0.68, y + 0.05); x.lineTo(0.955, S); x.lineTo(w, S); x.lineTo(w, 0); x.lineTo(0.8, 0); x.closePath(); x.fill();
  } },
};
const TUDOR = { base: 4.42, cap: 0.95, left: [-2.77, -1.67, -0.45, 0.65, 1.77] };
function wordmark(x) {
  [...'TUDOR'].forEach((ch, i) => {
    const h = TUDOR.cap * K;
    x.save(); x.translate(TUDOR.left[i] * K, TUDOR.base * K); x.scale(h, h); SLAB[ch].draw(x, SLAB[ch].w); x.restore();
  });
}

// The shield is emblem.js's. Its top edge there is straight; the print's dips twice between three points, so the
// drawing is trimmed along that line here, and the border follows it.
// [R] the shield's place, line and the dip of its top edge, read off the front picture.
const SHIELD = { y: 6.45 * K, h: 1.66 * K, t: 0.145, dip: 0.125 };
function emblem(x) {
  const { y, h, t, dip } = SHIELD, a = 0.38 * h, top = y + h / 2;
  const edge = (drop) => {
    x.moveTo(-a, top - drop);
    x.quadraticCurveTo(-a / 2, top - drop - 2 * dip, 0, top - drop);
    x.quadraticCurveTo(a / 2, top - drop - 2 * dip, a, top - drop);
  };
  x.save();
  x.beginPath(); edge(0); x.lineTo(a, y - h / 2 - 0.1); x.lineTo(-a, y - h / 2 - 0.1); x.closePath(); x.clip();
  x.beginPath(); shield(h, 0, y, 24).forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.clip();
  drawShield(x, 0, y, h, t);
  x.lineWidth = 2 * t; x.lineJoin = 'round'; x.beginPath(); edge(0); x.stroke();
  const bar = top - 0.375 * h;
  box(x, -a * 0.86, bar - t / 2, a * 0.86, bar + t / 2);
  box(x, -t / 2, bar, t / 2, top - t);
  x.restore();
}

const GENEVE = [[-1.89, -1.25], [-1.14, -0.65], [-0.53, 0.04], [0.16, 0.67], [0.68, 1.33], [1.38, 1.89]];
const GMT = [[-1.24, -0.53], [-0.44, 0.45], [0.55, 1.25]];
const MASTER = [[-5.11, -4.5], [-4.47, -3.89], [-3.85, -3.37], [-3.33, -2.87], [-2.8, -2.37], [-2.26, -1.71]];
const CHRONOMETER = [[-1.46, -0.93], [-0.82, -0.34], [-0.23, 0.29], [0.32, 0.93], [0.99, 1.51], [1.57, 2.17], [2.24, 2.83],
  [2.94, 3.37], [3.41, 3.89], [3.97, 4.4], [4.51, 5.07]];

/** Paint the dial. `pal` supplies the paints, so one drawing gives the colour texture and the surface texture. */
function paintDial(x, pal) {
  x.fillStyle = pal.dial; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.strokeStyle = x.fillStyle = pal.print;
  x.lineWidth = D.trackW; x.beginPath(); x.arc(0, 0, D.trackR, 0, TAU); x.stroke();
  for (let i = 0; i < 60; i++) {
    const short = i === 0 || i === 30 || i === 45 || i === 1 || i === 59;
    x.strokeStyle = (i % 5 === 0 && pal.block) || pal.print;
    radial(x, i * 6, short ? D.trackCut : D.tickR0, D.trackR, i % 5 ? D.tickW : D.hourW);
  }
  x.strokeStyle = x.fillStyle = pal.logo || pal.print;
  emblem(x);
  wordmark(x);
  // [R] baselines, cap heights, strokes, radius and angles of the print, read off the front picture (x 1.01).
  capitals(x, 'GENEVE', 3.55, 0.685, 0.108, GENEVE);
  x.strokeStyle = x.fillStyle = pal.text || pal.print;
  capitals(x, 'GMT', -5.215, 0.87, 0.122, GMT);
  capitals(x, 'MASTER CHRONOMETER', -6.215, 0.625, 0.094, MASTER.concat(CHRONOMETER));
  curved(x, 'SWISS', 13.81, 184.97, 0.47, 0.072, [0.4, 0.62, 0.09, 0.4, 0.4], 0.05);
  curved(x, 'MADE', 13.81, 174.64, 0.47, 0.072, [0.48, 0.51, 0.47, 0.42], 0.065);
}

/** A canvas in millimetres drawn in software: a canvas this large on the graphics card can come out blank. */
function softCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}
function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** The satin finish: fine lines running out from the centre, with a little grain, in the height and roughness channels. */
function brush(x, size) {
  let seed = 58039;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) - 0.5;
  const N = 2400, line = new Float32Array(N), G = 256, dots = new Float32Array(G * G);
  for (let i = 0; i < N; i++) line[i] = rnd();
  for (let i = 0; i < G * G; i++) dots[i] = rnd();
  const img = x.getImageData(0, 0, size, size), d = img.data, m = size / 2;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4, u = i - m, v = j - m;
    const f = (Math.atan2(v, u) / TAU + 0.5) * N, n = Math.floor(f), s = line[n % N] + (line[(n + 1) % N] - line[n % N]) * (f - n);
    const fade = Math.min(1, (u * u + v * v) / (m * m * 0.06));      // the lines crowd together at the hub
    const g = dots[(j % G) * G + (i % G)];
    d[k] += s * 26 * fade + g * 16;
    d[k + 1] += s * 26 * fade + g * 10;
  }
  x.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------------------------
// geometry

const uvOf = (px, py) => [0.5 + px / (2 * HALF), 0.5 + py / (2 * HALF)];
function geo(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (idx) g.setIndex(idx);
  return g;
}

/** The domed plate, pierced for the date: strips that run from the window's edge out to the dial's edge. */
function plateGeo() {
  const w = D.dateFrameW / 2, h = D.dateFrameH / 2, cx = D.dateX, n = 320, rows = 26;
  const angles = [];
  for (let i = 0; i < n; i++) angles.push(TAU * i / n);
  for (const c of [Math.atan2(h, w), Math.atan2(h, -w), Math.atan2(-h, -w) + TAU, Math.atan2(-h, w) + TAU]) {   // a strip's edge at each corner
    let best = 0;
    angles.forEach((a, i) => { if (Math.abs(a - c) < Math.abs(angles[best] - c)) best = i; });
    angles[best] = c;
  }
  const P = [], N = [], U = [], idx = [], k = 2 * D.dialDome / (D.dialR * D.dialR);
  for (let i = 0; i <= n; i++) {
    const a = angles[i % n], c = Math.cos(a), s = Math.sin(a);
    const near = Math.min(w / Math.max(1e-9, Math.abs(c)), h / Math.max(1e-9, Math.abs(s)));
    const far = -cx * c + Math.sqrt(cx * cx * c * c - cx * cx + D.dialR * D.dialR);
    for (let j = 0; j <= rows; j++) {
      const l = near + (far - near) * j / rows, x = cx + l * c, y = l * s, m = Math.hypot(k * x, k * y, 1);
      P.push(x, y, dialTop(Math.hypot(x, y))); N.push(k * x / m, k * y / m, 1 / m); U.push(...uvOf(x, y));
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const a = i * (rows + 1) + j, b = a + rows + 1;
    idx.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return geo(P, N, U, idx);
}

/** The four slopes of the date window with their mitred corners, and the short upright edge at their foot. */
function dateFrame(zDisc) {
  const P = [], N = [], U = [], idx = [], div = 12, foot = zDisc - 0.02, mid = zDisc + D.dateLip;
  const corner = (w, h, i) => [[-w, -h], [w, -h], [w, h], [-w, h]][i % 4];
  const strip = (o0, o1, i0, i1, zo, zi) => {
    const start = P.length / 3;
    const e = [o1[0] - o0[0], o1[1] - o0[1]], l = Math.hypot(...e), nx = -e[1] / l, ny = e[0] / l;     // into the opening
    const run = (i0[0] - o0[0]) * nx + (i0[1] - o0[1]) * ny;
    for (let k = 0; k <= div; k++) {
      const t = k / div, a = [o0[0] + e[0] * t, o0[1] + e[1] * t], b = [i0[0] + (i1[0] - i0[0]) * t, i0[1] + (i1[1] - i0[1]) * t];
      const za = zo(a), fall = za - zi, m = Math.hypot(fall, run) || 1;
      for (const [p, z] of [[a, za], [b, zi]]) { P.push(D.dateX + p[0], p[1], z); N.push(nx * fall / m, ny * fall / m, run / m); U.push(p[0], p[1] + z); }
      if (k < div) { const q = start + k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
  };
  const w = D.dateFrameW / 2, h = D.dateFrameH / 2, a = D.dateW / 2, b = D.dateH / 2;
  for (let i = 0; i < 4; i++) {
    strip(corner(w, h, i), corner(w, h, i + 1), corner(a, b, i), corner(a, b, i + 1), p => dialTop(Math.hypot(D.dateX + p[0], p[1])), mid);
    strip(corner(a, b, i), corner(a, b, i + 1), corner(a, b, i), corner(a, b, i + 1), () => mid, foot);
  }
  return geo(P, N, U, idx);
}

/**
 * Outlines as functions of the inset d: a list of [x, y, nx, ny] with the outward normal, always the same count, so
 * a rounded profile can be swept round them and flat sides stay truly flat.
 */
const roundOutline = (cx, cy, r, n = 72) => d => Array.from({ length: n }, (_, i) => {
  const c = Math.cos(TAU * i / n), s = Math.sin(TAU * i / n);
  return [cx + (r - d) * c, cy + (r - d) * s, c, s];
});
const cornerOutline = (pts, r, steps = 5) => d => {       // pts anticlockwise
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const lu = Math.hypot(p[0] - a[0], p[1] - a[1]), lv = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n0 = [(p[1] - a[1]) / lu, -(p[0] - a[0]) / lu], n1 = [(b[1] - p[1]) / lv, -(b[0] - p[0]) / lv];
    const rr = Math.max(0.012, r - d), k = (d + rr) / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    const cx = p[0] - (n0[0] + n1[0]) * k, cy = p[1] - (n0[1] + n1[1]) * k;
    const a0 = Math.atan2(n0[1], n0[0]); let da = Math.atan2(n1[1], n1[0]) - a0; if (da < 0) da += TAU;
    for (let s = 0; s <= steps; s++) { const q = a0 + da * s / steps, c = Math.cos(q), t = Math.sin(q); out.push([cx + rr * c, cy + rr * t, c, t]); }
  }
  return out;
};
/** Sweep a profile of [inset, height, outward share, upward share of the normal] round an outline; `cap` closes the middle. */
function sweep(outline, profile, zAt, cap = false) {
  const P = [], N = [], U = [], idx = [], n = outline(0).length;
  for (const [d, z, no, nz] of profile) {
    const m = Math.hypot(no, nz);
    for (const [x, y, nx, ny] of outline(d)) { P.push(x, y, z + zAt); N.push(nx * no / m, ny * no / m, nz / m); U.push(x, y); }
  }
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    idx.push(a, b, b + n, a, b + n, a + n);
  }
  if (cap) {
    const base = (profile.length - 1) * n, c = P.length / 3; let sx = 0, sy = 0;
    for (let j = 0; j < n; j++) { sx += P[(base + j) * 3] / n; sy += P[(base + j) * 3 + 1] / n; }
    P.push(sx, sy, cap + zAt); N.push(0, 0, 1); U.push(sx, sy);
    for (let j = 0; j < n; j++) idx.push(base + j, base + (j + 1) % n, c);
  }
  return geo(P, N, U, idx);
}

/** The gilt frames, `f` wide with rounded edges, and the lume inside, set a little low and gently domed. */
function markers() {
  const metal = [], lume = [], H = D.markerRise;
  const add = (outline, f, half, z) => {
    const ro = 0.085, ri = 0.05, prof = [[0, -0.2, 1, 0], [0, H - ro, 1, 0]];
    for (let i = 1; i <= 5; i++) { const a = Math.PI / 2 * i / 5; prof.push([ro - ro * Math.cos(a), H - ro + ro * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 * i / 4; prof.push([f - ri + ri * Math.sin(a), H - ri + ri * Math.cos(a), -Math.sin(a), Math.cos(a)]); }
    prof.push([f, H - 0.14, -1, 0]);
    metal.push(sweep(outline, prof, z));
    const e = f - 0.02, top = H - 0.02, low = H - 0.075, L = [];
    const deep = (half - e) * 0.8;
    for (let i = 0; i <= 5; i++) { const t = i / 5, u = 1 - t; L.push([e + deep * t, low + (top - low) * (1 - u * u), (top - low) * 2 * u / deep, 1]); }
    lume.push(sweep(outline, L, z, top));
  };
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const p = polar(D.dotR, h * 30);
    add(roundOutline(p[0], p[1], D.dotOuter), D.dotOuter - D.dotLume, D.dotOuter, dialTop(D.dotR));
  }
  const inradius = (() => { const h = D.triBase - D.triTip, s = Math.hypot(h, D.triHalf); return D.triHalf * h / (D.triHalf + s); })();
  add(cornerOutline([[-D.triHalf, D.triBase], [0, D.triTip], [D.triHalf, D.triBase]], 0.05), D.triFrame, inradius, dialTop(10.9));
  const w = D.batonW / 2;
  for (const a of [Math.PI, -Math.PI / 2]) {
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    const at = (r, q) => [r * c - q * s, r * s + q * c];
    add(cornerOutline([at(D.batonR0, -w), at(D.batonR1, -w), at(D.batonR1, w), at(D.batonR0, w)], 0.05), D.batonFrame, w, dialTop(10.9));
  }
  return { metal: merge(metal), lume: merge(lume) };
}

// ---------------------------------------------------------------------------------------------
// the date: wide round sans figures as strokes (this file's own); 1 is the height between the strokes' middles

const W = 0.61;
const six = x => { x.moveTo(0.585, 0.77); x.bezierCurveTo(0.53, 1.07, 0, 1.17, 0, 0.36); x.moveTo(W, 0.32); x.ellipse(W / 2, 0.32, W / 2, 0.32, 0, 0, TAU); };
const FIG = {
  0: x => { x.ellipse(W / 2, 0.5, W * 0.48, 0.5, 0, 0, TAU); },
  1: x => { x.moveTo(0, 0.74); x.quadraticCurveTo(0.22, 0.76, 0.26, 1.05); x.lineTo(0.26, -0.06); },
  2: x => { x.moveTo(0.02, 0.71); x.bezierCurveTo(0.02, 1.1, W, 1.1, W, 0.7); x.bezierCurveTo(W, 0.36, 0.06, 0.36, 0, 0); x.lineTo(W, 0); },
  3: x => { x.moveTo(0.03, 0.75); x.bezierCurveTo(0.05, 1.08, 0.57, 1.09, 0.57, 0.76); x.bezierCurveTo(0.57, 0.6, 0.45, 0.54, 0.24, 0.54);
    x.moveTo(0.24, 0.54); x.bezierCurveTo(0.48, 0.54, W, 0.46, W, 0.28); x.bezierCurveTo(W, -0.1, 0.01, -0.1, 0, 0.27); },
  4: x => { x.miterLimit = 2.2; x.moveTo(0.47, -0.06); x.lineTo(0.47, 1); x.lineTo(0, 0.3); x.lineTo(0.64, 0.3); },
  5: x => { x.moveTo(0.56, 1); x.lineTo(0.11, 1); x.lineTo(0.04, 0.5); x.bezierCurveTo(0.17, 0.68, W, 0.72, W, 0.33); x.bezierCurveTo(W, -0.1, 0.02, -0.11, 0, 0.23); },
  6: six,
  7: x => { x.moveTo(0, 1); x.lineTo(W, 1); x.quadraticCurveTo(0.24, 0.55, 0.19, -0.06); },
  8: x => { x.ellipse(W / 2, 0.765, W * 0.42, 0.235, 0, 0, TAU); x.moveTo(W, 0.265); x.ellipse(W / 2, 0.265, W / 2, 0.265, 0, 0, TAU); },
  9: x => { x.translate(W, 1); x.rotate(Math.PI); six(x); },
};
const FIG_W = { 1: 0.26, 4: 0.64 };
const DATE = { h: 1.32, stroke: 0.195, gap: 0.25 };      // [R] off the front picture: 1.5 tall over the strokes
const figWidths = day => [...String(day)].map(f => FIG_W[f] ?? W);
const dateWidth = day => { const w = figWidths(day); return (w.reduce((s, v) => s + v, 0) + DATE.gap * (w.length - 1)) * DATE.h + DATE.stroke; };

function dateDisc(aniso, z) {
  const pad = 0.21, w = D.dateW + 2 * pad, h = D.dateH + 2 * pad;
  const c = document.createElement('canvas');
  c.width = 640; c.height = Math.round(640 * h / w);
  const x = c.getContext('2d', { willReadFrequently: true }), k = c.width / w;
  const map = canvasTexture(c, aniso);
  const draw = (day) => {
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
    x.fillStyle = COL.dateDisc; x.fillRect(-w / 2, -h / 2, w, h);
    const shade = (x0, y0, x1, y1, a) => {        // the frame's shadow along the opening's edges
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(30,26,14,${a})`); g.addColorStop(1, 'rgba(30,26,14,0)');
      x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
    };
    shade(0, D.dateH / 2, 0, D.dateH / 2 - 0.22, 0.4);
    shade(-D.dateW / 2, 0, -D.dateW / 2 + 0.16, 0, 0.28);
    shade(D.dateW / 2, 0, D.dateW / 2 - 0.1, 0, 0.16);
    const widths = figWidths(day);
    x.save();
    x.translate(-(dateWidth(day) - DATE.stroke) / 2, -DATE.h / 2); x.scale(DATE.h, DATE.h);
    x.strokeStyle = COL.dateInk; x.lineWidth = DATE.stroke / DATE.h; x.lineCap = 'butt'; x.lineJoin = 'miter';
    [...String(day)].forEach((f, i) => { x.save(); x.beginPath(); FIG[f](x); x.stroke(); x.restore(); x.translate(widths[i] + DATE.gap, 0); });
    x.restore();
    map.needsUpdate = true;
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0 }));
  mesh.name = 'date disc'; mesh.receiveShadow = true;
  mesh.position.set(D.dateX, 0, z);
  return { mesh, draw };
}

// ---------------------------------------------------------------------------------------------

/**
 * The rehaut: a polished steel cone. A STATED TRICK: the studio's surroundings know nothing of the dial, so the marks
 * the real ring mirrors are painted on it, pale on grey as in the maker's picture, with the dial's dark at its foot.
 */
function rehautMesh(M, aniso) {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 64;
  const x = c.getContext('2d', { willReadFrequently: true });
  const g = x.createLinearGradient(0, 64, 0, 0);        // the canvas's lower edge is the ring's foot
  g.addColorStop(0, '#17181a'); g.addColorStop(0.16, '#2b2c2e'); g.addColorStop(0.3, '#a6a7a8'); g.addColorStop(0.75, '#bfc0c1'); g.addColorStop(1, '#d2d3d4');
  x.fillStyle = g; x.fillRect(0, 0, 4096, 64);
  for (let i = 0; i < 60; i++) {
    const u = (((90 - i * 6) / 360 + 1) % 1) * 4096, w = (i % 5 ? 0.15 : 0.55) / (TAU * 14.9) * 4096;
    x.fillStyle = 'rgba(255,226,186,0.5)';
    for (const v of [u, u + 4096]) x.fillRect(v - w / 2, 6, w, 40);
  }
  const r0 = D.dialR - D.rehautFoot, slope = (D.rehautZ - dialTop(D.dialR)) / (D.rehautR - D.dialR), rows = 5;
  const r = i => r0 + (D.rehautR - r0) * i / (rows - 1);
  const ring = gridGeo(rows, 240, (i, j, o) => {
    const a = TAU * j / 240;
    o[0] = r(i) * Math.cos(a); o[1] = r(i) * Math.sin(a); o[2] = dialTop(D.dialR) + (r(i) - D.dialR) * slope;
  }, (i, j, o) => { o[0] = j / 240; o[1] = i / (rows - 1); }, { closedJ: true });
  const mat = M.rehaut.clone();
  mat.color.set(0xfff7ec); mat.map = canvasTexture(c, aniso); mat.roughness = 0.22;   // a warm tint against the studio's cool light mat.envMapIntensity = 1;
  const mesh = new THREE.Mesh(ring, mat);
  mesh.name = 'rehaut'; mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------------------------

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();

  const t0 = performance.now(), colK = SIZE / (2 * HALF);
  let t1 = t0, t2 = t0;
  const [colC, srfC] = await kept('black-bay-58-gmt', 'dial', [], () => {
    const col = softCanvas(SIZE, HALF);
    paintDial(col.x, COLOUR);
    t1 = performance.now();
    const srf = softCanvas(SURF_SIZE, HALF);
    paintDial(srf.x, SURFACE);
    brush(srf.x, SURF_SIZE);
    t2 = performance.now();
    return [col.c, srf.c];
  });
  if (t1 === t0) t1 = t2 = performance.now();
  // has the print reached the canvas? the T's stem and the block at 3 against the plain dial
  const colX = colC.getContext('2d', { willReadFrequently: true });
  const at = (px, py) => colX.getImageData(Math.round(SIZE / 2 + px * colK), Math.round(SIZE / 2 - py * colK), 1, 1).data[0];
  const probe = { stem: at((TUDOR.left[0] + 0.46) * K, 4.9), block: at(12.8, 0), plain: at(0, 2) };
  if (probe.stem < 150 || probe.block < 150 || probe.plain > 60) report.warnings.push('dial: the print did not reach the canvas');
  if (t1 - t0 > 2000 || t2 - t1 > 2000) report.warnings.push(`dial: painting took ${Math.round(t1 - t0)} and ${Math.round(t2 - t1)} ms, over 2 s for a canvas`);

  const surf = canvasTexture(srfC, aniso, false);
  const plate = new THREE.Mesh(plateGeo(), new THREE.MeshPhysicalMaterial({
    map: canvasTexture(colC, aniso), roughnessMap: surf, roughness: 1, metalnessMap: surf, metalness: 0.55, bumpMap: surf, bumpScale: 0.35, specularIntensity: 0.35,
    specularColor: new THREE.Color(1, 0.97, 0.91),      // the studio's cool light would turn the black navy; the photos show a neutral charcoal
  }));
  plate.name = 'dial plate'; plate.receiveShadow = true;
  group.add(plate);

  const zDate = dialTop(D.dateX) - D.dateSink;
  const frame = new THREE.Mesh(dateFrame(zDate), F.dateFrame);
  frame.name = 'date frame'; frame.receiveShadow = true;
  const date = dateDisc(aniso, zDate);
  const shut = new THREE.Mesh(flatRing(0, D.dialR + 0.1, zDate - 0.06, { segs: 96 }), M.gasket);
  shut.name = 'dial underside';
  group.add(frame, date.mesh, shut);
  const wide = [];
  for (let d = 1; d <= 31; d++) if (dateWidth(d) > D.dateW - 0.1) wide.push(d);
  if (wide.length || DATE.h + DATE.stroke > D.dateH - 0.1) report.warnings.push(`dial: these dates do not fit the window: ${wide.join(', ') || 'all, by height'}`);

  const mk = markers();
  const gilt = new THREE.Mesh(mk.metal, F.gilt), lume = new THREE.Mesh(mk.lume, M.lume);
  gilt.name = 'marker frames'; lume.name = 'marker lume';
  gilt.castShadow = gilt.receiveShadow = lume.receiveShadow = true;
  group.add(gilt, lume);
  group.add(rehautMesh(M, aniso));

  let tris = 0;
  group.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.dial = {
    date: null, dateChange: 'at once, at midnight', pxPerMm: +colK.toFixed(1), triangles: tris, probe,
    paintMs: [Math.round(t1 - t0), Math.round(t2 - t1)], markerTopZ: +(dialTop(D.dotR) + D.markerRise).toFixed(3), dateDiscZ: +zDate.toFixed(3),
  };
  if (tris > 90000) report.warnings.push(`dial: ${tris} triangles, over its 90,000`);

  let shown = null;
  const tick = (now) => {
    const day = now.getDate();
    if (day === shown) return;
    shown = day;
    date.draw(day);
    report.dial.date = day;
  };
  tick(new Date());
  return { group, tick };
}
