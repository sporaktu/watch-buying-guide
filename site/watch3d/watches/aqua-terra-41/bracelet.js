// The steel bracelet: seven links on each half and the two end links. band.js solves the loop and holds every size;
// clasp.js takes over at each half's last screw.
//
// A link is one rigid piece of three bars hinged as kit/knuckle.js lays them out: every bar has a full round about a
// screw at one end. Unlike an Oyster's, the other end is all but round too (CAPSULE.lipTop, lipUnder), so a flank is a
// capsule with a flat wrist side and an arched top. The outer bars are brushed along the band and polished on the
// bracelet's sides; the centre bars are polished on top and brushed underneath, as the open-clasp photograph shows.
// The screws have a slotted head at each end, sunk in a countersunk hole in the middle of the round end. Only the links
// that can be taken out have them: the ones nearest the clasp. Those holes and heads are cut, not painted.
//
// Frames: each link is made at its screw, +Y along the band and +Z away from the wrist, and is then laid on the loop. The
// 6 o'clock half is made the same way and turned half round. Everything is merged by finish into five meshes.
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, roundPoly } from '../../kit/geo.js';
import { piece, sideBright, sideHair, strip } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, CAPSULE, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugUnder, underEndTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND, P = B.pitch, R = B.thicknessUp, GAP = B.endGap, DEG = Math.PI / 180;
const LIP_TOP = CAPSULE.lipTop * R, LIP_UNDER = CAPSULE.lipUnder * R;
export const EDGE = 0.06;                   // [R] the crisp edge between a brushed top and the polished flank
const HAIR = 0.09;                   // [E] edges beside the hairline between two rows
const ARCH = 5 * DEG;                // [R] extra bend at each joint: the tops are arched a little more than the loop is (6 fails checkBand)
const FALL = [0.045, 0.15];             // [E] a polished flank falls away this much a mm along and up: a dead flat one mirrors one single tone
const PLAIN = 4;                     // [E] the first links from the case have no screws: 4 or 5 on Fratello's photograph of the smaller size
const HOLE = CAPSULE.screwR, HEAD = 0.8, SLOT = 0.15, SINK = 0.13, DEEP = 0.34;   // [R] hole and head; depths [E]
const END_IN = 16.95;                // the end link runs in to here, under the bezel
const END_FLOOR = 0.14;              // its underside lies this far above the lugs'
const TAB_BLEND = 4.2;               // the centre tab drops to a link's full depth over this length before screw 0
const NOTCH = { x: 7.35, y0: 19.95, y1: 21.55, deep: 1.25 };   // [R] the quick-release bar's slot, seen from behind; depth [E]
const RIM = 0.25, BURY = 0.3;        // dark fillers stop this far inside the flanks, and run this far into the steel

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** Flat triangles [a, b, c, n, grey], each turned to face along n; the attributes the kit's pieces have, for merging. */
export function flat(tris) {
  const g = new THREE.BufferGeometry(), pos = [], nor = [], uv = [], col = [];
  for (const [a, b, c, n, grey = 1] of tris) {
    const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...x);
    if (l < 1e-10) continue;
    const s = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0 ? -1 : 1;
    const along = Math.abs(x[1]) < 0.8 * l, across = Math.abs(x[0]) < 0.8 * l;   // a face square to an axis takes its grain from the other two, or it speckles
    for (const p of s > 0 ? [a, b, c] : [a, c, b]) { pos.push(...p); nor.push(...x.map(q => s * q / l)); uv.push((along ? p[1] : p[2]) / 9, (across ? p[0] : p[2]) / 9); col.push(grey, grey, grey); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  return g;
}

/** The walls of a [y, z] polygon pushed from xa to xb, dark; ends closes both. */
export function prism(poly, xa, xb, ends = false, grey = 0.06) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length], n = [0, b[1] - a[1], a[0] - b[0]];
    t.push([[xa, ...a], [xb, ...a], [xb, ...b], n, grey], [[xa, ...a], [xb, ...b], [xa, ...b], n, grey]);
  });
  if (ends) for (const [x, s] of [[xa, Math.sign(xa - xb)], [xb, Math.sign(xb - xa)]]) for (let i = 1; i < q.length - 1; i++) t.push([[x, ...q[0]], [x, ...q[i]], [x, ...q[i + 1]], [s, 0, 0], grey]);
  return flat(t);
}

/** Grey along a profile: 1 in the open, darker down in the valley at each end { e: its middle, d: the way it faces }. */
export const shades = (poly, ends) => poly.map((p) => ends.reduce((v, { e, d }) => {
  const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
  return Math.min(v, 1 - 0.75 * smooth((a + 0.75) / 0.6) * (1 - smooth((h - 0.45) / 0.8)));
}, 1));

/** A blind hole in a flank: its wall and its dark floor. pts: its rim, [y, z] counter-clockwise; at(p, depth) gives the point. */
export function well(pts, at, s, deep, side, dark) {
  const c = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length], [0, 0]);
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], inw = [0, 2 * c[0] - a[0] - b[0], 2 * c[1] - a[1] - b[1]];
    side.push([at(a), at(b), at(b, deep), inw, 0.4], [at(a), at(b, deep), at(a, deep), inw, 0.4]);
    dark.push([at(c, deep), at(a, deep), at(b, deep), [s, 0, 0], 0.05]);
  });
}

/** A flank: the profile's own outline at x = edge(y), with a countersunk hole and a slotted head if asked, and wells: { y, z, r }. */
function flank(ring, edge, s, screw, out, wells = []) {
  const n = [s, 0, 0], face = [], V = (p) => new THREE.Vector2(p[0], p[1]), at = (p, d = 0) => [edge(p[0]) - s * d, p[0], p[1]];
  const N = 48, circle = (r, a0 = 0) => Array.from({ length: N }, (_, i) => [r * Math.cos(a0 + 2 * Math.PI * i / N), r * Math.sin(a0 + 2 * Math.PI * i / N)]);
  const hole = screw == null ? [] : circle(HOLE), pits = wells.map(w => circle(w.r).map(q => [q[0] + w.y, q[1] + w.z])), cuts = [...(hole.length ? [hole] : []), ...pits], all = [...ring, ...cuts.flat()], tris = [], pit = [];
  for (const t of THREE.ShapeUtils.triangulateShape(ring.map(V), cuts.map(h => h.map(V)))) face.push([...t.map(i => at(all[i])), n, 0.98]);
  if (screw != null) {
    const dark = [], c = Math.cos(screw), q = Math.sin(screw), turn = (u, v) => [u * c - v * q, u * q + v * c];
    for (let i = 0; i < N; i++) {                              // the hole's wall, and its floor round the head
      const a = hole[i], b = hole[(i + 1) % N], inw = [0, -(a[0] + b[0]), -(a[1] + b[1])], k = HEAD / HOLE, sc = (p) => [p[0] * k, p[1] * k];
      tris.push([at(a), at(b), at(b, DEEP), inw, 0.5], [at(a), at(b, DEEP), at(a, DEEP), inw, 0.5]);
      dark.push([at(a, DEEP), at(b, DEEP), at(sc(b), DEEP), n, 0.12], [at(a, DEEP), at(sc(b), DEEP), at(sc(a), DEEP), n, 0.12]);
      const out2 = [0, a[0] + b[0], a[1] + b[1]];
      tris.push([at(sc(a), DEEP), at(sc(b), DEEP), at(sc(b), SINK + 0.04), out2, 0.6], [at(sc(a), DEEP), at(sc(b), SINK + 0.04), at(sc(a), SINK + 0.04), out2, 0.6]);
    }
    const r = HEAD - 0.05, a0 = Math.asin(SLOT / r), M = 22;
    for (const h of [1, -1]) {                                 // the head's two halves, their chamfer and the slot between them
      const arc = Array.from({ length: M + 1 }, (_, i) => { const a = (h > 0 ? 0 : Math.PI) + a0 + (Math.PI - 2 * a0) * i / M; return [Math.cos(a), Math.sin(a)]; });
      for (let i = 0; i < M; i++) {
        const [e, f] = [arc[i], arc[i + 1]], T = (p, k) => turn(p[0] * k, p[1] * k);
        tris.push([at(turn(0, h * SLOT), SINK), at(T(e, r), SINK), at(T(f, r), SINK), n, 1]);
        const m = turn(e[0] + f[0], e[1] + f[1]), nn = [s, m[0] / 2, m[1] / 2];
        tris.push([at(T(e, r), SINK), at(T(f, r), SINK), at(T(f, HEAD), SINK + 0.05), nn, 0.9], [at(T(e, r), SINK), at(T(f, HEAD), SINK + 0.05), at(T(e, HEAD), SINK + 0.05), nn, 0.9]);
      }
      const u = r * Math.cos(a0), wall = turn(0, -h);
      dark.push([at(turn(-u, h * SLOT), SINK), at(turn(u, h * SLOT), SINK), at(turn(u, h * SLOT), DEEP - 0.02), [0, ...wall], 0.4], [at(turn(-u, h * SLOT), SINK), at(turn(u, h * SLOT), DEEP - 0.02), at(turn(-u, h * SLOT), DEEP - 0.02), [0, ...wall], 0.4]);
    }
    const u = HEAD - 0.01, f = DEEP - 0.02;
    dark.push([at(turn(-u, -SLOT), f), at(turn(u, -SLOT), f), at(turn(u, SLOT), f), n, 0.3], [at(turn(-u, -SLOT), f), at(turn(u, SLOT), f), at(turn(-u, SLOT), f), n, 0.3]);
    out.dark.push(flat(dark));
  }
  for (const h of pits) well(h, at, s, 0.6, tris, pit);
  if (pit.length) out.dark.push(flat(pit));
  const g = flat(face), pos = g.attributes.position, nor = g.attributes.normal, v = new THREE.Vector3();
  let y0 = Infinity, y1 = -Infinity;
  for (const q of ring) { y0 = Math.min(y0, q[0]); y1 = Math.max(y1, q[0]); }
  for (let i = 0; i < pos.count; i++) { v.set(s, FALL[0] * (pos.getY(i) - (y0 + y1) / 2), FALL[1] * pos.getZ(i)).normalize(); nor.setXYZ(i, v.x, v.y, v.z); }
  out.side.push(g, ...(tris.length ? [flat(tris)] : []));
}

/**
 * One bar from x0(y) to x1(y). kind: 'centre' (polished top, brushed underneath) or 'outer' (brushed). open: which side (-1, 1)
 * is the bracelet's own flank, 0 for none; screw: the slot's angle, or null for a plain flank. hair: the edge radius on each side.
 */
/**
 * A centre bar's skin in two: the top, and the lips that roll down into the seams. A lip turns through a right angle in
 * half a millimetre, so in the centre links' striped room it showed three or four dark lines like ribs; it mirrors the
 * flanks' room instead, and shows one.
 */
function parted(g, test) {
  const nor = g.attributes.normal, ix = g.index.array, w = ix[1] - ix[0], per = 6 * (w - 1), top = [], rest = [];   // whole rows of the kit's strip
  for (let i = 0; i < ix.length; i += per) {
    const r = ix[i] + (w >> 1);   // the middle of the row: its sides turn away into the seams
    (test((nor.getZ(r) + nor.getZ(r + w)) / 2) ? top : rest).push(...ix.slice(i, i + per));
  }
  const of = (list) => { if (!list.length) return null; const q = g.clone(); q.setIndex(list); return q; };
  return [of(top), of(rest)];
}

export function bar(poly, shade, x0, x1, uRef, kind, open, out, screw = null, { hair = [HAIR, HAIR], wells = [], crown = kind === 'centre' ? 0 : 0.015, keep = null, lip = 0.88 } = {}) {
  const bright = sideBright(EDGE, 0, { n: 4, rings: 1 }), centre = kind === 'centre';
  const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : sideHair(hair[0]), b: open > 0 ? bright : sideHair(hair[1]), crown, nTop: centre ? 5 : 3, hairGrey: 0.5, uRef, satinUnder: centre ? [0, -1] : null });
  if (!centre) out.brushed.push(...(keep ? g.skin.map(q => parted(q, keep)[0]).filter(Boolean) : g.skin));
  else for (const q of g.skin) { const [top, lips] = parted(q, z => z > lip); if (top) out.centre.push(top); if (lips) out.side.push(lips); }
  out.brushed.push(...g.under);
  g.polished.forEach((cap, i) => { if (open !== (i ? 1 : -1)) out.hidden.push(cap); });
  if (!open) return;
  // the flank: the kit's round edge, and a flat face of our own inside it
  const { G } = g, first = G.kinds.findIndex(q => q.fil), lastFil = G.m - 1 - [...G.kinds].reverse().findIndex(q => q.fil);
  const [j0, j1, col] = open < 0 ? [first, first + 3, first] : [lastFil - 3, lastFil, lastFil];
  out.side.push(strip(G, j0, j1, (i, j, x, o) => { o[0] = i / G.n; o[1] = x / 9; }, () => 1));
  const ring = Array.from({ length: G.n }, (_, i) => [G.P[(i * G.m + col) * 3 + 1], G.P[(i * G.m + col) * 3 + 2]]);
  flank(ring, open < 0 ? x0 : x1, open, screw, out, wells);
}

/**
 * The end link's side profiles in the watch's own [y, z]. They follow the line of dims.js's endTop(): s runs along it from
 * screw 0 (+ outward), v is the height over the line the screw hangs on.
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
  let sIn = -4;
  while (pt(sIn, R)[0] > END_IN) sIn -= 0.005;
  const yIn = pt(sIn, R)[0];
  const topIn = (from, out) => { const n = Math.ceil((from - sIn) / 0.4); for (let i = 1; i <= n; i++) out.push(pt(mix(from, sIn, i / n), R)); };
  const run = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(a, b, i / n); return [y, floor(y)]; });

  // the centre tab: round about screw 0, its underside easing from the end link's floor to a link's full depth
  const pin = pt(0, 0), d0 = dir(0), yB = pin[0] - TAB_BLEND, tab = run(yIn, yB, 8).slice(0, -1);
  const p1 = [yB, floor(yB)], p2 = pt(-0.1, -R), d2 = dir(-0.1), ch = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [ch, (floor(yB + 0.05) - floor(yB - 0.05)) * 10 * ch], t2 = [d2[0] * ch, d2[1] * ch];
  for (let i = 0; i < 12; i++) {
    const t = i / 12, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
    tab.push([0, 1].map(c => h[0] * p1[c] + h[1] * t1[c] + h[2] * p2[c] + h[3] * t2[c]));
  }
  const a0 = Math.atan2(d0[1], d0[0]);
  for (let i = 0; i <= 24; i++) { const a = a0 - Math.PI / 2 + Math.PI * i / 24; tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
  topIn(0, tab);

  // the shoulders: they stop a gap short of the first link's rounds; one plain profile, one with the slot for the bar
  const sO = -(R + GAP);
  let vB = 0;
  while (vB > -5 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), end = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 * i / 10; end.push(pt(sO - LIP_TOP + LIP_TOP * Math.cos(a), R - LIP_TOP + LIP_TOP * Math.sin(a))); }
  topIn(sO - LIP_TOP, end);
  const build = (under) => roundPoly([...under.map(p => [...p, 0]), [...corner, 0.3], ...end.map(p => [...p, 0])], 0, 6);
  const roof = floor((NOTCH.y0 + NOTCH.y1) / 2) + NOTCH.deep, last1 = corner[0] - 0.5;
  const cut = [...run(yIn, NOTCH.y0, 6), [NOTCH.y0, roof], [NOTCH.y1, roof], ...run(NOTCH.y1, last1, 2)];

  // dark fillers: a band well inside the shoulder for the two slits beside it, and a tongue across to link 0's round
  const core = [], back = [];
  for (let i = 0; i <= 12; i++) {
    const s = mix(sIn + 0.05, sO - 0.4, i / 12), a = pt(s, R - 0.6), b = [a[0], Math.max(floor(a[0]) + 0.45, a[0] > NOTCH.y0 - 0.3 && a[0] < NOTCH.y1 + 0.3 ? roof + 0.1 : -9)];
    core.push(a[1] > b[1] ? b : a); back.unshift(a);
  }
  const ends = [{ e: pt(sO, 0), d: dir(sO) }];
  return {
    pin, d0, roof,
    tab: { poly: tab, ends: [{ e: [pin[0] + R * d0[0], pin[1] + R * d0[1]], d: d0 }], uRef: [...pt(0, R), 0] },
    shoulder: { poly: build(run(yIn, last1, 12)), ends, uRef: [...pt(sO - LIP_TOP, R), sO - LIP_TOP] },
    slotted: { poly: build(cut), ends, uRef: [...pt(sO - LIP_TOP, R), sO - LIP_TOP] },
    block: [...run(NOTCH.y0, NOTCH.y1, 3), [NOTCH.y1, roof + 0.05], [NOTCH.y0, roof + 0.05]],
    core: [...core, ...back],
    tongue: [pt(sO - 0.4, -0.2), pt(-R + 0.4, -0.2), pt(-R + 0.4, 0.2), pt(sO - 0.4, 0.2)],
  };
}

/** A round bar along X with a collar: the quick-release spring bar in its slot. */
function springBar(x0, x1, y, z, s) {
  const N = 20, t = [], tube = (a, b, r, grey) => {
    for (let i = 0; i < N; i++) {
      const p = (k) => [y + r * Math.cos(2 * Math.PI * k / N), z + r * Math.sin(2 * Math.PI * k / N)], u = p(i), v = p(i + 1), n = [0, (u[0] + v[0]) / 2 - y, (u[1] + v[1]) / 2 - z];
      t.push([[a, ...u], [b, ...u], [b, ...v], n, grey], [[a, ...u], [b, ...v], [a, ...v], n, grey]);
      for (const [x, d] of [[a, a - b], [b, b - a]]) t.push([[x, y, z], [x, ...u], [x, ...v], [d, 0, 0], grey * 0.8]);
    }
  };
  tube(x0, x1, 0.42, 0.9);
  tube(mix(x0, x1, 0.3), mix(x0, x1, 0.42), 0.62, 1); tube(mix(x0, x1, 0.62), mix(x0, x1, 0.72), 0.62, 1);
  void s;
  return flat(t);
}

function endLink(E, out) {
  const rows = rowsAt(B.widthLug);
  bar(E.tab.poly, shades(E.tab.poly, E.tab.ends), () => rows[1].x0, () => rows[1].x1, E.tab.uRef, 'centre', 0, out, null, { lip: 0.6 });   // its top itself falls away to 0.64
  for (const s of [-1, 1]) {
    const r = rows[s < 0 ? 0 : 2], q = E.slotted;
    bar(q.poly, shades(q.poly, q.ends), () => r.x0, () => r.x1, q.uRef, 'outer', 0, out);
    // the slot only runs in from the lug: the inner part of the shoulder is filled level with its underside
    const inner = s * rows[2].x0, t = [], k = E.block;
    for (let i = 0; i < 3; i++) t.push([[inner, ...k[i]], [s * NOTCH.x, ...k[i]], [s * NOTCH.x, ...k[i + 1]], [0, 0, -1]], [[inner, ...k[i]], [s * NOTCH.x, ...k[i + 1]], [inner, ...k[i + 1]], [0, 0, -1]]);
    for (let i = 1; i < k.length - 1; i++) t.push([[s * NOTCH.x, ...k[0]], [s * NOTCH.x, ...k[i]], [s * NOTCH.x, ...k[i + 1]], [s, 0, 0], 0.45]);
    out.brushed.push(flat(t));
    out.side.push(springBar(s * (NOTCH.x - 0.05), s * (D.lugGap / 2 + 0.1), (NOTCH.y0 + NOTCH.y1) / 2, E.roof - 0.62, s));
    const a = s * rows[1].x1, b = s * rows[2].x0, c = s * rows[2].x1;
    out.dark.push(prism(E.core, a - s * BURY, b + s * BURY), prism(E.core, c - s * BURY, s * (D.lugGap / 2 + BURY)), prism(E.tongue, a - s * BURY, s * (bandWidth(0) / 2 - RIM), true));
  }
}

const OUTER_ENDS = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }];
const CENTRE_ENDS = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];

function link(k, q, screws, out) {
  const s0 = k * P, at = (y) => rowsAt(bandWidth(s0 + y)), uRef = [P / 2, q.top(P / 2), s0 + P / 2];
  const shO = shades(q.outer, OUTER_ENDS), shC = shades(q.centre, CENTRE_ENDS);
  for (const i of [0, 1, 2]) bar(i === 1 ? q.centre : q.outer, i === 1 ? shC : shO, (y) => at(y)[i].x0, (y) => at(y)[i].x1, uRef, i === 1 ? 'centre' : 'outer', i - 1, out, screws ? 0.6 + 1.9 * k + i : null);
  // Fillers. A joint's gap is centred on the screw whatever its turn, so they are fixed shapes: a disc about the screw
  // between the rows, a web along the link between them, and a tongue across each end gap into the next round.
  const yo = P - R - GAP, yc = R + GAP, h = 0.2, lo = [], hi = [], circle = Array.from({ length: 24 }, (_, i) => [(R - 0.2) * Math.cos(Math.PI * i / 12), (R - 0.2) * Math.sin(Math.PI * i / 12)]);
  for (let i = 0; i <= 8; i++) {
    const y = mix(yc + 0.15, yo - 0.15, i / 8), inb = 0.45 + 0.9 * (1 - smooth(Math.min(y - yc, yo - y) / 1.1));
    lo.push([y, q.under(y) + inb]); hi.unshift([y, q.top(y) - inb]);
  }
  const tongue = (a, b) => [[a, -h], [b, -h], [b, h], [a, h]], r0 = at(0), rm = at(P / 2), re = at(yo);
  for (const s of [-1, 1]) {
    out.dark.push(prism(circle, s * (r0[1].x1 - BURY), s * (r0[2].x0 + BURY)), prism([...lo, ...hi], s * (rm[1].x1 - BURY), s * (rm[2].x0 + BURY)));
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
  const profs = halves.map((L, h) => linkBends(L, turn0s[h]).map(b => knuckleLink({ pitch: P, r: R, gap: GAP, bendA: b.bendA + ARCH, bendB: b.bendB + ARCH, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.55, nArc: 18, nLip: 8 })));
  const bands = halves.map((L, h) => checkBand(L, {
    outer: [E.shoulder.poly, ...profs[h].map((q, k) => placeLink(L, k, q.outer))],
    centre: [E.tab.poly, ...profs[h].map((q, k) => placeLink(L, k, q.centre))],
    thickness: 2 * R, turn0: turn0s[h], from: 0, to: L.pins.length - 1.2,
  }));
  bands.forEach((b, h) => failures.push(...b.failures.map(f => `${h ? 6 : 12} o'clock half: ${f}`)));
  if (Math.hypot(E.pin[0] - halves[0].pins[0][0], E.pin[1] - halves[0].pins[0][1]) > 0.002) failures.push('the end link does not hold screw 0 where the loop starts');
  const near = Math.min(...E.shoulder.poly.map(p => Math.hypot(p[0] - E.pin[0], p[1] - E.pin[1]))) - R;
  if (near < GAP - 0.03) failures.push(`the end link's shoulder is ${near.toFixed(3)} from the first link's round`);

  // one list of geometry a finish, everything laid in the watch's own frame
  const all = { brushed: [], centre: [], side: [], hidden: [], dark: [] }, m = new THREE.Matrix4(), half = new THREE.Matrix4(), place = new THREE.Matrix4();
  halves.forEach((L, h) => {
    half.makeRotationZ(h * Math.PI);
    const take = (build, matrix) => { const out = { brushed: [], centre: [], side: [], hidden: [], dark: [] }; build(out); for (const k in out) for (const g of out[k]) all[k].push(g.applyMatrix4(matrix)); };
    take((out) => endLink(E, out), half);
    profs[h].forEach((q, k) => {
      place.makeRotationX(L.heading[k]).setPosition(0, L.pins[k][0], L.pins[k][1]);
      take((out) => link(k, q, k >= PLAIN, out), m.multiplyMatrices(half, place));
    });
  });
  const group = new THREE.Group();
  group.name = 'bracelet';
  const shadow = shadowSteel();
  let triangles = 0;
  const add = (list, mat, name, casts) => { const g = merge(list), o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = casts; o.receiveShadow = true; group.add(o); triangles += g.index.count / 3; };
  add(all.brushed, M?.brushedAO, 'bracelet outer links', true);
  add(all.centre, M?.centreAO, 'bracelet centre links', true);
  add(all.side, M?.sideAO, 'bracelet flanks and screws', false);
  add([...all.hidden, ...all.dark], shadow, 'bracelet joint shadow', false);
  Object.assign(summary, { triangles, drawCalls: group.children.length, turn0Deg: turn0s.map(t => +(t / DEG).toFixed(1)), band: bands.map(({ ripple, step, mismatch, seam }) => ({ ripple, step, mismatch, seam })) });
  reportLoop(report, 'bracelet', failures);
  return { group };
}
