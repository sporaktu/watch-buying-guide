// The Tsuyosa's end link: one polished piece that fills the notch between the lugs, runs down over them in the bracelet's own arc and
// holds the first pin; under it the quick-release spring bar in two cut-outs. Plain geometry, no canvas: it runs in node.
import { D } from './dims.js';
import { BAND } from './band.js';
import { roundCorners } from '../../kit/link.js';
import { sheet, surf, plate, ribbon, dark } from './links.js';

export const CROWN = 0.08;   // [E] the centre row's soft bow from side to side: the lights on Citizen's front picture bend by about this
const X = BAND.centreW / 2, IN = D.notchY + 0.05;
// The top, from the notch's inner end to just past the pin: its direction (radians) along its length s, fitted to seven points on the
// side pictures, none of them more than 0.05 off [R].
const HEAD = [-0.38009, -0.048992, -0.0095943, 0.0000789], LONG = 8.406, TOP0 = [19.15, 6.75];
const TOP = (() => {
  const n = 28, m = 8, pts = [[...TOP0]], h = (s) => HEAD[0] + s * (HEAD[1] + s * (HEAD[2] + s * HEAD[3]));
  let [y, z] = TOP0;
  for (let i = 0; i < n * m; i++) {
    const d = LONG / (n * m), a = h((i + 0.5) * d);
    y += Math.cos(a) * d; z += Math.sin(a) * d;
    if (i % m === m - 1) pts.push([y, z]);
  }
  return pts;
})();
// [R] the flat wrist side, 1.0 under the pin and 24 degrees off level: from the crease before the lugs' feet to the rounded tip
const HEEL = [21.3, 0.92], TIP = [25.007, -0.717], TIP_R = 0.75;
const CREASE = [20.7, 1.18], DEEP = [IN, 2.75];                        // [R] before it the underside climbs into the notch (abtw 8, the maker's back)
const CUT = { x: 2.1, y0: 19.95, y1: 21.42, z: 4.4 };                  // [R] the two cut-outs over the spring bar
// [R] the spring bar's place along the band; [E] its height: its tips must sit inside the lugs, whose underside is at 2.5 there
const PIN = { y: 20.8, z: 3.3, r: 0.58, neck: 0.42, tab: 2.62, tabR: 0.36 };

/** The end link's side outline, closed and anticlockwise: what the first links and the light are checked against. */
export const END = roundCorners([[HEEL[0], HEEL[1]], [...TIP, TIP_R, 9], ...TOP.slice().reverse(), [...DEEP], [...CREASE]]);

export function addEndLink(K) {
  const tip = END.slice(1, 11), top = [...TOP, ...tip.slice().reverse()], edge = 0.1;       // the skin, from the notch round the tip
  const nor = top.map((_, i) => {
    const a = top[Math.max(0, i - 1)], b = top[Math.min(top.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
  });
  const cols = [[-X, edge], [-X + 0.03, edge * 0.45], [-X + edge, 0], ...[-3, -2, -1, 0, 1, 2, 3].map(k => [k / 4 * X, 0]), [X - edge, 0], [X - 0.03, edge * 0.45], [X, edge]];
  const light = (i) => { const k = i / (top.length - 1); return k < 0.8 ? 1 : 1 - 0.6 * (k - 0.8) / 0.2; };
  K.add('polishedAO', sheet(top.length, cols.length, (i, j, o) => {
    const [x, d] = cols[j], q = d + CROWN * (x / X) ** 2;
    o[0] = x; o[1] = top[i][0] - nor[i][0] * q; o[2] = top[i][1] - nor[i][1] * q;
  }, (i, j, t) => { t[0] = i * 0.3; t[1] = cols[j][0]; }, (x, y, z) => [0, y - 19, z + 1], { grey: light }));
  // the wrist side: a flat brushed panel, whole beyond the cut-outs and as a tongue between them, then the climb into the notch
  const flat = (a, b, x0, x1, grey = 1) => K.add('brushedAO', ribbon([a, b], x0, x1, [0, 0, -1], grey));
  const under = [DEEP, CREASE, HEEL, TIP], line = (y) => {
    let k = 1;
    while (k < 3 && y > under[k][0]) k++;
    const [a, b] = [under[k - 1], under[k]];
    return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
  };
  const at = (y) => [y, line(y)], last = tip[0], x = X - 0.03;
  flat(at(CUT.y1), last, -x, x); flat(at(CREASE[0]), at(CUT.y1), -CUT.x, CUT.x);
  flat(at(CUT.y0), at(CREASE[0]), -CUT.x, CUT.x, 0.8); flat(at(IN), at(CUT.y0), -x, x, 0.55);
  // dark inside the hair of air round it, so that no daylight comes up between end link and case
  dark(K, [[IN - 0.15, 4.9], [IN + 0.25, 4.85], [IN + 0.25, 5.5], [IN - 0.15, 5.6]], -D.notchHalf - 0.04, D.notchHalf + 0.04);
  for (const s of [-1, 1]) {
    const slit = [s * (X - 0.2), s * (D.notchHalf + 0.04)];
    dark(K, [[IN - 0.15, 4.9], [21.2, 4.5], [22.2, 3.3], [22.2, 3.9], [21.4, 4.7], [IN - 0.15, 5.6]], Math.min(...slit), Math.max(...slit));
    // the side face, grey satin like the links' own, with the cut-out taken from it
    const cut = [[CUT.y0, CUT.z], [CUT.y1, CUT.z]];
    K.add('brushedAO', plate([at(CUT.y1), ...tip, ...TOP.slice().reverse(), at(IN), at(CUT.y0), ...cut], s * (X - 0.004), s, 0.42));
    const a = s * CUT.x, b = s * x, [x0, x1] = [Math.min(a, b), Math.max(a, b)];
    K.add('brushedAO', plate([at(CUT.y0), at(CREASE[0]), at(CUT.y1), [CUT.y1, CUT.z], [CUT.y0, CUT.z]], a, s, 0.4));
    K.add('brushedAO', ribbon([[CUT.y1, CUT.z], at(CUT.y1)], x0, x1, [0, -1, 0], 0.4));
    K.add('brushedAO', ribbon([[CUT.y0, CUT.z], at(CUT.y0)], x0, x1, [0, 1, 0], 0.4));
    K.add('brushedAO', ribbon([[CUT.y0, CUT.z], [CUT.y1, CUT.z]], x0, x1, [0, 0, -1], 0.2));
    // the spring bar: a barrel, a neck and the tip that sits in the lug; and the tab a finger nail draws it back by
    const { r, neck } = PIN, run = [[2.0, r], [3.55, r], [3.62, neck], [3.8, neck], [3.87, r - 0.06], [4.1, r - 0.06], [4.18, neck], [D.notchHalf + 0.35, neck]];
    for (let k = 1; k < run.length; k++) K.add('polishedAO', surf(21, 2, (i, j) => {
      const p = run[k - 1], q = run[k], m = j ? q : p, dx = q[0] - p[0], dr = q[1] - p[1], t = i / 20 * 2 * Math.PI;
      return [s * m[0], PIN.y + m[1] * Math.cos(t), PIN.z + m[1] * Math.sin(t), -s * dr, dx * Math.cos(t), dx * Math.sin(t), 0, 0, 0.7 - 0.25 * Math.sin(t)];
    }));
    const tab = [[PIN.tabR, 3.1], [PIN.tabR, 1.96], [PIN.tabR - 0.1, 1.84], [0.001, 1.8]];
    K.add('polishedAO', surf(17, tab.length, (i, j) => {
      const t = i / 16 * 2 * Math.PI, [q, z] = tab[j], c = Math.cos(t), k = Math.sin(t), n = [0, 0, 0.7, 1][j];
      return [s * PIN.tab + q * c, PIN.y - 0.1 + q * k, z, (1 - n) * c, (1 - n) * k, -n - 1e-6, 0, 0, 0.9];
    }));
  }
}
