// The SeaQ's bracelet as a chain in the side plane (y, z), mm: where every pin and link lies. bracelet.js and clasp.js
// build their metal on it. Figures and their sources: research/watch3d/glashutte-original-seaq.md.
//
// Three rows. An outer link carries two pins that sit close together near its lug-side end; a centre link spans from
// one outer link's second pin to the next one's first. So the pins are 3.5 and 6.5 apart in turn, and the kit's solver
// (one pitch, both halves alike, seam at y = 0) does not fit. This one also takes a different link count in each half
// and slides the clasp off centre until it hangs level.
//
// Each half is solved in its own frame, y pointing away from the watch: the 12 o'clock half as it stands, the
// 6 o'clock half mirrored (y -> -y). A heading h points along (cos h, sin h); the outside of the band is at h + 90 deg.
import { D } from './dims.js';

const RAD = Math.PI / 180, DEG = 180 / Math.PI;

export const BAND = {
  segments: [7, 7],     // outer links between the end link and the clasp: [12 o'clock half, 6 o'clock half]
  pin0: [20.9, -0.6],   // the spring bar
  heading0: -28,        // deg; the first link leaves the lugs along their own slope
  firstPin: 6.05,       // spring bar to the first link's only screw
  pinA: 1.75,           // an outer link's two pins, from its lug-side end
  pinB: 5.25,
  outerLen: 9.86,
  pitch: 10.0,          // outer link to outer link, laid flat
  thickness: 3.4,       // both rows; the link ends are full rounds about it
  archR: 40,            // the links are bowed along the band to this radius: their middle line and wrist side...
  archTop: 28,          // ...and their outer face, which bows more [R, press-tbws-seaq-02: the wrist side is nearly straight]
  claspLen: 25,         // the clasp's cover: 24.7 to 25.2 on press-abtw-blue-crystal-J, straightened by its 18 mm width
  claspR: 150,          // the clasp is bowed too, much less
  claspIn: 1.65,        // the 12 o'clock half's last pin lies this far under the cover's edge
  claspOut: 3.3,        // the 6 o'clock half's last pin lies this far outside it, in the clasp's end piece
  widthLug: 20.0, widthClasp: 18.0,
  centreLug: 12.0, centreClasp: 11.0,
  taperLength: 58, taperOffset: 0,
  rowGap: 0.08,
  maxPivot: 24,         // deg at one pin
  maxKink: 7,           // deg between the outer faces of neighbouring links, and of the last link and the clasp, where they meet
  // How the turn is shared out: evenly, but less at the joints next to the clasp, which is nearly straight. So the band
  // runs into it without a corner.
  peak: 0.3, spread: 0.45, base: 0.55, peak2: 1, spread2: 0.18, second: -0.25,
};

const add = (p, h, u, v = 0) => [p[0] + u * Math.cos(h) - v * Math.sin(h), p[1] + u * Math.sin(h) + v * Math.cos(h)];

/** Bow of an outer link: height of its centreline over the line through its pins, at u from its lug-side end. */
export function outerBow(u, o = BAND) {
  const m = (o.pinA + o.pinB) / 2, e = (o.pinB - o.pinA) / 2;
  return (e * e - (u - m) * (u - m)) / (2 * o.archR);
}
/** Slope of its outer face there: the middle line's, and the crown's, which is centred on the link and not on its pins. */
const outerTopSlope = (u, o) => -(u - (o.pinA + o.pinB) / 2) / o.archR - (u - o.outerLen / 2) * (1 / o.archTop - 1 / o.archR);
/** Bow of a centre link, at u from its first pin; `span` is the distance between its pins. */
export function centreBow(u, o = BAND) {
  const span = o.pitch - (o.pinB - o.pinA);
  return u * (span - u) / (2 * o.archR);
}
/** How much further the outer face bows out than the middle line, `x` from the link's middle; nothing at `half`. */
export const crown = (x, half, o = BAND) => (half * half - x * x) / 2 * (1 / o.archTop - 1 / o.archR);

const joints = (o, side) => (Array.isArray(o.segments) ? o.segments[side] : o.segments);
const headOf = (o, side) => o.claspLen / 2 + (side === 0 ? -o.claspIn : o.claspOut);

// One joint: outer link k ends, the next begins. The whole turn T is given; how much of it falls on the first of the
// two pins is chosen so that the two outer links meet at one height.
function joint(o, b, h, T, last) {
  const span = o.pitch - (o.pinB - o.pinA), half = (o.pitch - o.outerLen) / 2;
  const uE = o.outerLen + half, end = add(b, h, uE - o.pinB, outerBow(uE, o));
  const at = (t) => {
    const a = add(b, h - t, span), h2 = h - T;
    const start = add(a, h2, -half - o.pinA, last ? 0 : outerBow(-half, o));
    const hm = h - T / 2;
    return { a, h2, miss: -(start[0] - end[0]) * Math.sin(hm) + (start[1] - end[1]) * Math.cos(hm),
      gap: (start[0] - end[0]) * Math.cos(hm) + (start[1] - end[1]) * Math.sin(hm) };
  };
  let lo = -20 * RAD, hi = T + 20 * RAD;     // miss falls as t grows
  for (let i = 0; i < 60; i++) { const t = (lo + hi) / 2; if (at(t).miss > 0) lo = t; else hi = t; }
  const t = (lo + hi) / 2, r = at(t);
  const kink = T + Math.atan(outerTopSlope(uE, o)) - (last ? 0 : Math.atan(outerTopSlope(-half, o)));
  return { ...r, first: t, second: T - t, kink };
}

function hang(o, side, bump) {
  const n = joints(o, side), h0 = o.heading0 * RAD, head = headOf(o, side), phi = head / o.claspR;
  const total = h0 - (-Math.PI + phi);
  const w = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    return Math.max(0.05, o.base + bump * Math.exp(-(((u - o.peak) / o.spread) ** 2)) + o.second * Math.exp(-(((u - o.peak2) / o.spread2) ** 2)));
  });
  const sum = w.reduce((a, b) => a + b, 0), turns = w.map(x => x * total / sum);
  const p0 = [...o.pin0], outer = [], centre = [], bends = [], pins = [p0];
  let h = h0, b = add(p0, h, o.firstPin);
  outer.push({ k: 1, a: null, b, h });
  pins.push(b);
  for (let i = 0; i < n; i++) {
    const j = joint(o, b, h, turns[i], i === n - 1);
    centre.push({ k: i + 1, a: b, b: j.a, h: h - j.first });
    bends.push({ T: turns[i], first: j.first, second: j.second, miss: j.miss, gap: j.gap, kink: j.kink });
    pins.push(j.a);
    h = j.h2;
    if (i < n - 1) {
      b = add(j.a, h, o.pinB - o.pinA);
      outer.push({ k: i + 2, a: j.a, b, h });
      pins.push(b);
    }
  }
  const last = pins[pins.length - 1];
  const seam = [last[0] - o.claspR * Math.sin(phi), last[1] - o.claspR * (1 - Math.cos(phi))];
  return { side, pins, outer, centre, bends, last, lastHeading: h, head, phi, seam };
}

// The turn is shared out by a bump near the lugs whose height is bisected until the half ends at y = target.
function solveHalf(o, side, target) {
  let lo = -0.5, hi = 60;
  const f = (b) => hang(o, side, b).seam[0] - target;
  const a = f(lo), c = f(hi);
  if (!(a > 0 && c < 0)) throw new Error(`the ${side ? 6 : 12} o'clock half cannot close: seam y is ${(a + target).toFixed(1)} to ${(c + target).toFixed(1)}, wanted ${target.toFixed(1)}`);
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return { ...hang(o, side, (lo + hi) / 2), bump: (lo + hi) / 2 };
}

/** Both halves, with the clasp slid along y until it hangs level. L.shift: how far its middle is toward 12 o'clock. */
export function solveLoop2(o = BAND) {
  const at = (d) => { const p = solveHalf(o, 0, d), q = solveHalf(o, 1, -d); return { p, q, dz: p.seam[1] - q.seam[1] }; };
  let best = null, prev = null;
  for (let d = -14; d <= 14.001; d += 0.5) {
    let r; try { r = at(d); } catch (e) { prev = null; if (!best) best = e; continue; }
    if (prev && Math.sign(prev.r.dz) !== Math.sign(r.dz)) {
      let lo = prev.d, hi = d; const s = Math.sign(prev.r.dz);
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.sign(at(m).dz) === s) lo = m; else hi = m; }
      const e = at((lo + hi) / 2);
      return { halves: [e.p, e.q], shift: (lo + hi) / 2, seam: [(lo + hi) / 2, e.p.seam[1]] };
    }
    prev = { d, r };
  }
  if (best instanceof Error) throw best;
  throw new Error('the two halves never hang level');
}

/** Width over all three rows, and of the centre row, at a distance s along the band from the spring bar. */
export function widthsAt(s, o = BAND) {
  const t = Math.min(1, Math.max(0, (s + o.taperOffset) / o.taperLength)), e = 0.4 * t + 0.6 * t * t * (3 - 2 * t);
  return { all: o.widthLug + (o.widthClasp - o.widthLug) * e, centre: o.centreLug + (o.centreClasp - o.centreLug) * e };
}
/** Distance along the band from the spring bar to the lug-side end of outer link k (k = 1 is the notched one). */
export const outerStart = (k, o = BAND) => o.firstPin - o.pinB + (k - 1) * o.pitch;

/** Solves the chain and checks it. Returns { L, failures, summary }; L is null when the chain cannot close. */
export function solveBand(o = BAND) {
  const failures = [];
  let L = null;
  try { L = solveLoop2(o); } catch (e) { failures.push(e.message); }
  const wEnd = widthsAt(1e3, o), w0 = widthsAt(0, o);
  const summary = { failures, pin0: [...o.pin0], widthAtLug: w0.all, widthAtClasp: wEnd.all };
  if (Math.hypot(o.pin0[0] - D.barY, o.pin0[1] - D.barZ) > 0.002) failures.push('pin 0 is not at the spring bar in dims.js');
  if (o.widthLug > D.lugGap - 0.1) failures.push('the end link does not fit between the lugs');
  if (!L) return { L, failures, summary };
  const need = (ok, text) => { if (!ok) failures.push(text); };
  const [p, q] = L.halves;
  need(Math.abs(p.seam[0] + q.seam[0]) <= 0.01, `the halves miss each other by ${(p.seam[0] + q.seam[0]).toFixed(3)} at the clasp`);
  need(Math.abs(p.seam[1] - q.seam[1]) <= 0.01, `the clasp is not level: ${(p.seam[1] - q.seam[1]).toFixed(3)}`);
  need(Math.abs(L.shift) <= 9, `the clasp sits ${L.shift.toFixed(1)} off centre`);
  let maxTurn = 0, length = 2 * o.pin0[0] + p.head + q.head;
  for (const H of L.halves) {
    const name = H.side ? '6 o\'clock' : '12 o\'clock', want = [o.firstPin];
    for (let i = 0; i < H.centre.length; i++) { want.push(o.pitch - (o.pinB - o.pinA)); if (i < H.centre.length - 1) want.push(o.pinB - o.pinA); }
    H.pins.slice(1).forEach((x, i) => {
      const d = Math.hypot(x[0] - H.pins[i][0], x[1] - H.pins[i][1]);
      length += d;
      need(Math.abs(d - want[i]) < 1e-6, `${name}: pins ${i} and ${i + 1} are ${d.toFixed(3)} apart, not ${want[i]}`);
    });
    need(Math.abs(H.lastHeading - (-Math.PI + H.phi)) < 1e-6, `${name}: the clasp is not reached level`);
    H.bends.forEach((b, i) => {
      need(b.T > 0, `${name}: joint ${i + 1} bends backwards`);
      need(Math.max(b.first, b.second) * DEG <= o.maxPivot, `${name}: joint ${i + 1} turns ${(Math.max(b.first, b.second) * DEG).toFixed(1)} deg at one pin, over ${o.maxPivot}`);
      need(Math.abs(b.kink) * DEG <= o.maxKink, `${name}: outer links meet at ${(b.kink * DEG).toFixed(1)} deg at joint ${i + 1}, over ${o.maxKink}`);
      need(Math.abs(b.miss) <= 0.02, `${name}: outer links step ${b.miss.toFixed(3)} at joint ${i + 1}`);
      const seam = b.gap + o.pitch - o.outerLen;      // b.gap is measured from points that already stand half a seam out
      need(seam >= 0.05 && seam <= 0.5, `${name}: a seam of ${seam.toFixed(2)} at joint ${i + 1}`);
      maxTurn = Math.max(maxTurn, b.T * DEG);
    });
    H.pins.slice(1).forEach((x, i) => need(x[0] - o.thickness / 2 > D.backR || x[1] + o.thickness / 2 < D.backZ, `${name}: pin ${i + 1} is inside the case back`));
    need(outerStart(H.outer.length, o) + o.outerLen >= o.taperLength - 6, `${name}: the taper is not spent before the clasp`);
  }
  Object.assign(summary, {
    seam: [L.shift, L.seam[1]], pins: L.halves.map(H => H.pins.length), links: L.halves.map(H => H.outer.length),
    length, maxTurnDeg: maxTurn,
  });
  return { L, failures, summary };
}
