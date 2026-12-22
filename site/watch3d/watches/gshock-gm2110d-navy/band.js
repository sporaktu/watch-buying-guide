// The GM-2110D's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link is
// drawn. bracelet.js and clasp.js both build from solveBand(). Marks as in dims.js; what was read where: research/watch3d/
// gshock-gm2110d-navy.md.
//
// How the real one is made: every LINK is one piece the full width of the bracelet. At its end towards the watch two HORNS stand
// either side of a notch; at its other end a narrower, lower TAB goes into the next link's notch, and one spring bar through
// horns and tab is the hinge. So the chain bends once a link, at the pins, as kit/knuckle.js lays out. The notch is longer than
// the tab: past each tab there is a slot right through the bracelet, as on the real watch.
// Six links hang from the end link at 12 and five from the one at 6, and a clasp link after each, so the clasp is not in the
// middle. kit/loop.js solves two equal halves and cannot describe that; the solver here is this watch's own.
import { D } from './dims.js';
import { knuckleLink, checkBand, placeLink } from '../../kit/knuckle.js';

export const DEG = Math.PI / 180;

export const BAND = {
  pitch: 10.6,            // [R] pin to pin, HWG's flat bracelet: 56.2 px at 5.29 a mm (56, 55, 57, 55, 57)
  links12: 6, links6: 5,  // [R] counted on HWG and on TK's side picture: they agree
  pin0: D.linkPin,        // the hinge between an end link and the first link: from the end link's own geometry (dims.js)
  heading0: D.linkHeading,
  r: 1.65,                // [R] a horn's round end: half the thickness of 3.3 (WEBC side)
  tabR: 1.15,             // [R] the tab's round end, lower than the horns' (it ends 2.5 past the horns' line)
  gap: 0.35,              // [E] between a body's end and the next horns, at the pin line; HWG shows 0.7 with the bracelet pulled straight
  notch: 2.3,             // [R] from a link's pin to the foot of its notch: 3.8 deep, less the horn's 1.5
  tabW: 10.1,             // [R] the notch and the tab, the same on every link
  widths: [[-13, 25.9], [0, 23.7], [5.3, 22.7], [10.6, 21.2], [15.9, 20.4], [21.2, 19.3]],   // [R] full width at a distance from the first pin; the same from there on
  coverLen: 31.2, coverR: 58, coverW: 20.8,   // [R] the clasp's cover along the band and across; its bend [E]
  out12: 7.9, out6: 8.3,  // [R] from the cover's edge to the hinge of the clasp link at each end
  // How the turn is shared out, degrees: at the hinges from the end link to the clasp link, and at the cover's edge. The smoothest
  // sharing that brings both sides to a level clasp, found by least squares over all fifteen bends (with links of this length and
  // a clasp this long there is little choice); solveBand() trims it so that the loop closes exactly. TK's side picture shows 14 to 25.
  turns12: [17.2, 18.1, 18.4, 17.7, 15.7, 12.7, 9.2], turns6: [10.2, 11.2, 12.7, 15.1, 18.2, 21.8],
  edge12: 5.7 * DEG, edge6: 25.4 * DEG,   // [E] the clasp links' bend at the cover: at 6 it is the hinge of the blades, under the cover's end
  maxTurn: 26 * DEG,      // more than a link can bend
};

/** Full width of the band at a distance s along the chain from an end link's pin. */
export function bandWidth(s, o = BAND) {
  const w = o.widths;
  if (s <= w[0][0]) return w[0][1];
  for (let i = 1; i < w.length; i++) if (s <= w[i][0]) { const t = (s - w[i - 1][0]) / (w[i][0] - w[i - 1][0]); return w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t; }
  return w[w.length - 1][1];
}

/** One side: its links from the end link's pin, then the clasp link's own direction, last. a leans the turns towards the watch (+) or the clasp (-). */
function side(o, shares, a, last) {
  const N = shares.length - 1, total = last - o.heading0, w = shares.map((v, k) => v * (1 + a * Math.cos(Math.PI * k / N)));
  const sum = w.reduce((x, y) => x + y, 0), pins = [[...o.pin0]], turns = w.map(v => total * v / sum), heading = [];
  let h = o.heading0;
  for (let k = 0; k < N; k++) { h += turns[k]; heading.push(h); const p = pins[k]; pins.push([p[0] + o.pitch * Math.cos(h), p[1] + o.pitch * Math.sin(h)]); }
  return { pins, turns, heading, last };
}

/** The clasp from hinge to hinge, laid from the 12 side: the points of its pin line and where the cover lies. */
function clasp(o, from) {
  const bend = o.coverLen / o.coverR, h0 = -Math.PI + bend / 2, step = (p, d, h) => [p[0] + d * Math.cos(h), p[1] + d * Math.sin(h)];
  const a = step(from, o.out12, h0 + o.edge12);
  // the cover's arc runs from a, turning clockwise seen from +X, about a centre on the wrist side
  const c = [a[0] + o.coverR * Math.sin(h0), a[1] - o.coverR * Math.cos(h0)], at = (t) => { const h = h0 - bend * t; return [c[0] - o.coverR * Math.sin(h), c[1] + o.coverR * Math.cos(h)]; };
  const b = at(1), end = step(b, o.out6, h0 - bend - o.edge6);
  return { a, b, c, at, end, h0, h1: h0 - bend, bend };
}

/**
 * Solve the loop and check it. Everything in the (y, z) plane.
 *   s12, s6   { N, pins, turns, heading, last }: each side as its own chain running from the watch to the clasp, both written with y
 *             growing AWAY from the watch (the 6 o'clock side is turned half a turn about Z when it is built). pins[k] is link k's
 *             hinge towards the watch, heading[k] its direction; pins[N] and last are the clasp link's.
 *   clasp     { a, b, c, at(t), h0, h1, bend } in the 12 side's own (y, z): the cover's pin line is an arc about c from a (its 12
 *             end) to b (its 6 end); at(t) a point on it, t 0 to 1.
 */
export function solveBand(o = BAND) {
  const failures = [], need = (ok, t) => { if (!ok) failures.push(t); };
  const bend = o.coverLen / o.coverR;
  const err = (a, b) => {
    const p = side(o, o.turns12, a, -Math.PI + bend / 2 + o.edge12), q = side(o, o.turns6, b, -Math.PI + bend / 2 + o.edge6), c = clasp(o, p.pins[o.links12]), e = q.pins[o.links6];
    return [c.end[0] + e[0], c.end[1] - e[1], p, q, c];      // the 6 side's y is counted the other way
  };
  let a = 0, b = 0;
  for (let i = 0; i < 60; i++) {
    const f = err(a, b), d = 1e-5, fa = err(a + d, b), fb = err(a, b + d);
    const A = (fa[0] - f[0]) / d, B = (fb[0] - f[0]) / d, C = (fa[1] - f[1]) / d, E = (fb[1] - f[1]) / d, det = A * E - B * C;
    if (Math.abs(det) < 1e-9) break;
    const da = (-f[0] * E + f[1] * B) / det, db = (-A * f[1] + C * f[0]) / det, k = Math.min(1, 0.3 / Math.max(Math.abs(da), Math.abs(db), 1e-9));
    a += da * k; b += db * k;
  }
  const [ey, ez, p, q, c] = err(a, b);
  need(o.turns12.length === o.links12 + 1 && o.turns6.length === o.links6 + 1, 'the bends are not one a hinge');
  need(Math.hypot(ey, ez) < 0.01, `the bracelet's loop cannot close: its ends miss by ${ey.toFixed(2)}, ${ez.toFixed(2)}`);
  const r = (v, n = 2) => +v.toFixed(n), bands = [];
  for (const [name, S] of [['12', p], ['6', q]]) {
    S.turns.forEach((t, k) => { need(t < 0, `${name} side: joint ${k} bends backwards`); need(Math.abs(t) <= o.maxTurn, `${name} side: joint ${k} bends ${(Math.abs(t) / DEG).toFixed(1)} degrees`); });
    for (let k = 1; k < S.pins.length; k++) need(Math.abs(Math.hypot(S.pins[k][0] - S.pins[k - 1][0], S.pins[k][1] - S.pins[k - 1][1]) - o.pitch) < 1e-9, `${name} side: pins ${k - 1} and ${k} are not a pitch apart`);
    // The kit's check of a smooth band, on the links' bodies. A body is one piece the full width, so both of its rows are the same
    // profile; the tab, which really is lower, is not part of the outer face and is left out.
    const L = { pins: S.pins, heading: S.heading, headHeading: S.last, turns: S.turns.slice(1), opts: { pitch: o.pitch } };
    const outer = linkFrame(S, o).map((v, k) => placeLink(L, k, v.outer));
    const chk = checkBand(L, { outer, centre: outer, thickness: 2 * o.r, turn0: S.turns[0] });
    bands.push(chk);
    chk.failures.forEach(t => need(false, `${name} side: ${t}`));
  }
  const all = [...p.pins, ...q.pins, c.at(0.5)], low = Math.min(...all.map(v => v[1])), wide = Math.max(...all.map(v => v[0]));
  need(low < -40 && low > -75, `the loop's lowest pin is at ${low.toFixed(1)}`);
  const round = 2 * (D.linkPin[0]) + o.pitch * (o.links12 + o.links6) + o.out12 + o.out6 + o.coverLen;
  const summary = { failures, pin0: [...o.pin0], seam: [0, r(c.at(0.5)[1], 3)], pins: p.pins.length + q.pins.length, links: o.links12 + o.links6 + 2, length: r(round, 1), lean: [r(a, 3), r(b, 3)],
    maxTurnDeg: r(Math.max(...[...p.turns, ...q.turns].map(Math.abs)) / DEG, 1), turns12: p.turns.map(t => r(t / DEG, 1)), turns6: q.turns.map(t => r(t / DEG, 1)),
    claspMiddle: r((c.a[0] + c.b[0]) / 2), widest: r(wide), lowest: r(low), band: bands.map(k => ({ ripple: k.ripple.worst, step: k.step, seam: k.seam.outer })) };
  return { s12: { N: o.links12, ...p }, s6: { N: o.links6, ...q }, clasp: c, failures, summary };
}

/** The side profiles of one side's links from the kit, each made for the turns at its own two pins: [{ outer, top(s), under(s), sF }]. */
export function linkFrame(S, o = BAND) {
  return S.heading.map((_, k) => knuckleLink({ pitch: o.pitch, r: o.r, gap: o.gap, bendA: Math.abs(S.turns[k]), bendB: Math.abs(S.turns[k + 1]), lipTop: 0.55, lipUnder: 0.5 }));
}
