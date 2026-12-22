// The dial of the Serica 8315-2: gloss dark brown enamel with its white and gold print, the raised lume markers with
// their glittering gold edges, the polished steel cone round it up to D.rehautZ with a bright hoop at its foot, and the
// crystal's grey edge above that. The hands are hands.js's.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Places and sizes come from dims.js. Read off the pictures here: the
// letterforms, each letter's place, and the section of a marker (a low gold rim, the lume standing out of it).
// No font is used: the maker's capitals are wide, with upright-sided Ms, which Jost has not.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, flatRing, merge, rng } from '../../kit/geo.js';
import { polar, onCircle } from '../../kit/type.js';
import { D, DIAL } from './dims.js';
import { COL } from './finish.js';

const HALF = 13.95;                     // half-extent of the dial's canvases and radius of the enamel, which runs under the cone
const SIZE = 4096, SURF_SIZE = 2048;

// ---------------------------------------------------------------------------------------------------------------
// Letterforms, shared with the bezel
// ---------------------------------------------------------------------------------------------------------------

// A wide geometric sans, capitals 1 tall, as strokes `t` thick. w: width; l, r: the space it keeps at each side.
const CAPS = {
  A: { w: 1.02, l: 0.01, r: 0.01, d: (x, w, t) => { const a = t * 0.55, o = 0.2 * (w / 2 - a); x.moveTo(a - o, -0.2); x.lineTo(w / 2, 1); x.lineTo(w - a + o, -0.2); x.moveTo(w * 0.22, 0.27); x.lineTo(w * 0.78, 0.27); } },
  C: { w: 0.93, l: 0.05, r: 0.05, d: (x, w, t) => { x.ellipse(0.53, 0.5, 0.53 - t / 2, 0.51 - t / 2, 0, 0.8, TAU - 0.8); } },
  D: { w: 0.98, l: 0.14, r: 0.05, d: (x, w, t) => { const a = t / 2, m = w * 0.42, k = 0.56; x.moveTo(a, a); x.lineTo(m, a); x.bezierCurveTo(m + (w - a - m) * k * 1.1, a, w - a, 0.5 - (0.5 - a) * k, w - a, 0.5); x.bezierCurveTo(w - a, 0.5 + (0.5 - a) * k, m + (w - a - m) * k * 1.1, 1 - a, m, 1 - a); x.lineTo(a, 1 - a); x.closePath(); } },
  E: { w: 0.83, l: 0.14, r: 0.07, d: (x, w, t) => { const a = t / 2; x.moveTo(w, a); x.lineTo(a, a); x.lineTo(a, 1 - a); x.lineTo(w * 0.985, 1 - a); x.moveTo(a, 0.51); x.lineTo(w * 0.88, 0.51); } },
  H: { w: 0.93, l: 0.14, r: 0.14, d: (x, w, t) => { const a = t / 2; x.moveTo(a, 0); x.lineTo(a, 1); x.moveTo(w - a, 0); x.lineTo(w - a, 1); x.moveTo(a, 0.5); x.lineTo(w - a, 0.5); } },
  I: { w: 0.18, l: 0.14, r: 0.14, d: (x, w) => { x.moveTo(w / 2, 0); x.lineTo(w / 2, 1); } },
  L: { w: 0.7, l: 0.14, r: 0.05, d: (x, w, t) => { x.moveTo(t / 2, 1); x.lineTo(t / 2, t / 2); x.lineTo(w, t / 2); } },
  M: { w: 1.14, l: 0.14, r: 0.14, d: (x, w, t) => { const a = t / 2; x.moveTo(a, 0); x.lineTo(a, 1); x.lineTo(w / 2, 0.3); x.lineTo(w - a, 1); x.lineTo(w - a, 0); } },
  N: { w: 0.94, l: 0.14, r: 0.14, d: (x, w, t) => { const a = t / 2; x.moveTo(a, 0); x.lineTo(a, 1); x.lineTo(w - a, 0); x.lineTo(w - a, 1); } },
  O: { w: 1.1, l: 0.05, r: 0.05, d: (x, w, t) => { x.ellipse(w / 2, 0.5, w / 2 - t / 2, 0.51 - t / 2, 0, 0, TAU); x.closePath(); } },
  P: { w: 0.82, l: 0.14, r: 0.04, d: (x, w, t) => bowl(x, w, t, 0.32) },
  R: { w: 0.87, l: 0.14, r: 0.07, d: (x, w, t) => { bowl(x, w - 0.03, t, 0.33); const a = w * 0.52, b = w - t * 0.6; x.moveTo(a, 0.36); x.lineTo(b + (b - a) / 1.8, -0.2); } },
  S: { w: 0.8, l: 0.06, r: 0.06, d: (x, w, t) => {
    const a = t / 2;
    x.moveTo(w - t * 0.75, 0.8); x.bezierCurveTo(w * 0.72, 0.9, w * 0.62, 1 - a, w * 0.5, 1 - a); x.bezierCurveTo(w * 0.2, 1 - a, a * 1.3, 0.88, a * 1.3, 0.735);
    x.bezierCurveTo(a * 1.3, 0.53, w * 0.34, 0.545, w * 0.52, 0.5); x.bezierCurveTo(w * 0.74, 0.45, w - a, 0.44, w - a, 0.265);
    x.bezierCurveTo(w - a, 0.1, w * 0.76, a, w * 0.48, a); x.bezierCurveTo(w * 0.33, a, w * 0.17, 0.11, t * 0.5, 0.2);
  } },
  T: { w: 0.92, l: 0.05, r: 0.05, d: (x, w, t) => { x.moveTo(0, 1 - t / 2); x.lineTo(w, 1 - t / 2); x.moveTo(w / 2, 0); x.lineTo(w / 2, 1 - t / 2); } },
  W: { w: 1.48, l: 0.01, r: 0.01, d: (x, w, t) => { const a = t * 0.55, o = 0.2 * (w * 0.27 - a); x.moveTo(a - o, 1.2); x.lineTo(w * 0.27, 0); x.lineTo(w / 2, 1); x.lineTo(w * 0.73, 0); x.lineTo(w - a + o, 1.2); } },
};
CAPS['È'] = { ...CAPS.E, accent: true };
function bowl(x, w, t, low) {
  const a = t / 2, m = w * 0.5, top = 1 - a, h = (top - low) / 2, k = 0.56;
  x.moveTo(a, 0); x.lineTo(a, top); x.lineTo(m, top); x.bezierCurveTo(m + (w - a - m) * k, top, w - a, top - h * (1 - k), w - a, top - h);
  x.bezierCurveTo(w - a, low + h * (1 - k), m + (w - a - m) * k, low, m, low); x.lineTo(a, low);
}

/** One capital, its lower left corner at the origin, `cap` tall. Slanting strokes run past the line and are cut off level. */
function capital(x, ch, cap, weight, stretch) {
  const g = CAPS[ch], over = 'COS'.includes(ch) ? 0.03 : 0;
  x.save();
  x.scale(cap * stretch, cap);
  x.save();
  x.beginPath(); x.rect(-0.3, -over, g.w + 0.6, 1 + 2 * over); x.clip();
  x.lineWidth = weight; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 12;
  x.beginPath(); g.d(x, g.w, weight); x.stroke();
  x.restore();
  if (g.accent) { x.lineWidth = weight * 1.05; x.lineCap = 'butt'; x.beginPath(); x.moveTo(g.w * 0.24, 1.35); x.lineTo(g.w * 0.56, 1.13); x.stroke(); }
  x.restore();
}
/** Where each letter of a line starts, mm, for a line centred on 0. `fit` spaces it to that width over the ink. */
function setLine(str, cap, { fit = 0, stretch = 1, gap = 0.36 } = {}) {
  const at = [];
  let u = 0;
  [...str].forEach((ch, i) => {
    if (ch === ' ') { at.push(null); u += gap; return; }
    if (i) u += CAPS[ch].l;
    at.push(u); u += CAPS[ch].w + (i < str.length - 1 ? CAPS[ch].r : 0);
  });
  const k = cap * stretch, more = fit ? (fit - u * k) / (str.length - 1) : 0, total = fit || u * k;
  return at.map((v, i) => (v === null ? null : v * k + more * i - total / 2));
}
/** Capitals in a straight line, centred on the origin, their feet on it. */
export function capsLine(x, str, cap, { weight = 0.18, stretch = 1, ...set } = {}) {
  const at = setLine(str, cap, { stretch, ...set });
  [...str].forEach((ch, i) => { if (at[i] === null) return; x.save(); x.translate(at[i], 0); capital(x, ch, cap, weight, stretch); x.restore(); });
}
/** Capitals round a circle, each upright on its own radius: the middle of their height at r, the line's middle at deg. */
export function capsArc(x, str, r, deg, cap, { weight = 0.18, stretch = 1, inward = false, ...set } = {}) {
  const at = setLine(str, cap, { stretch, ...set });
  [...str].forEach((ch, i) => {
    if (at[i] === null) return;
    const w = CAPS[ch].w * cap * stretch, mid = at[i] + w / 2;
    onCircle(x, r, deg + (inward ? -1 : 1) * mid / r / DEG, () => { x.translate(-w / 2, -cap / 2); capital(x, ch, cap, weight, stretch); }, inward);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The print
// ---------------------------------------------------------------------------------------------------------------

function radial(x, deg, r0, r1, w) {
  const a = polar(r0, deg), b = polar(r1, deg);
  x.lineWidth = w; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
}

/**
 * NOT AS IN DIMS, by the maker's front picture (weights by the light each mark throws back, 15 marks of a kind): minuteW is
 * 0.09 and reads 0.11, fiveW is 0.15 and reads 0.19; the capitals at the foot are 0.4 and read 0.33, and are wide.
 */
const READ = { minuteW: 0.11, fiveW: 0.19, footCap: 0.33 };

function whitePrint(x) {
  x.lineCap = 'butt';
  x.lineWidth = DIAL.ringW; x.beginPath(); x.arc(0, 0, DIAL.ringR, 0, TAU); x.stroke();
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) radial(x, i * 6, DIAL.ringR, DIAL.fiveR1, READ.fiveW);
    else radial(x, i * 6, DIAL.ringR, Math.abs(i - 30) < 3 ? DIAL.shortR1 : DIAL.minuteR1, READ.minuteW);
  }
  for (let h = 1; h < 24; h += 2) radial(x, h * 15, DIAL.oddR0, DIAL.ringR, DIAL.oddW);
  // The foot: a small L (for the lume), the name, the tick at 6, the country, a small L. Angles read off the front picture.
  const r = DIAL.words.foot[0], cap = READ.footCap, set = { weight: 0.22, stretch: 1.2, inward: true };
  capsArc(x, 'SERICA', r, 189.05, cap, { ...set, fit: 2.36 });
  capsArc(x, 'SWISS', r, 171.3, cap, { ...set, fit: 2.02 });
  for (const deg of [195.6, 165.3]) capsArc(x, 'L', r + 0.06, deg, cap * 0.6, { weight: 0.24, inward: true });
}

/** A pen line through points [x, y, width], its width changing as a nib's does. */
function pen(x, pts) {
  const at = (k, i, t) => { const [a, b, c, d] = [-1, 0, 1, 2].map(o => pts[Math.max(0, Math.min(pts.length - 1, i + o))][k]); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
  const N = 14;
  let last = null;
  x.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) for (let s = i ? 1 : 0; s <= N; s++) {
    const p = [0, 1, 2].map(k => at(k, i, s / N));
    if (last) { x.lineWidth = (p[2] + last[2]) / 2; x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); }
    last = p;
  }
}

/** "200m = 660ft" over "CHRONOMÈTRE", read letter by letter off two macros squared up on the dial's own plots. */
function goldPrint(x) {
  const t = 0.108, y0 = -3.81, y1 = y0 + DIAL.words.depth[1], mid = (y0 + y1) / 2;
  x.lineWidth = t; x.lineJoin = 'round'; x.lineCap = 'round';
  const nought = (cx) => { const a = 0.222, b = (y1 - y0 - t) / 2, k = 0.62; x.beginPath(); x.moveTo(cx - a, mid); x.bezierCurveTo(cx - a, mid + b * k, cx - a * k, mid + b, cx, mid + b); x.bezierCurveTo(cx + a * k, mid + b, cx + a, mid + b * k, cx + a, mid); x.bezierCurveTo(cx + a, mid - b * k, cx + a * k, mid - b, cx, mid - b); x.bezierCurveTo(cx - a * k, mid - b, cx - a, mid - b * k, cx - a, mid); x.closePath(); x.stroke(); };
  const six = (cx) => {
    x.beginPath(); x.moveTo(cx + 0.195, y1 - 0.125); x.bezierCurveTo(cx + 0.12, y1 - 0.055, cx + 0.05, y1 - 0.05, cx + 0.01, y1 - 0.052);
    x.bezierCurveTo(cx - 0.14, y1 - 0.055, cx - 0.215, y1 - 0.2, cx - 0.215, y0 + 0.27); x.stroke();
    x.beginPath(); x.ellipse(cx, y0 + 0.235, 0.215, 0.183, 0, 0, TAU); x.stroke();
  };
  x.beginPath(); x.moveTo(-3.02, y1 - 0.19); x.bezierCurveTo(-3.0, y1 - 0.09, -2.92, y1 - 0.054, -2.835, y1 - 0.054);
  x.bezierCurveTo(-2.72, y1 - 0.054, -2.637, y1 - 0.115, -2.637, y1 - 0.21); x.bezierCurveTo(-2.637, y1 - 0.34, -2.76, y1 - 0.42, -2.87, y1 - 0.52);
  x.lineTo(-3.02, y0 + 0.054); x.lineTo(-2.63, y0 + 0.054); x.stroke();
  nought(-2.212); nought(-1.602); six(0.878); six(1.487); nought(2.08);
  for (const y of [-3.445, -3.645]) { x.lineWidth = 0.088; x.beginPath(); x.moveTo(-0.055, y); x.lineTo(0.17, y); x.stroke(); }
  // m, then f and t tied by one bar: a slanting script with thin joins
  pen(x, [[-1.225, -3.43, 0.055], [-1.17, -3.365, 0.075], [-1.12, -3.36, 0.1], [-1.128, -3.48, 0.108], [-1.165, -3.62, 0.108], [-1.2, -3.76, 0.104]]);
  pen(x, [[-1.13, -3.55, 0.07], [-1.06, -3.45, 0.062], [-0.95, -3.375, 0.075], [-0.86, -3.36, 0.1], [-0.85, -3.48, 0.108], [-0.885, -3.62, 0.108], [-0.92, -3.76, 0.104]]);
  pen(x, [[-0.85, -3.55, 0.07], [-0.78, -3.45, 0.062], [-0.67, -3.375, 0.075], [-0.575, -3.36, 0.1], [-0.568, -3.48, 0.108], [-0.605, -3.62, 0.106], [-0.63, -3.74, 0.1], [-0.57, -3.755, 0.075], [-0.49, -3.69, 0.05]]);
  pen(x, [[2.985, -3.005, 0.08], [2.965, -2.95, 0.062], [2.88, -2.93, 0.06], [2.77, -3.0, 0.075], [2.68, -3.17, 0.1], [2.61, -3.4, 0.11], [2.545, -3.65, 0.11], [2.46, -3.88, 0.1], [2.37, -4.02, 0.08], [2.27, -4.05, 0.072], [2.22, -4.015, 0.085]]);
  pen(x, [[2.975, -3.09, 0.045], [2.91, -3.21, 0.075], [2.845, -3.38, 0.11], [2.785, -3.6, 0.11], [2.755, -3.74, 0.095], [2.81, -3.775, 0.075], [2.915, -3.69, 0.05]]);
  pen(x, [[2.49, -3.268, 0.045], [2.62, -3.268, 0.062], [2.88, -3.268, 0.062], [3.03, -3.268, 0.045]]);
  x.save(); x.translate(-0.03, -4.755); capsLine(x, 'CHRONOMÈTRE', 0.585, { weight: 0.178, fit: 7.38 }); x.restore();
}

/** A canvas in mm from its middle, +Y up. */
export function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d') };
}
/** A small tile of random greys between lo and hi, `spot` pixels to a grain. */
function speckTile(rgb, seed) {
  const { c, x } = canvas(192), im = x.createImageData(192, 192), r = rng(seed);
  for (let i = 0; i < im.data.length; i += 4) { const v = rgb(r(), r()); im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  return c;
}
/** The dial's canvas, painted once for colour and once for the surface (red height, green roughness, blue metal). */
function paint(size, ground, white, grain) {
  const { c, x } = canvas(size), k = size / (2 * HALF), mm = (q, dx = 0, dy = 0) => q.setTransform(k, 0, 0, -k, size / 2 - dx, size / 2 - dy);
  x.fillStyle = ground; x.fillRect(0, 0, size, size);
  mm(x); x.strokeStyle = x.fillStyle = white;
  whitePrint(x);
  // the gold: painted by itself, broken into grains where there is ink, then laid on the dial
  const dx = Math.round(size / 2 - 4.2 * k), dy = Math.round(size / 2 + 2.6 * k), g = canvas(Math.ceil(8.4 * k), Math.ceil(2.4 * k));
  mm(g.x, dx, dy); g.x.strokeStyle = g.x.fillStyle = COL.goldPrint;
  goldPrint(g.x);
  g.x.setTransform(1, 0, 0, 1, 0, 0); g.x.globalCompositeOperation = 'source-atop';
  const px = Math.max(1, k / 73); g.x.scale(px, px); g.x.fillStyle = g.x.createPattern(grain, 'repeat'); g.x.fillRect(0, 0, g.c.width / px, g.c.height / px);
  x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(g.c, dx, dy);
  return c;
}
export function canvasTexture(c, aniso, colour = true) {
  const t = new THREE.CanvasTexture(c);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

/**
 * Holds back what a gloss surface mirrors, so that a white softbox shows in it as a clear shape and never turns its
 * colour grey: light over `most` is bent over towards that figure, and `tint` warms it. The lamps' own glint keeps `lamps`.
 */
export function held(material, key, { most, lamps, tint = [1, 1, 1], coat = false }) {
  const [room, lamp] = coat ? ['clearcoatSpecularIndirect', 'clearcoatSpecularDirect'] : ['reflectedLight.indirectSpecular', 'reflectedLight.directSpecular'];
  const f = v => v.toFixed(4);
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	{
		float heldRoom = max( ${room}.r, max( ${room}.g, ${room}.b ) ), heldLamp = max( ${lamp}.r, max( ${lamp}.g, ${lamp}.b ) );
		${room} *= vec3( ${tint.map(f).join(', ')} ) * ( ${f(most)} / ( ${f(most)} + heldRoom ) + 0.015 );
		${lamp} *= ${f(lamps)} / ( ${f(lamps)} + heldLamp );
	}`);
  };
  material.customProgramCacheKey = () => `serica-8315-${key}`;
  return material;
}

// ---------------------------------------------------------------------------------------------------------------
// Raised shapes, shared with the hands
// ---------------------------------------------------------------------------------------------------------------

/**
 * An outline as a function of its inset d: [x, y, nx, ny] with the outward normal, always the same count of points, so that
 * a rounded profile can be swept round it. Points [x, y, radius?], anticlockwise; a corner without a radius is all but sharp.
 */
export const cornerOutline = (pts, steps = 5) => (d) => {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const lu = Math.hypot(p[0] - a[0], p[1] - a[1]), lv = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n0 = [(p[1] - a[1]) / lu, -(p[0] - a[0]) / lu], n1 = [(b[1] - p[1]) / lv, -(b[0] - p[0]) / lv];
    const sx = n0[0] + n1[0], sy = n0[1] + n1[1], q = 1 + n0[0] * n1[0] + n0[1] * n1[1], turn = Math.atan2(n0[0] * n1[1] - n0[1] * n1[0], q - 1);
    if (!p[2] && Math.abs(turn) < 0.3) { const l = Math.hypot(sx, sy); out.push([p[0] - sx * d / q, p[1] - sy * d / q, sx / l, sy / l]); continue; }
    const r = p[2] || 0.004, side = Math.sign(turn), rr = Math.max(0.003, r - side * d), k = (d + side * rr) / q, a0 = Math.atan2(n0[1], n0[0]);
    for (let s = 0; s <= steps; s++) { const g = a0 + turn * s / steps, c = Math.cos(g), t = Math.sin(g); out.push([p[0] - sx * k + side * rr * c, p[1] - sy * k + side * rr * t, c, t]); }
  }
  return out;
};
export const roundOutline = (cx, cy, r, n = 72) => (d) => Array.from({ length: n }, (_, i) => { const c = Math.cos(TAU * i / n), s = Math.sin(TAU * i / n); return [cx + (r - d) * c, cy + (r - d) * s, c, s]; });

export function geometry(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}
/** A profile of [inset, z, outward and upward share of the normal] swept round an outline; `top` closes its middle at that height. */
export function sweep(outline, profile, top = null) {
  const P = [], N = [], U = [], idx = [], n = outline(0).length;
  for (const [d, z, no, nz] of profile) {
    const m = Math.hypot(no, nz);
    for (const [x, y, nx, ny] of outline(d)) { P.push(x, y, z); N.push(nx * no / m, ny * no / m, nz / m); U.push(x + z * 0.7, y + z * 0.7); }
  }
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    idx.push(a, b, b + n, a, b + n, a + n);
  }
  if (top !== null) {
    const base = (profile.length - 1) * n, c = P.length / 3;
    let sx = 0, sy = 0;
    for (let j = 0; j < n; j++) { sx += P[(base + j) * 3] / n; sy += P[(base + j) * 3 + 1] / n; }
    P.push(sx, sy, top); N.push(0, 0, 1); U.push(sx + top * 0.7, sy + top * 0.7);
    for (let j = 0; j < n; j++) idx.push(base + j, base + (j + 1) % n, c);
  }
  return geometry(P, N, U, idx);
}
/** A quarter-round edge as profile steps: from the wall at inset d, height z - r, over to inset d + r at z. */
export const roundEdge = (d, z, r, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 * i / n; return [d + r - r * Math.cos(a), z - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; });

/** Every marker: a low rim of gold on the enamel, and the lume standing out of it with rounded shoulders and a slight dome. */
function markers() {
  const gold = [], lume = [], z = D.dialZ, H = DIAL.raised, g = DIAL.gold, RIM = 0.075;
  const add = (outline, half, wide = g) => {
    gold.push(sweep(outline, [[0, z - 0.1, 1, 0], [0, z + RIM - 0.03, 1, 0], ...roundEdge(0, z + RIM, 0.03, 3), [wide + 0.02, z + RIM, 0, 1]]));
    const r = 0.075, top = H - 0.022, prof = [[wide, z + 0.02, 1, 0], ...roundEdge(wide, z + top, r, 5)], deep = (half - wide - r) * 0.9;
    prof.at(-1)[2] = 0.12;
    for (let i = 1; i <= 4; i++) { const u = 1 - i / 4; prof.push([wide + r + deep * i / 4, z + top + 0.022 * (1 - u * u), 0.044 * u / deep, 1]); }
    lume.push(sweep(outline, prof, z + H));
  };
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) add(roundOutline(...polar(DIAL.dotR, h * 30), DIAL.dot), DIAL.dot);
  for (const m of DIAL.pipMinutes) add(roundOutline(...polar(DIAL.pipR, m * 6), DIAL.pip, 48), DIAL.pip, g * 0.9);
  for (const [deg, b] of [[0, DIAL.bar12], [180, DIAL.bar12], [90, DIAL.bar3], [270, DIAL.bar3]]) {
    const [ux, uy] = polar(1, deg), at = (r, s) => [ux * r + uy * s, uy * r - ux * s, 0.045], w = b.w / 2;
    add(cornerOutline([at(b.r0, w), at(b.r1, w), at(b.r1, -w), at(b.r0, -w)]), w);
  }
  return { gold: merge(gold), lume: merge(lume) };
}

/** The sparkle of the gold: a tileable normal map of close, uneven grains, about 0.03 mm each. */
function grainMap(aniso, size = 256) {
  const r = rng(8315), w = size - 1, d = new Uint8Array(size * size * 4);
  let h = Float32Array.from({ length: size * size }, () => r());
  for (let pass = 0; pass < 2; pass++) {
    const q = new Float32Array(h.length);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) q[y * size + x] += h[((y + j) & w) * size + ((x + i) & w)] / 9;
    h = q;
  }
  const H = (x, y) => h[(y & w) * size + (x & w)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 7, dy = (H(x, y + 1) - H(x, y - 1)) * 7, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.2, 1 / 2.2); t.anisotropy = aniso;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// The cone
// ---------------------------------------------------------------------------------------------------------------

/**
 * Polished steel that mirrors the dial. A STATED TRICK: the studio's surroundings know nothing of the dial, so the shader
 * follows the mirrored ray down to the enamel and reads the dial's own picture there, soft and dim under a grey veil, as the
 * maker's front picture shows it. As the watch tips the print goes, for the maker's tilted picture shows a plain dark grey
 * band all round: there, and where the ray goes up, the room is pressed into a narrow range of dark grey (about sRGB 55 to
 * 80), so that lamps and windows only shade it.
 * SEEN: by the front picture a point of the dial at r shows again at 13.75 + (13.75 - r) / 1.06. The cone alone would put it
 * nearer the edge, by the slope: the crystal's edge draws it out. STRETCH is the ratio of the two.
 */
function coneMaterial(M, seen) {
  const slope = (D.rehautZ - D.dialZ) / (D.rehautR - D.dialR), SEEN = 1.06, STRETCH = SEEN / (slope / Math.tan(2 * Math.atan(slope) - Math.PI / 2) - 1);
  const m = M.polished.clone(), f = v => v.toFixed(4);
  m.name = 'rehaut'; m.roughness = 0.09;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.seenDial = { value: seen };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vConeAt;\nvarying vec3 vConeEye;\nvarying vec3 vConeFace;\nvarying vec3 vDialUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvConeAt = position;\n\tvConeEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz;\n\tvConeFace = normal;\n\tvDialUp = normalMatrix * vec3( 0.0, 0.0, 1.0 );');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D seenDial;\nvarying vec3 vConeAt;\nvarying vec3 vConeEye;\nvarying vec3 vConeFace;\nvarying vec3 vDialUp;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	#ifdef USE_ENVMAP
	{
		vec3 ray = reflect( normalize( vConeAt - vConeEye ), normalize( vConeFace ) );
		float down = min( ray.z, - 0.02 );
		vec2 met = vConeAt.xy + ray.xy * ( ( ${f(D.dialZ)} - vConeAt.z ) / down );
		float far = max( length( met ), 1e-3 ), share = smoothstep( 0.02, 0.12, - ray.z ) * ( 1.0 - smoothstep( ${f(D.dialR + 0.1)}, ${f(D.dialR + 3)}, far ) );
		vec2 spot = met / far * ( ${f(D.dialR)} - ( ${f(D.dialR)} - far ) * ${f(STRETCH)} );
		float square = smoothstep( 0.93, 0.98, normalize( vConeEye - vConeAt ).z );   // 1 to 11 degrees off the dial's axis, 0 from 21
		float day = luminance( getIBLIrradiance( normalize( vDialUp ) ) ) * RECIPROCAL_PI;     // about 1 by day, near 0 at night
		float room = luminance( reflectedLight.indirectSpecular + reflectedLight.directSpecular );
		vec3 quiet = vec3( 0.98, 1.0, 1.1 ) * ( 0.078 + 0.04 * room / ( room + day + 1e-4 ) );
		vec3 dialLight = 0.18 * texture2D( seenDial, 0.5 + spot / ${f(2 * HALF)} ).rgb + vec3( 0.1, 0.092, 0.091 );
		reflectedLight.indirectSpecular = mix( quiet, dialLight, share * square ) * 2.0 * day / ( 1.0 + day );
		reflectedLight.directSpecular = vec3( 0.0 );
	}
	#endif`);
  };
  m.customProgramCacheKey = () => 'serica-8315-cone';
  return m;
}

// ---------------------------------------------------------------------------------------------------------------

export function buildDial({ M, F, report }) {
  const group = new THREE.Group(), began = performance.now(), aniso = M.maxAniso;
  const add = (geo, mat, name, cast = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };

  const flecks = speckTile((a, b) => { const k = 0.62 + 0.75 * a * a + (b > 0.9 ? 0.25 : 0); return [205 * k, 158 * k, 94 * k].map(v => Math.min(255, v)); }, 61);
  const lumps = speckTile((a, b) => [90 + 165 * a, 95 + 50 * b, 150], 62);
  const map = canvasTexture(paint(SIZE, COL.dial, new THREE.Color(COL.white).multiplyScalar(0.86).getStyle(), flecks), aniso);
  const surf = canvasTexture(paint(SURF_SIZE, 'rgb(110,185,0)', 'rgb(150,150,0)', lumps), aniso, false);
  // The dial as the cone shows it: small and out of focus.
  const { c: far, x: draw } = canvas(1024);
  if ('filter' in draw) draw.filter = 'blur(3.4px)';
  draw.drawImage(map.image, 0, 0, 1024, 1024);
  const soft = canvasTexture(far, aniso);
  const ms = Math.round(performance.now() - began);
  if (ms > 4000) report?.warnings.push(`dial: painting its canvases took ${ms} ms, over 2 s each`);

  // Enamel: all its gloss is a clear coat, whose mirror is held back so that it stays dark brown as it turns.
  const enamel = held(new THREE.MeshPhysicalMaterial({
    name: 'enamel', map, roughnessMap: surf, roughness: 1, metalnessMap: surf, metalness: 1, bumpMap: surf, bumpScale: 0.06,
    specularIntensity: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.05,
  }), 'enamel', { most: 0.03, lamps: 0.1, tint: [1, 0.78, 0.6], coat: true });
  enamel.userData.sparkle = { room: 'sharp', strength: 0.55 };
  const plate = flatRing(0, HALF, D.dialZ, { segs: 180, rings: 3 });
  const p = plate.attributes.position, uv = plate.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  add(plate, enamel, 'dial plate');

  const gold = F.gold.clone();
  gold.normalMap = grainMap(aniso); gold.normalScale = new THREE.Vector2(1.1, 1.1);
  gold.userData.sparkle = { room: 'sharp', strength: 1 };
  const made = markers();
  add(made.gold, gold, 'marker edges');
  add(made.lume, M.lume, 'marker lume', true);

  const slope = (D.rehautZ - D.dialZ) / (D.rehautR - D.dialR), foot = 0.05, r0 = D.dialR, r1 = D.rehautR, z0 = D.dialZ, z1 = D.rehautZ;
  add(lathe([[[r1, z1], [(r1 + r0) / 2, (z1 + z0) / 2], [r0 - foot / slope, z0 - foot]]], { segs: 240 }), coneMaterial(M, soft), 'rehaut');
  // Two bright lines edge the cone. A little rough, so that some lamp shows in them on every side.
  const line = M.polished.clone();
  line.name = 'rehaut hoops'; line.roughness = 0.26; line.userData.sparkle = { room: 'sharp', strength: 1.3 };
  add(merge([
    lathe([[[r0 + 0.075, z0 + 0.125], [r0 + 0.03, z0 + 0.115], [r0 - 0.015, z0 + 0.08], [r0 - 0.04, z0 + 0.035], [r0 - 0.045, z0 - 0.03]]], { segs: 240 }),   // the hoop at its foot
    lathe([[[r1 + 0.03, z1 + 0.02], [r1 + 0.005, z1 + 0.025], [r1 - 0.015, z1 + 0.01], [r1 - 0.025, z1 - 0.03]]], { segs: 240 }),   // the hairline at its top
  ]), line, 'rehaut hoops');
  // The crystal's edge, seen from inside through the crystal: a plain satin grey band.
  const edge = new THREE.MeshPhysicalMaterial({ name: 'crystal edge seen from inside', color: 0x85868a, metalness: 0, roughness: 0.6, specularIntensity: 0.3 });
  const seat = r1 + 0.15, back = seat + 0.04;
  add(lathe([[[seat, D.glassSeatZ], [r1 + 0.01, z1 - 0.02]]], { segs: 240 }), edge, 'crystal edge band');
  // The dark behind and under everything.
  add(lathe([[[0, z0 - 0.25], [back, z0 - 0.25]], [[back, z0 - 0.25], [back, D.glassSeatZ - 0.02], [seat - 0.005, D.glassSeatZ]]], { segs: 200 }), M.gasket, 'dial underside');

  if (report) report.dial = { pxPerMm: +(SIZE / (2 * HALF)).toFixed(1), paintMs: ms, markerTopZ: D.dialZ + DIAL.raised };
  return { group };
}
