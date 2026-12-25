// The bracelet from the case to the clasp: on each half the end link, whose tabs reach into the case, and the links of
// band.js's solved loop. The clasp's own two halves are clasp.js; the link's shape is links.js.
// buildBracelet is not async and paints nothing: tools/watch3d-loopcheck.mjs runs it in node with no materials.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { rng } from '../../kit/geo.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { BAND, TURN0, solveBand } from './band.js';
import { D, endFaceZ, facetSlope } from './dims.js';
import { Faces } from './solid.js';
import { plain } from './logo.js';
import { Steel, seat, addLink, addTongue, addGap, across, wall, arc, widths, outlines, bevel, R, P, DROP, HAIR, Y_END } from './links.js';

export const BRACELET = BAND;      // the written figures, for the loop check

const PINNED = [5, 7];             // [R] first and last link whose pin shows in the flank (the sixth to the eighth; not the ninth)
const PIN_R = 0.52;                // [R] radius of the pin's hole
// --- the end link; |y| and z are the watch's own ---
const TAB_Z = D.lowTopZ;           // [R] the tabs' tops are level with the lug's lower step: the notch's walls stand 0.85 over them (corner-a, tab-a, tab-b)
const TAB_LOW = 0.02;              // [R] their undersides, level with the case's
const TAB = { x0: 10.95, x1: 15.22, y0: 17.0, y1: 19.45 };   // [R] 0.1 clear of the notch; [E] 0.03 clear of the lug, for the whole length of the end link
const FOLD = D.s2 - D.lugInX;      // [R] |y| where the tab folds down into the end face, in line with the lug's facet
const FOLD_R = 0.2;                // [E] radius of the polished fold
const HOOD = { y: 19.3, z: 0.9 };  // the body reaches in under the case's hood to here
const STRIP_Y = 21.05;             // [R] between the tabs the satin starts here; from the hood out to it lies a polished strip, let in by DROP
const HOLE = { x: 12.7, y0: 19.45, y1: 21.3, deep: 1.35 };   // [R] the opening for the spring bar, from behind; [E] its depth
const BAR_Y = 20.75;               // [R] the spring bar
const PRMGI = { cap: 1.15, width: 4.15, y: [3.6, 2.25] };    // [R] on the first link's inside, by half (12, 6), from pin A

/** The end link of one half. Its frame is a link's whose pin B is the loop's first pin; (y, z) figures of the watch are turned into it. */
function addEndLink(K, sy, shift) {
  const h = Math.atan(facetSlope), c = Math.cos(h), s = Math.sin(h), P0 = BAND.pin0, at = [P0[0] - P * c, P0[1] - P * s];
  const to = (y, z) => { const a = y - at[0], b = z - at[1]; return [a * c + b * s, -a * s + b * c]; };   // the watch's (y, z) in the link's frame
  const on = (y, v) => to(y, at[1] + ((y - at[0]) * s + v) / c)[0];                                       // where the plane v high passes |y|
  K.place(seat(at, h, sy), shift);
  const { satin: S, bright: B, dark: N } = K, up = [0, 0, 1], yF = to(FOLD, endFaceZ(FOLD))[0];
  const half = () => TAB.x1, rim = half, xt = widths(-1).tongue, yT = Y_END - HAIR - 0.01, low = 0.4;
  const both = (z, list) => [...list, ...list.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, z]);
  const tilt = [0, s, c], out = [0, -s, -c], back = [0, -c, s];                                           // the watch's +z, -z and its way in to the dial, in this frame

  // --- end face and the polished strip let into it under the hood ---
  const t = FOLD_R * Math.tan(-h / 2), yS = on(STRIP_Y, R), yH = on(D.hoodEndY + 0.03, R - DROP), xs = TAB.x0;
  S.face(both(R, [[xs, yS], [xs, yF + t], [half(yF), yF + t], [rim(yT), yT]]), up);
  B.face(both(R - DROP, [[xs, yS], [xs, yH]]), up, [1, 0, 0]);
  wall(B, yS, R - DROP, R, -xs, xs, -1, 0.7, 1);
  B.edge([-xs, yS, R], [xs, yS, R], up, [0, -1, 0], HAIR);
  const far = arc(yT, R - HAIR - 0.01, HAIR + 0.01, 90, 0, 4);
  across(B, bevel(far), (y) => -rim(y), rim);
  addTongue(K, xt, Y_END, true);

  // --- wrist side: one satin plane from the case's step to the tongue's tip, less the two openings for the spring bar ---
  const yW = on(HOOD.y + 0.3, -R), yL = Y_END - low, h0 = on(HOLE.y0, -R), h1 = on(HOLE.y1, -R), tip = P + R - 0.85, zf = HOLE.deep - R;
  S.face(both(-R, [[xs, yW], [xs, h0], [HOLE.x, h0], [HOLE.x, h1], [half(h1), h1], [rim(yL), yL], [xt, yL], [xt, tip]]), [0, 0, -1]);
  const roll = arc(yW, 0.3 - R, 0.3, 270, 200, 6), top = to(HOOD.y, HOOD.z), last = roll[roll.length - 1];
  across(S, roll, -xs, xs, (q, k) => 1 - 0.4 * k);
  S.face([[-xs, last.y, last.z], [xs, last.y, last.z], [xs, ...top], [-xs, ...top]], back, [0, 0, 1], { g: 0.4 });
  S.face([[-xs, ...top], [xs, ...top], [xs, ...to(D.hoodEndY + 0.03, HOOD.z)], [-xs, ...to(D.hoodEndY + 0.03, HOOD.z)]], tilt, [0, 1, 0], { g: 0.4 });
  for (const m of [1, -1]) {
    const X = (x) => (y) => m * (typeof x === 'function' ? x(y) : x), q3 = (x, y, z) => [m * x, ...to(y, z)];
    wall(S, Y_END, low - R, R - HAIR - 0.01, X(xt), X(rim), 1, 0.12, 0.35);
    across(S, arc(yL, low - R, low, 0, -90, 8), X(xt), X(rim), (q, k) => 0.12 + 0.88 * k);
    // --- the tab: top, fold, underside, its end towards the dial and its two sides ---
    const { x0, x1, y0, y1 } = TAB, rows = arc(0, 0, 1, 0, 1, 6).map((_, i) => { const a = -h * i / 6; return { n: [0, Math.sin(h + a), Math.cos(h + a)] }; });
    const c0 = to(FOLD - t, TAB_Z - FOLD_R);
    S.face([q3(x0, y0, TAB_Z), q3(x1, y0, TAB_Z), q3(x1, FOLD - t, TAB_Z), q3(x0, FOLD - t, TAB_Z)], tilt);
    B.grid(rows.map(({ n }) => [x0, x1].map(x => ({ p: [m * x, c0[0] + n[1] * FOLD_R, c0[1] + n[2] * FOLD_R], n }))));
    const rr = 0.35, foot = [[x0, y1], [x0, y0 + rr], ...arc(x0 + rr, y0 + rr, rr, 180, 270, 5).map(q => [q.y, q.z]), ...arc(x1 - rr, y0 + rr, rr, 270, 360, 5).map(q => [q.y, q.z]), [x1, y1]];
    S.face(foot.map(([x, y]) => q3(x, y, TAB_LOW)), out);
    for (let i = 0; i + 1 < foot.length; i++) {                                                           // round the tab, with its rounded corners
      const [a, b] = foot[i], [u, v] = foot[i + 1], n = [m * (v - b), -(u - a) * c, (u - a) * s];
      S.face([q3(a, b, TAB_LOW), q3(u, v, TAB_LOW), q3(u, v, TAB_Z), q3(a, b, TAB_Z)], n, tilt, { g: (p) => (p[1] * s + p[2] * c > to(18, 1)[0] * s + to(18, 1)[1] * c ? 0.8 : 0.4) });
    }
    const tab = [[y1, TAB_LOW], [y0 + rr, TAB_LOW], [y0 + rr, TAB_Z], [FOLD - t, TAB_Z]].map(([a, b]) => to(a, b));
    for (const [a, b, nx] of [[x0, x0, -1], [x1, x1, 1]]) B.edge([m * a, ...tab[2]], [m * b, ...tab[3]], tilt, [m * nx, 0, 0], HAIR);
    B.edge(q3(x0 + rr, y0, TAB_Z), q3(x1 - rr, y0, TAB_Z), tilt, back, HAIR);
    S.face([q3(x0, y1, TAB_LOW), q3(x1, y1, TAB_LOW), [m * x1, h0, zf], [m * x0, h0, zf]], [0, c, -s], [1, 0, 0], { g: 0.3 });
    // --- flanks: the one against the lug, and the wall between tab and strip ---
    const strip = to(D.hoodEndY + 0.03, HOOD.z);
    B.face([[m * x1, yF + t, R], [m * half(yT), yT, R], [m * half(Y_END), Y_END, R - HAIR - 0.01], [m * half(Y_END), Y_END, low - R], [m * half(yL), yL, -R], [m * half(h1), h1, -R], [m * half(h1), h1, zf], [m * x1, h0, zf], [m * x1, ...tab[0]], [m * x1, ...tab[3]]], [m, 0, 0], [0, 1, 0], { g: 0.8 });
    B.edge([m * x1, yF + t, R], [m * half(yT), yT, R], up, [m, 0, 0], HAIR);
    B.face([[m * xs, yF + t, R], [m * xs, yS, R], [m * xs, yS, R - DROP], [m * xs, yH, R - DROP], [m * xs, ...strip], [m * xs, ...to(y1, HOOD.z)], [m * xs, ...to(y1, TAB_Z)], [m * xs, ...tab[3]]], [-m, 0, 0], [0, 1, 0], { g: 0.75 });
    B.edge([m * xs, yF + t, R], [m * xs, yS, R], up, [-m, 0, 0], HAIR);
    // --- the opening for the spring bar, and the bar, stepped, across to the lug ---
    N.face([[m * HOLE.x, h0, zf], [m * x1, h0, zf], [m * x1, h1, zf], [m * HOLE.x, h1, zf]], [0, 0, -1]);
    S.face([[m * HOLE.x, h0, -R], [m * HOLE.x, h1, -R], [m * HOLE.x, h1, zf], [m * HOLE.x, h0, zf]], [m, 0, 0], [0, 1, 0], { g: 0.25 });
    S.face([[m * HOLE.x, h1, -R], [m * half(h1), h1, -R], [m * half(h1), h1, zf], [m * HOLE.x, h1, zf]], [0, -1, 0], [1, 0, 0], { g: 0.25 });
    const bar = [on(BAR_Y, 0.85 - R), 0.85 - R], r = [[0.2, 12.6], [0.2, 13.25], [0.33, 13.25], [0.33, 14.25], [0.24, 14.3], [0.24, 14.42], [0.31, 14.47], [0.31, 15.24]];
    for (let i = 0; i + 1 < r.length; i++) { const [a, b] = r[i], [u, v] = r[i + 1], f = b === v; B.turned([[a, m * b, f ? 0 : 1, f ? -m : 0], [u, m * v, f ? 0 : 1, f ? -m : 0]], 18, { axis: 'x', at: [0, ...bar] }); }
    // a dark filler between flank and lug, so that nothing shows past them; under the lug's foot it is the shaded side seen there
    const f0 = x1 - 0.1, f1 = D.lugInX - 0.01, g0 = h1 + 0.02, g1 = Y_END - 0.01, zt = R - 0.15, zb = 0.01 - R;
    N.face([[m * f0, g0, zt], [m * f1, g0, zt], [m * f1, g1, zt], [m * f0, g1, zt]], up);
    N.face([[m * f0, g1, zb + low], [m * f1, g1, zb + low], [m * f1, g1, zt], [m * f0, g1, zt]], [0, 1, 0]);
    N.face([[m * f1, g0, zb], [m * f1, g1 - low, zb], [m * f1, g1, zb + low], [m * f1, g1, zt], [m * f1, g0, zt]], [m, 0, 0]);
    N.face([[m * f0, g0, zb], [m * f1, g0, zb], [m * f1, g1 - low, zb], [m * f0, g1 - low, zb]], [0, 0, -1]);
  }
}

export function buildBracelet({ F = {}, report }) {
  const group = new THREE.Group(), warn = (t) => (report.warnings = report.warnings || []).push(`bracelet: ${t}`);
  let band;
  try { band = solveBand(BRACELET); } catch (e) { report.bracelet = { failures: [e.message] }; warn(e.message); return { group }; }
  const { L, failures, summary } = band, n = BRACELET.segments;
  report.bracelet = summary;

  const K = new Steel(), cut = new Faces(), r = rng(138), own = () => [r() * 9, r() * 9];
  for (const [i, sy] of [1, -1].entries()) {
    addEndLink(K, sy, own());
    for (let k = 0; k <= n; k++) {
      // the floor of the open lines at pin k, turned half way between its two links
      K.place(seat(L.pins[k], ((k ? L.heading[k - 1] : Math.atan(facetSlope)) + (k < n ? L.heading[k] : L.headHeading)) / 2, sy));
      addGap(K, k);
      if (k === n) break;
      const w = widths(k);
      K.place(seat(L.pins[k], L.heading[k], sy), own());
      addLink(K, w, { pins: k >= PINNED[0] && k <= PINNED[1] ? [{ y: 0, z: 0, r: PIN_R }] : [] });
    }
    // PRMGI on the first link's inside: the letters' heads towards the case on both halves [R]
    cut.place(seat(L.pins[0], L.heading[0], sy));
    const word = (p) => p.map(([u, v]) => [sy * u, PRMGI.y[i] - v, -R - 0.012]);
    for (const { outer, holes } of plain('PRMGI', PRMGI.cap, { w: 0.085, width: PRMGI.width })) cut.face(word(outer), [0, 0, -1], [0, 1, 0], { holes: holes.map(word) });
  }
  K.into(group, F, 'links');
  group.add(cut.mesh(F.engrave, 'links engraving', { cast: false }));

  // The band's own check, at the kit's own limits (ripple 0.10, step 0.05, mismatch 0.04 of the thickness). The tongue is lower
  // by design and is left out; so is the joint at the case, where the end link's flat face lies flush with the lug's facet.
  const o = outlines(), flat = o.ears.map(q => [q.y, q.z]), all = Array.from({ length: n }, (_, k) => k);
  const smooth = checkBand(L, { outer: all.map(k => placeLink(L, k, flat)), centre: all.map(k => placeLink(L, k, o.body)), thickness: 2 * R, turn0: TURN0 });
  summary.band = { ripple: smooth.ripple, step: smooth.step, mismatch: smooth.mismatch, seam: smooth.seam };
  summary.failures = [...failures, ...smooth.failures];
  summary.failures.forEach(warn);
  bothSides(group, 'links satin');
  return { group };
}
