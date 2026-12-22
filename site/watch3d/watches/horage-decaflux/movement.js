// Horage calibre K3 with the power reserve hand, as it shows through the sapphire back: plate, stepped outer ring, three grey
// bridges, the power reserve's window, wheels, the free-sprung balance and the rotor with its mosaic.
//
// Everything is built facing +Z in a frame where x runs right and y up as you look at the back with 12 up (crown on the
// LEFT); the group is then turned half round about Y, so nothing is mirrored. Heights in that frame are -z of the watch.
//
// Where things are [R]: the shop's photograph of this back was laid out flat again with a full camera, solved on the bridges'
// jewels, their round edge and the rotor's hub (60 px/mm, centre 948, 948; the older flattening is stretched by a tenth
// toward 6 o'clock). B() turns one of its pixels into millimetres on the bridges' level, and at() on any other level.
// K() does the same for the maker's straight-on render, used for what the rotor covers on the photograph.
//
// Left out on purpose: the small serial on the strip beside the balance, which belongs to one watch and is not legible.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge, rng, lathe } from '../../kit/geo.js';
import { polar as C, mmCanvas } from '../../kit/type.js';
import { makeFinishes, plate, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts } from '../../kit/finishes.js';
import { D } from './dims.js';
import { calm } from './finish.js';
import { H_CELLS, wordmark, fillShapes } from './emblem.js';
import { textLines, arcLines, paint } from './letters.js';

// ---------------------------------------------------------------------------------------------- places and heights

const FLOOR = -D.plateZ, TOP = -D.bridgeZ, ROTOR = -D.rotorZ;
const RING = TOP - 0.1;            // [E] the outer ring, a step below the bridges
const UNDER = TOP - 0.3;           // [E] the bridges' underside
const ROTOR_UNDER = TOP + 0.2;     // [E] the lowest point of the rotor's heavy rim

const B = (px, py) => [(px - 948) / 60, (948 - py) / 60];
/** A pixel of the flat photograph for a thing at height z: the camera looked in at a slant, 31 and 11 px for each mm. */
const at = (px, py, z) => B(px - 31 * (z - TOP), py + 11 * (z - TOP));
const K = (px, py) => [(px - 750) / 37.5, (750 - py) / 37.5];

const R_BRIDGE = 12.95, R_RING = 13.12;    // [R] the dark line between bridges and ring runs at 13.05
const BALANCE = B(1310, 1300), BALANCE_R = 4.35;
const GOLD_WHEEL = B(1262, 935), STEEL_WHEEL = B(1425, 901), FOURTH = B(943, 1337);
const PR = B(1632, 697);                   // the power reserve hand's hub

// the rotor, in its own frame with the weight toward -Y [R]
const ROTOR_R = 14.6, HUB_R = 4.85, NUT_R = 3.95, EDGE_Y = -1.55;
const SLOT_Y0 = -3.07, SLOT_Y1 = -3.52, SLOT_X = 10.5, ARC_R = 5.37;
const CELL_X = 1.41, CELL_Y = 1.46, LINE = 0.1, H_ROW = 3;      // the mosaic's pitch across and along, its lines, the H's first row
// NOT IN DIMS: the weight stands at 155 degrees, not D.rotorRest's 152: the older flattening leans the rotor's edge by 2.5
// degrees against its own mosaic, and with the camera solved the two are square to each other.
const REST = 155 * DEG + Math.PI / 2;

// ------------------------------------------------------------------------------------------------- small helpers

/** One geometry from many: only position, normal and uv, so that lathes and plates can go together. */
function join(list, what = 'parts') {
  const g = merge(list.map(a => (a.index ? a.toNonIndexed() : a)).map(a => { for (const k of Object.keys(a.attributes)) if (!['position', 'normal', 'uv'].includes(k)) a.deleteAttribute(k); return a; }));
  if (!g) throw new Error(`movement: could not merge ${what}`);
  return g;
}
/** A plate's edge in two: its sheer sides and, if it has one, its bevel. */
function sides(g) {
  const n = g.attributes.normal, pick = want => {
    const list = []; for (let i = 0; i < n.count; i += 3) if ((n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2) > 0.01) === want) list.push(i, i + 1, i + 2);
    if (!list.length) return null;
    const out = g.clone(); out.setIndex(list); return out.toNonIndexed();
  };
  return [pick(false), pick(true)];
}
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const disc = (p, r, n = 36) => ringPts(r, n, p[0], p[1]);
const shift = (pts, p) => pts.map(q => [q[0] + p[0], q[1] + p[1]]);
const turned = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
/** Points round p at radius r from angle a0 to a1, degrees anticlockwise from 3 o'clock. */
const arc = (p, r, a0, a1, step = 5) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]; }); };
/** Points at radius r round the middle from clock angle c0 to c1. */
const run = (r, c0, c1, step = 1.5) => arc([0, 0], r, 90 - c0, 90 - c1, step);
const angle = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / DEG;
/** A smooth line through points. */
const smooth = (pts, n = 40) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n).map(v => [v.x, v.y]);
/** The way round a disc that breaks the circle of radius R about the middle, entered as the clock turns. */
function bite(p, r, R) { const d = Math.hypot(...p), h = Math.acos((R * R - d * d - r * r) / (2 * d * r)) / DEG, a = Math.atan2(p[1], p[0]) / DEG; return arc(p, r, a + h, a + 360 - h, 6); }
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;
/** A bar from p to q, w0 wide at p and w1 at q, with round ends. */
function bar(p, q, w0, w1 = w0) { const a = angle(p, q); return [...arc(p, w0 / 2, a + 90, a + 270, 20), ...arc(q, w1 / 2, a - 90, a + 90, 20)]; }

// -------------------------------------------------------------------------------------------------- the outlines

/** The two edges of the bent slot between the barrel bridge and the balance bridge, from the rim inward. */
const SLOT_UP = [B(1722, 812), B(1640, 846), B(1562, 881), B(1535, 900), B(1430, 992)];
const SLOT_LOW = [B(1725, 857), B(1575, 920), B(1545, 942), B(1395, 1078), B(1298, 1165)];
const clock = ([x, y]) => Math.atan2(x, y) / DEG;

/** The barrel bridge, from the straight slot at 12 round to the bent one, cut away round the two wheels beside the hub. */
function barrelPlan() {
  const s = angle(STEEL_WHEEL, SLOT_UP[4]), e = angle(STEEL_WHEEL, B(1345, 962));
  return [K(785, 565), K(829, 272), ...run(R_BRIDGE, 10, clock(SLOT_UP[0]) - 0.3), ...SLOT_UP,
    ...arc(STEEL_WHEEL, 1.6, s - 4, e, 6), ...arc(GOLD_WHEEL, 1.5, -20, 118, 6), ...run(3.3, 80, 24, 6)];
}
/** The bridge on the crown's side and round to the balance: HORAGE at its top, the jewels' number at its foot. */
function trainPlan() {
  const edge = [B(1350, 1604), B(1300, 1605), B(1250, 1594), B(1200, 1578), B(1155, 1549), B(1120, 1518), B(1103, 1482), B(1076, 1441), B(1045, 1412), B(1022, 1360), B(1013, 1300), B(1014, 1215)];
  return [K(815, 268), K(768, 570), ...run(3.3, -14, -192, 6), ...smooth(edge.reverse()), ...run(R_BRIDGE - 0.08, clock(B(1350, 1604)) - 0.4, 364.6)];
}
/** The balance bridge: a broad foot at the rim, two arms and the eye round the balance's bearing. */
const EYE_R = 1.98;
const balancePlan = () => [...SLOT_LOW, ...arc(BALANCE, EYE_R, 104, 320, 6), B(1424, 1392), B(1540, 1369), B(1566, 1375), B(1597, 1397), ...run(R_BRIDGE, 124, clock(SLOT_LOW[0]) + 0.3)];
/** Its window with the round corners. */
const windowPlan = () => roundPoly([B(1452, 1100), [...B(1505, 1052), 0.75], [...B(1554, 1090), 0.8], [...B(1596, 1172), 1.5], [...B(1624, 1240), 1.2], [...B(1622, 1300), 0.4], B(1530, 1307), [...B(1450, 1325), 0.12], ...arc(BALANCE, EYE_R + 0.18, -4, 52, 8).map(p => [...p, 0])], 0.2, 5);

/** The sector-shaped window of the power reserve, and the raised grey field inside it, which leaves a bright crescent. */
const sectorPlan = () => roundPoly([[...B(1597, 562), 0.35], [...B(1630, 612), 1.2], [...B(1663, 692), 1.2], [...B(1682, 819), 0.2], B(1572, 808), [...B(1530, 757), 1.4], [...B(1507, 690), 1.4], [...B(1517, 625), 1.4], [...B(1558, 580), 0.8]], 0.12, 5);
const fieldPlan = () => roundPoly([[...B(1594, 585), 0.3], B(1625, 575), B(1690, 690), B(1705, 830), B(1652, 830), [...B(1626, 752), 0.1], [...B(1588, 748), 0.2], [...B(1552, 730), 1], [...B(1530, 680), 1.2], [...B(1540, 628), 1]], 0.02, 5);

/** The rotor's plan: half a disc and the hub's ring. */
function rotorPlan() {
  const a = Math.asin(EDGE_Y / ROTOR_R) / DEG, h = Math.asin(EDGE_Y / HUB_R) / DEG, x = HUB_R * Math.cos(h * DEG);
  return [...arc([0, 0], ROTOR_R, a, -180 - a, 1.5), [-x - 0.3, EDGE_Y], ...arc([0, 0], HUB_R, 180 - h - 3, h + 3, 3), [x + 0.3, EDGE_Y]];
}
/** The two long slots and the open arc round the hub, one opening. */
function rotorOpening() {
  const mid = (SLOT_Y0 + SLOT_Y1) / 2, r = (SLOT_Y0 - SLOT_Y1) / 2, a = Math.asin(SLOT_Y0 / HUB_R) / DEG, b = Math.asin(SLOT_Y1 / ARC_R) / DEG;
  return [...arc([-SLOT_X, mid], r, 270, 90, 20), ...arc([0, 0], HUB_R, -180 - a, a, 3), ...arc([SLOT_X, mid], r, 90, -90, 20), ...arc([0, 0], ARC_R, b, -180 - b, 3)];
}
function rotorRim() {
  const r0 = 12.9, a = Math.asin((EDGE_Y - 0.06) / ROTOR_R) / DEG, b = Math.asin((EDGE_Y - 0.06) / r0) / DEG;
  return [...arc([0, 0], ROTOR_R - 0.03, a, -180 - a, 1.5), ...arc([0, 0], r0, -180 - b, b, 2)];
}

// ------------------------------------------------------------------------------------------- textures of this calibre

const HALF = 14.8;
function mapOf(canvas, aniso, half, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);     // the parts' UVs are millimetres
  return t;
}
/** The sandblasted grain as a normal map that repeats every `tile` mm: pits about 0.05 mm across. */
function blasted(aniso, tile = 4, n = 512) {
  const rand = rng(1203), h = Float32Array.from({ length: n * n }, () => rand()), w = (i, j) => h[((j + n) % n) * n + (i + n) % n], px = new Uint8Array(n * n * 4);
  const soft = Float32Array.from({ length: n * n }, (_, k) => { const i = k % n, j = Math.floor(k / n); let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += w(i + a, j + b) * (a || b ? 1 : 2); return s / 10; });
  const v = (i, j) => soft[((j + n) % n) * n + (i + n) % n];
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
    const x = (v(i - 1, j) - v(i + 1, j)) * 1.6, y = (v(i, j - 1) - v(i, j + 1)) * 1.6, l = Math.hypot(x, y, 1);
    px[k] = 128 + 127 * x / l; px[k + 1] = 128 + 127 * y / l; px[k + 2] = 128 + 127 / l; px[k + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: aniso, needsUpdate: true });
  t.repeat.set(1 / tile, 1 / tile);
  return t;
}
/**
 * The rotor's mosaic, square to its straight edge: dark lines between satin tiles that differ a little, and the H's twelve
 * tiles a third brighter [R]. It only tints the metal, so a line stays darker than its tiles in every light.
 */
function mosaic(aniso) {
  const { c, x } = mmCanvas(2048, HALF), rand = rng(26), cell = (i, j, g) => { x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(i * CELL_X + LINE / 2, EDGE_Y - (j + 1) * CELL_Y + LINE / 2, CELL_X - LINE, CELL_Y - LINE); };
  x.fillStyle = '#e2e2e2'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = '#a3a5ab'; x.fillRect(-HALF, -HALF, 2 * HALF, HALF + EDGE_Y);
  for (let j = 0; j < 10; j++) for (let i = -11; i <= 10; i++) cell(i, j, Math.round(226 + 14 * (rand() - 0.5)));
  for (const [col, row] of H_CELLS) cell(col - 2, H_ROW + row, 253);
  return mapOf(c, aniso, HALF);
}

// [R] TWENTY-SIX (26) JEWELS stands at the foot of the bridge on the real watch; the rest is where the maker's render has it
const JEWELS = { r: 12.05, deg: 192.7, cap: 0.5, fit: 8.95 }, SWISS = { r: 13.85, deg: -68.2, cap: 0.52, fit: 5.2 };
const ROUND = B(1068, 1822), NAME = K(603.5, 415), CALIBRE = K(603.5, 517), SI2 = K(445.5, 721);
/** All the engraving: a pale lower lip, then the dark cut. */
function engraving(aniso) {
  const { c, x } = mmCanvas(4096, HALF), moved = (l, p) => l.map(s => Object.assign(shift(s, p), { closed: s.closed }));
  const si = (dx, cap, ch) => moved(textLines(ch, cap), [SI2[0] + dx, SI2[1] + 0.27]);
  const thin = [...moved(textLines('CALIBRE K3', 0.66, { fit: 4.62 }), CALIBRE), ...si(-0.5, 0.86, 'S'), ...si(0.42, 0.86, '2'),
    ...moved([[[0, -0.43], [0, 0.17]], [[0, 0.32], [0, 0.42]]], [SI2[0] - 0.05, SI2[1] + 0.27]),       // the small i
    Object.assign(roundPoly([[-1.04, -1.04], [1.04, -1.04], [1.04, 1.04], [-1.04, 1.04]], 0.16, 4).map(p => [p[0] + SI2[0], p[1] + SI2[1]]), { closed: true })];
  const round = arc(ROUND, 0.95, 20, 190);
  const bold = [...arcLines('TWENTY-SIX (26) JEWELS', JEWELS.r, JEWELS.deg, JEWELS.cap, { fit: JEWELS.fit, inward: true }), ...arcLines('SWISS MADE', SWISS.r, SWISS.deg, SWISS.cap, { fit: SWISS.fit }),
    ...moved(textLines('INSIDE', 0.34, { fit: 1.45 }), [SI2[0], SI2[1] - 0.6])];
  const name = wordmark(1.22).map(s => shift(s, NAME));
  for (const [colour, dx, dy] of [['rgba(150,152,160,0.55)', 0.022, -0.026], ['rgba(12,12,14,0.86)', 0, 0]]) {
    x.save(); x.translate(dx, dy); x.strokeStyle = x.fillStyle = colour;
    paint(x, thin, 0.075); paint(x, [round], 0.04); paint(x, bold, 0.085); fillShapes(x, name); x.restore();
  }
  return mapOf(c, aniso, HALF);
}

// ------------------------------------------------------------------------------------------------- the movement

export async function buildMovement({ M, renderer, frozen = false, report = {} }) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), started = performance.now();
  const group = new THREE.Group(), cal = new THREE.Group();
  cal.name = 'calibre K3'; cal.rotation.y = Math.PI; group.add(cal);

  // ---- materials
  const F = makeFinishes(M), own = [], keep = m => { own.push(m); return m; };
  for (const m of Object.values(F)) if (m.isMaterial && m !== M.polished) keep(m);
  const metal = o => keep(new THREE.MeshPhysicalMaterial({ metalness: 1, ...o }));
  const mats = {
    bridge: metal({ color: 0x626266, roughness: 0.5, normalMap: keep(blasted(aniso)), normalScale: new THREE.Vector2(0.45, 0.45) }),   // "finished in Mid Grey" [M]
    bevel: metal({ color: 0x8b8c92, roughness: 0.24 }),
    wall: metal({ color: 0x3b3b40, roughness: 0.5 }),                // the bridges' sheer sides, which stand in shade, the slots' floors; the reserve's hand
    steel: metal({ color: 0xc4c6cb, roughness: 0.34 }),
    satin: metal({ color: 0x66666a, roughness: 0.42 }),             // the balance cock, the strip by the balance
    polished: metal({ color: 0xdcdee2, roughness: 0.14 }),
    gun: metal({ color: 0x737478, roughness: 0.3 }),               // screws, the bearing's nut
    slot: metal({ color: 0xb9bcc2, roughness: 0.3 }),
    gold: metal({ color: 0xb79a6c, roughness: 0.38 }),
    gilt: metal({ color: 0xc99a52, roughness: 0.22 }),
    sun: keep(F.sunburst({ color: 0xaeb2b9, rays: 420, roughness: 0.3, tone: 0.25 })),
    ruby: F.ruby,
    shadow: F.shadow,
    rotor: keep(F.brushed({ color: 0xeceef3, angle: 90 * DEG, fine: 0.035, roughness: 0.4, tone: 0.18, glare: 0.06, map: keep(mosaic(aniso)), tint: true })),
  };
  calm(mats.bridge, 0.3, 'k3');
  calm(mats.satin, 0.3, 'k3');
  mats.ruby.color.set(0x5e1a4c); mats.ruby.emissive.set(0x4c1a40);   // [R] purple-pink, nearer violet than the kit's ruby

  const still = {}, put = (key, ...g) => { (still[key] ||= []).push(...g); };
  const slab = (key, outline, z0, z1, { edge = 'bevel', ...o } = {}) => { const p = plate(outline, { z0, z1, bevel: 0.05, ...o }); put(key, p.top); if (key !== 'bridge') { put(edge, p.edge); return; } const [side, turn] = sides(p.edge); put('wall', side); if (turn) put(edge, turn); };
  const fix = (p, r, z, deg, key = 'gun') => { const s = screw(p, r, z - 0.2, z, deg, { slot: 0.13 }); put(key, s.head); put(key === 'gun' ? 'slot' : 'gun', s.slot); };
  const stone = (p, r, z) => { const j = jewel(p, r, z, { segs: 28 }); put('ruby', j.stone, flat(disc(p, r * 0.3, 14), z - r * 0.33)); put('polished', j.pivot); };
  const gear = (key, p, o, edge = key) => { const g = wheel(o); put(key, g.top.translate(p[0], p[1], 0)); put(edge, g.edge.translate(p[0], p[1], 0)); };

  // ---- the plate, and a dark sheet that closes the gap between its edge and the case's wall
  slab('bridge', ringPts(D.moveR, 160), -D.moveTop, FLOOR, { bevel: 0 });
  put('shadow', flat(ringPts(D.backWallR - 0.05, 120), FLOOR - 0.1, [ringPts(D.moveR - 0.2, 120)]));

  // ---- the outer ring in its pieces, by clock angle [R]
  const ringScrews = [[B(1315, 200), 0.62, -88], [B(1765, 740), 0.62, 110], [B(1409, 1650), 0.63, 113], [K(783, 224), 0.58, 90]];
  const big = B(1220, 1750), lever = K(262, 694), peep = bar(C(14.05, -52.5), C(13.55, -52.5), 0.6);
  const holed = (list, more = 0.09) => list.map(([p, r]) => disc(p, r + more));
  const RIM = D.moveR - 0.05;
  const ring = (c0, c1, holes = [], rim = run(RIM, c0, c1)) => slab('bridge', [...run(R_RING, c1, c0), ...rim], FLOOR, RING, { holes, holeBevel: 0.07 });
  ring(8.8, 41, holed([ringScrews[0]]));
  ring(58.7, 79, holed([ringScrews[1]]));
  ring(81.2, 125);
  ring(142.5, 366.8, [...holed([ringScrews[2], ringScrews[3]]), peep], [...run(RIM, 142.5, clock(big) - 3), ...bite(big, 0.89, RIM), ...run(RIM, clock(big) + 3, 366.8)]);
  for (const [c0, c1] of [[9, 40.5], [59, 79], [81.4, 124], [146, 366]]) put('shadow', flat([...run(R_RING + 0.1, c1, c0), ...run(R_BRIDGE - 0.2, c0, c1)], TOP - 0.36));   // the dark line between ring and bridges
  for (const [p, r, deg] of ringScrews) { fix(p, r, RING - 0.03, deg); put('shadow', flat(disc(p, r + 0.12), RING - 0.2)); }
  // the big sunk screw by the balance [R]
  fix(big, 0.83, RING - 0.12, 84); put('shadow', flat(disc(big, 0.93), RING - 0.3));
  slab('bridge', disc(lever, 0.6), RING - 0.3, TOP + 0.02, { holes: [disc(lever, 0.42)] });
  // what the rotor covers on the photograph: a set screw in its collar and a round-ended opening, from the maker's render
  slab('steel', disc(lever, 0.32, 24), RING - 0.3, TOP - 0.04, { holes: [disc(lever, 0.13, 6)], bevel: 0.06 }); put('shadow', flat(disc(lever, 0.45), RING - 0.25));
  put('steel', flat(peep, RING - 0.5));
  // the clamp that holds the movement in its case, at 12
  { const p = K(873, 236); slab('satin', [...arc(p, 1.18, -188, 8, 8), K(926, 205), K(838, 198)], RING - 0.05, RING + 0.12, { edge: 'polished' }); fix(p, 0.8, RING + 0.28, 82, 'polished'); }

  // ---- the setting parts in the ring's opening at 2 o'clock [R]
  put('shadow', flat([...run(12.6, 60, 40, 3), ...run(14.6, 40, 60, 3)], FLOOR + 0.03));
  slab('bridge', [...run(14.42, 60, 40), ...run(RIM, 40, 60)], FLOOR, RING - 0.12);
  { const p = B(1512, 352); slab('gun', roundPoly([B(1478, 352), B(1516, 300), B(1604, 392), B(1570, 418), B(1510, 398)], 0.1, 3), FLOOR, TOP - 0.75, { edge: 'polished' }); fix(p, 0.55, TOP - 0.5, 62, 'polished'); }
  slab('polished', disc(B(1545, 387), 0.46, 28), TOP - 0.8, TOP - 0.62, { holes: [disc(B(1545, 387), 0.34, 24)] }); put('shadow', flat(disc(B(1545, 387), 0.36, 24), TOP - 0.7));
  slab('bridge', [B(1580, 425), B(1612, 398), B(1692, 490), B(1655, 512), B(1592, 470)], FLOOR, TOP - 0.7);
  gear('satin', at(1585, 545, TOP - 0.5), { r: 1.35, teeth: 34, depth: 0.16, spokes: 0, z0: TOP - 0.55, z1: TOP - 0.45 }, 'steel');

  // ---- the three bridges
  const J = [[B(1216, 604), 0.42], [B(1262, 797), 0.37], [B(1425, 901), 0.36]];
  const dark = [[B(1463, 741), 0.32], [B(1345, 822), 0.32]], pin = B(1506, 495);
  const sector = sectorPlan();
  slab('bridge', barrelPlan(), UNDER, TOP, { holes: [...holed(J, 0.02), ...holed(dark, 0.02), disc(pin, 0.33, 24), sector], holeBevel: 0.13, bevel: 0.06 });
  for (const [p, r] of J) stone(p, r, TOP - 0.1);
  for (const [p, r] of dark) put('shadow', flat(disc(p, r + 0.12), UNDER + 0.02));
  slab('polished', disc(pin, 0.25, 20), UNDER, TOP - 0.02, { holes: [disc(pin, 0.12, 14)], bevel: 0.05 }); put('shadow', flat(disc(pin, 0.34, 20), UNDER + 0.05));

  const J2 = [[FOURTH, 0.36], [B(1035, 1492), 0.38]], J3 = [[K(545, 760), 0.44]], pins = [[K(632, 474), 0.2], [K(343, 586), 0.22], [K(362, 670), 0.18]];
  slab('bridge', trainPlan(), UNDER, TOP, { holes: [...holed(J2, 0.44), ...holed(J3, 0.02), ...holed(pins, 0.1)], holeBevel: 0.11, bevel: 0.06 });
  for (const [p, r] of J2) { slab('satin', disc(p, r + 0.47), UNDER, TOP - 0.1, { holes: [disc(p, r + 0.02)], holeBevel: 0.14 }); stone(p, r, TOP - 0.18); }
  for (const [p, r] of J3) stone(p, r, TOP - 0.08);
  for (const [p, r] of pins) { slab('steel', disc(p, r, 20), UNDER, TOP - 0.05, { edge: 'polished' }); put('shadow', flat(disc(p, r + 0.12, 20), TOP - 0.2)); }

  const deep = B(1635, 1105);                                       // its screw stands well below the bridge
  slab('bridge', balancePlan(), TOP - 0.42, TOP, { holes: [windowPlan(), disc(deep, 0.86), disc(BALANCE, 1.3)], holeBevel: 0.06, bevel: 0.08 });
  fix(deep, 0.8, TOP - 0.45, 2); put('shadow', flat(disc(deep, 1), TOP - 0.62));
  put('shadow', flat(run(4.4, 0, 354, 6), UNDER + 0.05));           // the well under the rotor's bearing
  // the bent slot's floor, deeper in its middle, and the straight one's
  slab('wall', [B(1825, 770), B(1722, 808), B(1606, 858), B(1606, 912), B(1725, 860), B(1825, 818)], FLOOR, TOP - 0.55, { bevel: 0, edge: 'wall' });
  put('shadow', flat([B(1612, 850), B(1525, 892), B(1525, 965), B(1612, 912)], UNDER - 0.02));
  slab('wall', [B(1530, 890), B(1428, 984), B(1452, 1035), B(1530, 962)], UNDER - 0.2, UNDER - 0.01, { bevel: 0, edge: 'wall' });
  slab('wall', [K(810, 262), K(832, 268), K(796, 566), K(766, 570)], FLOOR, TOP - 0.55, { bevel: 0, edge: 'wall' });

  // ---- the power reserve display: a sunk rhodium floor, the grey field, the still hand
  put('steel', flat(sector, UNDER - 0.02));
  slab('bridge', fieldPlan(), UNDER - 0.02, UNDER + 0.06, { bevel: 0.03 });
  {
    const tip = B(1590, 803), hub = plate(disc(PR, 0.44, 30), { z0: UNDER, z1: TOP - 0.02, bevel: 0.05 }), hand = plate(bar(PR, tip, 0.4, 0.24), { z0: TOP - 0.12, z1: TOP - 0.04, bevel: 0.04 });
    put('wall', hub.top, hub.edge, hand.top, hand.edge);
    slab('polished', disc(PR, 0.25, 24), TOP - 0.1, TOP + 0.05, { holes: [disc(PR, 0.09, 12)], edge: 'polished' });
  }

  // ---- wheels beside the hub and in the escapement's opening
  gear('gold', GOLD_WHEEL, { r: 1.42, teeth: 32, depth: 0.19, spokes: 0, bore: 0.62, z0: TOP - 0.24, z1: TOP - 0.12 }, 'gilt');
  { const p = plate(disc(GOLD_WHEEL, 0.8), { holes: [disc(GOLD_WHEEL, 0.58)], z0: TOP - 0.2, z1: TOP - 0.06, bevel: 0.05 }); put('gilt', p.top, p.edge); }
  put('satin', flat(disc(GOLD_WHEEL, 0.64), TOP - 0.2)); stone(GOLD_WHEEL, 0.4, TOP - 0.1);
  gear('steel', STEEL_WHEEL, { r: 2.12, teeth: 46, depth: 0.22, spokes: 0, z0: UNDER - 0.12, z1: UNDER - 0.03 }, 'satin');
  gear('satin', STEEL_WHEEL, { r: 2.36, teeth: 52, depth: 0.22, spokes: 0, phase: 0.05, z0: UNDER - 0.3, z1: UNDER - 0.2 }, 'satin');
  gear('gold', FOURTH, { r: 2.46, teeth: 90, depth: 0.12, rim: 0.36, hub: 0.6, spokes: 5, spokeW: 0.26, phase: 0.62, z0: UNDER - 0.13, z1: UNDER - 0.03 }, 'gilt');

  // ---- under the balance: the pallet cock with its jewel, and the barrel's edge beyond [R]
  const COCK = FLOOR + 0.45, c = (x, y) => at(x, y, COCK);
  const palletJewel = c(1130, 1413);
  slab('steel', roundPoly([c(1040, 1200), c(1110, 1222), c(1190, 1290), c(1290, 1330), c(1310, 1480), [...c(1290, 1545), 0.15], c(1200, 1466), [...c(1168, 1457), 0.3], [...c(1130, 1480), 0.4], [...c(1080, 1450), 0.4], c(1050, 1350)], 0.2, 4), FLOOR, COCK, { holes: [disc(palletJewel, 0.44)], edge: 'polished' });
  stone(palletJewel, 0.38, COCK - 0.03);
  { const p = at(1330, 1100, FLOOR), g = plate(disc(p, 2.6, 90), { z0: FLOOR, z1: FLOOR + 0.3, holes: [disc(p, 2.2, 80)], bevel: 0.06 }); put('satin', g.top); put('polished', g.edge); }
  // the strip beside the balance: smooth, one step down (its serial is left out)
  slab('satin', [...arc(BALANCE, 4.6, -70, -14), ...run(RIM, 124.5, 143)], FLOOR, TOP - 0.7);

  // ---- the balance's bearing: a satin boss, the gilt shock spring, the red jewel; the black stud holder under it
  const boss = BALANCE;
  slab('steel', disc(boss, 1.55, 64), UNDER, TOP + 0.1, { holes: [disc(boss, 0.97, 48)], bevel: 0.06, edge: 'polished' });
  put('gilt', flat(disc(boss, 1.0), TOP - 0.12));
  { const p = plate(disc(boss, 0.93, 40), { holes: [disc(boss, 0.76, 36)], z0: TOP - 0.12, z1: TOP + 0.04, bevel: 0.05 }); put('gilt', p.top, p.edge); }
  for (const a of [35, 155, 275]) { const p = plate(shift(turned([...arc([0, 0], 0.72, -42, 42, 12), [0.42, 0.2], [0.42, -0.2]], a * DEG), boss), { z0: TOP - 0.1, z1: TOP + 0.02, bevel: 0.04 }); put('gilt', p.top, p.edge); }
  const heart = jewel(boss, 0.5, TOP + 0.02, { pivot: false, segs: 28 }); const red = [heart.stone, flat(disc(boss, 0.2, 16), TOP - 0.1)];
  { const s = (x, y) => B(x, y), o = plate([s(1236, 1392), s(1262, 1382), s(1338, 1396), s(1334, 1412), s(1312, 1450), s(1300, 1476), s(1250, 1462), s(1246, 1440), s(1200, 1436), s(1198, 1420), s(1226, 1420)], { z0: UNDER - 0.2, z1: TOP - 0.2, bevel: 0.05 }); put('shadow', o.top, o.edge); }
  for (const [x, y] of [[1258, 1408], [1302, 1418]]) { const p = B(x, y), q = B(x + 3, y + 22); slab('polished', bar(p, q, 0.13), TOP - 0.2, TOP - 0.12, { edge: 'polished', bevel: 0.03 }); }

  // ---- the balance: rim, four arms widening into the rim, their weights; and the silicon spring
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(BALANCE[0], BALANCE[1], 0); cal.add(balance);
  const Z = UNDER - 0.55, ARMS = [20, 110, 200, 290];               // [R] where the arms stand on the photograph
  {
    const parts = [], add = (o, z0, z1, opt = {}) => { const p = plate(o, { z0, z1, bevel: 0.05, ...opt }); parts.push(p.top, p.edge); };
    add(ringPts(BALANCE_R, 128), Z - 0.12, Z + 0.16, { holes: [ringPts(BALANCE_R - 0.24, 120)] });
    add(ringPts(0.8, 32), Z - 0.06, Z + 0.1);
    for (const a of ARMS) {
      const o = [[0.6, -0.3], [2.6, -0.24], [3.3, -0.5], [3.72, -1.05], ...arc([0, 0], BALANCE_R - 0.12, -16, 16, 4), [3.72, 1.05], [3.3, 0.5], [2.6, 0.24], [0.6, 0.3]];
      add(turned(o, a * DEG), Z - 0.06, Z + 0.08, { holes: [turned(arc([3.15, 0], 0.2, 0, 330, 30), a * DEG), turned([[3.6, -0.42], [3.95, -0.42], [3.95, 0.42], [3.6, 0.42]], a * DEG)] });
      add(turned([[3.52, -0.16], [4.05, -0.16], [4.05, 0.16], [3.52, 0.16]], a * DEG), Z - 0.1, Z + 0.17);
    }
    balance.add(mesh(join(parts), mats.steel, 'balance wheel'));
  }
  const spring = hairspring({ r0: 0.7, r1: 2.75, turns: 15, width: 0.05, height: 0.1, z: UNDER - 0.33, color: 0x23252b });
  spring.position.set(BALANCE[0], BALANCE[1], 0); spring.rotation.z = -100 * DEG; cal.add(spring); own.push(spring.material);

  // ---- the middle of the bearing stands still: a sunburst disc with three screws, seven balls showing round it [R]
  const FACE = ROTOR - 0.06, three = [[1.13, 81, -45], [1.13, 203, 90], [1.18, 323, 75]].map(([r, a, s]) => [[r * Math.cos(a * DEG), r * Math.sin(a * DEG)], s]);
  slab('sun', ringPts(2.74, 90), UNDER, FACE, { holes: [ringPts(0.32, 24), ...three.map(([p]) => disc(p, 0.67))], edge: 'polished' });
  for (const [p, s] of three) { fix(p, 0.62, FACE - 0.01, s); put('shadow', flat(disc(p, 0.7), FACE - 0.2)); }
  put('shadow', flat(ringPts(0.4, 20), FACE - 0.3));
  put('gilt', flat(ringPts(2.95, 90), FACE - 0.2, [ringPts(2.6, 80)]));
  for (let i = 0; i < 7; i++) { const a = (87 + i * 360 / 7) * DEG; put('polished', new THREE.SphereGeometry(0.1, 10, 8).translate(2.83 * Math.cos(a), 2.83 * Math.sin(a), FACE - 0.13)); }

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor'; cal.add(rotor);
  {
    const web = plate(rotorPlan(), { holes: [rotorOpening(), ringPts(NUT_R, 80)], z0: ROTOR - 0.28, z1: ROTOR, bevel: 0.07 });
    const rim = plate(rotorRim(), { z0: ROTOR_UNDER, z1: ROTOR - 0.2, bevel: 0 });
    // the bearing's nut: six notches in its edge, the rotor's own bright seat showing in them, a turned lip inside
    const nut = []; for (let i = 0; i < 6; i++) nut.push(...arc([0, 0], NUT_R - 0.03, 19 + 60 * i, 61 + 60 * i, 4), ...arc([0, 0], 3.58, 61 + 60 * i, 79 + 60 * i, 4));
    const body = plate(nut, { holes: [ringPts(2.98, 80)], z0: ROTOR - 0.3, z1: ROTOR - 0.1, bevel: 0.04 });
    const lip = lathe([[[3.28, ROTOR - 0.1], [3.24, ROTOR - 0.06], [3.12, ROTOR - 0.04], [2.96, ROTOR - 0.09], [2.92, ROTOR - 0.2]]], { segs: 96 });
    const seat = flat(ringPts(NUT_R + 0.1, 90), ROTOR - 0.17, [ringPts(3.4, 80)]);
    rotor.add(mesh(web.top, mats.rotor, 'rotor mosaic'));
    rotor.add(mesh(join([web.edge, rim.edge, seat]), mats.polished, 'rotor edges'), mesh(join([body.top, body.edge, lip]), mats.gun, 'rotor nut'));
  }
  rotor.rotation.z = REST;

  // ---- engraving, on the bridges and on the ring
  {
    const ink = keep(new THREE.MeshStandardMaterial({ map: keep(engraving(aniso)), transparent: true, roughness: 0.6, metalness: 0, depthWrite: false }));
    const box = ([x, y], w, h, z) => flat([[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], z), Z1 = TOP + 0.014;
    const band = ({ r, deg, fit, cap }, z) => { const h = fit / 2 / r / DEG + 1, e = cap / 2 + 0.08; return flat([...run(r - e, deg + h, deg - h), ...run(r + e, deg - h, deg + h)], z); };
    const m = mesh(join([box(NAME, 3.7, 0.72, Z1), box(CALIBRE, 2.5, 0.45, Z1), box(SI2, 1.15, 1.15, Z1), band(JEWELS, Z1), band(SWISS, RING + 0.014), box(ROUND, 1, 0.98, RING + 0.014)]), ink, 'engraving');
    m.renderOrder = 1; cal.add(m);
  }

  // ---- shade: the lamps throw no shadows inside the movement, and without them the bridges read as one sheet
  const shade = (shapes, blur, dark, clear = []) => {
    const { c: canvas, x, k } = mmCanvas(1024, HALF + 0.5);
    const fill = s => { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
    x.filter = `blur(${(blur * k).toFixed(1)}px)`; x.fillStyle = `rgba(8,8,10,${dark})`; shapes.forEach(fill);
    if (clear.length) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.75)'; clear.forEach(fill); }
    return keep(new THREE.MeshBasicMaterial({ map: keep(mapOf(canvas, aniso, HALF + 0.5)), transparent: true, depthWrite: false, toneMapped: false }));
  };
  const lay = (parent, outline, z, m, order) => { const o = mesh(flat(outline, z), m, 'shade'); o.renderOrder = order; parent.add(o); };
  lay(cal, ringPts(14.9, 96), FLOOR + 0.02, shade([ringPts(14.6, 90)], 0.3, 0.72, [disc([BALANCE[0] + 0.4, BALANCE[1] - 1.8], 2.4)]), 0);
  lay(rotor, ringPts(14.9, 120), ROTOR_UNDER - 0.13, shade([rotorPlan()], 0.35, 0.5), 3);

  const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; cal.add(fixed);
  for (const [key, list] of Object.entries(still)) { if (!mats[key]) throw new Error(`movement: no material called ${key}`); fixed.add(mesh(join(list, key), mats[key], `movement ${key}`)); }
  const shock = keep(F.ruby.clone()); shock.color.set(0x8c0f34); shock.emissive.set(0x5c0a28);
  fixed.add(mesh(join(red), shock, 'balance jewel'));

  // ---- checks that fail aloud
  const need = (ok, what) => { if (!ok) throw new Error(`movement: ${what}`); };
  need(Math.hypot(...BALANCE) + BALANCE_R < R_BRIDGE, 'the balance does not fit inside the bridges');
  need(JEWELS.r + JEWELS.cap / 2 < R_BRIDGE - 0.3, 'the jewels\' number runs over the bridge\'s edge');

  // ---- motion. dt = 0 means stand still
  const SWING = 2.4, swing = rotorSwing({ heavy: -Math.PI / 2, rest: REST });
  const spin = v => { if (!frozen) swing.kick(v); };
  const tick = (date, dt, camera) => {
    if (frozen || !dt) return;
    const a = SWING * beat(date, 3.5).swing;                        // 25,200 an hour [M]
    balance.rotation.z = a; spring.userData.wind(a);
    rotor.rotation.z = swing.step(dt, camera, cal, false);
  };

  let triangles = 0, draws = 0;
  cal.traverse(o => { if (o.isMesh) { draws++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.movement = { triangles: Math.round(triangles), draws, buildMs: Math.round(performance.now() - started) };
  const dispose = () => { cal.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); own.forEach(o => o.dispose()); };
  return { group, tick, spin, dispose };
}
