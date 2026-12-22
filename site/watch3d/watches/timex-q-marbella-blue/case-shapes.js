// The Marbella's mid-case and crown as surfaces. One quarter of the case (x > 0, y > 0) is a handful of flat faces, one round
// flank and one rolled underside; each face is drawn in its own plane, every side of it is moved in by the width of that edge, and
// the strip between two neighbours' sides is the polished eased edge. case.js mirrors the quarter and gives the metal.
import { D, DEG, caseTop, flankTanY, flankX, lugSlope } from './dims.js';
import { Sheets, mix, unit } from './solids.js';
import { depthOf, markQ } from './letters.js';

const TAU = 2 * Math.PI;
// --- read off the pictures here ---
// NOT IN DIMS: the broad bevel is one flat plane through three measured points: where the crease meets it, where it starts in the
// flank's top edge, and its inner corner at the lug's end (picture 01, both lugs at 12: 13.40 and 13.57; 19.78 and 19.91; 11.78 and 11.95).
export const BEVEL = [[13.48, D.creaseY, D.caseTopZ], [flankX(19.87), 19.87, D.caseTopZ], [11.88, D.lugTipY, D.lugEndZ]];
// NOT IN DIMS: the flat behind the crown, x = at + run z; its arc in the flank passes (1.88, 0.93) and (3.3, 0.13) (y, z), picture 03
export const RELIEF = { at: 19.955, run: 0.229 };
// NOT IN DIMS: the corner where the lug's end and its underside would meet if it were sharp, and its round (picture 03, projected)
export const FOOT = { y: 23.1, z: -2.6, r: 0.65 };
const FLOOR_R = 0.8;           // [R] round corners of the notch on the underside, sharp on the face
const IN_R = 19.3;             // the level top runs in under the bezel to here
const HOLE_R = D.backR + 0.05, HOLE_DEEP = 1.5;
const E = { top: 0.085, crease: 0.03, bevel: 0.05, end: 0.07, low: 0.06, notch: 0.04, relief: 0.03, valley: 0.05 };
// NOT IN DIMS: the crown. z: its axis, 3.17 from the disc's rings and 3.07 from the hexagon's points (picture 03; dims.js has 3.0)
export const CROWN = {
  z: 3.1, face: 2.93,      // the end faces stop at this circle; from it a cone turns the corners down
  edge: [0.13, 0.2],      // the rounded edge between end and flat, in and back
  ring: 2.24, neck: 2.06, rim: 2.02, dome: 0.07,   // a rounded ring, a fine groove, the domed end disc
  q: [2.55, 2.25, 0.29], qAt: [-0.2, 0], tail: [[0.49, -0.23], [1.47, -0.92]], deep: 0.05, wall: 0.045,
};

const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const root = (f, a, b) => { const s = f(a) > 0; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if ((f(m) > 0) === s) a = m; else b = m; } return (a + b) / 2; };

// ---------------------------------------------------------------- faces

/** A flat face through o: a and b are its own axes. */
const plane = (o, a, n) => { n = unit(n); a = unit(a); const b = cross(n, a); return { to: (p) => { const d = sub(p, o); return [dot(d, a), dot(d, b)]; }, from: ([u, v]) => add(add(o, a, u), b, v), normal: () => n }; };

/** Move the sides of a face in. sides: [name, points in space, width], in order round it. Leaves face.in[name], the moved sides. */
function inset(face, sides) {
  const S = sides.map(([name, pts, e]) => ({ name, e, p: pts.map(face.to) }));
  let area = 0; const all = S.flatMap(s => s.p.slice(0, -1)); all.forEach((a, i) => { const b = all[(i + 1) % all.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const w = Math.sign(area), nor = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; };
  // the point `d` inside one line and `e` inside the other
  const meet = (p, m, d, n, e) => { const det = m[0] * n[1] - m[1] * n[0]; if (Math.abs(det) < 0.02) return [p[0] + m[0] * d, p[1] + m[1] * d]; return [p[0] + (d * n[1] - e * m[1]) / det, p[1] + (m[0] * e - n[0] * d) / det]; };
  face.in = {}; face.loop = [];
  S.forEach((s, i) => {
    const before = S[(i + S.length - 1) % S.length], after = S[(i + 1) % S.length], n = s.p.length - 1;
    const out = s.p.map((p, j) => {
      const m = j ? nor(s.p[j - 1], p) : nor(before.p.at(-2), before.p.at(-1)), k = j < n ? nor(p, s.p[j + 1]) : nor(after.p[0], after.p[1]);
      return meet(p, m, j ? s.e : before.e, k, j < n ? s.e : after.e);
    });
    face.in[s.name] = out; face.loop.push(...out.slice(0, -1));
  });
  return face;
}
const spaced = (face, name) => face.in[name].map(face.from), normals = (face, name) => face.in[name].map(face.normal);

/** The eased edge between two rows of points: a quarter of a roll about the sharp line they share. */
function strip(S, key, A, NA, B, NB, line, g) {
  const n = 4;
  S.grid(key, A.length, n + 1, (i, j) => {
    const t = j / n, p = add(add(A[i].map(v => v * (1 - t) ** 2), line[i], 2 * t * (1 - t)), B[i], t * t);
    return { p, n: lerp(NA[i], NB[i], t), uv: [i * 0.3, t * 0.1], g };
  });
}
/** The small round corner where three such edges meet: a, b, c are [point, normal], v the sharp corner. */
function corner(S, key, list, v) {
  const n = 4, rim = [];
  list.forEach(([a, na], i) => { const [b, nb] = list[(i + 1) % list.length]; for (let j = 0; j < n; j++) { const t = j / n; rim.push(S.add(key, { p: add(add(a.map(q => q * (1 - t) ** 2), v, 2 * t * (1 - t)), b, t * t), n: lerp(na, nb, t) })); } });
  const m = list.reduce((s, [a]) => add(s, a, 1 / list.length), [0, 0, 0]), mid = S.add(key, { p: lerp(m, v, 0.3), n: list.reduce((s, [, k]) => add(s, k), [0, 0, 0]) });
  rim.forEach((r, i) => S.tri(key, mid, r, rim[(i + 1) % rim.length]));
}
/** Fill between two lines that run the same way along `axis` of a face's own plane, straight across: for rolled faces. */
function ruled(S, key, face, A, B, axis, uv, g) {
  const o = 1 - axis, at = (L, t) => { let i = 1; while (i < L.length - 1 && L[i][axis] < t) i++; const a = L[i - 1], b = L[i], d = b[axis] - a[axis]; return mix(a[o], b[o], d > 1e-9 ? Math.min(1, Math.max(0, (t - a[axis]) / d)) : 1); };
  const all = [...A, ...B].map(p => p[axis]), lo = Math.max(A[0][axis], B[0][axis]), hi = Math.min(A.at(-1)[axis], B.at(-1)[axis]);
  const ts = [...new Set(all.filter(t => t >= lo && t <= hi).map(t => +t.toFixed(6)))].sort((a, b) => a - b);
  S.grid(key, ts.length, 2, (i, j) => { const q = []; q[axis] = ts[i]; q[o] = at(j ? B : A, ts[i]); const p = face.from(q); return { p, n: face.normal(q), uv: uv(p, q), g: g ? g(p) : 1 }; });
}

// ---------------------------------------------------------------- the quarter

/** The lug from its end to the case's underside, as one rolled line: [y, z] and the normal at the length t. */
function underLine() {
  const a = [D.lugTipY, D.lugEndZ], b = [FOOT.y, FOOT.z], c = [D.lugUnderY, 0], u = unit(sub(a, b)), v = unit(sub(c, b)), half = Math.acos(dot(u, v)) / 2, r = FOOT.r;
  const d = r / Math.tan(half), m = unit(add(u, v)), o = add(b, m, r / Math.sin(half)), L1 = Math.hypot(...sub(a, b)) - d, turn = Math.PI - 2 * half, L2 = r * turn, L3 = Math.hypot(...sub(c, b)) - d;
  const n1 = [-u[1], u[0]].map(k => k * Math.sign(-u[1] || 1)), n3 = [v[1], -v[0]].map(k => k * -Math.sign(-v[0]) || 0);
  const at = (t) => {
    if (t <= L1) return { p: add(a, u, -t), n: n1 };
    if (t >= L1 + L2) return { p: add(c, v, -(L1 + L2 + L3 - t)), n: n3 };
    const k = (t - L1) / r, n = unit(add(n1.map(q => q * Math.sin(turn - k)), n3, Math.sin(k))); return { p: add(o, n, r), n };
  };
  return { at, L1, L2, L: L1 + L2 + L3, ts: [...span(L1, L1 + L2, 12), L1 + L2 + L3] };
}

const shadeN = (p) => 0.3 + 0.6 * Math.min(1, Math.max(0, 1 - (caseTop(p[1]) - p[2]) / 2.2));      // the notch's walls darken away from the lug's face

/** One quarter as { finish: [geometry] }; relief: with the flat cut behind the crown. */
export function quarter(relief) {
  const S = new Sheets(), R = D.caseR, sT = R * D.sideLean, cos = Math.cos(D.sideLean), sin = Math.sin(D.sideLean);
  const flankN = (y) => (y < flankTanY ? unit([flankX(y), y, 0]) : [cos, sin, 0]), on = (y, z) => [flankX(y), y, z];
  const sOf = (y) => (y < flankTanY ? R * Math.asin(y / R) : sT + (y - flankTanY) / cos), yOf = (s) => (s < sT ? R * Math.sin(s / R) : flankTanY + (s - sT) * cos);
  const W = underLine(), under = (x, t) => [x, ...W.at(t).p], overX = (t) => flankX(W.at(t).p[0]);
  // the broad bevel's plane, and where it leaves the lug's end
  const bn = unit(cross(sub(BEVEL[1], BEVEL[0]), sub(BEVEL[2], BEVEL[0]))).map((v, i, a) => v * Math.sign(a[0])), inB = (p) => dot(bn, sub(p, BEVEL[0]));
  const tC = root(t => inB(under(overX(t), t)), 0, W.L1), A = BEVEL[0], B = BEVEL[1], C = BEVEL[2], C1 = under(overX(tC), tC);
  const H = [D.notchHalf, D.notchY, caseTop(D.notchY)], G = [D.notchHalf, D.lugTipY, D.lugEndZ], yr = D.notchUnderY + FLOOR_R, foot = on(D.lugUnderY, 0);
  // the relief: where its plane leaves the flank
  const zr = (y) => (flankX(y) - RELIEF.at) / RELIEF.run, yK = Math.sqrt(R * R - RELIEF.at ** 2);
  const ysTop = [...span(0, flankTanY, 36), ...span(flankTanY, B[1], 4).slice(1)], ysLow = [...(relief ? span(yK, flankTanY, 24) : span(0, flankTanY, 36)), ...span(flankTanY, D.lugUnderY, 4).slice(1)];
  const rev = (l) => [...l].reverse();
  // --- the lines the faces share, each in one direction only ---
  const line = {
    TF: ysTop.map(y => on(y, D.caseTopZ)), TV: [B, A], TL: [A, [0, D.creaseY, D.caseTopZ]], LV: [A, C], LE: [C, G], LN: [G, H], LQ: [H, [0, H[1], H[2]]],
    VE: [C, C1], VF: [C1, B], EF: [C1, ...W.ts.map(t => under(overX(t), t))], EN: [G, ...W.ts.map(t => under(D.notchHalf, t))], ED: [foot, [D.notchHalf, D.lugUnderY, 0]],
    DF: ysLow.map(y => on(y, 0)), DN: [[D.notchHalf, D.lugUnderY, 0], [D.notchHalf, yr, 0]], DA: span(0, 90, 10).map(a => [D.notchHalf - FLOOR_R + FLOOR_R * Math.cos(a * DEG), yr - FLOOR_R * Math.sin(a * DEG), 0]), DQ: [[D.notchHalf - FLOOR_R, D.notchUnderY, 0], [0, D.notchUnderY, 0]],
    DO: span(90, 0, 48).map(a => [HOLE_R * Math.cos(a * DEG), HOLE_R * Math.sin(a * DEG), 0]),
    KF: span(0, yK, 16).map(y => on(y, zr(y))), KD: [[RELIEF.at, 0, 0], [RELIEF.at, yK, 0]],
  };
  const side = (name, e, back = false) => [name, back ? rev(line[name]) : line[name], e], mid = (a, b) => ['.', [a, b], 0];
  // --- the faces ---
  const top = inset(plane([0, 0, D.caseTopZ], [1, 0, 0], [0, 0, 1]), [side('TF', E.top), side('TV', E.bevel), side('TL', E.crease), mid([0, D.creaseY, D.caseTopZ], [0, IN_R, D.caseTopZ]), ['in', span(90, 0, 24).map(a => [IN_R * Math.cos(a * DEG), IN_R * Math.sin(a * DEG), D.caseTopZ]), 0], mid([IN_R, 0, D.caseTopZ], on(0, D.caseTopZ))]);
  const lug = inset(plane(A, [1, 0, 0], [0, lugSlope, 1]), [side('TL', E.crease, true), side('LV', E.bevel), side('LE', E.end), side('LN', E.notch), side('LQ', E.notch), mid([0, H[1], H[2]], [0, D.creaseY, D.caseTopZ])]);
  const bevel = inset(plane(A, sub(C, A), bn), [side('LV', E.bevel), side('VE', E.bevel), side('VF', E.bevel), side('TV', E.bevel)]);
  const flank = inset({ to: (p) => [sOf(p[1]), p[2]], from: ([s, z]) => on(yOf(s), z), normal: ([s]) => flankN(yOf(s)) },
    [side('TF', E.top), side('VF', E.bevel, true), side('EF', E.end), side('DF', E.low, true), ...(relief ? [side('KF', E.relief, true), mid(line.KF[0], on(0, D.caseTopZ))] : [mid(on(0, 0), on(0, D.caseTopZ))])]);
  const roll = { to: (p) => [p[0], W.near(p)], from: ([x, t]) => under(x, t), normal: ([, t]) => { const n = W.at(t).n; return [0, n[0], n[1]]; } };
  // the length along the lug's underside at a point on it
  W.near = (p) => { let best = 0, d = 9; for (let i = 0; i <= 400; i++) { const t = W.L * i / 400, q = W.at(t).p, e = Math.hypot(q[0] - p[1], q[1] - p[2]); if (e < d) { d = e; best = t; } } for (let h = W.L / 400; h > 1e-8; h /= 2) for (const t of [best - h, best + h]) if (t >= 0 && t <= W.L) { const q = W.at(t).p, e = Math.hypot(q[0] - p[1], q[1] - p[2]); if (e < d) { d = e; best = t; } } return best; };
  const end = inset(roll, [side('LE', E.end), side('EN', E.notch), side('ED', E.valley, true), side('EF', E.end, true), side('VE', E.bevel, true)]);
  const low = inset(plane([0, 0, 0], [1, 0, 0], [0, 0, -1]), [side('DF', E.low), side('ED', E.valley), side('DN', E.low), side('DA', E.low), side('DQ', E.low), mid([0, D.notchUnderY, 0], [0, HOLE_R, 0]), side('DO', E.low), ...(relief ? [mid([HOLE_R, 0, 0], [RELIEF.at, 0, 0]), side('KD', E.relief)] : [mid([HOLE_R, 0, 0], on(0, 0))])]);
  const cheek = inset(plane(G, [0, 1, 0], [-1, 0, 0]), [side('LN', 0), mid(H, [D.notchHalf, yr, 0]), side('DN', E.low, true), side('EN', E.notch, true)]);
  const floor = inset(plane([0, H[1], H[2]], [1, 0, 0], [0, H[2], -(H[1] - D.notchUnderY)]), [side('LQ', 0), mid([0, H[1], H[2]], [0, D.notchUnderY, 0]), side('DQ', E.low, true), mid([D.notchHalf - FLOOR_R, D.notchUnderY, 0], H)]);
  const cut = relief && inset(plane([RELIEF.at, 0, 0], [0, 1, 0], [1, 0, -RELIEF.run]), [side('KD', E.relief), side('KF', E.relief, true), mid(line.KF[0], [RELIEF.at, 0, 0])]);

  // --- their metal. Grain: along 12 to 6 on the top, the lug's face and beneath; along the case on the flank ---
  const flat = (key, face, uv, holes = [], g) => S.face(key, face.loop, holes, (q) => { const p = face.from(q); return { p, n: face.normal(q), uv: uv(p, q), g: g ? g(p) : 1 }; });
  flat('brushed', top, (p) => [p[1], p[0]]);
  flat('brushed', lug, (p) => [p[1] * Math.hypot(1, lugSlope), p[0]]);
  flat('polished', bevel, (p, q) => q);
  flat('brushed', low, (p) => [p[1], p[0] + 3]);
  flat('shaded', cheek, (p, q) => q, [], shadeN);
  flat('shaded', floor, (p, q) => q, [], shadeN);
  if (cut) flat('brushed', cut, (p, q) => q);
  ruled(S, 'brushed', roll, rev([...end.in.EF.slice(0, -1), ...end.in.VE]), end.in.EN, 1, (p, q) => [q[1], q[0]]);
  // the round corner of the notch: a cone from the sharp corner on the face to the round one beneath
  const lift = (i) => { const p = line.DA[i], t = E.low * mix(1, H[2] / Math.hypot(H[2], H[1] - D.notchUnderY), i / 10) / H[2]; return lerp(p, H, t); };
  const coneIn = line.DA.map((_, i) => lift(i)), coneN = line.DA.map((p, i) => { const a = i / 10 * Math.PI / 2, tang = [-Math.sin(a), -Math.cos(a), 0]; const n = unit(cross(tang, sub(H, p))); return n[0] * -Math.cos(a) + n[1] * Math.sin(a) > 0 ? n : n.map(v => -v); });
  S.grid('shaded', 11, 2, (i, j) => { const p = j ? H : coneIn[i]; return { p, n: coneN[i], uv: [p[2], i * 0.12], g: shadeN(p) }; });
  // the flank: straight up and down on its round part, one flat face with the drilled hole beyond
  const F = flank.in, upper = F.TF, lowLine = relief ? [...rev(F.KF), ...rev(F.DF).slice(1)] : rev(F.DF), isRound = (q) => q[0] <= sT + 1e-6, isFlat = (q) => q[0] >= sT - 1e-6, uvF = (p, q) => q;
  ruled(S, 'brushed', flank, lowLine.filter(isRound), upper.filter(isRound), 0, uvF);
  const [hy, hz, hr] = D.lugHole, hs = sOf(hy), ring = (r, n = 28) => span(0, TAU, n).slice(0, -1).map(a => [hs + r * Math.cos(a), hz + r * Math.sin(a)]), rim = 0.07, deep = 0.75;
  const wide = [...lowLine.filter(isFlat), ...rev(F.EF).slice(1), ...rev([...upper.filter(isFlat), ...F.VF.slice(1)]).slice(1)];
  S.face('brushed', wide, [ring(hr + rim)], (q) => ({ p: flank.from(q), n: flank.normal(q), uv: q }));
  const inHole = (q, d) => add(flank.from(q), [cos, sin, 0], -d), away = (a, k) => add([k * cos, k * sin, 0], [sin * -Math.cos(a), cos * Math.cos(a), Math.sin(a)], -1);
  S.grid('polished', 29, 4, (i, j) => { const a = TAU * i / 28, t = j / 3, r = hr + rim * (1 - t) ** 2; return { p: inHole([hs + r * Math.cos(a), hz + r * Math.sin(a)], rim * t * t), n: away(a, 3 * (1 - t) + 0.15), uv: [a, t] }; });
  S.grid('shaded', 29, 2, (i, j) => { const a = TAU * i / 28; return { p: inHole([hs + hr * Math.cos(a), hz + hr * Math.sin(a)], j ? deep : rim), n: away(a, 0), uv: [a, j * 0.7], g: j ? 0.25 : 0.75 }; });
  S.face('shaded', ring(hr), [], (q) => ({ p: inHole(q, deep), n: [cos, sin, 0], uv: q, g: 0.4 }));      // the pin's dull end

  // --- the eased edges ---
  const pair = (name, a, aBack, b, bBack, key = 'polished') => {
    const P = spaced(a, name), NA = normals(a, name), Q = spaced(b, name), NB = normals(b, name), L = line[name];
    strip(S, key, aBack ? rev(P) : P, aBack ? rev(NA) : NA, bBack ? rev(Q) : Q, bBack ? rev(NB) : NB, L);
  };
  pair('TF', top, false, flank, false); pair('TV', top, false, bevel, false); pair('TL', top, false, lug, true); pair('LV', lug, false, bevel, false);
  pair('LE', lug, false, end, false); pair('LN', lug, false, cheek, false); pair('LQ', lug, false, floor, false);
  pair('VE', bevel, false, end, true); pair('VF', bevel, false, flank, true); pair('EF', end, true, flank, false); pair('EN', end, false, cheek, true); pair('ED', end, true, low, false);
  pair('DF', low, false, flank, true); pair('DN', low, false, cheek, true); pair('DQ', low, false, floor, true);
  strip(S, 'polished', spaced(low, 'DA'), normals(low, 'DA'), coneIn, coneN, line.DA);
  if (cut) { pair('KF', cut, true, flank, true); pair('KD', cut, false, low, false); }
  // the opening for the back: a crisp edge, a wall going up, the dark lid
  const wallN = line.DO.map(p => unit([-p[0], -p[1], 0]));
  strip(S, 'polished', spaced(low, 'DO'), normals(low, 'DO'), line.DO.map(p => [p[0], p[1], E.low]), wallN, line.DO);
  S.grid('shaded', line.DO.length, 2, (i, j) => ({ p: [line.DO[i][0], line.DO[i][1], j ? HOLE_DEEP : E.low], n: wallN[i], uv: [i * 0.6, j * HOLE_DEEP], g: j ? 0.15 : 0.7 }));
  S.face('gap', [[0, 0], ...line.DO.map(p => [p[0], p[1]])], [], ([x, y]) => ({ p: [x, y, HOLE_DEEP], n: [0, 0, -1] }));
  // --- where three edges meet ---
  const at = (face, name, i) => { const q = face.in[name].at(i); return [face.from(q), face.normal(q)]; }, joint = (v, ...l) => corner(S, 'polished', l, v);
  joint(A, at(top, 'TL', 0), at(lug, 'LV', 0), at(bevel, 'LV', 0)); joint(B, at(top, 'TV', 0), at(bevel, 'TV', 0), at(flank, 'TF', -1));
  joint(C, at(lug, 'LE', 0), at(bevel, 'VE', 0), at(end, 'LE', 0)); joint(C1, at(bevel, 'VE', -1), at(end, 'VE', 0), at(flank, 'EF', 0));
  joint(G, at(lug, 'LN', 0), at(end, 'EN', 0), at(cheek, 'LN', 0)); joint(foot, at(end, 'EF', 0), at(low, 'ED', 0), at(flank, 'EF', -1));
  joint([D.notchHalf, D.lugUnderY, 0], at(end, 'EN', -1), at(low, 'DN', 0), at(cheek, 'EN', 0));
  if (cut) joint([RELIEF.at, yK, 0], at(cut, 'KD', -1), at(low, 'KD', -1), at(flank, 'DF', -1));

  // STATED TRICK: dark sheets 1.3 under the lug's face, in the gaps beside and behind the plate that fills the notch and on into the
  // plate, where nobody sees them: no daylight shows through the gaps, as none does past the real one's spring bar
  const c = 1 / Math.hypot(1, lugSlope), fall = [c, -c * lugSlope], sn = [0, -fall[1], fall[0]], fd = unit(sub([D.notchUnderY, 0], [H[1], H[2]])), o = [H[1] + fd[0] * 1.3, H[2] + fd[1] * 1.3];
  for (const k of [1, -1]) for (const [xa, xb, la, lb] of [[7.1, D.notchHalf + 0.05, 1, 3], [0, D.notchHalf + 0.05, -0.1, 1]])
    S.grid('gap', 2, 2, (i, j) => { const l = i ? lb : la; return { p: [j ? xb : xa, o[0] + fall[0] * l + sn[1] * 0.02 * k, o[1] + fall[1] * l + sn[2] * 0.02 * k], n: sn.map(v => v * k) }; });
  return Object.fromEntries(Object.entries(S.geometries()).map(([k, g]) => [k, [g]]));
}

/** The same surface mirrored left to right, top to bottom, or both. */
export function mirrored(g, sx, sy) {
  const o = g.clone();
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sx * sy < 0) { const ix = Array.from(o.index.array); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; o.setIndex(ix); }
  return o;
}

// ---------------------------------------------------------------- the crown

/** The lines where a height function crosses zero on a square grid (marching squares), as closed loops of [a, b]. */
function outlines(f, half, n) {
  const h = 2 * half / n, V = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(-half + i * h, -half + j * h) || 1e-9)), next = new Map(), pts = new Map();
  const cutAt = (i, j, k, l) => { const id = i < k || j < l ? `${i},${j},${k},${l}` : `${k},${l},${i},${j}`; if (!pts.has(id)) { const t = V[i][j] / (V[i][j] - V[k][l]); pts.set(id, [-half + mix(i, k, t) * h, -half + mix(j, l, t) * h]); } return id; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], ins = [], outs = [];
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], va = V[a[0]][a[1]] < 0, vb = V[b[0]][b[1]] < 0; if (va !== vb) (va ? outs : ins).push(cutAt(...a, ...b)); }
    outs.forEach((o, k) => next.set(o, ins[k]));
  }
  const loops = [];
  while (next.size) { const first = next.keys().next().value, loop = []; let id = first; while (next.has(id)) { loop.push(pts.get(id)); const to = next.get(id); next.delete(id); id = to; } loops.push(loop); }
  // points closer than a hair make slivers
  return loops.map(l => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > h * 0.2; })).filter(l => l.length > 5);
}

/** The crown as { finish: [geometry] }: its axis along +X at (y 0, z CROWN.z). */
export function crown() {
  const S = new Sheets(), K = CROWN, xs = [D.crownIn, D.crownHexOut], at = (x, r, a) => [x, r * Math.cos(a), K.z + r * Math.sin(a)], dir = (x, a) => [x, Math.cos(a), Math.sin(a)];
  // six flats, the first facing 12; the edges between them are eased by turning the normal over the last hair
  const sixth = 60 * DEG, cols = [-30, -29.3, -28, -26.5, -25, -23.5, -22, -20.5, -19, -15, -8, 0, 8, 15, 19, 20.5, 22, 23.5, 25, 26.5, 28, 29.3, 30];
  const hexR = (d) => { const c = Math.abs(d); return c > 29.3 ? D.crownFlat / Math.cos(29.3 * DEG) * (1 - 0.0012) : D.crownFlat / Math.cos(d * DEG); };
  for (let s = 0; s < 6; s++) {
    const mid = s * sixth, a = (j) => mid + cols[j] * DEG, turn = (j) => mid + (Math.abs(cols[j]) > 29.5 ? Math.sign(cols[j]) * 30 * DEG : Math.abs(cols[j]) > 29 ? Math.sign(cols[j]) * 9 * DEG : 0);
    // the end's profile in each column: the face to r0, the cone to r1, the rounded edge to the flat
    const ends = cols.map(c => { const h = hexR(c), r0 = Math.min(h - K.edge[0], K.face), r1 = h - K.edge[0], drop = r1 - r0, k = Math.min(1, drop / 0.12); return { h, k, r0, r1, drop, back: drop + K.edge[1] }; });
    const faceR = (j) => ends[j].r0, back = (j) => ends[j].back;
    // the flat itself keeps its own normal right up to the edge; the strips at 29.3 to 30 are the eased corner
    S.grid('polished', cols.length - 2, 2, (i, j) => ({ p: at(j ? xs[1] - back(i + 1) : xs[0] + back(i + 1), hexR(cols[i + 1]), a(i + 1)), n: dir(0, mid) }));
    for (const e of [0, cols.length - 2]) S.grid('polished', 2, 2, (i, j) => ({ p: at(j ? xs[1] - back(e + i) : xs[0] + back(e + i), hexR(cols[e + i]), a(e + i)), n: dir(0, turn(e + i)) }));
    for (const [x, k] of [[xs[1], 1], [xs[0], -1]]) {
      S.grid('polished', cols.length, 2, (i, j) => { const q = ends[i]; return { p: at(x - k * (j ? q.drop : 0), j ? q.r1 : q.r0, a(i)), n: dir(k, a(i)) }; });
      S.grid('polished', cols.length, 5, (i, j) => {
        const q = ends[i], t = j / 4, w = [(1 - t) ** 2, 2 * t * (1 - t), t * t], from = mix(4, 1, q.k), m = lerp(unit([from, 1]), unit([0.12, 1]), t);
        const px = [q.drop, q.drop + K.edge[1] * 0.4 * q.k, q.back], pr = [q.r1, q.h, q.h];
        return { p: at(x - k * dot(w, px), dot(w, pr), a(i)), n: [k * m[0], ...dir(0, mix(a(i), mid, mix(1, t, q.k))).slice(1).map(v => v * m[1])] };
      });
      S.grid('polished', cols.length, 2, (i, j) => ({ p: at(x, j ? faceR(i) : 1.2, a(i)), n: [k, 0, 0] }));
    }
  }
  // the ring, the groove and the rim of the end disc: turned
  const n = 72, X = D.crownHexOut, out = D.crownOut, turned = (key, line) => S.grid(key, line.length, n + 1, (i, j) => {
    const p = line[i], q = line[Math.max(0, i - 1)], w = line[Math.min(line.length - 1, i + 1)], d = [w[0] - q[0], w[1] - q[1]], phi = TAU * j / n; return { p: at(p[0], p[1], phi), n: dir(-d[1], phi).map((v, c) => (c ? v * d[0] : v)), uv: [phi * 2, i * 0.1], g: p[2] ?? 1 };
  });
  const bend = (cx, cr, rx, rr, a0, a1, k) => span(a0, a1, k).map(a => [cx + rx * Math.sin(a * DEG), cr + rr * Math.cos(a * DEG)]), rimR = 0.13, faceR = K.rim - rimR, sag = (r) => out - K.dome * (r / faceR) ** 2;
  turned('polished', [[X - 0.02, 2.1], [X + 0.05, 2.1]]);
  turned('polished', bend(X + 0.17, K.ring - 0.11, 0.12, 0.11, -90, 90, 10));
  turned('shaded', [[X + 0.29, K.ring - 0.11, 0.6], [X + 0.27, K.neck - 0.03, 0.3], [X + 0.33, K.neck - 0.03, 0.4]]);
  const x1 = sag(faceR), xb = X + 0.33;
  turned('polished', [[xb, K.rim - 0.03], [x1 - rimR * 0.95, K.rim], ...bend(x1 - rimR, faceR, rimR, rimR, 15, 78, 7)]);
  // the end disc with the Q cut into it: seen from 3 o'clock with the dial up, a runs to the right (12 o'clock) and b up (the dial)
  const Q = markQ(...K.q); Q.strokes[1].p = K.tail;
  const deep = depthOf(Q), f = (a, b) => deep(a - K.qAt[0], b - K.qAt[1]), h = 0.012;
  const grad = (a, b) => { const g = [f(a + h, b) - f(a - h, b), f(a, b + h) - f(a, b - h)], l = Math.hypot(...g) || 1; return [g[0] / l, g[1] / l]; };
  const put = (a, b, down = 0) => { const r = Math.hypot(a, b); return [sag(r) - down, a, K.z + b]; }, lie = (a, b) => [1, 2 * K.dome * a / faceR ** 2, 2 * K.dome * b / faceR ** 2];
  const loops = outlines(f, 2.0, 88), size = (l) => Math.abs(l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  loops.sort((a, b) => size(b) - size(a));
  const inner = loops.map(l => l.map(([a, b]) => { const g = grad(a, b), w = Math.min(K.wall, Math.max(0.01, -f(a - g[0] * K.wall, b - g[1] * K.wall))); return [a - g[0] * w, b - g[1] * w]; }));
  // the biggest loop is the letter's outside; the rest are its counters, islands at the disc's own height
  const face = (contour, holes, down) => S.face('polished', contour, holes, ([a, b]) => ({ p: put(a, b, down), n: lie(a, b) }));
  // the disc is laid in rings outside the letter so that its dome stays round
  const rO = 1.72, circle = (r, m) => span(0, TAU, m).slice(0, -1).map(t => [r * Math.cos(t), r * Math.sin(t)]);
  S.grid('polished', 3, n + 1, (i, j) => { const r = mix(rO, faceR, i / 2), t = TAU * j / n, a = r * Math.cos(t), b = r * Math.sin(t); return { p: put(a, b), n: lie(a, b) }; });
  face(circle(rO, n), [loops[0]], 0);
  for (const l of loops.slice(1)) face(l, [], 0);
  face(inner[0], inner.slice(1), K.deep);
  loops.forEach((l, k) => S.grid('polished', l.length + 1, 3, (i, j) => {
    const p = l[i % l.length], q = inner[k][i % l.length], g = grad(...p), t = j / 2, c = lerp(p, q, t); return { p: put(c[0], c[1], K.deep * t), n: add([mix(1, 0.8, t), 0, 0], [0, -g[0], -g[1]], mix(0.7, 0.8, t)) };
  }));
  // the stem, dark in the gap behind the crown
  S.grid('gap', 2, 33, (i, j) => { const t = TAU * j / 32; return { p: at(i ? D.crownIn + 0.1 : D.caseR - 1, D.stemR, t), n: dir(0, t) }; });
  const g = Object.fromEntries(Object.entries(S.geometries()).map(([k, v]) => [k, [v]]));
  return g;
}
