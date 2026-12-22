// The closed steel back: the polished ring under the case, the dark gap, and the back itself with its brushed band, bevel, slope and
// the plate that carries the lettering, all of it brushed round and round (BACK, UNDER). Built facing +Z in a group turned half a turn
// about Y, so BACK's (right, up) is (x, y) here; heights are positive towards the wearer: h = -z.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { WORDMARK, YEAR, arcLines, swissMark } from './letters.js';
import { grooves, sunk } from './engrave.js';
import { satinSteel } from './case.js';

const PI = Math.PI, DEG = PI / 180, range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// NOT IN DIMS. PROFILE's outline on the right was fitted with a turned body seen from 133 mm (0.5 px off on average): the band is 18.33 in
// radius, not 18.05, runs down to h 2.50, a first bevel takes it to (17.75, 2.89) and the slope to (15.8, 3.2). BACK agrees: seen from
// behind, the back hides the gap entirely, and the dark line at 17.75 is the crease between bevel and slope, not the gap.
const BAND_R = 18.33, BAND_H = 2.46, CREASE_R = 17.75, CREASE_H = 2.88, STEP_R = 15.88, STEP_H = 3.18, FACE = -D.backZ;
const CHORD = 18.8;          // NOT IN DIMS: BACK, UNDER: between the lugs the ring is cut off straight at this |y|, under the slot
const SLOT = 5.96;

/** The ring's polished cone, cut straight between the lugs, and the two little walls of the cut. */
function ring(out) {
  const r0 = D.ringR1, h = (r) => -D.ringZ0 + (D.ringR - r) * (D.ringZ0 - D.ringZ1) / (D.ringR - r0), segs = 720;
  const edge = (a) => { const s = Math.abs(Math.sin(a)); return Math.abs(Math.cos(a)) * D.ringR < SLOT ? Math.min(D.ringR, CHORD / s) : D.ringR; };
  out.polished.push(gridGeo(3, segs, (i, j, o) => { const a = 2 * PI * j / segs, r = r0 + (edge(a) - r0) * i / 2; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = h(r); }, (i, j, o) => { o[0] = j / segs * 13; o[1] = i / 9; }, { closedJ: true }),
    lathe([[[r0, h(r0)], [r0 - 0.03, h(r0) - 0.005], [r0 - 0.06, h(r0) - 0.05]]], { segs: 240 }));      // the bright line along its inner edge
  out.dark.push(lathe([[[r0 - 0.06, h(r0) - 0.05], [r0 - 0.06, -0.25]]], { segs: 240 }));
  const half = Math.sqrt(D.ringR ** 2 - CHORD ** 2), a = Math.acos(half / D.ringR);
  for (const mid of [0, PI]) out.dark.push(lathe([[[D.ringR, -0.28], [D.ringR, h(D.ringR)]]], { segs: 120, phi0: mid - a, phiLen: 2 * a }));   // its outer wall, but not across the cut
  for (const s of [1, -1]) out.satin.push(gridGeo(25, 2, (i, j, o) => { const x = -half + 2 * half * i / 24; o[0] = x; o[1] = s * CHORD; o[2] = j ? h(Math.hypot(x, CHORD)) : -0.31; }, (i, j, o) => { o[0] = i / 24; o[1] = j / 9; }, { flip: s > 0 }));
}

/** The back: every run is a face of its own, so the creases between them stay crisp. */
function body(out) {
  const turn = (runs, segs = 288) => lathe(runs, { segs });
  const r = 0.09, arc = range(0, PI / 2 - Math.atan2(CREASE_H - BAND_H, BAND_R - CREASE_R), 5).map(a => [BAND_R - r + r * Math.cos(a), BAND_H + r * Math.sin(a)]);
  out.brushed.push(turn([[[17.95, -D.backBandZ0], [BAND_R, -D.backBandZ0]], [[BAND_R, -D.backBandZ0], [BAND_R, 1.9], ...arc, [CREASE_R, CREASE_H]],
    [[CREASE_R - 0.06, CREASE_H], ...range(CREASE_R - 0.06, STEP_R, 4).slice(1).map(q => [q, CREASE_H + (STEP_H - CREASE_H) * (CREASE_R - q) / (CREASE_R - STEP_R)])]]));
  // the plate, brushed in circles right into the middle: its light is the bow tie BACK shows
  out.plate.push(turn([[...range(D.backPlateR - 0.18, 0.4, 24).map(q => [q, FACE]), [0.02, FACE]]]));
  out.polished.push(turn([[[STEP_R, STEP_H], [STEP_R - 0.03, FACE - 0.025], [D.backPlateR - 0.18, FACE]]]));   // the small step up to it catches the light
  out.floor.push(turn([[[CREASE_R, CREASE_H], [CREASE_R - 0.03, CREASE_H - 0.04], [CREASE_R - 0.06, CREASE_H]]]));   // the crease is a soft grey line, not a black one
  // the neck under the band is steel in shadow, not a black hole: PROFILE shows it dark grey
  out.shade.push(lathe([[[17.95, 0.2], [17.95, 1], [17.95, -D.backBandZ0]]], { segs: 192, shade: (r, z) => (z < 0.5 ? 0.02 : z < 1.2 ? 0.3 : 0.16) }));
  out.dark.push(turn([[[18.6, 0.2], [17.9, 0.2]]], 192));
}

// Where BACK's lettering stands: clock angles from 12 as the picture shows it, about the plate's own centre there, pixel (1498.5, 1501.8);
// the picture's middle is 2.7 px off it, up to 0.3 degrees. Tops outward reads clockwise, tops inward the other way.
const R0 = D.backTextR0, R1 = D.backTextR1, CUT = 0.095, H = CUT / 2;
const LINES = [
  ['STAINLESS STEEL', 20.1, 71.2], ['987 BLV 123', 115.4, 86.4], ['WATER-RESISTANT 10bar (100m /330ft)', 248.0, 138.15], ['T137410 A', 277.4, 255.3], ['SAPPHIRE CRYSTAL', 284.0, 341.8],
];
const DOTS = [[78.1, 14.14], [130.75, 14.2]], DOT_R = 0.26;
// NOT IN DIMS: measured again on BACK: TISSOT x -2.65 to 3.35, y 13.75 to 14.75; 1853 x -0.89 to 1.49, y 12.54 to 13.36. Both stand 0.3 to the right.
const NAME = { x0: -2.65, x1: 3.35, y0: 13.76, y1: 14.74 }, DATE = { x0: -0.89, x1: 1.49, y0: 12.54, y1: 13.36 };

/** Letters given in cap heights, fitted to a measured box. */
function fitted(letters, box) {
  const all = letters.flatMap(l => l.outline), xs = all.map(p => p[0]), a = Math.min(...xs), sx = (box.x1 - box.x0) / (Math.max(...xs) - a), put = (l) => l.map(([x, y]) => [box.x0 + (x - a) * sx, box.y0 + y * (box.y1 - box.y0)]);
  return letters.map(l => ({ outline: put(l.outline), holes: (l.holes || []).map(put) }));
}

function lettering(out) {
  const Z = FACE + 0.012, lines = LINES.flatMap(([text, from, to]) => {
    const e = H / 14.15 / DEG * Math.sign(to - from);           // the angles are the letters' outer edges; the centre lines start half a cut inside
    return arcLines(text, R1 - R0 - CUT, to > from ? R0 + H : R1 - H, from + e, to - e);
  });
  // the SM mark: 1.5 long and 0.7 high, lower and wider than the capitals
  const sm = swissMark(), mid = 125.65 * DEG;
  lines.push(...sm.map(s => s.map(([x, y]) => { const a = mid + x * 0.94 / 14.17, r = 13.87 + y * 0.6; return [r * Math.sin(a), r * Math.cos(a)]; })));
  out.cut.push(grooves(lines.slice(0, -2), Z, { width: CUT }));
  out.cut.push(grooves(lines.slice(-2), Z, { width: 0.125 }));
  const dots = DOTS.map(([a, r]) => ({ outline: range(0, 2 * PI, 28).slice(0, -1).map(t => [r * Math.sin(a * DEG) + DOT_R * Math.cos(t), r * Math.cos(a * DEG) + DOT_R * Math.sin(t)]) }));
  for (const [list, o] of [[fitted(WORDMARK, NAME), { wall: 0.062, round: 0.09 }], [fitted(YEAR, DATE), { wall: 0.045 }], [dots, { wall: 0.06 }]]) { const s = sunk(list, Z, o); out.cut.push(s.walls); out.floor.push(s.floor); }
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), turned = new THREE.Group(), out = { polished: [], brushed: [], plate: [], satin: [], shade: [], dark: [], cut: [], floor: [] };
  turned.rotation.y = PI; group.add(turned);
  ring(out); body(out); lettering(out);
  // a cut's walls are torn metal, not a mirror: one this narrow would break up into dashes round every curve
  const cut = F.cut.clone(), steel = satinSteel(M, { least: 0.24 });
  Object.assign(cut, { metalness: 0.9, roughness: 0.42 });
  // the ring takes the head's paler room: in the kit's it went black along half its length in the side, back and clasp views
  const mats = { polished: F.mirror, brushed: steel.plain, satin: M.satin, shade: steel.shaded, dark: F.gap, cut, floor: F.cut };
  out.brushed.push(...out.plate); delete out.plate;             // one material, one call
  let triangles = 0;
  for (const [k, list] of Object.entries(out)) {
    const m = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), mats[k]);
    m.name = { polished: 'back ring', brushed: 'back', satin: 'back ring cut', shade: 'back neck', dark: 'back gap', cut: 'back engraving', floor: 'back engraving floor' }[k];
    m.castShadow = m.receiveShadow = !['cut', 'floor'].includes(k);
    triangles += m.geometry.attributes.position.count / 3; turned.add(m);
  }
  report.back = { triangles, meshes: turned.children.length };
  if (!(triangles <= 110000)) report.warnings.push(`back: ${triangles} triangles, over 110000`);
  return { group, dispose: () => { cut.dispose(); steel.dispose(); } };
}
