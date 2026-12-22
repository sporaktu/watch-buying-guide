// The back: a steel plate with four ears, held by four cross-head screws, its middle pressed out, everything brushed from 12 to 6.
// CASIO, CARBON CORE GUARD and the emblem are stamped a little way in and frosted; the small lines are fine grooves.
// Laid out on Directness's picture (measure/back-mid.png, 44.7 pixels a mm; the emblem on measure/emblem.png, 116.2) and checked
// against Casio's (catalogue im-023). Built as seen from behind, x to the right and z towards the wrist, then turned over as one.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, insetPoly, lathe, merge, polyArea, roundPoly, BRUSH_TILE, TAU, DEG } from '../../kit/geo.js';
import { COLORS } from '../../kit/materials.js';
import { D } from './dims.js';
import { line, place } from './letters.js';

const FACE = -D.plateFace, TOP = -D.plateTop, DOME = -D.domeFace;
const EDGE = 0.1, LIFT = 0.008;      // [E] width of a stamped edge; how far the marks lie over the steel, so they never flicker
const SMALL = 1.12;                  // [R] height of the small lines' letters
const WORDS = [                      // [R] text, style, height, width, x and y of its middle
  ['CASIO', 'casio', 1.2, 5.8, 0, 9.9, true],
  ['5611', 'back', 1.02, 3.05, -3.8, 7.9], ['GA-2100', 'back', SMALL, 5.9, 2.95, 7.9],
  ['WATER RESIST 20BAR', 'back', SMALL, 13.0, 0.15, 6.2],
  ['CARBON', 'guard', 1.7, 9.9, 5.75, 2.4, true], ['CORE', 'guard', 1.7, 6.3, 3.95, -0.4, true], ['GUARD', 'guard', 1.7, 8.2, 4.9, -3.0, true],
  ["JAPAN MOV'T  ED", 'back', SMALL, 10.6, 0, -6.7], ['CASED IN THAILAND', 'back', SMALL, 11.6, 0, -8.3], ['ST.STEEL BACK', 'back', SMALL, 9.6, 0, -10.0],
];
const FRAME = { x: -3.8, y: 7.9, w: 3.9, h: 1.75, r: 0.35, t: 0.13 };      // [R] the frame round 5611
// [R] the emblem: a C standing on a G, each cut from a hexagon, and four slanting bars at either side; pixels of measure/emblem.png
const MARK = {
  at: ([x, y]) => [-5.25 + (x - 650) / 116.2, -0.95 - (y - 650) / 116.2],
  c: [[350, 72, 30], [940, 72, 30], [1072, 285], [915, 285, 12], [872, 217, 12], [427, 217, 10], [367, 325, 10], [430, 442, 10], [872, 442, 12], [912, 380, 12], [1068, 380], [962, 583, 30], [352, 583, 30], [210, 325, 20]],
  g: [[360, 650, 30], [958, 650, 30], [1052, 832], [905, 832, 12], [872, 792, 12], [445, 792, 10], [375, 945, 10], [450, 1083, 10], [885, 1083], [930, 990], [518, 990], [560, 900], [1080, 900, 20], [1108, 950, 20], [965, 1220, 30], [370, 1220, 30], [220, 950, 20]],
  bars: [...[0, 1, 2, 3].map(i => [160 - 37.5 * i, 410 + 77.5 * i, 284 - 37.5 * i, 640 + 79 * i]), ...[0, 1, 2, 3].map(i => [1126 - 34.5 * i, 395 + 69 * i, 1246 - 34.5 * i, 662 + 70 * i])],
  half: 14,
};

const grain = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE); return g; };
const wound = (pts, ccw = true) => ((polyArea(pts) > 0) === ccw ? pts : pts.slice().reverse());

/** The edges of stamped shapes: a strip w wide inside every outline, facing the shape's middle as the side of a groove does. */
function edges(shapes, w, z, tilt = 0.62) {
  const P = [], N = [], c = Math.sqrt(1 - tilt * tilt);
  for (const s of shapes) for (const a of s) {
    const b = insetPoly(a, w);
    a.forEach((p, i) => {
      const j = (i + 1) % a.length, q = a[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-6) return;
      const n = [-(q[1] - p[1]) / l * tilt, (q[0] - p[0]) / l * tilt, c];
      for (const v of [p, q, b[j], p, b[j], b[i]]) { P.push(v[0], v[1], z); N.push(...n); }
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return grain(g);
}
const shapeOf = (s) => { const o = new THREE.Shape(s[0].map(p => new THREE.Vector2(...p))); o.holes = s.slice(1).map(h => new THREE.Path(h.map(p => new THREE.Vector2(...p)))); return o; };
const floor = (shapes, z) => { const g = new THREE.ShapeGeometry(shapes.map(shapeOf), 1); g.translate(0, 0, z); return grain(g); };

export async function buildBack({ M, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const add = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const steel = (color, roughness, name) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 1 }); m.name = `ga2100 ${name}`; return m; };
  const frost = steel(new THREE.Color(COLORS.steel).multiplyScalar(0.86), 0.5, 'frosted steel'), cut = steel(new THREE.Color(COLORS.steel).multiplyScalar(0.7), 0.3, 'stamped edge');

  // the plate: round at 3 and 9, four ears at the corners, straight between them at 12 and 6
  const [ex, ey] = D.ear, R = D.plateR, a0 = 37 * DEG, quarter = [[ex, ey, 1.7], [ex + 0.15, 13.2, 2.2], ...Array.from({ length: 13 }, (_, i) => { const a = a0 * (1 - i / 13); return [R * Math.cos(a), R * Math.sin(a), 0]; })];
  const right = [...quarter, [R, 0, 0], ...quarter.slice().reverse().map(([x, y, r]) => [x, -y, r])];
  const outline = wound(roundPoly([...right, ...right.map(([x, y, r]) => [-x, -y, r])], 0, 8));
  add(grain(bevelPlate(outline, TOP, FACE, 0.14, { drop: 0.12, under: false })), M.brushed, 'back plate');

  // the pressed-out middle: a soft shoulder, then flat
  const r = D.domeR, rise = DOME - FACE, soft = Array.from({ length: 13 }, (_, i) => { const t = i / 12, s = t * t * (3 - 2 * t); return [r - 1.05 * t, FACE - 0.01 + (rise + 0.01) * s]; });
  add(grain(lathe([soft, [[r - 1.05, DOME], [0, DOME]]], { segs: 128 })), M.brushed, 'back middle');

  // the words
  const deep = [], fine = [];
  for (const [text, style, cap, fit, x, y, stamped] of WORDS) (stamped ? deep : fine).push(...place(line(text, cap, style, { fit }), x, y).map(q => q.shape).filter(Boolean));
  const px = 1 / 116.2, poly = (pts) => wound(roundPoly(pts.map(([x, y, q]) => [...MARK.at([x, y]), (q || 0) * px]), 0, 4));
  deep.push([poly(MARK.c)], [poly(MARK.g)]);
  for (const [x0, y0, x1, y1] of MARK.bars) { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * MARK.half, ny = (x1 - x0) / l * MARK.half; deep.push([poly([[x0 + nx, y0 + ny, 8], [x1 + nx, y1 + ny, 8], [x1 - nx, y1 - ny, 8], [x0 - nx, y0 - ny, 8]])]); }
  const box = (g) => roundPoly([[FRAME.x - FRAME.w / 2 + g, FRAME.y - FRAME.h / 2 + g], [FRAME.x + FRAME.w / 2 - g, FRAME.y - FRAME.h / 2 + g], [FRAME.x + FRAME.w / 2 - g, FRAME.y + FRAME.h / 2 - g], [FRAME.x - FRAME.w / 2 + g, FRAME.y + FRAME.h / 2 - g]], FRAME.r - g, 5);
  fine.push([wound(box(0)), wound(box(FRAME.t), false)]);
  add(floor(deep, DOME + LIFT), frost, 'back stamped floors'); add(edges(deep, EDGE, DOME + LIFT * 1.6), cut, 'back stamped edges');
  add(floor(fine, DOME + LIFT), cut, 'back lines'); add(edges(fine, 0.055, DOME + LIFT * 1.6, 0.7), cut, 'back line edges');

  // four screws, cross heads: a real cut with walls and a floor
  const s = D.backScrew, h = FACE + 0.27, w = 0.2, l = 0.78, dip = 0.3;
  const cross = [[w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w], [-w, -l], [w, -l], [w, -w], [l, -w], [l, w], [w, w]];      // anticlockwise
  const top = new THREE.Shape().absarc(0, 0, s.r - 0.28, 0, TAU); top.holes.push(new THREE.Path(cross.slice().reverse().map(p => new THREE.Vector2(...p))));
  const face = new THREE.ShapeGeometry(top, 24); face.translate(0, 0, h);
  const rim = lathe([[[s.r, FACE - 0.03], [s.r, FACE + 0.06], [s.r - 0.06, FACE + 0.16], [s.r - 0.16, FACE + 0.24], [s.r - 0.28, h]]], { segs: 40 });
  const inside = []; cross.forEach((p, i) => { const q = cross[(i + 1) % cross.length]; inside.push([q[0], q[1], h], [p[0], p[1], h], [p[0], p[1], h - dip], [q[0], q[1], h], [p[0], p[1], h - dip], [q[0], q[1], h - dip]); });
  const wall = new THREE.BufferGeometry(); wall.setAttribute('position', new THREE.Float32BufferAttribute(inside.flat(), 3)); wall.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(inside.length * 2), 2)); wall.computeVertexNormals();
  const pit = new THREE.ShapeGeometry(new THREE.Shape(cross.map(p => new THREE.Vector2(...p)))); pit.translate(0, 0, h - dip);
  const plain = (g) => { const f = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv'].includes(k)) f.deleteAttribute(k); return f; };
  const head = grain(merge([face, rim].map(plain))), slot = merge([wall, pit].map(plain));
  [[1, 1, 12], [-1, 1, 40], [-1, -1, 66], [1, -1, 25]].forEach(([sx, sy, turn], i) => {
    for (const [g, mat, n] of [[head, M.satin, 'head'], [slot, frost, 'cross']]) { const m = add(g, mat, `back screw ${i + 1} ${n}`); m.position.set(sx * s.x, sy * s.y, 0); m.rotation.z = turn * DEG; }
  });
  group.rotation.y = Math.PI;
  if (!WORDS.every(([, , cap, fit, x, y]) => Math.hypot(Math.abs(x) + fit / 2, Math.abs(y) + cap / 2) < r - 1.05)) report.warnings.push('back: a line runs off the pressed-out middle');
  return { group };
}
