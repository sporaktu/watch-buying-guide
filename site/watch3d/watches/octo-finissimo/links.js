// The Octo Finissimo's link and what the bracelet and the clasp share: slim satin steel, its outer face barely crowned and
// rounded over at both ends, with polished flanks and a polished tongue that lies a little lower in the next link's notch.
// A link's own frame: its pin A at the origin, the next pin B at (0, pitch, 0), +z the outer face, x across the band. Its
// EARS stand round pin A, towards the watch's case, with the NOTCH between them; its TONGUE runs out round pin B.
// Read off [R]: 103297-front-maker-1, -back-maker-1, -side-maker-1, bracelet-timeandtide-5, and the clasp photographs of
// Fratello (s2-06), Monochrome (wrist-7) and aBlogtoWatch (s1-10, s1-15). No canvas here: node builds the links for the loop check.
import { Faces, add } from './solid.js';
import { BAND, bandWidth } from './band.js';

export const R = BAND.r, GAP = BAND.gap, P = BAND.pitch;
export const HAIR = 0.09;          // [E] width of the polished line on every sharp outer edge: a flat bevel, and no thinner, or it sparkles from afar
// The outer face along the band: highest at `y`, it falls in one curve towards the ears and in a flatter one to the far end,
// then turns over in a round. The ears stand behind the pin, so at a joint that turns 21 degrees they swing outwards; the
// fall takes that up, and the row of links reads as one smooth band (the check at the end of bracelet.js).
const CROWN = { y: 3.0, ears: 0.3, far: 0.03 };   // [E] fitted to that check: how far each curve would fall by the link's end, were it not rounded there
const ROUND = { ears: 0.7, far: 0.6 };             // [E] the flank's outer corners, more generous than the maker's side picture (about 0.4 at the ears, sharper at the far end) so that the band has no steps; Fratello s2-04 shows them round
const SATIN = 30;                  // [E] degrees the brushing follows a round before the polished line takes over
const EAR_LOW = 0.85;              // [R] the big round on their wrist side; it is also what lets a joint turn 21 degrees
const END_LOW = 0.4;               // [R] round of the other end, wrist side
const NOTCH_LOW = 0.5;             // [R] round of the notch's wall, wrist side
const NOSE = 0.5;                  // [R] round of the tongue's tip, outer side: the dark line behind the tongue is this and the gap
const SIDE = 0.07;                 // [R] open line beside the tongue
export const DROP = BAND.tongueDrop, TOP = R - DROP;
export const Y_NOTCH = R + GAP, Y_END = P - R - GAP;   // the notch's wall and the end of the link's body
const EAR = BAND.earW;
const BOW = { flank: [0.1, 0.06], tongue: [0.07, 0.035] };   // [E] how far the polished flats lean at their ends: along and across, about 2 to 6 degrees

/** Points of a round, degrees: { y, z, ny, nz }. inward: a hollow, its normals look to the middle. */
export const arc = (cy, cz, rho, a0, a1, n = 8, inward = false) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = inward ? -1 : 1;
  return { y: cy + rho * c, z: cz + rho * s, ny: k * c, nz: k * s };
});

/** The same run of points as a bevel: its normals keep near the middle one. */
export const bevel = (pts) => {
  const a = pts[0], b = pts[pts.length - 1], n = pts.length - 1;
  return pts.map((q, i) => { const t = 0.35 + 0.3 * i / n; return { ...q, ny: a.ny + (b.ny - a.ny) * t, nz: a.nz + (b.nz - a.nz) * t }; });
};

/**
 * Faces whose brushing can be moved, so that no two links carry the same scratches, and whose flats can be bowed: polishing
 * leaves no face quite flat, and in the photographs every flank and tongue shades off from end to end. bow(p) is added to
 * the normal only (the rise would be under 0.05 mm); it must be linear in p, so that any triangles show it evenly.
 */
class Skin extends Faces {
  constructor() { super(); this.shift = [0, 0]; this.bow = null; }
  vert(p, n, uv = [0, 0], g = 1) { return super.vert(p, this.bow ? add(n, this.bow(p)) : n, [uv[0] + this.shift[0], uv[1] + this.shift[1]], g); }
  bowed(bow, draw) { this.bow = bow; draw(); this.bow = null; return this; }
}
/** The three surfaces everything here is gathered in: satin, polished, and the dark floor of a gap. */
export class Steel {
  constructor() { this.satin = new Skin(); this.bright = new Skin(); this.dark = new Skin(); }
  place(put, shift = [0, 0]) { for (const f of [this.satin, this.bright, this.dark]) { f.place(put); f.shift = shift; } return this; }
  /** Adds one mesh a surface to the group. */
  into(group, F, name) {
    for (const [f, m, w] of [[this.satin, F.brushedAO, 'satin'], [this.bright, F.polishedAO, 'polished'], [this.dark, F.shadow, 'gaps']]) if (!f.empty) group.add(f.mesh(m, `${name} ${w}`));
  }
}
/** Placement of a link: pin A at `at` ([y, z]), turned to `heading`, on the 12 o'clock half (sy 1) or the 6 (-1). */
export const seat = (at, heading, sy) => {
  const c = Math.cos(heading), s = Math.sin(heading);
  return { p: ([x, y, z]) => [x, sy * (at[0] + y * c - z * s), at[1] + y * s + z * c], n: ([x, y, z]) => [x, sy * (y * c - z * s), y * s + z * c] };
};

/** A run of points swept across the band through each x of xs (numbers or functions of y). shade: grey, or a function of the point. */
export function sweep(F, pts, xs, shade = 1) {
  const at = (x, y) => (typeof x === 'function' ? x(y) : x);
  let s = pts[0].s ?? pts[0].y;
  return F.grid(pts.map((q, i) => {
    if (i) s += Math.hypot(q.y - pts[i - 1].y, q.z - pts[i - 1].z);
    return xs.map(x => ({ p: [at(x, q.y), q.y, q.z], n: [0, q.ny, q.nz], uv: [s, -at(x, q.y)], g: typeof shade === 'function' ? shade(q, i / (pts.length - 1)) : shade }));
  }));
}
export const across = (F, pts, x0, x1, shade) => sweep(F, pts, [x0, x1], shade);
/** An upright face across the band at y, from z0 to z1, looking along dir (1 or -1). */
export const wall = (F, y, z0, z1, x0, x1, dir, g0 = 1, g1 = g0) => {
  const at = (x) => (typeof x === 'function' ? x(y) : x);
  return F.face([[at(x0), y, z0], [at(x1), y, z0], [at(x1), y, z1], [at(x0), y, z1]], [0, dir, 0], [0, 0, 1], { g: (p) => (Math.abs(p[2] - z0) < 1e-6 ? g0 : g1) });
};
/**
 * A polished flank: the side outline `o` (points with normals, in order round the solid) at x = s * half(y), its rim
 * bevelled by HAIR so that a bright line runs all round it. A point's own `to` is where it lands on the flank, for a corner
 * that turns inwards. holes: circles [{ y, z, r }] left open in it.
 */
export function flank(F, o, half, s, holes = [], g = 1) {
  const m = half(1) - half(0), out = [s, -m, 0], e = HAIR, land = (q) => q.to || [q.y - q.ny * e, q.z - q.nz * e];
  F.grid([...o, o[0]].map((q) => {
    const [y, z] = land(q), lean = (a, b) => [s * b, q.ny * a - m * b, q.nz * a], k = q.nz < -0.3 ? 0.3 : 1;   // dull on the wrist side, where a bright line one pixel wide breaks into teeth
    return [{ p: [s * (half(q.y) - e), q.y, q.z], n: lean(0.85, 0.5), g: k }, { p: [s * half(y), y, z], n: lean(0.5, 0.85), g: g * k }];
  }));
  const rim = o.map(land).filter(([y, z], i, l) => !i || Math.hypot(y - l[i - 1][0], z - l[i - 1][1]) > 1e-4);
  const ring = (h) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI, y = h.y + h.r * Math.cos(a); return [s * half(y), y, h.z + h.r * Math.sin(a)]; });
  const ys = o.map(q => q.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
  F.bowed(([, y, z]) => [0, BOW.flank[0] * (2 * y - y0 - y1) / (y1 - y0), BOW.flank[1] * z / R], () => F.face(rim.map(([y, z]) => [s * half(y), y, z]), out, [0, 1, 0], { holes: holes.map(ring), g }));
}
/** A pin's end in a flank's hole (h: { y, z, r }): a dark ring, then a dished pin, or a slotted screw head. */
export function pinEnd(K, h, half, s, slotted = false) {
  const x = half(h.y), r = h.r - 0.06, at = [0, h.y, h.z], X = (d) => s * (x - d);
  const turn = (F, rows) => F.turned(rows.map(([a, d, na, nd, g]) => [a, X(d), na, s * nd, g]), 28, { axis: 'x', at });
  turn(K.dark, [[h.r, 0.02, -1, 0], [h.r, 0.3, -1, 0]]);
  turn(K.dark, [[h.r, 0.28, 0, 1], [0, 0.28, 0, 1]]);
  turn(K.bright, [[r, 0.3, 1, 0], [r, 0.09, 1, 0], [r - 0.05, 0.05, 0.7, 0.7], [r - 0.06, 0.05, 0, 1], ...(slotted ? [[0, 0.05, 0, 1]] : [[0.24, 0.05, 0, 1], [0.2, 0.08, -0.7, 0.7], [0, 0.1, 0, 1, 0.5]])]);
  if (!slotted) return;
  const c = Math.cos(0.9), k = Math.sin(0.9), w = 0.085, l = r - 0.02;           // [E] the slot's angle
  K.dark.face([[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, b]) => [X(0.042), h.y + a * c - b * k, h.z + a * k + b * c]), [s, 0, 0]);
}

/** Half widths of the band over one link, as a straight line in its own y, and of its notch and tongue. */
export function widths(k) {
  const s = k * P, a = bandWidth(s - R) / 2, b = bandWidth(s + Y_END) / 2, m = (b - a) / (Y_END + R);
  const notch = (j) => bandWidth(j * P) * (0.5 - EAR);
  return { half: (y) => a + m * (y + R), notch: notch(k), tongue: notch(k + 1) - SIDE };
}
/**
 * The outer face from the ears' front to the far end: points with normals, `s` the way along it, `t` the tilt in degrees.
 * A clasp's half (groove given) falls only towards its ears; from the crown on it is flat, and its groove is left open.
 */
export function crown({ end = Y_END, groove = null } = {}) {
  const side = (len, fall, re, m) => {                                   // one way from the crown (m: -1 to the ears): its curve, then its round
    const rho = fall ? (len * len + fall * fall) / (2 * fall) : 1e6, f = Math.asin((len - re) / (rho - re)), cz = R - rho + (rho - re) * Math.cos(f), D = 180 / Math.PI;
    const on = (d) => { const a = Math.asin(d / rho); return { y: CROWN.y + m * d, z: R - rho * (1 - Math.cos(a)), ny: m * Math.sin(a), nz: Math.cos(a), t: a * D }; };
    const turn = (a) => ({ y: CROWN.y + m * (len - re + re * Math.sin(a)), z: cz + re * Math.cos(a), ny: m * Math.sin(a), nz: Math.cos(a), t: a * D });
    const to = (a0, a1, n) => Array.from({ length: n }, (_, i) => turn(a0 + (a1 - a0) * (i + 1) / n));
    return { on, last: rho * Math.sin(f), round: [...to(f, SATIN / D, 4), ...to(SATIN / D, Math.PI / 2, 7)] };
  };
  const a = side(CROWN.y + R, CROWN.ears, ROUND.ears, -1), b = side(end - CROWN.y, groove ? 0 : CROWN.far, ROUND.far, 1), dn = CROWN.y - Y_NOTCH;
  const run = (e, d0, d1, n) => Array.from({ length: n }, (_, i) => e.on(d0 + (d1 - d0) * i / n));
  const near = [...a.round.slice().reverse(), ...run(a, a.last, dn, 5), ...run(a, dn, 0, 4)];
  const flat = (y) => ({ y, z: R, ny: 0, nz: 1, t: 0 });
  const far = [...(groove ? [flat(CROWN.y), flat(groove[0]), flat(groove[1])] : run(b, 0, b.last, 4)), b.on(b.last), ...b.round];
  let s = 0;
  return [...near, ...far].map((q, i, l) => { if (i) s += Math.hypot(q.y - l[i - 1].y, q.z - l[i - 1].z); return { ...q, s }; });
}
/** The side outlines, for drawing and for the band's check: ears with body, and the body between them without its tongue. */
export function outlines({ end = Y_END, low = END_LOW, groove = null } = {}) {
  const top = crown({ end, groove }), front = arc(EAR_LOW - R, EAR_LOW - R, EAR_LOW, 180, 270, 12), back = arc(end - low, low - R, low, 270, 360, 8);
  const hollow = groove ? hollowOf(groove) : [], lip = (k) => [groove[k] + (k ? HAIR : -HAIR), R - HAIR];
  const cut = hollow.map((q, i) => (q.z > R - HAIR ? { ...q, to: lip(i < hollow.length / 2 ? 1 : 0) } : q));
  const over = top.slice().reverse().flatMap((q) => (!groove || !groove.includes(q.y) ? [q] : q.y === groove[1] ? [{ ...q, to: lip(1) }, ...cut] : [{ ...q, to: lip(0) }]));
  const ears = [...over, ...front, ...back];
  const body = [...top.filter(q => q.y > Y_NOTCH - 1e-6).reverse().map(q => [q.y, q.z]), [Y_NOTCH, NOTCH_LOW - R], [Y_NOTCH + NOTCH_LOW, -R], [end - low, -R], [end, low - R]];
  return { ears, top, front, back, hollow, body };
}
/** The clasp's groove from y0 to y1, `deep` at its middle: part of a round, from its far lip to its near one. */
function hollowOf([y0, y1, deep]) {
  const h = (y1 - y0) / 2, rho = (h * h + deep * deep) / (2 * deep), a = Math.asin(Math.min(1, h / rho)) * 180 / Math.PI * (deep > h ? -1 : 1), t = deep > h ? 180 + a : a;
  return arc((y0 + y1) / 2, R - deep + rho, rho, -90 + t, -90 - t, 14, true);
}

/**
 * One link, or with `clasp` one half of the clasp: { end (its y at the seam), groove: [y0, y1, depth], cut: openings in its
 * plate, loops of [x, y] }, which has no tongue. w: from widths(). pins: flank holes [{ y, z, r, slotted }].
 */
export function addLink(K, w, { clasp = null, pins = [] } = {}) {
  const { satin: S, bright: B } = K, { half, notch: xn, tongue: xt } = w, rim = (y) => half(y) - HAIR, edge = (y) => -rim(y), up = [0, 0, 1], down = [0, 0, -1];
  const end = clasp ? clasp.end : Y_END, low = clasp ? 0.75 : END_LOW, o = outlines({ end, low, groove: clasp && clasp.groove }), T = o.top;
  const yU = EAR_LOW - R, side = (s, x0, x1) => [(y) => s * (typeof x0 === 'function' ? x0(y) : x0), (y) => s * x1(y)];
  const Z = (z, list) => list.map(([x, y]) => [x, y, z]), both = (list) => [...list, ...list.slice().reverse().map(([x, y]) => [-x, y])];
  const iN = T.findIndex(q => q.y > Y_NOTCH - 1e-6), iF = T.findIndex(q => q.t < SATIN + 1e-6), iB = T.length - 1 - T.slice().reverse().findIndex(q => q.t < SATIN + 1e-6), last = T.length - 1;

  // --- outer face: ears and body are one curved surface ---
  const stop = clasp ? T.findIndex(q => q.y === clasp.groove[0]) : iB;
  sweep(S, T.slice(iN, stop + 1), [edge, -xn, xn, rim]);
  // --- wrist face: ears, body and the tongue's underside in one plane ---
  const tip = P + R - EAR_LOW, lowEnd = end - low, inner = Y_NOTCH + NOTCH_LOW;
  S.face(Z(-R, both([[xn, inner], [xn, yU], [rim(yU), yU], [rim(lowEnd), lowEnd], ...(clasp ? [] : [[xt, lowEnd], [xt, tip]])])), down);
  // --- the notch's wall ---
  wall(K.dark, Y_NOTCH, NOTCH_LOW - R, T[iN].z, -xn, xn, -1, 0.05, 0.24);   // it stands in the dark behind the tongue: a thin black line in every photograph
  const under = arc(inner, NOTCH_LOW - R, NOTCH_LOW, 180, 270, 7);
  across(S, under, -xn, xn, (q, t) => 0.12 + 0.88 * t);
  for (const s of [1, -1]) {
    // --- the ears' rounded ends, and their sides in the notch ---
    const [a, b] = side(s, xn, rim);
    across(S, T.slice(iF, iN + 1), a, b);
    across(B, T.slice(0, iF + 1), a, b, (q, t) => 0.25 + 0.75 * t);
    wall(S, -R, EAR_LOW - R, T[0].z, a, b, -1, 0.15, 0.25);
    across(S, o.front, a, b, (q, t) => 0.15 + 0.85 * t);
    S.face([...T.slice(0, iN + 1).reverse(), ...o.front, ...under.slice().reverse()].map(q => [s * xn, q.y, q.z]), [-s, 0, 0], [0, 1, 0], { g: (p) => (p[2] > TOP ? 0.6 : 0.2) });
    // --- the far end beside the tongue ---
    if (!clasp) {
      const [c, d] = side(s, xt, rim), y0 = tongueFrom(T);
      wall(S, Y_END, low - R, T[last].z, c, d, 1, 0.12, 0.35);
      across(S, o.back, c, d, (q, t) => 1 - 0.88 * t);
      const nose = [...arc(P + R - NOSE, TOP - NOSE, NOSE, 90, 0, 6), ...arc(tip, EAR_LOW - R, EAR_LOW, 0, -90, 8)];
      B.face([[s * xt, y0, TOP], ...nose.map(q => [s * xt, q.y, q.z]), ...o.back.map(q => [s * xt, q.y, q.z]), [s * xt, Y_END, T[last].z]], [s, 0, 0], [0, 1, 0], { g: (p) => (p[2] > TOP - 0.05 ? 0.6 : 0.2) });
    }
    flank(B, o.ears, half, s, pins);
    for (const p of pins) pinEnd(K, p, half, s, p.slotted);
  }
  across(B, T.slice(iB), edge, rim, (q, t) => 1 - 0.6 * t);                                          // the polished line over the far end
  if (clasp) {
    const [y0, y1] = clasp.groove, i1 = T.findIndex(q => q.y === y1), yF = T[i1 + 1].y;
    S.face(Z(R, both([[rim(y1), y1], [rim(yF), yF]])), up, [0, 1, 0], { holes: (clasp.cut || []).map(l => Z(R, l)) });
    across(S, T.slice(i1 + 1, iB + 1).map(({ s, ...q }) => q), edge, rim);
    across(B, o.hollow, edge, rim, (q) => 0.4 + 0.6 * (q.z - (R - clasp.groove[2])) / clasp.groove[2]);
    for (const [y, n] of [[y0, o.hollow[14]], [y1, o.hollow[0]]]) B.edge([-rim(y), y, R], [rim(y), y, R], up, [0, n.ny, n.nz], HAIR);
    wall(S, end, low - R, T[last].z, edge, rim, 1, 0.12, 0.35);
    across(S, o.back, edge, rim, (q, t) => 1 - 0.88 * t);
  } else addTongue(K, xt, tongueFrom(T));
}
/** Where the tongue's face comes out of the round at the end of a link's body. */
const tongueFrom = (T) => { const i = T.findIndex(q => q.y > CROWN.y && q.z < TOP), a = T[i - 1], b = T[i]; return a.y + (b.y - a.y) * (a.z - TOP) / (a.z - b.z) - 0.02; };
/** The polished tongue, from the end of the satin round pin B: its face and its rounded tip, and with `riser` the little wall behind it. */
export function addTongue(K, xt, y0 = Y_END, riser = false) {
  const { satin: S, bright: B } = K, y1 = P + R - NOSE;
  B.bowed(([x, y]) => [BOW.tongue[0] * x / xt, BOW.tongue[1] * (2 * y - y0 - y1) / (y1 - y0), 0], () => B.face([[-xt, y0, TOP], [xt, y0, TOP], [xt, y1, TOP], [-xt, y1, TOP]], [0, 0, 1], [1, 0, 0]));
  if (riser) wall(B, Y_END, TOP, R - HAIR - 0.01, -xt, xt, 1, 0.7, 0.95);
  across(B, arc(y1, TOP - NOSE, NOSE, 90, 0, 8), -xt, xt, (q, t) => 1 - 0.75 * t);
  wall(S, P + R, EAR_LOW - R, TOP - NOSE, -xt, xt, 1, 0.15, 0.25);
  across(S, arc(P + R - EAR_LOW, EAR_LOW - R, EAR_LOW, 0, -90, 12), -xt, xt, (q, t) => 0.15 + 0.85 * t);
}
/** The dark floor in the open lines round the joint at pin k: a thin sheet inside the metal, just short of the flanks. */
export function addGap(K, k) {
  const y = R + 0.4, a = bandWidth(k * P - y) / 2 - 0.1, b = bandWidth(k * P + y) / 2 - 0.1;
  for (const [z, n] of [[-0.36, -1], [-0.2, 1]]) K.dark.face([[-a, -y, z], [a, -y, z], [b, y, z], [-b, y, z]], [0, 0, n]);
}
