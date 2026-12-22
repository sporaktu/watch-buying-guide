// The Metric's bracelet: 11 links a side, laid out by band.js, and the T-shaped bar that holds the first pin between the
// lugs. A link is one plate across the whole width: a vertically brushed, arched top; down each side a flat polished facet,
// lens shaped because the arch rises through its plane; a flat brushed side. Underneath, the plate's two outer thirds and,
// in a channel between them, the tongue of the link before, so three rows show there, laid like bricks.
//
// Every link has the same number of corners whatever its width, and no two links share one: the wrist view (kit/wrist.js)
// tells links apart by that and copies one. Runs in node without materials (the loop check does), so nothing is painted.
import * as THREE from '../../vendor/three.module.js';
import { BAND, DEG, solveBand, plateProfile, tongueProfile, widthAt, archAt, place } from './band.js';
import { D } from './dims.js';
import { BRUSH_TILE, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';

export const BRACELET = { ...BAND };

const EDGE = 0.1, LINE = 0.06;                 // [E] the broken edge round a side face; and beside the hairlines between the rows
const PIN = { r: 0.4, ring: 0.55 };            // [R] a pin's end and the dark line round it
const PLAIN = [1, 2, 3, 4];                    // [R] links 2 to 5 show no pin on any picture; the first and the removable ones do
const LOOSE = 5;                               // [R] links 6 to 11 come out: each has an arrow on its wrist side
const ARROW = { long: 2.4, head: 0.95, wide: 0.8, shaft: 0.26 };             // [R] on site-03
const BAR = { heading: -20 * DEG, back: 0.2, side: 0.2, block: 4.3, lip: 0.55, end: 20.5 };   // [E] the T bar: its tilt, its play in the slot, where the spring bars show
const REACH = BAND.reach;
const NIGH = [0.35, 0.03, 0.06];               // [R] how light the metal is down that gap: the plate's end at its top and at the pin's height, the tongue

// ---- small surfaces, each turned to face the way its normals say
/** A strip between two rows of points. */
function strip(A, B, NA, NB, UA, UB) {
  const n = A.length, pos = [], nor = [], uv = [], ix = [];
  for (let i = 0; i < n; i++) { pos.push(...A[i], ...B[i]); nor.push(...NA[i], ...NB[i]); uv.push(...UA[i], ...UB[i]); }
  for (let i = 0; i < n - 1; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  return facing(pos, nor, uv, ix);
}
/** A flat face with one normal; P its corners in space, flat the same corners in its own plane, in mm along and across the grain. */
function face(P, normal, flat) {
  const l = Math.hypot(...normal), ix = THREE.ShapeUtils.triangulateShape(flat.map(p => new THREE.Vector2(p[0], p[1])), []).flat();
  return facing(P.flat(), P.flatMap(() => normal.map(v => v / l)), flat.flatMap(p => [p[0] / BRUSH_TILE, p[1] / BRUSH_TILE]), ix);
}
/** A flat face between two chains of corners [y, z] that both run the same way along y; at(q) puts one in space, flat(q) in mm along and across the grain. */
function between(A, B, at, normal, flat) {
  const l = Math.hypot(...normal), all = [...A, ...B], n = A.length, ix = [];
  for (let i = 0, j = 0; i < n - 1 || j < B.length - 1;) {
    const up = j === B.length - 1 || (i < n - 1 && A[i + 1][0] <= B[j + 1][0]);
    ix.push(i, n + j, up ? i + 1 : n + j + 1); if (up) i++; else j++;
  }
  return facing(all.flatMap(at), all.flatMap(() => normal.map(v => v / l)), all.flatMap(q => flat(q).map(v => v / BRUSH_TILE)), ix);
}
function facing(pos, nor, uv, ix) {
  let sum = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]);
    sum += (u[1] * v[2] - u[2] * v[1]) * nor[a] + (u[2] * v[0] - u[0] * v[2]) * nor[a + 1] + (u[0] * v[1] - u[1] * v[0]) * nor[a + 2];
  }
  if (sum < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}
/** Vertex colours: how much of its light a corner keeps. */
function shade(g, light) {
  const p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const v = light(p.getX(i), p.getY(i), p.getZ(i)); c.push(v, v, v); }
  return g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
}
/** A closed profile's points, normals and lengths along it, counted from its point `zero`. */
function outline(P, zero = 0) {
  if (polyArea(P) < 0) P = P.slice().reverse();
  const N = polyNormals(P), len = [0];
  for (let i = 1; i <= P.length; i++) len.push(len[i - 1] + Math.hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1]));
  return { P, N, len: len.map(l => l - len[zero]), n: P.length };
}
const run = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** The stretch `list` of a profile swept from x = xa(p) to xb(p). s: how far along the band the profile stands, for the grain. */
function skin(O, list, xa, xb, s) {
  const at = (x) => list.map(i => { const p = O.P[i % O.n]; return [x(p), p[0], p[1]]; }), A = at(xa), B = at(xb), N = list.map(i => [0, ...O.N[i % O.n]]);
  const uv = (Q) => Q.map((q, k) => [(s - O.len[list[k]]) / BRUSH_TILE, q[0] / BRUSH_TILE]);
  return strip(A, B, N, N, uv(A), uv(B));
}
/** The broken edge along `list`, from the skin's end at x = xs(p) to the side face at xf(y), `e` further in; and that face's corners. */
function edge(O, list, xs, xf, e, side, s) {
  const A = [], B = [], NA = [], NB = [], UA = [], UB = [], flat = [];
  for (const i of list) {
    const p = O.P[i % O.n], n = O.N[i % O.n], q = [p[0] - n[0] * e, p[1] - n[1] * e], u = (s - O.len[i]) / BRUSH_TILE;
    A.push([xs(p), ...p]); B.push([xf(q[0]), ...q]); flat.push(q); UA.push([u, 0]); UB.push([u, e * 1.4 / BRUSH_TILE]);
    const tilt = (k) => { const l = Math.hypot(k, 1); return [side * k / l, n[0] / l, n[1] / l]; };
    NA.push(tilt(0.35)); NB.push(tilt(2.4));
  }
  return { g: strip(A, B, NA, NB, UA, UB), flat };
}

/** One link in its own frame (x across, y along from its pin, z out), added to the lists of `out` by finish. s: how far along the band its pin is. */
function link(out, k, o) {
  const s = k * o.pitch, first = k === 0, a = -o.near - (first ? REACH : 0), b = o.far, w0 = widthAt(s + a, o) / 2, w1 = widthAt(s + b, o) / 2, lean = (w1 - w0) / (b - a);
  if (first) o = { ...o, near: -a };
  const half = (y) => w0 + lean * (y - a), C = o.tongue / 2 + o.tongueGap, roof = o.tongueTop + 0.06, n = 8, nTop = 24;
  // The facet's plane: level where it meets the side, `in` for `down` above that. The crown is the arch's highest point.
  let crown = 0; for (let i = 0; i <= 60; i++) crown = Math.max(crown, archAt(a + (b - a) * i / 60, o));
  const [fin, down] = o.facet, foot = crown - down, meet = foot + 0.05;   // meet: where the end's upright edge turns into the facet
  // only the first plate's upper end reaches out: below, it must clear the lug's round foot
  const raw = plateProfile(o, { n, nTop }).map(([y, z]) => (first && y < 0 ? [y + REACH * Math.max(0, Math.min(1, (0.7 - z) / 1.3)), z] : [y, z])), low = 2 * n + 2, foots = 12;                      // its first `low` points are the wrist side with its two rounds
  // Along the straight wrist side a row of corners, on that line: on the wrist the side face then bends in upright strips, not in long fans.
  const lowO = low + foots; raw.splice(n + 1, 0, ...Array.from({ length: foots }, (_, i) => [0, 1].map(c => raw[n][c] + (raw[n + 1][c] - raw[n][c]) * (i + 1) / (foots + 1))));
  const O = outline([...raw.slice(0, lowO), [b, foot], [b, meet], ...raw.slice(lowO), [a, meet], [a, foot]], lowO + 2), last = O.n - 1;
  const mid = outline(plateProfile(o, { low: roof, rNear: 0.1, rFar: 0.1, n, nTop }), low), under = run(0, lowO - 1), over = first ? run(lowO - 1, last) : [...run(lowO - 1, last), O.n];
  const inset = (p) => Math.max(EDGE, fin * (p[1] - foot) / down);
  for (const side of [-1, 1]) {
    const xo = (p) => side * (half(p[0]) - inset(p)), xi = (p) => side * (p[1] < roof ? C + LINE : C), flank = (y) => side * half(y);
    out.satin.push(skin(O, under, xi, xo, s));
    out.brushed.push(skin(O, over, xi, xo, s));
    // the side face and the broken edge round it, satin: a polished line this thin breaks up into dots from afar
    const rim = [last, ...run(O.n, O.n + lowO)].map(i => i % O.n === last ? last : i % O.n), E = edge(O, rim, xo, flank, EDGE, side, s);
    out.satin.push(E.g);
    // The facet: flat across; along it the normal leans a little with the arch, as a buffed face does.
    const top = run(lowO, last), A = top.map(i => [xo(O.P[i]), ...O.P[i]]), F = top.map(i => { const y = Math.min(b - EDGE, Math.max(a + EDGE, O.P[i][0])); return [flank(y), y, foot]; });
    const N = F.map(([, y]) => { const slope = (archAt(y + 0.05, o) - archAt(y - 0.05, o)) / 0.1, v = [side * down, -0.6 * slope, fin], l = Math.hypot(...v); return v.map(c => c / l); }), U = (Q) => Q.map(q => [q[1] / BRUSH_TILE, q[2] / BRUSH_TILE]);
    out.polished.push(strip(A, F, N, N, U(A), U(F)));
    // the side face, with a corner wherever the facet has one: on the wrist every corner is bent by itself, and a straight edge would part from it
    out.brushed.push(between(F.map(q => [q[1], q[2]]).reverse(), E.flat, q => [flank(q[0]), ...q], [side, -lean, 0], q => [q[0] + s, q[1]]));
    // the channel's wall
    const I = edge(O, under, xi, () => side * C, LINE, -side, s);
    out.satin.push(I.g);
    out.dark.push(face([...I.flat, [b - LINE, roof], [a + LINE, roof]].map(q => [side * C, ...q]), [-side, 0, 0], [...I.flat, [b - LINE, roof], [a + LINE, roof]]));
    if (!PLAIN.includes(k)) pin(out, side, half(0), lean, k >= LOOSE && side < 0);
  }
  out.brushed.push(skin(mid, first ? run(low - 1, mid.n - 1) : [...run(low - 1, mid.n - 1), mid.n], () => -C, () => C, s));
  if (first) {
    // its end towards the case, darker the deeper it lies in the gap
    const [p, q] = [O.P[last], O.P[0]], down = (z0, z1) => Array.from({ length: 7 }, (_, i) => { const z = z0 + (z1 - z0) * i / 6; return [p[0] + (q[0] - p[0]) * (p[1] - z) / (p[1] - q[1]), z]; });
    for (const [x0, x1, z0, z1] of [[-half(a) + EDGE, -C, foot, q[1]], [C, half(a) - EDGE, foot, q[1]], [-C, C, mid.P[mid.n - 1][1], roof]]) {
      const L = down(z0, z1), N = L.map(() => [0, -1, 0.2]), U = (x) => L.map(([, z]) => [z / BRUSH_TILE, x / BRUSH_TILE]);
      out.shaded.push(shade(strip(L.map(v => [x0, ...v]), L.map(v => [x1, ...v]), N, N, U(x0), U(x1)), (x, y, z) => NIGH[1] + (NIGH[0] - NIGH[1]) * Math.max(0, Math.min(1, z / 0.7))));
    }
  }
  out.dark.push(skin(mid, run(0, low - 1), () => -C, () => C, s));
  tongue(out, outline(tongueProfile(o, n)), o.tongue / 2, s);
  if (k >= LOOSE) arrow(out, (C + half(1.8)) / 2, 1.8, -o.thicknessDown);
}
/** A satin bar of one profile all across, from x0 to w. Its long edges are broken, but where flush(y, x) says it lies against the next bar of the same piece. */
function tongue(out, O, w, s, x0 = -w, flush = () => false) {
  const all = run(0, O.n), mid = (x0 + w) / 2, end = (x) => (p) => flush(p[0], x) ? x : x - Math.sign(x - mid) * LINE;
  out.satin.push(skin(O, all, end(x0), end(w), s));
  for (const x of [x0, w]) {
    const side = Math.sign(x - mid), E = edge(O, all, end(x), () => x, LINE, side, s);
    out.satin.push(E.g, face(E.flat.slice(0, -1).map(q => [x, ...q]), [side, 0, 0], E.flat.slice(0, -1)));
  }
}
/** A pin's end on a side face; `slot`: the end with the screwdriver's slot (the maker's renders show it on one side only). */
function pin(out, side, half, lean, slot) {
  const l = Math.hypot(1, lean), nx = [side / l, -lean / l, 0], t = [side * lean / l, 1 / l, 0], n = 24;
  const at = (r, i, h) => { const q = i / n * 2 * Math.PI, c = r * Math.cos(q); return [side * half + t[0] * c + nx[0] * h, t[1] * c + nx[1] * h, r * Math.sin(q)]; };
  const ring = (r0, h0, r1, h1, tilt) => { const A = [], B = [], N = [], U = []; for (let i = 0; i <= n; i++) { const q = i / n * 2 * Math.PI, c = Math.cos(q) * tilt, m = Math.hypot(1, tilt); A.push(at(r0, i, h0)); B.push(at(r1, i, h1)); N.push([(nx[0] + t[0] * c) / m, (nx[1] + t[1] * c) / m, Math.sin(q) * tilt / m]); U.push([r0 * Math.cos(q) / 9, r0 * Math.sin(q) / 9]); } return strip(A, B, N, N, U, U.map(v => [v[0] * 1.2, v[1] * 1.2])); };
  out.dark.push(ring(PIN.r - 0.06, 0.02, PIN.ring, 0.02, 0));
  out.polished.push(ring(0.001, 0.06, PIN.r - 0.08, 0.055, 0.1), ring(PIN.r - 0.08, 0.055, PIN.r, 0.022, 0.7));
  if (slot) { const c = 0.8, w = 0.075, e = PIN.r - 0.03, Q = [[-e, -w], [e, -w], [e, w], [-e, w]].map(([u, v]) => [u * c - v * 0.6, u * 0.6 + v * c]); out.dark.push(face(Q.map(([u, v]) => [side * half + t[0] * u + nx[0] * 0.08, t[1] * u + nx[1] * 0.08, v]), nx, Q)); }
}
/** The arrow on the wrist side of a removable link: across the band, from the edge inwards, the way its pin is driven out. */
function arrow(out, x, y, z) {
  const { long, head, wide, shaft } = ARROW, L = long / 2, shape = (d) => [[L - d, -shaft / 2 + d], [L - d, shaft / 2 - d], [-L + head - d, shaft / 2 - d], [-L + head - d, wide / 2 - 1.6 * d], [-L + 2.4 * d, 0], [-L + head - d, -wide / 2 + 1.6 * d], [-L + head - d, -shaft / 2 + d]];
  for (const [f, d, h] of [['dark', 0, 0.02], ['blasted', 0.055, 0.04]]) { const P = shape(d); out[f].push(face(P.map(p => [x + p[0], y + p[1], z - h]), [0, 0, -1], P.map(p => [p[1], p[0]]))); }
}
/** Something dark in a gap: a four-cornered bar [y, z], across from -w to w. Its ends lie inside the steel on both sides. */
function filler(P, w) {
  const m = P.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), list = [];
  P.forEach((p, i) => { const q = P[(i + 1) % 4], n = [q[1] - p[1], p[0] - q[0]], f = n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1]) > 0 ? 1 : -1, l = Math.hypot(...n); list.push(face([[-w, ...p], [w, ...p], [w, ...q], [-w, ...q]], [0, f * n[0], f * n[1]], [[0, -w], [0, w], [l, w], [l, -w]])); });
  for (const x of [-w, w]) list.push(face(P.map(p => [x, ...p]), [x, 0, 0], P));
  return merge(list);
}
/** The bar between the lugs, in the frame of its own tongue about pin 0 (y away from the case). It fills the slot from the band's side and leaves room for the spring bars. */
function lugBar(out, o) {
  const c = Math.cos(BAR.heading), sn = Math.sin(BAR.heading), back = (D.slotY + BAR.back - o.pin0[0]) / c, end = (BAR.end - o.pin0[0]) / c;   // along the bar
  const low = -o.thicknessDown, top = o.tongueTop, q = 0.15, r = o.cornerFar, far = o.tongueFar - o.pitch, H = Math.PI / 2;
  const root = end - q + 0.002, round = (y, z, R, a0) => Array.from({ length: 7 }, (_, i) => [y + R * Math.cos(a0 + H * i / 6), z + R * Math.sin(a0 + H * i / 6)]);
  const box = (y0, y1) => outline([...round(y0 + q, low + q, q, 2 * H), ...round(y1 - q, low + q, q, 3 * H), ...round(y1 - q, top - q, q, 0), ...round(y0 + q, top - q, q, H)]);
  tongue(out, outline([...round(back + q, low + q, q, 2 * H), [root - 0.004, low], [root, low], ...round(far - r, low + r, r, 3 * H), ...round(far - 0.3, top - 0.3, 0.3, 0), [root, top], [root - 0.004, top], ...round(back + q, top - q, q, H)]), o.tongue / 2, 0, undefined, (y) => y < end - q);
  for (const side of [-1, 1]) for (const [x0, x1, y0] of [[o.tongue / 2 + 0.004, BAR.block, back], [BAR.block + 0.004, D.slotX - BAR.side, end - BAR.lip]]) tongue(out, box(y0, end), side > 0 ? x1 : -x0, 0, side > 0 ? x0 : -x1, (y, x) => Math.abs(x) < BAR.block - 0.1 || (Math.abs(Math.abs(x) - BAR.block) < 0.01 && y > end - BAR.lip));
  out.shaded.push(...out.satin.splice(0).map(g => shade(g, (x, y, z) => (z > 0 ? NIGH[2] : 1))));   // its upper side is seen only down the gap
  return new THREE.Matrix4().makeTranslation(0, o.pin0[0], o.pin0[1]).multiply(new THREE.Matrix4().makeRotationX(Math.atan2(sn, c)));
}

/** One geometry of a link's surfaces of one finish, its loose pieces tied together by triangles without area: nothing of them is drawn.
 *  The wrist view puts links on and takes them out by where the middle of each piece lies, in steps of one link. A tongue on its own lies
 *  half a link from its plate, just where one step ends and the next begins, so that a copied link came without its plate. */
function tie(list) {
  const g = merge(list), p = g.attributes.position, n = p.count, up = Array.from({ length: n }, (_, i) => i), at = new Map(), ix = Array.from(g.index.array);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join(); if (at.has(k)) up[i] = at.get(k); else at.set(k, i); }
  for (let i = 0; i < ix.length; i += 3) { up[root(ix[i])] = root(ix[i + 1]); up[root(ix[i + 2])] = root(ix[i + 1]); }
  const roots = [...new Set(up.map((_, i) => root(i)))];
  for (let i = 1; i < roots.length; i++) ix.push(roots[0], roots[0], roots[i]);
  g.setIndex(ix); return g;
}

export { strip, face, facing, shade, filler, pin };    // clasp.js draws with them too

export function buildBracelet({ F, report }) {
  const o = BRACELET, group = new THREE.Group(), f = F || {};
  let B;
  try { B = solveBand(o); } catch (err) { B = { failures: [err.message], summary: { failures: [err.message], pin0: [...o.pin0] } }; }
  if (report) { report.bracelet = B.summary; (report.warnings || (report.warnings = [])).push(...B.failures.map(t => `bracelet: ${t}`)); }
  if (!B.up) return { group };
  const empty = () => ({ brushed: [], satin: [], shaded: [], polished: [], dark: [], blasted: [] }), all = empty(), turn = new THREE.Matrix4().makeRotationZ(Math.PI);
  for (const [H, down] of [[B.up, false], [B.down, true]]) {
    // `put` adds what a piece made to the lot, moved to its place; the 6 o'clock half is the same half turned about z
    const put = (make, m) => { const out = empty(), at = make(out) || m; for (const k in out) for (const g of out[k]) { g.applyMatrix4(at); if (down) g.applyMatrix4(turn); all[k].push(g); } };
    put((out) => lugBar(out, o));
    put((out) => {
      tongue(out, outline(roundPoly(D.sill, 0.06, 5)), D.slotX - 0.12, 0);
      out.shaded.push(...out.satin.splice(0).map(g => shade(g, (x, y, z) => 1 - 0.4 * Math.max(0, Math.min(1, (z - 1.7) / 0.75)))));   // darker under the roof
    }, new THREE.Matrix4());
    // in every joint a dark bar from inside the one plate to inside the next, at the angle this joint stands at
    const still = new THREE.Matrix4(), seam = (k) => {
      const P = place([[o.far - 0.3, archAt(o.far, o) - 0.42], [o.far - 0.3, -0.7]], H.pins[k - 1], H.heading[k - 1]), Q = place([[-o.near + 0.3, -0.7], [-o.near + 0.3, archAt(-o.near, o) - 0.3]], H.pins[k], H.heading[k]);
      return filler([...P, ...Q], widthAt(k * o.pitch - o.near, o) / 2 - 0.3);
    };
    for (let k = 0; k < H.n; k++) put((out) => {
      link(out, k, o);
      const at = new THREE.Matrix4().makeTranslation(0, ...H.pins[k]).multiply(new THREE.Matrix4().makeRotationX(H.heading[k]));
      for (const f in out) for (const g of out[f]) g.applyMatrix4(at);
      if (k + 1 < H.n) out.dark.push(seam(k + 1));                    // the bar behind a link's far joint goes where the link goes
      for (const f in out) if (out[f].length) out[f] = [tie(out[f])];
    }, still);
    // and one between the lug tips and the first link
    const [p, q] = place([[-0.75, -0.6], [-0.75, 0]], H.pins[0], H.heading[0]);
    put((out) => { out.shaded.push(shade(filler([[D.tipY - 0.25, 1.3], [D.tipY - 0.25, 1], p, q], D.tipX - 0.5), () => NIGH[1])); }, still);
  }
  let tris = 0;
  for (const k in all) {
    const g = merge(all[k]);
    if (!g) { if (report) report.warnings.push(`bracelet: the ${k} surfaces could not be joined`); continue; }
    const mesh = new THREE.Mesh(g, k === 'shaded' ? f.brushedAO : f[k]);
    mesh.name = `bracelet ${k}`; mesh.castShadow = mesh.receiveShadow = k !== 'dark' && k !== 'shaded';   // down a seam no light falls that a shadow could show in
    tris += g.index.count / 3;
    group.add(mesh);
  }
  if (report) report.bracelet.triangles = tris;
  return { group };
}
