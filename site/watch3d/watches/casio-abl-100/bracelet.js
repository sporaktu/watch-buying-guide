// The bracelet: the two end pieces between the lugs and all links of solveBand() (band.js) up to the clasp. The links inside the clasp and the tail are
// clasp.js's, which uses addPiece() from here.
//
// A link is a strip of steel folded round its two pins. Each bar is one closed body that shares no corner with another, because the wrist view takes
// links out and copies them (docs/watch3d-wrist-view.md). Runs in node without materials: tools/watch3d-loopcheck.mjs.
import * as THREE from '../../vendor/three.module.js';
import { checkBand } from '../../kit/knuckle.js';
import { polyGap } from '../../kit/link.js';
import { D } from './dims.js';
import { BAND, columnsAt, overhang, pieceProfile, place, solveBand, widthAt } from './band.js';
import { bar, lerp, RAD, roundCorners, sheet, steel, track, words } from './bracelet-shapes.js';

export const BRACELET = BAND;

const N = 4;                 // steps in each run of a link's side
const LOOK = {
  edge: 0.07,                // [E] the long edges' round: a fine bright line on Casio's picture, 2 px at 26 px a mm
  corner: 0.1,               // [R] the bars' corners seen from above (Horlogeband's picture); the band's own outer edge has none
  seam: [0.3, 0.2],          // [R] on the wrist side each link shows two rolls that meet in its middle (the same part from behind); [E] how wide and deep
  grain: { cell: 0.12, tone: 0.34, tip: 0.16 },   // [R] the rolled ends' sandy grain: specks 3 to 5 px wide at 33 px a mm on Casio's picture; [E] tone and tip
};
/** The band's metals by the names steel() collects them under. */
export const metals = (B, F) => (B ? { brushed: B.band.bandAO, edge: B.band.edgeAO, fold: B.band.fold, dark: F.dark } : null);

/** A piece's own frame (y along it from its first pin, z out of the band) in the watch's axes. down: the half at 6 o'clock. */
export const frameOf = (p, down) => {
  const m = new THREE.Matrix4().makeTranslation(0, p.at[0], p.at[1]).multiply(new THREE.Matrix4().makeRotationX(p.heading));
  return down ? new THREE.Matrix4().makeRotationZ(Math.PI).multiply(m) : m;
};
/** pieceProfile with the fold's seam across the wrist side. runs: the rows where the outer face, the rolled ends and the wrist side begin; the brushing runs a little way down the roll [R]. */
export function linkSide(y0, y1, bend, seam = true) {
  const n = N, all = pieceProfile(y0, y1, bend, BAND, n), low = all.slice(0, n + 1), rest = all.slice(n + 1);
  let under = [low[0], low[n]];
  if (seam) {
    const mid = (y0 + y1) / 2, z = low[n / 2][1], [w, d] = LOOK.seam, q = lerp(low[0][0], mid - w, 0.55);
    const half = [[q, lerp(low[0][1], z, 0.8)], [mid - w, z + 0.01], [mid - w * 0.5, z + d * 0.22], [mid - w * 0.16, z + d]];
    under = [low[0], ...half, ...half.map(([y, h]) => [2 * mid - y, h]).reverse(), low[n]];
  }
  const u = under.length, prof = [...under, ...rest];
  return { prof, top: [u + 2 * n - 1, u + 3 * n + 1], far: [u + n - 1, u + 2 * n - 1], near: [u + 3 * n + 1, u + 4 * n + 1], wrist: [u + 4 * n + 1, prof.length + u + n - 1] };
}
/** One bar from x0(y) to x1(y) in a piece's frame. a, b: how its sides at x0 and x1 look. */
function addBar(S, { y0, y1, bend, seam, s, seed, grain }, x0, x1, a, b, m) {
  const { prof, top, far, near, wrist } = linkSide(y0, y1, bend, seam), k = bend / (y1 - y0), ym = (y0 + y1) / 2, sag = (y) => -k * (y - ym) ** 2 / 2 + k * (BAND.pitch / 2) ** 2 / 2;
  const i0 = Math.min(y0 + 1, ym - 0.1), i1 = Math.max(y1 - 1, ym + 0.1), mid = (i) => { const y = i0 + (i1 - i0) * Math.round(3 * Math.min(1, Math.max(0, (prof[i][0] - i0) / (i1 - i0)))) / 3; return [y, sag(y)]; };
  // every link was brushed by itself, so its lines start somewhere else
  bar(S, { prof, mid, x0, x1, a, b, grain, seed, uv: [s + seed * 5.3, seed * 3.7],
    skins: [['brushed', ...top], ['brushed', ...far, true], ['brushed', ...near, true], ['fold', ...wrist]] }, m);
}
const hair = { r: LOOK.edge, round: LOOK.corner, deep: true }, flank = { r: LOOK.edge * 1.3, round: 0 };

/** All bars of one piece: a wide one each side and columns 2 and 4, or columns 1, 3 and 5; and the dark behind the gaps over and beside it. */
export function addPiece(S, p, down) {
  const m = frameOf(p, down), cols = columnsAt(), in5 = cols[4][1] + BAND.rowGap, half = (y) => widthAt(p.s + y) / 2, of = (i) => ({ y0: p.y0, y1: p.y1, bend: p.bend, seam: true, s: p.s, seed: p.pin * 7 + i + (down ? 400 : 0), grain: p.inClasp ? null : LOOK.grain });   // inside the clasp the ends are covered
  const narrow = (i, q = of(i)) => addBar(S, q, () => cols[i][0], () => cols[i][1], hair, hair, m);
  if (p.tip) {      // the half links that hold the last pin, and the plain bar at the end
    const near = { ...of(1), y1: BAND.pitch - overhang() + 0.3, bend: 0, seam: false }, far = { ...of(9), y0: BAND.pitch - overhang(), bend: 0, seam: false };
    narrow(1, near); narrow(3, { ...near, seed: near.seed + 2 });
    addBar(S, near, () => in5, half, hair, flank, m); addBar(S, near, (y) => -half(y), () => -in5, flank, hair, m);
    addBar(S, far, (y) => -half(y), half, flank, flank, m);
  } else if (p.row === 'inner') [0, 2, 4].forEach(i => narrow(i));
  else { narrow(1); narrow(3); addBar(S, of(5), () => in5, half, hair, flank, m); addBar(S, of(6), (y) => -half(y), () => -in5, flank, hair, m); }
  darkOver(S, p.row, p.tip ? -0.1 : p.y0 + 1, p.tip ? 1.1 : p.y1 - 1, BAND.pitch / 2, half(BAND.pitch / 2), m, p.tip);
}
/** Dark in the steel: along the five rows' own gaps from ya to yb, and, over a piece of one row, behind the gap of the other at y. */
function darkOver(S, row, ya, yb, y, half, m, rowsOnly = false) {
  for (let i = 0; i <= BAND.columns; i++) { const x = (i - BAND.columns / 2) * BAND.column; S.dark(x - 0.24, x + 0.24, ya, yb, -0.42, 0.28, m); }
  if (rowsOnly) return;
  for (const [x0, x1] of gapsOf(row === 'outer' ? 'inner' : 'outer', half)) S.dark(x0, x1, y - BAND.gap / 2 - 0.4, y + BAND.gap / 2 + 0.4, -0.4, 0.26, m);
}
const gapsOf = (row, half) => {
  const cols = columnsAt().map(([a, b]) => [a + 0.12, b - 0.12]), x = columnsAt()[4][1] + 0.2;
  return row === 'inner' ? [cols[0], cols[2], cols[4]] : [cols[1], cols[3], [x, half - 0.14], [-half + 0.14, -x]];
};

// ---- the end pieces: one sheet, rolled round the spring bar, flat between the lugs, with three fingers folded round pin 0
const END = {
  tubeR: 1.25,               // [E] just inside the lug's underside; [R] 3 mm of tube is seen from behind (casio-abl100-back.jpg)
  half: D.notchX - 0.05,
  sheet: 0.45,               // [E]
  bend: 4,                   // [E] the radius with which the plate runs into the line of the links
  notch: [1.8, 1.32],        // [R] the half-round where the spring bar shows: 33 px deep and 42 across at 18.15 px a mm
  cap: 1.49, wide: 6.94,     // NOT IN DIMS: [R] S-1518DY, 27 and 126 px on the same picture
};
/** The end piece's outer line, in the frame of the watch at 12 o'clock, with the places along it that its outline needs. */
export function endPath() {
  const o = BAND, [y, z] = o.pin0, h = o.heading0, on = (a, b) => [y + a * Math.cos(h) - b * Math.sin(h), z + a * Math.sin(h) + b * Math.cos(h)];
  const over = overhang(), edge = -over - o.gap, Q = on(edge - 0.06, o.thicknessUp), C = [D.hole.y, D.hole.z], R = END.tubeR;
  // the plate leaves the tube at the slope from which its bend ends in the links' line
  const start = (t) => { const k = END.bend; return [Q[0] - k * (Math.sin(t) - Math.sin(h)), Q[1] + k * (Math.cos(t) - Math.cos(h))]; };
  const miss = (t) => { const s = start(t); return -(s[0] - C[0]) * Math.sin(t) + (s[1] - C[1]) * Math.cos(t) - R; };
  let a = h, b = 0;
  for (let i = 0; i < 50; i++) { const t = (a + b) / 2; if (miss(t) * miss(a) > 0) a = t; else b = t; }
  const t = (a + b) / 2, s = start(t), flat = (s[0] - C[0]) * Math.cos(t) + (s[1] - C[1]) * Math.sin(t), h0 = 262 * RAD;
  const r1 = 0.58, r2 = o.endLow, top = over - r1 - edge + 0.06, tube = R * (h0 - t);
  const path = track(C[0] - R * Math.sin(h0), C[1] + R * Math.cos(h0), h0, [[tube, t - h0], [flat, 0], [END.bend * (t - h), h - t], [top, 0], [r1 * Math.PI / 2, -Math.PI / 2], [o.thicknessUp + o.thicknessDown - r1 - r2, 0], [r2 * Math.PI / 2, -Math.PI / 2], [1.6, 0]]);
  return { path, slope: t, ok: Math.abs(miss(t)) < 1e-6 && flat > 0, under: R * (h0 - Math.PI), edge: path.starts[3] + 0.06, roll: path.starts[4], hidden: R * (h0 - 40 * RAD) };
}
/** How much light the edge of a sheet gets beside another part: little below its rim. */
export const slot = (h) => Math.max(0.16, 1 + 9 * h);
function addEnd(S, e, down) {
  const w = END.half, m = down ? new THREE.Matrix4().makeRotationZ(Math.PI) : null, c = columnsAt(), far = e.path.length, [deep, tall] = END.notch;
  const bite = Array.from({ length: 15 }, (_, i) => { const f = Math.PI * (i / 14 - 0.5); return [w - deep * Math.cos(f), e.under + tall * Math.sin(f)]; });
  const fingers = [4, 2, 0].flatMap(i => [[c[i][1], e.edge, i === 4 ? 0.32 : 0.3, 4], [c[i][1], far, 0.1, 2], [c[i][0], far, 0.1, 2], [c[i][0], e.edge, 0.3, 4]]);
  const outline = roundCorners([[-w, 0], [w, 0], ...bite, [w, e.edge, 0.22, 4], ...fingers, [-w, e.edge, 0.22, 4], ...bite.map(([x, s]) => [-x, s]).reverse()]);
  const cuts = [...new Set([...e.path.cuts(0.2), e.hidden])].sort((p, q) => p - q);
  const text = words('S-1518DY', END.cap, END.wide).map(l => ({ outline: l.outline.map(([x, s]) => [x, s + e.under]), holes: l.holes.map(h => h.map(([x, s]) => [x, s + e.under])) }));
  sheet(S, { outline, path: e.path, t: END.sheet, r: 0.09, cuts, press: text, deep: 0.09, slope: 0.035, floor: 'fold', shade: (x, s, h) => (s > e.edge - 0.02 ? slot(h) : 1), top: (s) => (s < e.hidden || s > e.roll ? 'fold' : 'brushed'), uv: [3.1 + (down ? 4 : 0), 1.7] }, m);
  // no daylight between the plate and the first links, nor between the fingers and their neighbors. Thin, close under the sheet: there is nothing below to hide it
  const f = frameOf({ at: BAND.pin0, heading: BAND.heading0 }, down), y = -overhang() - BAND.gap / 2, z1 = BAND.thicknessUp - END.sheet - 0.04, z0 = z1 - 0.16;
  for (let i = 0; i <= BAND.columns; i++) { const x = (i - BAND.columns / 2) * BAND.column; S.dark(x - 0.24, x + 0.24, y - 0.25, 0.2, z0, z1, f); }
  for (const [x0, x1] of gapsOf('outer', w - 0.3)) S.dark(x0, x1, y - 0.3, y + 0.35, z0, z1, f);
}

/** Bars of one row keep their distance along the band, and the rows never reach into each other. Returns what is wrong. */
function checkBars({ short, long }, e) {
  const bad = [], side = (p) => place(linkSide(p.y0, p.y1, p.bend).prof, p.at, p.heading), cols = columnsAt();
  let least = 9;
  for (const H of [short, long]) for (const row of ['outer', 'inner']) { const q = H.pieces.filter(p => p.row === row && !p.tip).map(side); for (let i = 1; i < q.length; i++) least = Math.min(least, polyGap(q[i - 1], q[i])); }
  if (!(least >= 0.05)) bad.push(`two bars of a row come within ${least.toFixed(3)}, under 0.05`);
  for (let i = 1; i < cols.length; i++) if (cols[i][0] - cols[i - 1][1] < 0.05) bad.push(`columns ${i} and ${i + 1} are ${(cols[i][0] - cols[i - 1][1]).toFixed(3)} apart, under 0.05`);
  if (widthAt(1e3) / 2 - (cols[4][1] + BAND.rowGap) < 1) bad.push('the wide links leave no room beside the columns');
  // the end piece: its fingers end short of the first inner links, its plate short of the first outer ones
  const pts = Array.from({ length: 160 }, (_, i) => e.path.at(e.path.length * i / 159)).map(q => [q.y, q.z]), s = (i) => e.path.length * i / 159;
  const first = side(short.pieces[1]), wide = side(short.pieces[0]), room = (A, B) => Math.min(...A.map(a => Math.min(...B.map(b => Math.hypot(a[0] - b[0], a[1] - b[1])))));
  const f = room(pts.filter((_, i) => s(i) > e.roll), first), g = room(pts.filter((_, i) => s(i) > e.hidden && s(i) <= e.edge), wide);
  if (!e.ok) bad.push('the end piece finds no way from its tube to the links');
  if (f < 0.05) bad.push(`the end piece's fingers come within ${f.toFixed(3)} of the first links`);
  if (g < 0.05) bad.push(`the end piece's plate comes within ${g.toFixed(3)} of the first links`);
  return { bad, least, f, g };
}

/** The kit's check that a band is one smooth line, on the visible links of each half. bend: 1 as built; 0 or 3 spoils the links, to see it fail. */
export function smooth(R, bend = 1) {
  const n = BAND.segments, out = { failures: [] };
  for (const half of ['short', 'long']) {
    const H = R[half], L = { pins: H.pins.slice(0, n + 1), heading: H.heading.slice(0, n), headHeading: H.heading[n], opts: BAND };
    const of = (row) => H.pieces.filter(p => p.row === row && p.pin < n && !p.tip).map(p => place(linkSide(p.y0, p.y1, p.bend * bend).prof, p.at, p.heading));
    const { ripple, step, mismatch, failures } = checkBand(L, { outer: of('outer'), centre: of('inner'), thickness: BAND.thicknessUp + BAND.thicknessDown });
    out[half] = { ripple: ripple.worst, step, mismatch }; out.failures.push(...failures.map(f => `${half} half: ${f}`));
  }
  return out;
}

export function buildBracelet({ F, B, report } = {}) {
  let R;
  try { R = solveBand(); } catch (err) { R = { failures: [err.message], summary: { failures: [err.message], pin0: [...BAND.pin0] } }; }
  const own = R.short ? checkBars(R, endPath()) : { bad: [] };
  const band = R.short ? smooth(R) : { failures: [] };
  if (report) {
    report.bracelet = R.summary;
    if (R.short) report.bracelet.smooth = { short: band.short, long: band.long };
    if (R.short) report.bracelet.bars = { least: +own.least.toFixed(3), fingers: +own.f.toFixed(3), plate: +own.g.toFixed(3) };
    (report.warnings ||= []).push(...[...R.failures, ...own.bad, ...band.failures].map(f => `bracelet: ${f}`));
  }
  if (!R.short) return { group: new THREE.Group() };
  const S = steel(), e = endPath();
  for (const [half, down] of [[R.short, false], [R.long, true]]) {
    for (const p of half.pieces) if (!p.inClasp) addPiece(S, p, down);
    addEnd(S, e, down);
  }
  return { group: S.meshes(metals(B, F)) };
}
