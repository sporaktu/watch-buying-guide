// The dial of the Black Bay Chrono: the domed plate and its print, the two sunken
// sub-dials, the applied markers, the date behind its window and the rehaut. The hands are hands.js's.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Positions of print were measured on the press picture
// (geometry) and the hand-held and macro photographs (letterforms, detail), against the dial's radius.
// Every version's print is in the same place (all thirteen fronts agree to 0.1 degree on the track); the colours are a row of finish.js's DIALS.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, roundPoly, insetPoly, bevelPlate, merge, xform, rng } from '../../kit/geo.js';
import { polar, letters, arcLetters } from '../../kit/type.js';
import { D, dialTop, subFloor } from './dims.js';
import { drawShield } from './emblem.js';

const HALF = 15.8;                 // half-extent of the dial canvases, mm
const SIZE = 4096, SURF_SIZE = 2048;

// --- sizes of this part alone, measured on the press picture.
// Minute track: a ring line whose outer edge is at D.trackR1, marks hanging inward.
const TRACK = { ring: D.trackR1, ringW: 0.07, minute: D.trackR0, minuteW: 0.13, quarter: 13.9, quarterW: 0.1, hour: D.trackHour, hourW: 0.36 };
const SWISS = { r: 14.84, cap: 0.32 };
const TRI = { base: D.triBase, tip: D.triTip, half: D.triHalf, rim: 0.22 };
const DOT_LUME = 0.95;
const DATE = { w: 2.0, h: 2.75, bevel: 0.38, lip: 0.12, drop: 0.5, numeral: 2.24 };   // the white opening; D.dateW is the bevel's outer width
const STEP = 0.04;                 // the chamfer at a sub-dial's rim
const GROOVED = 3.15;              // inside this radius a sub-dial's floor is finely grooved
const GENEVE_ACCENT = false;       // no accent can be seen on the first E in any of the photographs
const REHAUT_FOOT = 0.06;          // the rehaut starts this far inside the dial's edge, below it, so no gap shows

// The surface canvas: red is height (the print stands a little proud), green is roughness.
const SURFACE = { dial: 'rgb(120,238,0)', print: 'rgb(150,226,0)', red: 'rgb(150,226,0)', floor: 'rgb(120,200,0)', white: 'rgb(170,200,0)', shade: false };

// ---------------------------------------------------------------------------------------------
// drawing helpers (millimetres, +Y up, angles clockwise from 12)

const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
function tick(x, deg, r0, r1, w) {
  const a = polar(r0, deg), b = polar(r1, deg);
  x.lineWidth = w; x.lineCap = 'butt';
  x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
}

/**
 * A line of Jost capitals `width` wide, centred on (cx, y). The real faces are wider than Jost, so the letters
 * are widened until the spacing left between them is `track` of the cap height, rather than spaced far apart.
 */
function line(x, str, cx, y, cap, width, weight = 500, track = 0.14, skew = 0) {
  x.font = `${weight} ${(cap / 0.7) * 100}px Jost`;
  const chars = [...str];
  const natural = chars.reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const stretch = Math.max(0.8, Math.min(1.45, (width - track * cap * (chars.length - 1)) / natural));
  x.save();
  x.translate(cx, y); x.transform(1, 0, skew, 1, 0, 0); x.scale(stretch, 1);
  letters(x, str, cap, { weight, fit: width / stretch });
  x.restore();
  return { natural, stretch };
}

// The wordmark's five letters as outlines 1 tall: thick stems, thin arms, slab serifs (this model's own drawing).
const S = 0.095, T = 0.26;
function bracket(x, cx, cy, sx, sy, r = 0.07) {
  x.beginPath();
  x.moveTo(cx - sx * 0.01, cy - sy * 0.01); x.lineTo(cx + sx * r, cy - sy * 0.01);
  x.quadraticCurveTo(cx, cy, cx - sx * 0.01, cy + sy * r);
  x.closePath(); x.fill();
}
const GLYPH = {
  T: { w: 1.0, draw(x) {
    const a = 0.5 - T / 2, b = 0.5 + T / 2;
    box(x, a, 0, b, 1); box(x, a - 0.17, 0, b + 0.17, S); box(x, 0, 1 - S * 1.15, 1, 1);
    for (const s of [-1, 1]) {      // the bar's ends hang down as serifs
      const e = 0.5 + s * 0.5;
      x.beginPath(); x.moveTo(e, 1); x.lineTo(e, 0.66); x.lineTo(e - s * 0.06, 0.66);
      x.quadraticCurveTo(e - s * 0.08, 0.86, e - s * 0.22, 1 - S * 1.15); x.lineTo(e - s * 0.22, 1); x.closePath(); x.fill();
    }
    bracket(x, a, S, -1, 1); bracket(x, b, S, 1, 1); bracket(x, a, 1 - S * 1.15, -1, -1); bracket(x, b, 1 - S * 1.15, 1, -1);
  } },
  U: { w: 1.16, draw(x) {
    const l0 = 0.15, l1 = l0 + T, r0 = 0.89, r1 = 1.01, y = 0.36;
    box(x, l0, y, l1, 1); box(x, r0, y, r1, 1);
    box(x, 0, 1 - S, l1 + 0.15, 1); box(x, r0 - 0.15, 1 - S, 1.16, 1);
    x.beginPath();
    x.moveTo(l0, y); x.ellipse((l0 + r1) / 2, y, (r1 - l0) / 2, y + 0.015, 0, Math.PI, TAU);
    x.lineTo(r0, y); x.ellipse((l1 + r0) / 2, y, (r0 - l1) / 2, y - 0.1, 0, TAU, Math.PI, true);
    x.closePath(); x.fill();
  } },
  D: { w: 1.06, draw(x) {
    const l0 = 0.15, l1 = l0 + T;
    box(x, l0, 0, l1, 1); box(x, 0, 0, 0.5, S); box(x, 0, 1 - S, 0.5, 1);
    x.beginPath();
    x.moveTo(l1 - 0.02, 1); x.lineTo(0.55, 1);
    x.bezierCurveTo(0.87, 1, 1.06, 0.8, 1.06, 0.5); x.bezierCurveTo(1.06, 0.2, 0.87, 0, 0.55, 0);
    x.lineTo(l1 - 0.02, 0); x.closePath();
    x.moveTo(l1 - 0.02, 1 - S); x.lineTo(0.5, 1 - S);
    x.bezierCurveTo(0.69, 1 - S, 0.78, 0.76, 0.78, 0.5); x.bezierCurveTo(0.78, 0.24, 0.69, S, 0.5, S);
    x.lineTo(l1 - 0.02, S); x.closePath();
    x.fill('evenodd');
  } },
  O: { w: 1.12, draw(x) {
    x.beginPath();
    x.ellipse(0.56, 0.5, 0.56, 0.515, 0, 0, TAU);
    x.moveTo(0.56 + 0.56 - T - 0.03, 0.5); x.ellipse(0.56, 0.5, 0.56 - T - 0.03, 0.515 - S, 0, 0, TAU);
    x.fill('evenodd');
  } },
  R: { w: 1.12, draw(x) {
    const l0 = 0.15, l1 = l0 + T, i = l1 - 0.02, e = 0.93, c = e - T + 0.03;
    box(x, l0, 0, l1, 1); box(x, 0, 0, l1 + 0.15, S); box(x, 0, 1 - S, 0.45, 1);
    bracket(x, l0, S, -1, 1); bracket(x, l1, S, 1, 1);
    x.beginPath();
    x.moveTo(i, 1); x.lineTo(0.58, 1);
    x.bezierCurveTo(0.8, 1, e, 0.9, e, 0.735); x.bezierCurveTo(e, 0.57, 0.8, 0.47, 0.58, 0.47);
    x.lineTo(i, 0.47); x.closePath();
    x.moveTo(i, 1 - S); x.lineTo(c - 0.16, 1 - S);
    x.bezierCurveTo(c - 0.04, 1 - S, c, 0.84, c, 0.735); x.bezierCurveTo(c, 0.63, c - 0.04, 0.47 + S, c - 0.16, 0.47 + S);
    x.lineTo(i, 0.47 + S); x.closePath();
    x.fill('evenodd');
    x.beginPath();        // the leg, curving down to a foot that runs out to the right
    x.moveTo(0.46, 0.53); x.lineTo(0.64, 0.53);
    x.bezierCurveTo(0.8, 0.48, 0.88, 0.36, 0.9, 0.2); x.bezierCurveTo(0.91, 0.115, 0.97, S, 1.12, S);
    x.lineTo(1.12, 0); x.lineTo(0.86, 0);
    x.bezierCurveTo(0.74, 0, 0.92 - T, 0.06, 0.905 - T, 0.17); x.bezierCurveTo(0.88 - T, 0.34, 0.6, 0.44, 0.46, 0.47);
    x.closePath(); x.fill();
  } },
};
function wordmark(x, cx, cy, h, width) {
  const word = [...'TUDOR'].map(ch => GLYPH[ch]);
  const gap = (width / h - word.reduce((s, g) => s + g.w, 0)) / (word.length - 1);
  x.save();
  x.translate(cx - width / 2, cy - h / 2); x.scale(h, h);
  for (const g of word) { g.draw(x); x.translate(g.w + gap, 0); }
  x.restore();
}

const SHIELD = { y: 7.93, h: 1.55, t: 0.11 };
function emblem(x) {
  const { y, h, t } = SHIELD;
  drawShield(x, 0, y, h, t);
  // the real shield's upper part is crossed by a bar, with a short post above it making two small windows
  const bar = y + h / 2 - 0.39 * h, side = 0.84 * h * 0.45 - t / 2;
  box(x, -side, bar - t / 2, side, bar + t / 2);
  box(x, -t / 2, bar, t / 2, y + h / 2 - t / 2);
}

/** One sub-dial's print about its centre: `n` marks, long at every fifth, and its numerals. */
function subDial(x, cx, n, numerals) {
  x.save();
  x.translate(cx, 0);
  for (let i = 0; i < n; i++) {
    const deg = i * 360 / n, long = i % 5 === 0;
    const numbered = long && numerals.some(m => Math.abs(m.mark - i) < 0.5);
    if (long) tick(x, deg, numbered ? 3.3 : 3.05, 4.2, 0.12); else tick(x, deg, 3.85, 4.17, 0.1);
  }
  for (const m of numerals) {
    x.save(); x.translate(m.x, m.y); letters(x, m.text, 0.8, { weight: 500, tracking: 0.06 }); x.restore();
  }
  x.restore();
}

/** The strokes of a sunray's brushing, from the centre out, each a little lighter or darker than the plate. */
function strokes(x) {
  const r = rng(79363);
  x.lineCap = 'butt';
  for (let i = 0; i < 5200; i++) {
    const v = r(), r0 = 0.5 + 13 * Math.sqrt(r()), long = 1.5 + 5 * r();
    x.strokeStyle = v < 0.5 ? `rgba(0,0,0,${0.015 + 0.065 * r()})` : `rgba(255,255,255,${0.01 + 0.06 * r()})`;
    tick(x, 360 * r(), r0, Math.min(HALF, r0 + long), 0.012 + 0.03 * r());
  }
}

/**
 * Paint the dial and the sub-dials' floors. `pal` supplies the paints, so the same drawing gives the colour
 * texture and, with another palette, the surface texture.
 */
function paintDial(x, pal) {
  x.fillStyle = pal.dial; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  if (pal.rays) strokes(x);
  for (const s of [-1, 1]) {
    x.fillStyle = pal.floor; x.beginPath(); x.arc(s * D.subX, 0, D.subR - 0.01, 0, TAU); x.fill();
    if (pal.shade) {      // the step's shadow on the floor, deepest up and to the left where the key lamp is
      const g = x.createRadialGradient(s * D.subX + 0.12, -0.12, D.subR - 0.75, s * D.subX, 0, D.subR);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${pal.shade})`);
      x.fillStyle = g; x.beginPath(); x.arc(s * D.subX, 0, D.subR - 0.01, 0, TAU); x.fill();
    }
  }

  // `bold`: dark print on a pale plate shows thinner than it is, for the light plate runs over its edges in the picture; Tudor's is as black there
  const wide = 1.4 * (pal.bold || 0);
  // minute track: a ring line, 60 minute marks, three quarter marks between each pair, twelve heavy hour marks
  x.strokeStyle = pal.print;
  x.lineWidth = TRACK.ringW; x.beginPath(); x.arc(0, 0, TRACK.ring - TRACK.ringW / 2, 0, TAU); x.stroke();
  for (let i = 0; i < 240; i++) {
    const deg = i * 1.5;
    if (i % 20 === 0) tick(x, deg, i % 60 === 0 && i !== 0 ? TRACK.minute : TRACK.hour, TRACK.ring - 0.01, TRACK.hourW + wide);
    else if (i % 4 === 0) tick(x, deg, TRACK.minute, TRACK.ring - 0.01, TRACK.minuteW + wide);
    else tick(x, deg, TRACK.quarter, TRACK.ring - 0.01, TRACK.quarterW + wide);
  }

  x.fillStyle = pal.print;
  emblem(x);
  wordmark(x, 0, 6.3, 0.86, 5.25);
  const gen = line(x, 'GENEVE', 0, 5.26, 0.62, 3.65, 500, 0.12);
  if (GENEVE_ACCENT) {
    x.save(); x.translate(-3.65 / 2 + 0.62 * 1.12 * gen.stretch + 0.3, 5.26 + 0.31 + 0.14); x.rotate(0.5);
    box(x, -0.14, -0.035, 0.14, 0.035); x.restore();
  }
  const heavy = (draw) => { for (const d of pal.bold ? [-pal.bold, pal.bold] : [0]) { x.save(); x.translate(d, 0); draw(); x.restore(); } };
  heavy(() => {
    line(x, 'CHRONOMETER', 0, -6.6, 0.48, 6.5, 600);
    line(x, 'OFFICIALLY CERTIFIED', 0, -7.49, 0.48, 9.15, 600);
  });
  arcLetters(x, 'SWISS', SWISS.r, 185.05, SWISS.cap, { weight: 600, inward: true, fit: 2.2 });
  arcLetters(x, 'MADE', SWISS.r, 174.9, SWISS.cap, { weight: 600, inward: true, fit: 1.86 });

  // the depth rating in red: upright figures, sloped units, spaced as printed
  x.fillStyle = pal.red;
  const y = -5.63, cap = 0.59, lean = 0.21;
  heavy(() => {
    line(x, '200', -1.735, y, cap, 1.53, 600, 0.1);
    line(x, 'm', -0.42, y, cap, 0.64, 600, 0.1, lean);
    for (const dy of [0.05, 0.36]) { x.beginPath(); x.arc(0.15, y - cap / 2 + dy, 0.055, 0, TAU); x.fill(); }
    line(x, '660', 1.03, y, cap, 1.54, 600, 0.1);
    line(x, 'ft', 2.25, y, cap, 0.5, 600, 0.1, lean);
  });

  // the sub-dials: running seconds at 9, the 45-minute counter at 3
  x.fillStyle = x.strokeStyle = pal.white;
  subDial(x, -D.subX, 60, [
    { mark: 0, text: '60', x: 0, y: 2.4 }, { mark: 15, text: '15', x: 2.3, y: 0 },
    { mark: 30, text: '30', x: 0, y: -2.4 }, { mark: 45, text: '45', x: -2.3, y: 0 }]);
  subDial(x, D.subX, 45, [
    { mark: 0, text: '45', x: 0, y: 2.32 }, { mark: 15, text: '15', x: 1.8, y: -1.36 }, { mark: 30, text: '30', x: -1.8, y: -1.36 }]);
}

/** A canvas in millimetres drawn in software (a 4096 canvas on the graphics card can come out blank after a large even-odd fill). */
function softCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}
function canvasTexture(canvas, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** The dial's fine orange-peel grain, added to the height channel of the surface canvas. */
function grain(x, size) {
  const N = 256, a = new Float32Array(N * N), b = new Float32Array(N * N);
  let seed = 20261128;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < N * N; i++) a[i] = rnd() - 0.5;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {      // a small blur, so grains are two or three pixels
    let s = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) s += a[((j + v + N) % N) * N + ((i + u + N) % N)] * (u || v ? 1 : 2);
    b[j * N + i] = s / 10;
  }
  const img = x.getImageData(0, 0, size, size), d = img.data;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4;
    d[k] = Math.max(0, Math.min(255, d[k] + b[(j % N) * N + (i % N)] * 300 + b[((j >> 2) % N) * N + ((i >> 2) % N)] * 110));
  }
  x.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------------------------
// geometry

const uvOf = (px, py) => [0.5 + px / (2 * HALF), 0.5 + py / (2 * HALF)];

/**
 * A strip round (cx, cy) between radius r0 at height z0 and r1 at z1; the heights may be functions of the point
 * on the circle of radius `rim` at that angle (the dial is domed, so a sub-dial's rim is not level).
 * `uvR` gives the radius at which the dial canvas is read for a radius of the strip; `lean` tips the shading
 * normal towards +Z by that share.
 */
function band(cx, cy, r0, z0, r1, z1, segs, { rim = r0, uvR = r => r, lean = 0, inward = true } = {}) {
  const P = [], N = [], U = [], idx = [];
  const zf = (z, px, py) => (typeof z === 'function' ? z(px, py) : z);
  for (let j = 0; j <= segs; j++) {
    const a = TAU * j / segs, c = Math.cos(a), s = Math.sin(a);
    const px = cx + rim * c, py = cy + rim * s, za = zf(z0, px, py), zb = zf(z1, px, py);
    let nr = zb - za, nz = -(r1 - r0);
    if (nz < -1e-9 || (Math.abs(nz) <= 1e-9 && (nr > 0) === inward)) { nr = -nr; nz = -nz; }
    let n = [nr * c, nr * s, nz];
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    if (lean) { n = [n[0] * (1 - lean), n[1] * (1 - lean), n[2] * (1 - lean) + lean]; const m = Math.hypot(...n); n = n.map(v => v / m); }
    for (const [r, z] of [[r0, za], [r1, zb]]) {
      P.push(cx + r * c, cy + r * s, z); N.push(...n);
      const ur = uvR(r); U.push(...uvOf(cx + ur * c, cy + ur * s));
    }
  }
  // wind the faces to agree with the normal
  const e1 = [P[6] - P[0], P[7] - P[1], P[8] - P[2]], e2 = [P[3] - P[0], P[4] - P[1], P[5] - P[2]];
  const g0 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const same = g0[0] * N[0] + g0[1] * N[1] + g0[2] * N[2] > 0;
  for (let j = 0; j < segs; j++) {
    const a = j * 2, b = a + 1, c = a + 2, d = a + 3;
    if (same) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  return geo(P, N, U, idx);
}
function geo(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (idx) g.setIndex(idx);
  return g;
}

const SUB_SEGS = 128, EDGE_SEGS = 288;
/** Outline of the date's opening `grow` wider all round than the white opening, anticlockwise, each side in `div` parts. */
function dateOutline(grow, div = 8) {
  const w = DATE.w / 2 + grow, h = DATE.h / 2 + grow, c = [[-w, -h], [w, -h], [w, h], [-w, h]], out = [];
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4];
    for (let k = 0; k < div; k++) out.push([a[0] + (b[0] - a[0]) * k / div, D.dateY + a[1] + (b[1] - a[1]) * k / div]);
  }
  return out;
}

/** Delaunay triangulation of points [x, y] (Bowyer and Watson's way): faces as index triples, anticlockwise. */
function delaunay(pts) {
  const n = pts.length, big = 1e3, P = pts.concat([[-3 * big, -big], [3 * big, -big], [0, 3 * big]]);
  const make = (a, b, c) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
    const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
    return { a, b, c, x: ux, y: uy, r: (ax - ux) * (ax - ux) + (ay - uy) * (ay - uy) };
  };
  let tris = [make(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const [px, py] = P[i], keep = [], edges = new Map();
    for (const t of tris) {
      if ((px - t.x) * (px - t.x) + (py - t.y) * (py - t.y) < t.r * (1 - 1e-10)) {
        for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
          const back = v + ',' + u;
          if (edges.has(back)) edges.delete(back); else edges.set(u + ',' + v, [u, v]);
        }
      } else keep.push(t);
    }
    for (const [u, v] of edges.values()) keep.push(make(u, v, i));
    tris = keep;
  }
  return tris.filter(t => t.a < n && t.b < n && t.c < n).map(t => [t.a, t.b, t.c]);
}

/** The domed plate, pierced by the two sub-dials and the date; points spread over it let the faces follow the dome. */
function plateGeo(info) {
  const pts = [];
  const circle = (cx, cy, r, n) => { for (let i = 0; i < n; i++) pts.push([cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)]); };
  circle(0, 0, D.dialR, EDGE_SEGS); circle(-D.subX, 0, D.subR, SUB_SEGS); circle(D.subX, 0, D.subR, SUB_SEGS);
  pts.push(...dateOutline(DATE.bevel));
  const dw = DATE.w / 2 + DATE.bevel, dh = DATE.h / 2 + DATE.bevel;
  const inSub = (px, py, m) => Math.hypot(Math.abs(px) - D.subX, py) < D.subR + m;
  const inDate = (px, py, m) => Math.abs(px) < dw + m && Math.abs(py - D.dateY) < dh + m;
  // rings of points, closer together towards each opening's edge, where the faces must turn in to short sides
  for (let r = 0.4, k = 0; r < D.dialR - 0.2; r += 0.55, k++) {
    const n = Math.ceil(TAU * r / 0.6);
    for (let i = 0; i < n; i++) {
      const a = TAU * (i + (k % 2) * 0.5) / n + k * 0.37, px = r * Math.cos(a), py = r * Math.sin(a);
      if (!inSub(px, py, 0.3) && !inDate(px, py, 0.3)) pts.push([px, py]);
    }
  }
  const rim = pts.length;
  pts.push([0, 0], [-D.subX, 0], [D.subX, 0], [0, D.dateY]);      // one point in each opening keeps its rim's faces apart from the plate's
  const P = [], N = [], U = [], idx = [];
  const k = 2 * D.dialDome / (D.dialR * D.dialR);
  for (const p of pts) {
    P.push(p[0], p[1], dialTop(Math.hypot(p[0], p[1])));
    const l = Math.hypot(k * p[0], k * p[1], 1);
    N.push(k * p[0] / l, k * p[1] / l, 1 / l); U.push(...uvOf(p[0], p[1]));
  }
  const edges = new Set();
  let thin = 0;
  for (const [a, b, c] of delaunay(pts)) {
    const gx = (pts[a][0] + pts[b][0] + pts[c][0]) / 3, gy = (pts[a][1] + pts[b][1] + pts[c][1]) / 3;
    if (inSub(gx, gy, 0) || inDate(gx, gy, 0)) continue;
    const area = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]);
    if (Math.abs(area) < 2e-3) thin++;
    idx.push(a, b, c);
    edges.add(a + ',' + b).add(b + ',' + c).add(c + ',' + a);
  }
  // every side of every outline must be a side of a face, or the plate does not meet its rims
  let missing = 0;
  const ring = (start, n) => { for (let i = 0; i < n; i++) { const u = start + i, v = start + (i + 1) % n; if (!edges.has(u + ',' + v) && !edges.has(v + ',' + u)) missing++; } };
  ring(0, EDGE_SEGS); ring(EDGE_SEGS, SUB_SEGS); ring(EDGE_SEGS + SUB_SEGS, SUB_SEGS); ring(EDGE_SEGS + 2 * SUB_SEGS, 32);
  info.platePoints = rim; info.plateFaces = idx.length / 3; info.plateRimSidesMissing = missing; info.plateThinFaces = thin;
  return geo(P, N, U, idx);
}

/** The slope and the upright lip round the date's opening, flat faces facing into it. */
function dateFrame() {
  const outer = dateOutline(DATE.bevel), inner = dateOutline(0), n = outer.length;
  const P = [], N = [], U = [];
  const zo = outer.map(p => dialTop(Math.hypot(p[0], p[1])));
  const zm = Math.min(...zo) - DATE.bevel, zl = zm - DATE.lip;
  const quad = (a, b, c, d) => {      // a, b on the upper edge, c, d below them
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...nn) || 1; nn = nn.map(v => v / l);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - D.dateY;
    const flip = nn[2] < -1e-6 || (Math.abs(nn[2]) <= 1e-6 && nn[0] * mx + nn[1] * my > 0);
    if (flip) nn = nn.map(v => -v);
    for (const v of (flip ? [a, d, b, b, d, c] : [a, b, d, b, c, d])) { P.push(...v); N.push(...nn); U.push(...uvOf(v[0], v[1])); }
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    quad([...outer[i], zo[i]], [...outer[j], zo[j]], [...inner[j], zm], [...inner[i], zm]);
    quad([...inner[i], zm], [...inner[j], zm], [...inner[j], zl], [...inner[i], zl]);
  }
  return { g: geo(P, N, U, null), zl };
}

/** A sub-dial's floor between two radii: `uv` reads the dial canvas, `uv1` runs outward and round for the grooves. */
function floorGeo(cx, r0, r1, z) {
  const P = [], N = [], U = [], U1 = [], idx = [];
  for (let j = 0; j <= SUB_SEGS; j++) {
    const a = TAU * j / SUB_SEGS, c = Math.cos(a), s = Math.sin(a);
    for (const r of [r0, r1]) {
      P.push(cx + r * c, r * s, z); N.push(0, 0, 1); U.push(...uvOf(cx + r * c, r * s)); U1.push(r / GROOVE_SPAN, j / SUB_SEGS * 24);
    }
    if (j < SUB_SEGS) { const k = j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = geo(P, N, U, idx);
  g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2));
  return g;
}
const GROOVE_PITCH = 0.065, GROOVE_SPAN = GROOVE_PITCH * 16;   // sixteen grooves across the ripple texture
function rippleMap(aniso) {
  const w = 256, data = new Uint8Array(w * 4 * 4);
  for (let j = 0; j < 4; j++) for (let i = 0; i < w; i++) {
    const nx = 0.42 * Math.sin(TAU * 16 * i / w), nz = Math.sqrt(1 - nx * nx), k = (j * w + i) * 4;
    data[k] = Math.round((nx * 0.5 + 0.5) * 255); data[k + 1] = 128; data[k + 2] = Math.round((nz * 0.5 + 0.5) * 255); data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, w, 4, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = Math.min(4, aniso); t.channel = 1; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------
// the date: narrow round figures drawn as strokes (this model's own), 1 tall and W wide

const W = 0.28;
const FIG = {
  0: x => { x.ellipse(W / 2, 0.5, W / 2, 0.5, 0, 0, TAU); },
  1: x => { x.moveTo(0.02, 0.76); x.lineTo(0.19, 1); x.lineTo(0.19, 0); },
  2: x => { x.moveTo(0, 0.74); x.bezierCurveTo(0, 1.08, W, 1.08, W, 0.73); x.bezierCurveTo(W, 0.5, 0.04, 0.26, 0, 0); x.lineTo(W, 0); },
  3: x => { x.moveTo(0, 0.86); x.bezierCurveTo(0.04, 1.05, W, 1.05, W, 0.76); x.bezierCurveTo(W, 0.6, 0.16, 0.54, 0.1, 0.54);
    x.bezierCurveTo(0.2, 0.54, W + 0.01, 0.5, W + 0.01, 0.27); x.bezierCurveTo(W + 0.01, -0.07, 0.03, -0.06, 0, 0.15); },
  4: x => { x.moveTo(W * 0.8, 0); x.lineTo(W * 0.8, 1); x.lineTo(0, 0.3); x.lineTo(W + 0.03, 0.3); },
  5: x => { x.moveTo(W, 1); x.lineTo(0.03, 1); x.lineTo(0, 0.55); x.bezierCurveTo(0.09, 0.66, W + 0.01, 0.68, W + 0.01, 0.32);
    x.bezierCurveTo(W + 0.01, -0.07, 0.03, -0.06, 0, 0.15); },
  6: x => { x.moveTo(W * 0.92, 0.87); x.bezierCurveTo(W * 0.7, 1.07, 0, 1.06, 0, 0.3); x.ellipse(W / 2, 0.3, W / 2, 0.3, 0, Math.PI, 3 * Math.PI); },
  7: x => { x.moveTo(0, 1); x.lineTo(W, 1); x.lineTo(W * 0.3, 0); },
  8: x => { x.ellipse(W / 2, 0.76, W * 0.44, 0.24, 0, 0, TAU); x.moveTo(W, 0.27); x.ellipse(W / 2, 0.27, W / 2, 0.27, 0, 0, TAU); },
  9: x => { x.moveTo(W * 0.08, 0.13); x.bezierCurveTo(W * 0.3, -0.07, W, -0.06, W, 0.7); x.ellipse(W / 2, 0.7, W / 2, 0.3, 0, 0, TAU); },
};
const FIG_W = { 1: 0.21 }, FIG_GAP = 0.085, FIG_STROKE = 0.082;

function dateDisc(aniso, z, look) {
  const pad = 0.3, w = DATE.w + 2 * pad, h = DATE.h + 2 * pad;
  const c = document.createElement('canvas');
  c.width = 400; c.height = Math.round(400 * h / w);
  const x = c.getContext('2d', { willReadFrequently: true }), k = c.width / w;
  const map = canvasTexture(c, { aniso });
  const draw = (day) => {
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
    x.fillStyle = look.paper; x.fillRect(-w / 2, -h / 2, w, h);
    // the plate's thickness shades the disc along the opening's edges, most under the top and left (the key lamp's side)
    const shade = (x0, y0, x1, y1, a) => {
      const gr = x.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, `rgba(${look.edge},${a})`); gr.addColorStop(1, `rgba(${look.edge},0)`);
      x.fillStyle = gr; x.fillRect(-w / 2, -h / 2, w, h);
    };
    shade(0, DATE.h / 2 + 0.02, 0, DATE.h / 2 - 0.42, 0.42);
    shade(-DATE.w / 2 - 0.02, 0, -DATE.w / 2 + 0.32, 0, 0.28);
    shade(DATE.w / 2 + 0.02, 0, DATE.w / 2 - 0.14, 0, 0.14);
    shade(0, -DATE.h / 2 - 0.02, 0, -DATE.h / 2 + 0.14, 0.14);
    const figs = [...String(day)], widths = figs.map(f => FIG_W[f] ?? W);
    const total = widths.reduce((s, v) => s + v, 0) + FIG_GAP * (figs.length - 1);
    x.save();
    x.scale(DATE.numeral, DATE.numeral); x.translate(-total / 2, -0.5);
    x.strokeStyle = '#0e0f11'; x.lineWidth = FIG_STROKE; x.lineCap = x.lineJoin = 'round';
    figs.forEach((f, i) => { x.beginPath(); FIG[f](x); x.stroke(); x.translate(widths[i] + FIG_GAP, 0); });
    x.restore();
    map.needsUpdate = true;
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0 }));
  mesh.name = 'date disc';
  mesh.position.set(0, D.dateY, z);
  return { mesh, draw };
}

// ---------------------------------------------------------------------------------------------
// applied markers

function markers() {
  const metal = [], lume = [];
  const H = D.markerRise - 0.03, top = D.markerRise, R = D.markerDot, L = DOT_LUME, z = dialTop(D.markerR);
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const p = polar(D.markerR, h * 30), t = [p[0], p[1], z];
    // a turned surround: wall, rounded shoulder, a narrow bevel falling to the lume's seat
    metal.push(xform(lathe([
      [[R, -0.12], [R, H - 0.1]],
      [[R, H - 0.1], [R - 0.014, H - 0.05], [R - 0.05, H - 0.015], [R - 0.11, H]],
      [[R - 0.11, H], [L + 0.03, H - 0.012]],
      [[L + 0.03, H - 0.012], [L - 0.04, H - 0.045]],
    ], { segs: 72 }), { t }));
    lume.push(xform(lathe([
      [[L, H - 0.045], [L, top - 0.022]],
      [[L, top - 0.022], [L - 0.025, top - 0.007], [L - 0.1, top - 0.001], [0, top]],
    ], { segs: 72 }), { t }));
  }
  const tri = [[-TRI.half, TRI.base], [0, TRI.tip], [TRI.half, TRI.base]];
  metal.push(xform(bevelPlate(roundPoly(tri, 0.1, 5), -0.14, H, 0.085, { drop: 0.07 }), { t: [0, 0, z] }));
  lume.push(xform(bevelPlate(roundPoly(insetPoly(tri, TRI.rim), 0.06, 4), H - 0.02, top, 0.022, { drop: 0.012 }), { t: [0, 0, z] }));
  const strip = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
  return { metal: merge(metal.map(strip)), lume: merge(lume.map(strip)) };
}

// ---------------------------------------------------------------------------------------------

// A sunray plate is brushed in rays from the centre. A groove mirrors a lamp when it lies square to the way half between lamp and eye, so
// two opposite wedges light up across that way and swing round as the watch turns: half as bright 32 degrees off their middle, as on
// the Black Bay One's. The map holds the bright end; between the wedges the plate falls to `dark` of it. The surface
// map's blue says where the plate is bare. Shadows, night and the case's light then fall on it as on any other dial.
function sunray(material, look) {
  const dark = new THREE.Color(look.shade), bright = new THREE.Color(look.dial);
  const share = new THREE.Color(dark.r / Math.max(bright.r, 1e-3), dark.g / bright.g, dark.b / bright.b);
  material.onBeforeCompile = (s) => {
    const put = (src, from, to) => { if (!src.includes(from)) throw new Error(`black-bay-chrono dial: three's shader has no ${from}`); return src.replace(from, () => to); };
    s.uniforms.uShare = { value: share };
    const vary = 'varying vec2 vAt; varying vec3 vAcross; varying vec3 vUp;\n';
    s.vertexShader = vary + put(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
  vAt = position.xy; vAcross = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vUp = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );`);
    s.fragmentShader = `${vary}uniform vec3 uShare;\n${put(s.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  {
    #if NUM_DIR_LIGHTS > 0
      vec3 lamp = directionalLights[ 0 ].direction;
    #else
      vec3 lamp = normalize( vAcross * -0.42 + vUp * 0.534 + cross( vAcross, vUp ) * 0.734 );
    #endif
    vec3 mid = normalize( lamp + normalize( vViewPosition ) );
    vec2 way = vec2( dot( mid, vAcross ), dot( mid, vUp ) ), ray = vAt / max( length( vAt ), 1e-3 );
    float c = dot( ray, way ) / max( length( way ), 0.08 ), fan = max( 1.0 - c * c, 0.0 );
    diffuseColor.rgb *= mix( vec3( 1.0 ), mix( uShare, vec3( 1.0 ), fan * fan ), texelRoughness.b );
  }`)}`;
  };
  material.customProgramCacheKey = () => 'bbchrono sunray';
  return material;
}

/** look: the dial's row of finish.js. gold: the yellow gold of a steel and gold watch, for the markers' frames, else null. */
export async function buildDial({ M, gold, look, renderer, frozen, report }) {
  void frozen;
  const group = new THREE.Group();
  group.name = 'dial';
  const info = {};
  const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();
  if (document.fonts) {
    await Promise.all([400, 500, 600].map(w => document.fonts.load(`${w} 40px Jost`).catch(() => null)));
    if (!document.fonts.check('500 40px Jost')) report.warnings.push('dial: Jost is not loaded, the lettering fell back to another face');
  }

  const col = softCanvas(SIZE, HALF);
  paintDial(col.x, { ...look, white: look.subPrint, shade: look.rim, rays: !!look.shade });
  const srf = softCanvas(SURF_SIZE, HALF);
  paintDial(srf.x, { ...SURFACE, bold: look.bold, ...(look.shade && { dial: SURFACE.dial.replace(',0)', ',255)') }) });
  grain(srf.x, SURF_SIZE);
  // has the print reached the canvas? the T's stem and a sub-dial's 12 o'clock mark against the plain dial
  const at = (px, py) => col.x.getImageData(Math.round(SIZE / 2 + px * col.k), Math.round(SIZE / 2 - py * col.k), 1, 1).data;
  const stemPx = at(-2.625 + 0.43, 6.3), plainPx = at(0, 3.5), markPx = at(-D.subX, 3.8), floorPx = at(-D.subX, 1.4);
  if (Math.abs(stemPx[1] - plainPx[1]) < 40 || Math.abs(markPx[1] - floorPx[1]) < 60) report.warnings.push('dial: the print did not reach the canvas');
  const map = canvasTexture(col.c, { aniso });
  const surf = canvasTexture(srf.c, { srgb: false, aniso });

  const dialMat = new THREE.MeshStandardMaterial({ map, roughnessMap: surf, roughness: 1, bumpMap: surf, bumpScale: 0.35, metalness: 0 });
  if (look.shade) sunray(dialMat, look);
  // the display case gives matt parts about half of its room: these dials take all of it, or white and champagne would stand there dull. The
  // turquoise one keeps the look it was matched with.
  if (look.room) dialMat.userData.sparkle = { room: 'soft', strength: 1 };
  const dark = M.gasket;

  // the plate, the chamfers at the sub-dials' rims, and the date's frame: all the dial's own lacquer
  const top = (px, py) => dialTop(Math.hypot(px, py));
  const lacquer = [plateGeo(info)], walls = [], inner = [], outer = [];
  const floorZ = subFloor();
  for (const s of [-1, 1]) {
    const cx = s * D.subX;
    lacquer.push(band(cx, 0, D.subR, top, D.subR - STEP, (px, py) => top(px, py) - STEP, SUB_SEGS, { uvR: () => D.subR + 0.12 }));
    walls.push(band(cx, 0, D.subR - STEP, (px, py) => top(px, py) - STEP, D.subR - STEP, floorZ - 0.02, SUB_SEGS, { rim: D.subR }));
    inner.push(floorGeo(cx, 0.02, GROOVED, floorZ));
    outer.push(floorGeo(cx, GROOVED, D.subR - STEP + 0.01, floorZ));
  }
  const frame = dateFrame();
  lacquer.push(frame.g);
  const plate = new THREE.Mesh(merge(lacquer.map(g => (g.index ? g.toNonIndexed() : g))), dialMat);
  plate.name = 'dial plate'; plate.receiveShadow = true;
  group.add(plate);

  // the floors: a smooth matt band, and inside it the grooved disc, whose grooves spread a lamp's light across them
  const bandMat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 });
  const grooveMat = new THREE.MeshPhysicalMaterial({
    map, roughness: 0.46, metalness: 0, ior: 1.5, specularIntensity: 0.7, normalMap: rippleMap(aniso), normalScale: new THREE.Vector2(1, 1), anisotropy: 0.85,
  });
  const fOuter = new THREE.Mesh(merge(outer), bandMat), fInner = new THREE.Mesh(merge(inner), grooveMat);
  fOuter.name = 'sub-dial floors, band'; fInner.name = 'sub-dial floors, grooved';
  group.add(fOuter, fInner);

  // closing: the sub-dials' walls and a disc under the whole plate
  const zDate = Math.min(dialTop(Math.abs(D.dateY)) - DATE.drop, frame.zl - 0.02);
  const under = band(0, 0, 0, zDate - 0.06, D.dialR + 0.02, zDate - 0.06, 96);
  const shut = new THREE.Mesh(merge([...walls, under].map(g => g.toNonIndexed())), dark);
  shut.name = 'dial walls and underside';
  group.add(shut);

  const date = dateDisc(aniso, zDate, look);
  date.mesh.receiveShadow = true;
  group.add(date.mesh);

  const mk = markers();
  const rhodium = new THREE.Mesh(mk.metal, (gold || M).rhodium), lumeMat = M.lume.clone();
  lumeMat.color.set(look.lume); lumeMat.roughness = 0.8;
  const lume = new THREE.Mesh(mk.lume, lumeMat);
  rhodium.name = 'marker surrounds'; lume.name = 'marker lume';
  rhodium.castShadow = true; rhodium.receiveShadow = true; lume.receiveShadow = true;
  group.add(rhodium, lume);

  // The rehaut. A STATED TRICK: the real ring is polished steel that, from the front, mirrors the outer part of the
  // dial (a ray down the axis leaves its 60 degree wall inward and lands 1.65 times its height from the wall's
  // foot). The studio's map knows nothing of the dial, so the ring carries the dial's own canvas, read at the
  // radius the mirror would show, tinted as steel, and shaded nearly as the dial is (its normals lean to +Z).
  const slope = (D.rehautZ - dialTop(D.dialR)) / (D.rehautR - D.dialR);
  const tilt = Math.atan(slope), fold = 1 / Math.tan(2 * tilt - Math.PI / 2);      // inward run per unit of fall of the mirrored ray
  const reach = slope * fold - 1;                                              // dial radius shown, per unit of radius up the wall
  const r0 = D.dialR - REHAUT_FOOT, z0 = dialTop(D.dialR) - REHAUT_FOOT * slope;
  const rehautMat = new THREE.MeshStandardMaterial({ map, color: 0xc9ced4, emissive: 0x16181a, roughness: 0.3, metalness: 0 });
  const rehaut = new THREE.Mesh(band(0, 0, r0, z0, D.rehautR, D.rehautZ, 192, {
    uvR: r => Math.max(0, D.dialR - reach * (r - D.dialR)), lean: 0.75,
  }), rehautMat);
  rehaut.name = 'rehaut'; rehaut.receiveShadow = true;
  group.add(rehaut);

  let shown = null;
  const tick = (now) => {
    const day = now.getDate();
    if (day === shown) return;
    shown = day;
    date.draw(day);
    if (report.dial) report.dial.date = day;
  };
  tick(new Date());

  let tris = 0;
  group.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const pxPerMm = SIZE / (2 * HALF);
  report.dial = {
    date: shown, dateChange: 'at once, at midnight', pxPerMm: +pxPerMm.toFixed(1), triangles: tris,
    geneveAccent: GENEVE_ACCENT, track: TRACK, triangle: TRI, dateOpening: DATE,
    markerTopZ: +(dialTop(D.markerR) + D.markerRise).toFixed(3), highestOutsideMarkers: +dialTop(0).toFixed(3),
    subFloorZ: +floorZ.toFixed(3), dateDiscZ: +zDate.toFixed(3), rehautShowsDialFrom: +(D.dialR - reach * (D.rehautR - D.dialR)).toFixed(2),
    ...info,
  };
  if (info.plateRimSidesMissing || info.plateThinFaces) report.warnings.push(`dial: the plate's faces miss ${info.plateRimSidesMissing} sides of its outlines and ${info.plateThinFaces} are of no width`);
  if (0.32 * pxPerMm < 30) report.warnings.push('dial: the smallest capitals get under 30 pixels');
  return { group, tick };
}
