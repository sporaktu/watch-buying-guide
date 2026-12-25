// The case back of the Must's automatic, extra-large one: a plate with a wide flat bevel on all four sides, eight slotted screws standing in the bevel,
// two a side, brushed from 12 to 6. [R] WSTA0053-5, flattened by its eight screws (1.4 px off at the most).
// Built facing +Z in a group turned half a turn about the 12-6 line, as back.js does; z grows away from the case there.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, roundPoly, BRUSH_TILE, TAU } from '../../kit/geo.js';
import { script, sans } from './lettering.js';
import { engrave } from './engrave.js';
import { screws } from './back-gold.js';

// [words, middle x, foot of the line, cap height, length], mm. OOOOOOXX is the maker's own stand-in for the serial number.
const NAME = [0, 7.9, 3.0];
const WORDS = (no) => [['AUTOMATIC', 0, -3.07, 1.2, 9.3], ['WATER RESISTANT', 0, -5.1, 1.2, 13.7], ['SWISS MADE', -2.65, -7.07, 1.2, 10.05], [no, 5.9, -7.07, 1.2, 3.52], ['STAINLESS STEEL', 0, -9.14, 1.2, 13.6], ['OOOOOOXX', 0, -11.1, 1.2, 10.8]];

export function autoBack({ D, F, model, renderer, report }) {
  const group = new THREE.Group(), X = D.backX, Y = D.backY, EDGE = -D.backEdgeZ, TOP = -D.backZ, B = D.backBevel, r = D.backScrewR, ix = X - B, iy = Y - B, slope = (TOP - EDGE) / B; group.name = 'back'; group.rotation.y = Math.PI;
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  const height = (x, y) => TOP - slope * Math.max(0, Math.abs(x) - ix, Math.abs(y) - iy), at = [1, -1].flatMap((p) => [1, -1].flatMap((q) => D.backScrews.map(([x, y]) => [p * x, q * y])));
  const rim = roundPoly([[-X, -Y], [X, -Y], [X, Y], [-X, Y]], D.backR, 16);

  /** A flat face from its outline and the screw holes in it, with the lean (nx, ny). */
  const face = (line, nx, ny) => {
    const l = Math.hypot(nx, ny, 1), V = ([a, b]) => new THREE.Vector2(a, b), side = nx ? 0 : 1, sign = Math.sign(nx || ny);
    const holes = nx || ny ? at.filter(([x, y]) => { const u = [x, y]; return Math.sign(u[side]) === sign && u[side] * sign - (side ? iy : ix) > Math.abs(u[1 - side]) - (side ? ix : iy); }).map(([x, y]) => Array.from({ length: 40 }, (_, i) => [x + r * Math.cos(TAU * i / 40), y + r * Math.sin(TAU * i / 40)])) : [];
    const p = [...line, ...holes.flat()], g = new THREE.BufferGeometry(), area = ([a, b, c]) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap(([a, b]) => [a, b, height(a, b)]), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap(() => [nx / l, ny / l, 1 / l]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(([a, b]) => [b / BRUSH_TILE, a / BRUSH_TILE]), 2));
    g.setIndex(THREE.ShapeUtils.triangulateShape(line.map(V), holes.map((h) => h.map(V))).flatMap((t) => (area(t) > 0 ? t : [t[0], t[2], t[1]]))); return g;
  };
  // where the corner's mitre meets the rounded rim
  let m = B; while (Math.hypot(Math.max(0, ix + m - X + D.backR), Math.max(0, iy + m - Y + D.backR)) > D.backR) m -= 0.002;
  const plate = [face([[-ix, -iy], [ix, -iy], [ix, iy], [-ix, iy]], 0, 0)], part = (keep, by) => rim.filter(([x, y]) => keep(x, y)).sort(by);
  for (const s of [1, -1]) {
    plate.push(face([[s * ix, -iy], [s * (ix + m), -iy - m], ...part((x, y) => s * x - ix > Math.abs(y) - iy + 1e-3, (p, q) => p[1] - q[1]), [s * (ix + m), iy + m], [s * ix, iy]], s * slope, 0));
    plate.push(face([[-ix, s * iy], [-ix - m, s * (iy + m)], ...part((x, y) => s * y - iy > Math.abs(x) - ix + 1e-3, (p, q) => p[0] - q[0]), [ix + m, s * (iy + m)], [ix, s * iy]], 0, s * slope));
  }
  add(merge(plate), F.brushed, 'back plate');

  // the upright edge, with a fine polished break where the bevel starts, up into the case
  const n = rim.length, out = rim.map((p, i) => { const a = rim[(i + n - 1) % n], b = rim[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), wall = [[0, -0.25], [0, EDGE - 0.05], [0.012, EDGE - 0.015], [0.04, EDGE + 0.02]];
  add(gridGeo(wall.length, n, (i, j, o) => { o[0] = rim[j][0] - out[j][0] * wall[i][0]; o[1] = rim[j][1] - out[j][1] * wall[i][0]; o[2] = wall[i][1]; }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true, flip: true }), F.polished, 'back edge');
  for (const [g, f, name] of screws(at.map(([x, y], i) => [x, y, 0.5 + 1.37 * i]), r, height, 1, F)) add(g, f, name);

  const { mesh, own } = engrave({ W: 2 * ix - 0.4, H: 2 * iy - 0.4, top: TOP, F, renderer, words: (x, grow) => {
    script(x, ...NAME, grow); for (const [t, cx, y, cap, w] of WORDS(model.no)) sans(x, t, cx, y - grow / 2, cap + grow, w + grow, 0.13 + grow);
  } }); group.add(mesh);
  report.back = { triangles: group.children.reduce((s, o) => s + (o.geometry.index || o.geometry.attributes.position).count / 3, 0) };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
