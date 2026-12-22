// The Octo Finissimo's link and what the bracelet and the clasp share: flat satin steel with sharp, hair-thin polished
// edges, polished flanks, and a polished tongue that lies a little lower in the next link's notch.
// A link's own frame: its pin A at the origin, the next pin B at (0, pitch, 0), +z the outer face, x across the band. Its
// EARS stand round pin A, towards the watch's case, with the NOTCH between them; its TONGUE runs out round pin B.
// Read off [R]: 103297-front-maker-1, -back-maker-1, -side-maker-1, bracelet-timeandtide-5, and the clasp photographs of
// Fratello (s2-06), Monochrome (wrist-7) and aBlogtoWatch (s1-10, s1-15). No canvas here: node builds the links for the loop check.
import { Faces, add } from './solid.js';
import { BAND, bandWidth } from './band.js';

export const R = BAND.r, GAP = BAND.gap, P = BAND.pitch;
export const HAIR = 0.07;          // [E] width of the polished line on every sharp outer edge: a flat bevel, so that it lights up whole and does not sparkle
const EAR_TOP = 0.4;               // [R] polished round on the ears' outer edge towards the case (side picture, 20 px at 51 a mm)
const EAR_LOW = 0.85;              // [R] the big round on their wrist side; it is also what lets a joint turn 21 degrees
const END_LOW = 0.4;               // [R] round of the other end, wrist side
const NOTCH_LOW = 0.5;             // [R] round of the notch's wall, wrist side
const NOSE = 0.5;                  // [R] round of the tongue's tip, outer side: the dark line behind the tongue is this and the gap
const SIDE = 0.07;                 // [R] open line beside the tongue
export const DROP = BAND.tongueDrop, TOP = R - DROP;
export const Y_NOTCH = R + GAP, Y_END = P - R - GAP;   // the notch's wall and the end of the satin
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

/** A run of points swept across the band from x0 to x1 (numbers or functions of y). shade: grey, or a function of the point. */
export function across(F, pts, x0, x1, shade = 1) {
  const at = (x, y) => (typeof x === 'function' ? x(y) : x);
  let s = 0;
  return F.grid(pts.map((q, i) => {
    if (i) s += Math.hypot(q.y - pts[i - 1].y, q.z - pts[i - 1].z);
    return [x0, x1].map(x => ({ p: [at(x, q.y), q.y, q.z], n: [0, q.ny, q.nz], uv: [pts[0].y + s, -at(x, q.y)], g: typeof shade === 'function' ? shade(q, i / (pts.length - 1)) : shade }));
  }));
}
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
    const [y, z] = land(q), lean = (a, b) => [s * b, q.ny * a - m * b, q.nz * a];
    return [{ p: [s * (half(q.y) - e), q.y, q.z], n: lean(0.85, 0.5) }, { p: [s * half(y), y, z], n: lean(0.5, 0.85), g }];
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
/** The side outlines, for drawing and for the band's check: ears with body, and the body between them without its tongue. */
export function outlines({ end = Y_END, low = END_LOW, groove = null } = {}) {
  const front = [...arc(EAR_TOP - R, R - EAR_TOP, EAR_TOP, 90, 180, 6), ...arc(EAR_LOW - R, EAR_LOW - R, EAR_LOW, 180, 270, 12)];
  const back = [...arc(end - low, low - R, low, 270, 360, 8), ...arc(end - HAIR - 0.01, R - HAIR - 0.01, HAIR + 0.01, 0, 90, 4)];
  const hollow = groove ? hollowOf(groove) : [], lip = (k) => [groove[k] + (k ? HAIR : -HAIR), R - HAIR], flat = (k) => ({ y: groove[k], z: R, ny: 0, nz: 1, to: lip(k) });
  const cut = hollow.map((q, i) => (q.z > R - HAIR ? { ...q, to: lip(i < hollow.length / 2 ? 1 : 0) } : q));
  const ears = [...front, ...back, ...(groove ? [flat(1), ...cut, flat(0)] : [])];
  const body = [[Y_NOTCH, R], [Y_NOTCH, NOTCH_LOW - R], [Y_NOTCH + NOTCH_LOW, -R], [end - low, -R], [end, low - R], [end, R]];
  return { ears, front, back, hollow, body };
}
/** The clasp's groove from y0 to y1, `deep` at its middle: part of a round, from its far lip to its near one. */
function hollowOf([y0, y1, deep]) {
  const h = (y1 - y0) / 2, rho = (h * h + deep * deep) / (2 * deep), a = Math.asin(Math.min(1, h / rho)) * 180 / Math.PI * (deep > h ? -1 : 1), t = deep > h ? 180 + a : a;
  return arc((y0 + y1) / 2, R - deep + rho, rho, -90 + t, -90 - t, 14, true);
}

/**
 * One link, or with `clasp` one half of the clasp: { end (its y at the seam), groove: [y0, y1, depth] }, which has no
 * tongue. w: from widths(). pins: flank holes [{ y, z, r, slotted }].
 */
export function addLink(K, w, { clasp = null, pins = [] } = {}) {
  const { satin: S, bright: B } = K, { half, notch: xn, tongue: xt } = w, rim = (y) => half(y) - HAIR, up = [0, 0, 1], down = [0, 0, -1];
  const end = clasp ? clasp.end : Y_END, low = clasp ? 0.75 : END_LOW, o = outlines({ end, low, groove: clasp && clasp.groove });
  const yA = EAR_TOP - R, yU = EAR_LOW - R, yT = end - HAIR - 0.01, side = (s, x0, x1) => [(y) => s * (typeof x0 === 'function' ? x0(y) : x0), (y) => s * x1(y)];
  const Z = (z, list) => list.map(([x, y]) => [x, y, z]), both = (list) => [...list, ...list.slice().reverse().map(([x, y]) => [-x, y])];

  // --- outer face, ears and body in one plane ---
  const stop = clasp ? clasp.groove[0] : yT;
  S.face(Z(R, both([[xn, Y_NOTCH], [xn, yA], [rim(yA), yA], [rim(stop), stop]])), up);
  B.edge([-xn, Y_NOTCH, R], [xn, Y_NOTCH, R], up, [0, -1, 0], 0.045);
  // --- wrist face: ears, body and the tongue's underside in one plane too ---
  const tip = P + R - EAR_LOW, lowEnd = end - low, inner = Y_NOTCH + NOTCH_LOW;
  S.face(Z(-R, both([[xn, inner], [xn, yU], [rim(yU), yU], [rim(lowEnd), lowEnd], ...(clasp ? [] : [[xt, lowEnd], [xt, tip]])])), down);
  // --- the notch's wall ---
  wall(B, Y_NOTCH, NOTCH_LOW - R, R, -xn, xn, -1, 0.05, 0.24);   // it stands in the dark behind the tongue: a thin black line in every photograph
  const under = arc(inner, NOTCH_LOW - R, NOTCH_LOW, 180, 270, 7);
  across(S, under, -xn, xn, (q, t) => 0.12 + 0.88 * t);
  for (const s of [1, -1]) {
    // --- the ears' rounded ends, and their sides in the notch ---
    const [a, b] = side(s, xn, rim);
    across(B, o.front.slice(0, 7), a, b, (q, t) => 1 - 0.75 * t);
    wall(S, -R, EAR_LOW - R, R - EAR_TOP, a, b, -1, 0.15, 0.25);
    across(S, o.front.slice(7), a, b, (q, t) => 0.15 + 0.85 * t);
    S.face([...o.front.map(q => [s * xn, q.y, q.z]), ...under.slice().reverse().map(q => [s * xn, q.y, q.z]), [s * xn, Y_NOTCH, R]], [-s, 0, 0], [0, 1, 0], { g: (p) => (p[2] > R - 0.05 ? 0.6 : 0.2) });
    B.edge([s * xn, yA, R], [s * xn, Y_NOTCH, R], up, [-s, 0, 0], 0.04);
    // --- the far end beside the tongue (or the whole end of the clasp's plate) ---
    if (!clasp) {
      const [c, d] = side(s, xt, rim);
      wall(S, Y_END, low - R, R - HAIR - 0.01, c, d, 1, 0.12, 0.45);
      across(S, o.back.slice(0, 9), c, d, (q, t) => 1 - 0.88 * t);
      const nose = [...arc(P + R - NOSE, TOP - NOSE, NOSE, 90, 0, 6), ...arc(tip, EAR_LOW - R, EAR_LOW, 0, -90, 8)];
      B.face([[s * xt, Y_END, TOP], ...nose.map(q => [s * xt, q.y, q.z]), ...o.back.slice(0, 9).map(q => [s * xt, q.y, q.z])], [s, 0, 0], [0, 1, 0], { g: (p) => (p[2] > TOP - 0.05 ? 0.6 : 0.2) });
      B.edge([s * xt, Y_END, TOP], [s * xt, P + R - NOSE, TOP], up, [s, 0, 0], 0.04);
    }
    flank(B, o.ears, half, s, pins);
    for (const p of pins) pinEnd(K, p, half, s, p.slotted);
  }
  across(B, bevel(o.back.slice(9)), (y) => -rim(y), rim, 1);                                          // the hairline over the far end
  if (clasp) {
    const [y0, y1] = clasp.groove, wide = [(y) => -rim(y), rim];
    S.face(Z(R, both([[rim(y1), y1], [rim(yT), yT]])), up);
    across(B, o.hollow, ...wide, (q) => 0.4 + 0.6 * (q.z - (R - clasp.groove[2])) / clasp.groove[2]);
    for (const [y, n] of [[y0, o.hollow[14]], [y1, o.hollow[0]]]) B.edge([-rim(y), y, R], [rim(y), y, R], up, [0, n.ny, n.nz], 0.045);
    wall(S, end, low - R, R - HAIR - 0.01, ...wide, 1, 0.12, 0.45);
    across(S, o.back.slice(0, 9), ...wide, (q, t) => 1 - 0.88 * t);
  } else addTongue(K, xt);
}
/** The polished tongue, from the end of the satin round pin B: its face, its rounded tip and the little riser behind it. */
export function addTongue(K, xt) {
  const { satin: S, bright: B } = K, y1 = P + R - NOSE;
  B.bowed(([x, y]) => [BOW.tongue[0] * x / xt, BOW.tongue[1] * (2 * y - Y_END - y1) / (y1 - Y_END), 0], () => B.face([[-xt, Y_END, TOP], [xt, Y_END, TOP], [xt, y1, TOP], [-xt, y1, TOP]], [0, 0, 1], [1, 0, 0]));
  wall(B, Y_END, TOP, R - HAIR - 0.01, -xt, xt, 1, 0.7, 0.95);
  across(B, arc(y1, TOP - NOSE, NOSE, 90, 0, 8), -xt, xt, (q, t) => 1 - 0.75 * t);
  wall(S, P + R, EAR_LOW - R, TOP - NOSE, -xt, xt, 1, 0.15, 0.25);
  across(S, arc(P + R - EAR_LOW, EAR_LOW - R, EAR_LOW, 0, -90, 12), -xt, xt, (q, t) => 0.15 + 0.85 * t);
}
/** The dark floor in the open lines round the joint at pin k: a thin sheet inside the metal, just short of the flanks. */
export function addGap(K, k) {
  const y = R + 0.4, a = bandWidth(k * P - y) / 2 - 0.1, b = bandWidth(k * P + y) / 2 - 0.1;
  for (const [z, n] of [[-0.36, -1], [-0.2, 1]]) K.dark.face([[-a, -y, z], [a, -y, z], [b, y, z], [-b, y, z]], [0, 0, n]);
}
