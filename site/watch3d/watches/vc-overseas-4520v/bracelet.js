// The Overseas bracelet's eighteen links, their flank screws, and the two quick-release levers under the first links.
// The chain, the widths and the curve of each link's top are band.js's; the clasp is clasp.js's.
//
// A link is one solid piece, drawn here face by face in its own frame (band.js: y along the chain from its near screw,
// z outward, x across). The brushed top is one sheet over tab, neck, body and bridge. The half Maltese cross is four flat
// mirror facets cut into it: each facet is a true plane, and the line where it leaves the top is the exact meeting of
// that plane with the curved top, so the cut edges bow a little as they do on the watch. Every link is written straight
// into its half's frame and merged by finish: brushed, polished, dark and lever, four draw calls a half, and one for the
// engraving inside the third link at 6 o'clock.
// Occlusion is painted: faces down a joint carry a grey that falls with depth, because the studio's reflections do not
// know that a neighbour stands in the way.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, merge } from '../../kit/geo.js';
import { solveBand, linkSpan, linkWidth, topAt, bridgeAt, BAND } from './band.js';
import { mmCanvas, text, texture } from './engrave.js';
import { COL } from './finish.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, SPAN = linkSpan(B);
const { near: Y0, far: Y1, tabEnd: YT, recess: YR } = SPAN;
const DOWN = B.thicknessDown, XT = B.tabW / 2, XR = B.recessW / 2, XN = B.neckW / 2, YN = Y0 + B.neckIn;
const YB = YR - B.rollLen;          // where the bridge starts to roll down

// Of this file, not in band.js or dims.js:
const EDGE_DROP = 0.27;     // NOT IN DIMS: [E] how far the polished strip falls over its 0.45
const CORNER = 0.20;        // NOT IN DIMS: [E] upright corners of the flank, near and far
const END_R = 0.18;         // the far end's top edge (band.js bodyPoly)
const TAB_R = 0.10;         // NOT IN DIMS: [E] the tab end's top edge
const LIP = 0.10;           // NOT IN DIMS: [R] the bright lip along the bridge's edge on the maker's front picture
const UNDER_R = 0.24;       // NOT IN DIMS: [E] the round from flank to inside face
const FOOT = 0.18;          // NOT IN DIMS: [R] the near face's foot is a small round (0.35 in bodyPoly): side-rot-s.png, count.png
const TAB_ROLL0 = 0.45;     // NOT IN DIMS: [E] the first link's tab falls this much to its end, so it follows the lug's slope in the slot
const SINK = 0.07;          // NOT IN DIMS: [R] screw heads lie this far under the flank
const SLOT_W = 0.2, SLOT_D = 0.16; // NOT IN DIMS: [R] a screw's slot
const LEVER = { half: 2.75, free: 4.1, thick: 0.5, corner: 1.1 }; // width [R], the rest NOT IN DIMS: [R] back.png

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crossP = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
export const join = (...lists) => lists.reduce((o, l) => { for (const v of l) if (!o.length || v - o[o.length - 1] > 1e-6) o.push(v); return o; }, []);

// ---------------------------------------------------------------------------------------------------------------------
// Two ways to make a face. `out` is a direction the face looks towards; it settles the winding, so a face can be mirrored.
// ---------------------------------------------------------------------------------------------------------------------

/** A smooth sheet from rows and columns. at(i, j) -> [x, y, z]; grey(p) -> 0..1; normal(i, j) replaces the computed one. */
export function sheet(ni, nj, at, out, u0, { grey = 1, normal = null } = {}) {
  const i1 = Math.min(ni - 1, (ni >> 1) + 1), j1 = Math.min(nj - 1, (nj >> 1) + 1);
  const p = at(i1 - 1, j1 - 1), n = crossP(sub(at(i1, j1 - 1), p), sub(at(i1 - 1, j1), p));
  const run = [at(0, 0)[1]], dir = Math.sign(at(ni - 1, 0)[1] - run[0]) || 1;    // the grain follows the face over its rounded ends
  for (let i = 1; i < ni; i++) { const a = at(i - 1, 0), b = at(i, 0); run.push(run[i - 1] + dir * Math.hypot(b[1] - a[1], b[2] - a[2])); }
  const g = gridGeo(ni, nj, (i, j, o) => { const q = at(i, j); o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; },
    (i, j, o) => { const q = at(i, j); o[0] = (u0 + run[i]) / BRUSH_TILE; o[1] = q[0] / BRUSH_TILE; },
    { flip: dot(n, out) < 0, color: (i, j, o) => { o[0] = o[1] = o[2] = typeof grey === 'function' ? grey(at(i, j)) : grey; } });
  if (normal) for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const v = normal(i, j); if (v) g.attributes.normal.setXYZ(i * nj + j, ...v); }
  return g;
}

/** A flat polygon with holes, one exact normal over all of it. */
export function plate(pts, out, u0, { grey = 1, holes = [], alongZ = false } = {}) {
  const all = [...pts, ...holes.flat()];
  let n = [0, 0, 0];
  pts.forEach((p, i) => { const c = crossP(sub(p, pts[0]), sub(pts[(i + 1) % pts.length], pts[0])); n = n.map((v, k) => v + c[k]); });
  n = unit(n);
  if (dot(n, out) < 0) n = n.map(v => -v);
  const e = unit(crossP(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), f = crossP(n, e);
  const flat2 = (p) => new THREE.Vector2(dot(p, e), dot(p, f));
  const faces = THREE.ShapeUtils.triangulateShape(pts.map(flat2), holes.map(h => h.map(flat2)));
  const idx = [];
  for (const [a, b, c] of faces) idx.push(...(dot(crossP(sub(all[b], all[a]), sub(all[c], all[a])), n) >= 0 ? [a, b, c] : [a, c, b]));
  const g = new THREE.BufferGeometry(), N = all.length;
  const col = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), pos = new Float32Array(N * 3);
  all.forEach((p, i) => {
    pos.set(p, 3 * i); nor.set(n, 3 * i);
    uv[2 * i] = (u0 + (alongZ ? p[2] : p[1])) / BRUSH_TILE; uv[2 * i + 1] = (Math.abs(n[0]) > 0.9 ? p[2] : p[0]) / BRUSH_TILE;
    col.fill(typeof grey === 'function' ? grey(p) : grey, 3 * i, 3 * i + 3);
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** A closed bar of dark steel: a convex outline of [y, z] from xa to xb. */
export function darkBar(poly, xa, xb, list) {
  const cy = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    list.push(plate([[xa, ...p], [xb, ...p], [xb, ...q], [xa, ...q]], [0, (p[0] + q[0]) / 2 - cy, (p[1] + q[1]) / 2 - cz], 0));
  });
  list.push(plate(poly.map(p => [xa, ...p]), [xa - xb, 0, 0], 0), plate(poly.map(p => [xb, ...p]), [xb - xa, 0, 0], 0));
}

// ---------------------------------------------------------------------------------------------------------------------
// The shape of link k as functions of its own y
// ---------------------------------------------------------------------------------------------------------------------

function linkShape(L, k) {
  const roll0 = k === 0 ? TAB_ROLL0 : 0;
  const top = (y) => topAt(L, k, y) - (y < Y0 ? roll0 * ((Y0 - y) / (Y0 - YT)) ** 2 : 0);
  const bridge = (y) => bridgeAt(L, k, Math.min(y, YR));
  // the flanks are true planes: straight from the width at the near face to the width at the far one
  const wa = linkWidth(k, Y0) / 2, wb = linkWidth(k, Y1) / 2, slope = (wb - wa) / (Y1 - Y0);
  const ease = (y) => { const e = Math.max(0, CORNER - Math.min(y - Y0, Y1 - y)); return CORNER - Math.sqrt(Math.max(0, CORNER * CORNER - e * e)); };
  const face = (y) => wa + slope * (y - Y0);
  const X = (y) => face(y) - ease(y);
  const body = (y) => { const e = Math.max(0, y - (Y1 - END_R)); return top(y) - (END_R - Math.sqrt(Math.max(0, END_R * END_R - e * e))); };
  const under = (y) => {
    if (y < Y0 + FOOT) { const e = Y0 + FOOT - y; return -DOWN + FOOT - Math.sqrt(Math.max(0, FOOT * FOOT - e * e)); }
    // NOT IN DIMS: [R] the inside face runs straight to under the screw and rounds up to the far face about it (bodyPoly
    // cuts the corner from 1.6 before the screw): both screws on side-rot-s.png and the far links on count.png
    return y > P ? -DOWN * Math.sqrt(Math.max(0, 1 - ((y - P) / B.far) ** 2)) : -DOWN;
  };
  // the half cross: F on the flank's near corner, N the neck, R the root of the tab, E the tab's end corner
  const yE = YT + TAB_R;
  const F = [X(Y0) - B.edge, Y0, top(Y0)], N = [XN, YN, top(YN)], R = [XT, Y0, top(Y0) - B.facetDeep], E = [XT, yE, top(yE)];
  const plane = (a, b, c) => { const n = unit(crossP(sub(b, a), sub(c, a))); return { n, d: dot(n, a) }; };
  const A = plane(F, N, R), Bf = plane(N, R, E);
  const cut = (pl, y) => (pl.d - pl.n[1] * y - pl.n[2] * top(y)) / pl.n[0];   // x where the plane leaves the top at y
  return { k, top, bridge, body, under, X, face, slope, F, N, R, E, yE, cutA: (y) => cut(A, y), cutB: (y) => cut(Bf, y), nA: A.n, nB: Bf.n };
}

const ROWS_IN = join(span(YT + TAB_R, Y0, 8), span(Y0, YN, 6));           // tab and neck
const ROWS_ARM = join([Y0, Y0 + 0.02, Y0 + 0.06, Y0 + CORNER], span(Y0 + CORNER, YN, 5), span(YN, YB, 3), span(YB, YR, 9), span(YR, Y1 - CORNER, 8), [Y1 - END_R],
  [0.3, 0.55, 0.75, 0.88, 0.96, 1].map(t => Y1 - END_R + END_R * t));
const ROWS_UNDER = join([0, 0.02, 0.08, 0.17, 0.3, 0.5, 0.75, 1].map(t => Y0 + FOOT * t), [P], [8, 15, 22, 30, 45, 58, 68, 76, 82, 87, 90].map(a => P + B.far * Math.sin(a * Math.PI / 180)));
const STRIP = [14, 24, 34, 45, 56].map(a => a * Math.PI / 180);             // the strip leaves the top with a crease and rounds over to the flank
export const strip = STRIP.map(a => [(Math.sin(a) - Math.sin(STRIP[0])) / (Math.sin(STRIP[4]) - Math.sin(STRIP[0])), (Math.cos(STRIP[0]) - Math.cos(a)) / (Math.cos(STRIP[0]) - Math.cos(STRIP[4]))]);
export const ROUND = span(0, Math.PI / 2, 6);
const CIRCLE = 40;
const LAP = 0.04;            // sheets whose rows differ run this far over each other, so no pinhole opens along their seam

/** Grey of a face down a joint: steel at the mouth, near black a millimetre or so down. */
export const deep = (zTop, from = 0.62, to = 0.07, run = 1.5) => (p) => mix(from, to, clamp((zTop - p[2]) / run));

function linkGeometry(S, out) {
  const { top, bridge, body, under, X, face, slope } = S, u0 = S.k * P;
  const { brushed, polished, dark } = out;
  // the top's normal comes from its slope alone, so every piece of the sheet agrees along the seams
  const topN = (fn) => (y) => { const d = (fn(y + 1e-3) - fn(y - 1e-3)) / 2e-3; return unit([0, -d, 1]); };
  const topSheet = (ys, fn, xa, xb, nf = topN(fn), grey = 1) => sheet(ys.length, 2, (i, j) => [j ? xb(ys[i]) : xa(ys[i]), ys[i], fn(ys[i])], [0, 0, 1], u0, { grey, normal: (i) => nf(ys[i]) });

  // --- top, down the middle: tab's rounded end, tab and neck, body, bridge and its lip
  const nT = topN(top), nBr = topN(bridge), nE = nT(S.yE);
  const roll = (y, z, n, r, dir) => sheet(6, 2, (i, j) => { const a = (Math.PI / 2) * i / 5; return [(j ? 1 : -1) * (dir < 0 ? XT : XR), y + dir * r * Math.sin(a), z - r * (1 - Math.cos(a))]; },
    [0, dir, 1], u0, { grey: 0.9, normal: (i) => { const a = (Math.PI / 2) * i / 5; return unit([0, n[1] * Math.cos(a) + dir * Math.sin(a), n[2] * Math.cos(a)]); } });
  brushed.push(roll(S.yE, top(S.yE), nE, TAB_R, -1));
  brushed.push(topSheet(ROWS_IN, top, (y) => -Math.min(XT, S.cutB(y)), (y) => Math.min(XT, S.cutB(y))));
  brushed.push(topSheet(join([YN - 0.01], span(YN, YB, 3), [YB + LAP]), top, (y) => -(X(y) - B.edge), (y) => X(y) - B.edge));
  const yL = YR - LIP;
  brushed.push(topSheet(join(span(YB, yL, 9)), bridge, () => -XR, () => XR, nBr, (p) => 1 - 0.25 * clamp((p[1] - YB) / B.rollLen) ** 2));
  polished.push(roll(yL, bridge(yL), nBr(yL), LIP, 1));

  for (const s of [1, -1]) {
    const m = (p) => [s * p[0], p[1], p[2]];
    // --- top, the two arms
    const arm = (ys, xa, nf) => brushed.push(topSheet(ys, body, (y) => s * xa(y), (y) => s * (X(y) - B.edge), nf));
    const farN = topN(top), nArm = (y) => { const e = clamp((y - (Y1 - END_R)) / END_R), n = farN(y), a = Math.asin(e); return unit([0, n[1] * Math.cos(a) + Math.sin(a), n[2] * Math.cos(a)]); };
    arm(ROWS_ARM.filter(y => y <= YN + 1e-6), (y) => Math.min(S.cutA(y), X(y) - B.edge), farN);
    arm(ROWS_ARM.filter(y => y >= YB - 1e-6), () => XR, nArm);

    // --- the facets: flat, mirror polished
    const edgeA = ROWS_ARM.filter(y => y <= YN + 1e-6).map(y => [Math.min(S.cutA(y), X(y) - B.edge), y, top(y)]);
    const edgeB = ROWS_IN.map(y => [S.cutB(y), y, top(y)]).reverse();
    polished.push(plate([S.R, ...edgeA].map(m), [0, -1, 1], u0), plate([S.R, ...edgeB].map(m), [s, 0, 1], u0));

    // --- the flank: strip, plane with the screw's hole, round to the inside face
    const zs = (y) => body(y) - EDGE_DROP;                    // the strip's lower edge
    const rb = (y) => Math.min(UNDER_R, (zs(y) - under(y)) * 0.4);
    polished.push(sheet(ROWS_ARM.length, strip.length, (i, j) => { const y = ROWS_ARM[i]; return m([X(y) - B.edge * (1 - strip[j][0]), y, body(y) - EDGE_DROP * strip[j][1]]); }, [s, 0, 1], u0, { grey: 0.97 }));
    const fn = unit([s, -slope, 0]);
    const yFlat0 = Y0 + CORNER, yFlat1 = Y1 - CORNER, yU = join(ROWS_ARM.filter(y => y <= Y0 + CORNER), ROWS_UNDER, ROWS_ARM.filter(y => y > ROWS_UNDER[ROWS_UNDER.length - 1]));
    const inner = (a, b, l) => join([a], l.filter(y => y > a + 1e-6 && y < b - 1e-6), [b]);
    const up = inner(yFlat0, yFlat1, ROWS_ARM), dn = inner(yFlat0, yFlat1, yU).reverse();
    const hole = Array.from({ length: CIRCLE }, (_, i) => { const a = 2 * Math.PI * i / CIRCLE, y = P + (B.screwR + 0.05) * Math.cos(a); return [face(y), y, (B.screwR + 0.05) * Math.sin(a)]; });
    polished.push(plate([...up.map(y => [face(y), y, zs(y)]), ...dn.map(y => [face(y), y, under(y) + rb(y)])].map(m), [s, 0, 0], u0, { holes: [hole.map(m)], grey: 0.97 }));
    for (const [a, b] of [[Y0, yFlat0], [yFlat1, Y1]]) {        // the upright corners
      const ys = a === Y0 ? [0, 0.04, 0.15, 0.35, 0.65, 1].map(t => mix(a, b, t)) : [0, 0.35, 0.65, 0.85, 0.96, 1].map(t => mix(a, b, t));
      polished.push(sheet(ys.length, 5, (i, j) => { const y = ys[i]; return m([X(y), y, mix(zs(y), under(y) + rb(y), j / 4)]); }, [s, 0, 0], u0, { grey: 0.95 }));
    }
    const yRound = join(ROWS_ARM.filter(y => y <= yFlat0), ROWS_UNDER.filter(y => y > yFlat0 && y < yFlat1 - 1e-6), [yFlat1], ROWS_UNDER.filter(y => y > yFlat1));
    polished.push(sheet(yRound.length, ROUND.length, (i, j) => { const y = yRound[i], r = rb(y); return m([X(y) - r * (1 - Math.cos(ROUND[j])), y, under(y) + r * (1 - Math.sin(ROUND[j]))]); }, [s, 0, -1], u0,
      { grey: 0.92, normal: (i, j) => (j === 0 && yRound[i] >= yFlat0 && yRound[i] <= yFlat1 ? fn : null) }));

    // --- inside face of the arm
    brushed.push(sheet(yRound.length, 2, (i, j) => { const y = yRound[i]; return m([j ? X(y) - rb(y) : (y >= YR ? XR : y < Y0 + FOOT ? XT : XT - LAP), y, under(y)]); }, [0, 0, -1], u0, { grey: (p) => mix(0.92, 0.3, clamp((p[1] - P - 0.5) / 0.6)) }));

    // --- faces down the joints
    const edgeAt = (y) => { const r = rb(y); return [...strip.map(q => [X(y) - B.edge * (1 - q[0]), y, body(y) - EDGE_DROP * q[1]]), ...ROUND.map(a => [X(y) - r * (1 - Math.cos(a)), y, under(y) + r * (1 - Math.sin(a))])]; };
    brushed.push(plate([S.R, ...edgeAt(Y0), [XT, Y0, under(Y0)]].map(m), [0, -1, 0], u0, { alongZ: true, grey: deep(top(Y0), 0.07, 0.01, 1.2) }));
    brushed.push(plate([[XR, Y1, body(Y1)], ...edgeAt(Y1), [XR, Y1, under(Y1)]].map(m), [0, 1, 0], u0, { alongZ: true, grey: deep(body(Y1), 0.10, 0.01, 1.2) }));
    // the tab's side, up to the facet's lower edge
    const tz = (y) => (y < 0 ? -DOWN * Math.sqrt(Math.max(0, 1 - (y / YT) ** 2)) : -DOWN);
    const tabLow = [90, 75, 60, 45, 30, 15, 0].map(a => YT * Math.sin(a * Math.PI / 180));
    dark.push(plate([[XT, YT, top(S.yE) - TAB_R], S.E, S.R, [XT, Y0, -DOWN], ...tabLow.slice().reverse().map(y => [XT, y, tz(y)]).slice(0, -1)].map(m), [s, 0, 0], u0));
    // the recess's side: a sliver over the bridge, then the whole wall
    const yW = span(YB, YR, 9);
    dark.push(plate([...yW.map(y => [XR, y, body(y)]), ...yW.slice(1).reverse().map(y => [XR, y, y >= yL ? bridge(yL) - LIP - LAP : bridge(y) - LAP])].map(m), [-s, 0, 0], u0));
    const yHi = ROWS_ARM.filter(y => y >= YR - 1e-6), yLo = inner(YR, Y1, ROWS_UNDER).reverse();
    dark.push(plate([...yHi.map(y => [XR, y, body(y)]), ...yLo.map(y => [XR, y, under(y)])].map(m), [-s, 0, 0], u0));

    // --- the screw: slotted on both flanks (crown side on side-rot-s.png, the other on the Revolution picture)
    screw(S, s, out, u0);
  }

  // --- the middle from inside: tab's round end, flush with the body's inside face, to the recess
  const yM = [90, 82, 74, 66, 57, 48, 38, 26, 13, 0].map(a => [YT * Math.sin(a * Math.PI / 180), -DOWN * Math.cos(a * Math.PI / 180)]);
  const mid = [...yM, [Y0, -DOWN], [Y0 + FOOT, -DOWN], [YR, -DOWN]];
  brushed.push(sheet(mid.length, 2, (i, j) => [(j ? 1 : -1) * XT, mid[i][0], i === mid.length - 1 ? under(YR) : mid[i][1]], [0, 0, -1], u0, { grey: (p) => 0.92 * clamp((p[1] - YT + 0.1) / 1.0, 0.12) }));
  for (const s of [1, -1]) brushed.push(plate([[s * XT, Y0, -DOWN], [s * XT, Y0, under(Y0)], ...ROWS_UNDER.filter(y => y > Y0 && y <= Y0 + FOOT + 1e-6).map(y => [s * XT, y, under(y)])], [s, 0, 0], u0, { grey: 0.4 }));
  // tab's end face and the recess's back wall
  const zE = top(S.yE) - TAB_R;
  for (const [a, b] of [[zE, zE - 0.3], [zE - 0.3, 0]]) brushed.push(plate([[-XT, YT, a], [XT, YT, a], [XT, YT, b], [-XT, YT, b]], [0, -1, 0], u0, { alongZ: true, grey: deep(zE, 0.17, 0.015, 0.3) }));
  brushed.push(plate([[-XR, YR, bridge(yL) - LIP], [XR, YR, bridge(yL) - LIP], [XR, YR, under(YR)], [-XR, YR, under(YR)]], [0, 1, 0], u0, { alongZ: true, grey: deep(bridge(yL) - 0.1, 0.12, 0.015, 0.4) }));

  // --- dark steel buried in both links across each joint, so no light comes through at any angle: from this link's near
  // face into the link before (inside its round end), and from this link's recess into the next tab
  const w = X(Y0 + 0.3) - 0.5, tongue = [[0.86, -0.4], [1.5, -0.4], [1.5, 0.4], [0.86, 0.4]];
  darkBar(tongue, XT - 0.15, w, dark); darkBar(tongue, -w, -(XT - 0.15), dark);
  darkBar([[-0.95, -0.5], [0.75, -0.5], [0.75, 0.5], [-0.95, 0.5]], XT - 0.12, XR + 0.12, dark);
  darkBar([[-0.95, -0.5], [0.75, -0.5], [0.75, 0.5], [-0.95, 0.5]], -(XR + 0.12), -(XT - 0.12), dark);
  darkBar([[YR - 0.2, -0.4], [YR + 0.55, -0.4], [YR + 0.55, 0.4], [YR - 0.2, 0.4]], -(XR + 0.12), XR + 0.12, dark);
}

/** The slotted head in the flank at the far screw: a steel bore, two half moons with a turned rim, the slot's floor. */
function screw(S, s, out, u0) {
  const R0 = B.screwR + 0.05, r1 = B.screwR, r2 = r1 - 0.07, turn = (0.5 + 2.1 * S.k + (s > 0 ? 0 : 0.8)) % Math.PI, h = SLOT_W / 2;
  const at = (a, r, d) => { const y = P + r * Math.cos(a), z = r * Math.sin(a); return [s * (S.face(y) - d), y, z]; };
  const uvAt = (u, v, d) => { const y = P + u * Math.cos(turn) - v * Math.sin(turn), z = u * Math.sin(turn) + v * Math.cos(turn); return [s * (S.face(y) - d), y, z]; };
  const ring = (ra, da, rb, db, list, dir, grey) => list.push(sheet(2, CIRCLE + 1, (i, j) => at(2 * Math.PI * j / CIRCLE, i ? rb : ra, i ? db : da), dir, u0, { grey }));
  // the bore's wall: its direction changes round the hole, so its winding is set from the point sheet() looks at
  const jm = Math.min(CIRCLE, ((CIRCLE + 1) >> 1) + 1) - 1, am = 2 * Math.PI * jm / CIRCLE;
  ring(R0, 0, R0, SLOT_D + SINK, out.dark, [0, -Math.cos(am), -Math.sin(am)], 1);
  ring(R0, SINK + 0.06, r1, SINK + 0.06, out.dark, [s, 0, 0], 1);
  ring(r1, SINK + 0.06, r2, SINK, out.polished, [s, 0, 0], 0.9);
  const a0 = Math.asin(h / r2), L = r2 * Math.cos(a0), n = 18;
  for (const q of [1, -1]) {
    const moon = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (Math.PI - 2 * a0) * i / n; return uvAt(r2 * Math.cos(a), q * r2 * Math.sin(a), SINK); });
    out.polished.push(plate(moon, [s, 0, 0], u0, { grey: 0.92 }));
    const o = sub(uvAt(0, 0, 0), uvAt(0, q, 0));
    out.dark.push(plate([uvAt(-L, q * h, SINK), uvAt(L, q * h, SINK), uvAt(L, q * h, SINK + SLOT_D), uvAt(-L, q * h, SINK + SLOT_D)], o, u0));
  }
  out.dark.push(plate([uvAt(-r1, -h, SINK + SLOT_D), uvAt(r1, -h, SINK + SLOT_D), uvAt(r1, h, SINK + SLOT_D), uvAt(-r1, h, SINK + SLOT_D)], [s, 0, 0], u0));
}

/** The quick-release lever: a blasted plate lying on the first link's inside face, bent at its near end into the lug's slot. */
function leverGeometry() {
  const { half, free, thick, corner } = LEVER, z0 = -DOWN + 0.12, z1 = -DOWN - thick, e = 0.16;
  // the plate's wrist face along y: flat on the link, then a bend towards the case back, then its end in the slot
  const path = [[free, z1], [free - 0.02, z1], [free - 0.08, z1], [free - 0.2, z1], [free - 0.4, z1], [free - 0.7, z1], [free - corner, z1], [2.2, z1], [1.75, z1], [1.5, z1 - 0.03], [1.25, z1 - 0.13], [0.95, z1 - 0.3], [0.4, z1 - 0.63], [0.1, z1 - 0.8]];
  const wide = (y) => { const d = Math.max(0, y - (free - corner)); return half - corner + Math.sqrt(Math.max(0, corner * corner - d * d)); };
  const cols = [];
  const lip = (y) => Math.min(1, Math.sqrt(clamp((free - y) / 0.2 * (2 - (free - y) / 0.2))) + ((free - y) >= 0.2 ? 1 : 0));   // the free end is rounded over too
  for (const s of [-1, 1]) for (const c of (s < 0 ? [[0, 1], [0, 0.35], [0.12, 0.12], [0.35, 0.0]] : [[0.35, 0.0], [0.12, 0.12], [0, 0.35], [0, 1]])) cols.push([s, ...c]);
  const at = (i, j) => {
    const [y, z] = path[i], [s, inset, up] = cols[j], w = wide(y) - inset * e / 0.35, l = lip(y);
    return [s * w, y, up === 1 ? z0 + Math.min(0, z - z1) : z + (up * e / 0.35) + (1 - l) * e];
  };
  const g = [sheet(path.length, cols.length, at, [0, 0, -1], 0)];
  const cap = (i, dir) => plate([...cols.map((_, j) => at(i, j))], dir, 0);
  g.push(cap(0, [0, 1, 0]), cap(path.length - 1, [0, -1, 0]));
  return g;
}

/** BRACELET SWISS MADE inside the third link at 6 o'clock, tops towards the case. Needs a page: node has no canvas. */
function engraving(L, S) {
  const half = 3, { c, x } = mmCanvas(1024, half);
  x.fillStyle = '#fff';
  x.save(); x.translate(0, 0.58); text(x, 'BRACELET', 0.68, { t: 0.13, fit: 4.3 }); x.restore();
  x.save(); x.translate(0, -0.58); text(x, 'SWISS MADE', 0.68, { t: 0.13, fit: 5.0 }); x.restore();
  const g = new THREE.PlaneGeometry(2 * half, 2 * half);
  // seen from the wrist: right is this half's own +x, up is towards the case (-y), and it faces -z
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1)).setPosition(0, 0, 0));
  const mat = new THREE.MeshStandardMaterial({ color: COL.engrave, metalness: 0.5, roughness: 0.7, envMapIntensity: 0.6, map: texture(c, true, 8), transparent: true, depthWrite: false });
  const m = new THREE.Mesh(g, mat);
  m.name = 'bracelet-engraving';
  const place = new THREE.Matrix4().makeRotationX(L.heading[S.k]).setPosition(0, L.pins[S.k][0], L.pins[S.k][1]);
  m.applyMatrix4(place.multiply(new THREE.Matrix4().makeTranslation(0, (Y0 + YR) / 2 + 0.1, -DOWN - 0.02)));
  return m;
}

// ---------------------------------------------------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------------------------------------------------

function checkLinks(L, shapes) {
  const bad = [], tol = 0.05;
  const turned = (p, t) => { const c = Math.cos(t), s = Math.sin(t); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
  shapes.forEach((S, k) => {
    for (const [name, p] of [['F', S.F], ['N', S.N], ['E', S.E]]) if (Math.abs(p[2] - S.top(p[1])) > 1e-6) bad.push(`link ${k}: facet point ${name} is off the top`);
    if (Math.abs(S.top(S.R[1]) - S.R[2] - B.facetDeep) > 1e-6) bad.push(`link ${k}: the facets' root is not ${B.facetDeep} deep`);
    let a = Infinity;
    for (const y of span(Y0, YN, 12)) { const x = S.cutA(y); if (x > a + 1e-6 || x < XN - 1e-6 || x > S.F[0] + 1e-6) { bad.push(`link ${k}: facet A leaves the top at y ${y.toFixed(2)}`); break; } a = x; }
    for (const y of span(S.yE, YN, 16)) { const x = S.cutB(y); if (x < XN - 0.35 || x > XT + 1e-6) { bad.push(`link ${k}: facet B leaves the top at y ${y.toFixed(2)} (x ${x.toFixed(2)})`); break; } }
    if (S.R[2] < 0.5) bad.push(`link ${k}: the facets reach the dark filler`);
    const next = shapes[k + 1];
    if (!next) return;
    const t = L.heading[k + 1] - L.heading[k];
    let worst = 0;
    // this link's far end, seen from the next link: nothing past its near face
    for (const y of [...ROWS_ARM, ...ROWS_UNDER]) for (const z of [S.body(y), S.under(y)]) { const q = turned([0, y - P, z], -t); worst = Math.max(worst, q[1] - Y0); }
    if (worst > tol) bad.push(`link ${k} runs ${worst.toFixed(2)} into the next one's near face`);
    // the next link's tab, seen from this one: clear of the recess's back wall wherever the bridge stands
    worst = 0;
    for (let i = 0; i <= 18; i++) {
      const a = (Math.PI / 2) * i / 18;
      for (const p of [[0, YT * Math.sin(a), -DOWN * Math.cos(a)], [0, YT, next.top(next.yE) * i / 18]]) { const q = turned(p, t); if (q[2] < S.bridge(YR)) worst = Math.max(worst, YR - (P + q[1])); }
    }
    if (worst > tol) bad.push(`link ${k + 1}'s tab runs ${worst.toFixed(2)} into the recess of link ${k}`);
  });
  if (XT >= XR) bad.push('the tab is wider than the recess');
  return bad;
}

// ---------------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M, F, report }) {
  const { L, failures, summary } = solveBand();
  const shapes = Array.from({ length: B.segments }, (_, k) => linkShape(L, k));
  const mine = checkLinks(L, shapes);
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...[...failures, ...mine].map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';

  // One half, in the frame of the 12 o'clock side; the 6 o'clock half is the same steel turned half a turn about Z.
  const parts = { brushed: [], polished: [], dark: [], lever: [] };
  shapes.forEach((S, k) => {
    const out = { brushed: [], polished: [], dark: [], lever: k === 0 ? leverGeometry() : [] };
    linkGeometry(S, out);
    const place = new THREE.Matrix4().makeRotationX(L.heading[k]).setPosition(0, L.pins[k][0], L.pins[k][1]);
    for (const n of Object.keys(parts)) for (const g of out[n]) parts[n].push(g.applyMatrix4(place));
  });
  const mats = { brushed: M && (M.brushedAO || M.brushed), polished: M && (M.polishedAO || M.polished), dark: (F && F.dark) || (M && M.dark), lever: (F && F.lever) || (M && M.satin) };
  const geos = Object.fromEntries(Object.entries(parts).map(([n, l]) => [n, merge(l)]));
  const own = Object.values(geos);
  let decal = null;
  for (const half of [1, -1]) {
    const side = new THREE.Group();
    side.name = half > 0 ? 'bracelet-12' : 'bracelet-6';
    if (half < 0) side.rotation.z = Math.PI;
    for (const [n, g] of Object.entries(geos)) {
      const m = new THREE.Mesh(g, mats[n]);
      m.name = `links-${n}`; m.castShadow = true;
      m.receiveShadow = n !== 'polished';     // the lamps' shadow map draws steps on a mirror at a grazing angle
      side.add(m);
    }
    if (half < 0 && typeof document !== 'undefined') { decal = engraving(L, shapes[2]); side.add(decal); }
    group.add(side);
  }
  if (report) report.braceletTriangles = 2 * own.reduce((s, g) => s + g.index.count / 3, 0);
  return { group, dispose() { own.forEach(g => g.dispose()); if (decal) { decal.geometry.dispose(); decal.material.map.dispose(); decal.material.dispose(); } } };
}
