// The Marbella's folding clasp: the two short links that hold it, the cover with TIMEX cut in and a push button in each flank, the
// bracket over it on the wrist side, two curved blades one on the other under the links of the 12 o'clock half, and their hinge.
// Sizes [R] off the maker's pictures 03, 04 and 06, from the two clasp pins 13.35 apart. No picture shows it open: what lies between
// the cover and the bracket is [E], a dark block.
//
// The clasp's own frame: x across, y from the 12 half's clasp pin (0) to the 6 half's (13.35), z outwards. Seen from below with 6 up,
// +x is to the right and +y is up, so TIMEX stands as it reads.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { solveBand, pieceProfile, place } from './band.js';
import { timex, depthOf } from './letters.js';
import { BRACELET, Piece, frame, profile, drawStub } from './links.js';
import { Sheets, mix, smooth } from './solids.js';

export const CLASP = {
  cover: 10.2, half: 9.25,    // NOT IN DIMS: cover 10.2 long, not 10.35: picture 03 reads 10.1, and 10.35 would touch the short links
  top: 1.69, fall: 0.34, low: -1.88,   // outer face over the pins in its middle, how far it falls to its ends, its wrist side
  rim: 0.36,                  // the polished rolled rim
  textY: 0.4, cut: 0.1, slope: 0.12,  // TIMEX: its middle, this much towards 6 from the cover's; depth and width of its bevelled wall [E]
  buttonLong: 5.3, buttonOut: 1.1, buttonHigh: 1.15, buttonZ: -0.46, slotLong: 5.85, slotHigh: 1.42,
  sideIn: 8.7, sideOut: 9.4,  // the bracket's cheeks
  webZ: [-3.77, -3.32],       // its plate on the wrist side
  blade: 8.6, innerZ: [-3.66, -3.13], outerZ: [-3.05, -2.27],   // the blades where they leave the bracket
  bendY: 1.4, reach: 23.8,    // where they start to curve, and how far along them the hinge lies from there (35 from the 6 side's pin)
  barrel: 1.25, bore: 0.55,
  air: 0.16,                  // between the outer blade and the links' wrist faces
};

/** The blades' line: straight under the cover, then an arc towards the wrist, as open as the links outside it allow. d: distance outwards from
 *  the line z = -3.1. Returns [y, z, ny, nz] at s along it, s = 0 at bendY and growing away from the cover. */
const bladeLine = (R) => (s, d = 0) => {
  if (s <= 0) return [CLASP.bendY - s, -3.1 + d, 0, 1];
  const a = s / R; return [CLASP.bendY - (R + d) * Math.sin(a), -3.1 - R + (R + d) * Math.cos(a), -Math.sin(a), Math.cos(a)];
};
/** The flattest arc that keeps `air` from every link's wrist side. */
function fitBlades(S, o, stub) {
  const { at, heading } = S.clasp, c = Math.cos(heading), s = Math.sin(heading), local = ([y, z]) => [(y - at[0]) * c + (z - at[1]) * s, -(y - at[0]) * s + (z - at[1]) * c];
  const dense = (poly) => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return Array.from({ length: 12 }, (_, k) => [mix(p[0], q[0], k / 12), mix(p[1], q[1], k / 12)]); });
  const steel = [...S.up.pieces.slice(-8).map(p => place(pieceProfile(p.y0, p.y1, o), p.at, p.heading)), stub].flatMap(p => dense(p).map(local));
  // each point's distance from the arc of the outer blade's outer side
  const clear = (R) => Math.min(...steel.map(([y, z]) => { const dy = CLASP.bendY - y, dz = z + 3.1 + R; if (dy <= 0) return z - CLASP.outerZ[1]; const a = Math.atan2(dy, dz); return a * R > CLASP.reach + 1.4 ? 9 : Math.hypot(dy, dz) - R - (CLASP.outerZ[1] + 3.1); }));
  let lo = 15, hi = 90; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (clear(m) >= CLASP.air) lo = m; else hi = m; }
  // how deep the hinge then lies inside the links beside it
  const [hy, hz] = bladeLine(lo)(CLASP.reach, -0.15), deep = Math.min(...steel.map(([y, z]) => Math.hypot(y - hy, z - hz))) + CLASP.barrel;
  return { R: lo, clear: clear(lo), deep };
}

/** A flat part cut from sheet: a side profile between two sides x0 < x1, rolled edges, pin ends at [y, z] in the side named. */
function slab(P, rows, x0, x1, e, { pins = [], side = 0, g = 1 } = {}) {
  P.skin(rows, () => x0 + e, () => x1 - e, 2, true);
  for (const w of [1, -1]) {
    const x = w > 0 ? x1 : x0, mine = w === side ? pins : [], edge = P.roll([...rows, rows[0]].map(p => ({ ...p, x: x - w * e, m: [w, 0] })), e, g).slice(0, -1);
    P.wall(edge, [w, 0], () => x, mine.map(([y, z]) => [y, z, 0.55]), g);
    for (const [y, z] of mine) P.pin(w, () => w * x, y, z, 'gap', 0.55, 0.45);
  }
}
/** A sheet that follows the blades' line from s0 to s1, between two distances from it. */
function strip(line, s0, s1, d0, d1, n = 30, r = 0.12) {
  const at = (s, d, k, m) => { const [y, z, ny, nz] = line(s, d); return { y, z, n: [ny * k - nz * m, nz * k + ny * m] }; }, S = Array.from({ length: n + 1 }, (_, i) => mix(s0 + r, s1 - r, i / n));   // k: how far the face looks out, m: on along the line
  const bend = (s, d, a0) => [1, 2, 3, 4, 5].map(i => { const a = (a0 + i / 6) * Math.PI / 2, k = Math.cos(a), m = Math.sin(a); return at(s + r * m, d + r * k, k, m); });
  const out = [...S.map(s => at(s, d1, 1, 0)), ...bend(s1 - r, d1 - r, 0), at(s1, d1 - r, 0, 1), at(s1, d0 + r, 0, 1), ...bend(s1 - r, d0 + r, 1), ...S.slice().reverse().map(s => at(s, d0, -1, 0)), ...bend(s0 + r, d0 + r, 2), at(s0, d0 + r, 0, -1), at(s0, d1 - r, 0, -1), ...bend(s0 + r, d1 - r, 3)];
  let u = 0; out.forEach((p, i) => { if (i) u += Math.hypot(p.y - out[i - 1].y, p.z - out[i - 1].z); p.u = u; }); return out;
}
/** A tube along x, open at its ends to a dark bore. */
function tube(P, y, z, R, r, x0, x1) {
  const run = [[r, x0 + 0.7, 0, -1], [r, x0 + 0.06, 0, -1], [r + 0.06, x0, -1, 0], [R - 0.08, x0, -1, 0], [R, x0 + 0.08, 0, 1], [R, x1 - 0.08, 0, 1], [R - 0.08, x1, 1, 0], [r + 0.06, x1, 1, 0], [r, x1 - 0.06, 0, -1], [r, x1 - 0.7, 0, -1]], N = 36;
  P.sheets.grid(P.key, run.length, N + 1, (i, j) => { const a = j * 2 * Math.PI / N, [q, x, k, m] = run[i], c = Math.cos(a), s = Math.sin(a); return P.v([x, y + q * c, z + q * s], [k, m * c, m * s], [x, a * R]); });
  for (const [x, w] of [[x0 + 0.5, -1], [x1 - 0.5, 1]]) P.sheets.grid('gap', 2, 19, (i, j) => { const a = j * Math.PI / 9; return P.v([x, y + i * (r + 0.02) * Math.cos(a), z + i * (r + 0.02) * Math.sin(a)], [w, 0, 0], [0, 0]); });
}

function cover(sheets, F, y0, y1) {
  const C = CLASP, mid = (y0 + y1) / 2, long = y1 - y0, e = C.rim, P = new Piece(sheets, 'steel', F, { seed: 7, up: C.top, arch: (x, y) => C.fall * ((y - mid) / (long / 2)) ** 2 });
  const rows = profile([[y0, C.low, 0.5], [y1, C.low, 0.5], [y1, C.top, e], [y0, C.top, e]], [], 0.8), xs = C.half - e, flat = (p) => p.n[1] > 0.9999, rim = (p) => p.z > C.top - e - 1e-6;
  const at = (ok) => { const n = rows.length, i = rows.findIndex((p, k) => ok(p) && !ok(rows[(k + n - 1) % n])), out = []; for (let k = 0; k < n && ok(rows[(i + k) % n]); k++) out.push(rows[(i + k) % n]); return out; };
  P.skin(at(p => !rim(p) || p.n[0] ** 2 > 0.9999), () => -xs, () => xs, 6);
  P.key = 'polish';
  for (const w of [1, -1]) P.skin(at(p => rim(p) && p.n[0] * w >= -1e-6 && p.n[1] > -1e-6 && (p.y - mid) * w > 0 && (!flat(p) || Math.abs(p.y - mid) > long / 2 - e - 1e-6)), () => -xs, () => xs, 6);
  const sides = [1, -1].map(w => P.roll([...rows, rows[0]].map(p => ({ ...p, x: w * xs, m: [w, 0] })), e).slice(0, -1));
  P.key = 'steel';
  // the outer face, TIMEX sunk in it: a height field, fine only where the letters are
  const L = timex(2.4), d = depthOf(L), yT = mid + C.textY, hx = 6.5, hy = 1.35, step = 0.036;
  const sink = (x, y) => (Math.abs(x) > hx || Math.abs(y - yT) > hy ? 0 : C.cut * smooth(-d(x, y - yT) / C.slope));
  const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), field = (X, Y, cut) => P.sheets.grid('steel', Y.length, X.length, (i, j) => {
    const x = X[j], y = Y[i], h = 0.012; if (!cut) return P.v([x, y, C.top], [0, 0, 1], [y, x]);
    const s = sink(x, y); return P.v([x, y, C.top - s], [(sink(x + h, y) - sink(x - h, y)) / (2 * h), (sink(x, y + h) - sink(x, y - h)) / (2 * h), 1], [y, x], 1 - 0.18 * s / C.cut); });
  const fine = line(yT - hy, yT + hy, Math.round(2 * hy / step));
  field(line(-hx, hx, Math.round(2 * hx / step)), fine, true);
  for (const w of [1, -1]) field([w * hx, w * xs], fine, false);
  field([-xs, -hx, hx, xs], line(y0 + e, yT - hy, 8), false); field([-xs, -hx, hx, xs], line(yT + hy, y1 - e, 8), false);
  // flanks: the slot with its button, and a pin end
  const by = mid, bz = C.buttonZ, sl = C.slotLong / 2, sh = C.slotHigh / 2, r = 0.32, ring = [];
  for (const [cy, cz, a0] of [[sl - r, sh - r, 0], [r - sl, sh - r, 1], [r - sl, r - sh, 2], [sl - r, r - sh, 3]]) for (let k = 0; k <= 5; k++) { const a = (a0 + k / 5) * Math.PI / 2; ring.push([by + cy + r * Math.cos(a), bz + cz + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  [1, -1].forEach((w, i) => {
    P.wall(sides[i], [w, 0], () => w * C.half, [ring.map(q => [q[0], q[1]]), [y1 - 1.11, -0.77, 0.55]]);
    P.pin(w, () => C.half, y1 - 1.11, -0.77, 'gap', 0.55, 0.45);
    sheets.grid('gap', 2, ring.length + 1, (a, b) => { const q = ring[b % ring.length]; return P.v([w * (C.half - 0.02 - 0.75 * a), q[0] + 0.004 * q[2], q[1] + 0.004 * q[3]], [0, -q[2], -q[3]], [0, 0]); });
    sheets.face('gap', ring.map(q => [q[0], q[1]]), [], ([y, z]) => P.v([w * (C.half - 0.77), y, z], [w, 0, 0], [0, 0]));
    // the button: a slice of a disc, its rim outwards, brushed, with rolled edges
    const be = 0.11, h = C.buttonLong / 2, out = C.buttonOut, foot = 0.15, R = (h * h + (out - foot) ** 2) / (2 * (out - foot)), axis = C.half + out - R, B = Math.asin((h - be) / (R - be)), high = C.buttonHigh / 2, n = 26;
    const rimAt = Array.from({ length: n + 1 }, (_, k) => { const a = mix(-B, B, k / n); return [axis + R * Math.cos(a), by + R * Math.sin(a), Math.cos(a), Math.sin(a)]; });
    const cx = axis + (R - be) * Math.cos(B), turn = [0, 1, 2, 3].map(k => mix(Math.PI / 2, B, k / 4)), nose = (t, a) => [cx + be * Math.cos(a), by + t * (h - be + be * Math.sin(a)), Math.cos(a), t * Math.sin(a)];
    const plan = [[C.half - 0.7, by - h, 0, -1], ...turn.map(a => nose(-1, a)), ...rimAt, ...turn.slice().reverse().map(a => nose(1, a)), [C.half - 0.7, by + h, 0, 1]];
    const sec = [...[0, 1, 2, 3].map(k => { const a = k * Math.PI / 6; return [be * (Math.sin(a) - 1), -high + be * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]; }), ...[3, 2, 1, 0].map(k => { const a = k * Math.PI / 6; return [be * (Math.sin(a) - 1), high - be * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]; })];
    sheets.grid('steel', plan.length, sec.length, (a, b) => { const [x, y, mx, my] = plan[a], [q, z, k, nz] = sec[b]; return P.v([w * (x + q * mx), y + q * my, bz + z], [w * mx * k, my * k, nz], [y, z]); });
    for (const t of [1, -1]) sheets.face('steel', plan.map(([x, y, mx, my]) => [x - be * mx, y - be * my]), [], ([x, y]) => P.v([w * x, y, bz + t * high], [0, 0, t], [y, x]));
  });
}

export function buildClasp({ M = {}, F = {}, report = null } = {}) {
  const o = BRACELET, S = solveBand(o), { clasp, up, down } = S, group = new THREE.Group(), sheets = new Sheets(), C = CLASP, bad = [];
  if (!clasp) return { group };
  const T = frame(clasp.at, clasp.heading), n = clasp.length, stubs = [drawStub(sheets, up.stub, 1, 90), drawStub(sheets, down.stub, -1, 95)];
  // both short links' outlines, in the clasp's frame: nothing of them may touch the cover
  const flatOf = (B) => profile(B.corners).map(p => B.frame.p([0, p.y, p.z])).map(([, y, z]) => [y, z]), y0 = (n - C.cover) / 2, y1 = n - y0, c = Math.cos(clasp.heading), s = Math.sin(clasp.heading);
  const local = ([y, z]) => [(y - clasp.at[0]) * c + (z - clasp.at[1]) * s, -(y - clasp.at[0]) * s + (z - clasp.at[1]) * c];
  const air = [y0 - Math.max(...flatOf(stubs[0]).map(local).map(p => p[0])), Math.min(...flatOf(stubs[1]).map(local).map(p => p[0])) - y1];
  air.forEach((a, i) => { if (a < 0.05) bad.push(`the short link on the ${i ? 6 : 12} side comes within ${a.toFixed(3)} of the cover`); });
  const fit = fitBlades(S, o, flatOf(stubs[0])), line = bladeLine(fit.R), P = new Piece(sheets, 'steel', T, { seed: 3 });
  if (fit.clear < 0.1) bad.push(`the blades come within ${fit.clear.toFixed(3)} of the links`);
  if (fit.deep > 3.2) bad.push(`the hinge stands ${fit.deep.toFixed(2)} inside the links, over 3.2`);
  cover(sheets, T, y0, y1);

  // the bracket: two cheeks that come down to the 6 half's pin, and the plate over them
  const webEnd = 3.0, tail = n + 1.15;
  const cheek = profile([[webEnd, C.webZ[1] + 0.02, 0.13], [tail, C.webZ[1] + 0.02, 0.13], [tail, 1.12, 1.1], [n - 1.15, 1.12, 1.1], [n - 1.15, C.low - 0.05, 0.2], [webEnd, C.low - 0.05, 0.4]]);
  const web = profile([[webEnd, C.webZ[0], 0.13], [tail, C.webZ[0], 0.13], [tail, C.webZ[1], 0.13], [webEnd, C.webZ[1], 0.13]]);
  for (const w of [1, -1]) slab(P, cheek, w > 0 ? C.sideIn : -C.sideOut, w > 0 ? C.sideOut : -C.sideIn, 0.08, { pins: [[n, 0]], side: w });
  P.key = 'satin'; slab(P, web, -C.sideOut, C.sideOut, 0.12);
  // the blades, and the ears of the outer one that come down to the 12 half's pin
  const from = C.bendY - webEnd + 0.03, L = C.reach;
  slab(P, strip(line, from, L - 0.75, C.innerZ[0] + 3.1, C.innerZ[1] + 3.1), -C.blade, C.blade, 0.07);
  slab(P, strip(line, from - 1.2, L - 2.6, C.outerZ[0] + 3.1, C.outerZ[1] + 3.1), -C.blade, C.blade, 0.09);
  slab(P, strip(line, L - 2.8, L - 0.7, -0.05, 0.5, 6), -4.2, 4.2, 0.07);
  P.key = 'steel';
  const ear = profile([[-1.1, -2.62, 0.1], [1.15, -2.62, 0.1], [1.15, 1.12, 0.75], [-1.1, 1.12, 0.75]]);
  for (const w of [1, -1]) slab(P, ear, w > 0 ? C.sideIn - 0.12 : -C.sideOut + 0.06, w > 0 ? C.sideOut - 0.06 : -C.sideIn + 0.12, 0.08, { pins: [[0, 0]], side: w });
  P.key = 'satin';
  const [hy, hz] = line(L, -0.15); for (const [a, b] of [[-C.blade, -4.3], [-4.25, 4.25], [4.3, C.blade]]) tube(P, hy, hz, C.barrel, C.bore, a, b);
  // the two pins, seen in the short links' corner cut-outs
  P.key = 'polish'; for (const y of [0, n]) sheets.grid('polish', 2, 17, (i, j) => { const a = j * Math.PI / 8; return P.v([mix(-8.8, 8.8, i), y + 0.42 * Math.cos(a), 0.42 * Math.sin(a)], [0, Math.cos(a), Math.sin(a)], [0, 0], 0.75); });
  P.block('gap', [-8.65, 8.65], [4.7, y1 + 0.1], [-3.35, C.low + 0.05]);
  P.block('gap', [-8.65, 8.65], [y1 + 0.05, tail - 0.15], [-3.35, -2.45]);
  const G = sheets.geometries();
  for (const [key, mat, what] of [['steel', M.brushedAO, 'cover, short links and bracket, brushed'], ['polish', M.polishedAO, 'cover rim and pins, polished'], ['satin', M.satin, 'blades, satin'], ['gap', F.gap, 'dark in the gaps']]) { const mesh = new THREE.Mesh(G[key], mat); mesh.name = `clasp, ${what}`; group.add(mesh); }
  if (report) report.clasp = { bladeRadius: +fit.R.toFixed(1), bladeAir: +fit.clear.toFixed(2), hingeDepth: +fit.deep.toFixed(2), coverAir: air.map(v => +v.toFixed(2)), failures: bad };
  reportLoop(report, 'clasp', bad);
  return { group };
}
