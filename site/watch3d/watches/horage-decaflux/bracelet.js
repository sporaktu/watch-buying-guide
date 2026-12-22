// The steel bracelet: twelve links on the 12 o'clock half, eleven on the 6 o'clock half, and the two end links. band.js
// solves the loop and holds every size; clasp.js takes over at each half's last pin.
//
// A link is one rigid piece of three bars hinged as kit/knuckle.js lays them out: every bar has a full round about a pin at
// one end and an all but round far end (LINK.lipTop, lipUnder), an arched outer face and a flat wrist face. The outer bars
// are polished on top, the centre bars brushed; flanks and wrist side are brushed, with a fine polished line round each flank.
// The links that can be taken out show the pin's hole in the middle of the round end, the pin a little way in.
//
// Frames: a link is made at its pin, +Y along the band and +Z away from the wrist, and then laid on the loop. The 6 o'clock
// half is made the same way and turned half round. Everything is merged by finish into three meshes.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, polyArea, roundPoly } from '../../kit/geo.js';
import { densify, piece, sideBright, sideHair, strip } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, LINK, bandWidth, rowsAt, solveBand } from './band.js';
import { D, endTop, lugUnder, underEndTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, R = B.thicknessUp, GAP = B.endGap, DEG = Math.PI / 180;
const LIP_TOP = LINK.lipTop * R, LIP_UNDER = LINK.lipUnder * R;
const EDGE = 0.09;                   // [R] q-bottom.png: the polished line round a brushed flank
const HAIR = 0.08;                   // [E] edges beside the hairline between two rows
const ARCH = 4.5 * DEG;                // [R] extra bend at each joint: the outer faces are arched a little more than the loop is
const LOOSE = 5;                     // [R] q-band-side.png: the pins' holes start at the sixth link of either half
const PIN = { r: 0.27, deep: 0.3, floor: 0.6 };        // [E] the pin's end in its hole, how far in it stands, and the hole's floor
const END_IN = 16.9;                 // the end link runs in to here, under the bezel
const END_FLOOR = 0.14;              // [E] its underside lies this far above the lugs'
const TAB_BLEND = 3.6;               // [E] the centre tab drops to a link's full depth over this length before pin 0
const CUT = { r: 19.35, slope: 0.25, y: 19.1, roof: 3.1 };   // [R] lf-t.png: the shoulders' sloping cut starts on this circle and falls inward;
                                     // the plain shoulder starts at y, and under the cut its steel stands to roof
const SLOT = { x: 5.7, y0: 17.2, y1: 18.45, deep: 1.2 };     // [R] d-back2.png, d-dark.png: the quick-release bar's slot; depth [E]
const RIM = 0.25, BURY = 0.3;        // dark fillers stop this far inside the flanks, and run this far into the steel

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
export const circle = (r, n = 32, y = 0, z = 0) => Array.from({ length: n }, (_, i) => [y + r * Math.cos(2 * Math.PI * i / n), z + r * Math.sin(2 * Math.PI * i / n)]);
export const bag = () => ({ brushed: [], polished: [], dark: [] });

/** Flat triangles [a, b, c, n, grey], each turned to face along n; the attributes the kit's pieces have, for merging. */
export function flat(tris) {
  const g = new THREE.BufferGeometry(), pos = [], nor = [], uv = [], col = [];
  for (const [a, b, c, n, grey = 1] of tris) {
    const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...x);
    if (l < 1e-10) continue;
    const s = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0 ? -1 : 1;
    const along = Math.abs(x[1]) < 0.8 * l, across = Math.abs(x[0]) < 0.8 * l;   // the grain runs along the band wherever the face allows it
    for (const p of s > 0 ? [a, b, c] : [a, c, b]) { pos.push(...p); nor.push(...x.map(q => s * q / l)); uv.push((along ? p[1] : p[2]) / 9, (across ? p[0] : p[2]) / 9); col.push(grey, grey, grey); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  return g;
}

/** The walls of a [y, z] polygon pushed from xa to xb; ends closes both. */
export function prism(poly, xa, xb, ends = false, grey = 0.06) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length], n = [0, b[1] - a[1], a[0] - b[0]];
    t.push([[xa, ...a], [xb, ...a], [xb, ...b], n, grey], [[xa, ...a], [xb, ...b], [xa, ...b], n, grey]);
  });
  if (ends) for (const [x, s] of [[xa, Math.sign(xa - xb)], [xb, Math.sign(xb - xa)]]) for (const f of cut(q)) t.push([...f.map(p => [x, ...p]), [s, 0, 0], grey]);
  return flat(t);
}

/** Triangles of a polygon with holes, as triples of its points. */
export function cut(ring, holes = []) {
  const V = (p) => new THREE.Vector2(p[0], p[1]), all = [ring, ...holes].flat();
  return THREE.ShapeUtils.triangulateShape(ring.map(V), holes.map(h => h.map(V))).map(t => t.map(i => all[i]));
}

/** Grey along a profile: 1 in the open, darker down in the valley at each end { e: its middle, d: the way it faces }. */
const shades = (poly, ends) => poly.map((p) => ends.reduce((v, { e, d }) => {
  const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
  return Math.min(v, 1 - 0.7 * smooth((a + 0.6) / 0.6) * (1 - smooth((h - 0.35) / 0.8)));
}, 1));

/** A brushed flank: the profile's own outline at x = edge(y), with the pin's hole if asked. */
function flank(ring, edge, s, hole, out) {
  const n = [s, 0, 0], at = (p, d = 0) => [edge(p[0]) - s * d, p[0], p[1]], rim = hole ? circle(LINK.hole, 28) : null;
  const g = flat(cut(ring, rim ? [rim] : []).map(t => [...t.map(p => at(p)), n, 1])), pos = g.attributes.position, nor = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.set(s, 0.02 * (pos.getY(i) - P / 2 + R), 0.05 * pos.getZ(i)).normalize(); nor.setXYZ(i, v.x, v.y, v.z); }   // [E] a hair of dome, or it mirrors one flat tone
  out.brushed.push(g);
  if (!rim) return;
  const wall = [], dark = [], pin = circle(PIN.r, 28);
  rim.forEach((a, i) => {
    const j = (i + 1) % rim.length, b = rim[j], p = pin[i], q = pin[j], mid = [a[0] + b[0], a[1] + b[1]];
    wall.push([at(a), at(b), at(b, 0.12), [0, -mid[0], -mid[1]], 0.6], [at(a), at(b, 0.12), at(a, 0.12), [0, -mid[0], -mid[1]], 0.6]);
    dark.push([at(a, 0.12), at(b, 0.12), at(b, PIN.floor), [0, -mid[0], -mid[1]], 0.12], [at(a, 0.12), at(b, PIN.floor), at(a, PIN.floor), [0, -mid[0], -mid[1]], 0.12]);
    dark.push([at(a, PIN.floor), at(b, PIN.floor), at(q, PIN.floor), n, 0.05], [at(a, PIN.floor), at(q, PIN.floor), at(p, PIN.floor), n, 0.05]);
    wall.push([at([0, 0], PIN.deep), at(p, PIN.deep), at(q, PIN.deep), n, 0.45], [at(p, PIN.deep), at(q, PIN.deep), at(q, PIN.floor), [0, ...mid], 0.25], [at(p, PIN.deep), at(q, PIN.floor), at(p, PIN.floor), [0, ...mid], 0.25]);
  });
  out.brushed.push(flat(wall)); out.dark.push(flat(dark));
}

/**
 * One bar from x0(y) to x1(y): outer bars are polished on top and brushed underneath, centre bars brushed all round. open: which
 * side (-1, 1) is the bracelet's own flank, 0 for none; hole: the pin's hole in it; hair: the edge radius on each side.
 */
function bar(poly, shade, x0, x1, uRef, outer, open, out, { hole = false, hair = [HAIR, HAIR] } = {}) {
  const bright = sideBright(EDGE, 0, { n: 4, rings: 1 });
  const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : sideHair(hair[0]), b: open > 0 ? bright : sideHair(hair[1]), crown: 0.012, nTop: 3, hairGrey: 0.45, uRef, satinUnder: outer ? [0, -1] : null });
  (outer ? out.polished : out.brushed).push(...g.skin);
  out.brushed.push(...g.under);
  const { G } = g, first = G.kinds.findIndex(q => q.fil), last = G.m - 1 - [...G.kinds].reverse().findIndex(q => q.fil);
  const ring = (col) => Array.from({ length: G.n }, (_, i) => [G.P[(i * G.m + col) * 3 + 1], G.P[(i * G.m + col) * 3 + 2]]);
  // the sides: in the open a round edge, polished, and a brushed face inside it; beside a hairline a plain face in shade
  for (const [s, x, col, j0] of [[-1, x0, first, first], [1, x1, last, last - 3]]) {
    if (s !== open) { out.brushed.push(flat(cut(ring(col)).map(q => [...q.map(p => [x(p[0]), ...p]), [s, 0, 0], 0.45]))); continue; }
    out.polished.push(strip(G, j0, j0 + 3, (i, j, u, o) => { o[0] = i / G.n; o[1] = u / 9; }, () => 1));
    flank(ring(col), x, s, hole, out);
  }
}

/** A link's side profiles: the arched outer face is made for the joints' turns, the wrist face lies flat between its two pins. */
function profiles(bendA, bendB) {
  const o = { pitch: P, r: R, gap: GAP, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.4, nArc: 26, nLip: 10 };
  const top = knuckleLink({ ...o, bendA: bendA + ARCH, bendB: bendB + ARCH }), low = knuckleLink(o);
  const part = (poly, up) => {   // the run of points on one side of the pin line, in order
    const on = (p) => (p[1] >= 0) === up, n = poly.length, i0 = poly.findIndex((p, i) => on(p) && !on(poly[(i + n - 1) % n]));
    return Array.from({ length: n }, (_, i) => poly[(i0 + i) % n]).filter(on);
  };
  // The kit rounds a far end onto the arch's tangent. This round is wide and the arch falls away from its tangent before the
  // round is spent, so the two meet in a small step: the arch is eased onto the round's end over 2 mm.
  const eased = (run) => {
    const fall = run.map(([y, z]) => top.top(y) - z), on = fall.map(v => Math.abs(v) < 1e-6);
    const i = run.findIndex((p, k) => !on[k] && fall[k] > -0.2 && fall[k] < 0.2 && (on[k + 1] || on[k - 1]) && p[0] > 0.8 && p[0] < P - 0.8);
    return i < 0 ? run : run.map(([y, z], k) => (on[k] ? [y, z - fall[i] * Math.max(0, 1 - Math.abs(y - run[i][0]) / 2) ** 2] : [y, z]));
  };
  return { outer: [...part(low.outer, false), ...eased(part(top.outer, true))], centre: [...part(low.centre, false), ...eased(part(top.centre, true))], top: top.top };
}

/**
 * The end link's side profiles in the watch's own [y, z]. They follow the line of dims.js's endTop(): s runs along it from
 * pin 0 (+ outward), v is the height over the line the pin hangs on.
 */
function endLinkProfiles() {
  const ys = [], ss = [];
  let last = null, acc = 0;
  for (let y = END_IN - 1; y <= B.pinBaseY + 1; y += 0.02) {
    const q = underEndTop(y, R);
    if (last) acc += Math.hypot(q[0] - last[0], q[1] - last[1]);
    ys.push(y); ss.push(acc); last = q;
  }
  const look = (xs, vs, x) => { let i = 1; while (i < xs.length - 1 && xs[i] < x) i++; return vs[i - 1] + (vs[i] - vs[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); };
  const sPin = look(ys, ss, B.pinBaseY), pt = (s, v) => underEndTop(look(ss, ys, s + sPin), R - v);
  const dir = (s) => { const a = pt(s - 0.02, 0), b = pt(s + 0.02, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const topIn = (s, to, out) => { const y0 = pt(s, R)[0], n = Math.ceil((y0 - to) / 0.35); for (let i = 1; i <= n; i++) { const y = mix(y0, to, i / n); out.push([y, endTop(y)]); } };
  const run = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(a, b, i / n); return [y, floor(y)]; });

  // the centre tab: round about pin 0, its underside easing from the end link's floor to a link's full depth
  const pin = pt(0, 0), d0 = dir(0), yB = pin[0] - TAB_BLEND, tab = run(END_IN, yB, 5).slice(0, -1);
  const p1 = [yB, floor(yB)], p2 = pt(-0.1, -R), d2 = dir(-0.1), ch = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [ch, (floor(yB + 0.05) - floor(yB - 0.05)) * 10 * ch], t2 = [d2[0] * ch, d2[1] * ch];
  for (let i = 0; i < 12; i++) {
    const t = i / 12, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
    tab.push([0, 1].map(c => h[0] * p1[c] + h[1] * t1[c] + h[2] * p2[c] + h[3] * t2[c]));
  }
  const a0 = Math.atan2(d0[1], d0[0]);
  for (let i = 0; i <= 24; i++) { const a = a0 - Math.PI / 2 + Math.PI * i / 24; tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
  topIn(0, END_IN, tab);

  // the shoulders stop a gap short of the first link's rounds. Inside CUT.y their steel only stands to CUT.roof: shoulderTop() is over it
  const sO = -(R + GAP);
  let vB = 0;
  while (vB > -5 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), end = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 * i / 10; end.push(pt(sO - LIP_TOP + LIP_TOP * Math.cos(a), R - LIP_TOP + LIP_TOP * Math.sin(a))); }
  topIn(sO - LIP_TOP, CUT.y, end);
  const roof = floor((SLOT.y0 + SLOT.y1) / 2) + SLOT.deep;
  const under = [...run(END_IN, SLOT.y0, 5), [SLOT.y0, roof], [SLOT.y1, roof], [SLOT.y1, floor(SLOT.y1)]];
  const shoulder = densify(roundPoly([...under.map(p => [...p, 0]), [...corner, 0.3], ...end.map(p => [...p, 0]), [CUT.y, CUT.roof, 0], [END_IN, CUT.roof, 0]], 0, 6), 0.6, 0.12, 0.3);
  const ends = [{ e: pt(sO, 0), d: dir(sO) }];
  return {
    pin, d0, roof, tab, shoulder,
    tabShade: shades(tab, [{ e: [pin[0] + R * d0[0], pin[1] + R * d0[1]], d: d0 }]), shoulderShade: shades(shoulder, ends), uTab: [...pt(0, R), 0], uShoulder: [...pt(sO - LIP_TOP, R), sO - LIP_TOP],
    block: [...run(SLOT.y0, SLOT.y1, 3), [SLOT.y1, roof + 0.05], [SLOT.y0, roof + 0.05]],
    core: [[END_IN + 0.15, roof + 0.15], [SLOT.y1 + 0.2, roof + 0.15], pt(sO - 0.5, 0.2), pt(sO - 0.9, R - 0.7), [CUT.y, endTop(CUT.y) - 0.7], [CUT.y - 0.2, CUT.roof - 0.4], [END_IN + 0.15, CUT.roof - 0.4]],
    tongue: [pt(sO - 0.4, -0.2), pt(-R + 0.4, -0.2), pt(-R + 0.4, 0.2), pt(sO - 0.4, 0.2)],
  };
}

/** A shoulder's top inside CUT.y: up to the circle CUT.r it goes on along the end link's line, inside it the sloping cut falls away. */
function shoulderTop(xa, xb, s, out) {
  const nx = 14, x = (j) => mix(xa, xb, j / nx), crease = (q) => Math.max(END_IN + 0.02, Math.sqrt(Math.max(0, CUT.r ** 2 - q * q)));
  const top = (y, q) => (y > crease(q) ? endTop(y) : endTop(crease(q)) - CUT.slope * (crease(q) - y));
  const put = (y0, y1) => out.polished.push(gridGeo(7, nx + 1, (i, j, o) => { o[0] = x(j); o[1] = mix(y0(o[0]), y1(o[0]), i / 6); o[2] = top(o[1], o[0]); }, (i, j, o) => { o[0] = i / 6; o[1] = x(j) / 9; }, { flip: s < 0, color: (i, j, o) => o.fill(1) }));
  put(() => CUT.y, crease);
  put(crease, () => END_IN);
  // its two sides and its inner end, down to the plain steel under it
  const side = [], drop = (a, b, n) => { const A = [...a, top(a[1], a[0])], Z = [...b, top(b[1], b[0])]; side.push([A, Z, [...b, CUT.roof], n, 0.6], [A, [...b, CUT.roof], [...a, CUT.roof], n, 0.6]); };
  for (const [q, d] of [[xa, -s], [xb, s]]) { const ys = [CUT.y, mix(CUT.y, crease(q), 0.5), crease(q), END_IN]; for (let i = 0; i < 3; i++) drop([q, ys[i]], [q, ys[i + 1]], [d, 0, 0]); }
  for (let j = 0; j < nx; j++) drop([x(j), END_IN], [x(j + 1), END_IN], [0, -1, 0]);
  out.brushed.push(flat(side));
}

/** The quick-release spring bar in its slot, with the lever that draws it in. */
function springBar(s, y, z, out) {
  const tube = (xa, xb, r, grey) => out.brushed.push(prism(circle(r, 18, y, z), s * xa, s * xb, true, grey));
  tube(SLOT.x - 0.05, D.lugGap / 2 + 0.1, 0.4, 0.75);
  tube(8.1, 8.5, 0.56, 0.9);
  tube(9.5, 9.95, 0.56, 0.9);
  out.brushed.push(prism([[y - 0.3, z - 0.72], [y + 0.3, z - 0.72], [y + 0.36, z + 0.2], [y - 0.36, z + 0.2]], s * 8.62, s * 9.2, true, 1));   // the lever's knob
}

function endLink(E, out) {
  const rows = rowsAt(B.widthLug);
  bar(E.tab, E.tabShade, () => rows[1].x0, () => rows[1].x1, E.uTab, false, 0, out);
  for (const s of [-1, 1]) {
    const r = rows[s < 0 ? 0 : 2], inner = s * rows[2].x0, t = [], k = E.block, x = s * SLOT.x;
    bar(E.shoulder, E.shoulderShade, () => r.x0, () => r.x1, E.uShoulder, true, 0, out);
    shoulderTop(inner, s * rows[2].x1, s, out);
    // the slot only runs in from the lug: the inner part of the shoulder is filled level with its underside
    for (let i = 0; i < 3; i++) t.push([[inner, ...k[i]], [x, ...k[i]], [x, ...k[i + 1]], [0, 0, -1]], [[inner, ...k[i]], [x, ...k[i + 1]], [inner, ...k[i + 1]], [0, 0, -1]]);
    for (let i = 1; i < k.length - 1; i++) t.push([[x, ...k[0]], [x, ...k[i]], [x, ...k[i + 1]], [s, 0, 0], 0.45]);
    out.brushed.push(flat(t));
    springBar(s, (SLOT.y0 + SLOT.y1) / 2, E.roof - 0.62, out);
    const a = s * rows[1].x1, c = s * rows[2].x1;
    out.dark.push(prism(E.core, a - s * BURY, inner + s * BURY), prism(E.core, c - s * BURY, s * (D.lugGap / 2 + BURY)), prism(E.tongue, a - s * BURY, s * (bandWidth(0) / 2 - RIM), true));
  }
}

const OUTER_ENDS = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }];
const CENTRE_ENDS = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];

/** joined: the three bars are one plate, as in the link the clasp's slider holds (q-band-side.png). */
function link(k, q, joined, out) {
  const s0 = k * P, at = (y) => rowsAt(bandWidth(s0 + y)), uRef = [P / 2, q.top(P / 2), s0 + P / 2], shut = joined ? B.rowGap / 2 : 0;
  const shO = shades(q.outer, OUTER_ENDS), shC = shades(q.centre, CENTRE_ENDS), tight = 1e-4;
  bar(q.outer, shO, (y) => at(y)[0].x0, (y) => at(y)[0].x1 + shut, uRef, true, -1, out, { hole: k >= LOOSE, hair: [0, joined ? tight : HAIR] });
  bar(q.centre, shC, (y) => at(y)[1].x0 - shut, (y) => at(y)[1].x1 + shut, uRef, false, 0, out, { hair: joined ? [tight, tight] : [HAIR, HAIR] });
  bar(q.outer, shO, (y) => at(y)[2].x0 - shut, (y) => at(y)[2].x1, uRef, true, 1, out, { hole: k >= LOOSE, hair: [joined ? tight : HAIR, 0] });
  // Fillers. A joint's gap is centred on the pin whatever its turn, so they are fixed shapes: a disc about the pin
  // between the rows, a web along the link between them, and a tongue across each end gap into the next round.
  const yo = P - R - GAP, yc = R + GAP, h = 0.2, lo = [], hi = [], disc = circle(R - 0.2, 24);
  for (let i = 0; i <= 8; i++) {
    const y = mix(yc + 0.15, yo - 0.15, i / 8), inb = 0.45 + 0.9 * (1 - smooth(Math.min(y - yc, yo - y) / 1.1));
    lo.push([y, -R + inb]); hi.unshift([y, q.top(y) - inb]);
  }
  const tongue = (a, b) => [[a, -h], [b, -h], [b, h], [a, h]], r0 = at(0), rm = at(P / 2), re = at(yo);
  for (const s of [-1, 1]) {
    out.dark.push(prism(disc, s * (r0[1].x1 - BURY), s * (r0[2].x0 + BURY)), prism([...lo, ...hi], s * (rm[1].x1 - BURY), s * (rm[2].x0 + BURY)));
    out.dark.push(prism(tongue(yo - 0.5, yo + GAP + 0.5), s * (re[1].x1 - BURY), s * (re[2].x1 - RIM), true));
  }
  out.dark.push(prism(tongue(R - 0.5, yc + 0.5), r0[1].x0 - BURY, r0[1].x1 + BURY));
}

/** What stands in the dark behind every seam. */
export const shadowSteel = () => new THREE.MeshStandardMaterial({ color: 0x5a5a5c, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true, side: THREE.DoubleSide });

export function buildBracelet({ M, report }) {
  const { halves, failures: loopFaults, summary } = solveBand(), failures = [...loopFaults];
  if (report) report.bracelet = summary;
  const E = endLinkProfiles(), turn0s = halves.map(L => L.heading[0] - Math.atan2(E.d0[1], E.d0[0]));
  const profs = halves.map((L, h) => linkBends(L, turn0s[h]).map((b, k) => profiles(k ? b.bendA : -turn0s[h], b.bendB)));
  const bands = halves.map((L, h) => checkBand(L, {
    outer: [E.shoulder, ...profs[h].map((q, k) => placeLink(L, k, q.outer))],
    centre: [E.tab, ...profs[h].map((q, k) => placeLink(L, k, q.centre))],
    thickness: 2 * R, turn0: turn0s[h], from: 0, to: L.pins.length - 1.2,
  }));
  bands.forEach((b, h) => failures.push(...b.failures.map(f => `${h ? 6 : 12} o'clock half: ${f}`)));
  if (Math.hypot(E.pin[0] - halves[0].pins[0][0], E.pin[1] - halves[0].pins[0][1]) > 0.002) failures.push('the end link does not hold pin 0 where the loop starts');
  const near = Math.min(...E.shoulder.map(p => Math.hypot(p[0] - E.pin[0], p[1] - E.pin[1]))) - R;
  if (near < GAP - 0.03) failures.push(`the end link's shoulder is ${near.toFixed(3)} from the first link's round`);

  // one list of geometry a finish, everything laid in the watch's own frame
  const all = bag(), half = new THREE.Matrix4(), place = new THREE.Matrix4(), m = new THREE.Matrix4();
  halves.forEach((L, h) => {
    half.makeRotationZ(h * Math.PI);
    const take = (build, matrix) => { const out = bag(); build(out); for (const k in out) for (const g of out[k]) all[k].push(g.applyMatrix4(matrix)); };
    take((out) => endLink(E, out), half);
    profs[h].forEach((q, k) => {
      place.makeRotationX(L.heading[k]).setPosition(0, L.pins[k][0], L.pins[k][1]);
      take((out) => link(k, q, !h && k === L.heading.length - 1, out), m.multiplyMatrices(half, place));
    });
  });
  const group = new THREE.Group();
  group.name = 'bracelet';
  let triangles = 0;
  const add = (list, mat, name, casts) => { const g = merge(list), o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = casts; o.receiveShadow = true; group.add(o); triangles += g.index.count / 3; };
  add(all.brushed, M?.brushedAO, 'bracelet brushed', true);
  add(all.polished, M?.linkTop, 'bracelet polished tops and edges', true);
  add(all.dark, shadowSteel(), 'bracelet joint shadow', false);
  Object.assign(summary, { triangles, drawCalls: group.children.length, turn0Deg: turn0s.map(t => +(t / DEG).toFixed(1)), band: bands.map(({ ripple, step, mismatch, seam }) => ({ ripple, step, mismatch, seam })) });
  summary.failures = failures;
  reportLoop(report, 'bracelet', failures);
  return { group };
}
