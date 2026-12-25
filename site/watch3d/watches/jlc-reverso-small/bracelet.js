// The five-row steel bracelet, all polished: rows laid like bricks, every link a slim bean seen from the side, bent a little to the wrist, with a
// fine rolled edge round its flat side. Two dresses, as on the maker's fronts: on the hand-wound watch (Q2608142) the links' corners are cut away in
// crisp flat facets; on the quartz one (Q2618141) they are softer cushions, their corners rolled down.
// The layout (which piece carries which rows, the pins, the loop, the taper) is links.js. clasp.js carries the links on across the clasp with
// linkGeo below. The kit's bracelets (kit/jubilee.js, kit/knuckle.js) are other shapes: no picture of theirs fits these bricks.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { D } from './dims.js';
import { solveBracelet, rowsAt, rowsOf, BRACELET } from './links.js';
export { BRACELET };

const DEG = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const UP = BRACELET.thicknessUp, DOWN = BRACELET.thicknessDown, P = BRACELET.pitch, GAP = BRACELET.endGap;
const ROLL = 0.17;           // [R] side: the bright line round a link's flat side
const ROUND = [1.02, 1.12];  // [R] side: a link's ends are nearly full rounds; their radii at the outer and at the wrist side
// [R] front, enlarged 60 px a mm. cut: how far from the link's middle the corner cuts begin (of 3.69); keep: how much of the half width is left whole at
// the very end; slope: how steeply a cut falls; dome: the fall across the link; soft: the cut leaves the top without an edge
const DRESS = { manual: { cut: 1.3, keep: 0.48, slope: 0.95, dome: 0.1, soft: false }, quartz: { cut: 2.0, keep: 0.6, slope: 1.25, dome: 0.24, soft: true } };

/** A link's side outline, closed, from u0 to u1: [[u, v, nu, nv, c]], c the height of its middle line there. bow: how much its middle line is bent
 *  over a whole link; that line passes through both pins, at u = 0 and u = P. square: the end at u0 is cut off straight (hidden in the lug). */
export function outline(u0, u1, bow, square = false) {
  const half = P - GAP / 2, mid = (u) => bow * ((P / 2) ** 2 - (u - P / 2) ** 2) / half ** 2, out = [], [ro, ri] = ROUND, r0 = square ? 0.1 : ro, r3 = square ? 0.1 : ri;
  const put = (u, v, nu, nv) => out.push([u, v + mid(u), nu, nv, mid(u)]);
  const arc = (cu, cv, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n) * DEG; put(cu + r * Math.cos(a), cv + r * Math.sin(a), Math.cos(a), Math.sin(a)); } };
  arc(u0 + r0, UP - r0, r0, 180, 90, 7);
  for (let i = 1; i < 11; i++) put(mix(u0 + r0, u1 - ro, i / 11), UP, 0, 1);
  arc(u1 - ro, UP - ro, ro, 90, 0, 7);
  arc(u1 - ri, -DOWN + ri, ri, 0, -90, 6);
  for (let i = 1; i < 6; i++) put(mix(u1 - ri, u0 + r3, i / 6), -DOWN, 0, -1);
  arc(u0 + r3, -DOWN + r3, r3, -90, -180, 6);
  return out;
}

/** One link as flat arrays in its own axes (x across, u along, v out): made by `side(u)` -> [x0, x1]. edge: which of its long sides is on the bracelet's
 *  own edge ('l', 'r' or ''). at(x, u, v) puts a point in its place; turn(nx, nu, nv) turns a normal. */
export function linkGeo({ profile, side, dress, edge = '', at }) {
  const o = DRESS[dress], n = profile.length, uMid = P / 2, uEnd = P - GAP / 2, parts = [];
  const top = (j) => clamp((profile[j][1] - profile[j][4]) / UP);                // 0 at the middle line and below it, 1 on the top
  const whole = (j, weak) => { const far = Math.max(0, Math.abs(profile[j][0] - uMid) - o.cut) / (uEnd - o.cut); return mix(0.8, 1 - (1 - o.keep) * weak * clamp(far) ** 1.25 - 0.06, ease(top(j) * 3)); };
  // a point at `s` of the half width (0 middle, 1 edge) on side k, `inset` in from the outline
  const point = (k, s, j, inset, out, weak) => {
    const [u, v, nu, nv, c] = profile[j], [x0, x1] = side(u), w = (x1 - x0) / 2, t = top(j), b = whole(j, weak);
    let fall = o.dome * s * s;
    const past = Math.max(0, s - b);
    if (past > 0) fall += o.soft ? o.slope * w * past * past / Math.max(0.05, 1 - b) : o.slope * w * past;
    const keep = 1 - Math.min(0.86, fall / UP) * (t > 0 ? 1 : 0);
    at((x0 + x1) / 2 + k * w * s, u - nu * inset, c + (v - c) * keep - nv * inset, out);
  };
  // how much of the room a place sees: little down between two links and between two rows
  const shade = (j, s, k) => { const [u, v, , , c] = profile[j], h = (v - c) / UP, deep = u < 0.2 - P / 2 + 0.9 || u > 1.5 * P - 1.1 ? mix(0.16, 1, ease((h + 0.15) / 0.75)) : 1, wall = s > 0.985 && !(k > 0 ? edge === 'r' : edge === 'l') ? 0.3 : 1; return deep * wall; };
  const add = (ni, pos, tone, flip) => parts.push(gridGeo(ni, n, pos, null, { closedJ: true, flip, color: (i, j, out) => { const v = tone(i, j); out[0] = out[1] = out[2] = v; } }));
  const weakOf = (k) => ((k > 0 ? edge === 'r' : edge === 'l') ? 0.45 : 1);
  if (o.soft) {
    // one skin from side to side
    const S = [-1, -0.94, -0.86, -0.74, -0.6, -0.4, -0.15, 0.15, 0.4, 0.6, 0.74, 0.86, 0.94, 1], w0 = 0.06;
    const col = (i) => { const s = S[i], k = s < 0 ? -1 : 1; return [k, Math.abs(s) * (1 - w0)]; };
    add(S.length + 6, (i, j, out) => rolled(i, j, out, S, col), (i, j) => { const q = Math.min(S.length - 1, Math.max(0, i - 3)), [k, s] = col(q); return shade(j, i < 3 || i > S.length + 2 ? 1 : s, k); }, false);
  } else {
    // the whole top between the cuts, then each flank, so the cuts keep an edge
    const T = [-1, -0.6, -0.25, 0.25, 0.6, 1];
    add(T.length, (i, j, out) => { const k = T[i] < 0 ? -1 : 1; point(k, Math.abs(T[i]) * whole(j, weakOf(k)), j, 0, out, weakOf(k)); }, (i, j) => shade(j, Math.abs(T[i]) * 0.9, T[i]), false);
    for (const k of [-1, 1]) add(7, (i, j, out) => {
      const b = whole(j, weakOf(k)), w = halfOf(j), sR = 1 - ROLL / w;
      if (i < 3) point(k, mix(b, Math.max(b, sR), i / 3), j, 0, out, weakOf(k));
      else { const a = (i - 3) / 3 * Math.PI / 2; point(k, Math.max(b, sR + (ROLL / w) * Math.sin(a)), j, ROLL * (1 - Math.cos(a)), out, weakOf(k)); }
    }, (i, j) => shade(j, i > 4 ? 1 : 0.95, k), k < 0);
  }
  function halfOf(j) { const [x0, x1] = side(profile[j][0]); return (x1 - x0) / 2; }
  function rolled(i, j, out, S, col) {
    const m = S.length, w = halfOf(j);
    if (i >= 3 && i < m + 3) { const [k, s] = col(i - 3); point(k, Math.min(s, 1 - ROLL / w), j, 0, out, weakOf(k)); return; }
    const k = i < 3 ? -1 : 1, a = (i < 3 ? (3 - i) / 3 : (i - m - 2) / 3) * Math.PI / 2; point(k, 1 - ROLL / w + (ROLL / w) * Math.sin(a), j, ROLL * (1 - Math.cos(a)), out, weakOf(k));
  }
  // the two flat sides, a fan from the middle
  for (const k of [-1, 1]) {
    const Q = [], N = [], C = [], A = [], mid = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], bare = k > 0 ? edge === 'r' : edge === 'l', own = weakOf(k);
    let mu = 0; for (const q of profile) mu += q[0] / n;
    { const [x0, x1] = side(mu); at(k > 0 ? x1 : x0, mu, 0, mid); }
    for (let j = 0; j < n; j++) {
      point(k, 1, j, ROLL, a, own); point(k, 1, (j + 1) % n, ROLL, b, own);
      const tri = k > 0 ? [mid, b, a] : [mid, a, b]; for (const p of tri) Q.push(...p);
      const e1 = tri[1].map((v, i) => v - tri[0][i]), e2 = tri[2].map((v, i) => v - tri[0][i]), c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...c) || 1;
      for (let i = 0; i < 3; i++) { N.push(c[0] / l, c[1] / l, c[2] / l); const v = bare ? 1 : 0.2; C.push(v, v, v); A.push(0, 0); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A, 2));
    parts.push(g);
  }
  return parts.map((g) => (g.index ? g.toNonIndexed() : g));
}

/** Puts a link's own (x, u, v) at pin [y, z] with heading h, on the half at 12 (half 1) or at 6 (half -1, turned half a turn about Z). */
export const seat = ([py, pz], h, half) => { const c = Math.cos(h), s = Math.sin(h); return (x, u, v, out) => { const y = py + u * c - v * s, z = pz + u * s + v * c; out[0] = half * x; out[1] = half * y; out[2] = z; }; };

/** Everything one bracelet needs, shared with clasp.js. */
export const plan = (B) => ({
  ends: [GAP / 2 - P / 2, 1.5 * P - GAP / 2],
  row: (r, s0) => (u) => { const q = rowsAt(B.widthOf(Math.max(0, s0 + u)))[r]; return [q.x0, q.x1]; },
  edgeOf: (r) => (r === 0 ? 'l' : r === 4 ? 'r' : ''),
});

const END = -38 * DEG;       // [R] side: the end link lies a little flatter in the slot than the lug's front

export function buildBracelet({ M, F = null, look = null, report = null }) {
  const B = solveBracelet(), { L, o } = B, group = new THREE.Group(), dress = look?.calibre === 'quartz' ? 'quartz' : 'manual', { ends, row, edgeOf } = plan(B), N = o.segments, failures = B.failures.slice();
  group.name = 'bracelet';
  const bright = (F && F.brightAO) || M.polished, plain = (F && F.bright) || M.polished, dark = (F && F.dark) || M.dark || M.gasket;
  // every link is bent as the band is where it hangs, so the tops run in one line
  const bowOf = (k) => { const half = P - GAP / 2, t = Math.abs(((L.turns[k - 1] ?? L.turns[0]) + (L.turns[k] ?? L.turns[N - 1])) / 2); return Math.min(o.bowMost, Math.max(o.bowLeast, half * half * t / (2 * P))); };
  const shapes = L.heading.slice(0, N).map((_, k) => outline(...ends, bowOf(k)));
  const geos = [];
  // the end link: rows 1, 3 and 5 stop at the lug's tip, rows 2 and 4 reach on over the first pin
  const p0 = L.pins[0], pinE = [p0[0] - P * Math.cos(END), p0[1] - P * Math.sin(END)], inU = (D.slotY + 0.12 - pinE[0]) / Math.cos(END), endFaces = [];
  for (const half of [1, -1]) {
    const S = seat(pinE, END, half);
    for (let r = 0; r < 5; r++) {
      const long = r % 2 === 1, prof = outline(inU, long ? ends[1] : P / 2 - GAP / 2, 0.12, true); if (half > 0 && r < 2) endFaces.push(prof);
      geos.push(...linkGeo({ profile: prof, side: () => { const q = rowsAt(o.widthLug)[r]; return [q.x0, q.x1]; }, dress, edge: '', at: S }));
    }
    for (let k = 0; k < N; k++) for (const r of rowsOf(k)) geos.push(...linkGeo({ profile: shapes[k], side: row(r, k * P), dress, edge: edgeOf(r), at: seat(L.pins[k], L.heading[k], half) }));
  }
  const links = new THREE.Mesh(merge(geos), bright); links.name = 'links'; links.castShadow = links.receiveShadow = true; group.add(links);
  // dark inside: a thin sheet along the pins, so no daylight shows between the rows or down in the seams; and the pins themselves
  const line = [pinE, ...L.pins, [0, L.pins[N][1]]], core = [];
  for (const half of [1, -1]) for (const [x0, x1] of [[-1, 1]]) core.push(gridGeo(line.length, 4, (i, j, out) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], w = B.widthOf(Math.max(0, (i - 1) * P)) / 2 - 0.5, [sx, sv] = [[x0, -0.3], [x1, -0.3], [x1, 0.3], [x0, 0.3]][j];
    out[0] = half * sx * w; out[1] = half * (line[i][0] + n[0] * sv); out[2] = line[i][1] + n[1] * sv;
  }, null, { closedJ: true }).toNonIndexed());
  const inside = new THREE.Mesh(merge(core), dark); inside.name = 'inside'; group.add(inside);
  // the pins of the links that come out, on the crown's side: the first below 6 and the three nearest 12. [R] side
  const heads = [], rings = [];
  for (const [half, k] of [[-1, 0], [1, 0], [1, 2], [1, 4]]) {
    const at = seat(L.pins[k], L.heading[k], half), q = [0, 0, 0], x = rowsAt(B.widthOf(k * P))[half > 0 ? 4 : 0]; at(half > 0 ? x.x1 : x.x0, 0.15, 0.1, q);
    const disc = (r, h, list) => { const g = lathe([[[r, -0.1], [r, h - 0.03]], [[r, h - 0.03], [r - 0.03, h]], [[r - 0.03, h], [0, h]]], { segs: 24 }); g.rotateY(Math.PI / 2); g.translate(q[0], q[1], q[2]); list.push(g.index ? g.toNonIndexed() : g); };
    disc(0.43, 0.012, rings); disc(0.29, 0.04, heads);
  }
  for (const [name, list, m] of [['pin wells', rings, dark], ['pin heads', heads, plain]]) { const e = new THREE.Mesh(merge(list), m); e.name = name; group.add(e); }
  // the band's own check: the rows' tops against the smooth line through the pins. Beans dip where they meet, more than an Oyster's bars do
  const poly = (k) => placeLink(L, k, shapes[k].map(([u, v]) => [u, v])), of = (odd) => shapes.map((_, k) => k).filter((k) => k % 2 === odd).map(poly);
  const band = checkBand(L, { outer: of(0), centre: of(1), thickness: UP + DOWN, from: 1, to: N - 0.6, limits: { ripple: 0.14, step: 0.08, mismatch: 0.12 } });
  failures.push(...band.failures);
  if (report) {
    report.bracelet = { ...B.summary, failures, pin0: L.pins[0], seam: L.seam, pins: L.pins.length, links: N, length: B.half, band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch }, dress };
    reportLoop(report, 'bracelet', failures);
  }
  return { group };
}
