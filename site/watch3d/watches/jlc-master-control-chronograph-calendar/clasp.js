// The folding clasp, closed: two curved brushed plates that meet at a seam under a polished tile with the JL emblem, polished
// flanks with two push-buttons and a screw each a side, and the folded blades on the wrist side. Built round the seam in polar
// form: `a` runs along the bracelet from the seam (mm on the pins' line), `h` is the height above that line, out from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
import { bendShape, bothHalves, gather, sheet } from './solids.js';
import { JL, markShapes, placeMark } from './logo.js';
import { insetPoly } from '../../kit/geo.js';

const W = BAND.claspWidth / 2, TOP = 2.12, LOW = -1.28, ROUND = 0.42;     // [R] half width; plate's face and the flanks' lower edge; [E] the polished edge between
const SEAM = 0.03, TILE = { a: BAND.tile[0] / 2, x: BAND.tile[1] / 2, gap: 0.16 };
const BUTTON_AT = 3.1, SCREW_AT = 9.9;                                    // [R] mm from the seam (monochrome-bracelet-endon-1.jpg)

export function buildClasp({ F, report }) {
  const group = new THREE.Group(), c = solveBand().clasp, R = c.R, cz = c.seam[1] + R, L = BAND.claspHalf;
  const at = (x, a, h) => { const t = a / R, q = R + h; return [x, q * Math.sin(t), cz - q * Math.cos(t)]; };
  const down = (a) => [0, Math.sin(a / R), -Math.cos(a / R)];
  const bin = gather(), mix = (p, q, t) => p + (q - p) * t;
  const face = (x0, x1, a0, a1, h, mat, n = 14, jitter = 0.2) => bin.put(mat, sheet(n, 3, (u, v) => at(mix(x0, x1, v), mix(a0, a1, u), h), down((a0 + a1) / 2), { grain: 'u', size: [a1 - a0, x1 - x0], jitter }));

  // The plate's face, brushed along the bracelet, with the tile's opening cut out of it.
  const xf = W - ROUND, xt = TILE.x + TILE.gap, ac = TILE.a + TILE.gap;
  face(-xf, xf, ac, L - 0.12, TOP, 'brushed', 16);
  face(xt, xf, SEAM, ac, TOP, 'brushed', 10); face(-xf, -xt, SEAM, ac, TOP, 'brushed', 10);
  // Its lower edge at the outer end sweeps up in a round, as on the open clasp's picture.
  const low = (a) => { const d = a - (L - 2.4); return d <= 0 ? LOW : LOW + 2.2 * (1 - Math.sqrt(Math.max(0, 1 - (d / 2.4) ** 2))); };
  const along = [...Array.from({ length: 13 }, (_, i) => mix(SEAM, L - 2.4, i / 12)), ...Array.from({ length: 10 }, (_, i) => L - 2.4 + 2.4 * Math.sin((i + 1) / 10 * Math.PI / 2))];
  for (const s of [1, -1]) {
    // the rounded polished edge, then the polished flank, very slightly full so light slides along it
    bin.put('polished', sheet(0, 7, (a, v) => { const t = v * Math.PI / 2; return at(s * (xf + ROUND * Math.sin(t)), a, TOP - ROUND * (1 - Math.cos(t))); }, [s * 0.7, 0, -0.7], { us: along.filter(a => a <= L - 0.1), grain: 'u' }));
    bin.put('bright', sheet(0, 7, (a, v) => at(s * (W + 0.05 * Math.sin(v * Math.PI)), a, mix(TOP - ROUND, low(a), v)), [s, 0, 0], { us: along, grain: 'u' }));
    bin.put('polished', sheet(0, 2, (a, v) => at(s * mix(W, W - 1.05, v), a, low(a)), [0, 0, 1], { us: along }));
    bin.put('satin', sheet(0, 2, (a, v) => at(s * (W - 1.05), a, mix(TOP - 0.4, low(a), v)), [-s, 0, 0], { us: along }));
  }
  // The end towards the links: a polished lip, then a wall down behind the half link.
  bin.put('polished', sheet(5, 2, (u, v) => { const t = u * Math.PI / 2; return at(mix(-xf, xf, v), L - 0.12 + 0.12 * Math.sin(t), TOP - 0.12 * (1 - Math.cos(t))); }, [0, 0.6, -0.8]));
  bin.put('shadow', sheet(3, 2, (u, v) => at(mix(-xf, xf, v), L, mix(TOP - 0.12, LOW + 2.2, u)), [0, 1, 0]));
  bin.put('shadow', sheet(12, 2, (u, v) => at(mix(-W + 1, W - 1, v), mix(0, L - 0.2, u), TOP - 0.5), [0, 0, 1]));          // the plate's inside, and the tile's bed seen in its gap
  bin.put('shadow', sheet(8, 2, (u, v) => at(mix(-xt - 0.3, xt + 0.3, v), mix(-0.2, ac + 0.3, u), TOP - 0.3), [0, 0, -1]));
  for (const s of [1, -1]) for (const [x0, x1, h] of [[xt, W - 1.05, TOP - 0.5], [W - 1.05, W - 0.1, LOW + 0.1]]) bin.put('shadow', sheet(2, 2, (u, v) => at(s * mix(x0, x1, u), -0.01, mix(TOP - 0.1, h, v)), [0, 1, 0]));   // in the seam, no deeper than the plate and its flanks
  // Behind the seam, from the face and from the flanks: without these the buttons and blades show through its 0.06 mm.
  for (const s of [1, -1]) {
    bin.put('shadow', sheet(2, 2, (u, v) => at(s * mix(xt, xf + ROUND * 0.7, v), mix(-0.02, 0.3, u), TOP - 0.3), [0, 0, -1]));
    bin.put('shadow', sheet(2, 2, (u, v) => at(s * (W - 0.12), mix(-0.02, 0.3, u), mix(TOP - 0.3, LOW + 0.05, v)), [s, 0, 0]));
  }

  // A push-button and a screw in each flank.
  const turned = (mat, x0, x1, r0, r1, a, h, n = 32) => {
    const s = Math.sign(x1), g = new THREE.CylinderGeometry(s > 0 ? r1 : r0, s > 0 ? r0 : r1, Math.abs(x1 - x0), n); g.rotateZ(-Math.PI / 2);
    const p = at((x0 + x1) / 2, a, h); g.translate(...p); bin.put(mat, g);
  };
  const dome = (x, r, rise, a, h) => { const s = Math.sign(x); bin.put('polished', sheet(7, 29, (u, v) => { const t = v * 2 * Math.PI, q = r * Math.sin(u * Math.PI / 2), p = at(x + s * rise * Math.cos(u * Math.PI / 2), a, h); return [p[0], p[1] + q * Math.cos(t), p[2] + q * Math.sin(t)]; }, [s, 0, 0])); };
  for (const s of [1, -1]) {
    turned('shadow', s * (W - 0.2), s * (W + 0.06), 1.32, 1.32, BUTTON_AT, 0.32);
    turned('polished', s * (W - 0.2), s * (W + 0.28), 1.22, 1.22, BUTTON_AT, 0.32); turned('polished', s * (W + 0.28), s * (W + 0.42), 1.22, 0.86, BUTTON_AT, 0.32);
    turned('polished', s * (W + 0.42), s * (W + 0.92), 0.84, 0.84, BUTTON_AT, 0.32); dome(s * (W + 0.92), 0.84, 0.3, BUTTON_AT, 0.32);
    turned('shadow', s * (W - 0.2), s * (W + 0.055), 0.68, 0.68, SCREW_AT, 0.45); turned('polished', s * (W - 0.2), s * (W + 0.09), 0.6, 0.6, SCREW_AT, 0.45);
    const cut = new THREE.BoxGeometry(0.03, 1.1, 0.17); cut.rotateX(0.5); cut.translate(...at(s * (W + 0.1), SCREW_AT, 0.45)); bin.put('shadow', cut);
  }

  // The folded blades: two bars and a leaf between them, on hinges near each end. Shape read off the open clasp, folded flat here.
  const bar = (x0, x1, a0, a1, h0, h1, mat) => {
    const e = 0.14, n = 14; for (const [p, q, r, s, o] of [[x0 + e, h0, x1 - e, h0, [0, 0, 1]], [x0, h0 + e, x0 + e, h0, [-0.7, 0, 0.7]], [x1 - e, h0, x1, h0 + e, [0.7, 0, 0.7]], [x0, h1, x0, h0 + e, [-1, 0, 0]], [x1, h0 + e, x1, h1, [1, 0, 0]]])
      bin.put(mat, sheet(n, 2, (u, v) => at(mix(p, r, v), mix(a0, a1, u), mix(q, s, v)), o, { size: [a1 - a0, Math.hypot(r - p, s - q)], jitter: x0 * 0.13 }));
    bin.put(mat, sheet(2, 2, (u, v) => at(mix(x0, x1, u), a1, mix(h0, h1, v)), [0, 1, 0]));
  };
  for (const s of [1, -1]) bar(Math.min(s * 4.5, s * 7.4), Math.max(s * 4.5, s * 7.4), -0.01, 12.2, -1.2, -0.3, 'bright');
  bar(-4.1, 4.1, 0.09, 10.6, -1.05, -0.3, 'satin');                                                     // two leaves, their ends just apart
  const hinge = (a, h, r) => { const g = new THREE.CylinderGeometry(r, r, 2 * (W - 1.1), 28); g.rotateZ(Math.PI / 2); g.translate(...at(0, a, h)); bin.put('polished', g); };
  hinge(12.6, -0.45, 0.8);
  bothHalves(group, bin.meshes(F, 'clasp'));

  // The tile: polished, curved with the plates, its edges just broken. One piece over the seam.
  const tile = gather(), e = 0.16, up = TOP + 0.02;
  tile.put('bright', sheet(15, 9, (u, v) => at(mix(-TILE.x + e, TILE.x - e, v), mix(-TILE.a + e, TILE.a - e, u), up), down(0)));
  for (const s of [1, -1]) {
    tile.put('polished', sheet(15, 2, (u, v) => at(s * (TILE.x - e * (1 - v)), mix(-TILE.a + e * (1 - v), TILE.a - e * (1 - v), u), up - e * v), [s * 0.7, 0, -0.7]));
    tile.put('polished', sheet(2, 9, (u, v) => at(mix(-TILE.x + e * (1 - u), TILE.x - e * (1 - u), v), s * (TILE.a - e * (1 - u)), up - e * u), [0, s * 0.7, -0.7]));
  }
  // The emblem: a grained floor in a fine dark cut line, its uprights pointing to the 6 o'clock half. [R] endon-1: 8.0 wide on the 13.2 tile.
  const mark = placeMark(JL, 8.0, 0, -8.0 * 0.517 / 2), place = (h) => ([x, y]) => at(x, -y, h), n = ([, y]) => down(-y);
  // Seen from outside, below the wrist, +x is to the left, and the emblem's top to the right half of that: y is turned over, x is not, which keeps it unmirrored.
  tile.put('shadow', bendShape(markShapes(THREE, mark.map(p => ({ outer: insetPoly(p.outer, -0.07), holes: [] }))), 0.8, place(up + 0.02), n));
  tile.put('blasted', bendShape(markShapes(THREE, mark), 0.8, place(up + 0.04), n));
  group.add(...tile.meshes(F, 'clasp tile'));
  const wall = L - BAND.halfShows; if (wall < 10.6) report.warnings.push('clasp: the blades run into the half link');
  return { group };
}
