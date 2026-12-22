// The bracelet: eight flat links on each half and the pairs of studs that join them, from the studs in the lugs to those
// in the clasp's blocks. Figures: band.js. Shapes: links.js. Runs in node (tools/watch3d-loopcheck.mjs).
//
// A trick, stated: a stud is stiff on the real watch and stands a little proud where the band bends (0.25 mm at these
// bends). Here it bows to lie flush with the two links it joins, so that the draped band reads as one smooth sheet.
import * as THREE from '../../vendor/three.module.js';
import { polyGap } from '../../kit/link.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { BAND, bandWidth, bandThick, bandBevel, studWidth, studApart, solveBand } from './band.js';
import { engraving } from './engraving.js';
import { Pieces, bare, darkBox, laid, lerp, meshes, plate, plateProfile, rod, stud } from './links.js';

export const BRACELET = BAND;

// What band.js does not hold. [R] press/steel-bracelet-side-monochrome-1.jpg unless another picture is named.
export const LINK = {
  roundLug: 0.55, roundFar: 0.35, roundIn: 0.6, // [R] radii of a link's cross edges
  side: 0.05,          // [R] air each side of a stud, ap/steel-front-ap-hires-2.jpg
  studEase: 0.05,      // [E]
  lugTop: 3.55, lugMid: 3.57, // [R] reach of the first stud into the lug, from the pin: 3.14 past the lug's upper edge, 0.25 short of its notch
  pinIn: 1.25, pinR: 0.45,   // [R] a slotted pin: from the link's end, and its radius
  pinned: [2, 1],      // [R] links with slotted pins, counted from the clasp: on the 12 o'clock half, on the other
  rod: 0.5, floor: 0.2, // [E] the dark rod in a slit, and half the thickness of the dark floor in a notch
};
/**
 * "1240", cut in the wrist face of the first link of the 6 o'clock half, tops towards the lug. [R] half, place, size and
 * strokes: press/gold-back-monochrome-1.jpg, 22.4 pixels to the mm from the studs' spacing. [E] that the steel watch has
 * the same: it is read on the gold one only. w the tool's width, x off the band's middle, in from the wrist face's edge.
 */
const NUMBER = {
  w: 0.12, x: 0.16, in: 0.66,
  paths: [
    [[-1.65, 0.29], [-1.36, 0.49], [-1.34, -0.45]],
    [[-0.91, 0.25], [-0.86, 0.39], [-0.71, 0.45], [-0.51, 0.46], [-0.35, 0.39], [-0.29, 0.21], [-0.38, 0.02], [-0.88, -0.49], [-0.26, -0.46]],
    [[0.51, 0.47], [0.1, -0.26], [0.77, -0.21]], [[0.54, -0.03], [0.56, -0.49]],
    [[1.19, 0.43], [1.38, 0.46], [1.57, 0.39], [1.63, 0.26], [1.65, -0.35], [1.53, -0.47], [1.31, -0.47], [1.12, -0.4], [1.08, -0.26], [1.07, 0.31], [1.19, 0.43]],
  ],
};
const FOLLOW = 1, BOW = 0.8; // how far a stud bows towards its links (0 stiff, 1 flush), and how softly (mm)

/** The notches for the pair of studs at pin k, as plate() wants them. */
export const notchesAt = (k) => {
  const s = k * BAND.pitch, w = studWidth(s) + 2 * LINK.side;
  return [-1, 1].map(e => ({ x: e * studApart(s) / 2, w, depth: BAND.notch + BAND.slit / 2, arc: BAND.studArc }));
};

/** Dark floors for a plate's notches, low inside, so that no light comes through behind a stud's end. */
export function notchFloors(K, notches, from, dir) {
  for (const n of notches) {
    const y = [from, from + dir * (n.depth + 0.15)].sort((a, b) => a - b);
    darkBox(K, n.x - n.w / 2 - 0.1, n.x + n.w / 2 + 0.1, y[0], y[1], -LINK.floor, LINK.floor);
  }
}

/** Everything about the stud pair at pin k that both the drawing and the checks use. */
function studAt(L, k, thick = bandThick(k * BAND.pitch)) {
  const N = BAND.segments, before = k ? L.heading[k - 1] : -D.lugAngle, after = k < N ? L.heading[k] : L.headHeading;
  // the first stud sits in the lug and lies along it: at the mean its far end would stand 0.4 out of the lug
  const heading = k ? (before + after) / 2 : before, turn = FOLLOW * (after - before) / (k ? 2 : 1), m = Math.tan(turn);
  const bend = (y) => {
    if (!k && y < 0) return [0, 0];
    const q = Math.hypot(y, BOW);
    return [m * (q - BOW), m * y / q];
  };
  const end = [BAND.studHalfTop, BAND.studHalfMid];
  return { heading, bend, h: thick / 2, endA: k ? end : [LINK.lugTop, LINK.lugMid], endB: end };
}

/** Link k's plate, for the 12 o'clock half (1) or the other (-1). */
function linkAt(k, half) {
  const p = BAND.pitch, s = k * p, wA = bandWidth(s) / 2, wB = bandWidth(s + p) / 2;
  const tA = bandThick(s) / 2, tB = bandThick(s + p) / 2, h = (tA + tB) / 2;
  // On the photograph a pin sits at the clasp end of a link on the 12 o'clock half and at the lug end on the other.
  const pin = { y: half > 0 ? p - BAND.slit / 2 - LINK.pinIn : BAND.slit / 2 + LINK.pinIn, r: LINK.pinR, slot: 0.5 + 1.9 * k };
  return {
    yA: BAND.slit / 2, yB: p - BAND.slit / 2, h, rA: LINK.roundLug, rB: LINK.roundFar, ri: LINK.roundIn,
    half: (y) => lerp(wA, wB, y / p), bevel: bandBevel(s + p / 2), drop: BAND.bevelDrop, length: p, s,
    notchA: notchesAt(k), notchB: notchesAt(k + 1), pins: k >= BAND.segments - LINK.pinned[half > 0 ? 0 : 1] ? [pin] : [],
    warp: (x, y, z) => z * lerp(tA, tB, y / p) / h,
  };
}

/** The checks of the bracelet's own shapes, on the placed side profiles. Returns { failures, gap, studGap, band }. */
function checkLinks(L, profs) {
  const failures = [], polys = profs.map((p, k) => placeLink(L, k, bare(p).map(([y, z]) => [y, linkAt(k, 1).warp(0, y, z)])));
  let gap = Infinity, studGap = Infinity;
  for (let k = 1; k < polys.length; k++) {
    const g = polyGap(polys[k - 1], polys[k]);
    gap = Math.min(gap, g);
    if (g < 0.05) failures.push(`links ${k} and ${k + 1} are ${g.toFixed(3)} apart`);
  }
  // the first link against the lug's end, a straight line from its upper to its lower edge
  const e = [D.lugHeelY - D.lugEndY, D.lugHeelZ - D.lugEndZ], l = Math.hypot(...e);
  const lug = Math.min(...polys[0].map(([y, z]) => (-(y - D.lugEndY) * e[1] + (z - D.lugEndZ) * e[0]) / l));
  if (lug < 0.01) failures.push(`the first link is ${lug.toFixed(3)} from the lug`);
  // every stud's ends against the ends of the notches they stand in
  for (let k = 0; k <= BAND.segments; k++) {
    const S = studAt(L, k), sides = [];
    if (k) sides.push([L.heading[k - 1], -1, S.endA]);
    if (k < BAND.segments) sides.push([L.heading[k], 1, S.endB]); else sides.push([L.headHeading, 1, S.endB]);
    for (const [heading, d, end] of sides) {
      for (let i = -10; i <= 10; i++) {
        const z0 = S.h * i / 10, y = d * lerp(end[1], end[0], (i / 10) ** 2), z = z0 + S.bend(y)[0], t = S.heading - heading;
        const g = BAND.notch + BAND.slit / 2 - d * (y * Math.cos(t) - z * Math.sin(t));
        studGap = Math.min(studGap, g);
        if (g < 0.1) { failures.push(`the stud at pin ${k} is ${g.toFixed(3)} from its notch's end`); break; }
      }
    }
  }
  // How smooth the whole is: links and studs together, against the smooth line through the pins. The band thins from 2.5
  // to 2.05 on purpose, and the check would count that as waviness, so it is run at one thickness all along.
  const even = BAND.thickLug, flat = profs.map((p, k) => placeLink(L, k, bare(plateProfile({ ...linkAt(k, 1), h: even / 2 }))));
  const studs = Array.from({ length: BAND.segments + 1 }, (_, k) => {
    const S = studAt(L, k, even), n = 12, run = d => Array.from({ length: n + 1 }, (_, i) => { const y = d * lerp(-S.endA[0], S.endB[0], i / n); return [d > 0 ? y : lerp(S.endB[0], -S.endA[0], i / n), d]; });
    const pts = [...run(-1), ...run(1)].map(([y, d]) => [y, d * S.h + S.bend(y)[0]]);
    const c = Math.cos(S.heading), s = Math.sin(S.heading), o = L.pins[k];
    return pts.map(([y, z]) => [o[0] + y * c - z * s, o[1] + y * s + z * c]);
  });
  const band = checkBand(L, { outer: flat, centre: [...flat, ...studs], thickness: even, turn0: L.heading[0] + D.lugAngle });
  failures.push(...band.failures);
  return { failures, gap, lug, studGap, band };
}

/** The number on its link: the engraving looks along +Z, so it is turned over about X to face the wrist, then laid. */
function numberOn(L, group, gold) {
  const e = engraving(NUMBER, gold ? 0x5a4322 : 0x3b3c3f), link = new THREE.Group(), half = new THREE.Group();
  const y = BAND.slit / 2 + LINK.roundIn + NUMBER.in, h = lerp(bandThick(0), bandThick(BAND.pitch), y / BAND.pitch) / 2;
  e.mesh.rotation.x = Math.PI; e.mesh.position.set(NUMBER.x, y, -h - 0.012); e.mesh.name = 'band6-number';
  link.rotation.x = L.heading[0]; link.position.set(0, ...L.pins[0]); link.add(e.mesh);
  half.rotation.z = Math.PI; half.add(link); group.add(half);
  return e;
}

export function buildBracelet({ M = {}, F, report } = {}) {
  F = F || {};
  const { L, failures, summary } = solveBand(), N = BAND.segments, group = new THREE.Group(), profs = [];
  const mats = { brushed: F.brushed, polished: F.polishedAO, dark: M.dark };
  for (const half of [1, -1]) {
    const K = new Pieces(), r = rng(half > 0 ? 16202 : 7121);
    for (let k = 0; k < N; k++) {
      const o = linkAt(k, half);
      K.at = laid(L.heading[k], L.pins[k], half);
      K.warp = o.warp;
      const prof = plate(K, { ...o, off: 9 * r() });
      if (half > 0) profs.push(prof);
      K.warp = null;
      notchFloors(K, o.notchA, 0, 1);
      notchFloors(K, o.notchB, BAND.pitch, -1);
    }
    for (let k = 0; k <= N; k++) {
      const s = k * BAND.pitch, S = studAt(L, k), x = bandWidth(s) / 2 - 0.25;
      K.at = laid(S.heading, L.pins[k], half);
      rod(K, 'dark', -x, x, 0, 0, LINK.rod);
      if (!k) for (const e of [-1, 1]) { // and the floor of the lug's notches
        const c = e * studApart(s) / 2, w = studWidth(s) / 2 + 0.05;
        darkBox(K, c - w, c + w, -3.78, 0, -LINK.floor, LINK.floor);
      }
      for (const e of [-1, 1]) stud(K, { ...S, x: e * studApart(s) / 2, w: studWidth(s), arc: BAND.studArc, s, off: 9 * r(), ease: LINK.studEase });
    }
    meshes(group, K, mats, half > 0 ? 'band12' : 'band6');
  }
  const number = F.brushed ? numberOn(L, group, F.metal === 'gold') : null; // node's checks have no materials
  const own = checkLinks(L, profs);
  failures.push(...own.failures);
  if (report) {
    report.bracelet = { ...summary, gap: own.gap, lugGap: own.lug, studGap: own.studGap, band: own.band };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  return { group, dispose() { if (number) number.dispose(); } };
}
