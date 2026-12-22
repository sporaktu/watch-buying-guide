// The Tsuyosa's clasp, closed: a satin cover with two push buttons, the two thin blades folded under it, the box at the blade's end, and
// the pieces of the bracelet that run into it from each side. Built in the clasp's own frame: x as the watch's (the crown is on +x),
// u along the band from the 12 o'clock half's last pin toward the 6 half's, v out from the wrist. PX turns the side picture
// (abtw_usmkt ...-14.jpg) into (u, v) by its two end pins, so every [px] below can be laid on that picture again.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly, polyArea } from '../../kit/geo.js';
import { normals2, insetPoly2, polyGap, densify } from '../../kit/link.js';
import { BAND, solveBand, outerY, centreY, place } from './band.js';
import { NAME, NAME_W } from './logo.js';
import { mesher, surf, sheet, plate, ribbon, bar, dark, gapBar, openness, lit, rayTo } from './links.js';
import { HALF, HAIR, GAP_IN, GAP_Z, smoothMoon } from './bracelet.js';

const PIN_A = [1598, 711], PIN_B = [1513, 1420], SPAN = Math.hypot(PIN_B[0] - PIN_A[0], PIN_B[1] - PIN_A[1]);
const DU = [(PIN_B[0] - PIN_A[0]) / SPAN, (PIN_B[1] - PIN_A[1]) / SPAN], MM = SPAN / BAND.clasp;    // 24.8 px to the mm
const PX = ([x, y]) => { const a = x - PIN_A[0], b = y - PIN_A[1]; return [(a * DU[0] + b * DU[1]) / MM, (a * DU[1] - b * DU[0]) / MM]; };
const px = (list) => list.map(PX), TAU = 2 * Math.PI;
const steps = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ---- sizes ------------------------------------------------------------------------------------------------------------------------
const LINK = 8.95;                            // half the width of the pieces that run in: BAND.widthClasp less a hair
const TOPX = 8.95, WALLX = 9.6, WALL = 0.6;   // [R] half widths of the cover's flat top (17.9, wrist picture) and at its side walls (19.2); [E] the sheet
const XI = WALLX - WALL;
const ARC = { u: 16.85, v: -51.921, r: 57.566 };   // [R] the cover's top line: a circle through ten points of the side picture, within 0.04; 22 degrees end to end
// [R] along that circle, from its crest: the square 12 end, where the side walls run out, and the lip's end at its sides
const S0 = -14.86, S1 = 8.95, SEND = 9.95;
const DROOP = 0.3;                            // [R] by the lip's sides the top has fallen this much under the circle
const SHOULDER = 1.5;                         // [R] the polished shoulder between the top's edge and the side wall, as deep as this
const LIP = { bow: 0.95, deep: 1.65, nose: 0.62 };   // [R] the 6 end is bowed in plan, a rounded nose 1.65 deep
// The side wall's lower edge as [distance along the circle, depth under it] [R]
const LOW = [[-14.86, 3.3], [-14.83, 3.7], [-14.68, 4.1], [-14.42, 4.44], [-14.1, 4.66], [-13.8, 4.76], [-13.5, 4.8], [-11.32, 5.02], [-8.62, 5.19],
  [-6.41, 5.34], [-4.4, 5.41], [-2.16, 5.49], [0.3, 5.5], [2.32, 5.46], [4.07, 5.37], [5.3, 5.2], [5.93, 4.98], [6.29, 4.65], [6.5, 4.27], [6.6, 3.88],
  [6.64, 3.45], [6.7, 2.96], [6.83, 2.59], [7.11, 2.31], [7.62, 2.1], [8.3, 1.94], [8.95, 1.6]];
const EASE = 0.34;                            // [R] that edge is rolled in over this depth: the dark line along it in both side pictures
// [R] three holes for the spring bar, which sits in the first, and the pivot: [along, depth, a pin's end shows]
const HOLES = [[-13.55, 2.67, true], [-11.1, 2.89, false], [-8.55, 3.02, false], [4.43, 3.7, true]], HOLE_R = 0.48, TIP_R = 0.36;
const SLOT = { s: [-4.9, 1.52], d: [2.2, 3.65], r: 0.42 };              // [R] 6.4 by 1.45
const BUTTON = { gap: 0.12, out: [0.5, 1.12], r: 0.22, ridge: 0.2 };    // [R] it stands out 0.5 at its ends, 1.1 in the middle (maker's back, wrist picture)
// [R] CITIZEN is 12.5 wide: capitals 2.1, their feet this far along the circle. The TOPS of the letters are toward the lip, 3.9 mm from it: so it is on
// the maker's back picture, on 12&60's clasp picture and on aBlogtoWatch's wrist picture.
const NAME_CAP = 2.1, NAME_S = 3.75;

// The prongs of the two run-in pieces, the box's ears and the blades, on the picture [px]. Straight sides first, then the round part.
const RUN_A = [[[1569, 702], [1571, 780], [1573.5, 862], [1661, 862]],
  [[1662, 830], [1658, 775], [1655, 752], [1651, 735], [1645, 720], [1636, 707], [1625, 695], [1612, 684], [1600, 678], [1590, 677], [1580, 680], [1572.5, 688]]];
const RUN_B = [[[1511, 1292], [1503, 1345]],
  [[1484, 1420], [1482.5, 1433], [1488, 1446], [1497, 1453.5], [1506, 1455.5], [1515, 1454], [1527, 1448], [1541, 1437], [1554, 1425], [1565, 1411],
    [1573, 1395], [1580, 1375], [1586, 1350], [1590, 1325], [1590.5, 1312], [1587, 1304], [1579, 1300.5], [1560, 1296]]];
const EAR = [[[1497, 1271], [1478, 1335], [1484, 1341], [1497, 1344.5]],
  [[1548, 1354], [1560, 1352.5], [1570, 1345], [1577, 1334], [1580, 1318], [1577, 1301], [1570, 1290.5], [1558, 1285]]];
const BODY_A = [[1571.5, 770, 0.3], [1573.5, 862, 0.1], [1655, 862, 0.1], [1650, 775, 0.3], [1640, 768, 0.3]];       // between the prongs; the last is a radius
const BODY_B = [[1510, 1296, 0.1], [1497, 1369, 0.3], [1566, 1378, 0.45], [1573, 1350, 0.3], [1577, 1306, 0.2]];
const FLOOR = [[1498, 1271], [1479, 1336], [1487, 1340.5], [1507, 1272.5]], BOX_PIN = [1552, 1318];                    // the box's floor, and its pin
const PIVOT = [1580, 1233], HINGE = [1437, 437], HINGE_R = 1.12;        // [R] the rolled hinge, 2.2 to 2.7 across
const HINGE_PIN = 0.82, PIVOT_R = 0.72, FOOT_X = [8.3, 8.92];           // [E] the pin in it, the roll about the pivot, and where the button's foot lies across
const LOWER = [[1415, 452], [1424, 472], [1437, 492], [1452, 515], [1469, 545], [1485, 580], [1500, 616], [1513, 655], [1523, 693], [1532, 730],
  [1539, 770], [1544, 812], [1547, 855], [1548.5, 900], [1549, 950], [1548, 1000], [1545, 1040], [1539, 1080], [1531, 1122], [1521, 1165],
  [1511, 1210], [1500, 1255], [1489, 1298], [1480, 1335]];
const UPPER = [[1455, 463], [1466, 473], [1477, 490], [1488, 514], [1500, 545], [1513, 584], [1525, 624], [1535, 664], [1543, 700], [1549, 735],
  [1555, 775], [1561, 815], [1566, 860], [1570, 910], [1573, 960], [1575, 1010], [1577, 1060], [1579, 1120], [1580, 1180], [1580, 1233]];
const BLADE = { lower: 0.46, upper: 0.42 };                             // [R] thickness, 0.3 to 0.5 on the side pictures
// [R] roughly, off the picture of the clasp open: the lower blade is 13 wide at the hinge and 16.6 at the box. [E] the upper, 11.2.
const lowerHalf = (f) => { const t = Math.min(1, f / 0.75); return 6.4 + 1.9 * t * t * (3 - 2 * t); }, upperHalf = () => 5.6;
const FOOT = [[1547, 1016], [1560, 1022], [1603, 1030], [1590, 1163], [1548, 1171], [1520, 1171]];     // [R] the button's foot, seen between cover and blade

/** A smooth line through points, `m` steps between two. */
const curve = (p, m = 4) => {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const at = (t, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    for (let k = 0; k < m; k++) out.push([at(k / m, 0), at(k / m, 1)]);
  }
  return [...out, p[p.length - 1]];
};
const outline = ([straight, round], max, from) => densify([...px(straight), ...curve(px(round), 3)], max, 0.05, from);

// ---- the cover's own coordinates: s along the circle, d under it --------------------------------------------------------------------
const droop = (s) => DROOP * Math.max(0, (s - 6.6) / 3.35) ** 3;
const onArc = (s, d) => { const t = s / ARC.r, r = ARC.r - d - droop(s); return [ARC.u + r * Math.sin(t), ARC.v + r * Math.cos(t)]; };
const outAt = (s) => [Math.sin(s / ARC.r), Math.cos(s / ARC.r)];         // out of the cover at s, in (u, v)...
const turn = (s, a, d) => { const o = outAt(s); return [a * o[1] - d * o[0], -a * o[0] - d * o[1]]; };       // ...and a direction in (s, d), in (u, v)
const EDGE_LOW = curve(LOW, 3);
const lowAt = (s) => {
  let i = 1;
  while (i < EDGE_LOW.length - 1 && s > EDGE_LOW[i][0]) i++;
  const [a, b] = [EDGE_LOW[i - 1], EDGE_LOW[i]];
  return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])));
};
/** Places along the wall from a to b at which its lower edge bends. */
const STOPS = [...EDGE_LOW.map(p => p[0]), ...steps(23, i => -14 + i)].sort((p, q) => p - q);
const between = (a, b) => [a, ...STOPS.filter((v, i) => v > a + 0.05 && v < b - 0.05 && (!i || v - STOPS[i - 1] > 0.04)), b];

/** The cover's top, shoulders and lip, its inside, and the lettering. */
function cover(K) {
  // a cross-section as [x, depth]: a flat top with a crisp edge, then the shoulder down to the wall
  const flat = [-1, -0.98, -0.66, -0.33, 0, 0.33, 0.66, 0.98, 1].map(f => [f * TOPX, 0.02 * f * f]), c30 = Math.cos(Math.PI / 6);
  const shoulder = steps(7, i => {
    const a = (30 + 10 * i) * Math.PI / 180;
    return [TOPX + (WALLX - TOPX) * (Math.sin(a) - 0.5) / 0.5, 0.02 + (SHOULDER - 0.02) * (c30 - Math.cos(a)) / c30];
  });
  const along = [...steps(23, i => S0 + (6.4 - S0) * i / 23), ...steps(9, i => 6.4 + (S1 - 6.4) * i / 8)], NOSE = 13, rows = along.length + 3 + NOSE;
  // beyond S1 the section is drawn in to a rounded nose, further out in the middle than at the sides
  const row = (i, [x, d]) => {
    if (i < along.length) return onArc(along[i], d);
    const k = i - along.length, q = d / SHOULDER, end = SEND + LIP.bow * (1 - Math.min(1, Math.abs(x) / TOPX) ** 2) - 0.65 * q * q, nose = LIP.nose * (1 - 0.6 * q);
    if (k < 3) return onArc(S1 + (end - nose - S1) * (k + 1) / 4, d);
    const a = Math.PI * (k - 3) / (NOSE - 1);
    return onArc(end - nose + nose * Math.sin(a), d + (LIP.deep - d) / 2 * (1 - Math.cos(a)));
  };
  const sAt = (i) => (i < along.length ? along[i] : S1 + (i - along.length + 1) * 0.22);
  const put = (name, cols, out) => K.add(name, sheet(rows, cols.length, (i, j, o) => { const p = row(i, cols[j]); o[0] = cols[j][0]; o[1] = p[0]; o[2] = p[1]; },
    (i, j, t) => { t[0] = sAt(i) + 30; t[1] = cols[j][0] + 12 + cols[j][1]; }, out));
  put('brushed', flat, [0, 0, 1]);
  for (const s of [-1, 1]) put('flatAO', shoulder.map(([x, d]) => [s * x, d]), [s, 0, 0.3]);

  // the inside: the same section, a sheet's thickness in; the lip's back; and the 12 end's edge
  const half = [[XI, 1.6], [XI - 0.25, 1.0], [XI - 0.8, 0.68]], inside = [...half, [0, WALL], ...half.slice().reverse().map(([x, d]) => [-x, d])], back = SEND - 0.35;
  const deep = [...along, back];
  K.add('brushedAO', sheet(deep.length, inside.length, (i, j, o) => { const p = onArc(deep[i], inside[j][1]); o[0] = inside[j][0]; o[1] = p[0]; o[2] = p[1]; },
    (i, j, t) => { t[0] = deep[i]; t[1] = inside[j][0]; }, [0, 0, -1], { grey: 0.5 }));
  K.add('brushedAO', sheet(2, 9, (i, j, o) => {
    const f = j / 4 - 1, p = i ? onArc(back, WALL) : onArc(SEND + LIP.bow * (1 - f * f) - LIP.nose, LIP.deep);
    o[0] = XI * f; o[1] = p[0]; o[2] = p[1];
  }, (i, j, t) => { t[0] = i; t[1] = j; }, [0, -1, -0.3], { grey: 0.55 }));
  const full = [...shoulder.slice().reverse().map(([x, d]) => [-x, d]), ...flat.slice(1, -1), ...shoulder];
  K.add('flatAO', surf(full.length, 2, (i, j) => {
    const [x, d] = full[i], p = onArc(S0, j ? d + WALL * (1 - (Math.abs(x) / WALLX) ** 6) : d);
    return [j ? x * XI / WALLX : x, p[0], p[1], 0, ...turn(S0, -1, 0)];
  }));

  // CITIZEN, cut in and frosted: laid a hair over the top, on the thin dark edge that the cut has on the maker's picture
  for (const l of NAME) {
    const line = densify(l.map(([x, y]) => [x * NAME_CAP, y * NAME_CAP]), 0.7, 0.05, 0.7), letter = polyArea(line) > 0 ? line : line.reverse();
    for (const [name, poly, up, grey] of [['brushedAO', insetPoly2(letter, -0.035), 0.02, 0.4], ['claspEngrave', letter, 0.04, 1]]) {
      const g = plate(poly, 0, 1, grey), P = g.attributes.position, Q = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        const x = P.getY(i), s = NAME_S + P.getZ(i), p = onArc(s, 0.02 * (x / TOPX) ** 2 - up), o = outAt(s);
        P.setXYZ(i, x, p[0], p[1]); Q.setXYZ(i, 0, o[0], o[1]);
      }
      K.add(name, g);
    }
  }
}

/** One side wall of the cover, polished, with its real holes; side: -1 or 1. */
function wall(K, side) {
  // [E] a wall's polish is not dead flat: the normals lean 2 to 3 degrees at its rim
  const V = (s, d, x = WALLX, n = null, grey = 1) => {
    const p = onArc(s, d), l = 0.05 * (d - 3.3) / 2, m = 0.035 * (s + 3) / 9;
    return [side * x, p[0], p[1], ...(n || [side, ...turn(s, m, l)]), s / 9, d / 9, grey];
  };
  const down = (s, f) => SHOULDER + (lowAt(s) - EASE - SHOULDER) * f;
  const plain = (a, b) => { if (b - a > 1e-3) { const c = between(a, b); K.add('flatAO', surf(c.length, 4, (i, j) => V(c[i], down(c[i], j / 3)))); } };
  const [sa, sb] = SLOT.s, [da, db] = SLOT.d;
  const cuts = [
    ...HOLES.map(([s, d]) => ({
      a: Math.max(S0, s - 0.95), b: s + 0.95, mid: [s, d], ease: 0.08,
      ring: steps(32, i => [s + HOLE_R * Math.cos(i / 32 * TAU), d + HOLE_R * Math.sin(i / 32 * TAU)]),
    })),
    {
      a: sa - 0.5, b: sb + 0.5, mid: [(sa + sb) / 2, (da + db) / 2], ease: 0.12,
      ring: densify(roundPoly([[sa, da], [sb, da], [sb, db], [sa, db]], SLOT.r, 5), 0.6, 0.1, 0.5),
    },
  ].sort((p, q) => p.a - q.a);
  let from = S0;
  for (const { a, b, mid, ease, ring } of cuts) {
    plain(from, a); from = b;
    // the block of wall round the hole: along every direction in which either edge has a corner, from the hole's eased edge out to the block's
    const c = between(a, b), R = ring.length, rn = normals2(ring), eased = ring.map((p, i) => [p[0] + rn[i][0] * ease, p[1] + rn[i][1] * ease]);
    const rim = [...c.map(s => [s, SHOULDER]), ...[0.33, 0.66].map(f => [b, down(b, f)]),
      ...c.slice().reverse().map(s => [s, down(s, 1)]), ...[0.66, 0.33].map(f => [a, down(a, f)])];
    const ways = [...eased, ...rim].map(p => Math.atan2(p[1] - mid[1], p[0] - mid[0])).sort((p, q) => p - q)
      .filter((t, i, l) => !i || t - l[i - 1] > 1e-3);
    const rays = [...ways, ways[0]].map(t => [t, rayTo(eased, mid, t), rayTo(rim, mid, t)]);
    K.add('flatAO', surf(rays.length, 4, (i, j) => {
      const [t, r0, r1] = rays[i], r = r0 + (r1 - r0) * [0, 0.12, 0.5, 1][j];
      return V(mid[0] + r * Math.cos(t), mid[1] + r * Math.sin(t));
    }));
    // the eased edge, the hole's wall through the sheet and the dark behind it
    const into = (k) => turn(ring[k][0], -rn[k][0], -rn[k][1]);
    K.add('polishedAO', surf(R + 1, 4, (i, j) => {
      const k = i % R, t = j / 3 * Math.PI / 2, q = ease * (1 - Math.sin(t)), n = into(k);
      return V(ring[k][0] + rn[k][0] * q, ring[k][1] + rn[k][1] * q, WALLX - ease * (1 - Math.cos(t)), [side * Math.cos(t), n[0] * Math.sin(t), n[1] * Math.sin(t)], 1 - 0.1 * j);
    }));
    K.add('polishedAO', surf(R + 1, 2, (i, j) => V(...ring[i % R], WALLX - ease - j * (WALL - ease - 0.02), [0, ...into(i % R)], j ? 0.12 : 0.5)));
    K.add('shadow', surf(R + 1, 2, (i, j) => V(...(j ? ring[i % R] : mid), XI + 0.03, [side, 0, 0])));
  }
  plain(from, S1);

  // its rolled lower edge, its square 12 end, and its inner face (left out behind the holes, where the dark lies)
  const c = between(S0, S1), foot = c.map(s => onArc(s, lowAt(s))), roll = steps(6, k => k / 5 * Math.PI / 2);
  const under = foot.map((_, i) => {
    const p = foot[Math.max(0, i - 1)], q = foot[Math.min(c.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
  });
  const prof = [...roll.map(t => [WALLX - 0.22 * (1 - Math.cos(t)), EASE * Math.sin(t), t]), [XI + 0.02, EASE, Math.PI / 2]];
  K.add('flatAO', surf(c.length, prof.length, (i, j) => {
    const [x, by, t] = prof[j], n = under[i], p = onArc(c[i], lowAt(c[i]) - EASE);
    return [side * x, p[0] + n[0] * by, p[1] + n[1] * by, side * Math.cos(t), n[0] * Math.sin(t), n[1] * Math.sin(t)];
  }));
  K.add('flatAO', surf(5, 2, (i, j) => {
    const p = onArc(S0, SHOULDER + (lowAt(S0) - SHOULDER) * i / 4);
    return [side * (j ? XI : WALLX), p[0], p[1], 0, ...turn(S0, -1, 0)];
  }));
  let g = S0;
  for (const [a, b] of [...cuts.map(q => [Math.max(q.a + 0.4, S0), q.b - 0.4]), [S1, S1]]) {
    if (a - g > 0.01) {
      const m = between(g, a);
      K.add('brushedAO', surf(m.length, 2, (i, j) => { const p = onArc(m[i], j ? lowAt(m[i]) : 1.5); return [side * XI, p[0], p[1], -side, 0, 0, m[i] / 9, j / 3, 0.5]; }));
    }
    g = b;
  }
  // the end of the spring bar in the first hole and of the pivot in the last, a hair under the wall
  const tip = [[TIP_R, -0.5, 0], [TIP_R, -0.13, 0], [TIP_R - 0.06, -0.07, 0.8], [TIP_R / 2, -0.05, 1], [0, -0.05, 1]];
  for (const [s, d, pin] of HOLES) if (pin) {
    const [u, v] = onArc(s, d);
    K.add('brushedAO', surf(21, 5, (i, j) => {
      const a = i / 20 * TAU, [q, h, n] = tip[j], w = 1.03 - n;
      return [side * (WALLX + h), u + q * Math.cos(a), v + q * Math.sin(a), side * n, w * Math.cos(a), w * Math.sin(a), a * TIP_R / 9, (q - h) / 9, j < 2 ? 0.4 : 0.9];
    }));
  }
}

/** A push button, standing out of its slot, and the foot that joins it to the lower blade. */
function button(K, side) {
  const g = BUTTON.gap, R = BUTTON.r, [sa, sb] = [SLOT.s[0] + g, SLOT.s[1] - g], [da, db] = [SLOT.d[0] + g, SLOT.d[1] - g];
  const ring = densify(roundPoly([[sa, da], [sb, da], [sb, db], [sa, db]], SLOT.r - g / 2, 5), 0.35, 0.1, 0.4), n = ring.length, rn = normals2(ring);
  const sm = (sa + sb) / 2, dm = (da + db) / 2, hs = (sb - sa) / 2, hd = (db - da) / 2, bow = BUTTON.out[1] - BUTTON.out[0];
  // its face is bowed along and ridged down the middle, as 12&60's macro shows it
  const high = ([s, d]) => WALLX + BUTTON.out[0] + bow * (1 - ((s - sm) / hs) ** 2) - BUTTON.ridge * Math.abs(d - dm) / hd;
  const V = (s, d, x, [nx, ns, nd], grey = 1) => { const p = onArc(s, d); return [side * x, p[0], p[1], side * nx, ...turn(s, ns, nd), 0, 0, grey]; };
  const inset = (i, by) => [0, 1].map(k => ring[i][k] - rn[i][k] * by);
  K.add('polishedAO', surf(n + 1, 2, (i, j) => { const p = ring[i % n]; return V(...p, j ? high(p) - R : WALLX - 0.7, [0, ...rn[i % n]], j ? 1 : 0.35); }));
  K.add('polishedAO', surf(n + 1, 5, (i, j) => {
    const k = i % n, t = j / 4 * Math.PI / 2;
    return V(...inset(k, R * (1 - Math.cos(t))), high(ring[k]) - R * (1 - Math.sin(t)), [Math.sin(t), rn[k][0] * Math.cos(t), rn[k][1] * Math.cos(t)]);
  }));
  K.add('polishedAO', surf(n + 1, 3, (i, j) => {                         // the two slopes, from the edge up to the ridge
    const k = i % n, p = inset(k, R), f = j / 2, way = Math.max(-1, Math.min(1, (p[1] - dm) * 3));
    return V(p[0], p[1] + (dm - p[1]) * f, high(ring[k]) + BUTTON.ridge * Math.abs(p[1] - dm) / hd * f, [1, 2 * bow * (p[0] - sm) / hs ** 2, BUTTON.ridge / hd * way]);
  }));
  const foot = px(FOOT), fn = normals2(foot), [x0, x1] = FOOT_X, m = foot.length;
  K.add('polishedAO', plate(foot, side * x1, side, 0.9));
  K.add('polishedAO', plate(foot, side * x0, -side, 0.6));
  K.add('polishedAO', surf(m + 1, 2, (i, j) => [side * (j ? x1 : x0), ...foot[i % m], 0, ...fn[i % m], 0, 0, 0.8]));
}

/** A blade: a strip of sheet along a line of (u, v), its long edges eased, both its ends closed. Returns its side outline. */
function blade(K, line, thick, half) {
  const n = line.length, len = [0], e = 0.09, h = thick / 2;
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const nor = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
  });
  const w = (i) => half(len[i] / len[n - 1]), off = (i, z) => [line[i][0] + nor[i][0] * z, line[i][1] + nor[i][1] * z];
  const face = (cols, at, [nx, nz]) => K.add('satin', surf(n, cols, (i, j) => {
    const [x, z] = at(i, j);
    return [x, ...off(i, z), nx, nor[i][0] * nz, nor[i][1] * nz, len[i] / 9, (x + z + 20) / 9];
  }));
  for (const s of [-1, 1]) {
    face(5, (i, j) => [(w(i) - e) * (j / 2 - 1), s * h], [0, s]);
    for (const t of [-1, 1]) face(2, (i, j) => [s * (j ? w(i) : w(i) - e), t * (j ? h - e : h)], [s, t]);
    face(2, (i, j) => [s * w(i), (j ? 1 : -1) * (h - e)], [s, 0]);
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]]) K.add('satin', surf(2, 2, (a, b) => [(a ? 1 : -1) * w(i), ...off(i, b ? h : -h), 0, s * nor[i][1], -s * nor[i][0], a, b / 9]));
  return [...line.map((_, i) => off(i, -h)), ...line.map((_, i) => off(i, h)).reverse()];
}

/** A round bar across the clasp from x0 to x1, its ends eased. */
const roller = (K, [u, v], x0, x1, r) => K.add('satin', surf(33, 4, (i, j) => {
  const a = i / 32 * TAU, x = [x0, x0 + 0.1, x1 - 0.1, x1][j], q = j % 3 ? r : r - 0.1;
  return [x, u + q * Math.cos(a), v + q * Math.sin(a), [-1, 0, 0, 1][j], Math.cos(a), Math.sin(a), a * r / 9, x / 9];
}));

export function buildClasp({ F = {}, report }) {
  const group = new THREE.Group(), L = solveBand(), K = mesher(), warn = (t) => (report.warnings = report.warnings || []).push(`clasp: ${t}`);
  const [yA, zA] = L.A.end;
  if (Math.abs(L.B.end[1] - zA) > 0.01 || Math.abs(yA + L.B.end[0] - BAND.clasp) > 0.01) warn('its two end pins are not where the bracelet leaves them');
  // the clasp's frame on the watch: u runs toward 6, v away from the wrist (down), so half a turn about x
  K.set(new THREE.Matrix4().makeTranslation(0, yA, zA).multiply(new THREE.Matrix4().makeRotationX(Math.PI)));
  cover(K);
  for (const s of [-1, 1]) { wall(K, s); button(K, s); }

  // the blades, their hinge and pivot
  const hinge = PX(HINGE), low = blade(K, curve(px(LOWER)), BLADE.lower, lowerHalf), upp = blade(K, curve(px(UPPER)), BLADE.upper, upperHalf);
  for (const [a, b] of [[-6.4, -3.25], [-3.15, 3.15], [3.25, 6.4]]) {
    roller(K, hinge, a, b, HINGE_R);
    for (const [e, s] of [[a, -1], [b, 1]]) K.add('polishedAO', surf(33, 2, (i, j) => {
      const t = i / 32 * TAU, q = j ? 0.5 : HINGE_R - 0.09;
      return [e - s * 0.002, hinge[0] + q * Math.cos(t), hinge[1] + q * Math.sin(t), s, 0, 0];
    }));
  }
  roller(K, hinge, -6.6, 6.6, HINGE_PIN);
  for (const s of [-1, 1]) K.add('satin', surf(25, 5, (i, j) => {         // the hinge pin's domed ends, turned: the grain runs round them
    const a = i / 24 * TAU, t = j / 4 * Math.PI / 2, q = Math.cos(t);
    return [s * (6.55 + 0.35 * Math.sin(t)), hinge[0] + 0.8 * q * Math.cos(a), hinge[1] + 0.8 * q * Math.sin(a), s * (Math.sin(t) + 1e-6), q * Math.cos(a), q * Math.sin(a), a * 0.8 / 9, 0.8 * q / 9];
  }));
  const pivot = PX(PIVOT);
  roller(K, pivot, -5.6, 5.6, PIVOT_R);
  for (const p of [pivot, onArc(...HOLES[0])]) roller(K, p, -XI + 0.2, XI - 0.2, TIP_R - 0.02);

  // the pieces that run in from each side: two prongs of the bracelet's outer rows and a lower polished body between them
  const runA = outline(RUN_A, 0.4, 0.6), runB = outline(RUN_B, 0.4, 0.6), pinB = PX(PIN_B), x = HALF + BAND.hair;
  const flank = { r: BAND.edge, out: true }, hid = { r: HAIR };
  for (const [prof, pin, kind] of [[runA, [0, 0], 'pin'], [runB, pinB, 'screw']]) {
    const how = { top: 'brushedAO', shade: lit(openness(prof, normals2(prof), [low, upp], 4), 0.3) };                  // the blades lie close under them
    bar(K, prof, () => x, () => LINK, { ...how, a: hid, b: { ...flank, hole: { y: pin[0], z: pin[1], kind } } });
    bar(K, prof, () => -LINK, () => -x, { ...how, a: flank, b: hid });   // no picture shows this side's pins: left plain
  }
  const [bodyA, bodyB] = [BODY_A, BODY_B].map(b => densify(roundPoly(b.map(p => [...PX(p), p[2]]), 0.2, 4), 0.8, 0.05, 1));
  for (const body of [bodyA, bodyB]) bar(K, body, () => -x - 0.1, () => x + 0.1, { top: 'polishedAO', a: hid, b: hid });

  // the box at the lower blade's end: two ears round the 6 side's prongs, and its floor
  const ear = outline(EAR, 0.8, 1.2), pin = PX(BOX_PIN), floor = px(FLOOR), fn = normals2(floor);
  const face = { r: 0.16, out: true, hole: { y: pin[0], z: pin[1], kind: 'pin' } }, back = { r: 0.06 };
  bar(K, ear, () => XI, () => WALLX, { top: 'polishedAO', a: back, b: face });
  bar(K, ear, () => -WALLX, () => -XI, { top: 'polishedAO', a: { ...face, hole: null }, b: back });
  floor.forEach((p, i) => {
    const k = (i + 1) % 4;
    K.add('brushedAO', ribbon([p, floor[k]], -WALLX + 0.12, WALLX - 0.12, [0, fn[i][0] + fn[k][0], fn[i][1] + fn[k][1]], i ? 0.7 : 1));
  });

  // dark behind the seams between the bracelet's last links and the run-in pieces
  const toClasp = (side) => ([y, z]) => [side ? yA + y : yA - y, zA - z];
  for (const [H, side, run, body] of [[L.A, 0, runA, bodyA], [L.B, 1, runB, bodyB]]) {
    const l = H.links[H.links.length - 1], end = side ? pinB : [0, 0], dir = side ? -1 : 1, name = side ? '6' : '12', to = LINK - 0.8;
    const moon = (y) => place(smoothMoon(y), l.at, l.heading).map(toClasp(side));
    const inside = (y) => toClasp(side)(place([[y + BAND.piece - GAP_IN, GAP_Z]], l.at, l.heading)[0]);
    const own = polyGap(moon(outerY()), run), mid = polyGap(moon(centreY()), body);
    if (own < 0.1) warn(`the last link comes within ${own.toFixed(3)} of the piece it hangs on, ${name} side`);
    if (mid < 0.08) warn(`the last centre piece comes within ${mid.toFixed(3)} of the clasp, ${name} side`);
    for (const [a, b] of [[HALF + 0.1, to], [-to, -HALF - 0.1]]) gapBar(K, inside(outerY()), [end[0] - dir * 0.6, end[1] - 0.1], a, b);
    gapBar(K, inside(centreY()), [end[0] + dir * 3, end[1] - 0.3], -HALF + 0.05, HALF - 0.05, { mirror: true });
    // the pin itself, across the hairlines
    dark(K, steps(12, i => [end[0] + 0.55 * Math.cos(i / 12 * TAU), end[1] + 0.55 * Math.sin(i / 12 * TAU)]), -LINK + 0.5, LINK - 0.5, false);
  }

  // the folded blades and the hinge against the links they lie beside
  const links = L.A.links.slice(-5).flatMap(l => [outerY(), centreY()].map(y => place(smoothMoon(y), l.at, l.heading).map(toClasp(0))));
  const barrel = steps(24, i => [hinge[0] + HINGE_R * Math.cos(i / 24 * TAU), hinge[1] + HINGE_R * Math.sin(i / 24 * TAU)]);
  const least = (q) => Math.min(...links.map(p => polyGap(p, q)));
  const air = { hinge: least(barrel), upper: least(upp), lower: least(low), run: Math.min(polyGap(runA, upp), polyGap(bodyA, upp)) };
  for (const [k, v] of Object.entries(air)) {
    if (v < 0.03) warn(`${k === 'run' ? 'the piece from 12 and the upper blade' : `the ${k} and the links beside it`} are ${v.toFixed(3)} apart`);
  }
  report.clasp = {
    air: Object.fromEntries(Object.entries(air).map(([k, v]) => [k, +v.toFixed(3)])),
    cover: [+(S1 - S0).toFixed(2), 2 * WALLX], name: [+(NAME_W * NAME_CAP).toFixed(2), NAME_CAP],
  };
  for (const m of K.meshes(F, 'clasp')) group.add(m);
  return { group };
}
