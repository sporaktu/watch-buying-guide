// The stainless steel back, bare steel on every version: a flat frame with rolled edges and four cross-head screws, a step round the raised disc, the disc with its
// broad soft shoulder, brushed level right across, and the engraving (back-letters.js).
//
// Built facing +Z, as one looks at it, in a group turned half a turn about Y: h = -z is the height towards the wrist, and +x here is the watch's 9 o'clock side.
// Sources: [R] Arno Welzel's picture from behind, 18.15 px a mm, its middle between the four screws; heights are estimates [E] within dims.js's.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea, polyNormals } from '../../kit/geo.js';
import { D, round4 } from './dims.js';
import { grooves, sunk } from '../casio-a1000d/engrave.js';
import { checkEngraving, engraved } from './back-letters.js';

const B = D.back, FRAME = -D.frameZ, DISC = -D.backZ, DEG = Math.PI / 180;
// NOT IN DIMS: the back's slanting sides. D.back.corner lies 0.25 (at y 9) to 0.6 (at y 11 to 15) further out than the steel does on the picture: at y 9, 11, 13 and
// 15 its edge stands at x 15.87, 14.64, 13.39 and 12.2, the mean of all four sides, which agree to 0.1 [R].
const EDGE = [[17.0, 0], [17.0, 5.0], [16.75, 6.6], [16.2, 8.2], [14.64, 11], [12.2, 15], [11.45, 16.15], [10.55, 16.85], [9.3, 17.17], [0, 17.2]];
const ROLL = { wide: 0.28, drop: 0.2 };                 // [R] the bright band along the frame's edge; how deep is [E]
// [R] the bright band round the disc, from 14.35 to 15.1: [radius, how far its normal leans]. It falls slowly at first; how deep is [E]
const SHOULDER = [[14.35, 0.035], [14.42, 0.14], [14.55, 0.28], [14.7, 0.42], [14.85, 0.56], [14.97, 0.72], [15.06, 0.95], [15.1, 1.3]];
const LEDGE = { h: 0.45, out: 15.6 };                    // [R] a narrow ledge between the disc and the step; its height is [E]
const fallOf = () => SHOULDER.reduce((s, [r, lean], i) => (i ? s + (r - SHOULDER[i - 1][0]) * Math.tan(Math.min(1.3, (lean + SHOULDER[i - 1][1]) / 2)) : 0), 0);
const SCREWS = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [x * B.screw[0], y * B.screw[1]]), TURNS = [6, 38, 24, 14];   // [R] how the crosses stand
const CROSS = { long: 0.66, half: 0.2, deep: 0.36 };    // [R], deep [E]
const DOME = 0.0024;                                    // radians a mm: the normals open outwards a little, so that light moves over the flats as over real pressed steel

/** A surface between closed anticlockwise lines of equally many points, from the inside outwards: rows of { line, h, lean, tone }, lean turning the normal outwards from +Z. Planar uv: the
 *  brushing runs level through everything; h is added so that a wall's does not collapse. A row given twice with another lean is a crease. */
function skin(rows, flip = 1) {
  const P = [], N = [], U = [], C = [], I = [], n = rows[0].line.length;
  for (const { line, h, lean, tone = 1 } of rows) {
    const nor = polyNormals(line);
    for (let i = 0; i <= n; i++) { const p = line[i % n], u = nor[i % n], s = Math.sin(lean), c = Math.cos(lean); P.push(p[0], p[1], h); N.push(u[0] * s, u[1] * s, c); U.push(p[0] / BRUSH_TILE, (p[1] - h) / BRUSH_TILE); C.push(tone, tone, tone); }
  }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; if (flip > 0) I.push(a, b, b + 1, a, b + 1, a + 1); else I.push(a, b + 1, b, a, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  g.setIndex(I);
  return g;
}
const circle = (r, n = 192, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
const grown = (line, d) => { const u = polyNormals(line); return line.map((p, i) => [p[0] + u[i][0] * d, p[1] + u[i][1] * d]); };

/** A flat face with holes at height h, facing +Z (up) or into the watch. */
function face(line, holes, h, up = true) {
  const v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), s = new THREE.Shape(v(line));
  s.holes = holes.map(l => new THREE.Path(v(l)));
  const g = new THREE.ShapeGeometry(s, 1), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = new Float32Array(p.count * 3).fill(1);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), a = DOME * x, b = DOME * y, l = Math.hypot(a, b, 1);
    p.setZ(i, h); if (up) n.setXYZ(i, a / l, b / l, 1 / l); else n.setXYZ(i, 0, 0, -1); u.setXY(i, x / BRUSH_TILE, (y - h) / BRUSH_TILE);
  }
  if (!up) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** One cross-head screw about (0, 0), its head level with the frame: { head, cross, gap }. */
function screw() {
  const r = B.screwR - 0.02, { long: l, half: w, deep } = CROSS, hole = [[l, -w], [l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w], [-w, -l], [w, -l], [w, -w]];
  const top = circle(r - 0.2, 48), floor = hole.map(([x, y]) => [x * 0.72, y * 0.72]), P = [], h = FRAME, q = h - deep;
  hole.forEach((a, i) => { const j = (i + 1) % hole.length, b = hole[j], c = floor[j], d = floor[i]; P.push(...a, h, ...b, h, ...c, q, ...a, h, ...c, q, ...d, q); });
  const walls = new THREE.BufferGeometry();
  walls.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); walls.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); walls.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3));
  walls.computeVertexNormals();
  const roll = [0, 0.3, 0.6, 0.85, 1].map(t => { const a = t * Math.PI / 2; return { line: circle(r - 0.2 + 0.2 * Math.sin(a), 48), h: h - 0.14 * (1 - Math.cos(a)), lean: a * 0.9 }; });
  return { head: [face(top, [hole.slice().reverse()], h), skin([...roll, { line: circle(r, 48), h: h - 0.4, lean: Math.PI / 2 }])], cross: [walls, face(floor, [], q)], gap: [skin([{ line: circle(r - 0.05, 48), h: h - 0.22, lean: 0 }, { line: circle(B.screwR + 0.12, 48), h: h - 0.22, lean: 0 }])] };
}

/** Where a cut turns more tightly than it is wide, its inner side folds over itself: those slivers face away and lie under their neighbors, so they go. */
function unfolded(g) {
  const p = g.attributes.position.array, keep = [];
  for (let i = 0; i < p.length; i += 9) if ((p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 6] - p[i]) * (p[i + 4] - p[i + 1]) > 1e-10) keep.push(i / 3, i / 3 + 1, i / 3 + 2);
  g.setIndex(keep);
  return g.toNonIndexed();
}
/** Every surface of the back by material: { steel, shaded, cut, dark }, lists of geometries. */
export function backShapes() {
  const steel = [], shaded = [], cut = [], dark = [], out = round4(EDGE, 2), seat = B.screwR + 0.05;
  // the frame: its flat, the screws' seats with an eased edge, and the rolled edge, which goes up into the case
  steel.push(face(grown(out, -ROLL.wide), [circle(B.stepR), ...SCREWS.map(([x, y]) => circle(seat + 0.04, 48, x, y))], FRAME));
  const roll = [];
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; roll.push({ line: grown(out, ROLL.wide * (Math.sin(a) - 1)), h: FRAME - ROLL.drop * (1 - Math.cos(a)), lean: a }); }
  steel.push(skin([...roll, { line: out, h: -0.25, lean: Math.PI / 2 }]));
  for (const [x, y] of SCREWS) steel.push(skin([{ line: circle(seat, 48, x, y), h: FRAME - 0.25, lean: -Math.PI / 2 }, { line: circle(seat, 48, x, y), h: FRAME - 0.04, lean: -1.2 }, { line: circle(seat + 0.04, 48, x, y), h: FRAME, lean: -0.2 }]));
  // the disc, its shoulder, the ledge and the step down to the frame, from the middle outwards
  const rows = [0.01, 4, 8, 11.5].map(r => ({ line: circle(r), h: DISC, lean: DOME * r })), to = SHOULDER[SHOULDER.length - 1][0], { h, out: rim } = LEDGE;
  let fall = 0;
  SHOULDER.forEach(([r, lean], i) => { if (i) fall += (r - SHOULDER[i - 1][0]) * Math.tan(Math.min(1.3, (lean + SHOULDER[i - 1][1]) / 2)); rows.push({ line: circle(r), h: DISC - fall, lean, tone: lean < 1.1 ? 1 : 0.7 }); });
  rows.push({ line: circle(to + 0.01), h: h + 0.005, lean: Math.PI / 2, tone: 0.22 }, { line: circle(to + 0.01), h, lean: 0, tone: 0.22 }, { line: circle(to + 0.12), h, lean: 0, tone: 0.72 }, { line: circle(rim - 0.05), h, lean: 0.06, tone: 0.9 },
    { line: circle(rim), h: h - 0.02, lean: 0.75 }, { line: circle(rim + 0.05), h: h - 0.07, lean: 1.3, tone: 0.8 }, { line: circle(B.stepR - 0.04), h: FRAME + 0.004, lean: 0.7, tone: 0.4 }, { line: circle(B.stepR + 0.1), h: FRAME + 0.002, lean: DOME * B.stepR, tone: 0.95 });
  shaded.push(skin(rows));
  SCREWS.forEach(([x, y], i) => {
    const s = screw(), m = new THREE.Matrix4().makeRotationZ(TURNS[i] * DEG).setPosition(x, y, 0);
    for (const [list, parts] of [[steel, s.head], [cut, s.cross], [dark, s.gap]]) for (const g of parts) list.push(g.applyMatrix4(m));
  });
  // the engraving stands a hair over the disc: its cuts are drawn by their normals, which lean into them
  const { lines, broad } = engraved(), Z = DISC + 0.012;
  for (const { strokes, width } of lines) cut.push(unfolded(grooves(strokes, Z, { width, tilt: 0.7 })));
  for (const { pieces } of broad) { const { floor, walls } = sunk(pieces.map(([outline, ...holes]) => ({ outline, holes })), Z, { wall: 0.022, tilt: 0.8 }); cut.push(unfolded(floor), unfolded(walls)); }
  // what closes the watch: a dark flange out to where dims.js has the back's edge, and a dark sheet towards the dial
  const wide = grown(round4(B.corner, 2), 0.2);
  dark.push(face(wide, [grown(out, -0.05)], -0.04), face(wide, [], -0.06, false));
  return { steel, shaded, cut, dark };
}

export async function buildBack({ F, report }) {
  const group = new THREE.Group(), turned = new THREE.Group();
  turned.rotation.y = Math.PI;
  group.add(turned);
  report.warnings.push(...checkEngraving(SHOULDER[0][0], D.btnAt).map(f => `back: ${f}`));
  if (DISC - fallOf() < LEDGE.h) report.warnings.push('back: the disc falls below the ledge round it');
  if (polyArea(round4(EDGE, 2)) < 0) report.warnings.push('back: its outline runs the wrong way round');
  const { steel, shaded, cut, dark } = backShapes();
  const put = (name, list, material, colored = false) => {
    const flat = list.map((g) => { const q = g.index ? g.toNonIndexed() : g; if (!colored) q.deleteAttribute('color'); return q; }), g = merge(flat);
    if (!g) { report.warnings.push(`back: ${name} could not be put together`); return; }
    const m = new THREE.Mesh(g, material); m.name = name; m.receiveShadow = true; turned.add(m);
  };
  put('back frame and screws', steel, F.back); put('back disc', shaded, F.backAO, true); put('engraving', cut, F.engrave); put('back closing', dark, F.dark);
  return { group };
}
