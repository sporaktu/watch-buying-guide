// Case back: solid titanium, screwed down. Everything below z = 0 inside D.backR.
// From the case inward, off Fratello's photograph of the back: a plain satin outer ring brushed in circles; a ring of
// fine teeth for the case-back key, each a short radial ridge with pointed ends; and the flat plate, all brushed in one
// straight direction, with two engraved circles, the lettering between them and nothing in the middle.
// Engraving, clockwise with the letters' tops towards the edge: TUDOR GENEVE, shield, CALIBRE MANUFACTURE, shield, and
// the same again. (The reference and serial numbers are on the case itself, not here.)
//
// Built facing +Z, as if it were a dial, in a group turned half a turn about Y, so lettering drawn the normal way reads
// correctly from behind. Heights are therefore measured down from the mid-case: h = -z.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, flatRing } from '../../kit/geo.js';
import { D } from './dims.js';

const BACK = {
  teeth: 146,          // [R] strongest repeat round the straightened photograph (142 to 147 all plausible)
  toothR0: 13.62,      // [R] the ridges' inner points
  toothPoint: 0.2,     // [R] length of the point at each end of a ridge
  floorH: 1.24,        // [E] the floor the ridges stand on
  toothH: 1.62,        // [E] their crests, just under the plate
  textR: 12.3,         // [R] middle of the lettering
  cap: 1.1,            // [R] height of the capitals
  shieldH: 1.5, shieldW: 1.05,   // [R]
  shieldGap: 0.55,     // [R] between a shield and the letters beside it
  wordGap: 0.6,        // [R]
  lineW: 0.07,         // [R] the two engraved circles
  tudorAt: 106,        // [R] the middle of the first TUDOR GENEVE, degrees clockwise from 12 seen from behind
  grainAt: 110,        // [R] direction of the plate's brushing, same measure
};
const WORDS = ['TUDOR GENEVE', 'CALIBRE MANUFACTURE'];

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

// ---------------------------------------------------------------------------------------------
// The engraved capitals: light, even strokes with flat slab serifs. Each letter is drawn in a box `w` wide and 1 tall,
// +Y up; strokes may overlap, because the result is only used as a mask.

const T = 0.125, S = 0.1, O = 0.11;     // stroke, slab thickness, slab overhang
const line = (x, pts, w = T) => { x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); };
const slab = (x, cx, y, l = O, r = O) => line(x, [[cx - T / 2 - l, y === 0 ? S / 2 : 1 - S / 2], [cx + T / 2 + r, y === 0 ? S / 2 : 1 - S / 2]], S);
const post = (x, cx, foot = true, head = true) => { line(x, [[cx, 0], [cx, 1]]); if (foot) slab(x, cx, 0); if (head) slab(x, cx, 1); };
/** An arm ending in an upright beak: from xa to xb at height y (its middle), the beak reaching `to`. */
const arm = (x, xa, xb, y, to) => { line(x, [[xa, y], [xb, y]], S); line(x, [[xb - S / 2, y - Math.sign(to - y) * S / 2], [xb - S / 2, to]], S); };
const open = (x, cx, rx, a0, a1) => { x.lineWidth = T; x.beginPath(); x.ellipse(cx, 0.5, rx - T / 2, 0.51 - T / 2, 0, a0, a1, false); x.stroke(); };
/** A bowl on a stem at xs, out to xe, between heights lo and hi. */
const bowl = (x, xs, xe, lo, hi) => {
  const r = (hi - lo - T) / 2, xc = xe - T / 2 - r, y = (lo + hi) / 2;
  x.lineWidth = T; x.beginPath(); x.moveTo(xs, hi - T / 2); x.lineTo(xc, hi - T / 2); x.arc(xc, y, r, Math.PI / 2, -Math.PI / 2, true); x.lineTo(xs, lo + T / 2); x.stroke();
};
const L0 = O + T / 2 + 0.01;            // where a letter's left stem stands

const GLYPH = {
  A: { w: 1.02, draw(x) { line(x, [[0.17, 0], [0.51, 1.02], [0.85, 0]]); line(x, [[0.28, 0.33], [0.74, 0.33]], S); slab(x, 0.17, 0); slab(x, 0.85, 0); } },
  B: { w: 0.86, draw(x) { post(x, L0); bowl(x, L0, 0.77, 0.46, 1); bowl(x, L0, 0.83, 0, 0.56); } },
  C: { w: 0.92, draw(x) { open(x, 0.48, 0.45, 0.72, TAU - 0.72); line(x, [[0.83, 0.98], [0.83, 0.68]], S); } },
  D: { w: 0.92, draw(x) { post(x, L0); x.lineWidth = T; x.beginPath(); x.moveTo(L0, 1 - T / 2); x.lineTo(0.42, 1 - T / 2); x.ellipse(0.42, 0.5, 0.4, 0.5 - T / 2, 0, Math.PI / 2, -Math.PI / 2, true); x.lineTo(L0, T / 2); x.stroke(); } },
  E: { w: 0.82, draw(x) { post(x, L0); arm(x, L0, 0.76, 1 - S / 2, 0.74); arm(x, L0, 0.78, S / 2, 0.28); line(x, [[L0, 0.5], [0.56, 0.5]], S); line(x, [[0.56, 0.38], [0.56, 0.62]], S); } },
  F: { w: 0.78, draw(x) { post(x, L0); arm(x, L0, 0.75, 1 - S / 2, 0.72); line(x, [[L0, 0.5], [0.55, 0.5]], S); line(x, [[0.55, 0.38], [0.55, 0.62]], S); } },
  G: { w: 1.0, draw(x) { open(x, 0.48, 0.45, 0.72, TAU - 0.62); line(x, [[0.83, 0.98], [0.83, 0.7]], S); line(x, [[0.84, 0.1], [0.84, 0.46]]); line(x, [[0.62, 0.44], [0.98, 0.44]], S); } },
  I: { w: 0.4, draw(x) { post(x, 0.2); } },
  L: { w: 0.8, draw(x) { post(x, L0); arm(x, L0, 0.77, S / 2, 0.32); } },
  M: { w: 1.18, draw(x) { line(x, [[0.2, 0], [0.2, 1]]); line(x, [[0.98, 0], [0.98, 1]]); line(x, [[0.2, 0.98], [0.59, 0.12], [0.98, 0.98]], T); slab(x, 0.2, 0); slab(x, 0.98, 0); slab(x, 0.2, 1, O, 0); slab(x, 0.98, 1, 0, O); } },
  N: { w: 1.02, draw(x) { line(x, [[L0, 0], [L0, 1]]); line(x, [[0.84, 0], [0.84, 1]]); line(x, [[L0, 0.98], [0.84, 0.02]], T); slab(x, L0, 0); slab(x, L0, 1, O, 0); slab(x, 0.84, 1); } },
  O: { w: 1.0, draw(x) { open(x, 0.5, 0.48, 0, TAU); } },
  R: { w: 0.96, draw(x) { post(x, L0); bowl(x, L0, 0.79, 0.45, 1); line(x, [[0.5, 0.5], [0.8, 0]]); slab(x, 0.8, 0, 0.02, O); } },
  T: { w: 0.8, draw(x) { line(x, [[0.4, 0], [0.4, 1]]); slab(x, 0.4, 0); arm(x, 0.4, 0.78, 1 - S / 2, 0.7); arm(x, 0.4, 0.02 + S, 1 - S / 2, 0.7); line(x, [[0.02 + S / 2, 0.95], [0.02 + S / 2, 0.7]], S); } },
  U: { w: 1.0, draw(x) { const r = 0.32; x.lineWidth = T; x.beginPath(); x.moveTo(0.18, 1); x.lineTo(0.18, r + T / 2); x.ellipse(0.5, r + T / 2, 0.32, r, 0, Math.PI, TAU, false); x.lineTo(0.82, 1); x.stroke(); slab(x, 0.18, 1); slab(x, 0.82, 1); } },
  V: { w: 1.0, draw(x) { line(x, [[0.17, 1], [0.5, -0.02], [0.83, 1]]); slab(x, 0.17, 1); slab(x, 0.83, 1); } },
};

/** The engraved shield: a border, and the bar and upright that part the two small squares above from the field below. */
function drawShield(x, h, w) {
  const a = w / 2, b = h / 2, t = 0.1;
  x.lineWidth = t; x.lineJoin = 'miter';
  x.beginPath();
  x.moveTo(-a + t / 2, b - t / 2); x.lineTo(a - t / 2, b - t / 2); x.lineTo(a - t * 0.7, b - h * 0.55);
  x.quadraticCurveTo(a - t * 0.9, -b + h * 0.18, 0, -b + t * 0.7);
  x.quadraticCurveTo(-a + t * 0.9, -b + h * 0.18, -a + t * 0.7, b - h * 0.55);
  x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(-a, b - h * 0.42); x.lineTo(a, b - h * 0.42); x.moveTo(0, b); x.lineTo(0, b - h * 0.42); x.stroke();
}

/** Where each letter and shield stands along half the ring, mm from the start. The spacing is chosen so the ring closes. */
function layout() {
  const B = BACK, words = WORDS.map(w => [...w]), half = Math.PI * B.textR;
  const letters = words.flat().filter(c => c !== ' ');
  const joins = WORDS.join(' ').split(' ').reduce((n, w) => n + w.length - 1, 0);
  const fixed = letters.reduce((s, c) => s + GLYPH[c].w * B.cap, 0) + 2 * B.shieldW + 4 * B.shieldGap + 2 * B.wordGap;
  const spacing = (half - fixed) / joins, items = [];
  let s = 0, first = 0;
  words.forEach((chars, i) => {
    const from = s;
    chars.forEach((c, k) => {
      if (c === ' ') { s += B.wordGap; return; }
      const w = GLYPH[c].w * B.cap;
      items.push({ c, s: s + w / 2 });
      s += w + (chars[k + 1] && chars[k + 1] !== ' ' ? spacing : 0);
    });
    if (i === 0) first = (from + s) / 2;
    s += B.shieldGap + B.shieldW / 2; items.push({ c: null, s }); s += B.shieldW / 2 + B.shieldGap;
  });
  return { items, spacing, half, start: B.tudorAt - first / B.textR / DEG };
}

/**
 * The engraving as a frosted layer just above the plate. Half the ring is drawn unrolled, 4096 pixels along, and used
 * twice round: that is over 100 pixels a millimetre from one small picture.
 */
function engraving(M, plan) {
  const B = BACK, W = 4096, H = 256, k = W / plan.half, r0 = (D.backTextR0 + D.backTextR1) / 2 - H / k / 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, 0, H);        // mm along the ring and out from r0, +Y up
  x.strokeStyle = '#fff'; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  for (const r of [D.backTextR0, D.backTextR1]) line(x, [[-1, r - r0], [plan.half + 1, r - r0]], B.lineW);
  for (const it of plan.items) {
    for (const wrap of [-plan.half, 0, plan.half]) {
      if (it.s + wrap < -1 || it.s + wrap > plan.half + 1) continue;
      x.save();
      x.translate(it.s + wrap, B.textR - r0);
      if (it.c) { x.scale(B.cap, B.cap); x.translate(-GLYPH[it.c].w / 2, -0.5); GLYPH[it.c].draw(x); } else drawShield(x, B.shieldH, B.shieldW);
      x.restore();
    }
  }
  const src = x.getImageData(0, 0, W, H).data, n = W * H, m = new Float32Array(n), soft = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = src[i * 4 + 3] / 255;
  const at = (i, j) => m[Math.min(H - 1, Math.max(0, j)) * W + ((i + W) % W)];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let s = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += at(i + a, j + b);
    soft[j * W + i] = s / 25;
  }
  // The cut's walls lean: the mask's slope becomes the surface's tilt, so its edges catch the light as engraving does.
  const col = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = (H - 1 - j) * W + i, q = o * 4;      // the first row of a texture is its bottom
    const f = (a, b) => soft[Math.min(H - 1, Math.max(0, b)) * W + ((a + W) % W)];
    const gx = (f(i + 1, j) - f(i - 1, j)) * 1.6, gy = (f(i, j - 1) - f(i, j + 1)) * 1.6, l = Math.hypot(gx, gy, 1);
    nrm[q] = (gx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (gy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (0.5 / l + 0.5) * 255; nrm[q + 3] = 255;
    col[q] = col[q + 1] = col[q + 2] = 255; col[q + 3] = Math.min(255, soft[j * W + i] * 255 * 1.15);
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso || 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nrm, false), r0, r1: r0 + H / k, pxPerMm: k };
}

/** The flat ring that carries the engraving: u runs clockwise from `start`, twice round; v runs outward. */
function engravedRing(plan, art, h) {
  const segs = 240, P = [], N = [], U = [], idx = [];
  for (let j = 0; j <= segs; j++) {
    const a = (90 - plan.start - 360 * j / segs) * DEG;
    for (const [r, v] of [[art.r0, 0], [art.r1, 1]]) { P.push(r * Math.cos(a), r * Math.sin(a), h); N.push(0, 0, 1); U.push(2 * j / segs, v); }
    if (j < segs) { const q = j * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** The ring of teeth: each a radial ridge with a pointed end inside and outside, flat faced, on a darker floor. */
function teethGeo() {
  const B = BACK, n = B.teeth, step = TAU / n, r0 = B.toothR0, r1 = D.backCoinR, P = [], N = [], U = [], C = [];
  const ra = r0 + B.toothPoint, rb = r1 - B.toothPoint;
  const at = (r, a, h, shade) => ({ p: [r * Math.cos(a), r * Math.sin(a), h], uv: [r / BRUSH_TILE, a * r / BRUSH_TILE], shade });
  const tri = (a, b, c) => {
    const u = b.p.map((v, i) => v - a.p[i]), w = c.p.map((v, i) => v - a.p[i]);
    let q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (q[2] < 0) { [b, c] = [c, b]; q = q.map(v => -v); }
    const l = Math.hypot(...q);
    for (const v of [a, b, c]) { P.push(...v.p); N.push(q[0] / l, q[1] / l, q[2] / l); U.push(...v.uv); C.push(v.shade, v.shade, v.shade); }
  };
  for (let k = 0; k < n; k++) {
    const a0 = k * step, am = a0 + step / 2, a1 = a0 + step, f = B.floorH, low = 0.4;
    const I = at(r0, am, f, 0.7), X = at(r1, am, f, 0.7), p = at(ra, am, B.toothH, 1), q = at(rb, am, B.toothH, 1);
    const la = at(ra, a0, f, low), lb = at(rb, a0, f, low), ma = at(ra, a1, f, low), mb = at(rb, a1, f, low);
    tri(la, lb, q); tri(la, q, p); tri(ma, p, q); tri(ma, q, mb);
    tri(I, la, p); tri(I, p, ma); tri(X, q, lb); tri(X, mb, q);
    tri(at(r0, a0, f, low), la, I); tri(at(r0, a1, f, low), I, ma); tri(at(r1, a0, f, low), X, lb); tri(at(r1, a1, f, low), mb, X);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const face = new THREE.Group(); face.name = 'case back, facing the wrist'; face.rotation.y = Math.PI;
  group.add(face);
  const B = BACK, R = D.backR, top = -D.backZ, ring = -D.backRingZ, r1 = D.backCoinR, segs = 200;

  // The plain outer ring: up into the case by 0.25, a softened corner, a face that rises gently inward, and its inner lip.
  const rise = top - 0.32;
  const outer = lathe([
    [[R, -0.25], [R, ring - 0.12]], [[R, ring - 0.12], [R - 0.04, ring - 0.04], [R - 0.12, ring]],
    [[R - 0.12, ring], [r1 + 0.22, rise]], [[r1 + 0.22, rise], [r1 + 0.12, rise + 0.02], [r1 + 0.06, rise - 0.03]],
    [[r1 + 0.06, rise - 0.03], [r1 + 0.03, B.floorH - 0.02], [r1 - 0.05, B.floorH - 0.02]],
  ], { segs });
  // The plate stands inside the teeth: a short wall and a fine bevel, then the flat face.
  const lip = lathe([[[B.toothR0 - 0.02, B.floorH - 0.05], [B.toothR0 - 0.02, top - 0.06]], [[B.toothR0 - 0.02, top - 0.06], [B.toothR0 - 0.08, top]]], { segs });
  const plate = flatRing(0, B.toothR0 - 0.08, top, { segs: 120, tile: BRUSH_TILE });
  plate.rotateZ((90 - B.grainAt) * DEG);

  const plan = layout(), art = engraving(M, plan);
  const frost = F.blast.clone();
  frost.name = 'case back engraving';
  frost.color.set(0xb4b0aa); frost.roughness = 0.55; frost.map = art.map; frost.normalMap = art.normalMap;
  frost.transparent = true; frost.depthWrite = false;

  face.add(
    mesh(outer, F.ti, 'case back outer ring'), mesh(lip, F.ti, 'case back plate edge'), mesh(plate, F.ti, 'case back plate'),
    mesh(teethGeo(), F.tiAO, 'case back teeth'), mesh(engravedRing(plan, art, top + 0.02), frost, 'case back engraving', false),
  );
  if (report) {
    report.back = { teeth: B.teeth, spacing: +plan.spacing.toFixed(3), pixelsPerMm: +art.pxPerMm.toFixed(1) };
    if (plan.spacing < 0.1 || plan.spacing > 0.26) report.warnings.push(`back: letter spacing ${plan.spacing.toFixed(3)} mm, 0.18 on the watch`);
  }
  return { group };
}
