// DV8 Offroad's roof rack RRBR-02 for the four-door hard top: 90.5 by 44.5 in. [M]. Four rails of cut sheet with the name through them, eight bars
// across, arms down to the header's bolts in front, and two clamps a side that hook over the hard top's edge. Rail height and bar places off DV8's pictures [P].
import { Bag, circle } from '../../bag.js';
import { plate, roundBox, loft } from '../../shapes.js';
import { strap, slot, dv8, hex } from './hardware.js';

const X0 = 1086, X1 = X0 + 2299, W = 565, FOOT = 1496, H = 72, T = 4;
/** A rail `w` long, seen from outside, its middle on 0 and its foot on y = 0. fill: what is cut through it, along the rail. */
function rail(w, marks, ends = false) {
  const holes = [], y = H / 2 + 2, step = 142, n = 2 * Math.floor((w / 2 - 78) / step) + 1, busy = (x) => marks.some(m => Math.abs(x - m) < 100);
  for (const m of marks) holes.push(...dv8(m, y, 36));
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * step; if (busy(x)) continue; holes.push(ends ? slot(x, y, 104, 16) : slot(x, y, 112, 25, 6)); if (ends && i < n - 1 && !busy(x + step)) for (const s of [-1, 1]) holes.push(circle(x + step / 2, y + s * 15, 8, 20)); }
  return plate([[-w / 2, 0, 3], [w / 2, 0, 3], [w / 2, H, 5], [-w / 2, H, 5]], T, { e: 0.9, corner: 3, n: 1, steps: 3, back: true, holes });
}
export function build(M) {
  const B = new Bag(M, 'rack'), L = X1 - X0, mid = (X0 + X1) / 2;
  for (const s of [1, -1]) {
    // each side leans in a little; its foot is folded in, and the bars lie on the fold
    B.add(rail(L, [-4 * 142, 4 * 142]).rotateX(-0.06).rotateY(s > 0 ? 0 : Math.PI).translate(mid, FOOT, s * W), 'hammer'); B.add(roundBox(L - 8, T, 34, 1, 1).translate(mid, FOOT + 2, s * (W - 14)), 'hammer');
    for (const [x, turn] of [[X0, -Math.PI / 2], [X1, Math.PI / 2]]) if (s > 0) { B.add(rail(2 * W + 6, [0], true).rotateX(-0.06).rotateY(turn).translate(x, FOOT, 0), 'hammer'); B.add(roundBox(34, T, 2 * W - 8, 1, 1).translate(x + (turn < 0 ? 15 : -15), FOOT + 2, 0), 'hammer'); }
    for (const x of [X0 + 2, X1 - 2]) { B.add(roundBox(9, H + 3, 9, 3, 1).translate(x, FOOT + H / 2, s * (W - 0.5)), 'hammer'); for (const y of [18, 56]) B.add(hex(4.6).rotateY(s > 0 ? 0 : Math.PI).translate(x + (x < mid ? 20 : -20), FOOT + y, s * (W + 3)), 'satin'); }
    // in front: a folded box over the header's bolts, and out of it an arm that leans back and outwards to the rail's corner. Each is steel folded
    // along straight lines, so its sides are flat and meet in creases [P]
    const N = [0.83, -0.56], ring = ([x, y, z, w, d]) => [[x, y, s * (z - w)], [x, y, s * (z + w)], [x + N[0] * d, y + N[1] * d, s * (z + w)], [x + N[0] * d, y + N[1] * d, s * (z - w)]], folded = (R) => { const g = loft(R.map(ring), { r: 3, steps: 2 }).toNonIndexed(); g.computeVertexNormals(); return g; };
    B.add(folded([[958, 1341, 474, 39, 14], [961, 1347, 475, 39, 18], [986, 1394, 488, 38, 34], [1016, 1436, 508, 32, 40], [1021, 1438, 509, 31, 36]]), 'hammer');
    B.add(folded([[1010, 1420, 505, 28, 30], [1041, 1468, 521, 28, 32], [1074, 1512, 540, 26, 30], [1077, 1566, 546, 22, 22], [1079, 1569, 546, 21, 18]]), 'hammer');
    for (const [x, y, z] of [[1090, 1546, 568.5], [1080, 1503, 563], [1052, 1458, 547], [1024, 1420, 539]]) B.add(hex(5.4).rotateY(s > 0 ? 0 : Math.PI).translate(x, y, s * z), 'satin');
    // behind: a stand bolted to the rail, and a clamp from under it over the roof's edge
    for (const x of [2664, 3216]) {
      B.add(plate([[-46, -42, 6], [46, -42, 6], [34, 40, 5], [-34, 40, 5]], 5, { e: 1.2, corner: 5, n: 1, back: true }).rotateY(s > 0 ? 0 : Math.PI).translate(x, FOOT + 6, s * 571), 'hammer'); for (const a of [-17, 17]) B.add(hex(6).rotateY(s > 0 ? 0 : Math.PI).translate(x + a, FOOT + 22, s * 576), 'satin');
      B.add(strap([[x, 1470, s * 545], [x, 1468, s * 632], [x, 1444, s * 676], [x, 1410, s * 706], [x, 1392, s * 722], [x, 1362, s * 731]], 76, 4.5, { up: [1, 0, 0], r: 12 }), 'hammer'); B.add(strap([[x, 1465.5, s * 548], [x, 1463.5, s * 632]], 80, 5, { up: [1, 0, 0] }), 'rubber');
    }
  }
  for (let i = 1; i <= 8; i++) { const x = X0 + L * i / 9; B.add(roundBox(26, 26, 2 * W - 12, 3, 2).translate(x, FOOT + 17, 0), 'hammer'); B.both(hex(4).rotateX(-Math.PI / 2).translate(x, FOOT + 30, W - 24), 'satin'); }
  return B.done();
}
