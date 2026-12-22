// The titanium bracelet: end links cut from flat facets, the U-shaped first links, and nine pairs of outer bars and nine
// middle bars on each half. The outer bars' tops slope down to the outside; every bar has a bright bevel at its end toward
// the case and turns about a pin inside its neighbour's round end, so the band stays smooth when it bends (band.js).
// The 12 half is built; the 6 half is the same turned half round, as on the real watch.
import * as THREE from '../../vendor/three.module.js';
import { merge, DEG, BRUSH_TILE } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { linkBends } from '../../kit/knuckle.js';
import { polyGap } from '../../kit/link.js';
import { BAND, solveBand, linkSides, bandWidth, rowsAt } from './band.js';
import { D } from './dims.js';
import { solid, planeOf, plane } from './solid.js';
import { strokes } from './logo.js';
import { bar, side, sideScrew, frame, lists, meshes } from './links.js';

export const BRACELET = BAND;

/** The end link: a wide middle facet and two sloping sides, each broken by the crease, cut round to the back ring. */
function endLink(F) {
  const top = D.endTop, cr = D.endCrease, cs = D.endCreaseSide, lo = D.endLow, ls = D.endLowSide, inside = [0, 24, 2], m = (p) => [-p[0], p[1], p[2]], along = [0, 1, -0.6], planes = [
    planeOf(top, cr, m(cr), inside, { grain: along }), planeOf(cr, lo, m(lo), inside, { grain: [0, 0.4, -1] }),
    ...[1, -1].flatMap(s => { const q = (p) => (s > 0 ? p : m(p)); return [planeOf(q(top), q(cr), q(cs), inside, { grain: along }), planeOf(q(cr), q(lo), q(ls), inside, { grain: [0, 0.4, -1] }), plane([s, 0, 0], D.endHalf, { grain: [0, 1, 0] })]; }),
    planeOf([-5, lo[1] - 0.25, lo[2] - 0.2], [5, lo[1] - 0.25, lo[2] - 0.2], [0, 21.8, 0.75], inside, { grain: [0, 1, 0] }),
    plane([0, 0, 1], D.bezelLowZ - 0.02, { hide: true }),
  ];
  const R = 21.95, n = 9, cuts = [];                              // the fan of pieces round the back ring
  for (let i = 0; i < n; i++) {
    const a0 = (55 + 70 * i / n) * DEG, a1 = (55 + 70 * (i + 1) / n) * DEG, am = (a0 + a1) / 2, h = R * Math.cos((a1 - a0) / 2);
    cuts.push([{ n: [Math.sin(a0), -Math.cos(a0), 0], d: 0 }, { n: [-Math.sin(a1), Math.cos(a1), 0], d: 0 }, { n: [-Math.cos(am), -Math.sin(am), 0], d: -h, show: true, grain: [0, 0, 1] }]);
  }
  const s = solid(planes, { bevel: 0.09, cuts });
  // its underside, as on the maker's picture of the back: a slot at each side with the spring bar in it, and 7759 twice
  const lean = [lo[1] - 0.25 - 21.8, lo[2] - 0.95], ll = Math.hypot(...lean), under = (x, y, lift) => { const t = (y - 21.8) / lean[0]; return [x, y + lift * lean[1] / ll, 0.75 + lean[1] * t - lift * lean[0] / ll]; };
  const slot = [], bar = [];
  for (const sx of [1, -1]) {
    const w = 1.01, y0 = 22.58, x0 = 8.46 + w, rim = [[D.endHalf - 0.1, -w], [D.endHalf - 0.1, w]]; for (let i = 0; i <= 12; i++) { const a = (90 + 15 * i) * DEG; rim.push([x0 + w * Math.cos(a), w * Math.sin(a)]); }
    const P = rim.map(([x, y]) => under(sx * x, y0 + y, 0.015)); for (let i = 1; i + 1 < P.length; i++) slot.push(...P[0], ...(sx > 0 ? P[i + 1] : P[i]), ...(sx > 0 ? P[i] : P[i + 1]));
    const g = new THREE.CylinderGeometry(0.62, 0.62, D.endHalf - 0.12 - 8.7, 20, 1); g.rotateZ(Math.PI / 2); g.translate(...under(sx * (D.endHalf - 0.12 + 8.7) / 2, y0 + 0.05, -0.5)); bar.push(g.toNonIndexed());
  }
  const gap = new THREE.BufferGeometry(); gap.setAttribute('position', new THREE.Float32BufferAttribute(slot, 3)); gap.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(slot.length / 3 * 2), 2)); gap.computeVertexNormals();
  const SEVEN = [[[0, 1], [0.56, 1], [0.2, 0]]], FIVE = [[[0.54, 1], [0.06, 1], [0.03, 0.56], [0.36, 0.6], [0.55, 0.44], [0.55, 0.2], [0.38, 0], [0, 0.04]]], NINE = [[[0.08, 0], [0.38, 0.06], [0.56, 0.42], [0.56, 0.78], [0.4, 1], [0.16, 1], [0, 0.8], [0, 0.6], [0.16, 0.42], [0.4, 0.42], [0.56, 0.6]]];
  const stamp = [SEVEN, SEVEN, FIVE, NINE].flatMap((c, i) => c.map(l => l.map(([a, b]) => [(a + i * 0.72 - 1.36) * 0.76, (b - 0.5) * 0.86])));
  const marks = [6.95, -6.95].map(x => strokes(stamp, 0.11, (a, b) => under(x + b, 23.78 + a, 0.014)));
  // the blasted ledge under the bezel: it shows as two dark corners beside the round bezel, as on the maker's front picture
  const z = D.bezelLowZ - 0.022, u = cr.map((v, i) => v - top[i]), w = cs.map((v, i) => v - top[i]), nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
  const k = (z - top[2]) / u[2], c0 = [top[0] + k * u[0], top[1] + k * u[1]], c1 = [D.endHalf - 0.02, top[1] + (nz * (top[2] - z) - nx * (D.endHalf - 0.02 - top[0])) / ny];
  const flat = [[c1[0], 18], c1, c0, [-c0[0], c0[1]], [-c1[0], c1[1]], [-c1[0], 18]], ledge = [], luv = [];
  for (let i = 1; i + 1 < flat.length; i++) for (const p of [flat[0], flat[i], flat[i + 1]]) { ledge.push(p[0], p[1], z); luv.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); }
  const shelf = new THREE.BufferGeometry(); shelf.setAttribute('position', new THREE.Float32BufferAttribute(ledge, 3)); shelf.setAttribute('uv', new THREE.Float32BufferAttribute(luv, 2)); shelf.computeVertexNormals();
  return [new THREE.Mesh(s.face, F.ti), new THREE.Mesh(s.edge, F.edge), new THREE.Mesh(shelf, F.tiBlast), new THREE.Mesh(gap, F.gap), new THREE.Mesh(merge(bar), F.steelDark), new THREE.Mesh(merge(marks), F.laserEdge)];
}

export function buildBracelet({ F = {}, report }) {
  const { L, failures, summary } = solveBand();
  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  const o = BAND, r = o.thicknessUp, bends = linkBends(L), all = lists(), e = o.endGap;
  const sides = { outer: [], middle: [] }, flat = (k, prof) => { const f = frame(L.pins[k], L.heading[k]); return prof.map(q => f(0, q.p[0], q.p[1]).slice(1)); };
  for (let k = 0; k < o.segments; k++) {
    const v = linkSides(L, k), put = frame(L.pins[k], L.heading[k]), row = (i, end) => (s) => rowsAt(bandWidth(k * o.pitch + s))[i][end], first = k === 0;
    const out = side(v, r, bends[k], o.pitch, 'round', o.pitch - r - e, { bright: 'a', bevel: o.bevel });
    const xin = (s) => row(1, 'x1')(s) + (first ? 0 : o.rowGap);
    bar(all, put, out, xin, row(2, 'x1'), { fall: o.fall, outer: 1, edge: [first ? 0 : 0.06, 0.1], at: k * 2 + 1 });
    bar(all, put, out, row(0, 'x0'), (s) => -xin(s), { fall: o.fall, outer: -1, edge: [0.1, first ? 0 : 0.06], at: k * 2 + 6 });
    const g = first ? o.rowGap : 0;                               // inside the U there is only a hairline
    const mid = side(v, r, bends[k], o.pitch, first ? r + 0.12 + 0.1 : r + e, 'round', { bright: first ? '' : 'a', bevel: o.bevel });
    sides.outer.push(flat(k, out)); sides.middle.push(flat(k, mid));
    bar(all, put, mid, (s) => row(1, 'x0')(s) + g, (s) => row(1, 'x1')(s) - g, { edge: [0.06, 0.06], at: k * 3 + 2 });
    if (first) bar(all, put, side(v, r, bends[k], o.pitch, 'round', r + 0.1, { bright: 'a', bevel: o.bevel }), row(1, 'x0'), row(1, 'x1'), { edge: [0, 0], at: 4, caps: [false, false] });
    // screws: on the maker's picture the U and the four links nearest the clasp have them
    if (first || k >= o.segments - 4) for (const sx of [1, -1]) sideScrew(all, put, sx * row(2, 'x1')(0), 0.1, -0.35, sx, { deg: 35 + k * 47 });
  }
  // what is dark behind the seams: a thin core along the pins
  for (let k = 0; k < o.segments; k++) {
    const put = frame(L.pins[k], L.heading[k]), w = bandWidth(k * o.pitch) / 2 - 0.8, w1 = bandWidth((k + 1) * o.pitch) / 2 - 0.8, h = 0.25;
    for (const z of [h, -h]) { const q = [[-w, 0], [w, 0], [w1, o.pitch], [-w1, o.pitch]], n = put(0, 0, Math.sign(z)).map((c, i) => c - put(0, 0, 0)[i]); for (const i of z > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { all.dark.P.push(...put(q[i][0], q[i][1], z)); all.dark.N.push(...n); all.dark.U.push(0, 0); } }
    for (const sx of [1, -1]) {   // its two sides, so that no daylight shows between the bars from the side
      const q = [[w, 0, -h], [w1, o.pitch, -h], [w1, o.pitch, h], [w, 0, h]].map(([x, s, z]) => put(sx * x, s, z)), n = [sx, 0, 0];
      for (const i of sx > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { all.dark.P.push(...q[i]); all.dark.N.push(...n); all.dark.U.push(0, 0); }
    }
  }
  // no bar may run into the next one of its row
  for (const [row, list] of Object.entries(sides)) for (let k = 0; k + 1 < list.length; k++) { const g = polyGap(list[k], list[k + 1]); if (g < 0.05) report?.warnings.push(`bracelet: ${row} bars ${k} and ${k + 1} are ${g.toFixed(2)} mm apart`); }
  const group = new THREE.Group(), twelve = new THREE.Group(), six = new THREE.Group();
  twelve.name = 'links 12'; six.name = 'links 6'; six.rotation.z = Math.PI;
  for (const m of [...meshes(all, F, 'links'), ...endLink(F)]) { m.receiveShadow = true; m.castShadow = m.material === F.ti; twelve.add(m); six.add(m.clone()); }
  group.add(twelve, six);
  return { group };
}
