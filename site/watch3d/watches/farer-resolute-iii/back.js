// Farer Resolute III: the case back. A polished steel plate with four small ears reaching under the lug roots to four
// slotted screws, the engraving round its shallow dome, and the sapphire window with the wall and ledge behind it
// (movement.js owns everything inside D.movementR).
//
// The back is built facing +Z, as if it were a dial, inside a group turned half a turn about Y: the engraving is then
// drawn the normal way and reads right from behind, and a position here is what you see looking at the back with 12
// o'clock up (x to the right, y up, h = height towards the viewer = -z of the watch).
//
// The plate's face is ONE height field h(x, y) with its normals taken from the field itself, so the meshes that tile it
// (the ring, the margin between the ears, a patch round each screw) meet without a crease: Farer's pictures show one
// unbroken reflection from the window out to the edge.

import * as THREE from '../../vendor/three.module.js';
import { DEG, arc, bevelPlate, merge, xform } from '../../kit/geo.js';
import { arcLetters } from '../../kit/type.js';
import { soft } from '../../kit/soft.js';
import { D, lugUnder, lugOuterX } from './dims.js';

// ------------------------------------------------------------------------------------------- own figures
// Measured on research/refs/back-BLUE-variant.png about a refitted centre (1019.1, 1017.3) at 25.70 px/mm, and
// checked by eye on refs2/caseback-G101-rim-text-white-resolute.jpg.

// Both pictures show the back with the crown on the RIGHT and the engraving unmirrored, so their top is 6 o'clock:
// an angle read clockwise from the picture's top is this much short of the angle clockwise from 12 seen from behind.
const PICTURE_TURN = 180;

// The plate's edge. dims.js has D.backR = 17.4; the pictures show polished plate out to 18.45 and the joint with the
// case at 18.5 to 18.7, with no step at 17.4. Kept just inside the flank's foot. (Put D.backR here to go back.)
const PLATE_R = D.caseFootR - 0.15;
const EAR_R = 1.45;        // the ear's round end about its screw (measured 1.35 to 1.4 with a 0.85 head)
const EAR_BLEND = 1.0;     // how far the hollow fillet between ear and plate reaches (measured 1.0 to 1.5)
const EAR_WIN = 8;         // degrees either side of a screw that its patch of the face covers (whole degrees)
const BORE_R = D.backScrewHeadR;        // the counterbore the head sits in
const HEAD_R = D.backScrewHeadR - 0.12; // the head itself (measured 0.85)
const HEAD_SUNK = 0.08;    // head below the ear's face (estimate)
const BORE_DEPTH = 0.34;   // estimate
// The slot of each screw as a clock angle, read off the picture (within about 10 degrees): the screws clockwise from
// the one right of 12 as you look at the back.
const SLOTS = [93, 32, 53, 122];

const H_FLAT = -D.backZ;     // the top of the dome, beside the window: the lowest face of the watch
const H_RIM = -D.backRimZ;   // the plate's margin and the ears
const EDGE_W = 0.22, EDGE_DROP = 0.2;   // the rounded edge of the plate (the picture's double line: about 0.15 to 0.2)
// The plate is one polished curve from the window's edge out to its own, as Farer's straight picture shows: there the
// brightness changes steadily all the way out (no flat ring, no crease), and by about twice as much at the edge as at
// the window. So it leans already where it leaves the window, and nearly twice as much at the edge. (A straight cone
// between two flats, as this was, draws every reflection out into spokes, and polished steel then looks brushed.)
const DOME_IN = 0.15, DOME_OUT = 2 * (H_FLAT - H_RIM) / (PLATE_R - D.backGlassR - 0.5) - DOME_IN;   // its slope at each end
const CHAMFER_R = D.backGlassR + 0.5;   // the bright chamfer at the window, measured 13.0 to 13.5; the dome begins here
const CHAMFER_DROP = 0.16;              // estimate: it ends 0.04 below the glass's face
const GLASS_H = H_FLAT - 0.12;
const LEDGE_H = -D.ringZ - 0.06;        // just deeper than the frosted ring at the movement's edge
const WALL_R = D.movementR + 0.1;       // the steel wall between the glass and the movement (estimate: the rotor's edge passes close to it)
const LEDGE_IN = D.movementR - 0.3;
const OVERLAP = 0.25;                   // the plate's edge wall runs this far up into the mid-case

// The engraving. dims.js has D.backTextR = 15.55 and D.backTextCap = 1.1; measured 15.8 (15.6 to 16.0 round the
// ring) and 0.95.
const TEXT_R = 15.8, TEXT_CAP = 0.95, DOT_R = 0.19;
const ENGRAVE_DEPTH = 0.1;
const INK_ROUGH = 165, INK_METAL = 90;   // of 255: the letters' frosted floor (the plate itself is 14 and 255)
const INK_GREY = '#8f9196';                // and its colour: a light grey, darker than a bright reflection, paler than a dark one
const TEXT_WEIGHT = 400;
// [wording, first and last edge of its ink in degrees clockwise from the PICTURE's top]. The picture is the blue
// watch. The code is F3HD, the model's number and the watch's own number: owners' Resolutes read F3HD2-, their Ventures F3HD9-, their Alerts
// F3HD10-. Farer's own pictures use one stand-in back for every model (F3HD0-101, F3HD4-101), so 2 is from the owners' watches and 101, the
// number of no one's watch, from Farer's pictures: the two together are on no photograph.
const PHRASES = [
  ['F3HD2-101', 55.0, 83.9],
  ['BRITISH DESIGN X SWISS MADE', 94.2, 180.7],
  ['SAPPHIRE GLASS', 189.5, 235.7],
  ['316L ST/STL', 246.1, 277.8],
  ['10ATM', 287.7, 304.1],
];
const DOTS = [88.8, 184.3, 240.9, 282.7];
const TEX_HALF = 17, TEX_SIZE = 4096;   // the engraving's canvas covers this half-width in mm; beyond it clamps to plain

// ------------------------------------------------------------------------------------------- helpers

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
/** Clock angle (degrees clockwise from 12, seen from behind) to a point. */
const pol = (r, deg) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);

const SCREW_DEG = [D.backScrewDeg, 180 - D.backScrewDeg, 180 + D.backScrewDeg, 360 - D.backScrewDeg];
const SCREWS = SCREW_DEG.map(a => pol(D.backScrewR, a));

/** Signed distance to the plate's outline (negative inside): the round plate and its four ears, filleted together. */
function sd(x, y) {
  let s = Math.hypot(x, y) - PLATE_R;
  for (const c of SCREWS) {
    const e = Math.hypot(x - c[0], y - c[1]) - EAR_R;
    if (e < EAR_BLEND + 0.5) s = smin(s, e, EAR_BLEND);
  }
  return s;
}
function sdGrad(x, y, out) {
  const e = 1e-4, gx = sd(x + e, y) - sd(x - e, y), gy = sd(x, y + e) - sd(x, y - e), l = Math.hypot(gx, gy) || 1;
  out[0] = gx / l; out[1] = gy / l;
  return out;
}

/** The face's section through the centre: window chamfer, then the dome out to the plate's edge, with a soft turn between. */
function crown(r) {
  const chamfer = H_FLAT - (CHAMFER_DROP / (CHAMFER_R - D.backGlassR)) * (CHAMFER_R - r);
  const t = r - CHAMFER_R, dome = H_FLAT - DOME_IN * t - (DOME_OUT - DOME_IN) * t * t / (2 * (PLATE_R - CHAMFER_R));
  return smin(chamfer, dome, 0.05);
}
const CREST = H_FLAT - crown(CHAMFER_R + 0.05);   // what the soft turn takes off the top, 0.011, given back: the watch rests on that ring
const prof = (r) => smax(crown(r) + CREST, H_RIM, 0.03);
const BORE_CH = 0.07, BORE_CH_DROP = 0.05;   // the broken edge of each counterbore

const _g = [0, 0];
/** Height and unit normal of the plate's face at (x, y): out = [h, nx, ny, nz]. */
function face(x, y, out) {
  const r = Math.hypot(x, y) || 1e-9;
  const e = 1e-4, dp = (prof(r + e) - prof(r - e)) / (2 * e);
  let h = prof(r), hx = dp * x / r, hy = dp * y / r;
  const d = -sd(x, y);
  if (d < EDGE_W) {   // the rounded edge: a quarter round, upright at the outline
    const u = Math.min(Math.max(1 - d / EDGE_W, 0), 0.9995), s = Math.sqrt(1 - u * u);
    h -= EDGE_DROP * (1 - s);
    const slope = -EDGE_DROP * u / (s * EDGE_W);   // d(drop)/dd
    sdGrad(x, y, _g);
    hx += slope * _g[0]; hy += slope * _g[1];
  }
  for (const c of SCREWS) {
    const q = Math.hypot(x - c[0], y - c[1]);
    if (q < BORE_R + BORE_CH && q > 1e-6) {   // the counterbore's edge, rounded the same way
      const u = Math.min(Math.max(1 - (q - BORE_R) / BORE_CH, 0), 0.9995), s = Math.sqrt(1 - u * u);
      h -= BORE_CH_DROP * (1 - s);
      const slope = BORE_CH_DROP * u / (s * BORE_CH);   // d(h)/dq
      hx += slope * (x - c[0]) / q; hy += slope * (y - c[1]) / q;
    }
  }
  const l = Math.hypot(hx, hy, 1);
  out[0] = h; out[1] = -hx / l; out[2] = -hy / l; out[3] = 1 / l;
  return out;
}

/**
 * A sheet of the face: ni by nj points at(i, j) = [x, y], lifted onto the height field with the field's own normals.
 * The engraving's canvas lies flat over it (u to the right, v up).
 */
function sheet(ni, nj, at, closedI = false) {
  const P = new Float32Array(ni * nj * 3), N = new Float32Array(ni * nj * 3), U = new Float32Array(ni * nj * 2);
  const f = [0, 0, 0, 0];
  for (let i = 0; i < ni; i++) {
    for (let j = 0; j < nj; j++) {
      const k = i * nj + j, p = at(i, j);
      face(p[0], p[1], f);
      P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = f[0];
      N[k * 3] = f[1]; N[k * 3 + 1] = f[2]; N[k * 3 + 2] = f[3];
      U[k * 2] = 0.5 + p[0] / (2 * TEX_HALF); U[k * 2 + 1] = 0.5 + p[1] / (2 * TEX_HALF);
    }
  }
  return stitch(P, N, U, ni, nj, closedI);
}

/** Triangles over a grid of points, each wound to face the way its corners' normals point. */
function stitch(P, N, U, ni, nj, closedI) {
  const idx = [];
  const tri = (a, b, c) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
    const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-18) return;   // two corners at one point
    const nx = N[a * 3] + N[b * 3] + N[c * 3], ny = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], nz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2];
    if (cx * nx + cy * ny + cz * nz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  const rows = closedI ? ni : ni - 1;
  for (let i = 0; i < rows; i++) {
    const i1 = (i + 1) % ni;
    for (let j = 0; j < nj - 1; j++) {
      const a = i * nj + j, b = i1 * nj + j, c = i1 * nj + j + 1, d = i * nj + j + 1;
      tri(a, b, d); tri(b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** A band between two rings about the z axis, (r0, z0) to (r1, z1), smooth round and flat along, facing `side`. */
function band(r0, z0, r1, z1, segs, side) {
  let nr = z1 - z0, nz = -(r1 - r0);
  const l = Math.hypot(nr, nz) || 1; nr /= l; nz /= l;
  if (nr * side[0] + nz * side[1] < 0) { nr = -nr; nz = -nz; }
  const P = new Float32Array(segs * 2 * 3), N = new Float32Array(segs * 2 * 3), U = new Float32Array(segs * 2 * 2);
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j < 2; j++) {
      const k = i * 2 + j, r = j ? r1 : r0, z = j ? z1 : z0;
      P[k * 3] = r * c; P[k * 3 + 1] = r * s; P[k * 3 + 2] = z;
      N[k * 3] = nr * c; N[k * 3 + 1] = nr * s; N[k * 3 + 2] = nz;
      U[k * 2] = i / segs; U[k * 2 + 1] = j;
    }
  }
  return stitch(P, N, U, segs, 2, true);
}

/** An upright wall along a closed line of points, from z0 to z1, facing the way normal(x, y, out) points. */
function wall(loop, z0, z1, normal) {
  const n = loop.length, P = new Float32Array(n * 2 * 3), N = new Float32Array(n * 2 * 3), U = new Float32Array(n * 2 * 2);
  const g2 = [0, 0];
  loop.forEach((p, i) => {
    normal(p[0], p[1], g2);
    for (let j = 0; j < 2; j++) {
      const k = i * 2 + j;
      P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = j ? z1 : z0;
      N[k * 3] = g2[0]; N[k * 3 + 1] = g2[1]; N[k * 3 + 2] = 0;
      U[k * 2] = 0.5 + p[0] / (2 * TEX_HALF); U[k * 2 + 1] = 0.5 + p[1] / (2 * TEX_HALF);
    }
  });
  return stitch(P, N, U, n, 2, true);
}

/** A slotted screw head: two bevelled halves either side of the slot, and the slot's floor (as the Portugieser's). */
function screw(r, z0, z1, deg, at) {
  const slot = r * 0.17, a0 = Math.asin(slot / r);
  const half = arc(0, 0, r, a0, Math.PI - a0, 14);
  const place = { rz: deg * DEG, t: [at[0], at[1], 0] };
  const head = join([bevelPlate(half, z0, z1, 0.05), xform(bevelPlate(half, z0, z1, 0.05), { rz: Math.PI })]);
  const floor = new THREE.CircleGeometry(r * 0.97, 24);
  floor.translate(0, 0, z1 - 0.16);
  return { head: xform(head, place), floor: xform(loose(floor), place) };
}

// ------------------------------------------------------------------------------------------- the plate's face

// Radii of the rows. The margin's rows are shared by the stretches between the ears and by the sides of each ear's patch.
const R_CUT = PLATE_R - 1.15;   // inside this the face is one plain ring; outside it the ears break the circle
const RS = [1.15, 0.9, 0.65, 0.5, 0.4, 0.3, 0.22, 0.16, 0.11, 0.07, 0.04, 0.015, 0].map(d => PLATE_R - d);
function ringRows() {
  const g = D.backGlassR, rows = [g, g + 0.12, g + 0.25, g + 0.38, CHAMFER_R - 0.05, CHAMFER_R, CHAMFER_R + 0.05, CHAMFER_R + 0.15];
  for (let r = CHAMFER_R + 0.35; r < R_CUT - 0.2; r += 0.25) rows.push(r);
  rows.push(R_CUT);
  return rows;
}

/** One ear's patch: the points round its boundary, and for each the rows from the counterbore out to it. */
function earPatch(deg, warn) {
  const c = pol(D.backScrewR, deg);
  const o = [Math.sin(deg * DEG), Math.cos(deg * DEG)], t = [Math.cos(deg * DEG), -Math.sin(deg * DEG)];
  const edge = [];   // { p, slant }: slant < 1 where the patch's ray meets the plate's outline at a slant
  for (let a = deg + EAR_WIN; a >= deg - EAR_WIN; a--) edge.push({ p: pol(R_CUT, a), slant: 1 });
  for (let j = 1; j < RS.length; j++) edge.push({ p: pol(RS[j], deg - EAR_WIN), slant: 1 });
  // the outline, from the corner at deg - EAR_WIN round the ear to the corner at deg + EAR_WIN, by its bearing from the screw
  const bearing = p => Math.atan2((p[0] - c[0]) * t[0] + (p[1] - c[1]) * t[1], (p[0] - c[0]) * o[0] + (p[1] - c[1]) * o[1]);
  const b0 = bearing(pol(PLATE_R, deg - EAR_WIN)), b1 = bearing(pol(PLATE_R, deg + EAR_WIN));
  const outline = [pol(PLATE_R, deg - EAR_WIN)];
  const N_OUT = 84, g2 = [0, 0];
  for (let i = 1; i < N_OUT; i++) {
    const b = b0 + (b1 - b0) * (i / N_OUT), dx = o[0] * Math.cos(b) + t[0] * Math.sin(b), dy = o[1] * Math.cos(b) + t[1] * Math.sin(b);
    let lo = EAR_R * 0.5, hi = lo;
    while (hi < 6 && sd(c[0] + dx * hi, c[1] + dy * hi) < 0) { lo = hi; hi += 0.02; }
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (sd(c[0] + dx * m, c[1] + dy * m) < 0) lo = m; else hi = m; }
    const p = [c[0] + dx * lo, c[1] + dy * lo];
    sdGrad(p[0], p[1], g2);
    edge.push({ p, slant: Math.max(0.4, g2[0] * dx + g2[1] * dy) });
    outline.push(p);
  }
  outline.push(pol(PLATE_R, deg + EAR_WIN));
  for (let j = RS.length - 1; j >= 1; j--) edge.push({ p: pol(RS[j], deg + EAR_WIN), slant: 1 });

  // every boundary point must be seen from the screw in turn, or the patch folds over itself
  let turn = 0;
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i].p, b = edge[(i + 1) % edge.length].p;
    turn += Math.sign((a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]));
  }
  if (Math.abs(turn) !== edge.length) warn(`back: the ear at ${deg} degrees folds over itself (${edge.length - Math.abs(turn)} of ${edge.length} steps turn back)`);

  const IN = [0, BORE_CH / 2, BORE_CH, BORE_CH + 0.04], MID = 6, OUT = [0.32, 0.22, 0.16, 0.11, 0.07, 0.04, 0.015, 0];
  const nj = IN.length + MID + OUT.length;
  const geo = sheet(edge.length, nj, (i, j) => {
    const e = edge[i], vx = e.p[0] - c[0], vy = e.p[1] - c[1], reach = Math.hypot(vx, vy);
    const a = BORE_R + IN[IN.length - 1], b = Math.max(a, reach - OUT[0] / e.slant);
    let q;
    if (j < IN.length) q = BORE_R + IN[j];
    else if (j < IN.length + MID) q = a + (b - a) * ((j - IN.length + 1) / (MID + 1));
    else q = Math.max(a, reach - OUT[j - IN.length - MID] / e.slant);
    if (j === nj - 1) return e.p;   // the boundary itself, to the last bit, so that neighbouring sheets share it
    return [c[0] + vx * q / reach, c[1] + vy * q / reach];
  }, true);
  return { geo, outline, c };
}

function buildFace(report) {
  const warn = line => report.warnings.push(line);
  const parts = [], rim = [];
  const RM = ringRows();
  parts.push(sheet(360, RM.length, (i, j) => pol(RM[j], i), true));
  const ears = SCREW_DEG.map(deg => earPatch(deg, warn));
  SCREW_DEG.forEach((deg, k) => {
    const a0 = deg + EAR_WIN, a1 = SCREW_DEG[(k + 1) % 4] - EAR_WIN + (k === 3 ? 360 : 0);
    parts.push(ears[k].geo);
    parts.push(sheet(a1 - a0 + 1, RS.length, (i, j) => pol(RS[j], a0 + i)));
    rim.push(...ears[k].outline);
    for (let a = a0 + 1; a < a1; a++) rim.push(pol(PLATE_R, a));
  });
  const edge = wall(rim, -OVERLAP, H_RIM - EDGE_DROP, sdGrad);
  return { face: join(parts), edge, ears, rim };
}

// ------------------------------------------------------------------------------------------- the engraving

/** The engraving's ink on a canvas in millimetres about the plate's centre (y up), in one fill style. */
function paint(size, fieldStyle, inkStyle, blur) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = soft(c.getContext('2d', { willReadFrequently: true }));   // drawn on the CPU: a GPU canvas came back blank here before
  x.fillStyle = fieldStyle;
  x.fillRect(0, 0, size, size);
  const k = size / (2 * TEX_HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  x.filter = `blur(${blur}px)`;
  x.fillStyle = inkStyle;
  for (const [str, a0, a1] of PHRASES) {
    arcLetters(x, str, TEXT_R, (a0 + a1) / 2 + PICTURE_TURN, TEXT_CAP, { weight: TEXT_WEIGHT, fit: (a1 - a0) * DEG * TEXT_R });
  }
  for (const a of DOTS) {
    const p = pol(TEXT_R, a + PICTURE_TURN);
    x.beginPath(); x.arc(p[0], p[1], DOT_R, 0, Math.PI * 2); x.fill();
  }
  return c;
}

/**
 * Two canvases laid flat over the plate. One is plain data: red is height (white = the surface, black = sunk), green
 * is roughness and blue is metalness. The other is colour: white, with the letters grey. The letters come out as
 * shallow frosted grey in mirror-polished steel whose own figures (roughness, colour) are untouched outside them.
 */
function engraving(M) {
  const field = Math.max(1, Math.round(M.polished.roughness * 255));
  const data = new THREE.CanvasTexture(paint(TEX_SIZE, `rgb(255,${field},255)`, `rgb(0,${INK_ROUGH},${INK_METAL})`, 2.5));
  data.colorSpace = THREE.NoColorSpace;
  const colour = new THREE.CanvasTexture(paint(TEX_SIZE, '#ffffff', INK_GREY, 0.6));
  colour.colorSpace = THREE.SRGBColorSpace;
  data.anisotropy = colour.anisotropy = M.maxAniso || 8;
  const steel = M.polished.clone();
  steel.name = 'back plate steel';
  steel.userData = { ...steel.userData, sparkle: { room: 'sharp', strength: 1 } };    // its polish is in a map: the display case, which goes by the roughness figure, took it for a matt part and gave it the blurred room, in which it looked brushed
  steel.map = colour;
  steel.roughnessMap = data; steel.roughness = M.polished.roughness / (field / 255);
  steel.metalnessMap = data;
  steel.bumpMap = data; steel.bumpScale = ENGRAVE_DEPTH;
  return { textures: [data, colour], steel };
}

// ------------------------------------------------------------------------------------------- the part

export async function buildBack({ M, report }) {
  const group = new THREE.Group();
  await document.fonts.load(`${TEXT_WEIGHT} 40px Jost`);
  if (!document.fonts.check(`${TEXT_WEIGHT} 40px Jost`)) report.warnings.push('back: Jost is not loaded, the engraving fell back to another face');

  // the plate: its face (with the engraving) and its upright edge, which runs up into the mid-case
  const { face: faceGeo, edge, ears, rim } = buildFace(report);
  const { textures, steel } = engraving(M);
  group.add(mesh(faceGeo, steel, 'back plate'));
  group.add(mesh(edge, M.polished, 'back plate edge'));

  // the screws, each in its counterbore
  const floorH = H_RIM - BORE_DEPTH, headH = H_RIM - HEAD_SUNK;
  const heads = [], darks = [];
  SCREW_DEG.forEach((deg, k) => {
    const c = SCREWS[k], s = screw(HEAD_R, floorH, headH, 90 - SLOTS[k], c);
    heads.push(s.head); darks.push(s.floor);
    darks.push(xform(band(BORE_R, H_RIM - BORE_CH_DROP, BORE_R, floorH, 40, [-1, 0]), { t: [c[0], c[1], 0] }));
    darks.push(xform(band(BORE_R, floorH, 0.02, floorH, 40, [0, 1]), { t: [c[0], c[1], 0] }));
  });
  group.add(mesh(join(heads), M.polished, 'back screws'));
  group.add(mesh(join(darks), M.dark, 'back screw bores'));

  // the window: the sapphire, and behind it the plate's inner wall and a dark ledge out from under the movement's edge
  const pane = M.crystal.clone();
  pane.name = 'back crystal';
  pane.specularIntensity = M.crystal.specularIntensity * 0.3;   // a display back: the movement must read through it
  const glass = mesh(new THREE.CircleGeometry(D.backGlassR, 144), pane, 'back crystal');
  glass.position.z = GLASS_H;
  glass.renderOrder = 20;
  group.add(glass);
  // The wall is the back's own steel, turned: past the glass's edge, a narrow seat the glass rests on, and down to the movement.
  const seat = GLASS_H - D.backGlassThick, turnedSteel = new THREE.MeshPhysicalMaterial({ color: 0xa4a6aa, metalness: 1, roughness: 0.34 });
  turnedSteel.name = 'back window wall';
  const wall = mesh(join([
    band(D.backGlassR, H_FLAT - CHAMFER_DROP, D.backGlassR, seat, 180, [-1, 0]),
    band(D.backGlassR, seat, WALL_R + 0.03, seat, 180, [0, 1]),
    band(WALL_R + 0.03, seat, WALL_R, seat - 0.03, 180, [-Math.SQRT1_2, Math.SQRT1_2]),
    band(WALL_R, seat - 0.03, WALL_R, LEDGE_H, 180, [-1, 0]),
  ]), turnedSteel, 'back window wall');
  group.add(wall);
  group.add(mesh(band(D.backGlassR + 0.2, LEDGE_H, LEDGE_IN, LEDGE_H, 180, [0, 1]), M.dark, 'back window ledge'));

  // ---- checks
  const warn = line => report.warnings.push(line);
  if (!(PLATE_R < D.caseFootR)) warn('back: the plate is wider than the foot of the case flank');
  if (!(-D.rotorZ <= GLASS_H - D.backGlassThick - 0.4 + 1e-9)) warn('back: the rotor is under 0.4 mm from the glass');
  if (!(LEDGE_IN <= D.movementR - 0.2 && LEDGE_H < -D.ringZ)) warn('back: the ledge does not reach under the movement\'s edge');
  if (!(TEXT_R - TEXT_CAP / 2 > CHAMFER_R + 0.3 && TEXT_R + TEXT_CAP / 2 < PLATE_R - 0.5)) warn('back: the engraving runs off the plate');
  if (!(DOME_OUT > DOME_IN)) warn('back: the plate\'s curve is hollow');
  if (!(EAR_R > BORE_R + 0.4)) warn('back: the ear leaves no steel round its screw');
  let earOut = 0, earLow = Infinity, earHigh = Infinity;
  for (const e of ears) {
    for (const p of e.outline) {
      if (Math.hypot(p[0], p[1]) < D.caseFootR) continue;   // only where the ear is out from under the case
      const ax = Math.abs(p[0]), ay = Math.abs(p[1]);
      if (!(ax > D.lugGap / 2 && ax < lugOuterX(ay) - 0.2)) earOut++;
      earLow = Math.min(earLow, lugUnder(ay) + H_RIM);    // the ear's face below the lug's underside
      earHigh = Math.min(earHigh, OVERLAP - lugUnder(ay)); // the ear's edge wall up into the lug
    }
  }
  if (earOut) warn(`back: ${earOut} points of the ears' outline are not under a lug root`);
  if (!(earLow >= 0.2)) warn('back: an ear does not stand 0.2 mm below the lug\'s underside');
  if (!(earHigh >= 0.2)) warn('back: an ear\'s edge does not run 0.2 mm up into the lug');
  // The engraving must read clockwise from behind. The group is turned half a turn about Y and the back camera looks
  // along +Z, so its right is the group's +x; the canvas must therefore run u with +x and v with +y, unflipped.
  {
    const pos = faceGeo.attributes.position, uv = faceGeo.attributes.uv;
    let a = 0, b = 0;
    for (let i = 1; i < pos.count; i++) { if (pos.getX(i) > pos.getX(a)) a = i; if (pos.getX(i) < pos.getX(b)) b = i; }
    let cTop = 0, cBot = 0;
    for (let i = 1; i < pos.count; i++) { if (pos.getY(i) > pos.getY(cTop)) cTop = i; if (pos.getY(i) < pos.getY(cBot)) cBot = i; }
    if (!(uv.getX(a) > uv.getX(b) && uv.getY(cTop) > uv.getY(cBot) && textures.every(t => t.flipY))) warn('back: the engraving would read mirrored');
  }

  group.rotation.y = Math.PI;   // facing the back
  let count = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  report.back = {
    triangles: Math.round(count),
    plateR: +PLATE_R.toFixed(2), earReach: +(D.backScrewR + EAR_R).toFixed(2),
    textR: TEXT_R, textCap: TEXT_CAP, pictureTurn: PICTURE_TURN,
    earBelowLug: +earLow.toFixed(2), rimPoints: rim.length,
  };
  return { group, wall, dispose() { for (const t of textures) t.dispose(); steel.dispose(); pane.dispose(); turnedSteel.dispose(); } };
}
