// The SRPD's three-row steel bracelet: seven links a half and the two end links. The loop, the widths and the rows are
// band.js's; the clasp, from pin 7 of one half to pin 7 of the other, is clasp.js's.
//
// A link is one rigid piece of two outer bars and a wide centre bar set further along (kit/knuckle.js): the outer bars
// are round about the link's own pin, at the end nearer the watch, and cut square at the far end; the centre bar is the
// mirror image and is round about the next pin. Every round is concentric with the pin it turns on, so nothing swings
// out of the band at a joint, and each link's top is a curve tangent to both rounds: the row reads as one ribbon.
// Outer flanks: two long facets that meet in a fine line from the pin on [the dealer's side view], inside a polished
// rolled edge; for their finish see FLANK.
// TRICK, stated: each link's top is made for its own two joints (FOLLOW = 1); real links are all alike.
//
// The end link: a pressed cap between the lugs, in three sections that fall with the lug tops, and a separate centre
// piece hung on the spring bar, which comes out from under the cap at y 22.75 and holds pin 0. From beneath that piece
// shows as a plate with a dark slot between it and the case [the dealer's back view].
//
// Everything is drawn once for the 12 o'clock half in the watch's own axes; the other half is that half turned half a
// turn about Z, as on the real watch: slotted pin ends show at 3 o'clock on the 12 half and at 9 on the 6 half, and
// the plain round ends the other way about. Merged by finish; each bar is still a piece of its own (no shared corners).
// Runs in node: no canvas, and F may be missing.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { BRUSH_TILE, gridGeo, merge, polyArea } from '../../kit/geo.js';
import { piece, sideBright, sideHair, strip, normals2, roundCorners, polyGap, smooth } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, underLugTop } from './dims.js';

export const BRACELET = BAND;

const P = BAND.pitch, R = BAND.thicknessUp, GAP = BAND.endGap, DEG = Math.PI / 180;

// Figures of this file. Side view: O/work/side-top.png and side-bot.png, 28.2 px a millimetre.
const FOLLOW = 1;
const LIP_TOP = 0.35;       // NOT IN DIMS: corner of a square end, outer face. [R] side-top.png: 6 to 10 px, 0.2 to 0.35
const LIP_UNDER = 0.45;     // [E] and on the wrist face
const EDGE = 0.24;          // [E] polished roll between the brushed top and the flank
const HAIR = 0.12;          // [E] roll of the long edges beside the line between two rows
const CROWN_CENTRE = 0.06;  // [E] fall of the centre row's top from its middle to each side
const CROWN_OUTER = 0.05;   // [E] and of an outer row's
const RIDGE = 0.01;         // [E] the flank's two facets rise this much to the line where they meet...
const BULGE = 0.03;         // [E] ...and are crowned this much, so that neither is a flat mirror
// The flank's steel: 'brushed' or 'polished'. band.js and the brief call it polished, and it was built so first: in the
// display-case light every flank then mirrors the dark of the room and goes black (24 to 36 of 255 on the 6 o'clock
// half), with a 0.09 crown too. The dealer's side view shows it light and even with fine streaks along the link
// (side-top.png, side-bot.png: 204 to 218), which is what the brushed steel gives. The rolled edges round it stay polished.
const FLANK = 'brushed';
const LINE_W = 0.05;        // [R] the fine line along the flank: a hair, from just past the pin to 0.7 short of the end
const PIN_HOLE = 0.6;       // NOT IN DIMS: [R] side-top.png: 33 to 35 px across the dark ring
const PIN_HEAD = 0.5;       // NOT IN DIMS: [R] the steel inside it, 28 px
const DOME = 0.09;          // [E] how high a plain pin's round end stands
const SLOT = 0.13;          // [R] its slot, about 4 px
const CAP_GAP = 0.12;       // the end link's cap lies this far under lugTop()
const CAP_X = 11.0;         // half its width: 0.15 clear of each lug
const CAP_FLOOR = -1.5;     // its underside, 0.1 above the lugs' undersides
const CAP_R = 17.4;         // it runs in to this circle about the watch's middle: 0.2 into the case wall (lugRootY)
const NOSE_Y = 23.05;       // [R] g-links.png: where its outer sections end...
const LIP_Y = 22.74;        // [R] ...and its centre section
const CAP_Y0 = 22.97, LIP_Y0 = 22.82;   // where on the lug's line (dims.js) the tops of the two begin, over those ends
const BAR_R = 1.4;          // [E] the centre piece's round about the spring bar
const CLEAR_MIN = 0.1;      // two bars of one row keep this much between them at the solved joints

// ---------------------------------------------------------------------------------------------------------------------
// Small geometry helpers. Every geometry here has position, normal, uv, a grey vertex colour and an index.

/** Triangles with flat faces: a list of [x, y, z] corners, three a triangle. n: one normal for each corner, or null. */
function flat(tris, grey = 1, nor = null) {
  const n = tris.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  tris.forEach((p, i) => { pos.set(p, 3 * i); uv[2 * i] = p[1] / BRUSH_TILE; uv[2 * i + 1] = (p[2] + p[0]) / BRUSH_TILE; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) { const N = new Float32Array(n * 3); nor.forEach((p, i) => N.set(p, 3 * i)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); } else g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** A closed polygon of [y, z] pushed from xa to xb, for the dark fillers: faces outward. */
function prism(poly, xa, xb, grey = 1) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [], n = q.length;
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n];
    t.push([xa, ...a], [xb, ...b], [xb, ...a], [xa, ...a], [xa, ...b], [xb, ...b]);
  }
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(...p)), [])) {
    t.push([xb, ...q[i]], [xb, ...q[j]], [xb, ...q[k]], [xa, ...q[i]], [xa, ...q[k]], [xa, ...q[j]]);
  }
  return flat(t, grey);
}

/** A flat face with the outline poly ([y, z]) at x, facing side (-1 or +1). grey may be a function of (y, z). */
function face(poly, x, side, grey) {
  const t = [];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(...p)), [])) {
    const [a, b, c] = polyArea([poly[i], poly[j], poly[k]]) * side > 0 ? [i, j, k] : [i, k, j];
    t.push([x, ...poly[a]], [x, ...poly[b]], [x, ...poly[c]]);
  }
  const g = flat(t);
  if (typeof grey === 'function') { const c = g.attributes.color; t.forEach((p, i) => c.setXYZ(i, ...new Array(3).fill(grey(p[1], p[2])))); }
  else g.attributes.color.array.fill(grey);
  return g;
}

const arcPts = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const steps = (a, b, n) => Array.from({ length: n - 1 }, (_, i) => lerp(a, b, (i + 1) / n));

/** Grey of a profile point: darker down in the valley at a bar's end. ends: { e: the end on the pin line, d: outward }. */
function valley(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs(-(p[0] - e[0]) * d[1] + (p[1] - e[1]) * d[0]);
    if (a > -0.9 && a < 0.4) v = Math.min(v, 1 - 0.7 * smooth((a + 0.9) / 0.7) * (1 - smooth((h - 0.4) / 0.95)));
  }
  return v;
}

// ---------------------------------------------------------------------------------------------------------------------
// The outer flank of a link: two facets and the line between them

/**
 * G: the swept grid of an outer bar; side: which of its sides is the band's edge; edgeX(y): that edge; mid(y): the
 * line of the pins as the link bends. Returns { steel, line, surface(y, z) }.
 */
function flank(G, side, edgeX, mid) {
  // the last column of the round edge is the outline of the flat part
  const j = side < 0 ? G.kinds.findIndex(q => q.fil) : G.m - 1 - [...G.kinds].reverse().findIndex(q => q.fil);
  const ring = [];
  for (let i = 0; i < G.n; i++) { const o = (i * G.m + j) * 3; ring.push([G.P[o + 1], G.P[o + 2]]); }
  const ys = ring.map(p => p[0]), y1 = Math.max(...ys);
  // The crown falls away from a spine: the line of the pins, from the pin to as far short of the square end. It comes to
  // nothing at the outline's nearest point, so the flank meets the rolled edge exactly and no crack shows between them.
  const spine = (y) => { const c = Math.min(Math.max(y, 0), y1 - (R - EDGE)); return [c, mid(c)]; };
  const half = Math.min(...ring.map(p => { const c = spine(p[0]); return Math.hypot(p[0] - c[0], p[1] - c[1]); })) - 0.002;
  const rise = (v) => (v >= 1 ? 0 : RIDGE * (1 - v) + BULGE * (1 - v * v) ** 2);
  const surface = (y, z) => { const c = spine(y); return edgeX(y) + side * rise(Math.hypot(y - c[0], z - c[1]) / half); };
  const slope = (y) => (edgeX(y + 0.05) - edgeX(y - 0.05)) / 0.1;
  const pos = [], nor = [], idx = [], uv = [], V = [1, 0.8, 0.6, 0.4, 0.2, 0];
  for (let i = 0; i < G.n; i++) {
    const base = pos.length / 3;
    // Each point of the outline goes in to the spine: straight across along the link, and to one point at each end, so
    // that no two triangles lie over each other there.
    for (const p of [ring[i], ring[(i + 1) % G.n]]) {
      const c = spine(p[0]), d = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...d);
      for (const f of V) {
        const y = c[0] + d[0] * f, z = c[1] + d[1] * f, v = l * f / half, fall = v >= 1 ? 0 : (RIDGE + 4 * BULGE * v * (1 - v * v)) / half;
        const n = [side, -side * slope(y) + fall * d[0] / l, fall * d[1] / l], q = Math.hypot(...n);
        pos.push(edgeX(y) + side * rise(v), y, z); nor.push(...n.map(w => w / q)); uv.push(y / BRUSH_TILE, z / BRUSH_TILE);
      }
    }
    for (let k = 0; k < V.length - 1; k++) {
      const q = [base + k, base + k + 1, base + V.length + k + 1, base + V.length + k];   // on a round the ring, inward, and back
      if (side > 0) idx.push(q[0], q[3], q[2], q[0], q[2], q[1]); else idx.push(q[0], q[2], q[3], q[0], q[1], q[2]);
    }
  }
  const steel = new THREE.BufferGeometry();
  steel.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  steel.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  steel.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  steel.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  steel.setIndex(idx);
  const t = [], from = PIN_HOLE + 0.12, to = y1 - 0.5, n = 6;
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n];
    const w = (y) => LINE_W / 2 * Math.min(1, 0.25 + 1.5 * Math.min(y - from, to - y));   // it thins out at both ends
    const at = (y, s) => [surface(y, mid(y)) + side * 0.02, y, mid(y) + s * w(y)];
    const q = [at(a, -1), at(b, -1), at(b, 1), at(a, 1)];
    t.push(...(side > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
  }
  return { steel, line: flat(t), surface };
}

/** A pin's end lying on the flank at (y, z) = (0, 0): slotted or plain and domed, in a dark ring. { steel, dark }. */
function pinEnd(slotted, turn, side, surface, slopeY) {
  const S = 22, steel = [], nor = [], dark = [];
  const c = Math.cos(turn), s = Math.sin(turn), at = (x, r, a) => [x, r * Math.cos(a) * c - r * Math.sin(a) * s, r * Math.cos(a) * s + r * Math.sin(a) * c];
  const tri = (a, b, d, na, nb, nd) => { steel.push(a, b, d); nor.push(na, nb, nd); };
  for (let i = 0; i < S; i++) {
    const a = 2 * Math.PI * i / S, b = 2 * Math.PI * (i + 1) / S;
    dark.push([0.02, 0, 0], at(0.02, PIN_HOLE, a), at(0.02, PIN_HOLE, b));
    if (slotted) continue;
    // a round end: a low dome, its rim just inside the hole
    const RR = (PIN_HEAD * PIN_HEAD + DOME * DOME) / (2 * DOME), dome = (r) => 0.03 + DOME - RR + Math.sqrt(RR * RR - r * r), nn = (r, t) => { const v = at(Math.sqrt(RR * RR - r * r), r, t); return v.map(q => q / RR); };
    const rs = [0, 0.2, 0.36, PIN_HEAD];
    for (let k = 0; k < 3; k++) {
      const [r0, r1] = [rs[k], rs[k + 1]], A = at(dome(r0), r0, a), Bq = at(dome(r1), r1, a), C = at(dome(r1), r1, b), Dq = at(dome(r0), r0, b);
      tri(A, Bq, C, nn(r0, a), nn(r1, a), nn(r1, b));
      if (k) tri(A, C, Dq, nn(r0, a), nn(r1, b), nn(r0, b));
    }
  }
  if (slotted) {
    const h = SLOT / 2, r1 = PIN_HEAD - 0.07, X = [1, 0, 0];
    for (const sg of [1, -1]) {
      const a0 = Math.asin(h / r1), n = S / 2, pt = (i) => { const a = a0 + (Math.PI - 2 * a0) * i / n; return sg > 0 ? a : -a; };
      const m = at(0.05, h, sg * Math.PI / 2);
      for (let i = 0; i < n; i++) {
        const [a, b] = sg > 0 ? [pt(i), pt(i + 1)] : [pt(i + 1), pt(i)];
        const out = (t) => { const v = at(0.6, 0.8, t); return v; };
        tri(m, at(0.05, r1, a), at(0.05, r1, b), X, X, X);
        tri(at(0.05, r1, a), at(0.03, PIN_HEAD, a), at(0.03, PIN_HEAD, b), out(a), out(a), out(b));
        tri(at(0.05, r1, a), at(0.03, PIN_HEAD, b), at(0.05, r1, b), out(a), out(b), out(b));
      }
    }
  }
  const lay = (g) => { g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slopeY)); return g.translate(surface(0, 0), 0, 0); };
  return { steel: lay(flat(steel, 1, nor)), dark: lay(flat(dark)) };
}

// ---------------------------------------------------------------------------------------------------------------------
// A bar, a link

/** One bar: its profile swept from x0(y) to x1(y). open: which side is the band's own edge (-1, +1; 0 for a centre bar). */
function bar(poly, shade, x0, x1, { open = 0, mid = null, uRef, hairGrey = 0.4 }) {
  const bright = sideBright(EDGE, 0, { n: 5, rings: 1 }), hair = { ...sideHair(HAIR), n: 3 };
  const g = piece(poly, shade, x0, x1, {
    a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown: open ? CROWN_OUTER : CROWN_CENTRE, nTop: open ? 3 : 5, hairGrey, uRef,
  });
  const out = { brushed: [...g.skin], polished: [], dark: [], surface: null };
  if (open >= 0) out.polished.push(g.polished[0]);
  if (open <= 0) out.polished.push(g.polished[1]);
  if (open) {
    const G = g.G, a = open < 0 ? G.kinds.findIndex(q => q.fil) : G.m - 1 - [...G.kinds].reverse().findIndex(q => q.fil), inner = a - open * 4;
    const len = [0]; for (let i = 1; i <= G.n; i++) len.push(len[i - 1] + Math.hypot(poly[i % G.n][0] - poly[i - 1][0], poly[i % G.n][1] - poly[i - 1][1]));
    out.polished.push(strip(G, Math.min(a, inner), Math.max(a, inner), (i, j, x, t) => { t[0] = len[i] / BRUSH_TILE; t[1] = j / 90; }, () => 1));
    const f = flank(G, open, open < 0 ? x0 : x1, mid);
    out[FLANK].push(f.steel); out.dark.push(f.line); out.surface = f.surface;
  }
  return out;
}

/** Link k in its own frame: pin k at the origin, +Y along the link, +Z away from the wrist. { brushed, polished, dark }. */
function linkGeometry(k, prof) {
  const s0 = k * P, at = (y) => rowsAt(bandWidth(s0 + y)), brushed = [], polished = [], dark = [];
  const mid = (y) => (prof.top(Math.max(0, y)) + prof.under(Math.max(0, y))) / 2 * smooth(y / 1.2);
  const uRef = [P / 2, prof.top(P / 2), s0 + P / 2];
  for (const i of [0, 1, 2]) {
    const open = i - 1, poly = open ? prof.outer : prof.centre;
    const ends = open ? [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }] : [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];
    const b = bar(poly, poly.map(p => valley(p, ends)), (y) => at(y)[i].x0, (y) => at(y)[i].x1, { open, mid, uRef });
    brushed.push(...b.brushed); polished.push(...b.polished); dark.push(...b.dark);
    if (open) {
      const x = open < 0 ? (y) => at(y)[0].x0 : (y) => at(y)[2].x1;
      const e = pinEnd(open > 0, 0.9 + 1.7 * k, open, b.surface, (x(0.3) - x(-0.3)) / 0.6);
      (open > 0 && FLANK === 'brushed' ? brushed : polished).push(e.steel); dark.push(e.dark);   // a slotted head is as light as the flank round it
    }
  }
  // Dark inside the joints, always buried in steel at both ends: a disc about the pin and a web in each line between two
  // rows, and a tongue across the slit in front of each square end. Together they leave no way through.
  const r0 = at(0), rm = at(P / 2), rn = at(P), IN = 0.25;
  const disc = arcPts([0, 0], 1.3, 0, 2 * Math.PI, 14).slice(0, -1);
  const w0 = R + GAP + 0.14, w1 = P - R - GAP - 0.14;
  for (const i of [0, 1]) {
    dark.push(prism(disc, r0[i].x1 - IN, r0[i + 1].x0 + IN));
    const web = [];
    for (let q = 0; q <= 3; q++) { const y = w0 + (w1 - w0) * q / 3; web.push([y, prof.under(y) + 0.4]); }
    for (let q = 3; q >= 0; q--) { const y = w0 + (w1 - w0) * q / 3; web.push([y, prof.top(y) - 0.4]); }
    dark.push(prism(web, rm[i].x1 - IN, rm[i + 1].x0 + IN));
  }
  const box = (a, b, z) => [[a, z - 0.22], [b, z - 0.22], [b, z + 0.22], [a, z + 0.22]];
  dark.push(prism(box(R - 0.35, R + GAP + 0.5, mid(R)), r0[1].x0 - IN, r0[1].x1 + IN));
  const far = box(P - R - GAP - 0.5, P - R + 0.35, mid(P - R));
  dark.push(prism(far, rn[0].x0 + EDGE + 0.2, rn[1].x0 + IN), prism(far, rn[1].x1 - IN, rn[2].x1 - EDGE - 0.2));
  return { brushed: merge(brushed), polished: merge(polished), dark: merge(dark) };
}

// ---------------------------------------------------------------------------------------------------------------------
// The end link, in the watch's own (y, z), for the 12 o'clock half

const PIN0 = BAND.pin0, BAR = [D.barY, D.barZ];

/** The centre piece: a round about the spring bar and a round about pin 0, joined by their two tangent lines. */
function tabProfile() {
  const dy = PIN0[0] - BAR[0], dz = PIN0[1] - BAR[1], l = Math.hypot(dy, dz), h = Math.atan2(dz, dy), t = Math.asin((R - BAR_R) / l), q = Math.PI / 2;
  const a = arcPts(PIN0, R, h - q - t, h + q + t, 20), b = arcPts(BAR, BAR_R, h + q + t, h + 3 * q - t, 14);
  const poly = [...a, ...steps(a[a.length - 1], b[0], 7), ...b, ...steps(b[b.length - 1], a[0], 7)];
  return { poly, heading: h, ends: [{ e: [PIN0[0] + R * Math.cos(h), PIN0[1] + R * Math.sin(h)], d: [Math.cos(h), Math.sin(h)] }] };
}

/**
 * The top of the cap from the outer end (the lug's own y0) in to yIn, as n + 1 points, closer together where it dives at
 * the tip: square under the lug's line by CAP_GAP all the way, so it neither stands proud nor sinks where that steepens.
 */
function capTop(y0, yIn, n) {
  const fine = Array.from({ length: 241 }, (_, i) => underLugTop(y0 + (yIn - y0) * (i / 240) ** 2, CAP_GAP)), len = [0];
  for (let i = 1; i <= 240; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, want = len[240] * (0.5 * t + 0.5 * t * t);
    let k = 1; while (k < 240 && len[k] < want) k++;
    return lerp(fine[k - 1], fine[k], (want - len[k - 1]) / (len[k] - len[k - 1] || 1));
  });
}

/** An outer section: along the floor, up round the first link's round end with the usual gap, round the nose, and back. */
function shoulderProfile(yIn) {
  const rr = R + GAP, angle = (p) => Math.atan2(p[1] - PIN0[1], p[0] - PIN0[0]);
  const low = [PIN0[0] - Math.sqrt(rr * rr - (CAP_FLOOR - PIN0[1]) ** 2), CAP_FLOOR], nose = [NOSE_Y, PIN0[1] + Math.sqrt(rr * rr - (NOSE_Y - PIN0[0]) ** 2)];
  const hug = arcPts(PIN0, rr, angle(low), angle(nose), 7);
  return roundCorners([[yIn, CAP_FLOOR], ...steps([yIn, CAP_FLOOR], low, 5), [...low, 0.18, 4], ...hug.slice(1, -1), [...nose, 0.16, 5], ...capTop(CAP_Y0, yIn, 24)]);
}

/** The centre section: a lip over the centre piece, and a floor well up inside, which is the dark slot seen from beneath. */
function middleProfile(yIn) {
  return roundCorners([[yIn, 0.6], [19.2, 0.6], [20.8, 0.6], [22.2, -0.3], [LIP_Y, 0.02, 0.1, 4], ...capTop(LIP_Y0, yIn, 24)]);
}

/** A section of the cap from xa to xb: the profile is made anew for every column, since the inner end follows a circle. */
function capSection(profile, xa, xb, greyOf, seams) {
  const r = HAIR, cols = [], n = 8;
  for (const f of [0, 0.3, 0.65, 1]) cols.push([xa + r * f, r * (1 - Math.sqrt(1 - (1 - f) ** 2))]);
  for (let k = 0; k <= n; k++) cols.push([xa + r + 0.05 + (xb - xa - 2 * r - 0.1) * k / n, 0]);
  for (const f of [1, 0.65, 0.3, 0]) cols.push([xb - r * f, r * (1 - Math.sqrt(1 - (1 - f) ** 2))]);
  const mid = (xa + xb) / 2, half = (xb - xa) / 2;
  const P2 = cols.map(([x, d]) => {
    const poly = profile(Math.sqrt(CAP_R * CAP_R - x * x)), nn = normals2(poly), c = d + 0.05 * ((x - mid) / half) ** 2;
    return { x, poly: poly.map((p, i) => [p[0] - nn[i][0] * c, p[1] - nn[i][1] * c]) };
  });
  // the grain's U is counted from the outermost point, which every column shares, so that it runs straight
  const n0 = P2[0].poly.length, nose = P2[P2.length >> 1].poly.reduce((b, p, i, l) => (p[0] > l[b][0] ? i : b), 0);
  for (const c of P2) {
    c.len = [0];
    for (let i = 1; i <= n0; i++) { const p = c.poly[i - 1], q = c.poly[i % n0]; c.len.push(c.len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
    c.dim = 1 - 0.8 * smooth((HAIR + 0.02 - Math.min(seams[0] ? c.x - xa : 9, seams[1] ? xb - c.x : 9)) / HAIR);   // down in the line between two sections
  }
  const skin = gridGeo(n0, cols.length - 1, (i, j, o) => { const c = P2[j], p = c.poly[i % n0]; o[0] = c.x; o[1] = p[0]; o[2] = p[1]; },
    (i, j, o) => { const c = P2[j]; o[0] = (c.len[i] - c.len[nose]) / BRUSH_TILE; o[1] = c.x / BRUSH_TILE; },
    { closedI: true, color: (i, j, o) => { const c = P2[j], p = c.poly[i % n0]; o[0] = o[1] = o[2] = greyOf(p[0], p[1]) * c.dim; } });
  return { skin, first: P2[0].poly, last: P2[P2.length - 1].poly };
}

function endLinkGeometry(tab) {
  const brushed = [], polished = [], dark = [], c = rowsAt(BAND.widthLug)[1], xs = c.x1 + BAND.rowGap / 2;
  // the centre piece
  const xt = () => c.x0, xT = () => c.x1;
  const b = bar(tab.poly, tab.poly.map(p => valley(p, tab.ends)), xt, xT, { uRef: [PIN0[0] + R * Math.sin(-tab.heading), PIN0[1] + R * Math.cos(tab.heading), 0], hairGrey: 0.75 });
  brushed.push(...b.brushed); polished.push(...b.polished);
  // the cap: outer sections, dark down in the joint; the middle one, dark inside
  const deep = (y, z) => 1 - 0.7 * smooth((1.0 - (Math.hypot(y - PIN0[0], z - PIN0[1]) - R - GAP)) / 0.9) * smooth((-0.75 - z) / 0.4);
  for (const s of [-1, 1]) {
    const q = capSection(shoulderProfile, s < 0 ? -CAP_X : xs, s < 0 ? -xs : CAP_X, (y, z) => (z < CAP_FLOOR + 0.1 ? 1 : deep(y, z)), [s > 0, s < 0]);
    brushed.push(q.skin, face(q.first, s < 0 ? -CAP_X : xs, -1, s < 0 ? 0.5 : 0.2), face(q.last, s < 0 ? -xs : CAP_X, 1, s < 0 ? 0.2 : 0.5));
    // dark in the slit beside the lug, and across the slit in front of the first link's round end
    const plate = [[17.0, -1.2], [22.4, -1.2], [22.7, -0.85], ...[22.9, 22.7, 22.4, 22, 21.6, 21, 20.3, 19.4, 18.4, 17.2].map(y => underLugTop(y, 0.45))];
    dark.push(prism(plate, s < 0 ? -D.lugGap / 2 - 0.15 : CAP_X - 0.2, s < 0 ? -CAP_X + 0.2 : D.lugGap / 2 + 0.15));
    // dark in the line between two sections: up inside the cap, and below it beside the centre piece
    const seam = [[17.2, 0.8], [20.8, 0.8], [22.1, 0.1], [22.45, 0.2], ...[22.85, 22.7, 22.4, 22, 21.5, 21, 20.3, 19.4, 18.4, 17.6].map(y => underLugTop(y, CAP_GAP + 0.24))];
    const low = [[17.2, CAP_FLOOR + 0.25], [22.3, CAP_FLOOR + 0.25], [22.75, -0.8], [22.6, 0.3], [17.2, 1.0]];
    dark.push(prism(seam, s * xs - 0.25, s * xs + 0.25), prism(low, s < 0 ? -xs - 0.25 : xs - 0.02, s < 0 ? -xs + 0.02 : xs + 0.25));
    const a = 134 * DEG, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], pt = (r, w) => [PIN0[0] + u[0] * r + v[0] * w, PIN0[1] + u[1] * r + v[1] * w];
    dark.push(prism([pt(1.25, -0.12), pt(2.2, -0.12), pt(2.2, 0.12), pt(1.25, 0.12)], s < 0 ? -10.6 : xs - 0.3, s < 0 ? -xs + 0.3 : 10.6));
  }
  brushed.push(capSection(middleProfile, -xs, xs, (y, z) => (z < 0.9 && y < 22.3 ? 0.05 : 1), [true, true]).skin);
  // the spring bar: its two ends show, deep in the holes drilled through the lugs
  polished.push(prism(arcPts(BAR, D.barHoleR - 0.03, 0, 2 * Math.PI, 16).slice(0, -1), -D.lugGap / 2 - 0.8, D.lugGap / 2 + 0.8, 0.45));
  return { brushed: merge(brushed), polished: merge(polished), dark: merge(dark) };
}

// ---------------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M, F = null, report = {} }) {
  const { L, failures, summary } = solveBand(), N = L.pins.length - 1, warn = [];
  const tab = tabProfile(), turn0 = L.heading[0] - tab.heading;
  const profs = linkBends(L, turn0, { follow: FOLLOW }).map(b => knuckleLink({ pitch: P, r: R, gap: GAP, ...b, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.8, nArc: 16, nLip: 4 }));

  // --- checks ---
  const shoulder = shoulderProfile(CAP_R), outer = profs.map((q, k) => placeLink(L, k, q.outer)), centre = profs.map((q, k) => placeLink(L, k, q.centre));
  const band = checkBand(L, { outer: [shoulder, ...outer], centre: [tab.poly, ...centre], thickness: 2 * R, turn0, from: 0.15, to: N - 0.25 });
  warn.push(...band.failures);
  let tight = Infinity;
  [[shoulder, ...outer], [tab.poly, ...centre]].forEach((row, i) => row.forEach((p, k) => {
    if (!k) return;
    const g = polyGap(row[k - 1], p); tight = Math.min(tight, g);
    if (g < CLEAR_MIN) warn.push(`the ${i ? 'centre' : 'outer'} bars at pin ${k - 1} are ${g.toFixed(3)} apart, under ${CLEAR_MIN}`);
  }));
  // the cap against the lugs: how far it lies under their line, square to it, and that it nowhere folds back
  const lugs = Array.from({ length: 1201 }, (_, i) => [17 + i * 0.005, lugTop(17 + i * 0.005)]), under = [Infinity, -Infinity];
  for (const y0 of [CAP_Y0, LIP_Y0]) capTop(y0, CAP_R, 60).forEach((q, i, all) => {
    const d = Math.min(...lugs.map(l => Math.hypot(l[0] - q[0], l[1] - q[1])));
    under[0] = Math.min(under[0], d); under[1] = Math.max(under[1], d);
    if (i && (q[0] >= all[i - 1][0] || q[1] <= all[i - 1][1])) warn.push(`the end link's top folds back at y ${q[0].toFixed(2)}`);
    if (q[1] > lugTop(q[0])) warn.push(`the end link stands above the lugs at y ${q[0].toFixed(2)}`);
  });
  if (under[0] < 0.09 || under[1] > 0.16) warn.push(`the end link lies ${under.map(v => v.toFixed(3)).join(' to ')} under the lug tops, not 0.1 to 0.15`);

  // --- steel ---
  const parts = { links: { brushed: [], polished: [], dark: [] }, ends: { brushed: [], polished: [], dark: [] } };
  const both = (to, g) => { for (const f of ['brushed', 'polished', 'dark']) to[f].push(g[f], g[f].clone().rotateZ(Math.PI)); };
  profs.forEach((q, k) => {
    const g = linkGeometry(k, q);
    for (const f of ['brushed', 'polished', 'dark']) g[f].rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]);
    both(parts.links, g);
  });
  both(parts.ends, endLinkGeometry(tab));
  const mats = { brushed: M.brushedAO, polished: M.polishedAO, dark: F ? F.shadow : undefined };
  const group = new THREE.Group();
  group.name = 'bracelet';
  let triangles = 0;
  for (const [what, set] of Object.entries(parts)) {
    for (const f of ['brushed', 'polished', 'dark']) {
      const m = new THREE.Mesh(merge(set[f]), mats[f]);
      m.name = `bracelet ${what}, ${f}`; m.castShadow = f !== 'dark'; m.receiveShadow = true;
      triangles += m.geometry.index.count / 3;
      group.add(m);
    }
  }

  Object.assign(summary, {
    triangles, barClearanceMin: +tight.toFixed(3), turn0Deg: +(turn0 / DEG).toFixed(1),
    band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam },
    linkCrowns: profs.map(q => +(q.top(P / 2) - R).toFixed(3)), endLinkUnderLugs: under.map(v => +v.toFixed(3)), shapeWarnings: warn,
  });
  report.bracelet = summary;
  if (!Array.isArray(report.warnings)) report.warnings = [];
  reportLoop(report, 'bracelet', failures);
  report.warnings.push(...warn.map(f => `bracelet: ${f}`));
  bothSides(group, 'bracelet ends, brushed');
  return { group, loop: L };
}
