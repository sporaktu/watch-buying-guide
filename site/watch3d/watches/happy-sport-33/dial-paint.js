// What is painted for the Happy Sport 33's dials: the colour map (ground, shell, print), the guilloche as a normal map, the grain, and the small
// picture of the whole dial that the wall and the stones' settings mirror (F.dialSeen). Canvas units are mm on the dial, +Y to 12.
//
// THE GUILLOCHE, [R] counted on 278608-3002_01 laid flat and unrolled: 120 straight-sided ridges at every radius, from under the hands to the edge,
// so they shrink with the radius: 0.37 wide at the edge, 0.06 at the hub. They swing clockwise on their way out by SWING, 34 degrees off the
// radius at the edge. Each has two flat faces, 43 and 57 hundredths of its width; the narrow one looks clockwise. That a ridge's top lies where it
// does follows from the light, which comes from 12 in that picture. A chamfer cuts them off: the tops end at 7.27, the hollows at 7.42.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, rng } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';
import { pearlOver } from '../../kit/pearl.js';
import { AUTOMATIC, BATON, CHOPARD, NUMERALS, smallPrint } from './marks.js';

export const HALF = 12.6, DISC = 7.65;         // half the width of the colour map and of the relief, mm
export const RIDGE = { count: 120, narrow: 1.3, wide: 1.7, tilt: 0.222, r0: 7.27, r1: 7.42, chamfer: 0.2 };       // widths in degrees; [E] tilt, chamfer: how steep the faces are
const SWING = [[0, -3], [1.1, 0], [1.5, 1.2], [1.9, 2.5], [2.3, 4], [2.7, 5.6], [3.1, 7.3], [3.5, 9.1], [3.9, 10.9], [4.5, 13.8], [4.9, 15.7], [5.3, 17.7], [5.7, 19.7], [6.1, 21.85], [6.5, 24], [6.9, 26.2], [7.3, 28.8], [7.7, 31.6]];

/** The swing and the lean of the ridges at every 1/64 mm: [degrees, sine, cosine of the lean off the radius]. */
const swingTable = () => {
  const at = (r) => { let i = 1; while (i < SWING.length - 1 && r > SWING[i][0]) i++; const [a, x] = SWING[i - 1], [b, y] = SWING[i], [p, u] = SWING[Math.max(0, i - 2)], [q, v] = SWING[Math.min(SWING.length - 1, i + 1)];
    const w = b - a, t = (r - a) / w, m0 = (y - u) / (b - p) * w, m1 = (v - x) / (q - a) * w; return x + t * (m0 + t * (3 * (y - x) - 2 * m0 - m1 + t * (m0 + m1 - 2 * (y - x)))); };
  return Array.from({ length: 64 * 8 + 2 }, (_, i) => { const r = i / 64, lean = Math.atan(r * (at(r + 0.02) - at(r - 0.02)) / 0.04 * DEG); return [at(r), Math.sin(lean), Math.cos(lean)]; });
};

function texture(data, n, aniso, repeat = false) {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** The ridges as a normal map over DISC, to lie on the colour map's own uv. Alpha: 1 on the chamfer, 0 on the ridges' faces. */
export function guilloche(aniso, n = 2048) {
  const px = new Uint8Array(n * n * 4), S = swingTable(), k = 2 * DISC / n, { narrow, wide, tilt, r0, r1 } = RIDGE, step = narrow + wide;
  const tn = tilt * step / 2 / narrow, tw = tilt * step / 2 / wide;
  for (let y = 0, o = 0; y < n; y++) {
    const Y = (y + 0.5) * k - DISC;
    for (let x = 0; x < n; x++, o += 4) {
      const X = (x + 0.5) * k - DISC, r = Math.sqrt(X * X + Y * Y); let a = 0, b = 0, edge = 0;
      if (r < r1 && r > 0.3) {
        const s = S[(r * 64 + 0.5) | 0], mm = r * DEG * s[2]; let p = (Math.atan2(X, Y) / DEG - s[0]) / step; p = (p - Math.floor(p)) * step;
        // the nearest edge, so that the turn from face to face takes a dot or two and the line there shines like the flat ground
        const top = Math.min(p, step - p) * mm, low = Math.abs(p - narrow) * mm, face = Math.min(1, Math.min(top, low) / (1.1 * k));
        const high = p < narrow ? 1 - p / narrow : (p - narrow) / wide, slope = (p < narrow ? tn : -tw) * face, chamfer = (r1 - r) / (r1 - r0);
        let across = slope, out = 0;
        if (chamfer < high) { across = 0; out = RIDGE.chamfer; edge = 255; }
        const rx = X / r, ry = Y / r, q = across * s[2], w = out - across * s[1];      // clockwise and outward parts of the lean
        a = rx * w + ry * q; b = ry * w - rx * q;
      }
      const l = 127.5 / Math.sqrt(a * a + b * b + 1); px[o] = 127.5 + a * l; px[o + 1] = 127.5 + b * l; px[o + 2] = 127.5 + l; px[o + 3] = edge;
    }
  }
  const t = texture(px, n, aniso), m = HALF / DISC; t.repeat.set(m, m); t.offset.set(0.5 - 0.5 * m, 0.5 - 0.5 * m);
  return t;
}

/** The satin ground's grain, a tile of 256 dots 3.2 mm wide: [R] specks of 0.02 to 0.05 mm with no direction in them. */
export function grain(aniso, n = 256) {
  const R = rng(331), h = Float32Array.from({ length: n * n }, () => R()), px = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  const soft = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) soft[y * n + x] = (4 * at(x, y) + 2 * (at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) + at(x + 1, y + 1) + at(x - 1, y - 1) + at(x + 1, y - 1) + at(x - 1, y + 1)) / 16;
  const s = (x, y) => soft[((y + n) % n) * n + (x + n) % n];
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const a = 0.55 * (s(x - 1, y) - s(x + 1, y)), b = 0.55 * (s(x, y - 1) - s(x, y + 1)), l = 127.5 / Math.sqrt(a * a + b * b + 1);
    px[o] = 127.5 + a * l; px[o + 1] = 127.5 + b * l; px[o + 2] = 127.5 + l; px[o + 3] = 255;
  }
  const t = texture(px, n, aniso, true); t.repeat.set(2 * HALF / 3.2, 2 * HALF / 3.2);
  return t;
}

const path = (x, p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
const turned = (x, deg, fn) => { x.save(); x.rotate(-deg * DEG); fn(); x.restore(); };
/** Traced lines, 250 to the mm, filled even and odd. */
function traced(x, list, dx, dy, k = 1) {
  x.beginPath();
  for (const c of list) { for (let i = 0; i < c.length; i += 2) { const a = dx + k * c[i] / 250, b = dy + k * c[i + 1] / 250; if (i) x.lineTo(a, b); else x.moveTo(a, b); } x.closePath(); }
  x.fill('evenodd');
}

/** The minute track. [R] 278608-3002_01: line 0.055 wide; strokes 0.11 wide with round ends; squares 0.5, at 12 two of them 0.15 apart. */
export const TRACK = 11.75;        // NOT IN DIMS: trackR says 11.69; [R] the line's half width is 545.9 px at 46.45 px a mm
function print(x, { script, track, word }) {
  x.fillStyle = x.strokeStyle = track;
  x.lineWidth = 0.055; x.beginPath(); x.arc(0, 0, TRACK, 0, TAU); x.stroke();
  x.lineWidth = 0.11; x.lineCap = 'round';
  for (let i = 0; i < 60; i++) turned(x, i * 6, () => {
    if (i % 5) { x.beginPath(); x.moveTo(0, 11.875); x.lineTo(0, 12.18); x.stroke(); }
    else if (i) x.fillRect(-0.245, TRACK - 0.02, 0.49, 0.53);
    else { x.fillRect(-0.575, TRACK - 0.035, 0.5, 0.59); x.fillRect(0.075, TRACK - 0.035, 0.5, 0.59); }
  });
  const { cap, weight, r, letters } = smallPrint; x.lineWidth = weight; x.lineJoin = 'round';
  for (const { deg, lines } of letters) { x.save(); x.rotate(deg * DEG); for (const l of lines) { x.beginPath(); l.forEach(([a, b], i) => (i ? x.lineTo(a * cap, b * cap - r) : x.moveTo(a * cap, b * cap - r))); x.stroke(); } x.restore(); }
  x.fillStyle = script; traced(x, CHOPARD, ...word); traced(x, AUTOMATIC, 0, 0);
}

/** Every applied piece as a flat shape. */
export function eachMark(fn) { for (const { line } of NUMERALS) fn(line, 0); for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) fn(BATON, h * 30); }

// where the pale and the deep of the shell lie: [x, y, reach along, across, lean in degrees, how pale], placed by eye [R]
const CLOUDS = [[-6.2, 8.2, 3.6, 2, -35, 0.36], [-3.6, 5.6, 2.8, 1.5, -50, 0.27], [1.4, 8.6, 3.4, 1.8, 10, 0.22], [6.6, 6.6, 2.6, 4, 20, 0.28], [-2.4, -2.6, 1.6, 3.4, 8, 0.42], [3.6, -2.2, 1.3, 4.4, -8, 0.52], [1.8, -5.6, 3.6, 2, 15, 0.32], [9.5, -1.5, 2.4, 4, 0, 0.12], [4.6, -5.6, 1.6, 1.2, 10, 0.2], [-4, 1, 1.8, 1.2, 10, 0.3],
  [-2.2, 2.6, 3.4, 1.6, 20, -0.22], [-11, 1, 2.4, 6, 0, -0.34], [-7.4, -3.4, 2.6, 2, 30, -0.12], [-4.8, -5.2, 1.8, 1.5, 20, -0.3], [5.2, 1.6, 2.6, 1.4, 20, -0.14], [-8, -9, 5, 3, 40, -0.26], [2, -11, 7, 1.8, 0, -0.24], [-9, 7.6, 1.6, 3, 40, -0.2]];
/** Dyed mother-of-pearl, [R] 278608-6013_01: soft clouds of pale and deep blue-green, broken here and there by the ragged edge of a sheet of shell; a trace of lilac at 1. */
function turquoise(x) {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n;
  const q = c.getContext('2d'), d = q.createImageData(n, n), R = rng(6013), G = 64, grid = Float32Array.from({ length: G * G }, () => R());
  const noise = (u, v) => { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i0 = i & 63, i1 = (i + 1) & 63, j0 = (j & 63) * G, j1 = ((j + 1) & 63) * G; return (grid[j0 + i0] * (1 - a) + grid[j0 + i1] * a) * (1 - b) + (grid[j1 + i0] * (1 - a) + grid[j1 + i1] * a) * b - 0.5; };
  const DEEP = [112, 155, 165], MID = [174, 206, 215], PALE = [219, 236, 239], cl = CLOUDS.map(([a, b, l, w, deg, k]) => [a, b, Math.cos(deg * DEG) / l, Math.sin(deg * DEG) / l, Math.cos(deg * DEG) / w, Math.sin(deg * DEG) / w, k]);
  for (let y = 0, o = 0; y < n; y++) for (let k = 0; k < n; k++, o += 4) {
    const X = (k / n - 0.5) * 2 * HALF, Y = (0.5 - y / n) * 2 * HALF, r1 = noise(X * 1.3, Y * 1.3), r2 = noise(X * 3.1 + 7, Y * 3.1), r3 = noise(X * 7 + 3, Y * 7), rag = 1.1 * r1 + 0.45 * r2 + 0.2 * r3;
    const u = X + 3.2 * noise(X * 0.3 + 9, Y * 0.3 + 3), v = Y + 3.2 * noise(X * 0.3 + 31, Y * 0.3 + 17); let t = 0.46;
    for (const [a, b, ca, sa, cb, sb, w] of cl) { const e = u - a, f = v - b, p = e * ca + f * sa, s = f * cb - e * sb, m = p * p + s * s; if (m < 6) t += w * Math.exp(-m); }
    const saw = 0.42 * u + 0.6 * v + 1.5 * rag + 4 * noise(X * 0.16 + 50, Y * 0.16 + 5), f = saw / 2.6 - Math.floor(saw / 2.6), sheet = f < 0.95 ? f / 0.95 : (1 - f) / 0.05, shown = Math.max(0, Math.min(1, 3 * noise(X * 0.33 + 20, Y * 0.33 + 41) + 0.35));
    t = Math.max(0, Math.min(1, t + 0.24 * shown * (sheet - 0.5) + 0.16 * noise(X * 0.7 + 3, Y * 0.5 + 8) + 0.05 * r2 + 0.03 * r3));
    const lilac = 12 * Math.exp(-((X - 6.5) ** 2 + (Y - 6) ** 2) / 14);
    for (let i = 0; i < 3; i++) d.data[o + i] = (t < 0.5 ? DEEP[i] + (MID[i] - DEEP[i]) * 2 * t : MID[i] + (PALE[i] - MID[i]) * (2 * t - 1)) + (i ? i === 1 ? -0.3 : 0.6 : 1) * lilac;
    d.data[o + 3] = 255;
  }
  q.putImageData(d, 0, 0); x.save(); x.scale(1, -1); x.imageSmoothingQuality = 'high'; x.drawImage(c, -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore();
}

/** A streak along every ridge out to `end`, from `a` to `b` degrees after its top, so as wide for the ridge at any radius. */
function streaks(x, a, b, end, style) {
  const S = swingTable(), side = (at) => Array.from({ length: 42 }, (_, j) => { const r = 0.9 + j * (end - 0.9) / 41; return polar(r, S[(r * 64) | 0][0] + at); });
  x.fillStyle = style; for (let i = 0; i < 360; i += 360 / RIDGE.count) { path(x, [...side(i + a), ...side(i + b).reverse()]); x.fill(); }
}

function ground(x, look) {
  x.fillStyle = look.ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  if (look.shell === 'pearl') pearlOver(x, HALF, { seed: 3012, ground: look.ground, gain: 0.24, tint: 0.7 });
  if (look.shell === 'turquoise') turquoise(x);
  if (!look.shell) { streaks(x, -0.16, 0.1, RIDGE.r0, 'rgba(255,255,255,0.34)'); streaks(x, 1.2, 1.42, RIDGE.r1 - 0.02, 'rgba(0,0,0,0.13)'); }        // [R] a fine bright line on each top, a dark one in each hollow
}

/** The colour map: ground, print, and the shade right at the feet of the applied pieces. */
export function colourMap(look, aniso, n = 4096) {
  const { c, x } = mmCanvas(n, HALF);
  ground(x, look);
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,0.045)';
  eachMark((line, deg) => turned(x, deg, () => { path(x, line); for (const w of [0.2, 0.17, 0.14, 0.11, 0.08, 0.05]) { x.lineWidth = w; x.stroke(); } }));
  print(x, look);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** The dial from above for what mirrors it: its colour map, the ridges as light and dark rays, the applied pieces in their metal's middle tone. */
export function seenMap(look, painted, metal, n = 1024) {
  const { c, x } = mmCanvas(n, HALF);
  x.save(); x.scale(1, -1); x.imageSmoothingQuality = 'high'; x.drawImage(painted, -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore();
  if (!look.shell) streaks(x, 0, 1.5, RIDGE.r1, 'rgba(0,0,0,0.42)');        // over the print too: at this size the print is only a shade
  x.fillStyle = metal; eachMark((line, deg) => turned(x, deg, () => { path(x, line); x.fill(); }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
