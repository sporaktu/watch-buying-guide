// Dial: the matt silver plate and its black print, the two sunk sub-dials with their grooved floors, the sloped
// flange with its quarter-second scale, the ring of sixty blue beads, and the closed underside.
// The applied numerals (numerals.js) and the hands (hands.js) are other files; nothing is printed where they go.
// All print is drawn in millimetres on canvases; everything with height is real geometry. Nothing here moves.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, flatRing, planarUV, merge, xform, rng } from '../../kit/geo.js';
import { DEG, polar, letters, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { COL } from './finish.js';

// ---------------------------------------------------------------------------------------------
// sizes that are this file's own. Print positions are the research file's; the rest are read off the photographs.

const HALF = D.dialR + 0.15;          // the dial canvas covers +-HALF mm
const SUB_HALF = D.subFloorR + 0.07;  // each sub-dial floor has a canvas of its own, +-SUB_HALF about its centre
const RIM = 480;                      // points round the dial's edge, the slot and the flange: 0.75 degrees apart
const SUB_RIM = 256;                  // points round each sub-dial's edge
const SLOT_DROP = 0.3;                // depth of the shadow gap between dial and flange
const BASE_DROP = 0.4;                // the dial's underside is this far below its face (dims.js has no figure)
const GROOVE_PITCH = 0.104;           // the floors' concentric grooves, crest to crest
const FLOOR_TINT = '#f6f6f6';         // the floors print a shade darker than the dial (grey 219 against 232)

// The flange is a cone; its scale is drawn unrolled, on four quarter strips, so the print is as sharp along the
// slope as round it. Radii below are plan radii, as measured on the front picture.
const FL = {
  r0: D.flangeR0, r1: D.flangeR1,
  len: Math.hypot(D.flangeR1 - D.flangeR0, D.seatZ - D.dialZ),   // along the slope
  seam: -44.25,                        // clock angle where the first strip starts: midway between two marks
  w: 4096, h: 256,                     // each strip's canvas
  mark0: 17.35,                        // every mark starts here...
  quarter1: 17.93, quarterW: 0.15,      // ...the quarter-second marks end here
  second1: 18.45, secondW: 0.16,       // the whole seconds here
  blockW: 0.27,                        // each fifth second is a block as short as a quarter mark
  figureR: 18.5, figureH: 0.62,        // the figures' centre and their height as seen from the front
  figureSqueeze: 0.8,                  // they are narrower than Jost's
  lean: 12,                            // how far the shading normals lean in from upright (see flangeGeo)
};
const onSlope = (rPlan) => (rPlan - FL.r0) * FL.len / (FL.r1 - FL.r0);

// LOCAL: the research file puts the marks' outer ends on r 5.2 and the figures 0.7 tall on r 3.6 and 3.75. Laid beside
// the enlarged pictures of the two sub-dials at the same scale, the marks end 0.33 from the sunk edge and the figures
// are larger and further out, so these are read off those pictures.
const COUNTER = { r0: 4.8, r1: 5.43, w: 0.12, thick0: 4.7, thickW: 0.22, figureR: 3.73, figureH: 0.8 };
const SECONDS = { r0: 4.7, r1: 5.43, w: 0.12, figureR: 3.93, figureH: 0.85 };

// Beads: low domes, a half-ellipsoid each.
const BEAD = { hour: 0.65, minute: 0.32, rise: 0.4 };   // diameters; height as a share of the radius

// ---------------------------------------------------------------------------------------------
// paints. One painter draws each surface and is run twice: for colour, and for the surface map in which green is
// roughness and blue is metalness (both multiply the material's own figures). So the ink is where the print is, and
// is not metal, and can never drift from it.

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
const COLOUR = { silver: '#ffffff', floor: FLOOR_TINT, ink: hex(COL.ink) };
const SURFACE = { silver: 'rgb(0,255,255)', floor: 'rgb(0,255,255)', ink: 'rgb(0,255,0)' };

/**
 * The kit's mmCanvas, but drawn in software: on the graphics card a 4096 canvas can come out blank after one large
 * curved fill, with no message (see the GMT-Master II's dial).
 */
function softCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}
/** A square canvas whose drawing units are millimetres from its centre, +Y up. */
function mmSoftCanvas(size, half) {
  const s = softCanvas(size), k = size / (2 * half);
  s.x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { ...s, k };
}

function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

// ---------------------------------------------------------------------------------------------
// the maker's initials: three high-contrast serif capitals drawn as outlines, 1 tall, baseline at 0.
// Measured row by row on the close picture of the wording. A path is a list of points; a point with four numbers
// is a curve (control x, y, then end x, y). fillPath also strokes the outline: see INK_SPREAD.

function fillPath(x, path) {
  x.beginPath();
  path.forEach((p, i) => {
    if (i === 0) x.moveTo(p[0], p[1]);
    else if (p.length === 4) x.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else x.lineTo(p[0], p[1]);
  });
  x.closePath(); x.fill(); x.stroke();
}

const SERIF = 0.05;      // thickness of a serif's slab
const BRACKET = 0.075;   // how far the curve that eases a stroke into its serif runs
const INK_SPREAD = 0.022; // how much wider the ink makes every stroke

/** The points of an ellipse's arc from angle a0 to a1 (degrees, anticlockwise from +X). */
function ellipseArc(cx, cy, rx, ry, a0, a1, n = 96) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + (a1 - a0) * (i / n)) * DEG;
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return out;
}

const INITIALS = {
  I: { w: 0.351, draw(x) {
    const l = 0.1, r = 0.256, w = 0.351, s = SERIF, b = BRACKET;
    fillPath(x, [
      [0, 0], [w, 0], [w, s], [r + b, s], [r, s, r, s + b], [r, 1 - s - b], [r, 1 - s, r + b, 1 - s], [w, 1 - s], [w, 1],
      [0, 1], [0, 1 - s], [l - b, 1 - s], [l, 1 - s, l, 1 - s - b], [l, s + b], [l, s, l - b, s], [0, s],
    ]);
  } },
  // Two thick strokes falling to the right and two hairlines rising; the first hairline stops against the second
  // thick stroke. Each stroke's edge is x = top + lean * (1 - y).
  W: { w: 1.434, draw(x) {
    const s = 1 - SERIF, b = BRACKET, foot = -0.01;
    const edge = (top, lean) => (y) => top + lean * (1 - y);
    const a0 = edge(0.068, 0.34), a1 = edge(0.243, 0.34);       // first thick stroke, left and right edge
    const c0 = edge(0.591, 0.34), c1 = edge(0.76, 0.34);        // second thick stroke
    const d0 = edge(1.274, -0.385), d1 = edge(1.357, -0.385);   // second hairline
    /** Down (or up) a stroke's edge from under a serif, eased in by a curve. */
    const under = (e, dir) => [[e(s) + dir * b, s], [e(s), s, e(s - b), s - b]];
    const upTo = (e, dir) => [[e(s - b), s - b], [e(s), s, e(s) + dir * b, s]];
    fillPath(x, [
      [0, 1], [0.365, 1], [0.365, s], ...under(a1, 1),
      [0.489, 0.284],                                           // the first crotch
      [0.683, 0.726],                                           // the first hairline's left edge meets the second thick stroke
      ...upTo(c0, -1), [0.523, s], [0.523, 1], [0.885, 1], [0.885, s], ...under(c1, 1),
      [1.0, 0.289],                                             // the second crotch
      ...upTo(d0, -1), [1.128, s], [1.128, 1], [1.434, 1], [1.434, s], ...under(d1, 1),
      [0.969, foot], [0.931, foot],                             // the second foot, blunt
      [0.719, 0.623],                                           // up the second thick stroke to the first hairline's right edge
      [0.44, foot], [0.411, foot],                              // the first foot
      ...upTo(a0, -1), [0, s],
    ]);
  } },
  // A round bowl, thick at the left and thin above and below; the upper arm ends in an upright barb, the lower in
  // a fine point.
  C: { w: 0.865, draw(x) {
    fillPath(x, [
      ...ellipseArc(0.506, 0.479, 0.507, 0.521, 64.8, 294.3),   // outside, over the top and round the left
      [0.815, 0.045, 0.862, 0.185], [0.826, 0.2],               // out along the lower arm to its tip
      [0.72, 0.04, 0.545, 0.028],
      ...ellipseArc(0.491, 0.479, 0.3125, 0.458, 280, 65.5),    // inside, back round the left
      [0.79, 0.8, 0.8375, 0.651],                               // the underside of the upper arm, down to the barb's point
      [0.847, 0.69], [0.84, 0.9635], [0.798, 0.9635],
      [0.775, 0.915, 0.722, 0.95],
    ]);
  } },
};
// Gaps between the letters: the C tucks under the W's last serif.
const INITIAL_GAPS = [0.078, -0.045];

/** IWC `h` tall, centred on (cx, cy). Uses fillStyle. Returns its width. */
function initials(x, cx, cy, h) {
  const word = [INITIALS.I, INITIALS.W, INITIALS.C];
  const width = word.reduce((s, g) => s + g.w, 0) + INITIAL_GAPS.reduce((s, g) => s + g, 0);
  x.save();
  x.translate(cx - width * h / 2, cy - h / 2); x.scale(h, h);
  // A fine outline in the same ink fattens every stroke a little and rounds its corners, as printing does.
  x.strokeStyle = x.fillStyle; x.lineWidth = INK_SPREAD; x.lineJoin = 'round';
  word.forEach((g, i) => { g.draw(x); x.translate(g.w + (INITIAL_GAPS[i] || 0), 0); });
  x.restore();
  return width * h;
}

// ---------------------------------------------------------------------------------------------
// drawing helpers (millimetres, +Y up, angles clockwise from 12)

function tick(x, deg, r0, r1, w) {
  const a = polar(r0, deg), b = polar(r1, deg);
  x.lineWidth = w; x.lineCap = 'butt';
  x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
}

/** A line of Jost capitals `width` wide, centred on (cx, cy). */
function line(x, str, cx, cy, cap, width, weight) {
  x.save();
  x.translate(cx, cy);
  letters(x, str, cap, { weight, fit: width });
  x.restore();
}

const WORDS = {
  figure: 400,     // every figure: a light geometric sans
  word: 500,       // CHRONOGRAPH and AUTOMATIC
  small: 600,      // the smallest lines are stronger, as on the watch
};

/** The dial plate's print: the wording only. The numerals are applied and the sub-dials have their own canvases. */
function paintDial(x, pal) {
  x.fillStyle = pal.silver; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = pal.ink;
  line(x, 'CHRONOGRAPH', -8.25, 0.65, 0.7, 7.7, WORDS.word);
  line(x, 'AUTOMATIC', -8.25, -0.55, 0.7, 7.7, WORDS.word);
  initials(x, 8.4, 0.9, 1.45);
  line(x, 'SCHAFFHAUSEN', 8.4, -0.7, 0.4, 6.8, WORDS.small);
  line(x, 'SWISS', -2.45, -15.45, 0.35, 2.1, WORDS.small);
  line(x, 'MADE', 2.4, -15.45, 0.35, 2.0, WORDS.small);
}

/** A sub-dial's floor: marks and figures, the figures with their tops outward. */
function paintFloor(x, pal, spec) {
  x.fillStyle = pal.floor; x.fillRect(-SUB_HALF, -SUB_HALF, 2 * SUB_HALF, 2 * SUB_HALF);
  x.strokeStyle = pal.ink; x.fillStyle = pal.ink;
  for (let i = 0; i < spec.count; i++) {
    const thick = spec.thick && spec.thick.includes(i);
    tick(x, i * 360 / spec.count, thick ? spec.thick0 : spec.r0, spec.r1, thick ? spec.thickW : spec.w);
  }
  for (const [deg, text] of spec.figures) {
    onCircle(x, spec.figureR, deg, () => letters(x, text, spec.figureH, { weight: WORDS.figure, tracking: 0.1 }));
  }
}
const FLOORS = [
  { name: '30-minute counter', y: D.subY, count: 30, thick: [5, 10, 20, 25], ...COUNTER,
    figures: [[0, '30'], [60, '5'], [120, '10'], [180, '15'], [240, '20'], [300, '25']] },
  { name: 'small seconds', y: -D.subY, count: 12, ...SECONDS,
    figures: [[0, '60'], [90, '15'], [180, '30'], [270, '45']] },
];

/**
 * One quarter of the flange's scale, unrolled: across the canvas is clockwise round the dial from the strip's first
 * angle, up the canvas is up the slope. 240 marks in all, four to the second; 60 stands at 12 o'clock.
 */
function paintFlange(x, pal, quarter, w, h) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = pal.silver; x.fillRect(0, 0, w, h);
  x.fillStyle = pal.ink;
  const from = FL.seam + 90 * quarter;
  const px = (deg) => (deg - from) / 90 * w;
  const py = (s) => (1 - s / FL.len) * h;
  // Pixels to the millimetre round the dial at a plan radius, and up the slope.
  const round = (rPlan) => w / (rPlan * TAU / 4), up = h / FL.len;
  const mark = (deg, r0, r1, width) => {
    const half = width * round((r0 + r1) / 2) / 2;
    x.fillRect(px(deg) - half, py(onSlope(r1)), 2 * half, py(onSlope(r0)) - py(onSlope(r1)));
  };
  for (let i = 0; i < 240; i++) {
    const deg = i * 1.5 - (i * 1.5 >= from + 90 - 1e-6 ? 360 : 0);
    if (deg < from || deg > from + 90) continue;
    if (i % 20 === 0) mark(deg, FL.mark0, FL.quarter1, FL.blockW);
    else if (i % 4 === 0) mark(deg, FL.mark0, FL.second1, FL.secondW);
    else mark(deg, FL.mark0, FL.quarter1, FL.quarterW);
    if (i % 20 === 0) {
      // The figure is printed on the slope, so it is taller there than it looks from the front.
      x.setTransform(round(FL.figureR) * FL.figureSqueeze, 0, 0, -up, px(deg), py(onSlope(FL.figureR)));
      letters(x, String(i / 4 || 60), FL.figureH * FL.len / (FL.r1 - FL.r0), { weight: WORDS.figure, tracking: 0.1 });
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// surface maps made from numbers, not drawn

function dataTexture(data, size, { repeat = false, mip = true } = {}) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// True where a value is so close to halfway that the last bit of the arithmetic could tip the byte it rounds to.
const nearHalf = (v) => (v + 0.5 + 1e-9 | 0) !== (v + 0.5 - 1e-9 | 0);

/** A normal map packed from slopes: slope(i, j, out, exact) gives the surface's rise along U and along V at a pixel. It may take
 *  its roots the quick way unless `exact` asks for Math.hypot's, which can differ in the last bit and is asked only where that
 *  would show. */
function normalData(size, slope) {
  const d = new Uint8Array(size * size * 4), s = [0, 0];
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      slope(i, j, s, false);
      let l = Math.sqrt(s[0] * s[0] + s[1] * s[1] + 1);
      const k = (j * size + i) * 4;
      if ((s[0] !== 0 && nearHalf(127.5 - 127.5 * s[0] / l)) || (s[1] !== 0 && nearHalf(127.5 - 127.5 * s[1] / l)) || nearHalf(127.5 + 127.5 / l)) {
        slope(i, j, s, true);
        l = Math.hypot(s[0], s[1], 1);
      }
      d[k] = Math.round(127.5 - 127.5 * s[0] / l);
      d[k + 1] = Math.round(127.5 - 127.5 * s[1] / l);
      d[k + 2] = Math.round(127.5 + 127.5 / l);
      d[k + 3] = 255;
    }
  }
  return d;
}

/** The plating's grain: a tile of fine random pits with a broader, shallower unevenness under them. */
function grainMap(size = 512) {
  const r = rng(371605), n = size * size;
  const blur = (src, reach) => {
    const out = new Float32Array(n), tmp = new Float32Array(n), w = 2 * reach + 1;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let s = 0;
      for (let k = -reach; k <= reach; k++) s += src[j * size + ((i + k + size) % size)];
      tmp[j * size + i] = s / w;
    }
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let s = 0;
      for (let k = -reach; k <= reach; k++) s += tmp[((j + k + size) % size) * size + i];
      out[j * size + i] = s / w;
    }
    return out;
  };
  const noise = () => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() - 0.5; return a; };
  const fine = blur(noise(), 1), broad = blur(noise(), 4);
  const H = (i, j) => { const k = ((j + size) % size) * size + ((i + size) % size); return fine[k] * 3 + broad[k] * 4; };
  return dataTexture(normalData(size, (i, j, s) => {
    s[0] = (H(i + 1, j) - H(i - 1, j)) * 0.5;
    s[1] = (H(i, j + 1) - H(i, j - 1)) * 0.5;
  }), size, { repeat: true });
}

/** The floors' concentric grooves as a normal map over +-SUB_HALF. Row 0 is the bottom, as the floors' UVs run. */
function grooveMap(size) {
  return dataTexture(normalData(size, (i, j, s, exact) => {
    const xm = ((i + 0.5) / size * 2 - 1) * SUB_HALF, ym = ((j + 0.5) / size * 2 - 1) * SUB_HALF;
    const r = (exact ? Math.hypot(xm, ym) : Math.sqrt(xm * xm + ym * ym)) || 1e-6, fall = 0.38 * Math.sin(TAU * r / GROOVE_PITCH);
    s[0] = fall * xm / r; s[1] = fall * ym / r;
  }), size);
}

/**
 * Which way the floors smear a highlight: along the radius, across the grooves. From far off the grooves are finer
 * than a pixel and the normal map averages flat; this keeps the bow-tie of light they make.
 */
function radialMap(size = 256) {
  const d = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const xm = (i + 0.5) / size * 2 - 1, ym = (j + 0.5) / size * 2 - 1, r = Math.hypot(xm, ym) || 1e-6, k = (j * size + i) * 4;
      d[k] = Math.round(127.5 + 127.5 * xm / r);
      d[k + 1] = Math.round(127.5 + 127.5 * ym / r);
      d[k + 2] = 255; d[k + 3] = 255;
    }
  }
  return dataTexture(d, size, { mip: false });
}

// ---------------------------------------------------------------------------------------------
// geometry

/** Points of a circle about (cx, cy), anticlockwise from +X: the same points a lathe or flatRing of n segments has. */
function circle(r, n, cx = 0, cy = 0) {
  const out = [];
  for (let j = 0; j < n; j++) out.push([cx + r * Math.cos(TAU * j / n), cy + r * Math.sin(TAU * j / n)]);
  return out;
}

/** The flat plate: a disc to the dial's edge with a round hole for each sub-dial, its rims shared with their walls. */
function plateGeo() {
  const trace = (path, pts) => { pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]))); path.closePath(); return path; };
  const shape = trace(new THREE.Shape(), circle(D.dialR, RIM));
  for (const f of FLOORS) shape.holes.push(trace(new THREE.Path(), circle(D.subR, SUB_RIM, 0, f.y).reverse()));
  return planarUV(new THREE.ShapeGeometry(shape), HALF);
}

/**
 * One quarter of the flange: a strip of cone with its own UVs (U clockwise, V up the slope).
 * A STATED TRICK: the real flange stands inside the watch, lit by the dial beside it and the crystal over it, and is
 * evenly bright all round. The studio knows only its lamps and a dark room: with the true slope (40 degrees) the bare
 * silver read grey 193 at 12 o'clock and 250 at 6 in the front view. So its shading normals lean in by FL.lean
 * degrees only, and it reads 227 and 243.
 */
function flangeGeo(quarter) {
  const n = RIM / 4, P = [], N = [], U = [], idx = [];
  const nr = -Math.sin(FL.lean * DEG), nz = Math.cos(FL.lean * DEG);
  for (let k = 0; k <= n; k++) {
    const [sx, sy] = polar(1, FL.seam + 90 * quarter + 90 * k / n);
    P.push(FL.r0 * sx, FL.r0 * sy, D.dialZ, FL.r1 * sx, FL.r1 * sy, D.seatZ);
    N.push(nr * sx, nr * sy, nz, nr * sx, nr * sy, nz);
    U.push(k / n, 0, k / n, 1);
    if (k < n) { const a = 2 * k; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** A bead `across` wide at clock angle deg: a low dome with an upright edge, standing on the dial. */
function beadGeo(across, deg, segs, rows) {
  const R = across / 2, h = R * BEAD.rise, dome = [];
  for (let i = 0; i <= rows; i++) { const t = (Math.PI / 2) * (i / rows); dome.push([R * Math.cos(t), h * Math.sin(t)]); }
  const at = polar(D.dotR, deg);
  return xform(lathe([[[R, -0.02], ...dome]], { segs }), { t: [at[0], at[1], D.dialZ] });
}

const triangles = (object) => {
  let n = 0;
  object.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return n;
};

// ---------------------------------------------------------------------------------------------

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = (text) => report.warnings.push(`dial: ${text}`);
  const aniso = M.maxAniso;
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);

  // The stage waits for Jost at one weight; the print here uses others too.
  if (document.fonts) {
    await Promise.all(Object.values(WORDS).map(w => document.fonts.load(`${w} 40px Jost`)));
    if (!Object.values(WORDS).every(w => document.fonts.check(`${w} 40px Jost`))) warn('Jost is not loaded, the lettering fell back to another face');
  }

  /** A silver of this watch with print on it: colour, and the surface map in which the ink is not metal. */
  const printed = (base, colour, surface, name) => {
    const m = base.clone();
    m.name = name;
    m.map = canvasTexture(colour, aniso);
    m.roughnessMap = m.metalnessMap = canvasTexture(surface, aniso, false);
    // The ink takes no sheen and mirrors next to nothing, so it stays black where the silver round it flares.
    m.sheenColorMap = m.specularColorMap = m.map;
    return m;
  };
  const grain = grainMap();
  grain.anisotropy = aniso;
  /** The grain, tiled `u` by `v` times over a surface's UVs. */
  const grained = (m, u, v, depth) => {
    m.normalMap = grain.clone();
    m.normalMap.repeat.set(u, v);
    m.normalScale = new THREE.Vector2(depth, depth);
    return m;
  };

  // --- the plate
  const colour = mmSoftCanvas(size, HALF), surface = mmSoftCanvas(size / 2, HALF);
  paintDial(colour.x, COLOUR);
  paintDial(surface.x, SURFACE);
  // The initials are the largest curved fills: read them back, as a blank canvas gives no message.
  {
    const x0 = Math.round(size / 2 + 6.4 * colour.k), y = Math.round(size / 2 - 0.9 * colour.k);
    const row = colour.x.getImageData(x0, y, Math.round(4 * colour.k), 1).data;
    let dark = 0;
    for (let i = 0; i < row.length; i += 4) if (row[i] < 80) dark++;
    if (dark < 0.15 * row.length / 4) warn('the print did not reach the canvas (the initials read blank)');
  }
  const plateMat = grained(printed(F.silver, colour.c, surface.c, 'dial silver and print'), 9, 9, 0.35);
  const plate = new THREE.Mesh(plateGeo(), plateMat);
  plate.name = 'dial plate';
  plate.position.z = D.dialZ;
  plate.receiveShadow = true;
  group.add(plate);

  // --- the sunk sub-dials: a bright turned bevel down to a grooved floor
  const floorZ = D.dialZ - D.subDrop;
  const grooves = grooveMap(Math.min(2048, size));
  grooves.anisotropy = aniso;
  const radial = radialMap();
  const bevels = [];
  for (const spec of FLOORS) {
    const fc = mmSoftCanvas(size / 2, SUB_HALF), fs = mmSoftCanvas(size / 4, SUB_HALF);
    paintFloor(fc.x, COLOUR, spec);
    paintFloor(fs.x, SURFACE, spec);
    const mat = printed(F.silverFine, fc.c, fs.c, `${spec.name} floor`);
    mat.normalMap = grooves; mat.normalScale = new THREE.Vector2(0.8, 0.8);
    mat.anisotropy = 0.4; mat.anisotropyMap = radial;
    const floor = new THREE.Mesh(planarUV(flatRing(0, D.subFloorR, 0, { segs: SUB_RIM }), SUB_HALF), mat);
    floor.name = `${spec.name} floor`;
    floor.position.set(0, spec.y, floorZ);
    floor.receiveShadow = true;
    group.add(floor);
    bevels.push(xform(lathe([[[D.subR, D.dialZ], [D.subFloorR, floorZ]]], { segs: SUB_RIM }), { t: [0, spec.y, 0] }));
  }
  const bevel = new THREE.Mesh(merge(bevels), F.silverFine);
  bevel.name = 'sub-dial bevels';
  bevel.receiveShadow = true;
  group.add(bevel);

  // --- the shadow gap round the dial, and the underside that shuts the movement out
  const slotZ = D.dialZ - SLOT_DROP, baseZ = D.dialZ - BASE_DROP;
  // The gap is silver in shadow: a grey line on the photographs, not a black one.
  const shade = new THREE.MeshStandardMaterial({ color: 0x4c5057, metalness: 0, roughness: 0.9 });
  shade.name = 'shadow gap';
  const slot = new THREE.Mesh(lathe([
    [[D.dialR, slotZ], [D.dialR, D.dialZ]],
    [[D.flangeR0, slotZ], [D.dialR, slotZ]],
    [[D.flangeR0, D.dialZ], [D.flangeR0, slotZ]],
  ], { segs: RIM }), shade);
  slot.name = 'shadow gap';
  const under = new THREE.Mesh(merge([
    lathe([[[D.flangeR1, baseZ], [D.flangeR1, D.seatZ]]], { segs: RIM }),
    flatRing(0, D.flangeR1, baseZ, { segs: RIM, down: true }),
  ]), M.gasket);
  under.name = 'underside';
  group.add(slot, under);

  // --- the flange, in four quarters, each with a strip of the scale
  const flange = new THREE.Group();
  flange.name = 'flange';
  const fw = Math.min(FL.w, size), fh = FL.h * fw / FL.w;
  for (let q = 0; q < 4; q++) {
    const fc = softCanvas(fw, fh), fs = softCanvas(fw / 2, fh / 2);
    paintFlange(fc.x, COLOUR, q, fw, fh);
    paintFlange(fs.x, SURFACE, q, fw / 2, fh / 2);
    // Eight tiles of grain to the quarter, so it runs on unbroken from one quarter into the next.
    const mat = grained(printed(F.silverFine, fc.c, fs.c, 'flange silver and scale'), 8, 0.68, 0.8);
    const mesh = new THREE.Mesh(flangeGeo(q), mat);
    mesh.name = `flange quarter ${q + 1}`;
    mesh.receiveShadow = true;
    flange.add(mesh);
  }
  group.add(flange);

  // --- sixty beads, larger at the hours
  const beadGeos = [];
  for (let i = 0; i < 60; i++) beadGeos.push(i % 5 === 0 ? beadGeo(BEAD.hour, i * 6, 48, 10) : beadGeo(BEAD.minute, i * 6, 32, 7));
  const beads = new THREE.Mesh(merge(beadGeos), F.blue);
  beads.name = 'beads';
  beads.castShadow = true; beads.receiveShadow = true;
  group.add(beads);

  // --- this part's own checks
  const dialPx = size / (2 * HALF), floorPx = size / 2 / (2 * SUB_HALF);
  const flangePx = Math.min(fw / (FL.r1 * TAU / 4), fh / FL.len);
  for (const [what, px] of [['dial', dialPx], ['sub-dials', floorPx], ['flange', flangePx]]) {
    if (px < 100) warn(`the ${what} print has only ${px.toFixed(0)} pixels to the millimetre`);
  }
  const count = triangles(group);
  if (count > 120000) warn(`${count} triangles, over the 120,000 allowed`);
  report.dial = {
    texture: size, pixelsPerMm: { dial: +dialPx.toFixed(0), subDials: +floorPx.toFixed(0), flange: +flangePx.toFixed(0) },
    beads: beadGeos.length, triangles: count,
  };
  return { group };
}
