// The DK36/2's folding clasp with the diver's extension, 35 mm long, folded shut: a bowed cover with side walls, two
// pushers, the slot and pin of the slide, and inside it the three blades and the slide's end. It is drawn flat first:
// x across, s along the clasp from its 12 o'clock end to its 6 o'clock end, n out from the wrist, all from the line the
// bracelet's pins lie on (n = 0), and then bent to the bow of band.js. Sizes are read off the maker's pictures of this
// clasp at 34.1 px/mm along the band; the width is the maker's 23.4 mm.
import * as THREE from '../../vendor/three.module.js';
import { merge, BRUSH_TILE } from '../../kit/geo.js';
import { BAND, solveBand } from './band.js';
import { ROUND, circle, cut, mapped, meshOf, mirrored, outline, prism, screwAt, traced, triangles } from './bracelet.js';
import { sansPath } from './glyphs.js';

const R = BAND.claspR, HALF = BAND.claspWidth / 2, T = BAND.thickness / 2;
// NOT IN DIMS: the figures of this block. Pins at s = -R phi12 and R phi6, so the cover reaches 0.1 past the one and 0.6
// past the other, where the pictures have its edges over the bars.
const ENDS = [-16.9, 17.1], TOP = 3.2, LIP = 2.6, CEIL = 2.0, CHAMFER = 0.3;
const WALL = { in: 10.2, mid: 11.2, out: HALF - 0.05, low: -3.0, foot: [-15.4, 14.9] };
const SLOT = { s: [0.55, 14.25], n: 0.2, half: 1.85, r: 1.1, neck: 0.85, at: [2.4, 4.9, 7.4, 9.9, 12.4] };     // steps of 2.5
const PIN = { r: 1.68, neck: 0.95, x: [12.0, 13.5] };
const PUSH = { s: [-14.0, -4.4], to: -2.2, n: 0.1, half: 1.7, x: 13.5, groove: 0.3, screw: 1.55, at: [3.4, 4.9, 6.4, 7.9], wide: 0.35 };
const SCREW_R = 0.78;                   // the pushers' screws: 1.7 across with the ring round them
const ROD = { s: -13.5, n: 0.35, r: 0.78 };
const BLADE = { n: [-T, -0.6], from: -8.9, to: 13.6, centre: 3.5, x: [3.68, 9.95] };
// [R] br-clasp: the letters measure 631 px on the cover's 825 px, 17.9 mm on 23.4
const WORD = { cap: 2.4, tracking: 0.083, s: -10.9, deep: 0.14, band: [-12.5, -9.3], side: HALF - 0.7 };

const box = (s0, s1, n0, n1, r = 0) => [[s0, n0], [s1, n0], [s1, n1], [s0, n1]].map(p => ({ p, r, n: 3 }));
const back = (list) => list.slice().reverse();     // the same corners clockwise: a hole

/** The clasp's letters as closed lines of points, each with the lines that lie inside it. */
function letters() {
  const all = []; let c = null;
  const bez = (a, b, d, e) => { for (let k = 1; k <= 7; k++) { const t = k / 7, q = 1 - t; c.push([0, 1].map(i => q * q * q * a[i] + 3 * q * q * t * b[i] + 3 * q * t * t * d[i] + t * t * t * e[i])); } };
  const pen = { moveTo: (x, y) => { c = [[x, y]]; all.push(c); }, lineTo: (x, y) => c.push([x, y]), bezierCurveTo: (a, b, d, e, x, y) => bez(c[c.length - 1], [a, b], [d, e], [x, y]), closePath: () => {} };
  sansPath(pen, 'DAMASKO', WORD.cap, (u, v) => [-u, WORD.s - (v - WORD.cap / 2)], { weight: 'bold', tracking: WORD.tracking });
  const area = (P) => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const clean = all.map(P => { const Q = P.filter((p, i) => Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]) > 1e-5); return area(Q) > 0 ? Q : Q.reverse(); });
  const inside = (p, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) o = !o; return o; };
  const outer = clean.filter(P => !clean.some(Q => Q !== P && inside(P[0], Q)));
  return outer.map(P => ({ edge: P, holes: clean.filter(Q => Q !== P && inside(Q[0], P)) }));
}

export function buildClasp({ F, report }) {
  const group = new THREE.Group(), { L } = solveBand(); group.name = 'clasp';
  if (!L) return { group };
  const K = L.clasp, S12 = -R * K.phi[0], S6 = R * K.phi[1];
  // Where a flat point lies. turnAt is the bow's angle there; stiff pieces keep the angle of one place, s0.
  const turnAt = (s) => K.tilt - s / R;
  const spot = (s, n, s0 = null) => {
    if (s0 !== null) { const A = turnAt(s0), o = spot(s0, 0); return [o[0] - (s - s0) * Math.cos(A) + n * Math.sin(A), o[1] - (s - s0) * Math.sin(A) - n * Math.cos(A)]; }
    const A = turnAt(s); return [K.y + (R + n) * Math.sin(A), K.z + R - (R + n) * Math.cos(A)];
  };
  const bent = (out, s0 = null) => out.map(p => {
    const A = turnAt(s0 ?? p[0]), c = Math.cos(A), q = Math.sin(A), v = (a, b) => [-a * c + b * q, -a * q - b * c];
    return [...spot(p[0], p[1], s0), ...v(p[2], p[3]), p[4], ...v(p[5], p[6]), p[0], p[1]];
  });
  const long = (corners) => bent(cut(outline(corners), 1));
  const bow = (g) => mapped(g, ([x, s, n]) => [x, ...spot(s, n)]);
  const rigid = (g, s0) => { const o = spot(s0, 0); g.rotateX(turnAt(s0) + Math.PI); g.translate(0, o[0], o[1]); return g; };
  const steel = [], bright = [], shade = [], dark = [], deep = [];
  const both = (list, g) => list.push(g, mirrored(g));
  const flat = (u, v, w) => [u, v, w];

  // ---- the cover: its skin leaves a field free, which the lettered face fills
  {
    const [a, b] = ENDS, c = CHAMFER, [ta, tb] = WORD.band, r = 0.32, in01 = (p) => p[8] > TOP - 1e-6 && p[7] > ta - 1e-6 && p[7] < tb + 1e-6;
    const skin = bent(cut(outline([{ p: [a, LIP] }, { p: [b, LIP] }, { p: [b, TOP - c], r, n: 2 }, { p: [b - c, TOP], r, n: 2 }, { p: [tb, TOP] }, { p: [ta, TOP] }, { p: [a + c, TOP], r, n: 2 }, { p: [a, TOP - c], r, n: 2 }]).map(p => (p[1] < LIP + 0.01 ? [...p.slice(0, 6), 0] : p)), 1));
    steel.push(prism(skin, { w0: -HALF, w1: HALF, e0: c, e1: c, n0: 0, n1: 0, ws: [-WORD.side, WORD.side], leave: (p, q, d, e) => in01(p) && in01(q) && Math.abs(d.w) < WORD.side + 1e-6 && Math.abs(e.w) < WORD.side + 1e-6 }));
    steel.push(prism(long(box(a + 0.05, b - 0.05, CEIL, LIP + 0.1)), { w0: -WALL.in - 0.2, w1: WALL.in + 0.2, grey: () => 0.8 }));
    // how far along the skin's grain the lettered field begins
    let U0 = 0; for (let i = 1; i < skin.length && !(Math.abs(skin[i][7] - tb) < 1e-6 && skin[i][8] > TOP - 1e-6); i++) U0 += Math.hypot(skin[i][0] - skin[i - 1][0], skin[i][1] - skin[i - 1][1]);
    const field = cut(outline([[-WORD.side, ta], [WORD.side, ta], [WORD.side, tb], [-WORD.side, tb]].map(p => ({ p }))), 1), words = letters();
    const lay = (g) => { const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (U0 + (tb - P.getY(i)) * (R + TOP) / R) / BRUSH_TILE, P.getX(i) / BRUSH_TILE); return bow(g); };
    const plain = (P) => traced(P, 40), sheet = (P, w, pits = [], g1 = 1) => prism(P, { w0: w - 0.01, w1: w, cap0: false, pits, g1, leave: () => true, to: flat });
    steel.push(lay(sheet(field, TOP, words.map(l => plain(back(l.edge))))));
    for (const l of words) {
      for (const h of l.holes) steel.push(lay(sheet(plain(h), TOP)));
      shade.push(lay(sheet(plain(l.edge), TOP - WORD.deep, l.holes.map(h => plain(back(h))), 0.45)));
      for (const w of [back(l.edge), ...l.holes]) shade.push(bow(prism(plain(w), { w0: TOP - WORD.deep, w1: TOP, cap0: false, cap1: false, grey: () => 0.2, to: flat })));
    }
  }

  // ---- the side walls: an inner layer with the scalloped slot, an outer one with the two pockets
  {
    const wall = long([{ p: [WALL.foot[0], WALL.low], r: 0.3 }, { p: [WALL.foot[1], WALL.low], r: 0.3 }, { p: [ENDS[1], LIP] }, { p: [ENDS[0], LIP] }]);
    const wave = (s) => Math.max(s >= SLOT.at[0] && s <= SLOT.at[4] ? SLOT.neck : 0, ...SLOT.at.map(c => Math.sqrt(Math.max(0, SLOT.r ** 2 - (s - c) ** 2))));
    const meet = Math.sqrt(SLOT.r ** 2 - SLOT.neck ** 2), stops = [];
    for (const c of SLOT.at) for (let k = 0; k <= 8; k++) { const first = c === SLOT.at[0], last = c === SLOT.at[4], from = first ? -SLOT.r : -meet, to = last ? SLOT.r : meet; stops.push(c + from + (to - from) * k / 8); }
    // even steps of angle at the two round ends
    const e0 = SLOT.at[0], e1 = SLOT.at[4]; for (const k of [0.1, 0.35]) stops.push(e0 - SLOT.r * Math.cos(k), e1 + SLOT.r * Math.cos(k));
    stops.sort((p, q) => p - q);
    const slot = traced([...stops.map(s => [s, SLOT.n + wave(s)]), ...stops.slice(1, -1).reverse().map(s => [s, SLOT.n - wave(s)])], 25);
    const pocket = long(back(box(...SLOT.s, SLOT.n - SLOT.half, SLOT.n + SLOT.half)).map(p => ({ ...p, r: SLOT.half * 0.98, n: 10 })));
    const mid = (PUSH.s[0] + PUSH.s[1]) / 2, well = PUSH.half + 0.1;
    const rest = bent(outline(back(box(PUSH.s[0] - 0.1, PUSH.to, PUSH.n - well, PUSH.n + well)).map(p => ({ ...p, r: well * 0.98, n: 10 }))), mid);
    both(steel, prism(wall, { w0: WALL.in, w1: WALL.mid, e0: 0.12, n0: 2, holes: [bent(slot)], g1: 0.75, grey: (p) => (p[8] < SLOT.n + SLOT.half && p[8] > SLOT.n - SLOT.half && p[7] > 0 && p[7] < 14.4 ? 0.55 : 1) }));
    both(steel, prism(wall, { w0: WALL.mid, w1: WALL.out, e1: 0.12, n1: 2, holes: [pocket, rest], cap0: false }));
    both(deep, prism(long(box(0.2, 14.4, -1.1, 1.6)), { w0: 10.02, w1: 10.24 }));

    // the pin that stands in the last place of the slot
    const s0 = SLOT.at[4], pin = screwAt(0, SLOT.n, PIN.x[1], { r: PIN.r, gap: 0, tall: PIN.x[1] - PIN.x[0], deep: 0.5, soft: 0.14, turn: 0.4 });
    both(bright, rigid(merge([pin.head, prism(circle(0, SLOT.n, PIN.r - 0.02), { w0: PIN.x[0], w1: PIN.x[0] + 0.02, cap1: false }), prism(circle(0, SLOT.n, PIN.neck), { w0: 9.9, w1: PIN.x[0] + 0.1 })]), s0));
    both(shade, rigid(pin.socket, s0));

    // the pusher: a body and, above the grooves, the five fields between them
    const len = PUSH.s[1] - PUSH.s[0], S = (d) => d - len / 2, floor = PUSH.x - PUSH.groove, rs = SCREW_R + 0.07, hole = circle(S(PUSH.screw), PUSH.n, rs, 28, true);
    // the pusher's outline with its half-round ends, or the part of it from a to b
    const tall = (d) => { const e = Math.min(d, len - d); return e >= PUSH.half ? PUSH.half : Math.sqrt(Math.max(0, PUSH.half ** 2 - (PUSH.half - e) ** 2)); };
    const part = (a, b) => {
      const at = [a, b]; for (let k = 0; k <= 12; k++) { const d = PUSH.half * (1 - Math.cos(Math.PI / 2 * k / 12)); at.push(d, len - d); }
      const on = [...new Set(at.map(d => +d.toFixed(6)))].filter(d => d === a || d === b || (d > a + (a ? 0.2 : 0) && d < b - (b < len ? 0.2 : 0))).sort((p, q) => p - q), up = on.filter(d => tall(d) > 1e-4);
      return traced([...on.map(d => [S(d), PUSH.n - tall(d)]), ...up.reverse().map(d => [S(d), PUSH.n + tall(d)])], 25);
    };
    const put = (g) => rigid(g, mid);
    const cuts = [0, ...PUSH.at.flatMap(d => [d - PUSH.wide / 2, d + PUSH.wide / 2]), len].map(d => +d.toFixed(6));
    both(steel, put(prism(part(0, cuts[9]), { w0: WALL.mid - 0.1, w1: floor, cap0: false, g1: 0.45, pits: [hole] })));
    for (let i = 0; i < 5; i++) {
      both(steel, put(prism(part(cuts[2 * i], cuts[2 * i + 1]), { w0: floor, w1: PUSH.x, e1: 0.13, n1: 1, cap0: false, pits: i ? [] : [hole] })));
    }
    const k = screwAt(S(PUSH.screw), PUSH.n, PUSH.x - 0.04, { r: SCREW_R, gap: 0.07, sunk: 0.04, lobe: 0.5, turn: 0.2 });
    both(bright, put(k.head)); both(shade, put(k.socket)); both(dark, put(k.ring));
  }

  // ---- inside: the centre blade, which holds the 12 o'clock half's last pin, and the two outer blades beside it
  {
    const [n0, n1] = BLADE.n, end = [{ p: [BLADE.to, n0], r: 0.4 }, { p: [BLADE.to, n1], r: 0.4 }], c = S12 - ROUND;
    const round = (s, dir, m = 14) => Array.from({ length: m + 1 }, (_, k) => { const a = dir * Math.PI / 2 + Math.PI * k / m, x = Math.cos(a), y = Math.sin(a); return { p: [s + T * x, T * y], nor: [x, y], g: 1 - 0.6 * Math.max(0, Math.abs(x) - 0.5) * 2 }; });
    steel.push(prism(long([...round(c, 1), ...end, { p: [-14.75, n1], r: 0.2 }, { p: [-14.75, T], r: 0.4 }]), { w0: -BLADE.centre, w1: BLADE.centre, e0: 0.12, e1: 0.12, n0: 2, n1: 2, g0: 0.4, g1: 0.4 }));
    both(steel, prism(long([{ p: [BLADE.from, n0], r: 0.2 }, ...end, { p: [BLADE.from, n1], r: 0.2 }]), { w0: BLADE.x[0], w1: BLADE.x[1], e0: 0.1, e1: 0.1, n0: 2, n1: 2, g0: 0.4, g1: 0.6 }));
    deep.push(prism(long(box(BLADE.from + 0.4, BLADE.to - 0.1, n1 + 0.03, n1 + 0.13)), { w0: -10.15, w1: 10.15 }));
    bright.push(rigid(prism(circle(0, ROD.n, ROD.r), { w0: -WALL.in - 0.1, w1: WALL.in + 0.1, cap0: false, cap1: false }), ROD.s));
    // the slide's end: a knuckle either side of the last centre bar, and the plate that joins them
    const k = S6 + ROUND, hole = bent(circle(k, 0, SCREW_R + 0.2, 28, true));
    both(steel, prism(long([{ p: [10.8, -0.35] }, { p: [14.05, -0.35] }, { p: [14.05, -T], r: 1.2, n: 6 }, ...round(k, -1), { p: [10.8, T] }]), { w0: BAND.rowCentre / 2 + 0.15, w1: 9.95, e0: 0.12, e1: 0.12, n0: 2, n1: 2, g0: 0.4, pits: [hole] }));
    steel.push(prism(long(box(10.8, 14.2, -0.35, T - 0.05, 0.1)), { w0: -3.9, w1: 3.9, grey: () => 0.5 }));
    const v = screwAt(0, 0, 9.92, { r: SCREW_R + 0.12, gap: 0.08, lobe: 0.62 });
    for (const [g, to] of [[v.head, bright], [v.socket, shade], [v.ring, dark]]) both(to, rigid(g, k));
  }

  group.add(meshOf(steel, F.blastAO, 'clasp steel'), meshOf(bright, F.screw, 'clasp pins and screws'), meshOf(shade, F.blastAO, 'clasp engraving and sockets'), meshOf(dark, F.seam, 'clasp seams'), meshOf(deep, F.deep, 'clasp depths'));
  if (report) report.clasp = { triangles: triangles(group), pins: [spot(S12, 0), spot(S6, 0)] };
  return { group };
}
