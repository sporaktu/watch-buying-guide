// The fixed bezel: a mirror-polished steel ring with no teeth, and in its top a matt anodised aluminium insert,
// black or blue, printed in silver or gold with a tachymeter scale. Nothing here turns.
// Shared sizes are from dims.js. Read off the photographs and kept here (they concern no other part): the scale's
// layout (which way up each number stands, the two unnumbered dots, where the fine marks are and which are long),
// the numerals and letters and their sizes, the dots' and marks' radii, the wall's slight belly, the lip's radius.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, planarUV, rng } from '../../kit/geo.js';
import { onCircle, polar } from '../../kit/type.js';
import { D } from './dims.js';
import { INSERTS, INSERT_INK } from './finish.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// The scale
// ---------------------------------------------------------------------------------------------------------------

/** Where a tachymeter figure stands: the seconds hand is there after 3600 / n seconds. Degrees clockwise from 12. */
export const tachyDeg = (n) => ((3600 / n) / 60 * 360) % 360;

const NUMBERS = [60, 500, 400, 300, 240, 200, 180, 160, 150, 140, 130, 120, 110, 100, 90, 85, 80, 75, 70, 65];
// From 200 round to 85 the numbers stand with their tops to the centre, so they read upright across the foot of the
// watch; the rest, and the words, stand with their tops outward.
const topsIn = (n) => n <= 200 && n >= 85;
const BARE_DOTS = [190, 170];           // dots with no number, between 200, 180 and 160
const LONG_MARKS = [135, 125, 115, 105, 95];
const MARKS = [];                        // every unit from 99 to 61 that carries no number
for (let n = 99; n > 60; n--) if (!NUMBERS.includes(n) && !LONG_MARKS.includes(n)) MARKS.push(n);

// Radii, mm. Positions were measured on the handheld picture as shares of the insert's width and laid on dims.js's
// insert; the figures' height (1.15 to 1.2 at 60, 240, 120, 80 and 160) is from the press picture.
const NUM_R = 19.1;                      // middle of the numerals
const NUM_CAP = 1.16, NUM_STROKE = 0.132;
const NUM_ADV = 0.90;                    // one figure to the next: the figures are all one width, as in a table
const DOT_R = 17.75, DOT_RAD = 0.225;
const MARK_R0 = 17.27, MARK_R1 = 18.23, MARK_LONG = 18.4, MARK_W = 0.16;
const WORD_CAP = 1.02, WORD_STROKE = 0.122;
const WORDS = [                          // text, radius of its middle, the angle it is centred on, the angle it spans
  ['UNITS PER', 19.12, 22.5, 22.6],
  ['HOUR', 17.8, 22.9, 14.0],
];

// A light, open sans drawn as strokes down the middle of each limb, so it is the same in every browser. Each glyph
// is in a box `w` wide and 1 tall (to the strokes' middles), written as an SVG path with +Y up.
const oval = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
const SIX = 'M0.57 0.99C0.30 0.97 0.05 0.76 0.05 0.36C0.05 0.14 0.16 0 0.35 0C0.52 0 0.64 0.13 0.64 0.31C0.64 0.49 0.52 0.61 0.36 0.61C0.21 0.61 0.09 0.51 0.05 0.36';
const DW = 0.67;
const DIGITS = {
  0: oval(0.335, 0.5, 0.335, 0.5),
  1: 'M0.17 0.83L0.40 1L0.40 0',
  2: 'M0.05 0.86C0.13 0.95 0.22 1 0.33 1C0.50 1 0.60 0.90 0.60 0.74C0.60 0.55 0.42 0.38 0.03 0L0.67 0',
  3: 'M0.06 0.91C0.13 0.97 0.22 1 0.32 1C0.49 1 0.58 0.90 0.58 0.76C0.58 0.62 0.47 0.53 0.25 0.53C0.50 0.53 0.63 0.43 0.63 0.27C0.63 0.10 0.50 0 0.30 0C0.19 0 0.10 0.03 0.03 0.08',
  4: 'M0.50 0L0.50 1L0 0.28L0.69 0.28',
  5: 'M0.58 1L0.14 1L0.10 0.58C0.17 0.61 0.24 0.62 0.31 0.62C0.50 0.62 0.63 0.50 0.63 0.31C0.63 0.12 0.49 0 0.29 0C0.18 0 0.09 0.03 0.02 0.08',
  6: SIX,
  7: 'M0.03 1L0.64 1L0.22 0',
  8: oval(0.335, 0.765, 0.24, 0.235) + oval(0.335, 0.265, 0.30, 0.265),
  9: SIX,                                // turned half round when drawn
};
const LETTERS = {
  U: [0.72, 'M0 1L0 0.36C0 0.12 0.12 0 0.36 0C0.60 0 0.72 0.12 0.72 0.36L0.72 1'],
  N: [0.74, 'M0 0L0 1L0.74 0L0.74 1'],
  I: [0, 'M0 0L0 1'],
  T: [0.62, 'M0 1L0.62 1M0.31 1L0.31 0'],
  S: [0.52, 'M0.50 0.93C0.42 0.98 0.35 1 0.27 1C0.12 1 0.03 0.90 0.03 0.76C0.03 0.62 0.12 0.56 0.27 0.5C0.43 0.44 0.52 0.38 0.52 0.24C0.52 0.09 0.41 0 0.25 0C0.15 0 0.07 0.03 0 0.08'],
  P: [0.56, 'M0 0L0 1L0.24 1C0.45 1 0.56 0.89 0.56 0.72C0.56 0.54 0.44 0.43 0.24 0.43L0 0.43'],
  E: [0.50, 'M0.5 1L0 1L0 0L0.5 0M0 0.53L0.46 0.53'],
  R: [0.62, 'M0 0L0 1L0.23 1C0.44 1 0.54 0.90 0.54 0.74C0.54 0.58 0.43 0.48 0.23 0.48L0 0.48M0.27 0.48L0.62 0'],
  H: [0.73, 'M0 0L0 1M0.73 0L0.73 1M0 0.53L0.73 0.53'],
  O: [0.96, oval(0.48, 0.5, 0.48, 0.5)],
};
const SPACE = 0.30;                      // what a space adds to the gap between two letters, in glyph heights

/** Stroke one glyph whose box is centred on the origin of the current transform; `h` is its height over all, mm. */
function glyph(x, path, w, h, stroke, turned = false) {
  const k = h - stroke;                  // the strokes' middles span this
  x.save();
  x.scale(k, k);
  if (turned) x.rotate(Math.PI);
  x.translate(-w / 2, -0.5);
  x.lineWidth = stroke / k; x.lineJoin = 'miter'; x.miterLimit = 2.4; x.lineCap = 'butt';
  x.stroke(new Path2D(path));
  x.restore();
}

/** A number round the circle at radius r, centred on clock angle deg; each figure stands on its own radius. */
function number(x, n, deg, inward) {
  const s = String(n), dir = inward ? -1 : 1;
  [...s].forEach((ch, i) => {
    const off = (i - (s.length - 1) / 2) * NUM_ADV;
    onCircle(x, NUM_R, deg + dir * (off / NUM_R) * (360 / TAU), () => glyph(x, DIGITS[ch], DW, NUM_CAP, NUM_STROKE, ch === '9'), inward);
  });
}

/** Capitals round the circle, tops outward, spaced out to span `span` degrees. */
function words(x, str, r, deg, span) {
  const k = WORD_CAP - WORD_STROKE, chars = [...str];
  const body = chars.reduce((s, ch) => s + (ch === ' ' ? 0 : LETTERS[ch][0]), 0) * k + WORD_STROKE;
  const letters = chars.filter(ch => ch !== ' ').length, spaces = chars.length - letters;
  const gap = (span / 360 * TAU * r - body - spaces * SPACE * k) / (letters - 1);
  let at = -(span / 360 * TAU * r) / 2 + WORD_STROKE / 2;
  for (const ch of chars) {
    if (ch === ' ') { at += SPACE * k; continue; }
    const [w, path] = LETTERS[ch];
    onCircle(x, r, deg + ((at + w * k / 2) / r) * (360 / TAU), () => glyph(x, path, w, WORD_CAP, WORD_STROKE));
    at += w * k + gap;
  }
  return gap;
}

/** The whole scale in the current fill and stroke colour, on a canvas drawn in millimetres with +Y up. */
function paintScale(x) {
  for (const n of NUMBERS) number(x, n, tachyDeg(n), topsIn(n));
  for (const n of [...NUMBERS, ...BARE_DOTS]) {
    const p = polar(DOT_R, tachyDeg(n));
    x.beginPath(); x.arc(p[0], p[1], DOT_RAD, 0, TAU); x.fill();
  }
  x.lineWidth = MARK_W; x.lineCap = 'butt';
  const mark = (n, r1) => {
    const a = polar(MARK_R0, tachyDeg(n)), b = polar(r1, tachyDeg(n));
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
  };
  for (const n of MARKS) mark(n, MARK_R1);
  for (const n of LONG_MARKS) mark(n, MARK_LONG);
  let gap = 0;
  for (const [str, r, deg, span] of WORDS) gap = Math.min(gap || 9, words(x, str, r, deg, span));
  return gap;
}

// ---------------------------------------------------------------------------------------------------------------
// The insert
// ---------------------------------------------------------------------------------------------------------------

const HALF = 20.1;                       // the maps cover +-20.1 mm
const TEX = 4096;                        // colour: 102 pixels a millimetre
const SURF = 2048;                       // roughness, metalness and grain: 51

// The anodising, a deep black a touch warm of neutral or a blue, and the print's silver or gold are finish.js's.
// The anodised face is not a metal to the eye: a satin skin with a broad sheen. The print is a metallic silver ink,
// smoother and brighter, so it glints apart from the black as the camera moves.
const FINISH = { black: { rough: 0.56, metal: 0 }, print: { rough: 0.42, metal: 0.3 } };
const GRAIN = { rough: 0.2, bump: 0.012 }; // the fine blasted grain: its swing in roughness, and its depth in mm

function texture(canvas, srgb, maxAniso) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = maxAniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

/**
 * A canvas drawn in millimetres from its centre, +Y up, as the kit's mmCanvas, but kept in main memory: a large
 * canvas on the graphics card can come back empty.
 */
function readCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x };
}

/**
 * The insert's two maps, both from the one drawing of the scale so they cannot drift apart:
 *   color   - the ground with the scale on it, darkened into the crack under the rim's lip;
 *   surface - red: height (the grain, and the print a hair proud); green: roughness; blue: metalness.
 */
function insertMaps(maxAniso, ground, ink) {
  const { c: cc, x: cx } = readCanvas(TEX, HALF);
  cx.fillStyle = `rgb(${ground})`; cx.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  cx.fillStyle = cx.strokeStyle = `rgb(${ink})`;
  const gap = paintScale(cx);
  const edge = cx.createRadialGradient(0, 0, D.insertR1 - 0.16, 0, 0, D.insertR1);
  edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,0.7)');
  cx.strokeStyle = edge; cx.lineWidth = 0.5;
  cx.beginPath(); cx.arc(0, 0, D.insertR1 - 0.02, 0, TAU); cx.stroke();

  // the same drawing as a mask, read back
  const { c: mc, x: mx } = readCanvas(SURF, HALF);
  mx.fillStyle = '#000'; mx.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  mx.fillStyle = mx.strokeStyle = '#fff';
  paintScale(mx);
  mx.setTransform(1, 0, 0, 1, 0, 0);
  const img = mx.getImageData(0, 0, SURF, SURF), d = img.data;

  const r = rng(79360), n = SURF * SURF, grain = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    grain[i] = r() - 0.5;
    if (i > SURF) grain[i] = 0.6 * grain[i] + 0.22 * grain[i - 1] + 0.18 * grain[i - SURF];
  }
  const bk = FINISH.black, pr = FINISH.print;
  for (let i = 0; i < n; i++) {
    const j = i * 4, m = d[j] / 255, g = grain[i] * 2.2;   // about -1 to 1
    d[j] = Math.round(255 * clamp01(0.45 + 0.4 * g * (1 - 0.45 * m) + 0.1 * m));
    d[j + 1] = Math.round(255 * clamp01(mix(bk.rough, pr.rough, m) + GRAIN.rough * g * (1 - 0.4 * m)));
    d[j + 2] = Math.round(255 * mix(bk.metal, pr.metal, m));
    d[j + 3] = 255;
  }
  mx.putImageData(img, 0, 0);
  return { color: texture(cc, true, maxAniso), surface: texture(mc, false, maxAniso), gap };
}

function insertMaterial(maps) {
  return new THREE.MeshPhysicalMaterial({
    map: maps.color,
    roughnessMap: maps.surface, metalnessMap: maps.surface, roughness: 1, metalness: 1,
    bumpMap: maps.surface, bumpScale: GRAIN.bump / 0.4,
  });
}

const SEGS = 320;
const CRACK = 0.05;                      // the hairline between the insert's edge and the rim, mm
const SEAT_Z = D.insertZ1 - 0.3;         // floor of the rebate the insert sits in

/** The insert: a shallow cone, its outer edge turned down inside the rim and its inner edge rounded over. */
function insert(M, ground, ink) {
  const r0 = D.insertR0, r1 = D.insertR1;
  const coneZ = (r) => D.insertZ1 + (r1 - r) * (D.insertZ0 - D.insertZ1) / (r1 - r0);
  const run = [[r1, SEAT_Z], [r1, D.insertZ1 - 0.035], [r1 - 0.012, D.insertZ1 - 0.008]];
  for (const r of [r1 - 0.04, r1 - 0.2, mix(r1, r0, 0.25), mix(r1, r0, 0.5), mix(r1, r0, 0.75), r0 + 0.12, r0 + 0.07, r0 + 0.025]) run.push([r, coneZ(r)]);
  run.push([r0 + 0.002, coneZ(r0) - 0.012], [r0, D.insertZ0 - 0.05], [r0, D.insertZ0 - 0.1]);
  const geo = planarUV(lathe([run], { segs: SEGS }), HALF);
  const maps = insertMaps(M.maxAniso, ground, ink);
  return { mesh: part(geo, insertMaterial(maps), 'bezel insert', { cast: false }), gap: maps.gap };
}

// ---------------------------------------------------------------------------------------------------------------
// Steel
// ---------------------------------------------------------------------------------------------------------------

const FOOT_RAD = 0.14;                   // the small radius where the wall meets the underside
const LIP_RAD = 0.12;                    // the rounded shoulder at the top of the wall
const BELLY = 0.03;                      // the wall is a hair convex: this far out of straight at mid height

/** An open polyline of [r, z, radius, pieces] with its corners rounded (as arcs cut into `steps`). */
function roundPath(pts, steps = 8) {
  const out = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], rad = p[2] || 0, pieces = p[3] || 1, from = out[out.length - 1];
    let to = [p[0], p[1]];
    const bend = [];
    if (rad > 0 && i < pts.length - 1) {
      const a = pts[i - 1], b = pts[i + 1];
      let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      ax /= la; ay /= la; bx /= lb; by /= lb;
      const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2;
      const d = Math.min(rad / Math.tan(half), la * 0.48, lb * 0.48);
      to = [p[0] + ax * d, p[1] + ay * d];
      const end = [p[0] + bx * d, p[1] + by * d];
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, u = 1 - t;
        bend.push([u * u * to[0] + 2 * u * t * p[0] + t * t * end[0], u * u * to[1] + 2 * u * t * p[1] + t * t * end[1]]);
      }
    }
    for (let k = 1; k <= pieces; k++) out.push([mix(from[0], to[0], k / pieces), mix(from[1], to[1], k / pieces)]);
    out.push(...bend);
  }
  return out;
}

/**
 * The steel ring, closed all round: underside, the polished wall leaning in from its foot to the rounded lip, the
 * rebate the insert sits in, and the inner wall beside the crystal with the small land inside the insert's edge.
 */
function body(M, gold) {
  const Z0 = D.bezelZ0, W = D.bezelInnerR, ZT = D.insertZ0 - 0.008, lipIn = D.insertR1 + CRACK;
  // the wall bellies out as one even curve from foot to lip, so a reflection crosses it without a kink
  const belly = [];
  for (let i = 0; i <= 12; i++) {
    const t = 0.14 + 0.72 * i / 12;
    belly.push([mix(D.bezelR, D.rimR, t) + BELLY * 4 * t * (1 - t), mix(Z0, D.rimZ, t)]);
  }
  const wall = roundPath([
    [D.bezelR - 0.5, Z0], [D.bezelR, Z0, FOOT_RAD], ...belly, [D.rimR, D.rimZ, LIP_RAD],
    [lipIn, D.rimZ, 0.02], [lipIn, D.rimZ - 0.06],
  ], 10);
  const runs = [
    [[W, Z0], [D.bezelR - 0.5, Z0]],                                        // underside
    wall,
    [[lipIn, D.rimZ - 0.06], [lipIn, SEAT_Z], [D.insertR1 - 0.3, SEAT_Z]],  // the rebate's wall and floor
    [[W + 0.2, ZT - 0.072], [W + 0.045, ZT], [W + 0.015, ZT], [W, ZT - 0.017], [W, ZT - 0.07], [W, D.seatZ - 0.4], [W, Z0]],
  ];
  const shade = (r, z) => {
    if (r < lipIn + 0.03 && r > D.insertR1 - 0.4) return 0.12 + 0.88 * smooth((z - (D.rimZ - 0.07)) / 0.07);  // the crack
    if (z < Z0 + 0.3 && r > W + 0.5) return mix(0.4, 1, smooth((z - Z0) / 0.3) * smooth((r - (D.bezelR - 0.3)) / 0.3)); // over the case top
    return 1;
  };
  if (!gold) return [part(lathe(runs, { segs: SEGS, shade }), M.polishedAO, 'bezel body')];
  // On steel and gold the ring is gold, but what stands inside the insert, beside the crystal, is steel [R].
  return [part(lathe(runs.slice(0, 3), { segs: SEGS, shade }), gold.polishedAO, 'bezel body, gold'), part(lathe(runs.slice(3), { segs: SEGS, shade }), M.polishedAO, 'bezel inner wall')];
}

export async function buildBezel({ M, gold, look, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const ins = insert(M, INSERTS[look.insert], INSERT_INK[gold ? 'gold' : 'steel']);
  group.add(...body(M, gold), ins.mesh);

  let triangles = 0;
  group.traverse(o => { if (o.geometry) triangles += o.geometry.index.count / 3; });
  if (report) {
    const at = Object.fromEntries(NUMBERS.map(n => [n, +tachyDeg(n).toFixed(2)]));
    report.bezel = {
      triangles, numbers: NUMBERS.length, dots: NUMBERS.length + BARE_DOTS.length, marks: MARKS.length + LONG_MARKS.length,
      pixelsPerMm: +(TEX / (2 * HALF)).toFixed(1), letterGap: +ins.gap.toFixed(3), at,
    };
    if (triangles > 60000) report.warnings.push(`bezel: ${triangles} triangles, over 60,000`);
    for (const [n, deg] of [[60, 0], [240, 90], [120, 180], [80, 270]]) {
      if (Math.abs(tachyDeg(n) - deg) > 1e-6) report.warnings.push(`bezel: ${n} stands at ${tachyDeg(n)} degrees, not ${deg}`);
    }
    if (!(ins.gap > 0.15)) report.warnings.push(`bezel: the words' letters are ${ins.gap.toFixed(2)} mm apart; they do not fit their span`);
    if (NUM_R + NUM_CAP / 2 > D.insertR1 - 0.25 || MARK_R0 < D.insertR0 + 0.12) report.warnings.push('bezel: the scale runs off the insert');
  }
  void renderer; void frozen;
  return { group };
}
