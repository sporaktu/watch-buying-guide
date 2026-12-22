// The titanium bracelet: end links cut from flat facets, the U-shaped first links, and nine pairs of outer bars and nine
// middle bars on each half. The outer bars' tops slope down to the outside; every bar has a bright bevel at its end toward
// the case and turns about a pin inside its neighbour's round end, so the band stays smooth when it bends (band.js).
// The 12 half is built; the 6 half is the same turned half round, as on the real watch.
import * as THREE from '../../vendor/three.module.js';
import { merge, DEG } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { linkBends } from '../../kit/knuckle.js';
import { polyGap } from '../../kit/link.js';
import { BAND, solveBand, linkSides, bandWidth, rowsAt } from './band.js';
import { D } from './dims.js';
import { solid, planeOf, plane } from './solid.js';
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
  // the two slots in its underside for the spring bar, dark in the maker's picture of the back
  const slope = Math.atan2(lo[2] - 0.95, lo[1] - 0.25 - 21.8), g = [];
  for (const x of [7.9, -7.9]) { const h = new THREE.Shape(); h.moveTo(-0.85, -1.9); h.lineTo(0.85, -1.9); h.lineTo(0.85, 0.9); h.absarc(0, 0.9, 0.85, 0, Math.PI, false); const q = new THREE.ShapeGeometry(h, 8); q.rotateX(Math.PI); q.rotateX(slope); const y = 22.6; q.translate(x, y, 0.75 + (y - 21.8) * (lo[2] - 0.95) / (lo[1] - 0.25 - 21.8) - 0.015); g.push(q); }
  return [new THREE.Mesh(s.face, F.ti), new THREE.Mesh(s.edge, F.edge), new THREE.Mesh(merge(g), F.gap)];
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
  }
  // no bar may run into the next one of its row
  for (const [row, list] of Object.entries(sides)) for (let k = 0; k + 1 < list.length; k++) { const g = polyGap(list[k], list[k + 1]); if (g < 0.05) report?.warnings.push(`bracelet: ${row} bars ${k} and ${k + 1} are ${g.toFixed(2)} mm apart`); }
  const group = new THREE.Group(), twelve = new THREE.Group(), six = new THREE.Group();
  twelve.name = 'links 12'; six.name = 'links 6'; six.rotation.z = Math.PI;
  for (const m of [...meshes(all, F, 'links'), ...endLink(F)]) { m.receiveShadow = true; m.castShadow = m.material === F.ti; twelve.add(m); six.add(m.clone()); }
  group.add(twelve, six);
  return { group };
}
