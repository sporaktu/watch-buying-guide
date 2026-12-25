// The ABL-100's case: everything of plated resin outside the bezel. Walls that lean out to their foot, the sloping ledge round the bezel that widens into the four
// guards, the two strips at 12 and at 6 with the groove between them, the lugs with the notch for the bracelet, the spring bars, the buttons, and the dark inside.
//
// One quarter is built and mirrored. Its wall is one surface: a section (ledge or strip edge, bright round, wall, round, underside) carried along the outline from
// 3 o'clock over the guard and the lug to the notch, so no joint shows. Where the outline's figures come from: case-shape.js.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { leaned, EASE, FALL, FOOT, GAP, LONG, add, all4, bezelAt, edgeX, ends, footLine, geometry, glassQuarter, lowX, mix, onStrip, round, sheet, skin, smooth, stripTop, stripX, sub, unit } from './case-shape.js';

const Y = D.stripC[1], GROOVE = D.stripB[1];
const SOFT = { edge: 0.34, foot: 0.11 };    // [R] the rounds between ledge and wall (a white band 5 px wide in the picture) and [E] under the wall
const TIP = 0.32;                           // [R] the lug's upright corner, front picture
const LUG = { from: 15.1, level: 18.8, chamfer: 19.97, tip: -0.1 };   // NOT IN DIMS [R]: the lug's underside from behind (casio-abl100-back.jpg, 45 px a mm): it falls, lies level, and is cut off at the end
const LIP = 1.68;                           // [E] the strip's end between the lugs reaches down to here: a roof 0.55 thick over the notch
const ROOF = 0.62;                          // [E] its thickness, straight down
const DEEP = 0.15;                          // [E] the groove between the strips
const BAR = 0.42, BAR_IN = 0.06;            // [E] the spring bar, and [R] how far in from the hole's mouth its bright end shows

const under = (y) => (y < LUG.from ? 0 : y < LUG.level ? D.lugLow * (y - LUG.from) / (LUG.level - LUG.from) : y < LUG.chamfer ? D.lugLow : D.lugLow + (LUG.tip - D.lugLow) * (y - LUG.chamfer) / (Y - LUG.chamfer));

// ---- the wall's section at each step along the outline
const ledgeX = footLine(GAP), Y_T = onStrip(LONG.low - EASE)[0], IN = SOFT.foot;
// Above the groove the wall starts at the strip's edge, below it at the ledge's: the ledge's edge comes out onto the strip's wall on its way there, or a line shows across the lug.
const REST = 0.03, JOIN = (() => { const y = GROOVE - 0.1, x = ledgeX(y) + REST, z = FOOT.z - 0.05, top = stripTop(y); return stripX(y) + (lowX(y) - stripX(y)) * (top - z) / (top - under(y)) + 0.035 - x; })();     // 0.035: the wall's crown, which begins higher up there
/** T: where the wall's surface begins, E: the corner at its top, L: at its foot, U: the end of the round under it. */
function lines(y) {
  const n = bezelAt(Math.min(y, 15)).n[0], t = ledgeX(y), z = FOOT.z - 0.05, e = Math.max(edgeX(y), t + REST + JOIN * smooth(14.2, GROOVE - 0.1, y));
  const a = { T: [t, y, z], E: [e, y, z - FALL * (e - t) * n] }, sx = stripX(y), b = { T: [sx - EASE, y, stripTop(y)], E: [sx, y, stripTop(y)] };
  const w = smooth(GROOVE - 0.1, GROOVE + 0.09, y), lx = lowX(y), T = w <= 0 ? a.T : w >= 1 ? b.T : mix(a.T, b.T, w), E = w <= 0 ? a.E : w >= 1 ? b.E : mix(a.E, b.E, w);
  return { T, E, L: [lx, y, under(y)], U: [lx - IN * 1.1, y, under(y)], lug: w };
}
const range = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n }, (_, i) => a + (b - a) * i / n); };
const HOLE = [18.55, 20.0];
const YS = [...range(0, 3.1, 0.6), ...range(3.1, 4.2, 0.035), ...range(4.2, 7.8, 0.3), ...range(7.8, 11, 0.09), ...range(11, 15.1, 0.5), ...range(15.1, 17.4, 0.25), ...range(17.4, 17.85, 0.03), ...range(17.85, HOLE[0], 0.2), ...range(...HOLE, 0.18), HOLE[1], 20.2, 20.36];
const outline = YS.map(lines);
{ // round the lug's corner and along its end to the notch
  const turn = (f, y, r) => round([f(y - 1), y - 1], [f(y), y], [f(y) - 1, y], r, 9);
  const T = turn(v => stripX(v) - EASE, Y_T, TIP - EASE), E = turn(stripX, Y, TIP), L = turn(lowX, Y, TIP), U = turn(v => lowX(v) - IN * 1.1, Y - IN, TIP - IN);
  T.forEach((t, k) => outline.push({ T: [...t, stripTop(t[1])], E: [...E[k], stripTop(E[k][1])], L: [...L[k], under(L[k][1])], U: [...U[k], under(U[k][1])], lug: 1 }));
  const x0 = T[9][0], x1 = D.notchX;
  for (const f of [0.3, 0.65, 1]) { const x = (x) => x + (x1 - x) * f; outline.push({ T: [x(x0), Y_T, stripTop(Y_T)], E: [x(E[9][0]), Y, stripTop(Y)], L: [x(L[9][0]), Y, LUG.tip], U: [x(U[9][0]), Y - IN, under(Y - IN)], lug: 1 }); }
}
const STOPS = [0.015, 0.08, 0.2, 0.36, 0.54, 0.92, 0.985], FIRST = 5 + 7;      // points of the ledge and of the round above the wall
const facing = outline.map((_, i) => { const a = outline[Math.max(0, i - 1)].L, b = outline[Math.min(outline.length - 1, i + 1)].L; return unit([b[1] - a[1], a[0] - b[0], 0]); });
const wall = (s, i, t) => { const m = mix(s.f1, s.g0, t); return add(m, facing[i], 0.16 * t * (1 - t) * (1 - 0.8 * facing[i][1] ** 2)); };      // [E] crowned by 0.04, the lug's end hardly
const sections = outline.map(({ T, E, L, U, lug }, i) => {
  const top = round(T, E, L, lug > 0 ? 0.6 : SOFT.edge, 6, 0.45 + 0.5 * lug), low = round(E, L, U, SOFT.foot, 5, 0.3), wide = Math.hypot(...sub(top[0], T)), h = 0.012 * wide;
  const s = { f0: top[0], f1: top[6], g0: low[0] }, ledge = [0, 0.12, 0.35, 0.65, 0.9].map(t => add(mix(T, s.f0, t), [facing[i][0] * 0.66, facing[i][1] * 0.66, 0.75], 4 * h * t * (1 - t)));
  s.rows = [...ledge, ...top, ...STOPS.map(t => wall(s, i, t)), ...low, U];
  return s;
});
/** The wall's outer side at height z on the side of the case (never on the lug's end). */
function wallAt(y, z) {
  let i = 1; while (YS[i] < y) i++; const f = (y - YS[i - 1]) / (YS[i] - YS[i - 1]);
  const on = (s) => { const r = s.rows.slice(5); let k = 1; while (k < r.length - 1 && r[k][2] > z) k++; const [a, b] = [r[k - 1], r[k]]; return a[0] + (b[0] - a[0]) * (z - a[2]) / (b[2] - a[2]); };
  return on(sections[i - 1]) * (1 - f) + on(sections[i]) * f;
}

/** The part of a polygon [x, y] between two heights y. */
function between(poly, y0, y1) {
  for (const [k, sign] of [[y0, 1], [y1, -1]]) {
    const out = [];
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = (p[1] - k) * sign, b = (q[1] - k) * sign; if (a >= 0) out.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) out.push(mix(p, q, a / (a - b))); });
    poly = out;
  }
  return poly;
}
const circle = (r, n) => Array.from({ length: n }, (_, k) => [r * Math.cos(2 * Math.PI * k / n), r * Math.sin(2 * Math.PI * k / n)]);

export async function buildCase({ F, S, report }) {
  const group = new THREE.Group(), polished = [], hair = [], shaded = [], dark = [];

  // ---- the wall, with the spring bar's hole in the lug
  const i0 = YS.indexOf(HOLE[0]), i1 = YS.indexOf(HOLE[1]), j0 = FIRST + STOPS.indexOf(0.54), j1 = FIRST + STOPS.indexOf(0.92);
  // across the groove's height the wall's normals run straight on from below to above: the two edges it hangs from meet there within 0.03, and that would show as a line
  const k0 = YS.findIndex(y => y > GROOVE - 0.25), k1 = YS.findIndex(y => y > GROOVE + 0.25), J = sections[0].rows.length;
  const walls = skin(sections.map(s => s.rows), [1, 0.1, 0.1], { skip: (i, j) => i >= i0 && i < i1 && j >= j0 && j < j1});
  for (let i = k0 + 1, N = walls.attributes.normal, n = (i, j) => [0, 1, 2].map(k => N.array[(i * J + j) * 3 + k]); i < k1; i++) for (let j = 11; j < J; j++) N.setXYZ(i * J + j, ...unit(mix(n(k0, j), n(k1, j), (YS[i] - YS[k0]) / (YS[k1] - YS[k0]))));
  polished.push(...all4(walls));
  {
    const mid = (a) => { let i = i0; while (i < i1 - 1 && YS[i + 1] < a) i++; return [i, (a - YS[i]) / (YS[i + 1] - YS[i])]; };
    const on = (a, t) => { const [i, f] = mid(a); return mix(wall(sections[i], i, t), wall(sections[i + 1], i + 1, t), f); };
    let lo = 0.54, hi = 0.92; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (on(D.hole.y, m)[2] > D.hole.z) lo = m; else hi = m; }
    const long = Math.hypot(...sub(on(D.hole.y, 1), on(D.hole.y, 0))), c = lo, N = 32;
    const rim = [...YS.slice(i0, i1 + 1).map(y => [y, 0.54]), ...YS.slice(i0, i1 + 1).reverse().map(y => [y, 0.92])], ring = circle(D.hole.r, N).map(([a, b]) => [D.hole.y + a, c + b / long]);
    const normal = (i, j) => [0, 1, 2].map(k => walls.attributes.normal.array[(i * J + j) * 3 + k]);
    // the wall's own normals run on across the piece round the hole, so that no patch shows
    const bend = ({ x: a, y: t }) => { const [i, f] = mid(a), u = (t - 0.54) / 0.38; return mix(mix(normal(i, j0), normal(i + 1, j0), f), mix(normal(i, j1), normal(i + 1, j1), f), u); };
    polished.push(...all4(sheet(rim, ([a, t]) => on(a, t), null, { holes: [ring], bend })));
    // its edge, the dark bore along x, and the bar's bright end in it
    const edge = ring.concat([ring[0]]).map(([a, t]) => on(a, t)), inward = (p, r, deep) => [p[0] - deep, D.hole.y + (p[1] - D.hole.y) * r, D.hole.z + (p[2] - D.hole.z) * r];
    polished.push(...all4(skin(edge.map(p => [p, inward(p, 0.95, 0.02), inward(p, 0.91, 0.07)]), [1, 0, 0], { nor: (i, j, m) => (m[0] < 0 ? m.map(v => -v) : m) })));
    const bore = skin(edge.map(p => [inward(p, 0.91, 0.07), inward(p, 0.91, 1.7)]), [0, 0, 0]), middle = [0, D.hole.y, D.hole.z];
    dark.push(...all4(inside(bore, middle)));
    const x = on(D.hole.y, c)[0] - BAR_IN, end = circle(1, 24); end.push(end[0]);
    polished.push(...all4(skin(end.map(([a, b]) => [[0, 0.02], [0.2, 0.015], [0.3, 0], [0.36, -0.05], [BAR - 0.04, -0.12], [BAR - 0.04, -0.6]].map(([r, d]) => [x + d, D.hole.y + a * r, D.hole.z + b * r])), [1, 0, 0])));
  }

  // ---- the strips. Each has fine bright edges along its two long sides; the lined one stops 0.09 from the bezel, and between the two there is the groove
  const xs = Array.from({ length: 13 }, (_, k) => -1 + k / 6), tipT = outline.slice(YS.length, YS.length + 10).map(o => o.T);
  const halfAt = (y) => { if (y <= tipT[0][1]) return stripX(y) - EASE; let k = 1; while (k < 9 && tipT[k][1] < y) k++; const [a, b] = [tipT[k - 1], tipT[k]], d = b[1] - a[1]; return d < 1e-9 ? a[0] : a[0] + (b[0] - a[0]) * Math.min(1, (y - a[1]) / d); };
  const across = (list) => list.map(([s, n]) => { const [y, z] = onStrip(s, n), h = halfAt(y); return xs.map(u => [u * h, y, z]); });
  const r = 0.035, a0 = -LONG.up + 0.115, a1 = -D.groove / 2, b0 = D.groove / 2, arcs = (s, way) => [0, 1, 2, 3, 4].map(k => { const t = k / 4 * Math.PI / 2; return [s + way * r * (1 - Math.cos(t)), -r * (1 - Math.sin(t))]; });
  const grid = (list, out, opts) => ends(skin(across(list), out, opts)), part = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => [a + (b - a) * k / n, 0]);
  hair.push(...grid(part(a0 + r, a1 - r, 10), [0, 0.6, 0.8], { uv: (p) => [p[0], p[1] * 2.6] }));
  const strip = across([...part(b0 + r, LONG.low - TIP * 1.4, 14)]).concat(tipT.map(t => xs.map(u => [u * t[0], t[1], t[2]])));
  polished.push(...ends(skin(strip, [0, 0.6, 0.8])));
  polished.push(...grid(arcs(a0, 1), [0, -0.3, 1]), ...grid(arcs(a1, -1).reverse(), [0, 1, 0.3]), ...grid(arcs(b0, 1), [0, -0.3, 1]));
  // the dark at the bottom of the two lines
  dark.push(...grid([[a1 - 0.02, -DEEP], [b0 + 0.02, -DEEP]], [0, 0.6, 0.8]), ...grid([[a0, -DEEP - 0.12], [a0, -r]], [0, -1, 0.3]), ...grid([[a1, -r], [a1, -DEEP - 0.02]], [0, 1, 0]), ...grid([[b0, -DEEP - 0.02], [b0, -r]], [0, -1, 0]));
  { const h = D.stripA[0] - 0.06, z = D.bezelZ - 0.23; dark.push(...ends(sheet([[-h, D.stripA[1] - 0.03], [h, D.stripA[1] - 0.03], [h, D.stripA[1] + 0.2], [-h, D.stripA[1] + 0.2]], ([x, y]) => [x, y, z], [0, 0, 1]))); }

  // ---- the strip's end between the lugs, the roof of the notch, its end wall, and the spring bar. Gray: how deep in the notch they lie
  const N = D.notchX, line = xs.map(u => u * N), last = outline[outline.length - 1];
  {
    const E = [last.E[1], last.E[2]], low = [Y, LIP], back = [D.notchY, stripTop(D.notchY) - ROOF], p2 = (v) => v.slice(0, 2);
    const bow = round([Y_T, stripTop(Y_T)], E, low, 0.6, 6, 0.95).map(p2), foot = round(E, low, back, 0.08, 4).map(p2);
    const front = [[Y_T, stripTop(Y_T)], ...bow, mix(bow[6], foot[0], 0.5), ...foot], roof = [foot[4], ...[0.1, 0.35, 0.7, 1].map(t => mix(foot[4], back, t))];
    polished.push(...ends(skin(front.map(([y, z]) => line.map(x => [x, y, z])), [0, 1, 0.1])));
    shaded.push(...ends(skin(roof.map(([y, z]) => line.map(x => [x, y, z])), [0, -0.5, -0.8], { shade: (p) => 0.18 + 0.7 * smooth(D.notchY + 0.6, Y, p[1]) })));
    shaded.push(...ends(skin([0, 0.3, 1].map(t => line.map(x => [x, D.notchY, back[1] * (1 - t)])), [0, 1, 0], { shade: (p) => 0.8 - 0.6 * smooth(0, 2.5, p[2]) })));
    const bar = circle(BAR, 20); bar.push(bar[0]);
    shaded.push(...ends(skin(bar.map(([a, b]) => [-N - 0.2, 0, N + 0.2].map(x => [x, D.hole.y + a, D.hole.z + b])), [0, 0, 0], { shade: () => 0.75, nor: (i) => [0, bar[i][0], bar[i][1]] })));
  }

  // ---- underneath: the ring round the steel back, and the lugs, which reach lower
  const backLine = D.back.corner, foot = outline.slice(0, YS.length + 10).map(o => o.U), at0 = ([x, y]) => [x, y, 0];
  polished.push(...all4(sheet([...foot.filter((p, i) => p[1] < 17 && (!i || p[1] > foot[i - 1][1] + 0.05 || i % 3 === 0)), [N, D.notchY], [0, D.notchY], ...backLine.slice().reverse().map(([x, y]) => [Math.max(0, x - 0.5), Math.max(0, y - 0.5)])], at0, (p) => [p[0] * 0.003, p[1] * 0.003, -1])));
  const near = 0.06, inner = [[N, Y - IN], [N, 17.2 + near], [10.6 + near, 17.2 + near], [12.1 + near, 16.3 + near * 0.6], [12.1 + (16.3 - LUG.from) * 0.546 + near, LUG.from]];
  const lug = [...inner, ...foot.filter(p => p[1] > LUG.from)];
  for (const [y0, y1] of [[LUG.from, LUG.level], [LUG.level, LUG.chamfer], [LUG.chamfer, Y]]) {
    const k = (under(y1 - 1e-6) - under(y0 + 1e-6)) / (y1 - y0);
    polished.push(...all4(sheet(between(lug, y0, y1), ([x, y]) => [x, y, under(y)], (p) => [0.02 * (p[0] - 11), k + 0.02 * (p[1] - (y0 + y1) / 2), -1])));
  }
  // the lug's inner faces: against the steel back, and into the notch
  const stand = (a, b, top, steps) => skin(Array.from({ length: steps + 1 }, (_, k) => { const p = mix(a, b, k / steps), z = under(p[1]); return [0, 0.5, 1].map(t => [p[0], p[1], top(p[1]) + (z - top(p[1])) * t]); }), [-0.7, -0.7, 0], { shade: (p) => 0.35 + 0.5 * smooth(17.5, 20.5, p[1]) });
  shaded.push(...all4(stand([N, Y], [N, D.notchY], (y) => (y > 20.7 ? LIP : Math.max(LIP, stripTop(y) - ROOF)), 12)), ...all4(stand([N, D.notchY], inner[1], () => 0.02, 1)));
  for (let k = 1; k < 4; k++) shaded.push(...all4(stand(inner[k], inner[k + 1], () => 0.02, 3)));

  // ---- the dark inside: the line round the bezel's foot, a well under the bezel, a cover over the module from behind
  const in0 = footLine(-0.2), in1 = footLine(GAP + 0.01), ys = YS.filter(y => y < GROOVE - 0.05);
  dark.push(...all4(skin(ys.map(y => [[in0(y), y, FOOT.z - 0.2], [in1(y), y, FOOT.z - 0.2]]), [0, 0, 1])), ...all4(skin(ys.map(y => [[in1(y), y, FOOT.z - 0.2], [in1(y), y, FOOT.z - 0.05]]), [-1, 0, 0])));
  const glass = glassQuarter(), well = glass.map(({ p, n }) => [p[0] + n[0] * 0.06, p[1] + n[1] * 0.06]), WELL = 3.5;
  dark.push(...all4(skin(well.map(([x, y]) => [[x, y, WELL], [x, y, D.glassUnder - 0.1]]), [-1, -0.5, 0])), ...all4(sheet([[0, 0], ...well], ([x, y]) => [x, y, WELL], [0, 0, 1])));
  dark.push(...all4(sheet([[0, 0], ...backLine.map(([x, y]) => [Math.max(0, x - 0.2), Math.max(0, y - 0.2)])], ([x, y]) => [x, y, 0.12], [0, 0, -1])));

  // ---- the buttons, each in a dark opening in the guard's wall
  const seat = circle(1, 40); seat.push(seat[0]);
  dark.push(...all4(skin(seat.map(([a, b]) => [D.btnR - 0.15, D.btnR + 0.08].map(q => { const y = D.btnY + a * q, z = D.btnZ + b * q; return [wallAt(y, z) + 0.02, y, z]; })), [1, 0, 0])));
  const buttons = {}, R = D.btnR, e = 0.27, dome = 0.05, face = [], rim = [];      // [R] the bright round at the button's end: 8 px
  for (let k = 0; k <= 6; k++) { const t = Math.PI / 2 * k / 6; rim.push([R - e + e * Math.cos(t), -dome - e * 0.8 + e * 0.8 * Math.sin(t)]); }
  for (let k = 0; k <= 5; k++) { const q = (R - e) * (1 - k / 5); face.push([q, -dome * (q / (R - e)) ** 2]); }
  for (const [name, [sx, sy]] of Object.entries(D.btnAt)) {
    const g = lathe([[[R, -2.5], [R, -2.2], [R, -dome - e * 0.8 - 0.05], ...rim, ...face.slice(1)]], { segs: 48 }), o = new THREE.Mesh(g, S.polished);
    g.rotateY(sx * Math.PI / 2);
    o.name = `button ${name}`; o.position.set(sx * D.btnX, sy * D.btnY, D.btnZ); o.castShadow = o.receiveShadow = true;
    buttons[name] = o; group.add(o);
  }

  for (const [name, list, mat] of [['case', polished, S.polished], ['lined strips', hair, S.hair], ['notches', shaded, S.edgeAO], ['case inside', dark, S.gap || F.dark]]) {
    const m = new THREE.Mesh(name === 'case' ? leaned(merge(list)) : merge(list), mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m);
  }

  const box = new THREE.Box3().setFromObject(group.getObjectByName('case')), size = [box.max.x - box.min.x, box.max.y - box.min.y];
  [[size[0], D.width, 'width over the guards'], [size[1], D.length, 'length'], [box.min.z, D.lugLow, 'lowest point']].forEach(([got, want, what]) => { if (!(Math.abs(got - want) < 0.05)) report.warnings.push(`case: its ${what} is ${got.toFixed(2)}, not ${want}`); });
  return { group, buttons };
}
/** Turns a surface round an axis along x so that it faces the axis. */
function inside(g, [, y, z]) {
  const P = g.attributes.position, N = g.attributes.normal, x = g.index.array, out = [];
  for (let i = 0; i < P.count; i++) N.setXYZ(i, 0, ...unit([y - P.getY(i), z - P.getZ(i)]));
  for (let i = 0; i < x.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(P, x[i + k])), f = b.clone().sub(a).cross(c.clone().sub(a)), m = new THREE.Vector3().fromBufferAttribute(N, x[i]);
    out.push(...(f.dot(m) > 0 ? [x[i], x[i + 1], x[i + 2]] : [x[i], x[i + 2], x[i + 1]]));
  }
  return geometry([...P.array], [...N.array], [...g.attributes.uv.array], out, null);
}
