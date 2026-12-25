// The case back: a titanium plate (black on some versions) held by six slotted screws. Its outer band slopes up on four sides to a flat
// field, all of it brushed from 12 to 6, with the engraving in the field's corners and a polished lip round the sapphire.
// Built as seen from behind, 12 up and the crown at the left, in a group turned half round: x is mirrored and heights are counted from the
// case towards the wrist.
// [R] caseback-titanium-h1837-timeandtidewatches-14 squared up (40 px/mm x 0.977), 049427WW00_back_106, caseback-engraving-beyondthedial-10, -11.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { screw } from '../../kit/finishes.js';
import { D, ringOf, BEZEL_Q } from './dims.js';
import { groove, line } from './engrave.js';

const LIP = [13.62, 13.12];         // [R] the polished lip round the glass, outer and inner radius
const HEAD = 0.78, SEAT = 0.86;     // [R] a screw's head and the hole it sits in, radii
const CAP = 0.85, PEN = 0.13;       // [R] the engraving's height and stroke
const TURNS = [68, 100, 38, 20, 122, 148];   // [R] how the six slots lie on Time+Tide's watch, degrees
// What is engraved, by version (models.js, `mark`): the upper left corner and the lower left one. Only what a photograph shows is cut. The
// serial number of the lower right corner is each watch's own: left blank.
//   sp741   SP1.741a and TITANIUM: SJX 2021, Time+Tide, Beyond the Dial        sp744   SP1.744 and TITANIUM: Quill & Pad 2022
//   fiber   TITANIUM BACK: Monochrome 2026 (its case number cannot be read)    ''      no picture of the words: plain
const WORDS = {
  sp741: [['SP1.741a', -10.26, 10.14, 45, 6.2], ['TITANIUM', -10.4, -10.1, 135, 6.0]],
  sp744: [['SP1.744', -10.26, 10.14, 45, 5.5], ['TITANIUM', -10.4, -10.1, 135, 6.0]],
  fiber: [['TITANIUM BACK', -10.4, -10.1, 135, 9.4]],
  '': [],
};

export function buildBack({ M, F, look }) {
  const group = new THREE.Group(), seen = new THREE.Group(), S = F.plates[look.plate]; seen.rotation.y = Math.PI; group.add(seen);
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; seen.add(o); return o; };
  const ring = ringOf(BEZEL_Q, 40), n = ring.length, edge = -D.plateZ, high = -D.backZ, foot = 0.3;
  const out = (i, d = 0) => { const p = ring[i % n]; return [p.x * D.plateX / D.bezX - d * p.nx, p.y * D.plateY / D.bezY - d * p.ny]; };
  const field = (i) => { const p = ring[i % n]; return [p.x * D.fieldX / D.bezX, p.y * D.fieldY / D.bezY]; };
  const round = (i, r) => { const [x, y] = field(i), l = Math.hypot(x, y); return [x * r / l, y * r / l]; };
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  /** A band round the plate from rows of points, outside to inside, its grain running from 12 to 6. */
  const band = (rows) => gridGeo(n, rows.length, (i, j, o) => { [o[0], o[1], o[2]] = rows[j](i); }, (i, j, o) => { const p = rows[j](i); o[0] = p[1] / BRUSH_TILE; o[1] = p[0] / BRUSH_TILE; }, { closedI: true });
  const C = 0.07;                    // [E] the plate's broken edge
  const slope = (t) => (i) => [...mix(out(i, C), field(i), t), edge + (high - edge) * t];
  const satin = [
    band([(i) => [...out(i), foot], (i) => [...out(i), edge - C]]),
    band([0, 0.25, 0.5, 0.75, 1].map(slope)),
    band([0, 1].map((t) => (i) => [...mix(field(i), round(i, LIP[0]), t), high])),
  ];
  add(merge(satin), S.satin, 'back plate');
  add(band([(i) => [...out(i), edge - C], (i) => [...out(i, C * 0.3), edge - C * 0.3], (i) => [...out(i, C), edge]]), S.polished, 'back plate edge');
  const lip = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [LIP[0] + (LIP[1] - LIP[0]) * t, high + 0.05 * Math.sin(Math.PI * t) - 0.1 * t * t]; });
  add(lathe([lip], { segs: 200 }), S.polished, 'back lip');
  // Dark: the wall round the movement, seen past the glass, and the plate's own seam against the case.
  const wall = gridGeo(96, 2, (i, j, o) => { const a = i / 96 * TAU, r = D.windowR + 0.02; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = j ? high - 0.1 : -D.mvZ1 - 0.2; }, null, { closedI: true, flip: true });
  add(merge([wall, band([(i) => [...out(i, -0.09), foot], (i) => [...out(i, 0.05), foot]])]), F.shadow, 'back seam');
  // The screws, in the slope: seat, head, slot.
  const heads = [], dark = [];
  D.screws.forEach(([x, y], k) => {
    const a = Math.atan2(y, x), off = (p) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.y, p.x) - a), Math.cos(Math.atan2(p.y, p.x) - a)));
    const at = ring.reduce((best, p, i) => (off(p) < off(ring[best]) ? i : best), 0), p = Math.hypot(...out(at, C)), q = Math.hypot(...field(at));
    const z = edge + (high - edge) * Math.min(1, Math.max(0, (p - Math.hypot(x, y)) / (p - q)));
    const seat = new THREE.CircleGeometry(SEAT, 40); seat.translate(x, y, z + 0.06); dark.push(seat.toNonIndexed());
    const s = screw([x, y], HEAD, z - 0.1, z + 0.13, TURNS[k], { slot: 0.15 }); heads.push(s.head); s.slot.translate(0, 0, 0.1); dark.push(s.slot);
  });
  add(merge(heads), M.polished, 'back screws');
  add(merge(dark), F.shadow, 'back screw seats');
  const words = WORDS[look.mark || ''].flatMap(([text, x, y, turn, width]) => line(text, CAP, { x, y, turn, width }));
  let ink = null;
  if (words.length) { ink = new THREE.MeshStandardMaterial(look.plate === 'dlc' ? { color: 0x8d8a87, metalness: 0.5, roughness: 0.6 } : { color: 0x2c2a29, metalness: 0.35, roughness: 0.7 }); add(groove(words, PEN, high + 0.006, 0.35), ink, 'back engraving').castShadow = false; }
  // The sapphire: its outer and inner face.
  const glass = (r, z, m, name, order) => { const g = new THREE.CircleGeometry(r, 96); g.translate(0, 0, z); const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; seen.add(o); };
  const quiet = M.crystal.clone(); quiet.specularIntensity = 0.1; glass(LIP[1] + 0.02, high - 0.07, quiet, 'crystal back', 21);
  return { group, dispose() { if (ink) ink.dispose(); quiet.dispose(); } };
}
