// The dial of the gold Q Timex Marbella: the plate with its level grooves, the print, twelve applied markers with lume,
// and the sloping ring with the minute strokes, notched round the outer end of every marker. The hands are hands.js's.
// The grooves are real relief (flat planks, a short steep ramp down, a slope back up); the dark of each ramp is painted, and
// it is lit as if it lay flat: a ramp this narrow is under a pixel wide, and lit as it lies it broke up into dashes. One canvas carries all the print, for plate and ring alike.
// Marks as in dims.js: [M] maker, [P] press or shop, [R] read off a picture, [E] estimate. Heights all come from D.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge, roundPoly, insetPoly, xform, rng } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { D } from './dims.js';
import { PRINT, makeLume } from './finish.js';
import { TIMEX_W, traceTimex, fillQ } from './wordmark.js';

const HALF = 13.35, SIZE = 4096, SURF_SIZE = 2048;   // the canvases: half their width in mm, pixels

// NOT IN DIMS: read off w1.png as the mean over all hours or minutes. That camera looks a little from the lower right, so on
// the ring, which stands above the dial, a figure read on one side alone is up to 0.12 out.
const TICK_R0 = 11.65, TICK_R1 = 12.66;              // [R] minute strokes (dims 11.65, 12.85)
const SQUARE = { r: 12.525, along: 0.42, across: 0.45 };   // [R] the hour squares (dims centre 12.57)
const MARKER_R1 = 12.0, LUME_R1 = 11.65;             // [R] (dims 12.1, 11.75)
const CUT = 0.3, EASE = 0.26;                        // [R] the markers' cut corners; [R] how far those are rounded
const NOTCH = 0.13;                                  // [R] air between a marker and the ring's notch
const BEVEL = 0.14, DROP = 0.13;                     // [R] the markers' bevel, one side lit and one dark; [E] how far it falls
const SINK = 0.05;                                   // [E] the lume lies this far below the frame
const GROOVE_DEEP = 0.035;                           // [E] how far each groove falls: a slope of 6 degrees under it
const RAMP = 0.05, LINE = 0.065;                     // [E] the ramp's width; [R] the painted dark line's
const PLATE_R = 12.9;                                // the plate runs on under the ring, so the notches show dial
const RING_R2 = 13.25;                               // the ring runs on under the bezel
const LINES = Array.from({ length: 13 }, (_, i) => 6 - i);   // the grooves, counted from the one below the centre
const GAPS = { 4: 1.25, 3: 3.2, '-2': 3.12 };        // [R] the grooves that stop beside the wording, at this x

const lineY = n => n * D.grooveP - D.grooveY0;
const ringSlope = (D.ringZ1 - D.ringZ0) / (D.ringR1 - D.ringR0);
const ringZ = r => D.ringZ0 + (r - D.ringR0) * ringSlope;

// The satin gold: part metal, so it takes light softly; the rest is the lacquer's own colour, which holds the tone.
// NOT IN DIMS: paints. Lit by the stage they come out at the tones seen in w1.png, dial (220,196,143) and ring (211,186,131) [R].
// `floor` is a faint even light of its own, as the brushed gold has, for the dimmer lamps of the display case.
const SATIN = { metal: 0.42, rough: 0.5, env: 1, floor: 0.2, dial: '#b9aa7f', ring: '#b5a477' };

// NOT IN DIMS: the frames of markers and hands are a deeper gold than the case [R] w1.png, w7.png, and the lume yellower than
// finish.js has it: with the common gold and lume, frame, lume and dial were one pale tone and the hands melted away.
const FRAME_TOP = '#9e8c6a', FRAME_BEVEL = '#b5a07c';
/** That gold, for the flat tops and sides, and for the bevels. Clones, so finish.js's stays as it is; whoever asks disposes. */
export function frameGold(gold) {
  const top = gold.facet.clone(), bevel = gold.facet.clone();
  top.color.set(FRAME_TOP); top.name = 'frame gold';
  bevel.color.set(FRAME_BEVEL); bevel.roughness = 0.22; bevel.name = 'frame gold, bevels';
  return { top, bevel };
}
/** The lume of markers and hands, with finish.js's tag for the night. */
export function frameLume(M) { return makeLume(M); }

// ------------------------------------------------------------------------------------------------ the print
/** QUARTZ: wide letters with square ends and round bends, in mm on the dial as they stand there [R] w1.png. */
function quartz(x) {
  const T = -3.78, B = -4.44, w = 0.145, h = w / 2;
  const poly = (...p) => { p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); };
  const bend = (r, ...p) => {             // a stroke whose corners are rounded by r
    x.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) x.arcTo(...p[i], ...p[i + 1], r);
    x.lineTo(...p[p.length - 1]);
  };
  x.lineWidth = w; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 8;
  x.beginPath();
  bend(0.14, [-2.35, T - h], [-1.99, T - h], [-1.99, B + h], [-2.7, B + h], [-2.7, T - h], [-2.35, T - h]);    // Q
  bend(0.17, [-1.635, T], [-1.635, B + h], [-0.955, B + h], [-0.955, T]);                                        // U
  x.moveTo(0.265, B); x.lineTo(0.265, T - h);                                                                    // R
  bend(0.13, [0.265 - h, T - h], [0.935, T - h], [0.935, -4.155], [0.265 - h, -4.155]);
  x.stroke();
  x.beginPath();
  poly([-2.27, -4.07], [-2.35, -4.18], [-1.95, -4.44], [-1.87, -4.33]);                                          // the Q's bar
  poly([0.745, -4.15], [0.9, -4.15], [1.005, B], [0.855, B]);                                                    // the R's leg
  poly([1.12, T], [1.9, T], [1.9, T - w], [1.12, T - w]); poly([1.447, T], [1.578, T], [1.578, B], [1.447, B]);   // T
  poly([2.02, T], [2.8, T], [2.8, T - w], [2.02, T - w]); poly([2.01, B + w], [2.8, B + w], [2.8, B], [2.01, B]); // Z
  poly([2.54, T - w], [2.8, T - w], [2.28, B + w], [2.01, B + w]);
  x.fill();
  x.beginPath();                                                                                                 // A
  poly([-0.8, B], [-0.455, T], [-0.24, T], [0.105, B], [-0.05, B], [-0.115, -4.3], [-0.58, -4.3], [-0.645, B]);
  poly([-0.522, -4.19], [-0.348, -3.86], [-0.173, -4.19]);
  x.fill('evenodd');
}

// One drawing, run with two sets of paints. Surface: green is roughness, blue metalness. The print is a full metal of almost
// no reflectance: that alone stays black under the lamps, with no grey sheen.
const surf = (rough, metal) => `rgb(0,${Math.round(255 * rough)},${Math.round(255 * metal)})`;
const COLOUR = { dial: SATIN.dial, ring: SATIN.ring, print: PRINT, line: 'rgba(84,60,20,0.62)', end: 'rgba(84,60,20,0.3)', crest: 'rgba(255,246,214,0.34)', shade: true };
const SURFACE = { dial: surf(SATIN.rough, SATIN.metal), ring: surf(0.42, 0.62), print: surf(0.6, 1), line: null, shade: false };

/** A marker's outline from above, pointing at 12 and grown by g: a bar with cut corners, anticlockwise. */
function barOutline(cx, w, r0, r1, cut, g = 0) {
  const h = w / 2 + g, a = r0 - g, b = r1 + g, c = cut + g * (2 - Math.SQRT2);
  return [[cx - h + c, a], [cx + h - c, a], [cx + h, a + c], [cx + h, b - c], [cx + h - c, b], [cx - h + c, b], [cx - h, b - c], [cx - h, a + c]];
}
const MARKERS = Array.from({ length: 12 }, (_, h) => (h ? [[h, 0, D.markerW, D.markerLumeW]]
  : [[0, -D.marker12X, D.marker12W, D.marker12LumeW], [0, D.marker12X, D.marker12W, D.marker12LumeW]])).flat();

function paintDial(x, pal) {
  x.fillStyle = pal.dial; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  if (pal.shade) {
    const r = rng(41);
    // [R] the satin: fine upright hairlines, light and dark, hardly there. Plain rectangles, and the ring is painted over their
    // ends: stroked one by one through a round clip they took 7 seconds.
    for (let i = 0; i < 15000; i++) {
      const cx = (r() * 2 - 1) * 11.5, cy = (r() * 2 - 1) * 11.5, l = 0.5 + 3 * r() * r();
      x.fillStyle = i & 1 ? '#fff3cf' : '#8a6a2c'; x.globalAlpha = 0.012 + 0.022 * r();
      const w = 0.01 + 0.012 * r();
      x.fillRect(cx - w / 2, cy - l, w, 2 * l);
    }
    x.globalAlpha = 1;
  }
  x.fillStyle = pal.ring; x.beginPath(); x.rect(-HALF, -HALF, 2 * HALF, 2 * HALF); x.arc(0, 0, D.ringR0, 0, TAU); x.fill('evenodd');
  if (pal.shade) {
    x.save(); x.beginPath(); x.arc(0, 0, D.ringR0, 0, TAU); x.clip();
    // [R] the plate darkens a little in the corner under the ring's inner edge
    const g = x.createRadialGradient(0, 0, D.ringR0 - 0.55, 0, 0, D.ringR0);
    g.addColorStop(0, 'rgba(96,66,18,0)'); g.addColorStop(0.7, 'rgba(96,66,18,0.1)'); g.addColorStop(1, 'rgba(96,66,18,0.34)');
    x.fillStyle = g; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.restore();
    // the notches' floors lie deep between ring and marker, and every marker darkens the plate close round it
    const path = p => { x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); };
    x.save(); x.beginPath(); x.arc(0, 0, D.ringR0, 0, TAU); x.clip();
    for (const [h, cx, w] of MARKERS) {
      x.save(); x.rotate(-h * 30 * DEG); x.fillStyle = 'rgba(82,62,24,0.02)';
      for (let g = 0.26; g > 0.02; g -= 0.02) { path(roundPoly(barOutline(cx, w, D.markerR0, 12.4, CUT, g), EASE + g, 4)); x.fill(); }
      x.restore();
    }
    x.restore();
    for (const [h, cx, w] of MARKERS) {                         // brown, as the notch's own walls throw it back
      const half = w / 2 + NOTCH + 0.01;
      x.save(); x.beginPath(); x.rect(-HALF, -HALF, 2 * HALF, 2 * HALF); x.arc(0, 0, D.ringR0, 0, TAU); x.clip('evenodd');
      x.rotate(-h * 30 * DEG); x.fillStyle = 'rgba(94,60,20,0.62)';
      path(roundPoly([[cx - half, 11], [cx + half, 11], ...barOutline(cx, w, 11, MARKER_R1, CUT, NOTCH + 0.015).slice(3, 7)].map((q, i) => [...q, i < 2 ? 0 : EASE + NOTCH]), 0, 6)); x.fill();
      x.restore();
    }
    // the grooves: a dark line on the step, a pale one along the crest where the slope is level with the plank again
    x.save(); x.beginPath(); x.arc(0, 0, D.ringR0 - 0.005, 0, TAU); x.clip();
    for (const n of LINES) {
      const y = lineY(n), gap = GAPS[n] || 0;
      for (const [x0, x1] of gap ? [[-12, -gap], [gap, 12]] : [[-12, 12]]) {
        x.fillStyle = pal.line; x.fillRect(x0, y - LINE, x1 - x0, LINE);
        x.fillStyle = pal.crest; x.fillRect(x0, y - D.grooveW - 0.015, x1 - x0, 0.03);
      }
      if (gap) for (const s of [-1, 1]) { x.fillStyle = pal.end; x.fillRect(s * gap - 0.02, y - D.grooveW, 0.04, D.grooveW - LINE); }
    }
    x.restore();
  }
  x.fillStyle = x.strokeStyle = pal.print;
  // NOT IN DIMS: laid over w1.png the Q is 1.45 high (1.39) and TIMEX 5.84 wide (5.78) [R]
  fillQ(x, -0.795, 5.62, 1.45);
  x.beginPath(); traceTimex(x, -2.89, 4.205, 5.84 / TIMEX_W); x.fill();
  quartz(x);
  // two words, because the picture's gap between them is narrower than Jost's own space
  for (const [word, cx, fit] of [['SINCE', -0.795, 1.98], ['1972', 1.09, 1.42]]) { x.save(); x.translate(cx, -5.27 + 0.225); letters(x, word, 0.45, { weight: 640, fit }); x.restore(); }
  for (let i = 0; i < 60; i++) {
    x.save(); x.rotate(-i * 6 * DEG);
    if (i % 5 === 0) x.fillRect(-SQUARE.across / 2, SQUARE.r - SQUARE.along / 2, SQUARE.across, SQUARE.along);
    else {
      const [a, b] = i === 1 || i === 59 ? [D.tickShortR0, D.tickShortR1] : [TICK_R0, TICK_R1];
      x.fillRect(-D.tickW / 2, a, D.tickW, b - a);
    }
    x.restore();
  }
}

/** A canvas drawn in software: on the graphics card a 4096 canvas can come out blank after a large even-odd fill. */
function softCanvas(px) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}

// ------------------------------------------------------------------------------------------------ geometry
/** Collects flat or smooth faces: put(points, normals) adds a fan of triangles. */
export function builder() {
  const P = [], N = [];
  const tri = (a, b, c, na, nb, nc) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); };
  return {
    tri, quad(a, b, c, d, na, nb = na, nc = na, nd = na) { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); },
    geo(half = 0) {
      const g = new THREE.BufferGeometry(), U = [];
      for (let i = 0; i < P.length; i += 3) U.push(half ? 0.5 + P[i] / (2 * half) : P[i], half ? 0.5 + P[i + 1] / (2 * half) : P[i + 1]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      return g;
    },
  };
}
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };

/** For each edge of a closed anticlockwise outline, the outward normals at its two ends: shared round a bend, split at a corner. */
function edgeNormals(p, smooth = 32) {
  const n = p.length, e = p.map((a, i) => { const b = p[(i + 1) % n]; return unit([b[1] - a[1], a[0] - b[0]]); }), c = Math.cos(smooth * DEG);
  const at = (i, j) => { const a = e[(i + n) % n], b = e[(j + n) % n]; return a[0] * b[0] + a[1] * b[1] > c ? unit([a[0] + b[0], a[1] + b[1]]) : a; };
  return e.map((_, i) => [at(i, i - 1), at(i, i + 1)]);
}

/**
 * A polished frame round a sunk channel of lume, as the markers and the hands are made: `outline` and `hole` are closed
 * anticlockwise outlines. Returns { edge, top, lume }: the bevel, all the rest of the frame, and the lume's face.
 * The top is flat, but over its outer `shoulder` mm the normals lean out by up to `crown` degrees, as polishing leaves it.
 */
export function framed(outline, hole, z0, z1, { bevel = 0.14, drop = 0.13, sink = 0.05, crown = 20, shoulder = 0.05 } = {}) {
  const top = builder(), edge = builder(), inner = insetPoly(outline, bevel), nor = edgeNormals(outline), n = outline.length;
  const zs = z1 - drop, at = (p, z) => [p[0], p[1], z], flat = v => [v[0], v[1], 0], lean = v => unit([v[0] * drop, v[1] * drop, bevel]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b] = nor[i];
    top.quad(at(outline[i], z0), at(outline[j], z0), at(outline[j], zs), at(outline[i], zs), flat(a), flat(b), flat(b), flat(a));
    edge.quad(at(outline[i], zs), at(outline[j], zs), at(inner[j], z1), at(inner[i], z1), lean(a), lean(b), lean(b), lean(a));
  }
  const c = Math.tan(crown * DEG), out = i => { const [a, b] = [nor[i][0], nor[(i + n - 1) % n][1]], m = unit([a[0] + b[0], a[1] + b[1]]); return unit([m[0] * c, m[1] * c, 1]); };
  const level = hole ? insetPoly(inner, shoulder) : inner, up = [0, 0, 1];
  if (hole) for (let i = 0; i < n; i++) { const j = (i + 1) % n; top.quad(at(inner[i], z1), at(inner[j], z1), at(level[j], z1), at(level[i], z1), out(i), out(j), up, up); }
  const face = (b, contour, holes, z, up2) => {
    const v = l => l.map(p => new THREE.Vector2(p[0], p[1])), all = [contour, ...holes].flat();
    for (const f of THREE.ShapeUtils.triangulateShape(v(contour), holes.map(v))) {
      const [A, B, C] = f.map(i => all[i]), ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0, m = [0, 0, up2 ? 1 : -1];
      if (ccw === up2) b.tri(at(A, z), at(B, z), at(C, z), m, m, m); else b.tri(at(A, z), at(C, z), at(B, z), m, m, m);
    }
  };
  face(top, level, hole ? [[...hole].reverse()] : [], z1, true);
  face(top, outline, [], z0, false);                               // the underside casts the shadow
  if (!hole) return { edge: edge.geo(), top: top.geo() };
  const lume = builder(), hn = edgeNormals(hole), zl = z1 - sink;
  hole.forEach((p, i) => {
    const q = hole[(i + 1) % hole.length], [a, b] = hn[i].map(v => [-v[0], -v[1], 0]);
    top.quad(at(q, zl - 0.02), at(p, zl - 0.02), at(p, z1), at(q, z1), b, a, a, b);
  });
  face(lume, hole, [], zl, true);
  return { edge: edge.geo(), top: top.geo(), lume: lume.geo() };
}
/** The outline of a channel of lume: a bar with well rounded ends. */
export const channel = (cx, w, r0, r1) => roundPoly([[cx - w / 2, r0], [cx + w / 2, r0], [cx + w / 2, r1], [cx - w / 2, r1]], w * 0.42, 6);

/** The plate: level planks, and between them the grooves: a steep ramp down, then a slope back up. */
function plateGeo() {
  const b = builder(), up = [0, 0, 1], z = D.dialZ, W = D.grooveW, slope = unit([0, GROOVE_DEEP, W - RAMP]);
  const rim = y => Math.sqrt(Math.max(0, PLATE_R ** 2 - y * y));
  /** a band from y0 down to y1 between |x| = from and the rim, on both sides (or right across when from is 0) */
  const band = (y0, y1, z0, z1, nn, from = 0, to = null) => {
    const rows = Math.max(1, Math.ceil((y0 - y1) / 0.3));
    for (let i = 0; i < rows; i++) {
      const ya = y0 + (y1 - y0) * i / rows, yb = y0 + (y1 - y0) * (i + 1) / rows, za = z0 + (z1 - z0) * i / rows, zb = z0 + (z1 - z0) * (i + 1) / rows;
      const xa = to ?? rim(ya), xb = to ?? rim(yb);
      if (!from) b.quad([-xb, yb, zb], [xb, yb, zb], [xa, ya, za], [-xa, ya, za], nn);
      else { b.quad([from, yb, zb], [xb, yb, zb], [xa, ya, za], [from, ya, za], nn); b.quad([-xb, yb, zb], [-from, yb, zb], [-from, ya, za], [-xa, ya, za], nn); }
    }
  };
  let y = PLATE_R - 0.05;
  for (const n of LINES) {
    const yn = lineY(n), gap = GAPS[n] || 0, low = z - GROOVE_DEEP;
    band(y, yn, z, z, up);
    band(yn, yn - RAMP, z, low, up, gap);
    band(yn - RAMP, yn - W, low, z, slope, gap);
    if (gap) {
      band(yn, yn - W, z, z, up, 0, gap);
      b.tri([gap, yn - RAMP, low], [gap, yn, z], [gap, yn - W, z], up, up, up);          // the groove's upright ends
      b.tri([-gap, yn - RAMP, low], [-gap, yn - W, z], [-gap, yn, z], up, up, up);
    }
    y = yn - W;
  }
  band(y, -PLATE_R + 0.05, z, z, up);
  band(PLATE_R - 0.05, -PLATE_R + 0.05, z - GROOVE_DEEP - 0.02, z - GROOVE_DEEP - 0.02, up);   // shows gold, not black, in any hair crack
  return b.geo(HALF);
}

/** Where an outline that passes over a marker's end comes down across x = 0. */
function cuspY(over) {
  for (let i = 1; i < over.length; i++) { const [a, b] = [over[i - 1], over[i]]; if (a[0] < 0 && b[0] >= 0) return a[1] + (b[1] - a[1]) * -a[0] / (b[0] - a[0]); }
  return over[over.length - 1][1];
}

/** The ring's inner edge once round, clockwise from half past eleven: a circle with a notch round every marker's end. */
function ringEdge() {
  const out = [], put = (h, x, y) => { const a = -h * 30 * DEG; out.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); };
  for (let h = 0; h < 12; h++) {
    const list = MARKERS.filter(m => m[0] === h), first = list[0], last = list[list.length - 1];
    const x0 = first[1] - first[2] / 2 - NOTCH, x1 = last[1] + last[2] / 2 + NOTCH, foot = x => Math.sqrt(D.ringR0 ** 2 - x * x);
    const a0 = -15, a1 = Math.asin(x0 / D.ringR0) / DEG, a2 = Math.asin(x1 / D.ringR0) / DEG, n = 8;
    for (let i = 0; i < n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG; put(h, D.ringR0 * Math.sin(a), D.ringR0 * Math.cos(a)); }
    put(h, x0, foot(x0));
    list.forEach(([, cx, w], i) => {
      // over the marker's end from left to right; where two markers stand side by side their notches meet in a cusp half way
      const over = roundPoly(barOutline(cx, w, 10, MARKER_R1, CUT, NOTCH), EASE + NOTCH, 5).filter(q => q[1] > 11.5).reverse();
      for (const q of over) if (list.length === 1 || (i ? q[0] > 0.01 : q[0] < -0.01)) put(h, q[0], q[1]);
      if (list.length > 1 && !i) put(h, 0, cuspY(over));
    });
    put(h, x1, foot(x1));
    for (let i = 1; i < n; i++) { const a = (a2 + (15 - a2) * i / n) * DEG; put(h, D.ringR0 * Math.sin(a), D.ringR0 * Math.cos(a)); }
  }
  return out;
}
/** The sloping ring from that edge out under the bezel, and the upright wall from the edge down to the plate. */
function ringGeo() {
  const face = builder(), wall = builder(), e = ringEdge(), nz = 1 / Math.hypot(1, ringSlope), nr = -ringSlope * nz, ROWS = 4;
  const nor = p => { const r = Math.hypot(...p); return [nr * p[0] / r, nr * p[1] / r, nz]; };
  const out = (p, t) => { const r = Math.hypot(...p), q = r + (RING_R2 - r) * t; return [p[0] * q / r, p[1] * q / r, ringZ(q)]; };
  // clockwise round the watch the ring lies on the left of travel, so its edge read backwards faces the marker
  const wn = edgeNormals([...e].reverse()), n = e.length;
  for (let i = 0; i < n; i++) {
    const p = e[i], q = e[(i + 1) % n];
    for (let k = 0; k < ROWS; k++) {
      const a = out(p, k / ROWS), b = out(p, (k + 1) / ROWS), c = out(q, (k + 1) / ROWS), d = out(q, k / ROWS);
      face.quad(a, d, c, b, nor(p), nor(q), nor(q), nor(p));
    }
    const [nb, na] = wn[(2 * n - 2 - i) % n].map(v => [-v[0], -v[1], 0]);
    const lo = D.dialZ - GROOVE_DEEP - 0.03, zp = ringZ(Math.hypot(...p)), zq = ringZ(Math.hypot(...q));
    wall.quad([p[0], p[1], lo], [q[0], q[1], lo], [q[0], q[1], zq], [p[0], p[1], zp], na, nb, nb, na);
  }
  return merge([face.geo(HALF), wall.geo(HALF)]);
}

// ------------------------------------------------------------------------------------------------
export async function buildDial({ M, renderer, report, rooms, gold }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = m => report.warnings.push(`dial: ${m}`);
  const own = [], keep = o => { own.push(o); return o; };       // what dispose() frees; the gold belongs to index.js
  const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();
  const add = (name, g, m, cast = false) => {
    const mesh = new THREE.Mesh(keep(g), m);
    mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = cast;
    group.add(mesh);
  };

  await document.fonts.load('600 40px Jost');
  const paint = (px, pal, srgb) => {
    const { c, x } = softCanvas(px), k = px / (2 * HALF);
    x.setTransform(k, 0, 0, -k, px / 2, px / 2);
    paintDial(x, pal);
    const at = (mx, my) => x.getImageData(Math.round(px / 2 + mx * k), Math.round(px / 2 - my * k), 1, 1).data;
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso;
    return { t, ink: at(1.51, -4.2), plain: at(0.9, -2.9), tick: at(12.2 * Math.sin(12 * DEG), 12.2 * Math.cos(12 * DEG)) };
  };
  const max = renderer.capabilities.maxTextureSize;
  const col = paint(Math.min(SIZE, max), COLOUR, true), srf = paint(Math.min(SURF_SIZE, max), SURFACE, false);
  if (col.ink[0] > 60 || col.tick[0] > 60 || col.plain[0] < 150) warn('the print or the gold did not reach the colour canvas');
  if (srf.ink[2] < 240 || srf.plain[2] > 200) warn('the print did not reach the surface canvas');

  const satin = keep(new THREE.MeshPhysicalMaterial({ map: col.t, roughnessMap: srf.t, metalnessMap: srf.t, roughness: 1, metalness: 1, envMapIntensity: SATIN.env, emissive: 0xffffff, emissiveMap: col.t, emissiveIntensity: SATIN.floor }));
  if (rooms) satin.envMap = rooms.gold;                         // an even light room, so the tone holds as the watch turns
  satin.name = 'satin gold and print';
  add('dial plate', plateGeo(), satin);
  add('minute ring', ringGeo(), satin);                         // its walls take the brown painted along the notches' edges

  const frame = frameGold(gold);
  keep(frame.top); keep(frame.bevel);
  const parts = MARKERS.map(([h, cx, w, lw]) => {
    const f = framed(roundPoly(barOutline(cx, w, D.markerR0, MARKER_R1, CUT), EASE, 3), channel(cx, lw, D.markerLumeR0, LUME_R1),
      D.dialZ - GROOVE_DEEP - 0.03, D.markerTop, { bevel: BEVEL, drop: DROP, sink: SINK });
    for (const g of Object.values(f)) xform(g, { rz: -h * 30 * DEG });
    return f;
  });
  add('hour markers: frames', merge(parts.map(p => p.top)), frame.top, true);
  add('hour markers: bevels', merge(parts.map(p => p.edge)), frame.bevel, true);
  add('hour markers: lume', merge(parts.map(p => p.lume)), keep(frameLume(M)));

  let triangles = 0;
  group.traverse(o => {
    if (!o.isMesh) return;
    if (o.geometry.attributes.position.array.some(v => !Number.isFinite(v))) warn(`${o.name} has a point that is not a number`);
    triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  if (triangles > 60000) warn(`${triangles} triangles, over 60000`);
  report.dial = { triangles, meshes: group.children.length };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
