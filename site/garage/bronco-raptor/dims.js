// The truck in numbers, mm. x runs back from the front axle, y up from the front hub, z to the driver's side; the ground is at GROUND.
// [M] Ford's published figure. [R] read off Ford's own turntable pictures (36 of them, 10 degrees apart): the cameras of five were solved from about
// 45 points seen in several at once (0.84 px left over, a pixel is about 4 mm), then every place here was fixed by two or three pictures together, good
// to about 5 mm. [E] estimated. No three.js in this file, so that node can check it.
export const LENGTH = 4851, WIDTH = 2207, HEIGHT = 1976;       // [M] 191.0, 86.9 and 77.8 in
export const WHEELBASE = 2949;                                 // [M] 116.1 in
export const GROUND = -435;                                    // [R] under the hubs, the tires bearing the truck's weight

/** A curve through points that is smooth to its second derivative, so that a reflection has no kink in it. Straight on past its ends. */
export function spline(pts) {
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), h = [], a = new Array(n).fill(0), l = [1], mu = [0], z = [0], c = new Array(n).fill(0), b = [], d = [];
  for (let i = 0; i < n - 1; i++) h.push(x[i + 1] - x[i]);
  for (let i = 1; i < n - 1; i++) a[i] = 3 / h[i] * (y[i + 1] - y[i]) - 3 / h[i - 1] * (y[i] - y[i - 1]);
  for (let i = 1; i < n - 1; i++) { l[i] = 2 * (x[i + 1] - x[i - 1]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (a[i] - h[i - 1] * z[i - 1]) / l[i]; }
  for (let j = n - 2; j >= 0; j--) { c[j] = j ? z[j] - mu[j] * c[j + 1] : 0; b[j] = (y[j + 1] - y[j]) / h[j] - h[j] * (c[j + 1] + 2 * c[j]) / 3; d[j] = (c[j + 1] - c[j]) / (3 * h[j]); }
  const end = b[n - 2] + 2 * c[n - 2] * h[n - 2] + 3 * d[n - 2] * h[n - 2] ** 2;
  return (t) => {
    if (t <= x[0]) return y[0] + b[0] * (t - x[0]);
    if (t >= x[n - 1]) return y[n - 1] + end * (t - x[n - 1]);
    let i = 0; while (t > x[i + 1]) i++;
    const s = t - x[i]; return y[i] + s * (b[i] + s * (c[i] + s * d[i]));
  };
}
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 below zero, x above, with a soft corner r wide: a crease that is rounded as pressed steel is. */
export const hinge = (x, r) => (x / r > 30 ? x : r * Math.log(1 + Math.exp(x / r)));
export const bump = (x, w) => Math.exp(-((x / w) ** 2));
/** A corner from P along direction d (unit) to Q arriving along e, flat at both ends: no jump in curvature where it meets its neighbours. */
export function round(P, d, a, Q, e, b, t, o) {
  const s = 1 - t, k = [s ** 5, 5 * s ** 4 * t, 10 * s ** 3 * t * t, 10 * s * s * t ** 3, 5 * s * t ** 4, t ** 5];
  for (let i = 0; i < 2; i++) o[i] = k[0] * P[i] + k[1] * (P[i] + d[i] * a) + k[2] * (P[i] + 2 * a * d[i]) + k[3] * (Q[i] - 2 * b * e[i]) + k[4] * (Q[i] - b * e[i]) + k[5] * Q[i];
  return o;
}
const unit = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };

// ---- the body side: how far out (z) it stands at height y, at five stations along the truck [R], and smooth between them
const LOW = [[60, 866], [130, 885], [190, 898], [250, 908], [330, 914.5], [430, 917], [530, 914.5], [600, 911]];
const STATION = [
  [200, spline([[430, 914], [560, 913], [671, 907], [737, 900], [782, 885], [815, 866]])],
  [679, spline([...LOW.map(([y, z]) => [y, z - 8]), [677, 895], [747, 882], [815, 855], [879, 815]])],
  [1750, spline([...LOW, [650, 907], [708, 899], [766, 887.5], [823, 865], [877, 834]])],
  [2660, spline([...LOW.map(([y, z]) => [y, z - 6]), [674, 896], [746, 886], [782, 877], [818, 864], [855, 846], [891, 825], [927, 803]])],
  [3330, spline([[60, 856], [250, 896], [430, 903], [600, 898], [700, 884], [760, 871], [856, 842], [900, 818], [927, 799]])],
];
export const HANDLES = [1521, 2434];                                                                                     // the middle of each scoop [R]
export const CREASE_Y = 257, GROOVE_Y = 783;
export function sideZ(x, y) {
  const S = STATION; let z;
  if (x <= S[0][0]) z = S[0][1](y); else if (x >= S[4][0]) z = S[4][1](y);
  else { let i = 0; while (x > S[i + 1][0]) i++; const t = (x - S[i][0]) / (S[i + 1][0] - S[i][0]), w = t * t * t * (t * (6 * t - 15) + 10); z = lerp(S[i][1](y), S[i + 1][1](y), w); }
  if (x > 640 && x < 2420) z += (3.4 * bump(y - CREASE_Y, 6) - 0.10 * hinge(CREASE_Y - 4 - y, 4)) * smooth(690, 780, x) * (1 - smooth(2290, 2400, x));
  const g = smooth(560, 660, x) * (1 - smooth(2640, 2790, x)); if (g > 0) z -= 3.2 * g * bump(y - GROOVE_Y, 6);      // the thin pressed line along the shoulder
  for (const h of HANDLES) if (Math.abs(x - h) < 90 && Math.abs(y - 703) < 70) z -= 16 * smooth(1.14, 0.36, ((Math.abs(x - h) / 66) ** 2.5 + (Math.abs(y - 703) / 52) ** 2.5) ** 0.4);
  if (x < 300) z -= 72 * ((300 - x) / 860) ** 5;
  return z;
}
// ---- the front fender: up the side, then over the top to the hood. v is the height to 700, then the way along the skin.
export const FENDER_IN = 745;                                                                                             // where the hood begins [R]
export const fenderTop = spline([[-660, 722], [-626, 745], [-592, 788], [-546, 831], [-495, 856], [-430, 869], [-300, 877], [0, 885], [300, 892], [600, 899]]);   // [R]
export const TURN = 700, FENDER_END = 935;
const _r = [0, 0];
export function fenderSection(x, v, o) {      // -> [z, y]
  if (v <= TURN) { o[0] = sideZ(x, v); o[1] = v; return o; }
  const w = smooth(330, 640, x), z0 = sideZ(x, TURN), dz = sideZ(x, TURN + 4) - z0, top = fenderTop(x), drop = Math.min(1, (top - TURN) / 175), t = (v - TURN) / (FENDER_END - TURN);
  round([z0, TURN], unit(dz, 4), 46 * Math.max(0.12, drop), [FENDER_IN, top], unit(-1, lerp(0.14, 0.62, w)), lerp(34, 14, w), t, o);
  return o;
}
// ---- the nose: seen from above, the side turns the corner and runs across under the lamps
export const NOSE = { x: -420, z: 640, len: 380 };
const faceX = (z) => -775 + 1.82e-4 * z * z;                                                                                // [R]
/** The fender's whole skin. u is x along the side as far as NOSE.x, then runs round the corner (len) and across to the middle. */
export function fender(u, v, o) {
  if (u >= NOSE.x) { fenderSection(u, v, _r); o[0] = u; o[1] = _r[1]; o[2] = _r[0]; return o; }
  const y = Math.min(v, TURN), back = 0.0021 * hinge(410 - y, 10) ** 2 + 0.05 * hinge(y - 430, 12), z0 = sideZ(NOSE.x, y), dz = (sideZ(NOSE.x + 4, y) - z0) / 4, s = NOSE.x - u, z5 = NOSE.z, x5 = faceX(z5);
  let x, z;
  if (s < NOSE.len) { round([NOSE.x, z0], unit(-1, -dz), 95, [x5, z5], unit(-2 * 1.82e-4 * z5, -1), 78, s / NOSE.len, _r); x = _r[0] + back * smooth(0, NOSE.len, s); z = _r[1]; }
  else { z = z5 - (s - NOSE.len); x = faceX(z) + back; }
  if (v > TURN) {        // over the top to the hood's edge, as on the side; the corner of the lamp frame cuts it off
    const top = fenderTop(x), drop = Math.min(1, Math.max(0, top - TURN) / 175), dz1 = (sideZ(NOSE.x, TURN + 4) - sideZ(NOSE.x, TURN));
    round([z, TURN], unit(dz1, 4), 46 * Math.max(0.12, drop), [FENDER_IN, Math.max(TURN + 12, top)], unit(-1, 0.14 + 0.2 * (1 - drop)), Math.min(34, Math.max(4, z - FENDER_IN) * 0.24), (v - TURN) / (FENDER_END - TURN), _r);
    o[0] = x; o[1] = _r[1]; o[2] = _r[0]; return o;
  }
  o[0] = x; o[1] = y; o[2] = z; return o;
}
export const uOfNose = (z) => NOSE.x - NOSE.len - (NOSE.z - z);
/** The grille's own plane, as seen from above: lamps and frame stand on it. */
export const grilleX = (z) => { const a = Math.abs(z); return a < 760 ? faceX(a) : faceX(760) + 2 * 1.82e-4 * 760 * (a - 760) + 0.0055 * (a - 760) ** 2; };

// ---- the rear corner and the tailgate
export const REAR_X = spline([[250, 3640], [333, 3648], [560, 3650], [720, 3648], [811, 3640], [879, 3621], [930, 3606]]);                        // [R]
const CORNER = { x: 3530, z: 735, len: 190, n: 2.5 };
/** The painted shell from the doors back: u is x along the side, then runs round the rear corner and across the tailgate. v is the height. */
export function shell(u, y, o) {
  const c = CORNER;
  if (u <= c.x) { o[0] = u; o[1] = y; o[2] = sideZ(u, y); return o; }
  const Z = sideZ(c.x, y), X = REAR_X(y), t = (u - c.x) / c.len;
  if (t < 1) { const a = t * Math.PI / 2; o[0] = c.x + (X - c.x) * Math.sin(a) ** (2 / c.n) - recess(u, y); o[1] = y; o[2] = c.z + (Z - c.z) * Math.cos(a) ** (2 / c.n); return o; }
  const z = c.z - (u - c.x - c.len); o[0] = X + 10 * (1 - (z / c.z) ** 2) - recess(u, y) - 15 * smooth(1.05, 0.42, Math.hypot((z - 515) / 62, (y - 634) / 62)); o[1] = y; o[2] = z; return o;
}
/** The tailgate's middle lies back from the band above it and the one below; the lamps stand in the same recess. */
const recess = (u, y) => 16 * smooth(458, 494, y) * (1 - smooth(809, 818, y)) * smooth(CORNER.x + CORNER.len - 70, CORNER.x + CORNER.len, u);
export const uOfZ = (z) => CORNER.x + CORNER.len + CORNER.z - z;      // on the tailgate

// ---- the hood: a wide raised middle, a valley about 100 mm inside each edge, and a curl up to the fender's ridge at the front corners
export const HOOD = { z: FENDER_IN, len: 1357 };
export const lipX = (q) => -772 + 146 * q ** 2.3;                                                                                                    // [R]
export const hoodBack = (q) => 392 + 178 * smooth(0.36, 1.12, q);                                                                                     // [R] where it meets the cowl, off Ford's overhead picture
const RISE = spline([[0, 0], [14, 17], [30, 29], [61, 43], [120, 61], [252, 91], [392, 112], [572, 131], [772, 146], [1000, 156], [1360, 163]]);         // [R] height over the lip (743), by the way back from it
/** u is the way back from the front lip (0) to the cowl (HOOD.len); v runs from the driver's edge (0) across to the other (2 * HOOD.z). */
export function hood(u, v, o) {
  const z = HOOD.z - v, q = Math.abs(z) / HOOD.z, x = lipX(q) + u * (hoodBack(q) - lipX(q)) / HOOD.len, w = u * 1164 / HOOD.len, b = smooth(150, 640, w);
  const mid = 743 + RISE(w) + 9 * b, edge = fenderTop(lipX(1) + u * (hoodBack(1) - lipX(1)) / HOOD.len), low = lerp(743 + RISE(w), edge, 0.35 * b) - 13 * b, soft = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * k * (k * (6 * k - 15) + 10); };      // no jump in curvature, or the lamps' lines kink there
  o[0] = x; o[1] = low + (mid - low) * (1 - soft(0.56, 0.85, q)) + (edge - low) * soft(0.79, 1.03, q); o[2] = z; return o;
}
/** The u of a place x on the hood at z. */
export const uOfHood = (x, z) => { const q = Math.abs(z) / HOOD.z; return (x - lipX(q)) * HOOD.len / (hoodBack(q) - lipX(q)); };
/** The black insert's edge, [x, z, corner radius], from the cowl round the front to the middle [R] off Ford's overhead picture. */
export const INSERT = [[430, 538, 6], [352, 560, 30], [70, 540, 160], [-166, 372, 110]];

// ---- the greenhouse: door glass and hardtop sides lean in
export function glassZ(x, y) {
  const w = smooth(2540, 2720, x), t = Math.max(0, (x - 2720) / 670);
  const a = lerp(809 - (x < 1650 ? 27 * ((1650 - x) / 900) ** 2 : 0), 792 - 25 * t, w), b = lerp(0.176, 0.128 + 0.004 * t, w), h = (y - 900) / 430;
  return a - b * (y - 900) + 9 * h * (1 - h) - 0.0035 * hinge(y - 1322, 8) ** 2 * w;
}
export const TOP_X = spline([[900, 3603], [940, 3599], [1020, 3589], [1130, 3574], [1268, 3555], [1337, 3545], [1400, 3532]]);
const CORNER2 = { x: 3420, z: 612, len: 235, n: 2.5 }, EAVE = 1337;
/** The hard top's outer skin. y is a height up to the eave (1337); past it the skin turns in over the shoulder and y counts on, 190 to the flat of the roof. The lid lies on the very same shoulder. */
export function topShell(u, y, o) {
  const c = CORNER2, mid = c.x + c.len + c.z; if (u > mid) { topShell(2 * mid - u, y, o); o[2] = -o[2]; return o; }
  const h = Math.min(y, EAVE), off = 6 * smooth(1285, EAVE, h), Z = glassZ(Math.min(u, c.x), h) + off, X = TOP_X(h) + off, t = (u - c.x) / c.len;
  if (u <= c.x) { o[0] = u; o[2] = Z; }
  else if (t < 1) { const a = t * Math.PI / 2; o[0] = c.x + (X - c.x) * Math.sin(a) ** (2 / c.n); o[2] = c.z + (Z - c.z) * Math.cos(a) ** (2 / c.n); }
  else { const z = c.z - (u - c.x - c.len); o[0] = X + 8 * (1 - (z / c.z) ** 2); o[2] = z; }
  o[1] = y;
  if (y > EAVE) { const q = shoulder(1 - Math.min(190, y - EAVE) / 190, SKY2(Math.min(o[0], 3420)), _q); o[1] = q[1]; if (o[0] > c.x) o[0] = c.x + (o[0] - c.x) * q[0]; if (o[2] > c.z) o[2] = c.z + (o[2] - c.z) * q[0]; }
  return o;
}
export const uOfZ2 = (z) => CORNER2.x + CORNER2.len + CORNER2.z - z;

// ---- the windshield and its frame. v is the height of the glass plane; past HEAD it turns back over the header.
export const SHIELD = { low: 949, high: 1351, z: 600, len: 190, back: 95, head: 1364, turn: 95 };
const shieldX = (z, y) => 745 + 0.642 * (y - 949) - lerp(140, 72, (y - 949) / 400) * (1 - (z / 700) ** 2);                          // [R]
const pillarZ = (y) => 777 - 0.142 * (y - 950) - 0.0005 * hinge(y - 1240, 12) ** 2;                                         // [R] the frame's outside
/** u from 0 in the middle out to SHIELD.z, round the pillar (len), then back along its side. */
export function shield(u, v, o) {
  const S = SHIELD, z = Math.abs(u), k = Math.sign(u) || 1, y = Math.min(v, S.head), over = Math.max(0, v - S.head);
  let x, w, h = y;
  if (z <= S.z) { x = shieldX(z, y); w = z; }
  else {
    const x0 = shieldX(S.z, y), dx = (x0 - shieldX(S.z - 2, y)) / 2, Z = pillarZ(y), xe = 745 + 0.642 * (y - 949) + S.back, t = Math.min(1, (z - S.z) / S.len);
    round([S.z, x0], unit(1, dx), 42, [Z, xe], unit(0.12, 1), 22, t, _r); w = _r[0]; x = _r[1] + Math.max(0, z - S.z - S.len);
  }
  if (over > 0) { const t = over / S.turn; round([0, 0], unit(0.645, 1), 17, [84, 66], unit(1, 0.24), 13, t, _r); x += _r[0]; h += _r[1] * (1 - 0.32 * smooth(500, 720, w)); w -= 0.55 * over * smooth(560, 740, w); }
  o[0] = x; o[1] = h; o[2] = w * k; return o;
}
// ---- the roof: rails along both sides, a flatter middle, and a rounded shoulder down to the drip rail
const SKY = spline([[1022, 1390], [1070, 1420], [1132, 1438], [1200, 1448], [1326, 1454.5], [1555, 1460], [1900, 1462], [2300, 1462], [2700, 1457], [3000, 1452], [3250, 1447], [3400, 1443.5], [3468, 1436], [3508, 1416], [3528, 1392]]);   // [R]
export const ROOF = { z: 612, len: 190, seam1: 1826, seam2: 2566, eave: 1337, bow: 165 };
const SKY2 = (x) => SKY(Math.min(x, 3250)) - 0.022 * Math.max(0, x - 3250), _q = [0, 0];
/** The shoulder's section: t 0 on the flat, 1 at the eave; o = [how far out, 0 to 1; height]. */
const shoulder = (t, top, o) => { round([0, top], [1, 0], 27, [120, EAVE], unit(0.12, -1), 24, t, o); o[0] /= 120; return o; };
/** Where the lid's front seam runs at |z|. */
export const seam2 = (z) => ROOF.seam2 + ROOF.bow * (1 - smooth(290, 565, Math.abs(z)));
/** Three raised bands run along the roof: |z| to 63, and 311 to 439; each stops short of the seams [R]. */
const rib = (z, u) => (z < 190 ? 1 - smooth(60, 67, z) : smooth(308, 315, z) * (1 - smooth(436, 443, z))) * smooth(38, 48, Math.abs(u - ROOF.seam1)) * smooth(44, 54, Math.abs(u - seam2(z)));
/** The roof's flat: its crown, the rails beside it, the bands. */
const deck = (u, z, top) => top - 15 * (1 - smooth(543, 564, z)) * smooth(1090, 1230, u) * (1 - smooth(3330, 3470, u)) + 17 * (1 - smooth(0, 560, z)) * smooth(1080, 1250, u) * (1 - smooth(3330, 3500, u)) + 8 * rib(z, u) * smooth(1180, 1300, u) * (1 - smooth(3380, 3440, u));
/** Where the windshield's header ends, by the distance from the middle: how far back, and how high. The roof starts there, a joint's width behind. */
export const LIP_X = spline([[0, 1026], [200, 1032], [400, 1049], [550, 1069], [620, 1088], [700, 1094]]), LIP_Y = spline([[0, 1430], [400, 1430], [550, 1428], [620, 1415], [660, 1408], [700, 1396]]);
export function roof(u, v, o) {              // v from 0 in the middle out to ROOF.z, then over the shoulder (len)
  const z = Math.abs(v), k = Math.sign(v) || 1, top = SKY(u); let y, w = z;
  if (z <= ROOF.z) y = deck(u, z, top);
  else { const Z = glassZ(Math.min(u, 3420), EAVE) + 6, q = shoulder(Math.min(1.1, (z - ROOF.z) / ROOF.len), top, _q); w = ROOF.z + (Z - ROOF.z) * q[0]; y = q[1]; }
  if (u < 1300 && w < 700) { const x = LIP_X(w), f = (1 - smooth(x, x + 190, u)) * (1 - smooth(640, 700, w)); y = lerp(y, LIP_Y(w) + 2 + (u - x) * 0.13, f); }
  o[0] = u; o[1] = y; o[2] = w * k; return o;
}
/** The hard top's lid, laid out as seen from above: x along, z across. */
export function lid(x, zz, o) {
  const c = CORNER2, z = Math.abs(zz), top = SKY2(Math.min(x, c.x)), B = glassZ(Math.min(x, c.x), EAVE) + 6 - c.z, A = TOP_X(EAVE) + 6 - c.x + 8 * Math.max(0, 1 - (z / c.z) ** 2);
  const a = Math.max(0, (x - c.x) / A), b = Math.max(0, (z - c.z) / B), r = (a ** c.n + b ** c.n) ** (1 / c.n); let y = deck(x, z, top);
  if (r > 0) { let t0 = 0, t1 = 1.1; for (let i = 0; i < 26; i++) { const t = (t0 + t1) / 2; if (shoulder(t, top, _q)[0] < r) t0 = t; else t1 = t; } y += _q[1] - top; }
  o[0] = x; o[1] = y; o[2] = zz; return o;
}

// ---- outlines on the side, [x, y, corner radius?]
export const SEAM = {
  front: [[724, 125], [704, 192], [688, 294], [679, 395], [673, 541], [671, 676], [674, 740], [681, 806], [693, 846], [710, 879]],   // fender and front door [R]
  mid: [[1755, 125], [1751, 230], [1747, 345], [1743, 460], [1741, 574], [1741, 689], [1743, 766], [1746, 804], [1755, 842], [1770, 877]],   // the doors [R]
  rear: [[2664, 674], [2663, 766], [2658, 842], [2652, 930]],                      // rear door and quarter [R]
};
export const BELT = 879, BELT_REAR = 928, SILL = 124, KICK = [[2472, 879], [2551, 928]];
export const FLARE_F = {   // front wheel: where it leaves the body, and its lip [R]
  seam: [[-460, 442], [-452, 491], [-445, 541], [-419, 597], [-369, 648], [-313, 676], [-235, 704], [-145, 719], [-55, 726], [35, 726], [125, 724], [215, 719], [283, 710], [339, 693], [396, 659], [452, 597], [509, 519], [565, 429], [621, 327], [665, 237], [692, 165]],
  lip: [[-423, 448], [-350, 492], [-283, 537], [-216, 572], [-149, 589], [-38, 596], [74, 596], [185, 593], [252, 584], [307, 553], [352, 497], [407, 408], [463, 314], [519, 230], [552, 170]],
  out: spline([[-430, 1036], [-350, 1053], [-270, 1062], [-100, 1066], [100, 1067], [300, 1066], [450, 1047], [600, 1034]]),
};
export const FLARE_R = {
  seam: [[2316, 140], [2317, 192], [2325, 259], [2348, 338], [2381, 406], [2438, 495], [2505, 574], [2584, 636], [2665, 675], [2720, 703], [2799, 726], [2900, 739], [3013, 743], [3137, 743], [3249, 743], [3362, 740], [3435, 735], [3482, 710], [3522, 662], [3552, 607], [3574, 548], [3589, 490], [3598, 431], [3605, 352]],
  lip: [[2402, 140], [2413, 224], [2452, 307], [2508, 397], [2575, 469], [2655, 536], [2731, 569], [2809, 588], [2887, 594], [2998, 595], [3121, 595], [3188, 588], [3244, 561], [3288, 519], [3344, 446], [3400, 385], [3455, 348], [3530, 338]],
  out: spline([[2380, 1088], [2480, 1102], [2600, 1103], [2900, 1101], [3100, 1099], [3250, 1094], [3346, 1078], [3440, 1040], [3540, 1000]]),
};
export const TIRE = { r: 463, w: 318, front: 939, rear: 943 };        // [R] outside radius as drawn; the middle of the tread, each side
export const SPARE = { x: 3862, y: 658, z: 0, w: 318 };              // [R]

/** The figures against each other. Returns the lines that do not hold. */
export function checkDims() {
  const bad = [], near = (n, a, b, t) => { if (!(Math.abs(a - b) <= t)) bad.push(`${n}: ${a.toFixed(0)}, wants ${b} within ${t}`); }, o = [0, 0, 0];
  near('side at 188', sideZ(1750, 188), 899, 10); near('side at 419', sideZ(1750, 419), 917, 3); near('side at 766', sideZ(1750, 766), 888, 3); near('side at 877', sideZ(1750, 877), 836, 4);
  near('width over the tires', 2 * (TIRE.front + TIRE.w / 2), WIDTH, 25); near('fuel door top', sideZ(3248, 856), 842, 6); near('fuel door foot', sideZ(3435, 736), 876, 6);
  fender(-484, 370, o); near('fender front edge', o[2], 860, 8); fender(200, 812, o); near('fender shoulder', o[2], 850, 14);
  near('door glass top', glassZ(1826, 1322), 731, 5); near('quarter glass low rear', glassZ(3404, 972), 757, 6); near('quarter glass top front', glassZ(2714, 1337), 737, 6);
  shield(0, 1098, o); near('windshield middle', o[0], 728, 14);
  return bad;
}

/** Where the lamp frame ends on the fender: s = how far round the nose's corner (u = NOSE.x - s), y. From below the lamp round behind it to the top [R]. */
export const NOSE_EDGE = [[300, 437, 0], [222, 438, 50], [160, 452, 44], [150, 560, 0], [149, 660, 0], [152, 748, 34], [204, 750, 0]];
