// The outside panels: fenders and nose, hood, doors, quarters, tailgate, windshield frame, roof, hardtop and flares.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { panel, knots, mirrorZ, jamb } from '../panel.js';
import * as D from './dims.js';
import { merge, plate } from '../shapes.js';
import { drape } from '../bag.js';

const { SEAM, FLARE_F, FLARE_R } = D;
/** The height in a seam list turned into the way along the skin: the same below 700 on every panel, more where the fender turns over. */
export const vOfFender = (x, y) => { let lo = D.TURN, hi = D.FENDER_END; if (y <= lo) return y; const o = [0, 0]; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; D.fenderSection(x, m, o); if (o[1] < y) lo = m; else hi = m; } return lo; };
const rev = (a) => [...a].reverse();
/** Points of a polyline between two places along it. */
const between = (L, x0, x1) => { const at = (x) => { for (let i = 0; i < L.length - 1; i++) if ((L[i][0] - x) * (L[i + 1][0] - x) <= 0) { const t = (x - L[i][0]) / (L[i + 1][0] - L[i][0] || 1); return [x, D.lerp(L[i][1], L[i + 1][1], t)]; } return null; }; return [at(x0), ...L.filter(p => p[0] > Math.min(x0, x1) + 4 && p[0] < Math.max(x0, x1) - 4), at(x1)].filter(Boolean); };
/** A smooth line through traced points, `n` even steps: a traced outline still carries its pixels, a stamped edge does not. */
export function fair(P, n) {
  const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const X = D.spline(P.map((p, i) => [s[i], p[0]])), Y = D.spline(P.map((p, i) => [s[i], p[1]])), L = s[s.length - 1];
  let out = Array.from({ length: n + 1 }, (_, i) => [X(L * i / n), Y(L * i / n)]);
  for (let k = 0; k < 6; k++) out = out.map((p, i) => (i && i < n ? [0, 1].map(d => p[d] * 0.5 + (out[i - 1][d] + out[i + 1][d]) * 0.25) : p));
  return out;
}

/** The vent panel in each front fender: its free edge from the flare up and round to the flare again, in the fender's own (x, v). */
export const VENT = (() => {
  const top = vOfFender(150, 832), foot = vOfFender(200, 738), edge = [[35, 727], [-6, 772], [-30, vOfFender(-30, 814)], [-14, top + 3], [341, top + 3], [386, vOfFender(386, 772)], [422, 697], [404, 655]];
  return { top, foot, edge, outline: () => { const arc = fair(FLARE_F.seam, 120).filter((p, i) => i % 3 === 0 && p[0] > 45 && p[0] < 396); return [...arc.slice(0, 0), ...arc, ...[...edge].reverse().map(([x, v], i) => [x, v, i && i < 7 ? 8 : 0])]; } };
})();

// ---- the flares, separate mouldings: a short collar against the body, a flat shelf sloping out, a crisp crest, and an upright face down to the lip.
// Across, s runs 0 to 1 from the line on the body to the lip; the corners between the flats are rounded, not the flats themselves.
const CAGE = [[0, 0.028], [0.17, 0.07], [0.745, 0.945], [1, 1]];       // [way down in the side view, way out] [R] off Ford's front view
const flareSection = (() => {                                          // the cage with its two corners turned as true curves, by even steps of length
  const [A, B, C, D3] = CAGE, k = 1.25, len = (p, q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * k), mix = (p, q, t) => [D.lerp(p[0], q[0], t), D.lerp(p[1], q[1], t)], P = [];
  const corner = (p, c, q, r1, r2) => { const a = mix(c, p, r1 / len(c, p)), b = mix(c, q, r2 / len(c, q)); for (let i = 0; i <= 16; i++) { const t = i / 16; P.push(mix(mix(a, c, t), mix(c, b, t), t)); } };
  P.push(A); corner(A, B, C, 0.13, 0.20); corner(B, C, D3, 0.10, 0.10); P.push(D3);
  const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + len(P[i], P[i - 1])); const L = s[s.length - 1];
  return (t, o) => { const w = Math.max(0, Math.min(1, t)) * L; let i = 0; while (i < P.length - 2 && s[i + 1] < w) i++; const f = (w - s[i]) / (s[i + 1] - s[i]); o[0] = D.lerp(P[i][0], P[i + 1][0], f); o[1] = D.lerp(P[i][1], P[i + 1][1], f); return o; };
})();
export function flareSurface(F) {
  const n = 120, seam = fair(F.seam, n), lip = fair(F.lip, n), len = seam.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - seam[i - 1][0], p[1] - seam[i - 1][1]) : 0), 0), wide = 250, c = [0, 0];
  const at = (L, t) => { const f = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(n, i + 2)]; return [0, 1].map(m => b[m] + 0.5 * k * (c[m] - a[m] + k * (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m] + k * (3 * (b[m] - c[m]) + d[m] - a[m])))); };
  const surf = (u, v, o) => {
    const t = u / len, S = at(seam, t), L = at(lip, t), z0 = D.sideZ(Math.min(3560, Math.max(-440, S[0])), S[1]) + 1, z1 = F.out(L[0]); flareSection(v / wide, c);
    const chin = F.chin === 'front' ? u : len - u, tuck = 0.55 * D.hinge(46 - chin, 4) * Math.min(1, c[1] * 1.6);                                        // the free end turns under
    o[0] = D.lerp(S[0], L[0], c[0]); o[1] = D.lerp(S[1], L[1], c[0]); o[2] = D.lerp(z0, z1, c[1]) - tuck; return o;
  };
  return { surf, len, wide, uAt: (x) => { let best = 0, d = 1e9; for (let i = 0; i <= n; i++) { const e = Math.abs(seam[i][0] - x); if (e < d) { d = e; best = i; } } return best / n * len; } };
}

export function buildBody(M, { note = () => {}, plain = false } = {}) {
  const G = new THREE.Group(); G.name = 'body';
  const add = (name, g, mat, two = true) => { const m = new THREE.Mesh(two ? merge([g, mirrorZ(g)]) : g, mat); m.name = name; G.add(m); return m; };
  const say = (n) => (s) => note(`${n}: ${s}`);
  const seamF = SEAM.front.map(([x, y]) => [x, vOfFender(x, y)]), arcF = fair(FLARE_F.seam, 120).filter((_, i) => i % 3 === 0), arcR = fair(FLARE_R.seam, 120).filter((_, i) => i % 3 === 0);      // the very line the flares start from

  // front fender and the strip under the lamps, one pressing: side, corner and nose
  {
    const under = 366, uMid = D.uOfNose(0), top = D.FENDER_END, lampSide = D.uOfNose(560);
    const o = [[uMid - 12, under], [D.uOfNose(500), under], [D.NOSE.x - 150, under - 2, 20], [-484, under + 2, 12], [-464, 440, 10], ...arcF.slice(2, -1).filter(p => p[0] < 28), ...VENT.edge.map(([x, v], i) => [x, v, i && i < 7 ? 8 : 0]), ...arcF.slice(2, -1).filter(p => p[0] > 410), [700, 126], ...seamF.slice(0, -1), [690, vOfFender(690, 851), 0], [606, vOfFender(606, 852), 10], [562, vOfFender(562, 893), 10], [500, vOfFender(500, 898), 6], [486, top, 0], [D.NOSE.x - 200, top, 4], [D.NOSE.x - 196, 760, 20], [D.NOSE.x - 150, 640, 60], [D.NOSE.x - 178, 456, 40], [D.uOfNose(640), 437, 16], [D.uOfNose(440), 409, 16], [uMid - 12, 407]];
    const g = panel({ surf: D.fender, outline: o, ku: knots(uMid - 14, 760, 46), kv: knots(100, top, 40, [[820, 118, 12]]), corner: 0, gap: 2, roll: 3, flange: 16, note: say('fender') });
    add('fender', g, M.paint);
  }
  // hood, open at the back where the black insert sits
  {
    const Z = D.HOOD.z, w = 2 * Z, U = D.HOOD.len, at = ([x, z, r], k) => [D.uOfHood(x, z), Z - k * z, r], cut = plain ? [] : [[U - 1, Z - 536, 4], ...D.INSERT.map(p => at(p, 1)), ...[...D.INSERT].reverse().map(p => at(p, -1)), [U - 1, Z + 536, 4]];
    const g = panel({ surf: D.hood, outline: [[2, 1, 6], [U - 3, 1, 20], ...cut, [U - 3, w - 1, 20], [2, w - 1, 6]], ku: knots(0, U, 50, [[34, 33, 8]]), kv: knots(0, w, 60, [[126, 124, 12], [250, 66, 7], [w - 126, 124, 12], [w - 250, 66, 7]]), gap: 1.6, roll: 4, flange: 22, side: 1, note: say('hood') });
    add('hood', g, M.paint, false);
  }
  const kvSide = knots(100, 960, 48, [[D.CREASE_Y, 16, 7], [703, 62, 24], [D.GROOVE_Y + 9, 10, 5], [860, 50, 4]]), scoop = (x) => [x, 80, 30];
  // doors
  {
    const o = [...rev(SEAM.front).slice(1, -1), [724, D.SILL, 14], [1755, D.SILL, 14], ...SEAM.mid.slice(1, -1), [1770, D.BELT, 4], [711, D.BELT, 4]].map(p => [...p]);
    add('door-front', panel({ surf: D.shell, outline: o, ku: knots(660, 1780, 60, [scoop(D.HANDLES[0])]), kv: kvSide, corner: 0, note: say('front door') }), M.paint);
    const arc = between(arcR, 2664, 2317);
    const r = [...rev(SEAM.mid).slice(1, -1), [1755, D.SILL, 14], [2314, D.SILL, 10], ...arc.filter(p => p[1] > 150).sort((a, b) => a[0] - b[0]).slice(0, -1), ...SEAM.rear.slice(0, -1), [2652, D.BELT_REAR, 6], [D.KICK[1][0], D.BELT_REAR, 10], [D.KICK[0][0], D.BELT, 10], [1770, D.BELT, 4]].map(p => [...p]);
    add('door-rear', panel({ surf: D.shell, outline: r, ku: knots(1730, 2680, 60, [scoop(D.HANDLES[1])]), kv: kvSide, corner: 0, note: say('rear door') }), M.paint);
  }
  // quarter: from the rear door round the corner to the tailgate
  const GATE = 644;
  {
    const uG = D.uOfZ(GATE), lampIn = D.uOfZ(694);
    const o = [[2652, 930, 4], ...rev(SEAM.rear).slice(1), ...arcR.filter(p => p[0] > 2672 && p[1] > 360), [3603, 330, 10], [uG, 316, 6], [uG, 930, 6]];
    const lamp = [[3650, 470, 12], [lampIn, 462, 16], [lampIn, 797, 16], [3626, 792, 12], [3622, 640, 40]];
    add('quarter', panel({ surf: D.shell, outline: o, holes: plain ? [] : [lamp], ku: knots(2640, uG, 60, [[2716, 76, 9], [3625, 100, 14]]), kv: knots(300, 940, 48, [[880, 58, 5], [476, 20, 5], [814, 6, 4], [D.GROOVE_Y, 14, 9]]), corner: 0, note: say('quarter') }), M.paint);
    add('gate', panel({ surf: D.shell, outline: [[uG, 323, 6], [D.uOfZ(578), 297, 14], [D.uOfZ(-578), 297, 14], [D.uOfZ(-GATE), 323, 6], [D.uOfZ(-GATE), 930, 8], [uG, 930, 8]], ku: knots(uG, D.uOfZ(-GATE), 80, [[D.uOfZ(515), 62, 6]]), kv: knots(300, 940, 60, [[476, 20, 5], [814, 6, 4], [634, 60, 6]]), note: say('gate') }), M.paint, false);
  }
  // windshield frame
  {
    const S = D.SHIELD, e = S.z + S.len + 26, top = S.head + S.turn, hole = [[-694, 951, 34], [694, 951, 34], [632, 1350, 46], [-632, 1350, 46]];
    const o = [[-e, 893, 4], [e, 893, 4], [e, top - 26, 4], [S.z + 60, top, 8], [-S.z - 60, top, 8], [-e, top - 26, 4]];
    add('shield-frame', panel({ surf: D.shield, outline: o, holes: [hole], ku: knots(-e, e, 70, [[700, 90, 12], [-700, 90, 12]]), kv: knots(885, top, 60, [[S.head + 45, 50, 9]]), gap: 1, roll: 4, flange: 20, side: 1, corner: 0, note: say('windshield frame') }), M.paint, false);
    add('shield-glass', panel({ surf: D.shield, outline: hole.map(([x, y, r]) => [x, y, r]), ku: knots(-700, 700, 90), kv: knots(940, 1345, 70), gap: 5, roll: 1, flange: 5, side: 1, lift: -6, note: say('windshield') }), M.glass, false);
  }
  // roof: two front panels split down the middle, one second panel, and the lid of the hardtop
  {
    const R = D.ROOF, W = R.z + R.len, kv = knots(-W, W, 80, [...[63, 311, 439].flatMap(z => [[z, 7, 4], [-z, 7, 4]]), [553, 14, 6], [-553, 14, 6], [710, 98, 10], [-710, 98, 10]]), low = 0.2;
    const mk = (n, o, two) => add(n, panel({ surf: D.roof, outline: o, ku: knots(1040, 3545, 90, [[3470, 74, 12], [1130, 80, 6]]), kv, gap: 2, roll: 4, flange: 24, side: -1, corner: 4, note: say(n) }), M.roof, two);
    mk('roof-front', [[1108, 0], [R.seam1, 0], [R.seam1, W], [1072, W], [1090, R.z]], true);
    const bow = (k) => [520, 480, 430, 380, 320, 250, 160, 60].map(z => [R.seam2 + R.bow * (1 - D.smooth(290, 565, z)), z]), edge = (e) => [[R.seam2, -e], [R.seam2, -548], ...bow().map(([x, z]) => [x, -z]), ...rev(bow()), [R.seam2, 548], [R.seam2, e]];
    mk('roof-middle', [[R.seam1, -W], ...edge(W), [R.seam1, W]], false);
    const L = R.z + 104;
    mk('roof-lid', [[3490, -L], [3531, -596, 14], [3531, 596, 14], [3490, L], ...rev(edge(L))], false);
  }
  // hardtop: sides round the corners, with the quarter windows and the frame of the rear glass
  {
    const q = [[2722, 968, 26], [3410, 966, 34], [3380, 1338, 34], [2706, 1341, 26]], uC = D.uOfZ2(646), glassTop = 1344;
    const o = [[2655, 931, 4], [D.uOfZ2(0), 931], [D.uOfZ2(0), 941], [uC, 941, 24], [D.uOfZ2(612), glassTop, 34], [D.uOfZ2(0), glassTop], [D.uOfZ2(0), 1394], [2566, 1396, 4], [2536, 1340, 6], [2556, 931, 4]];
    add('hardtop', panel({ surf: D.topShell, outline: o, holes: [q], ku: knots(2530, D.uOfZ2(0), 70, [[3537, 110, 14]]), kv: knots(925, 1400, 60, [[1370, 28, 5]]), corner: 0, gap: 1.5, roll: 3, note: say('hardtop') }), M.roof);
    add('quarter-glass', panel({ surf: D.topShell, outline: q, ku: knots(2700, 3420, 90), kv: knots(960, 1345, 80), gap: 4, roll: 1, flange: 5, lift: -5, note: say('quarter glass') }), M.tint);
    add('rear-glass', panel({ surf: D.topShell, outline: [[uC, 941, 24], [D.uOfZ2(-646), 941, 24], [D.uOfZ2(-612), glassTop, 34], [D.uOfZ2(612), glassTop, 34]], ku: knots(uC, D.uOfZ2(-646), 100), kv: knots(935, 1350, 80), gap: 3, roll: 1.5, flange: 6, lift: 2, note: say('rear glass') }), M.tint, false);
  }
  // door glass with its dark frames
  {
    const surf = (u, v, o) => { o[0] = u; o[1] = v; o[2] = D.glassZ(u, v) - 4; return o; }, kv = knots(870, 1345, 80), lean = (y) => 0.645 * (y - 941);
    const F = [[790 + lean(893) - 0, 893, 4], [1757, 893, 4], [1776, 1333, 4], [1070, 1333, 10]], Fh = [[836 + lean(905), 905, 12], [1652, 905, 10], [1700, 1315, 14], [1100, 1315, 20]];
    add('door-frame-front', panel({ surf, outline: F, holes: [Fh], ku: knots(740, 1780, 100), kv, gap: 1.5, roll: 3, note: say('front door frame') }), M.trim);
    add('door-glass-front', panel({ surf, outline: Fh, ku: knots(740, 1780, 120), kv, gap: -2, roll: 0.5, flange: 3, lift: -9, note: say('front door glass') }), M.glass);
    const R = [[1761, 893, 4], [2466, 893, 8], [2545, 941, 8], [2531, 1333, 4], [1780, 1333, 4]], Rh = [[1828, 906, 10], [2450, 906, 10], [2512, 948, 14], [2500, 1315, 14], [1826, 1315, 14]];
    add('door-frame-rear', panel({ surf, outline: R, holes: [Rh], ku: knots(1750, 2560, 100), kv, gap: 1.5, roll: 3, note: say('rear door frame') }), M.trim);
    add('door-glass-rear', panel({ surf, outline: Rh, ku: knots(1750, 2560, 120), kv, gap: -2, roll: 0.5, flange: 3, lift: -9, note: say('rear door glass') }), M.tint);
    const belt = (n, o) => add(n, panel({ surf: (u, v, p) => { p[0] = u; p[1] = v; p[2] = D.lerp(D.sideZ(u, 879), D.glassZ(u, 893), D.smooth(874, 896, v)) + 3; return p; }, outline: o, ku: knots(700, 2560, 120), kv: knots(870, 945, 8), gap: 0.5, roll: 2, flange: 8, note: say(n) }), M.trim);
    belt('belt-front', [[716, 880, 2], [1763, 880, 2], [1763, 897, 2], [728, 897, 2]]); belt('belt-rear', [[1767, 880, 2], [2470, 880, 2], [2470, 897, 2], [1767, 897, 2]]);
  }
  // flares
  for (const [n, F] of [['flare-front', FLARE_F], ['flare-rear', FLARE_R]]) {
    const S = flareSurface({ ...F, chin: n === 'flare-front' ? 'front' : 'rear' }), ku = knots(0, S.len, 34, [[n === 'flare-front' ? 46 : S.len - 46, 16, 4]]), kv = knots(0, S.wide, 24, [[48, 34, 6], [186, 26, 8]]), mk = (name, o) => add(name, panel({ surf: S.surf, outline: o, ku, kv, gap: 1, roll: 4, flange: 26, side: -1, corner: 2, steps: 3, note: say(name) }), M.flare);
    if (n === 'flare-front') mk(n, [[3, 2], [S.len - 3, 2], [S.len - 3, S.wide, 8], [3, S.wide, 30]]);
    else { const u = S.uAt(2664); mk('flare-door', [[3, 2], [u, 2], [u, 110, 30], [3, 118]]); mk(n, [[u + 1, 2], [S.len - 3, 2], [S.len - 3, S.wide, 30], [3, S.wide, 8], [3, 121], [u + 1, 113, 30]]); }
  }
  // what stands behind the gaps
  {
    const J = [], both = (o) => { const g = jamb(o); J.push(g, mirrorZ(g)); }, one = (o) => J.push(jamb(o)), R = D.ROOF, W = R.z + R.len;
    both({ surf: D.shell, line: SEAM.front.filter(p => p[1] < 850), deep: 24 }); both({ surf: D.shell, line: SEAM.mid.filter(p => p[1] < 850), deep: 24 });
    both({ surf: D.shell, line: [...SEAM.rear.slice(0, -1), [2653, 905]], deep: 24 });
    both({ surf: D.shell, line: [[D.uOfZ(GATE), 330], [D.uOfZ(GATE), 905]], deep: 24 });
    both({ surf: D.fender, line: [[-560, 905], [0, 915], [480, 915]], deep: 26, wide: 26 });
    for (const L of [arcF.slice(1, -1), arcR.slice(1, -1)]) both({ surf: D.shell, line: L.map(([x, y]) => [Math.min(3590, Math.max(-440, x)), y]), deep: 16, wide: 26, step: 60 });
    both({ surf: D.topShell, line: [[2560, 950], [2556, 1325]], deep: 24 });
    one({ surf: D.roof, line: [[R.seam1, -W + 30], [R.seam1, W - 30]], deep: 26, side: -1, wide: 44 }); one({ surf: D.roof, line: [[1120, 0], [R.seam1, 0]], deep: 26, side: -1 });
    const bow = [600, 560, 500, 430, 380, 320, 250, 160, 60, 0].map(z => [R.seam2 + R.bow * (1 - D.smooth(290, 565, z)), z]); one({ surf: D.roof, line: [[R.seam2, -W + 30], ...bow.map(([x, z]) => [x, -z]), ...rev(bow).slice(1), [R.seam2, W - 30]], deep: 26, side: -1, wide: 44 });
    // the rails above the doors and the hardtop, the belt under the glass, the frame around each fixed window
    const wall = (surf, pts) => both({ surf, line: pts, deep: 22, wide: 30 });
    wall((u, v, o) => { o[0] = u; o[1] = v; o[2] = D.glassZ(Math.min(u, 3400), v); return o; }, [[1080, 1348], [2560, 1348]]);
    wall(D.topShell, [[2560, 1392], [D.uOfZ2(0), 1392]]); wall(D.topShell, [[2560, 930], [D.uOfZ2(0), 930]]);
    wall((u, v, o) => { o[0] = u; o[1] = v; o[2] = D.glassZ(u, v) - 6; return o; }, [[760, 884], [2470, 884], [2560, 932]]);
    wall(D.topShell, [[2722, 962], [3414, 960], [3384, 1344], [2702, 1347], [2722, 962]]); wall(D.topShell, [[D.uOfZ2(0), 938], [D.uOfZ2(650), 938], [D.uOfZ2(616), 1348], [D.uOfZ2(0), 1348]]);
    const S = [[-697, 948], [697, 948], [635, 1353], [-635, 1353], [-697, 948]]; one({ surf: D.shield, line: S, deep: 22, wide: 22 });
    // the header is three pieces: two thin joints at each side
    const seams = []; for (const u of [484, 541]) for (const s of [1, -1]) seams.push(drape(plate([[s * u - 1.5, 1358, 0], [s * u + 1.5, 1358, 0], [s * u + 1.5, 1400, 0], [s * u + 1.5, 1452, 0], [s * u - 1.5, 1452, 0], [s * u - 1.5, 1400, 0]], 0.5, { e: 0.2, corner: 0, n: 1 }), D.shield)); J.push(...seams);
    add('jambs', merge(J), M.dark, false);
  }
  // on the roof: rubber plugs where the raised bands meet a joint, and notches in the side rails [R]
  if (!plain) {
    const N = [], R = D.ROOF, bowed = (z) => R.seam2 + R.bow * (1 - D.smooth(290, 565, Math.abs(z)));
    for (const [z0, z1] of [[-63, 63], [311, 439], [-439, -311]]) for (const at of [() => R.seam1, bowed]) N.push(drape(plate([[at(z0) - 30, z0, 0], [at(z0) + 5, z0, 0], [at(z1) + 5, z1, 0], [at(z1) - 30, z1, 0]], 4, { e: 1.5, corner: 0, n: 2 }), D.roof, -1));
    for (const [a, b] of [[2604, 2729], [3164, 3328]]) for (const s of [1, -1]) N.push(drape(plate([[a, s * 534, 0], [a + 40, s * 569, 0], [b, s * 569, 0], [b - 40, s * 534, 0]], 1.5, { e: 0.6, corner: 0, n: 1 }), D.roof, -1));
    add('roof-plugs', merge(N), M.gloss, false);
  }
  // the panels' other side, seen through the glass: dark lining
  if (!plain) for (const m of [...G.children]) if (/^(roof|hardtop|shield-frame|door-frame|door-front|door-rear|quarter$|gate)/.test(m.name)) { const o = new THREE.Mesh(m.geometry, M.lining); o.name = m.name + ' inside'; G.add(o); }
  return G;
}
