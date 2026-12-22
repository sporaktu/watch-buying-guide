// The solid steel back: a polished frame with an ear round each of four cross-head screws, and inside it a raised plate, brushed 12
// to 6, that carries the engraving. Everything is built facing +Z, as one looks at it, in a group turned half a turn about Y: so +x
// here is the 9 o'clock side, LIGHT and MODE stand at +x and START/STOP at -x, each beside its own button (checked below).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { casio } from './logo.js';
import { grooves, moved, round, sunk, word } from './engrave.js';

const B = D.back, FRAME = -D.frameZ, PLATE = -D.backZ, DEG = Math.PI / 180;
const SCREWS = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [x * B.screwX, y * B.screwY]);
const TURNS = [12, -7, 28, -16];                                        // [R] how the four crosses stand, about as photographed

/** The frame's outline: cut corners between straight sides, and a round ear at each screw. */
function frameOutline() {
  const { frameX: X, frameY: Y, screwX: sx, screwY: sy, ear } = B, quarter = [[X, 5.9, 2.5], [11.75, 12.35, 0.7]];   // [R]
  for (let a = -10; a <= 80; a += 10) quarter.push([sx + ear * Math.cos(a * DEG), Math.min(Y + 0.16, sy + ear * Math.sin(a * DEG)), 0]);
  quarter.push([sx - 1.9, Y, 0.8]);
  const all = [...quarter, ...quarter.slice().reverse().map(([x, y, r]) => [-x, y, r]), ...quarter.map(([x, y, r]) => [-x, -y, r]), ...quarter.slice().reverse().map(([x, y, r]) => [x, -y, r])];
  return roundPoly(all, 0.3, 8);
}
/** The plate's: a circle cut straight at 12 and 6, with a short facet either side of each cut. */
function plateOutline() {
  const { plateR: R, plateY: Y } = B, x0 = 5.6, a0 = 52 * DEG, pts = [];   // [R] the cut runs to x 5.6, the facet meets the circle at about 52 degrees
  for (let i = 0; i <= 40; i++) { const a = -a0 + 2 * a0 * i / 40; pts.push([R * Math.cos(a), R * Math.sin(a)]); }
  return roundPoly([...pts.map(p => [...p, 0]), [x0, Y, 1.2], [-x0, Y, 1.2], ...pts.map(([x, y]) => [-x, -y, 0]), [-x0, -Y, 1.2], [x0, -Y, 1.2]], 0, 6);
}

/** A band round an outline: stations [how far outwards, height, lean of the normal from straight up, radians], smooth between them. */
function band(outline, stations) {
  const poly = polyArea(outline) < 0 ? outline.slice().reverse() : outline, nor = polyNormals(poly), n = poly.length, P = [], N = [], U = [], I = [];
  for (const [d, z, lean] of stations) for (let i = 0; i <= n; i++) {
    const p = poly[i % n], u = nor[i % n];
    P.push(p[0] + u[0] * d, p[1] + u[1] * d, z); N.push(u[0] * Math.sin(lean), u[1] * Math.sin(lean), Math.cos(lean)); U.push(i / n * 10, d / BRUSH_TILE);
  }
  // stations run from the middle outwards, the outline anticlockwise: (outwards) x (onwards) points up
  for (let s = 0; s < stations.length - 1; s++) for (let i = 0; i < n; i++) { const a = s * (n + 1) + i, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
const grown = (outline, d) => { const p = polyArea(outline) < 0 ? outline.slice().reverse() : outline, u = polyNormals(p); return p.map((q, i) => [q[0] + u[i][0] * d, q[1] + u[i][1] * d]); };

/** A flat face with holes at height z; grain 12 to 6; the normals lean outwards by `dome` radians a millimetre from the middle. */
function face(outline, holes, z, dome = 0) {
  const v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), s = new THREE.Shape(v(outline));
  s.holes = holes.map(h => new THREE.Path(v(h)));
  const g = new THREE.ShapeGeometry(s, 1), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), a = dome * x, b = dome * y, l = Math.hypot(a, b, 1);
    p.setZ(i, z); n.setXYZ(i, a / l, b / l, 1 / l); u.setXY(i, y / BRUSH_TILE, x / BRUSH_TILE);
  }
  return g;
}

/** One cross-head screw about (0, 0), its head's top at z. */
function screw(z) {
  const r = B.screwR, w = 0.2, l = 0.72, hole = [[l, -w], [l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w], [-w, -l], [w, -l], [w, -w]];
  const rim = Array.from({ length: 48 }, (_, i) => [(r - 0.16) * Math.cos(i / 24 * Math.PI), (r - 0.16) * Math.sin(i / 24 * Math.PI)]), deep = z - 0.42, walls = [];
  const floor = hole.map(([x, y]) => [x * 0.82, y * 0.72]);
  for (let i = 0; i < hole.length; i++) {
    const a = hole[i], b = hole[(i + 1) % hole.length], c = floor[(i + 1) % hole.length], d = floor[i];
    walls.push(...a, z, ...c, deep, ...b, z, ...a, z, ...d, deep, ...c, deep);
  }
  const cut = new THREE.BufferGeometry();
  cut.setAttribute('position', new THREE.Float32BufferAttribute(walls, 3)); cut.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(walls.length / 3 * 2), 2)); cut.computeVertexNormals();
  return {
    head: [face(rim, [hole], z, 0.09), band(rim, [[0, z, 0.1], [0.07, z - 0.02, 0.4], [0.13, z - 0.08, 0.9], [0.16, z - 0.17, 1.5], [0.16, z - 0.7, 1.57]])],
    cross: [cut, face(floor, [], deep)],
    ring: [band(rim, [[0.12, FRAME + 0.012, 0], [0.27, FRAME + 0.012, 0]])],
  };
}

export async function buildBack({ F, report }) {
  const group = new THREE.Group(), out = new THREE.Group();
  out.rotation.y = Math.PI;
  group.add(out);
  const own = (m, k) => { const c = m.clone(); c.color.multiplyScalar(k); return c; };
  // an engraving's walls are etched, not polished: a mirror this narrow breaks up into light and dark dashes round every curve
  const cut = own(F.edge, 0.62), floor = own(F.brushed, 0.66);
  cut.roughness = 0.46;
  const put = (name, list, mat) => { const m = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), mat); m.name = name; out.add(m); return m; };

  // the frame, its rounded outer edge going up into the case, and the sloping polished band from the frame to the plate
  const outer = frameOutline(), plate = plateOutline(), r = 0.42, edge = [];
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; edge.push([-r + r * Math.sin(a), FRAME - r + r * Math.cos(a), a]); }
  edge.push([0, -0.25, Math.PI / 2]);
  put('frame', [
    face(grown(outer, -r), [grown(plate, B.band), ...SCREWS.map(([x, y]) => Array.from({ length: 24 }, (_, i) => [x + (B.screwR - 0.22) * Math.cos(i / 12 * Math.PI), y + (B.screwR - 0.22) * Math.sin(i / 12 * Math.PI)]))], FRAME, 0.006),   // open under the screws, whose slots go deeper
    band(outer, edge),
    // from the plate outwards: a crisp chamfer, then a hollow slope running out into the frame
    band(plate, [[-0.09, PLATE, 0.25], [0, PLATE - 0.05, 0.8], [0.10, PLATE - 0.17, 1.02], [0.32, PLATE - 0.45, 0.86], [0.55, FRAME + 0.10, 0.5], [B.band + 0.03, FRAME + 0.002, 0.04]]),
  ], F.polished);
  put('plate', [face(grown(plate, -0.09), [], PLATE, 0.0022)], F.brushed);

  // screws
  const heads = [], crosses = [], rings = [];
  SCREWS.forEach(([x, y], i) => {
    const s = screw(FRAME + 0.24), m = new THREE.Matrix4().makeRotationZ(TURNS[i] * DEG).setPosition(x, y, 0);
    for (const [list, parts] of [[heads, s.head], [crosses, s.cross], [rings, s.ring]]) for (const g of parts) list.push(g.applyMatrix4(m));
  });
  put('screws', heads, F.polished); put('screw slots', crosses, own(F.satin, 0.2)); put('screw seats', rings, F.dark);

  // the engraving: the words of the watch photographed, nothing added
  const Z = PLATE + 0.012, line = (text, cap, width, x, y) => moved(word(text, cap, width), x, y - cap / 2);
  const buttons = { light: round(word('LIGHT', 1.0, 3.5), 1.0, B.textR, 19, false), mode: round(word('MODE', 1.0, 3.45), 1.0, B.textR, -21, true), start: round(word('START/STOP', 1.0, 8.4), 1.0, B.textR, 198.5, true) };
  const box = [[-3.95, 0.52], [-0.35, 0.52], [-0.35, 2.08], [-3.95, 2.08], [-3.95, 0.52]];
  put('engraving', [grooves([
    box, ...line('3479', 0.97, 2.75, -2.15, 1.3), ...line('A1000', 1.05, 3.7, 2.5, 1.3),
    ...line('STAINLESS STEEL', 1.03, 12.7, 0, -2.0), ...line('WATER RESISTANT', 1.03, 11.25, 0, -4.0), ...line('MADE IN CHINA', 1.03, 9.6, 0, -5.95), ...line('DW', 1.03, 1.7, 0, -7.75),
    ...buttons.light, ...buttons.mode, ...buttons.start,
  ], Z)], cut);
  const mark = sunk(casio(1.88, { fit: 9.9 }).letters, Z, { dy: 4.8 }), f = mark.floor, p = f.attributes.position;
  for (let i = 0; i < p.count; i++) f.attributes.uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);
  put('CASIO', [mark.walls], cut); put('CASIO floor', [f], floor);

  // what closes the case behind the display, seen by nobody: dark, facing the dial
  const lid = new THREE.Mesh(face(grown(outer, -0.3), [], -0.22), F.dark.clone());
  lid.material.side = THREE.DoubleSide;
  out.add(lid);

  // each word beside its own button, in the watch's own axes: x changes sign with the half turn
  for (const [name, strokes] of Object.entries(buttons)) {
    const all = strokes.flat(), x = -all.reduce((s, q) => s + q[0], 0) / all.length, y = all.reduce((s, q) => s + q[1], 0) / all.length, [bx, by] = D.btnAt[name];
    if (x * bx < 9 || y * by < 2.5) report.warnings.push(`back: the word for the ${name} button is at (${x.toFixed(1)}, ${y.toFixed(1)}), not beside it`);
  }
  return { group };
}
