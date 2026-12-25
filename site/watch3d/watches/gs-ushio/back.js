// The screwed case back: solid titanium. A turned face with three arcs of engraving, the sunk medallion (medal.js), a polished
// slope with six square key notches, and a stepped edge that disappears into a dark joint under the case. Built as seen from
// behind with 12 up (x right, y up, z towards the reader, so z here is minus the watch's own), then turned half round: the
// crown is then on the left, as on the maker's picture. Every place is read off that picture laid flat at a true scale.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, flatRing, gridGeo, merge } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { arcSans, sans } from './letters.js';
import { medalParts, pebbledGround, reliefTop } from './medal.js';

const FACE = -D.backZ, N = D.backNotches;
const SLOPE_Z = 0.74;       // [E] height of the polished slope's outer edge; the face stands at 1.45
const FLOOR = 0.66;         // [E] a notch's floor: the notch runs out through the slope's edge
const NOTCH_W = 2.0;        // [R] width of a notch at its floor
const DRAFT = 0.14;         // [R] how far its walls lean out to the top
const RIM = 17.8;           // [R] the upright edge under the slope
const JOINT = 18.72;        // [R] the dark joint reaches under the case

/** The slope's height at radius r: a hair convex, as a lapped face is, so it holds a soft band of light. */
const slope = (r) => { const t = (r - D.backFaceR) / (D.backSlopeR - D.backFaceR); return FACE - 0.03 - (FACE - 0.03 - SLOPE_Z) * t + 0.16 * t * (1 - t); };

function notchedSlope() {
  const polished = [], walls = [], floors = [], IN = D.backNotchR0, OUT = D.backSlopeR;
  const open = (r) => Math.asin((NOTCH_W / 2 + DRAFT) / r), foot = (r) => Math.asin(NOTCH_W / 2 / r);
  const strip = (rows, a, b, nj, z) => gridGeo(rows.length, nj + 1, (i, j, o) => {
    const r = rows[i], t = a(r) + (b(r) - a(r)) * j / nj;
    o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = z(r);
  }, (i, j, o) => { o[0] = j; o[1] = i; }, {});
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), inner = steps(D.backFaceR, IN, 3), outer = steps(IN, OUT, 6);
  const brushed = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / BRUSH_TILE, p.getY(i) / BRUSH_TILE); return g; };
  for (let k = 0; k < N; k++) {
    const c = (90 - 360 / N * k) * DEG, next = c + TAU / N;
    polished.push(strip(inner, () => c - open(IN), () => c + open(IN), 10, slope), strip(inner, () => c + open(IN), () => next - open(IN), 44, slope));
    polished.push(strip(outer, (r) => c + open(r), (r) => next - open(r), 44, slope));
    floors.push(brushed(strip([IN + DRAFT, (IN + OUT) / 2, OUT], (r) => c - foot(r), (r) => c + foot(r), 8, () => FLOOR)));
    // the inner wall looks outward; the two side walls look at each other
    walls.push(gridGeo(2, 11, (i, j, o) => { const q = i ? IN : IN + DRAFT, t = c + (i ? open : foot)(q) * (2 * j / 10 - 1); o[0] = q * Math.cos(t); o[1] = q * Math.sin(t); o[2] = i ? slope(IN) : FLOOR; }, (i, j, o) => { o[0] = j; o[1] = i; }, { flip: true }));
    for (const s of [-1, 1]) walls.push(gridGeo(2, outer.length, (i, j, o) => {
      const r = i ? outer[j] : Math.max(outer[j], IN + DRAFT), t = c + s * (i ? open : foot)(r);
      o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = i ? slope(r) : FLOOR;
    }, (i, j, o) => { o[0] = j; o[1] = i; }, { flip: s > 0 }));
  }
  return { polished, walls, floors };
}

// [R] The engraving, as clock angles seen from behind: each word from its left end to its right, counted from 6 o'clock
// towards the 9 side of the watch, which is on the reader's right. Tops point to the middle. Read off the unrolled picture,
// then corrected for the face standing nearer the camera than the notches the picture was laid flat by.
const LINES = [
  { r: 9.55, cap: 0.95, weight: 0.122, words: [['000001', -14.8, 16.9]] },
  { r: 11.07, cap: 0.8, weight: 0.118, words: [['TITANIUM', -51.1, -21.8], ['DIVER’S', -16.3, 7.6], ['WATCH', 10.8, 32.5]] },
  { r: 11.02, cap: 0.95, weight: 0.122, words: [['300m', 35.5, 52.4]] },
  { r: 12.6, cap: 0.8, weight: 0.118, words: [['MADE', -50.6, -35.7], ['IN', -32.7, -28.1], ['JAPAN', -25.4, -8.3], ['J', -3.6, -1.6]] },
  { r: 12.44, cap: 1.0, weight: 0.122, words: [['9RB1-0AA0', 4.6, 41.0]] },
];
const BOX = { r: 12.5, at: 48.3, w: 1.55, h: 1.04, cap: 0.68 };   // [R] "A0" in a box

function engraving(M) {
  const HALF = 13.8, { c, x } = mmCanvas(3072, HALF);
  x.strokeStyle = x.fillStyle = '#ffffff';
  for (const { r, cap, weight, words } of LINES) for (const [text, a, b] of words) arcSans(x, text, r, 180 - (a + b) / 2, cap, { weight, inward: true, fit: (b - a) * DEG * r });
  onCircle(x, BOX.r, 180 - BOX.at, () => { sans(x, 'A0', BOX.cap, { weight: 0.12 }); x.lineWidth = 0.09; x.strokeRect(-BOX.w / 2, -BOX.h / 2, BOX.w, BOX.h); }, true);
  const map = new THREE.CanvasTexture(c); map.anisotropy = M.maxAniso; map.colorSpace = THREE.SRGBColorSpace;
  const g = flatRing(8.8, HALF - 0.1, FACE + 0.006, { segs: 160 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({
    name: 'laser engraving', color: 0xdedbd4, metalness: 0.4, roughness: 0.75, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.name = 'back';
  group.add(body);
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; body.add(m); return m; };
  const o = notchedSlope(), medal = medalParts({ face: FACE, top: FACE - 0.08, floor: FACE - 0.38 });
  add(merge([...o.polished, ...o.walls, medal.rim, medal.edge].map((g) => (g.index ? g.toNonIndexed() : g))), F.tiMirror, 'back polished');
  add(merge([
    lathe([[[D.backSlopeR, FLOOR], [D.backSlopeR, SLOPE_Z]], [[RIM, 0.5], [D.backSlopeR, FLOOR]], [[RIM, 0.02], [RIM, 0.5]]], { segs: 240 }),
    lathe([[[D.backFaceR, FACE - 0.03], [D.backFaceR - 0.03, FACE]]], { segs: 240 })]), F.tiMirror, 'back edge');
  // the turned face: rings, so that the grain keeps its scale from the rim to the medallion
  const rings = [D.backFaceR - 0.03, 13, 11, 9, D.backRimR];
  add(merge([...rings.slice(1).map((r, i) => lathe([[[rings[i], FACE], [r, FACE]]], { segs: 240 })), ...o.floors]), F.tiSatin, 'back face');
  add(medal.top, reliefTop(F), 'back relief');
  add(medal.ground, pebbledGround(F, medal.outlines), 'back medallion ground');
  add(lathe([[[JOINT, 0.02], [RIM - 0.05, 0.02]]], { segs: 160 }), F.dark, 'back joint');
  const text = engraving(M);
  text.name = 'back engraving'; text.renderOrder = 4;
  body.add(text);
  let n = 0;
  body.traverse((m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  report.back = { triangles: Math.round(n) };
  body.rotation.y = Math.PI;
  return { group };
}
