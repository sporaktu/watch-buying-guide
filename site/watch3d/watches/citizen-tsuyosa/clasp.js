// The Tsuyosa's clasp, closed: a satin cover with two push buttons, the two thin blades folded under it, the box at the blade's end, and
// the pieces of the bracelet that run into it from each side. Built in the clasp's own frame: x as the watch's (the crown is on +x),
// u along the band from the 12 o'clock half's last pin toward the 6 half's, v out from the wrist. PX turns the side picture
// (abtw_usmkt ...-14.jpg) into (u, v) by its two end pins, so every [px] below can be laid on that picture again.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly } from '../../kit/geo.js';
import { normals2, polyGap, densify } from '../../kit/link.js';
import { BAND, solveBand, outerY, centreY, place } from './band.js';
import { NAME, NAME_W } from './logo.js';
import { mesher, surf, sheet, plate, ribbon, bar, dark, darkBar } from './links.js';
import { HALF, HAIR, smoothMoon } from './bracelet.js';

const PIN_A = [1598, 711], PIN_B = [1513, 1420], SPAN = Math.hypot(PIN_B[0] - PIN_A[0], PIN_B[1] - PIN_A[1]);
const DU = [(PIN_B[0] - PIN_A[0]) / SPAN, (PIN_B[1] - PIN_A[1]) / SPAN], MM = SPAN / BAND.clasp;    // 24.8 px to the mm
const PX = ([x, y]) => { const a = x - PIN_A[0], b = y - PIN_A[1]; return [(a * DU[0] + b * DU[1]) / MM, (a * DU[1] - b * DU[0]) / MM]; };
const px = (list) => list.map(PX);

// ---- sizes ------------------------------------------------------------------------------------------------------------------------
const LINK = 8.95;                         // half the width of the pieces that run in: BAND.widthClasp less a hair
const TOPX = 8.95, WALLX = 9.6, WALL = 0.6;   // [R] half widths of the cover's flat top (17.9 on the wrist picture) and at its side walls (19.2); [E] the sheet
const ARC = { u: 16.85, v: -51.921, r: 57.566 };   // [R] the cover's top line: a circle through ten points of the side picture, within 0.04; 22 degrees from end to end
const S0 = -14.86, S1 = 8.95, SEND = 9.95; // [R] along that circle, from its crest: the square 12 end, where the side walls run out, and the lip's end at its sides
const DROOP = 0.3;                         // [R] the last 2 mm fall this much under the circle
const SHOULDER = 1.5;                      // [R] the polished shoulder between the top's edge and the side wall, as deep as this
const LIP = { bow: 0.95, deep: 1.65, nose: 0.62 };   // [R] the 6 end is bowed in plan, a rounded nose 1.65 deep
// The side wall's lower edge as [distance along the circle, depth under it] [R]
const LOW = [[-14.86, 3.2], [-14.8, 3.66], [-14.54, 4.26], [-14.11, 4.65], [-13.51, 4.79], [-11.32, 5.02], [-8.62, 5.19], [-6.41, 5.34], [-4.4, 5.41], [-2.16, 5.49], [0.3, 5.5], [2.32, 5.46],
  [4.07, 5.37], [5.3, 5.2], [5.93, 4.98], [6.29, 4.65], [6.5, 4.27], [6.6, 3.88], [6.64, 3.45], [6.7, 2.96], [6.83, 2.59], [7.11, 2.31], [7.62, 2.1], [8.3, 1.94], [8.95, 1.6]];
const HOLES = [[-13.55, 2.67, true], [-11.1, 2.89, false], [-8.55, 3.02, false], [4.43, 3.7, true]], HOLE_R = 0.48, TIP_R = 0.36;    // [R] three for the spring bar, which sits in the first, and the pivot
const SLOT = { s: [-4.9, 1.52], d: [2.2, 3.65], r: 0.42 };              // [R] 6.4 by 1.45
const BUTTON = { gap: 0.12, out: [0.5, 1.12], r: 0.22 };                // [R] it stands out 0.5 at its ends and 1.1 in the middle (maker's back, wrist picture)
const NAME_CAP = 2.1, NAME_S = 3.75;       // [R] CITIZEN 12.5 wide: capitals 2.1, their feet this far along the circle; the tops are toward the lip, 3.9 mm from it (wrist picture)

// The prongs of the two run-in pieces, the box's ears and the blades, on the picture [px]
const RUN_A = [[1569, 702], [1571, 780], [1573.5, 862], [1661, 862], [1662, 830], [1658, 775], [1655, 752], [1651, 735], [1645, 720], [1636, 707], [1625, 695], [1612, 684], [1600, 678], [1590, 677], [1580, 680], [1572.5, 688]];
const RUN_B = [[1511, 1292], [1503, 1345], [1484, 1420], [1482.5, 1433], [1488, 1446], [1497, 1453.5], [1506, 1455.5], [1515, 1454], [1527, 1448], [1541, 1437], [1554, 1425], [1565, 1411], [1573, 1395], [1580, 1375], [1586, 1350],
  [1590, 1325], [1590.5, 1312], [1587, 1304], [1579, 1300.5], [1560, 1296]];
const EAR = [[1497, 1271], [1478, 1335], [1484, 1341], [1497, 1344.5], [1548, 1354], [1560, 1352.5], [1570, 1345], [1577, 1334], [1580, 1318], [1577, 1301], [1570, 1290.5], [1558, 1285]];
const BOX_PIN = [1552, 1318], PIVOT = [1580, 1233], HINGE = [1437, 437];
const LOWER = [[1415, 452], [1424, 472], [1437, 492], [1452, 515], [1469, 545], [1485, 580], [1500, 616], [1513, 655], [1523, 693], [1532, 730], [1539, 770], [1544, 812], [1547, 855], [1548.5, 900], [1549, 950], [1548, 1000], [1545, 1040],
  [1539, 1080], [1531, 1122], [1521, 1165], [1511, 1210], [1500, 1255], [1489, 1298], [1480, 1335]];
const UPPER = [[1455, 463], [1466, 473], [1477, 490], [1488, 514], [1500, 545], [1513, 584], [1525, 624], [1535, 664], [1543, 700], [1549, 735], [1555, 775], [1561, 815], [1566, 860], [1570, 910], [1573, 960], [1575, 1010], [1577, 1060], [1579, 1120], [1580, 1180], [1580, 1233]];
const BLADE = { lower: 0.46, upper: 0.42 };                             // [R] thickness, 0.3 to 0.5 on the side pictures
const lowerHalf = (f) => 6.4 + 1.9 * Math.min(1, f / 0.62);              // [R] roughly, off the picture of it open: 13 wide at the hinge, 16.6 at the box
const PLATE = [[1547, 1016], [1560, 1022], [1603, 1030], [1590, 1163], [1548, 1171], [1520, 1171]];                    // [R] the button's foot, seen between cover and blade

// ---- the cover's own coordinates: s along the circle, d under it --------------------------------------------------------------------
const droop = (s) => DROOP * Math.max(0, (s - 7.9) / 2) ** 2;
const onArc = (s, d) => { const t = s / ARC.r, r = ARC.r - d - droop(s); return [ARC.u + r * Math.sin(t), ARC.v + r * Math.cos(t)]; };
const outAt = (s) => [Math.sin(s / ARC.r), Math.cos(s / ARC.r)];          // out of the cover at s, in (u, v)
const lineAt = (list, s) => { let i = 1; while (i < list.length - 1 && s > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))); };
const lowAt = (s) => lineAt(LOW, s);

/** A smooth line through points, `m` steps between two. */
const curve = (p, m = 4) => {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < m; k++) { const t = k / m; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  return [...out, p[p.length - 1]];
};

/** A blade: a strip of sheet along a line of (u, v), its long edges eased, both its ends closed. Returns its two outlines. */
function blade(K, line, thick, half) {
  const n = line.length, len = [0], e = 0.09, h = thick / 2;
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const nor = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const w = (i) => half(len[i] / len[n - 1]), at = (i, x, z) => [x, line[i][0] + nor[i][0] * z, line[i][1] + nor[i][1] * z];
  for (const s of [-1, 1]) {
    K.add('satin', sheet(n, 5, (i, j, o) => { [o[0], o[1], o[2]] = at(i, (w(i) - e) * (j / 2 - 1), s * h); }, (i, j, t) => { t[0] = len[i]; t[1] = w(i) * (j / 2 - 1) + 20 * s; }, (x, u, v) => { let b = 0, m = 9; for (let i = 0; i < n; i += 3) { const d = Math.hypot(line[i][0] - u, line[i][1] - v); if (d < m) { m = d; b = i; } } return [0, s * nor[b][0], s * nor[b][1]]; }));
    for (const t of [-1, 1]) K.add('satin', sheet(n, 2, (i, j, o) => { [o[0], o[1], o[2]] = at(i, s * (j ? w(i) : w(i) - e), t * (j ? h - e : h)); }, (i, j, q) => { q[0] = len[i]; q[1] = j * 0.1; }, [s, 0, 0]));
    K.add('satin', sheet(n, 2, (i, j, o) => { [o[0], o[1], o[2]] = at(i, s * w(i), (j ? 1 : -1) * (h - e)); }, (i, j, q) => { q[0] = len[i]; q[1] = j * thick; }, [s, 0, 0]));
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]]) K.add('satin', sheet(2, 2, (a, b, o) => { [o[0], o[1], o[2]] = at(i, (a ? 1 : -1) * w(i), (b ? 1 : -1) * h); }, (a, b, q) => { q[0] = a; q[1] = b; }, [0, s * nor[i][1], -s * nor[i][0]]));
  return [...line.map((p, i) => [p[0] - nor[i][0] * h, p[1] - nor[i][1] * h]), ...line.map((p, i) => [p[0] + nor[i][0] * h, p[1] + nor[i][1] * h]).reverse()];
}

/** The cover: a flat satin top with a crisp edge, a polished shoulder, polished side walls with their holes, and the rounded lip. */
function cover(K, F) {
  // a cross-section, from the middle to the wall: [x, depth]
  const sh = Array.from({ length: 7 }, (_, i) => { const a = (30 + 60 * i / 6) * Math.PI / 180; return [TOPX + (WALLX - TOPX) * (Math.sin(a) - 0.5) / 0.5, 0.02 + (SHOULDER - 0.02) * (Math.cos(Math.PI / 6) - Math.cos(a)) / Math.cos(Math.PI / 6)]; });
  const flat = [-1, -0.98, -0.66, -0.33, 0, 0.33, 0.66, 0.98, 1].map(f => [f * TOPX, 0.02 * f * f]);
  const sRows = [...Array.from({ length: 30 }, (_, i) => S0 + (S1 - S0) * i / 29)];
  const nose = Array.from({ length: 13 }, (_, i) => Math.PI * i / 12);
  // beyond S1 the section is drawn in to a rounded nose, further out in the middle than at the sides
  const row = (i, [x, d]) => {
    if (i < sRows.length) return onArc(sRows[i], d);
    const f = Math.abs(x) / TOPX, q = d / SHOULDER, end = SEND + LIP.bow * (1 - Math.min(1, f) ** 2) - 0.65 * q * q, nz = LIP.nose * (1 - 0.6 * q), k = i - sRows.length;
    if (k < 3) return onArc(S1 + (end - nz - S1) * (k + 1) / 4, d);
    const a = nose[k - 3], half = (LIP.deep - d) / 2;
    return onArc(end - nz + nz * Math.sin(a), d + half * (1 - Math.cos(a)));
  };
  const rows = sRows.length + 3 + nose.length, sAt = (i) => (i < sRows.length ? sRows[i] : S1 + (i - sRows.length) * 0.22);
  const put = (name, cols, out) => K.add(name, sheet(rows, cols.length, (i, j, o) => { const p = row(i, cols[j]); o[0] = cols[j][0]; o[1] = p[0]; o[2] = p[1]; }, (i, j, t) => { t[0] = sAt(i) + 30; t[1] = cols[j][0] + 12 + cols[j][1]; }, out));
  put('brushed', flat, [0, 0, 1]);
  for (const s of [-1, 1]) put('polished', sh.map(([x, d]) => [s * x, d]), [s, 0, 0.3]);
  // the inside: the same section, a sheet's thickness in; and the 12 end's edge, the wall's own thickness and the lip's underside
  const xi = WALLX - WALL, inside = [[xi, 1.6], [xi - 0.25, 1.0], [xi - 0.8, 0.68], [0, WALL]], ins = [...inside, ...inside.slice(0, -1).reverse().map(([x, d]) => [-x, d])];
  const iRows = [...sRows, SEND - 0.35];
  K.add('brushedAO', sheet(iRows.length, ins.length, (i, j, o) => { const p = onArc(iRows[i], ins[j][1]); o[0] = ins[j][0]; o[1] = p[0]; o[2] = p[1]; }, (i, j, t) => { t[0] = iRows[i]; t[1] = ins[j][0]; }, [0, 0, -1], { grey: 0.5 }));
  K.add('brushedAO', sheet(2, 9, (i, j, o) => { const x = xi * (j / 4 - 1), p = onArc(i ? SEND - 0.35 : SEND + LIP.bow * (1 - (j / 4 - 1) ** 2) - LIP.nose, i ? WALL : LIP.deep); o[0] = x; o[1] = p[0]; o[2] = p[1]; }, (i, j, t) => { t[0] = i; t[1] = j; }, [0, -1, -0.3], { grey: 0.55 }));
  const full = [...sh.slice().reverse().map(([x, d]) => [-x, d]), ...flat.slice(1, -1), ...sh], inner = full.map(([x, d]) => { const f = Math.abs(x) / WALLX; return [x * xi / WALLX, d + WALL * (1 - f ** 6)]; });
  const [en, eu] = [outAt(S0), (s) => [-Math.cos(s / ARC.r), Math.sin(s / ARC.r)]];
  K.add('polished', surf(full.length, 2, (i, j) => { const c = (j ? inner : full)[i], p = onArc(S0, c[1]); return [c[0], p[0], p[1], 0, ...eu(S0)]; }));
  void en;

  for (const s of [-1, 1]) {
    const N = (a, d) => { const o = outAt(a), l = -0.05 * (d - 3.3) / 2, m = 0.035 * (a + 3) / 9; return [s, l * o[0] + m * o[1], l * o[1] - m * o[0]]; };      // [E] a wall's polish is not dead flat: the normals lean 2 to 3 degrees at its rim
    const V = (a, d, x = WALLX, more = null) => { const p = onArc(a, d), n = more || N(a, d); return [s * x, p[0], p[1], ...n, a / 9, d / 9, 1]; };
    // blocks along the wall, those with a hole drawn round it
    const cuts = [...HOLES.map(([a, d]) => ({ a: a - 0.95, b: a + 0.95, ring: Array.from({ length: 24 }, (_, i) => [a + HOLE_R * Math.cos(i / 12 * Math.PI), d + HOLE_R * Math.sin(i / 12 * Math.PI)]), c: [a, d], r: 0.07 })),
      { a: SLOT.s[0] - 0.5, b: SLOT.s[1] + 0.5, ring: roundPoly([[SLOT.s[0], SLOT.d[0]], [SLOT.s[1], SLOT.d[0]], [SLOT.s[1], SLOT.d[1]], [SLOT.s[0], SLOT.d[1]]], SLOT.r, 5), c: [(SLOT.s[0] + SLOT.s[1]) / 2, (SLOT.d[0] + SLOT.d[1]) / 2], r: 0.12 }].sort((p, q) => p.a - q.a);
    let from = S0;
    const stops = [...LOW.map(p => p[0]), ...Array.from({ length: 23 }, (_, i) => -14 + i)].sort((p, q) => p - q);
    const between = (a, b) => [a, ...stops.filter((v, i) => v > a + 0.05 && v < b - 0.05 && (i === 0 || v - stops[i - 1] > 0.04)), b];
    const plain = (a, b) => { if (b - a < 1e-3) return; const c = between(a, b); K.add('polished', surf(c.length, 4, (i, j) => V(c[i], SHOULDER + (lowAt(c[i]) - 0.12 - SHOULDER) * j / 3))); };
    for (const c of cuts) {
      if (c.a > from) plain(from, c.a);
      const a = Math.max(c.a, S0), b = c.b, along = between(a, b); from = b;
      const rim = [...along.map(v => [v, SHOULDER]), ...[0.33, 0.66].map(f => [b, SHOULDER + (lowAt(b) - 0.12 - SHOULDER) * f]), ...along.slice().reverse().map(v => [v, lowAt(v) - 0.12]), ...[0.66, 0.33].map(f => [a, SHOULDER + (lowAt(a) - 0.12 - SHOULDER) * f])];
      // each point of the block's edge has its partner on the hole's edge, straight toward the hole's middle
      const partner = rim.map(p => { const t = Math.atan2(p[1] - c.c[1], p[0] - c.c[0]); let best = null, m = -Infinity;
        for (let i = 0; i < c.ring.length; i++) { const g = c.ring[i], h = c.ring[(i + 1) % c.ring.length], dx = Math.cos(t), dy = Math.sin(t), vx = h[0] - g[0], vy = h[1] - g[1], den = dx * vy - dy * vx; if (Math.abs(den) < 1e-9) continue;
          const wx = g[0] - c.c[0], wy = g[1] - c.c[1], k = (wx * vy - wy * vx) / den, u = (wx * dy - wy * dx) / den; if (k > 0 && u >= -1e-6 && u <= 1 + 1e-6 && k > m) { m = k; best = [c.c[0] + dx * k, c.c[1] + dy * k]; } }
        return best || c.ring[0]; });
      const L = rim.length, grow = (p, by) => { const d = Math.hypot(p[0] - c.c[0], p[1] - c.c[1]); return [0, 1].map(k => c.c[k] + (p[k] - c.c[k]) * (1 + by / d)); };
      K.add('polished', surf(L + 1, 4, (i, j) => { const q = grow(partner[i % L], c.r), p = rim[i % L], f = [0, 0.12, 0.5, 1][j]; return V(q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f); }));
      // the hole's own edge, eased, and its wall through the sheet: drawn finely, not by the partners
      const R = c.ring.length, rn = normals2(c.ring.map(p => p));
      K.add('polished', surf(R + 1, 3, (i, j) => { const p = grow(c.ring[i % R], c.r * (1 - j / 2)), n = rn[i % R], o = outAt(p[0]), k = j * 0.5; const e = [n[0] * o[1] + -n[1] * o[0], -n[0] * o[0] - n[1] * o[1]]; return V(p[0], p[1], WALLX + 0.002 - c.r * 0.7 * (j / 2) ** 2, [s * (1 - k * 0.75), -e[0] * k, -e[1] * k]); }));
      K.add('polishedAO', surf(R + 1, 2, (i, j) => { const p = c.ring[i % R], n = rn[i % R], o = outAt(p[0]), e = [n[0] * o[1] - n[1] * o[0], -n[0] * o[0] - n[1] * o[1]], v = V(p[0], p[1], WALLX - 0.06 - j * (WALL - 0.06), [0, -e[0], -e[1]]); v[8] = j ? 0.2 : 0.55; return v; }));
    }
    plain(from, S1);
    // the wall's rounded lower edge, its underside, and its inner face
    const c = between(S0, S1), nd = (i) => { const p = onArc(c[Math.max(0, i - 1)], lowAt(c[Math.max(0, i - 1)])), q = onArc(c[Math.min(c.length - 1, i + 1)], lowAt(c[Math.min(c.length - 1, i + 1)])), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
    const e = 0.12, prof = [[WALLX, 0, 0], [WALLX - e * 0.13, e * 0.5, 30], [WALLX - e * 0.5, e * 0.87, 60], [WALLX - e, e, 90], [xi + 0.03, e, 90]];
    K.add('polished', surf(c.length, prof.length, (i, j) => { const [x, down, a] = prof[j], n = nd(i), p = onArc(c[i], lowAt(c[i]) - e), t = a * Math.PI / 180; return [s * x, p[0] + n[0] * down, p[1] + n[1] * down, s * Math.cos(t), n[0] * Math.sin(t), n[1] * Math.sin(t)]; }));
    // inside, behind the slot and holes, the wall is a plain dark-grey face, left open round the first three holes and the slot
    const gaps = [...cuts.map(q => [Math.max(q.a + 0.4, S0), q.b - 0.4])];
    let g0 = S0;
    for (const [a, b] of [...gaps, [S1, S1]]) { if (a - g0 > 0.01) { const m = between(g0, a); K.add('brushedAO', surf(m.length, 2, (i, j) => { const p = onArc(m[i], j ? lowAt(m[i]) : 1.5); return [s * xi, p[0], p[1], -s, 0, 0, m[i] / 9, j / 3, 0.5]; })); } g0 = b; }
    K.add('polished', surf(5, 2, (i, j) => { const p = onArc(S0, SHOULDER + (lowAt(S0) - SHOULDER) * i / 4); return [s * (j ? xi : WALLX), p[0], p[1], 0, ...eu(S0)]; }));
    // the spring bar's tip in the first hole and the pivot's end
    for (const [a, d, full2] of HOLES) if (full2) { const p = onArc(a, d); tip(K, s, WALLX, p, TIP_R); }
  }

  // CITIZEN, cut in and frosted: laid on the top a hair over it
  for (const l of NAME) {
    const g = plate(densify(l.map(([x, y]) => [x * NAME_CAP, y * NAME_CAP]), 0.7, 0.05, 0.7), 0, 1), P = g.attributes.position, Q = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { const x = P.getY(i), a = NAME_S + P.getZ(i), p = onArc(a, 0.02 * (x / TOPX) ** 2 - 0.02), o = outAt(a); P.setXYZ(i, x, p[0], p[1]); Q.setXYZ(i, 0, o[0], o[1]); }
    K.add('claspEngrave', g);
  }
}
/** A pin's end in a side wall, a hair under it. */
function tip(K, s, x, [u, v], r) {
  K.add('polishedAO', surf(21, 5, (i, j) => { const a = i / 20 * 2 * Math.PI, [q, h, n] = [[r, -0.5, 0], [r, -0.13, 0], [r - 0.06, -0.07, 0.8], [r * 0.5, -0.05, 1], [0, -0.05, 1]][j]; return [s * (x + h), u + q * Math.cos(a), v + q * Math.sin(a), s * n, (1 - n) * Math.cos(a) + 0.03 * Math.cos(a), (1 - n) * Math.sin(a) + 0.03 * Math.sin(a), 0, 0, j < 2 ? 0.4 : 0.9]; }));
}

/** A push button, standing out of its slot, and the foot that joins it to the lower blade. */
function button(K, s) {
  const g = BUTTON.gap, ring = roundPoly([[SLOT.s[0] + g, SLOT.d[0] + g], [SLOT.s[1] - g, SLOT.d[0] + g], [SLOT.s[1] - g, SLOT.d[1] - g], [SLOT.s[0] + g, SLOT.d[1] - g]], SLOT.r - g / 2, 5), n = ring.length;
  const sm = (SLOT.s[0] + SLOT.s[1]) / 2, dm = (SLOT.d[0] + SLOT.d[1]) / 2, hs = (SLOT.s[1] - SLOT.s[0]) / 2 - g, hd = (SLOT.d[1] - SLOT.d[0]) / 2 - g;
  // its face is bowed along and ridged down the middle, as 12&60's macro shows it
  const high = (a, d) => WALLX + BUTTON.out[0] + (BUTTON.out[1] - BUTTON.out[0]) * (1 - ((a - sm) / hs) ** 2) - 0.2 * Math.abs(d - dm) / hd;
  const rn = normals2(ring);
  const V = (a, d, x, nn, c = 1) => { const p = onArc(a, d), o = outAt(a); return [s * x, p[0], p[1], s * nn[0], nn[1] * o[1] - nn[2] * o[0], -nn[1] * o[0] - nn[2] * o[1], 0, 0, c]; };
  K.add('polishedAO', surf(n + 1, 2, (i, j) => { const p = ring[i % n], q = rn[i % n]; return V(p[0], p[1], j ? high(...p) - BUTTON.r : WALLX - 0.7, [0, q[0], q[1]], j ? 1 : 0.35); }));
  const inset = (i, by) => { const p = ring[i % n], q = rn[i % n]; return [p[0] - q[0] * by, p[1] - q[1] * by]; };
  K.add('polishedAO', surf(n + 1, 5, (i, j) => { const t = j / 4 * Math.PI / 2, p = inset(i, BUTTON.r * (1 - Math.cos(t))), q = rn[i % n]; return V(p[0], p[1], high(...ring[i % n]) - BUTTON.r * (1 - Math.sin(t)), [Math.sin(t), q[0] * Math.cos(t), q[1] * Math.cos(t)]); }));
  for (const side of [-1, 1]) K.add('polishedAO', surf(13, 4, (i, j) => {     // the two slopes, one each side of the ridge
    const a = sm + (hs - BUTTON.r) * (i / 6 - 1), d = dm + side * (hd - BUTTON.r) * j / 3, h = high(a, d) + (j === 3 ? -0.02 : 0);
    return V(a, d, h, [1, 2 * (BUTTON.out[1] - BUTTON.out[0]) * (a - sm) / hs ** 2, side * 0.2 / hd]);
  }));
  const foot = px(PLATE), x1 = 8.92, x0 = 8.3;
  K.add('polishedAO', plate(foot, s * x1, s, 0.9)); K.add('polishedAO', plate(foot, s * x0, -s, 0.6));
  K.add('polishedAO', surf(foot.length + 1, 2, (i, j) => { const p = foot[i % foot.length], q = normals2(foot)[i % foot.length]; return [s * (j ? x1 : x0), ...p, 0, ...q, 0, 0, 0.8]; }));
}

export function buildClasp({ F = {}, report }) {
  const group = new THREE.Group(), L = solveBand(), K = mesher(), warn = (t) => (report.warnings = report.warnings || []).push(`clasp: ${t}`);
  const yA = L.A.end[0], zA = L.A.end[1];
  if (Math.abs(L.B.end[1] - zA) > 0.01 || Math.abs(yA + L.B.end[0] - BAND.clasp) > 0.01) warn('its two end pins are not where the bracelet leaves them');
  // the clasp's frame on the watch: u runs toward 6, v away from the wrist (down), so half a turn about x
  const M = new THREE.Matrix4().makeTranslation(0, yA, zA).multiply(new THREE.Matrix4().makeRotationX(Math.PI));
  K.set(M);
  const { meshes } = K;
  cover(K, F);
  for (const s of [-1, 1]) button(K, s);

  // the pieces that run in from each side: two prongs of the bracelet's outer rows and a lower polished body between them
  const runA = px(RUN_A), runB = px(RUN_B), pinB = PX(PIN_B), x = HALF + BAND.hair, flank = { r: BAND.edge, out: true }, hid = { r: HAIR };
  for (const [prof, pin, kind] of [[densify(runA, 0.7, 0.05, 0.9), [0, 0], 'pin'], [densify(runB, 0.7, 0.05, 0.9), pinB, 'screw']]) {
    const hole = { y: pin[0], z: pin[1], kind };
    bar(K, prof, () => x, () => LINK, { top: 'brushedAO', a: hid, b: { ...flank, hole } });
    bar(K, prof, () => -LINK, () => -x, { top: 'brushedAO', a: flank, b: hid });                 // no picture shows this side's pins: left plain
  }
  const bodyA = roundPoly([[1571.5, 770], [1573.5, 862], [1655, 862], [1650, 775], [1640, 768]].map(PX).map((p, i) => [...p, [0.3, 0.1, 0.1, 0.3, 0.3][i]]), 0.2, 4);
  const bodyB = roundPoly([[1510, 1296], [1497, 1369], [1566, 1378], [1573, 1350], [1577, 1306]].map(PX).map((p, i) => [...p, [0.1, 0.3, 0.45, 0.3, 0.2][i]]), 0.2, 4);
  for (const body of [bodyA, bodyB]) bar(K, densify(body, 0.8, 0.05, 1), () => -x - 0.1, () => x + 0.1, { top: 'polishedAO', a: hid, b: hid });

  // the blades, their hinge, the box
  const hinge = PX(HINGE), low = blade(K, curve(px(LOWER)), BLADE.lower, lowerHalf), upp = blade(K, curve(px(UPPER)), BLADE.upper, () => 5.6);
  const roll = (at, x0, x1, r, name = 'satin') => K.add(name, surf(33, 4, (i, j) => { const a = i / 32 * 2 * Math.PI, xs = [x0, x0 + 0.1, x1 - 0.1, x1][j], q = j === 0 || j === 3 ? r - 0.1 : r; return [xs, at[0] + q * Math.cos(a), at[1] + q * Math.sin(a), j === 0 ? -1 : j === 3 ? 1 : 0, Math.cos(a), Math.sin(a), a * r / 9, xs / 9]; }));
  const cap = (at, x1, r, s, name = 'satin') => K.add(name, surf(25, 5, (i, j) => { const a = i / 24 * 2 * Math.PI, t = j / 4 * Math.PI / 2; return [s * (x1 + 0.35 * Math.sin(t)), at[0] + r * Math.cos(t) * Math.cos(a), at[1] + r * Math.cos(t) * Math.sin(a), s * Math.sin(t) + 1e-6 * s, Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a)]; }));
  const RH = 1.12;                                                       // [R] the rolled hinge, 2.2 to 2.7 across
  for (const [a, b] of [[-6.4, -3.25], [-3.15, 3.15], [3.25, 6.4]]) { roll(hinge, a, b, RH); for (const [e, s] of [[a, -1], [b, 1]]) K.add('satin', surf(33, 2, (i, j) => { const t = i / 32 * 2 * Math.PI, q = j ? 0.5 : RH - 0.09; return [e - s * 0.002, hinge[0] + q * Math.cos(t), hinge[1] + q * Math.sin(t), s, 0, 0]; })); }
  roll(hinge, -6.6, 6.6, 0.82); for (const s of [-1, 1]) cap(hinge, 6.55, 0.8, s);
  const pivot = PX(PIVOT); roll(pivot, -5.6, 5.6, 0.72); roll(pivot, -WALLX + 0.4, WALLX - 0.4, TIP_R - 0.02); roll(onArc(...HOLES[0]), -WALLX + 0.4, WALLX - 0.4, TIP_R - 0.02);
  const ear = densify(roundPoly(px(EAR).map((p, i) => [...p, [0.2, 0.25, 0.1, 0.1, 0.3, 0.3, 0.3, 0.3, 0.4, 0.4, 0.3, 0.3][i]]), 0.2, 2), 0.8, 0.05, 1.2), bp = PX(BOX_PIN);
  for (const s of [-1, 1]) {
    const face = { r: 0.16, out: true, hole: { y: bp[0], z: bp[1], kind: 'pin' } }, back = { r: 0.06 }, lo = s > 0 ? 9.0 : -WALLX, hi = s > 0 ? WALLX : -9.0;
    bar(K, ear, () => lo, () => hi, { top: 'polishedAO', a: s > 0 ? back : face, b: s > 0 ? face : back });
  }
  const base = px([[1498, 1271], [1479, 1336], [1487, 1340.5], [1507, 1272.5]]);                       // its floor, the blade's own end, as wide as its ears
  const floor = [...base, base[0]];
  for (let i = 0; i < 4; i++) { const n = normals2(base), m = [(n[i][0] + n[(i + 1) % 4][0]) / 2, (n[i][1] + n[(i + 1) % 4][1]) / 2]; K.add('brushedAO', ribbon([floor[i], floor[i + 1]], -WALLX + 0.12, WALLX - 0.12, [0, ...m], i === 0 ? 1 : 0.7)); }

  // dark behind the seams between the bracelet's last links and the run-in pieces
  const moonAt = (H, side, y) => { const l = H.links[H.links.length - 1]; return place(smoothMoon(y), l.at, l.heading).map(([a, z]) => [side ? yA + a : yA - a, zA - z]); };
  const inner = (H, side, y) => { const l = H.links[H.links.length - 1], [a, z] = place([[y + BAND.piece - 0.75, -0.3]], l.at, l.heading)[0]; return [side ? yA + a : yA - a, zA - z]; };
  for (const [H, side, run, body] of [[L.A, 0, runA, bodyA], [L.B, 1, runB, bodyB]]) {
    const pin = side ? pinB : [0, 0], dir = side ? -1 : 1, name = side ? '6' : '12';
    const own = polyGap(moonAt(H, side, outerY()), run), mid = polyGap(moonAt(H, side, centreY()), body);
    if (own < 0.1) warn(`the last link comes within ${own.toFixed(3)} of the piece it hangs on, ${name} side`);
    if (mid < 0.08) warn(`the last centre piece comes within ${mid.toFixed(3)} of the clasp, ${name} side`);
    for (const s of [-1, 1]) darkBar(K, inner(H, side, outerY()), [pin[0] - dir * 0.6, pin[1] - 0.1], Math.min(s * (HALF + 0.1), s * (LINK - 0.55)), Math.max(s * (HALF + 0.1), s * (LINK - 0.55)));
    darkBar(K, inner(H, side, centreY()), [pin[0] + dir * 3, pin[1] - 0.2], -HALF + 0.05, HALF - 0.05);
    dark(K, Array.from({ length: 12 }, (_, i) => [pin[0] + 0.55 * Math.cos(i / 6 * Math.PI), pin[1] + 0.55 * Math.sin(i / 6 * Math.PI)]), -LINK + 0.5, LINK - 0.5, false);     // the pin itself, across the hairlines
  }
  // the folded blades and the hinge against the links they lie beside
  const links = [...L.A.links.slice(-5)].flatMap(l => [outerY(), centreY()].map(y => place(smoothMoon(y), l.at, l.heading).map(([a, z]) => [yA - a, zA - z])));
  const barrel = Array.from({ length: 24 }, (_, i) => [hinge[0] + RH * Math.cos(i / 12 * Math.PI), hinge[1] + RH * Math.sin(i / 12 * Math.PI)]);
  const air = { hinge: Math.min(...links.map(p => polyGap(p, barrel))), upper: Math.min(...links.map(p => polyGap(p, upp))), lower: Math.min(...links.map(p => polyGap(p, low))), run: Math.min(polyGap(runA, upp), polyGap(bodyA, upp)) };
  for (const [k, v] of Object.entries(air)) if (v < 0.03) warn(`the ${k} ${k === 'run' ? 'piece from 12 cuts the upper blade' : 'cuts the links beside it'} by ${(-v).toFixed(3)}`);
  report.clasp = { air: Object.fromEntries(Object.entries(air).map(([k, v]) => [k, +v.toFixed(3)])), cover: [+(S1 - S0).toFixed(2), 2 * WALLX], name: [+(NAME_W * NAME_CAP).toFixed(2), NAME_CAP] };
  for (const m of meshes(F, 'clasp')) group.add(m);
  return { group };
}

