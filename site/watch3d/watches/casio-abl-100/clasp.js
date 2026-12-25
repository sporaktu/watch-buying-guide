// The clasp, closed: a steel slider that sits on the long half, the cover with CASIO folded down over it, the short half's base to which the cover is hinged, and what
// is left of the long half: the links inside the clasp and the tail on the wrist side. Everything stands on solveBand(), so it follows the loop.
//
// Read on Horlogeband's picture of the part from both faces, 8.93 px a mm (hb1: outside, hb2: wrist side), y along the band from the middle, towards 12.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { casio } from '../casio-a1000d/logo.js';
import { BAND, columnsAt, solveBand } from './band.js';
import { addPiece, metals, slot } from './bracelet.js';
import { clean, RAD, raised, roundCorners, sheet, steel, track, words } from './bracelet-shapes.js';

const C = {
  half: 7.55,                      // the cover's half width
  sheet: 0.55,                     // [E]
  // NOT IN DIMS: [R] hb1. The cover's plain edge lies 115.5 px from the lip and its tongue's end 133.5, so the pin between them is at 5.97, not at BAND.hinge (6.40)
  edge: 4.93, pin: 5.97, pinR: 0.98,
  tongue: 3.4, lug: [3.5, 5.55],   // NOT IN DIMS: [R] hb1: the lugs are 18 px wide, from 31 to 49.5 px off the middle
  curve: [3.7, 1.7],               // [R] over how much of its length the cover bends down to the lip (33 px); [E] how far
  word: [11.4, 2.65], wordAt: 0.53, high: 0.22,   // [R] CASIO, and how far its middle lies beyond the beginning of the curve; [E] how far it stands out
  base: { half: 7.5, sheet: 0.5, side: 9.5, top: 5.41, recess: 7.42, recessX: 5.75 },   // [R] hb1; side: [E], the picture has 9.2 at the outside rising to 9.55 at the fingers
  slider: { x: 8.0, sheet: 0.35, y: [-9.0, 7.1], up: 2.7 },        // [R] hb1, hb2; up: [E] how far it reaches outwards from the long half's pins
  plate: { half: 7.7, y: [-6.5, 4.15], sheet: 0.36, air: 0.04 },   // [R] hb2
  slot: { x: 6.4, y: -4.5, w: 1.35, h: 0.62, deep: 0.2 },          // [R] hb2
  steel: { text: 'STAINLESS STEEL', y: -0.5, cap: 1.2, wide: 12.1 }, china: { text: 'CHINA', y: 1.42, cap: 1.2, wide: 4.25 },   // [R] hb2
};

export async function buildClasp({ F, B } = {}) {
  const S = steel(), L = steel(), R = solveBand(), T = BAND.thicknessUp, group = new THREE.Group();
  const out = R.seamShort - T, mid = R.seamLong;      // the outer face of the short half's links, level with the cover; the long half's pins
  for (const p of R.long.pieces) if (p.inClasp) addPiece(S, p, true);
  cover(S, out);
  base(S, out);
  slider(L, mid);
  // no daylight under the cover: the slider's own block stands there
  S.dark(-7.4, 7.4, -4.6, 4.8, out + C.sheet + 0.1, mid - T - 0.05);
  group.add(S.meshes(metals(B, F)), L.meshes(B ? { brushed: B.slider.bandAO, edge: B.slider.edgeAO, fold: B.slider.fold } : null));
  return { group };
}

/** The cover. Its path runs from the hinge to the lip: seen from outside, with the lip up, x still grows to the right. */
function cover(S, out) {
  const [run, drop] = C.curve, a = 2 * Math.atan(drop / run), r = run / Math.sin(a), roll = 150 * RAD, R = C.pinR, h0 = Math.PI + roll;
  const path = track(C.pin - R * Math.sin(h0), out + R + R * Math.cos(h0), h0, [[R * roll, -roll], [C.pin - BAND.lip - run, 0], [r * a, -a]]);
  const at0 = path.starts[1], bend = path.starts[2], end = path.length, edge = at0 + C.pin - C.edge, w = C.half, t = C.tongue;
  sheet(S, { outline: roundCorners([[-t, 0], [t, 0], [t, edge, 0.3, 5], [w, edge, 0.3, 5], [w, end, 0.25, 5], [-w, end, 0.25, 5], [-w, edge, 0.3, 5], [-t, edge, 0.3, 5]]), path, t: C.sheet, r: 0.24, cuts: path.cuts(0.07), lean: 0.05, uv: [2, 3] });
  const { letters } = casio(C.word[1], { fit: C.word[0], steps: 4 });
  raised(S, letters.map(l => ({ outline: clean(l.outline), holes: l.holes.map(clean) })), { path, high: C.high, slope: 0.14, cuts: path.cuts(0.07), uv: [2, 3], shift: [0, bend + C.wordAt] });
}

/** The short half's base: a folded sheet with three fingers round the last pin, on a body that shows from the side, and the two lugs of the hinge. */
function base(S, out) {
  const b = C.base, c = columnsAt(), under = BAND.thicknessUp + BAND.thicknessDown, tip = BAND.head + (BAND.pitch * 2 - BAND.gap) / 2 - BAND.pitch / 2, r1 = 0.58, r2 = BAND.endLow;
  const y0 = 10.0, path = track(y0, out + under, 2 * Math.PI, [[tip - r2 - y0, 0], [r2 * Math.PI / 2, -Math.PI / 2], [under - r1 - r2, 0], [r1 * Math.PI / 2, -Math.PI / 2], [tip - r1 - b.top, 0]]);
  const flat = path.starts[4], s = (y) => flat + tip - r1 - y, B = s(BAND.baseEnd), w = b.half;
  const fingers = [0, 2, 4].flatMap(i => [[c[i][0], B, i === 0 ? 0 : 0.3, 4], [c[i][0], 0], [c[i][1], 0], [c[i][1], B, i === 4 ? 0 : 0.3, 4]]);
  const rest = (d) => [[w - d, s(b.top) - d, 0.25, 4], [b.recessX + d, s(b.top) - d, 0.2, 4], [b.recessX + d, s(b.recess) - d, 0.35, 4], [-b.recessX - d, s(b.recess) - d, 0.35, 4], [-b.recessX - d, s(b.top) - d, 0.2, 4], [-w + d, s(b.top) - d, 0.25, 4]];
  const slant = c[4][1] + 0.8;
  sheet(S, { outline: roundCorners([[-w, s(b.side), 0.1, 2], [-slant, s(b.side), 1.2, 5], ...fingers, [slant, s(b.side), 1.2, 5], [w, s(b.side), 0.1, 2], ...rest(0)]), path, t: b.sheet, r: 0.12, cuts: path.cuts(0.2), shade: (x, q, h) => (q < s(b.side) + 0.1 ? slot(h) : 1), top: (q) => (q < flat ? 'fold' : 'brushed'), lean: 0.05, uv: [9, 1] });
  // the body under it. Its line runs the same way, from the links to the hinge
  const low = track(tip - r1, out + b.sheet - 0.05, Math.PI, [[tip - r1 - b.top, 0]]), shift = (l) => l.map(([x, q, ...e]) => [x, q - flat, ...e]), k = 0.04;
  sheet(S, { outline: roundCorners(shift([[-w + k, s(b.side) + k, 0.1, 2], [w - k, s(b.side) + k, 0.1, 2], ...rest(k)])), path: low, t: under - b.sheet + 0.05, r: 0.08, top: 'fold', lean: 0.03 });
  // dark behind the gaps to the last links
  const z = out + 0.62, zz = out + 1.4, x = c[4][1];
  for (const i of [1, 3]) S.dark(c[i][0] + 0.1, c[i][1] - 0.1, 9.0, 10.25, z, zz);
  for (const d of [-1, 1]) S.dark(Math.min(d * (x + 0.15), d * (w - 0.2)), Math.max(d * (x + 0.15), d * (w - 0.2)), 9.0, 10.25, z, zz);
  for (let i = 0; i <= BAND.columns; i++) { const q = (i - BAND.columns / 2) * BAND.column; S.dark(q - 0.24, q + 0.24, 9.0, 11.6, z, zz); }
  // the lugs: round, on the hinge's pin
  const R = C.pinR - 0.02, [x0, x1] = C.lug, e = 0.12, side = [[0, x0], [R - e, x0], [R - e * 0.3, x0 + e * 0.3], [R, x0 + e], [R, x1 - e], [R - e * 0.3, x1 - e * 0.3], [R - e, x1], [0, x1]].map(([r, h]) => new THREE.Vector2(r, h));
  for (const d of [0, Math.PI]) S.add('edge', new THREE.LatheGeometry(side, 40).rotateZ(-Math.PI / 2), new THREE.Matrix4().makeTranslation(0, C.pin, out + C.pinR).multiply(new THREE.Matrix4().makeRotationY(d)));
  S.dark(-b.recessX - 0.2, b.recessX + 0.2, C.edge - 0.3, b.recess + 0.3, out + 1.25, out + 1.8);
}

/** The slider: a plate with round ends each side of the clasp, and the plate on the wrist side that joins them. */
function slider(L, mid) {
  const q = C.slider, p = C.plate, inner = BAND.thicknessDown + p.air + p.sheet, [y0, y1] = q.y;
  // u: x to the right as seen from that side, v: z from the long half's pins
  for (const d of [1, -1]) {
    const m = new THREE.Matrix4().set(0, 0, d, d * q.x, d, 0, 0, 0, 0, 1, 0, mid, 0, 0, 0, 1), [a, b] = d > 0 ? [y0, y1] : [-y1, -y0], v0 = -q.up, v1 = inner - 0.05;
    sheet(L, { outline: roundCorners([[a, v0, 1.75, 10], [b, v0, 1.75, 10], [b, v1, 1.1, 8], [a, v1, 1.1, 8]]), path: track(0, 0, 0, [[v1, 0]]), t: q.sheet, r: 0.1, across: true, back: 'edge', lean: 0.06, uv: [5, 2] }, m);
  }
  // drawn as one reads it, from the wrist side with 6 o'clock up
  const m = new THREE.Matrix4().makeTranslation(0, 0, mid + inner).multiply(new THREE.Matrix4().makeRotationZ(Math.PI)), s0 = -p.y[1], s1 = -p.y[0];
  const at = (l, y) => l.map(([x, s]) => [x, s - y]), text = [C.steel, C.china].flatMap(w => words(w.text, w.cap, w.wide).map(l => ({ outline: at(l.outline, w.y), holes: l.holes.map(h => at(h, w.y)) })));
  const k = C.slot, slots = [-1, 1].map(d => ({ deep: k.deep, dark: true, holes: [], outline: roundCorners([[d * k.x - k.w / 2, -k.y - k.h / 2, 0.08, 3], [d * k.x + k.w / 2, -k.y - k.h / 2, 0.08, 3], [d * k.x + k.w / 2, -k.y + k.h / 2, 0.08, 3], [d * k.x - k.w / 2, -k.y + k.h / 2, 0.08, 3]]) }));
  sheet(L, { outline: roundCorners([[-p.half, s0, 0.15, 3], [p.half, s0, 0.15, 3], [p.half, s1, 0.15, 3], [-p.half, s1, 0.15, 3]]), path: track(0, 0, 0, [[1, 0]]), cuts: [], t: p.sheet, r: 0.1, press: [...text, ...slots], deep: 0.07, slope: 0.03, across: true, back: 'fold', lean: 0.05, uv: [0.37 * BRUSH_TILE, 1] }, m);
}
