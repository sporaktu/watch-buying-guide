// What stands on the dial: the applied 12, eight long daggers and two short ones, the JL emblem and four round lume plots.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { JL, markShapes, placeMark } from './logo.js';
import { facet } from './facets.js';

const Z = D.dialZ - 0.02;
/** A dagger on the +Y axis: a point towards the middle, widest at its outer end, a ridge along the top that rises to a hip. */
function dagger(tip, out, wide) {
  const w = wide / 2, low = Z + 0.13, top = D.dialZ + D.marker.h, hip = out - 0.36, a = [0, tip, low], n = [0, tip, low + 0.03], L = [-w, out, low], R = [w, out, low], H = [0, hip, top], down = (p) => [p[0], p[1], Z];
  const wall = (p, q, o) => facet(down(p), p, q, down(q), o, { n: [4, 1], bow: [1, 4] });
  return [facet(n, a, L, H, [-1, 0, 1], { bow: [2, 2] }), facet(n, a, R, H, [1, 0, 1], { bow: [2, 2] }), facet(H, H, L, R, [0, 1, 1], { bow: [2, 3], n: [4, 4] }), wall(a, L, [-1, 0, 0]), wall(a, R, [1, 0, 0]), wall(L, R, [0, 1, 0])];
}
// The 12: a plain bar and an open 2 with square ends, off the maker's picture (mm.py front -2 8 2 14).
const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const curve = (pts, n) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n).map(p => [p.x, p.y]);
const ONE = [[-1.07, 10.42], [-0.65, 10.42], [-0.65, 13.1], [-1.07, 13.1]];
const TWO = [
  [-0.06, 12.33], [0.26, 12.33],
  ...arc(0.705, 12.36, 0.445, 0.45, 176, 0, 16), ...curve([[1.15, 12.36], [1.12, 12.17], [1.0, 12.02], [0.72, 11.84], [0.3, 11.6], [0.03, 11.32], [-0.1, 11.02], [-0.13, 10.75]], 26).slice(1),
  [-0.13, 10.45], [1.49, 10.45], [1.49, 10.83], [0.25, 10.83],
  ...curve([[0.25, 10.83], [0.31, 11.02], [0.46, 11.2], [0.8, 11.42], [1.24, 11.7], [1.41, 11.92], [1.49, 12.2], [1.49, 12.36]], 26).slice(1), ...arc(0.715, 12.33, 0.775, 0.77, 2, 180, 26).slice(0, -1),
];
// One bevel at 45 degrees, as on the maker's picture: its lower edges mirror a dark card, which is what makes the 12 readable square on.
const solid = (shapes, h, bevel) => new THREE.ExtrudeGeometry(shapes, { depth: h - bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 12 }).translate(0, 0, Z);

export function buildMarkers({ F }) {
  const group = new THREE.Group(), list = [];
  for (let h = 1; h < 12; h++) {
    if (h === 6) continue;                              // the date ring has 6 o'clock's place
    const short = h % 3 === 0, turn = new THREE.Matrix4().makeRotationZ(-h * Math.PI / 6);
    for (const g of short ? dagger(D.marker.shortTip, D.marker.shortOut, D.marker.wide * 0.8) : dagger(D.marker.tip, D.marker.out, D.marker.wide)) list.push(g.applyMatrix4(turn));
  }
  const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = true; group.add(o); return o; };
  add('applied markers', merge(list), F.rhodium);
  const shape = (p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  add('applied 12', solid([shape(ONE), shape(TWO)], 0.32, 0.07), F.rhodium);
  add('applied emblem', solid(markShapes(THREE, placeMark(JL, D.emblem.w, 0, D.emblem.y)), 0.26, 0.05), F.rhodium);
  // Lume plots at 12, 3, 6 and 9, each a low dome inside the black ring the dial prints.
  const r = D.dot - 0.075, domes = [0, 90, 180, 270].map(d => { const g = new THREE.SphereGeometry(r, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1, 1, 0.42); const a = d * Math.PI / 180; g.translate(D.dotR * Math.sin(a), D.dotR * Math.cos(a), D.dialZ + 0.005); return g; });
  add('lume dots', merge(domes), F.lume);
  return { group };
}
