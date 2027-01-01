// The Sellita SW200 as Sinn's glass back shows it: balance and regulator at 12 o'clock, the self-winding bridge with its
// reversing wheels, the sunray-brushed plates and blued screws, and Sinn's rotor, a half disc with Geneva stripes, the
// black "Sinn" and a heavy rim.
//
// Every position is read off the maker's straight-on picture of the back (24.0 px/mm, the rotor's screw the centre), in
// millimetres from the axis, x to the right and y up AS SEEN FROM BEHIND with 12 o'clock up: a number can be checked
// against that picture. The parts are built facing +Z in a group turned half a turn about Y. The half under the rotor
// is hidden on that picture; what stands there is plain plate, seen only for a moment when the rotor swings.
// Heights are not in any picture: all are estimates, kept clear of the rotor by a check that can fail.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, roundPoly, merge } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, jewel, screw, domed, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { sinnShapes, strokeArc } from './logo.js';
import { D } from './dims.js';

// heights toward the glass (the world's z is the negative of these)
const Z = {
  body: -2.6, base: -0.75,                 // the main plate's face, frosted, round the balance
  plates: 0.36,                            // the barrel and train bridges, and the balance cock
  auto: 0.86,                              // the self-winding bridge
  rotor0: 1.12, rotor: -D.rotorZ - 0.06,   // the rotor's plate; its bearing is the highest thing
  rim: 0.5,                                // underside of the rotor's heavy rim
};
const EDGE = D.mvR - 0.05;
const BAL = [-0.65, 6.45], BAL_R = 5.3;    // the balance staff; the rim's radius
const ROTOR = { r: 12.5, rimIn: 9.98, inner: 7.6, boss: 4.05, top: -0.35, stripe: 2.05 };
const SCREWS = [                           // blued, slotted: centre, radius, height of the top, slot angle from +X
  [[-8.52, 5.9], 0.67, 0, -12], [[-8.05, 3.75], 0.68, 0, 96], [[7.02, 6.2], 0.75, 0, 12],
  [[-4.75, 3.1], 0.68, 1, 28], [[7.52, 0.95], 0.7, 1, -30],
];

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const put = (pts, at) => pts.map(p => [p[0] + at[0], p[1] + at[1]]);
const hole = (at, r, n = 28) => ringPts(r, n, at[0], at[1]);
/** Points round a circle about `at` between two angles (degrees from +X). */
const arcD = (r, a0, a1, at = [0, 0], step = 4) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]; });
};
/** A bar of even width along a run of points, with round ends. */
function bar(pts, w) {
  const L = [], R = [], n = pts.length;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2;
    L.push([p[0] + x, p[1] + y]); R.push([p[0] - x, p[1] - y]);
  });
  return [...R, ...L.reverse()];
}
/** The part of a toothed wheel between two angles (degrees), about `at`: all that an opening shows of it. */
const cog = (r, teeth, depth, a0, a1, at) => put([[0, 0], ...gearOutline(r, teeth, depth).filter(p => { const a = Math.atan2(p[1], p[0]) / DEG; return a > a0 && a < a1; }).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]))], at);
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.02, z1: z, bevel: 0 }).top;

/** The two lines of tiny lettering on the main plate outside the balance, on a clear film. */
function plateText(aniso) {
  const W = 2048, H = 512, x0 = -6.2, x1 = 3.0, y0 = 10.4, k = W / (x1 - x0);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.setTransform(k, 0, 0, -k, -x0 * k, H + y0 * k); x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#c9b15a'; strokeArc(x, 'DM18.2/166', 11.88, 1.35, 0.5, 3.1, { inward: true, weight: 0.15 });
  x.strokeStyle = '#e6e6e4'; strokeArc(x, 'SW200-1', 11.92, -17.4, 0.52, 2.95, { inward: true, weight: 0.15 });
  x.lineWidth = 0.06; for (const a of [10.4, -8.6]) { x.beginPath(); x.moveTo(11.5 * Math.sin(a * DEG), 11.5 * Math.cos(a * DEG)); x.lineTo(12.3 * Math.sin((a - 1.2) * DEG), 12.3 * Math.cos((a - 1.2) * DEG)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  // laid on a strip of the plate between the balance and its edge
  const a0 = -29 * DEG, a1 = 14 * DEG, g = gridGeo(2, 40, (i, j, o) => { const r = 11.45 + 1.15 * i, a = a0 + (a1 - a0) * j / 39; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = Z.base + 0.012; },
    (i, j, o) => { const r = 11.45 + 1.15 * i, a = a0 + (a1 - a0) * j / 39; o[0] = (r * Math.sin(a) - x0) * k / W; o[1] = (r * Math.cos(a) - y0) * k / H; }, { flip: true });
  return { g, t };
}

export async function buildMovement({ M, frozen, report }) {
  const warn = line => report.warnings.push(`movement: ${line}`);
  const F = makeFinishes(M);
  const group = new THREE.Group(); group.name = 'SW200';
  const mv = new THREE.Group(); mv.name = 'as seen from behind'; mv.rotation.y = Math.PI;
  group.add(mv);

  // ---- the metals
  const frost = new THREE.MeshPhysicalMaterial({ color: 0x9d9b98, metalness: 1, roughness: 0.5 });       // the main plate: fine matt nickel
  const grey = new THREE.MeshPhysicalMaterial({ color: 0x86837f, metalness: 1, roughness: 0.42 });       // the regulator, the pallet bridge
  const sunLeft = F.sunburst({ rays: 380, centre: [-4.5, 13.5], color: 0xc9c5bf, roughness: 0.38, relief: 0.2, tone: 0.42 });      // plates: coarse sunray
  const sunRight = F.sunburst({ rays: 380, centre: [6.4, 9.0], color: 0xc9c5bf, roughness: 0.38, relief: 0.2, tone: 0.42 });
  const sunAuto = F.sunburst({ rays: 700, centre: [0, 0], color: 0xc4c0ba, roughness: 0.42, relief: 0.12, tone: 0.26 });
  const cockGrain = F.brushed({ angle: -24 * DEG, fine: 0.07, color: 0xc2beb8, roughness: 0.42, relief: 0.1, tone: 0.22 });
  const stripes = F.stripes({ width: ROTOR.stripe, angle: 90 * DEG, centre: [0.2, 0], dish: 0.07, color: 0xcfccc7, roughness: 0.38, relief: 0.13, tone: 0.3 });
  const sunRotor = F.sunburst({ rays: 900, color: 0xb0aca6, roughness: 0.42, relief: 0.12, tone: 0.28 });
  const sunRim = F.sunburst({ rays: 520, color: 0xcbc7c1, roughness: 0.38, relief: 0.2, tone: 0.42 });
  const gilt = F.grain({ color: 0xd9b25c, roughness: 0.32 }), gold = new THREE.MeshPhysicalMaterial({ color: 0xe3bd68, metalness: 1, roughness: 0.2 });
  const brass = F.sunburst({ rays: 300, centre: [2.45, 2.7], color: 0xb08d46, roughness: 0.42 }), copper = new THREE.MeshPhysicalMaterial({ color: 0xb57a48, metalness: 1, roughness: 0.34 });
  const steel = F.grain({ color: 0xa9a6a2, roughness: 0.32 });
  const blued = new THREE.MeshPhysicalMaterial({ color: 0x1d3366, metalness: 0.9, roughness: 0.42 });
  const slotGrey = new THREE.MeshPhysicalMaterial({ color: 0x9a948a, metalness: 1, roughness: 0.45 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, metalness: 0, roughness: 0.55 });
  const purple = F.ruby.clone(); purple.color.set(0x5a2c55); purple.emissive.set(0x1c0a1c);
  const pink = F.ruby.clone(); pink.color.set(0xa5267e); pink.emissive.set(0x5a0a40);

  const S = {};   // still parts, gathered by metal
  const mats = { frost, grey, sunLeft, sunRight, sunAuto, cockGrain, gold, gilt, brass, copper, steel, blued, slotGrey, purple, pink, polished: F.polished, shadow: F.shadow, dark: M.dark };
  const lay = (key, ...g) => { (S[key] ??= []).push(...g); };
  const part = (key, outline, o) => { const p = plate(outline, o); lay(key, p.top); lay('polished', p.edge); };
  const pin = (at, r, z) => { const p = plate(hole(at, r, 22), { z0: z - 0.3, z1: z, bevel: 0.05 }); lay('polished', domed(p.top, at, r, 0.3), p.edge); };
  const ringOf = (key, at, r1, r0, z0, z1, bevel = 0.04) => part(key, hole(at, r1, 48), { holes: [hole(at, r0, 40)], z0, z1, bevel });

  // ---- the main plate, and what lies on it round the balance
  { const g = new THREE.CylinderGeometry(EDGE, EDGE, Z.base - 0.03 - Z.body, 96); g.rotateX(Math.PI / 2); g.translate(0, 0, (Z.base - 0.03 + Z.body) / 2); lay('dark', g); }
  part('frost', ringPts(EDGE, 160), { z0: Z.base - 0.1, z1: Z.base, bevel: 0.04 });
  // a step in the plate round the balance's well, its edge a bright line
  part('frost', [...arcD(12.6, 62, 78), ...arcD(6.4, 72, -10, BAL, 5)], { z0: Z.base, z1: Z.base + 0.14, bevel: 0.03 });
  part('frost', [...arcD(12.6, 118, 104), ...arcD(6.4, 118, 176, BAL, 5)], { z0: Z.base, z1: Z.base + 0.14, bevel: 0.03 });
  // the pallet bridge behind the balance, with its pin, and a brass wheel to the left of it
  part('grey', roundPoly([[-2.2, 9.2], [0.4, 9.65], [3.6, 8.75], [3.95, 8.1], [2.7, 6.2], [0, 5.0], [-2.6, 6.4]], 0.35, 4), { z0: Z.base, z1: Z.base + 0.2, bevel: 0.03 });
  ringOf('steel', [3.15, 8.15], 0.4, 0.27, Z.base, Z.base + 0.27); pin([3.15, 8.15], 0.26, Z.base + 0.24);
  lay('brass', flat(hole([-4.5, 7.95], 1.05, 36), Z.base + 0.16)); lay('shadow', flat(hole([-4.5, 7.95], 1.16, 36), Z.base + 0.02));

  // ---- the plates either side: coarse sunray, parted by dark joints
  const P = { z0: Z.base, z1: Z.plates, bevel: 0.05 };
  // left: the plate over the crown side, and the piece under it down to the rotor
  part('sunLeft', [...arcD(EDGE, 129, 172.6), [-11.0, 1.62], [-10.55, 1.75], [-10.3, 2.05], [-10.1, 3.2], [-9.3, 5.15], [-8.0, 7.0], [-6.75, 8.35]], { ...P, holes: [hole([-7.78, 8.42], 0.36)] });
  pin([-7.78, 8.42], 0.27, Z.plates + 0.02); pin([-11.45, 2.25], 0.33, Z.plates + 0.03);
  part('sunLeft', [...arcD(EDGE, 173.4, 188), [-10.6, -1.8], [-10.72, 1.2], [-10.95, 1.44]], P);
  // right: the outer plate with the big steel screw, the inner one with the blued screw
  part('sunRight', [...arcD(EDGE, -14, 51), [6.6, 8.32], [8.0, 6.95], [9.2, 5.5], [10.05, 3.6], [10.45, 1.6], [10.55, 0], [10.4, -2.6]], { ...P, holes: [hole([8.4, 7.8], 0.36), hole([10.6, 6.0], 1.42, 44)] });
  pin([8.4, 7.8], 0.29, Z.plates + 0.02);
  part('sunRight', [[6.5, 8.22], [6.1, 7.2], [6.0, 5.6], [6.9, 4.7], [8.2, 2.4], [8.7, -0.4], [8.5, -2.6], [10.2, -2.6], [10.34, 0], [10.24, 1.6], [9.85, 3.5], [9.0, 5.35], [7.85, 6.8]], { ...P, holes: [hole([8.15, 4.55], 0.5)] });
  lay('grey', flat(hole([8.15, 4.55], 0.52), Z.plates - 0.12));
  // the big slotted steel screw of the barrel in its rings
  ringOf('steel', [10.6, 6.0], 1.38, 1.1, 0, Z.plates + 0.03); ringOf('steel', [10.6, 6.0], 1.06, 0.8, 0, Z.plates + 0.07);
  { const s = screw([10.6, 6.0], 0.76, 0, Z.plates + 0.05, -20, { slot: 0.12 }); lay('steel', s.head); lay('shadow', s.slot, flat(hole([10.6, 6.0], 1.42, 40), 0.02)); }
  // the balance cock: from the blued screw at the left in to the ring round the staff
  part('cockGrain', [[-6.35, 8.28], [-5.2, 8.08], [-3.6, 8.12], [-2.4, 8.35], ...arcD(2.75, 128, 40, BAL, 6), ...arcD(1.9, 40, -90, BAL, 8), [-1.1, 4.62], [-2.4, 4.55], [-4.3, 4.5], [-7.0, 4.1], [-8.0, 4.7], [-9.0, 3.4], [-9.8, 3.4], [-9.15, 5.05], [-7.85, 6.85]],
    { z0: 0.1, z1: Z.plates, bevel: 0.05, holes: [hole(SCREWS[0][0], 0.8)] });
  lay('shadow', flat(hole(SCREWS[0][0], 0.82), 0.12));
  // the lever and the little plate below it, with the winding work showing dark behind
  part('cockGrain', roundPoly([[-10.35, 1.2], [-9.9, 3.3], [-9.0, 3.5], [-8.3, 2.95], [-8.35, 2.65], [-9.2, 2.6], [-9.7, 2.1]], 0.12, 3), { z0: -0.2, z1: Z.plates, bevel: 0.05 });
  lay('shadow', flat([[-10.6, -2.6], [-7, -2.6], [-7, 4.3], [-10.3, 3.6]], -0.42));
  part('steel', roundPoly([[-9.3, 1.75], [-8.2, 2.5], [-7.4, 2.5], [-7.4, 1.95], [-8.4, 2.0], [-9.0, 1.45]], 0.12, 3), { z0: -0.35, z1: -0.05, bevel: 0.04 });
  part('grey', gearOutline(2.75, 40, 0.24).map(p => [p[0] - 6.65, p[1] - 0.95]), { z0: -0.4, z1: -0.18, bevel: 0 });
  part('gilt', gearOutline(0.62, 14, 0.14).map(p => [p[0] - 10.1, p[1] + 0.35]), { z0: -0.4, z1: 0.0, bevel: 0 });

  // ---- the self-winding bridge, sunray from the middle, with its two openings over the reversing wheels
  {
    const slotA = [...arcD(2.98, 95, -2, [2.45, 2.7], 6), ...arcD(5.72, 31, 65, [0, 0], 4)];
    const slotB = [...arcD(7.1, -2, 9.5, [0, 0], 3), [6.0, 1.15], [5.88, 0.6], [5.9, -0.25]];
    part('sunAuto', [[-8.6, -2.6], [-8.62, -0.4], [-8.32, 1.6], [-7.55, 3.95], [-4.2, 4.38], [-2.6, 4.55], ...arcD(2.25, 238, 308, BAL, 7), [2.0, 5.78], [4.85, 6.85], [5.7, 6.15], [6.85, 4.95], [8.05, 2.6], [8.55, 0.2], [8.45, -2.6]],
      { z0: 0.4, z1: Z.auto, bevel: 0.07, holes: [slotA, slotB, hole([3.02, 3.42], 0.42), hole([5.25, 5.52], 0.29), hole(SCREWS[3][0], 0.8), hole(SCREWS[4][0], 0.82), hole([6.38, 2.2], 0.4)], holeBevel: 0.05 });
    lay('shadow', flat([...arcD(6.3, -5, 88, [0, 0], 6), [0, 0]], 0.42), flat(hole(SCREWS[3][0], 0.82), 0.45), flat(hole(SCREWS[4][0], 0.84), 0.46));
    // the reversing wheels: brass, their teeth in the light
    const w1 = plate(cog(2.86, 44, 0.42, -35, 92, [2.45, 2.7]), { z0: 0.45, z1: 0.62, bevel: 0 }), w2 = plate(cog(2.45, 38, 0.36, -60, 78, [4.62, -0.55]), { z0: 0.45, z1: 0.6, bevel: 0 });
    lay('brass', w1.top, w2.top); lay('copper', w1.edge, w2.edge);
    { const p = plate(hole([3.9, 4.48], 0.27, 20), { z0: 0.5, z1: 0.72, bevel: 0.05 }); lay('copper', p.top, p.edge); }
    const j = jewel([3.02, 3.42], 0.4, Z.auto - 0.02, { segs: 24 }); lay('purple', j.stone); lay('polished', j.pivot);
    lay('steel', flat(hole([5.25, 5.52], 0.3), Z.auto - 0.03));
    ringOf('polished', [6.38, 2.2], 0.39, 0.22, 0.5, Z.auto + 0.05); lay('steel', flat(hole([6.38, 2.2], 0.24), Z.auto - 0.03));
    // the turned groove round the bridge, its left arm lower on the outside
    lay('grey', flat([...arcD(6.9, 180, 126), ...arcD(6.76, 126, 180)], Z.auto + 0.006));
  }
  for (const [at, r, high, deg] of SCREWS) {
    const z = (high ? Z.auto : Z.plates) + 0.03, s = screw(at, r, z - 0.4, z, deg, { slot: 0.15 });
    lay('blued', s.head); lay('slotGrey', s.slot);
  }

  // ---- regulator, stud and shock setting over the balance
  {
    const z = Z.plates, B = BAL;
    ringOf('grey', B, 2.34, 1.72, z - 0.1, z + 0.14, 0.06);                       // the regulator's ring
    ringOf('polished', B, 1.66, 1.42, z - 0.1, z + 0.16, 0.04);
    ringOf('steel', B, 1.4, 1.02, z - 0.1, z + 0.12, 0.04);
    // its fork at the left, round the steel screw of the fine adjustment
    part('grey', bar([[-2.75, 7.0], [-4.0, 7.12], [-5.35, 7.35]], 0.34), { z0: z, z1: z + 0.14, bevel: 0.04 });
    part('grey', bar([[-2.75, 6.0], [-4.0, 5.55], [-5.3, 5.3]], 0.34), { z0: z, z1: z + 0.14, bevel: 0.04 });
    part('grey', [[-2.6, 7.12], [-3.7, 6.95], [-3.55, 6.32], [-3.7, 5.8], [-2.6, 5.9]], { z0: z, z1: z + 0.13, bevel: 0.04 });
    part('grey', [...arcD(0.98, 58, 302, [-5.35, 6.28], 8), ...arcD(0.78, 302, 58, [-5.35, 6.28], 8)], { z0: z, z1: z + 0.1, bevel: 0.03 });
    const s = screw([-5.35, 6.28], 0.67, z, z + 0.12, -20, { slot: 0.12 }); lay('steel', s.head); lay('slotGrey', s.slot);
    // the stud's block at the upper right with its little screw, and the blued one behind it
    part('steel', roundPoly([[1.35, 8.3], [2.05, 8.72], [2.45, 7.85], [1.75, 7.5]], 0.14, 3), { z0: z - 0.1, z1: z + 0.13, bevel: 0.05 });
    pin([1.88, 8.14], 0.16, z + 0.15);
    part('grey', bar([[0.95, 8.2], [1.6, 8.0]], 0.4), { z0: z - 0.15, z1: z + 0.06, bevel: 0.03 });
    { const q = screw([1.98, 7.0], 0.62, -0.2, 0.1, 60, { slot: 0.15 }); lay('blued', q.head); lay('slotGrey', q.slot); }
    // the shock setting: gilt lyre spring over the pink cap jewel
    lay('frost', flat(hole(B, 1.04, 36), z + 0.0));
    const lobes = Array.from({ length: 72 }, (_, i) => { const a = TAU * i / 72, r = 0.86 + 0.13 * Math.cos(3 * (a - 1.9)); return [B[0] + r * Math.cos(a), B[1] + r * Math.sin(a)]; });
    part('gold', lobes, { holes: [hole(B, 0.69, 30)], z0: z, z1: z + 0.1, bevel: 0.03 });
    part('gold', bar([[-1.0, 5.75], [-1.2, 5.1]], 0.42), { z0: z, z1: z + 0.1, bevel: 0.03 });
    part('gold', bar([[-0.45, 7.2], [-0.32, 7.62]], 0.2), { z0: z, z1: z + 0.1, bevel: 0.03 });
    const j = jewel(B, 0.72, z + 0.13, { segs: 32 }); lay('pink', j.stone); lay('polished', j.pivot);
  }

  // ---- the rotor's bearing, which stays: hub, cage and the blued screw
  {
    const top = Z.rotor + 0.02;
    ringOf('steel', [0, 0], 1.42, 1.0, 0.9, top); ringOf('polished', [0, 0], 0.99, 0.86, 0.9, top + 0.02, 0.05);
    const s = screw([0, 0], 0.84, 0.9, top + 0.03, 47, { slot: 0.15 }); lay('blued', s.head); lay('slotGrey', s.slot);
    lay('shadow', flat(ringPts(1.85, 48), 1.16));
    for (let k = 0; k < 5; k++) { const b = new THREE.SphereGeometry(0.13, 12, 8); b.translate(1.62 * Math.cos(k * TAU / 5 + 0.95), 1.62 * Math.sin(k * TAU / 5 + 0.95), top - 0.1); lay('polished', b); }
  }

  const fixed = new THREE.Group(); fixed.name = 'plates and bridges';
  for (const [key, list] of Object.entries(S)) {
    // what stands out over the movement's edge (the rings of the big barrel screw) is cut back to it, out of sight
    const g = join(list), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); if (r > EDGE) p.setXY(i, p.getX(i) * EDGE / r, p.getY(i) * EDGE / r); }
    fixed.add(mesh(g, mats[key], `movement ${key}`));
  }
  { const { g, t } = plateText(M.maxAniso || 8); fixed.add(mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.5, metalness: 0.3 }), 'plate lettering')); }
  mv.add(fixed);

  // ---- the balance, gilt, three arms, and its spring
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(BAL[0], BAL[1], 0);
  {
    const w = wheel({ r: BAL_R, teeth: 0, rim: 0.42, hub: 0.75, spokes: 3, spokeW: 0.72, z0: -0.4, z1: -0.12, bevel: 0.05, phase: 117 * DEG, round: 110 });
    balance.add(mesh(w.top, gilt, 'balance wheel'), mesh(w.edge, gold, 'balance edges'));
  }
  const spring = hairspring({ r0: 0.6, r1: 2.6, turns: 11, width: 0.04, height: 0.1, z: -0.05, color: 0xc9a65e, segs: 36 });
  spring.position.set(BAL[0], BAL[1], 0);
  mv.add(balance, spring);

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor';
  {
    const R = ROTOR, y = R.top, a = r => Math.asin(y / r) / DEG;            // where a circle meets the straight upper edge
    const z0 = Z.rotor0, z1 = Z.rotor;
    // the striped middle: the half disc and the round boss it hangs from, a little proud of the rest
    const inner = [...arcD(R.inner, 180 - a(R.inner) , 360 + a(R.inner), [0, 0], 3), [R.inner, y + 0.12], [4.5, y + 0.12], [4.2, 0.0], ...arcD(R.boss, 4, 176, [0, 0], 4), [-4.2, 0.0], [-4.5, y + 0.12], [-R.inner, y + 0.12]];
    const mid = plate(inner, { holes: [ringPts(2.52, 64)], z0, z1, bevel: 0.05 });
    rotor.add(mesh(mid.top, stripes, 'rotor stripes'));
    // the ring round it, sunray, a hair lower, and the black line between
    const half = (r1, r0) => [...arcD(r1, 180 - a(r1), 360 + a(r1), [0, 0], 3), ...arcD(r0, 360 + a(r0), 180 - a(r0), [0, 0], 3)];
    const web = plate(half(R.rimIn + 0.05, R.inner - 0.2), { z0, z1: z1 - 0.05, bevel: 0.02 });
    rotor.add(mesh(web.top, sunRotor, 'rotor web'), mesh(flat(half(R.inner + 0.07, R.inner - 0.02), z1 - 0.035), black, 'rotor line'));
    // the heavy rim: it falls away outward and hangs lower behind; coarse radial brushing
    const n = 150, A0 = (180 - a(R.rimIn)) * DEG, A1 = (360 + a(R.rimIn)) * DEG, prof = [[R.rimIn, z1 - 0.04], [R.rimIn + 0.08, z1 + 0.0], [11.2, z1 - 0.1], [R.r - 0.12, z1 - 0.3], [R.r, z1 - 0.42], [R.r, Z.rim]];
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) for (const [r, z] of prof) { const t = A0 + (A1 - A0) * i / n; pos.push(r * Math.cos(t), r * Math.sin(t), z); uv.push(r * Math.cos(t), r * Math.sin(t)); }
    const m = prof.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const p = i * m + j, q = p + m; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rim.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rim.setIndex(idx); rim.computeVertexNormals();
    rotor.add(mesh(rim, sunRim, 'rotor rim'));
    // its two cut ends, the underside, and the bearing's toothed outer race
    const ends = [];
    for (const s of [0, 1]) {
      const t = s ? A1 : A0, P = [...prof, [R.rimIn, Z.rim]].map(([r, z]) => [r * Math.cos(t), r * Math.sin(t), z]), e = [], nn = [];
      for (let k = 1; k < P.length - 1; k++) { e.push(...P[0], ...(s ? P[k + 1] : P[k]), ...(s ? P[k] : P[k + 1])); for (let q = 0; q < 3; q++) nn.push(0, 1, 0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(e.length / 3 * 2), 2)); ends.push(g);
    }
    const race = plate(gearOutline(2.62, 48, 0.12), { holes: [ringPts(1.8, 56)], z0: z0 - 0.05, z1: z1 + 0.02, bevel: 0, holeBevel: 0.05 });
    const cut = M.satin.clone(); cut.side = THREE.DoubleSide; cut.normalMap = null; cut.map = null;
    rotor.add(mesh(join(ends), cut, 'rotor ends'), mesh(race.top, steel, 'rotor race'), mesh(join([mid.edge, web.edge, race.edge]), F.polished, 'rotor edges'));
    // the black script, printed on the stripes
    const print = sinnShapes(5.95).map(l => { const s = new THREE.Shape(l.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ShapeGeometry(s, 1); g.translate(-0.17, -6.02, z1 + 0.012); return g; });
    rotor.add(mesh(join(print), black, 'rotor script'));
  }
  mv.add(rotor);

  // ---- the checks: inside the case, under the glass, and nothing in the rotor's way
  group.updateWorldMatrix(true, true);
  const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(mv.matrixWorld).invert();
  let triangles = 0, reach = 0, high = -Infinity, underPlate = -Infinity, underRim = -Infinity;
  mv.traverse(o => {
    if (!o.isMesh) return;
    let moving = false; for (let p = o; p; p = p.parent) if (p === rotor) moving = true;
    const p = o.geometry.attributes.position; triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      const r = Math.hypot(v.x, v.y); reach = Math.max(reach, r); high = Math.max(high, v.z);
      if (moving || r < 2.65) continue;
      if (r < ROTOR.rimIn - 0.02) underPlate = Math.max(underPlate, v.z); else if (r <= ROTOR.r) underRim = Math.max(underRim, v.z);
    }
  });
  if (reach > D.mvR + 1e-3) warn(`reaches ${reach.toFixed(2)} from the axis, outside its own ${D.mvR}`);
  if (high > -D.rotorZ + 0.02) warn(`stands ${high.toFixed(2)} high, over the ${-D.rotorZ} dims.js allows`);
  if (underPlate > Z.rotor0 - 0.03) warn(`something ${underPlate.toFixed(2)} high is in the way of the rotor's plate at ${Z.rotor0}`);
  if (underRim > Z.rim - 0.03) warn(`something ${underRim.toFixed(2)} high is in the way of the rotor's rim at ${Z.rim}`);
  report.movement = { triangles: Math.round(triangles), reach: +reach.toFixed(2), high: +high.toFixed(2), underPlate: +underPlate.toFixed(2), underRim: +underRim.toFixed(2) };

  // ---- the motion: the balance keeps the clock's time, the rotor hangs toward whatever is down on the screen
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 30, drag: 1.6, rotor, clear: 5 });
  const tick = (date, dt, camera) => {
    const swing = frozen ? 0 : 2.4 * beat(date, 4).swing;
    balance.rotation.z = swing; spring.userData.wind(swing);
    rotor.rotation.z = hang.step(dt, camera, mv, frozen);
  };
  return { group, tick, spin(v0) { if (!frozen) hang.kick(v0); } };
}
