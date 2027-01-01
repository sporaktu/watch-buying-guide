// The La Joux-Perret L112 behind the glass, in its "TOP" finish: a self-winding column-wheel chronograph, built as parts.
// Everything is worked facing +Z as you look at the back of the watch, 12 o'clock up and the crown on the left; heights h
// run out towards the glass (h = -z in the watch) and the group is turned half a turn at the end.
//
// Where things stand and what shape they are was read off two pictures: Sinn's own picture of this watch's back for the
// upper half and the rotor, and La Joux-Perret's drawing of the bare movement for the half the rotor hides. The heights are
// estimates inside the maker's 7.9 mm.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, arc, lathe, flatRing, roundPoly, merge, planarUV } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, gearOutline, ringPts, jewel, screw, hairspring, beat, rotorSwing, centred } from '../../kit/finishes.js';
import { D } from './dims.js';
import { script } from './emblem.js';

const FLOOR = -0.72, PERL = -0.15, COCK = 0.7;            // [E] the plate under the balance, the perlage, the balance cock
const DECK = -D.bridgeZ, TOP = -D.rotorZ;                 // the automatic bridge's face and the rotor's highest point
const BAL = [6.5, 6.68], COL = [-8.05, 0];                // [R] the balance's axis and the column wheel's
const PILLARS = 7, STEP = TAU / 14;                       // [R] seven columns over fourteen ratchet teeth: a press turns it one tooth
const STRIPE = 2.0;                                       // [R] Geneva stripes 2 mm wide, their ridges at odd millimetres
const BLADE = 10.45, COLLAR = 4.42;                       // [R] the rotor's striped blade and the round of it about the hub
const ESCAPE = 20;                                        // [E] teeth

const plain = (g) => (g.index ? g.toNonIndexed() : g);
const strip3 = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) g.deleteAttribute(k); return g; };
const join = (list) => merge(list.map((g) => strip3(plain(g))));
const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true; return m; };
const circle = (c, r, n = 48) => ringPts(r, n, c[0], c[1]);
/** A closed outline from [x, y, corner radius] points. */
const outline = (pts, r = 0.25) => roundPoly(pts, r, 4);
/** Points of an arc by degrees about c. */
const sweep = (c, r, d0, d1, n = 40) => arc(c[0], c[1], r, d0 * DEG, d1 * DEG, n);
const angleOf = (p, c) => Math.atan2(p[1] - c[1], p[0] - c[0]) / DEG;

export function buildMovement({ M, F, chrono, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'movement';
  const K = makeFinishes(M);
  // --- the finishes. Palladium-plated bridges: a warm grey. The tones are set by the pictures they give, not by the metal's
  // own colour: the room behind the watch is bluer than Sinn's studio, and a neutral grey comes out blue in it.
  const PLATED = 0xd8d4cc;
  const perlage = K.perlage({ pitch: 1.02, spot: 0.98, color: PLATED, dish: 0.09, roughness: 0.36, relief: 0.05, tone: 0.12 });
  const deck = K.stripes({ width: STRIPE, angle: 90 * DEG, dish: 0.035, color: PLATED, roughness: 0.32, centre: [1, 0], relief: 0.06, tone: 0.14 });
  const satinA = K.brushed({ angle: 62 * DEG, color: 0xd4d0c8 }), satinB = K.brushed({ angle: 38 * DEG, color: 0xd4d0c8 });
  const grain = K.grain({ color: 0xaca8a1, ownCentre: true, relief: 0.03, tone: 0.06 });
  const matt = new THREE.MeshStandardMaterial({ color: 0x918e88, metalness: 1, roughness: 0.5 });        // sandblasted steel levers
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xa29e98, metalness: 1, roughness: 0.46 });
  const steel = F.rhodium.clone(); steel.color.set(0xcecac3);
  const ruby = K.ruby.clone(); ruby.color.set(0x92003a); ruby.emissive.set(0x46052a);                    // [R] (150,20,80): more purple than the kit's
  const gilt = K.grain({ color: 0xdcb15c, ownCentre: true, roughness: 0.3, relief: 0.04, tone: 0.08 });
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xb67d3c, metalness: 1, roughness: 0.3 });
  const goldRim = new THREE.MeshPhysicalMaterial({ color: 0xe3bd72, metalness: 1, roughness: 0.14 });
  const L = { perlage: [], satinA: [], satinB: [], matt: [], floor: [], steel: [], gilt: [], blued: [], ruby: [], gold: [], dark: [], grain: [] };
  const MAT = { perlage, satinA, satinB, matt, floor: floorMat, steel, gilt, blued: F.blued, ruby, gold: F.gold, dark: F.dark, grain };
  const at = { grain: true, gilt: true };                 // finishes laid out round each part's own centre
  const put = (key, g, c = [0, 0]) => { const p = strip3(plain(g)); if (at[key]) centred(p, c); L[key].push(p); };
  /** A flat part: its face takes the finish, its bevelled edge a polish. */
  const flat = (key, out, z0, z1, { holes = [], bevel = 0.05, c = [0, 0], edge = 'steel' } = {}) => { const p = plate(out, { holes, z0, z1, bevel, holeBevel: bevel }); put(key, p.top, c); put(edge, p.edge, c); };
  const blueScrew = (c, r, h, deg, key = 'blued') => { const s = screw(c, r, h - 0.35, h, deg); put(key, s.head); put('dark', s.slot); };
  const stone = (c, r, h) => { const j = jewel(c, r, h, { segs: 28 }); put('ruby', j.stone); put('steel', j.pivot); };
  const pin = (c, r, h) => flat('grain', circle(c, r, 30), h - 0.25, h, { c, bevel: 0.04 });
  /** The dark line of a part let into another: a thin ring of shadow round a circle. */
  const moat = (c, r0, r1, h) => put('dark', flatRing(r0, r1, h, { segs: 60 }).translate(c[0], c[1], 0));

  // ------------------------------------------------------------------------------------------------ plates
  put('floor', flatRing(0, 15.0, FLOOR, { segs: 120, rings: 2 }));
  put('floor', lathe([[[14.35, PERL - 0.1], [15.2, PERL - 0.1]].reverse()], { segs: 160 }));
  put('dark', lathe([[[15.2, -5.2], [15.2, PERL - 0.1]]], { segs: 120 }));
  // the perlaged bridges: all of it but the bay round the balance, its edge there hidden under the balance's rim
  const rimEdge = sweep(BAL, 4.85, -44, -112, 14);
  const perlOut = [...sweep([0, 0], 14.85, 113, 372.5, 150), [14.1, 3.2], [12.2, 3.76], [11.45, 3.86], [10.7, 3.68], ...rimEdge,
    [3.2, 2.2], [1.7, 3.2], [1.2, 5.2], [0.6, 5.5], [-1.4, 5.2], [-3.2, 8.2], [-3.1, 10.0], [-1.3, 11.4], [-2.4, 13.0]];
  flat('perlage', perlOut, FLOOR, PERL, { bevel: 0.07, holes: [circle([8.15, -0.15], 0.5, 28), circle([11.2, 2.7], 0.48, 28), circle([13.3, -0.5], 1.08, 36), circle([9.8, -1.3], 1.0, 36)] });
  stone([8.15, -0.15], 0.5, PERL + 0.02); stone([11.2, 2.7], 0.48, PERL + 0.02);
  for (const [c, r, deg] of [[[13.3, -0.5], 0.76, 160], [[9.8, -1.3], 0.8, 10]]) { flat('grain', circle(c, 1.06, 40), FLOOR, PERL - 0.1, { c }); blueScrew(c, r, PERL + 0.08, deg); }
  put('grain', flatRing(0, 0.52, PERL + 0.02, { segs: 24 }).translate(11.5, -2.6, 0), [11.5, -2.6]);

  // ------------------------------------------------------------------------------------------------ the balance bay
  // the escapement's own bridge, a step above the floor, with its two blued screws and the pallet fork's ruby
  flat('floor', outline([[5.6, 9.5], [7.2, 10.0, 1], [9.4, 9.8, 1], [10.25, 8.7, 0.8], [9.75, 6.9, 0.8], [9.7, 5.0, 0.4], [9.0, 4.15, 0.4], [7.8, 4.3, 0.4], [4.9, 4.15, 0.6], [3.3, 5.1, 0.6], [3.7, 6.6, 0.6], [4.8, 8.2, 0.6]]), FLOOR, -0.34, { bevel: 0.05 });
  for (const [c, r, deg] of [[[9.05, 8.6], 0.77, 24], [[4.45, 5.25], 0.8, 72]]) { put('grain', flatRing(r + 0.03, r + 0.22, -0.33, { segs: 40 }).translate(c[0], c[1], 0), c); blueScrew(c, r, -0.24, deg); }
  stone([8.78, 4.72], 0.48, -0.32);
  flat('floor', circle([10.8, 7.75], 0.45, 24), FLOOR, FLOOR + 0.12, { bevel: 0.03 });
  flat('floor', outline([[9.9, 6.3], [10.9, 6.2], [11.2, 5.2], [10.4, 4.6], [9.8, 5.1]], 0.3), FLOOR, -0.42, { holes: [[[10.25, 5.95], [10.6, 5.95], [10.6, 5.1], [10.25, 5.1]]], bevel: 0.03 });

  // the wheels in the bay: the escape wheel, and the fourth wheel that turns once a minute
  const turning = (c, parts, name) => { const g = new THREE.Group(); g.name = name; g.position.set(c[0], c[1], 0); g.add(...parts); group.add(g); return g; };
  const ew = wheel({ r: 2.55, teeth: ESCAPE, depth: 0.42, rim: 0.24, hub: 0.45, spokes: 5, spokeW: 0.24, z0: -0.66, z1: -0.56, club: true });
  const escape = turning([11.2, 2.7], [mesh(join([ew.top, ew.edge]), matt, 'escape wheel')], 'escape');
  const fw = wheel({ r: 3.88, teeth: 96, depth: 0.16, rim: 0.62, hub: 0.7, spokes: 5, spokeW: 0.36, z0: -0.5, z1: -0.38, phase: 18 * DEG });
  const fourth = turning([8.15, -0.15], [mesh(join([centred(fw.top, [0, 0]), centred(fw.edge, [0, 0])]), gilt, 'fourth wheel')], 'fourth');

  // the balance: a smooth gilt rim on three copper arms that widen towards it
  const rim = lathe([[[4.55, 0.26], [4.55, -0.08]], [[4.55, -0.08], [5.05, -0.08]], [[5.05, -0.08], [5.05, 0.26]], [[5.05, 0.26], [4.97, 0.32], [4.63, 0.32], [4.55, 0.26]]], { segs: 128 });
  const arms = [];
  for (let k = 0; k < 3; k++) {
    const p = plate([[0.3, -0.24], [2.4, -0.2], [3.6, -0.32], [4.62, -0.66], [4.62, 0.66], [3.6, 0.32], [2.4, 0.2], [0.3, 0.24]], { z0: 0.06, z1: 0.18, bevel: 0.02 });
    for (const g of [p.top, p.edge]) arms.push(plain(g).rotateZ((83 + 120 * k) * DEG));
  }
  arms.push(flatRing(0, 0.75, 0.2, { segs: 28 }));
  const balance = turning(BAL, [mesh(plain(rim), goldRim, 'balance rim'), mesh(join(arms), copper, 'balance arms')], 'balance');
  const spring = hairspring({ r0: 0.85, r1: 2.75, turns: 13, width: 0.028, height: 0.12, z: 0.36, segs: 32 });
  const springAt = new THREE.Group(); springAt.position.set(BAL[0], BAL[1], 0); springAt.add(spring); group.add(springAt);

  // the balance cock: perlaged at its foot, satin where it reaches in over the balance, and the regulator on it
  const well = [0.1, 7.92];                               // [R] the winding wheel stands in a round recess
  const a0 = angleOf([2.72, 9.95], well), a1 = angleOf([-0.75, 11.2], well);
  const cockTop = [...sweep([0, 0], 14.85, 66.6, 95.6, 24), [-1.4, 13.7], [-1.62, 13.0], [-2.05, 12.45], ...sweep(well, 3.4, a1, a0, 26), [3.1, 10.35], [5.56, 11.4], [5.66, 12.2]];
  flat('perlage', cockTop, 0.42, COCK, { bevel: 0.06, holes: [circle([1.8, 12.2], 1.0, 40)] });
  flat('grain', circle([1.8, 12.2], 0.99, 40), 0.42, COCK - 0.06, { c: [1.8, 12.2] }); blueScrew([1.8, 12.2], 0.77, COCK + 0.08, 76);
  const tip = sweep(BAL, 2.2, 88, -150, 40);              // clockwise round the balance's jewel
  flat('satinA', [[3.12, 10.3], [3.18, 9.4], [3.3, 8.5], [3.15, 7.55], [2.75, 7.25], [4.15, 6.1], ...tip.slice().reverse(), [6.05, 9.4], [5.68, 10.2], [5.55, 11.35]], 0.44, COCK - 0.04, { bevel: 0.05 });
  // the regulator: the index with its fork round an eccentric screw, and the arm that carries the stud
  flat('matt', roundPoly([[5.35, 8.05], [5.0, 8.5], [4.0, 9.05], [3.5, 9.55], [3.25, 10.0], [3.5, 10.15], [3.95, 9.5], [4.5, 9.15], [4.98, 9.1], [5.05, 9.5], [5.02, 10.1], [4.62, 10.85], [4.82, 11.05], [5.15, 10.75], [5.45, 10.2], [5.42, 9.4], [5.55, 8.85], [6.2, 8.55]], 0.12, 3), COCK - 0.02, COCK + 0.16, { bevel: 0.03 });
  blueScrew([4.15, 10.25], 0.53, COCK + 0.12, 125, 'steel');
  flat('matt', roundPoly([[7.4, 8.3], [8.35, 9.2], [8.6, 9.25], [9.25, 8.55], [9.2, 8.3], [8.3, 7.4]], 0.15, 3), COCK - 0.02, COCK + 0.14, { bevel: 0.03, holes: [[[8.05, 8.4], [8.35, 8.7], [8.62, 8.4], [8.32, 8.1]]] });
  flat('grain', roundPoly([[8.35, 8.75], [8.75, 9.08], [9.08, 8.68], [8.68, 8.35]], 0.14, 3), COCK, COCK + 0.34, { bevel: 0.05, c: [8.7, 8.7] });
  flat('matt', roundPoly([[8.2, 7.1], [9.2, 6.7], [10.05, 6.55], [10.2, 6.3], [9.85, 6.05], [10.1, 5.75], [9.95, 5.45], [9.3, 5.6], [8.3, 5.75]], 0.15, 3), COCK - 0.02, COCK + 0.14, { bevel: 0.03, holes: [circle([8.75, 6.22], 0.13, 14)] });
  { const c = [9.38, 6.1], q = (x, y) => [c[0] + x * Math.cos(-35 * DEG) - y * Math.sin(-35 * DEG), c[1] + x * Math.sin(-35 * DEG) + y * Math.cos(-35 * DEG)];
    flat('gold', roundPoly([q(-0.42, -0.34), q(0.42, -0.34), q(0.42, 0.34), q(-0.42, 0.34)], 0.12, 3), COCK, COCK + 0.3, { bevel: 0.05, edge: 'gold' }); }
  // the shock setting: rings turned down to a dish, the gold lyre spring, the cap jewel
  const dish = lathe([[[2.08, COCK - 0.06], [2.08, COCK + 0.14]], [[2.08, COCK + 0.14], [1.98, COCK + 0.2], [1.8, COCK + 0.2]], [[1.8, COCK + 0.2], [1.72, COCK + 0.1]], [[1.72, COCK + 0.1], [1.66, COCK + 0.24], [1.5, COCK + 0.26], [1.14, COCK + 0.06]], [[1.14, COCK + 0.06], [0.5, COCK + 0.04]]], { segs: 96 });
  put('steel', dish.translate(BAL[0], BAL[1], 0));
  const lyre = [];
  for (let i = 0; i <= 64; i++) { const a = TAU * i / 64, r = 0.79 + 0.09 * Math.cos(4 * (a - 20 * DEG)); lyre.push([r * Math.cos(a), r * Math.sin(a)]); }
  { const p = plate(lyre.slice(0, 64).map(([x, y]) => [BAL[0] + x * 1.13, BAL[1] + y * 1.13]), { holes: [lyre.slice(0, 64).map(([x, y]) => [BAL[0] + x * 0.94, BAL[1] + y * 0.94])], z0: COCK + 0.05, z1: COCK + 0.19, bevel: 0.02 });
    put('gold', p.top); put('gold', p.edge); }
  for (const deg of [122, -58]) { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), q = (u, v) => [BAL[0] + u * c - v * s, BAL[1] + u * s + v * c];
    flat(deg > 0 ? 'gold' : 'steel', [q(0.8, -0.24), q(1.36, -0.24), q(1.36, 0.24), q(0.8, 0.24)], COCK + 0.08, COCK + 0.22, { bevel: 0.03, edge: deg > 0 ? 'gold' : 'steel' }); }
  stone(BAL, 0.55, COCK + 0.2);

  // ------------------------------------------------------------------------------------------------ under the automatic bridge
  put('satinA', flatRing(0, 3.36, 0.2, { segs: 60 }).translate(well[0], well[1], 0)); moat(well, 3.33, 3.42, COCK - 0.3);
  { const g = plate(gearOutline(3.0, 29, 0.36, { phase: 0.1 }), { holes: [ringPts(2.05, 40)], z0: COCK + 0.06, z1: COCK + 0.2, bevel: 0 });   // [R] the big gilt winding wheel
    for (const p of [g.top, g.edge]) put('gilt', p.translate(well[0], well[1], 0), well); }
  // two more wheels of the chronograph and winding train, seen only when the rotor swings clear
  for (const [c, r, n, h] of [[[3.0, -9.5], 2.75, 60, 0.35], [[-1.6, -8.4], 2.0, 44, 0.45]]) { const w = wheel({ r, teeth: n, depth: 0.16, rim: 0.34, hub: 0.5, spokes: 4, spokeW: 0.26, z0: h - 0.12, z1: h }); for (const p of [w.top, w.edge]) put('gilt', p.translate(c[0], c[1], 0), c); }

  // ------------------------------------------------------------------------------------------------ the column wheel's corner
  // the barrel's ratchet wheel, with the column wheel standing in its opening on a satin disc
  { const p = plate(gearOutline(4.32, 45, 0.42), { holes: [ringPts(3.52, 72)], z0: PERL, z1: 0.12, bevel: 0 });
    for (const g of [p.top, p.edge]) put('grain', g.translate(COL[0], COL[1], 0), COL); }
  put('steel', lathe([[[3.52, 0.1], [3.44, 0.16], [3.36, 0.1]]], { segs: 96 }).translate(COL[0], COL[1], 0));
  put('satinB', flatRing(0, 3.4, 0.06, { segs: 72 }).translate(COL[0], COL[1], 0));
  const wheelParts = [];
  { // fourteen hooked teeth on a blued disc, seven openings between the columns, the columns standing up from it
    const teeth = [];
    for (let i = 0; i < 14; i++) { const a = i * STEP + 11 * DEG; teeth.push([2.42 * Math.cos(a), 2.42 * Math.sin(a)], [3.02 * Math.cos(a + 0.3 * DEG), 3.02 * Math.sin(a + 0.3 * DEG)]); for (let k = 1; k < 5; k++) { const t = k / 5, r = 3.02 - 0.6 * Math.pow(t, 0.8), b = a + STEP * t; teeth.push([r * Math.cos(b), r * Math.sin(b)]); } }
    const wedges = Array.from({ length: PILLARS }, (_, k) => { const a = 97 * DEG + k * TAU / PILLARS, w = [];
      for (const [r, d] of [[1.36, -4.5], [2.78, -10.5], [2.84, 0], [2.78, 10.5], [1.36, 4.5]]) w.push([r * Math.cos(a + d * DEG), r * Math.sin(a + d * DEG)]); return w; });
    const star = []; for (let k = 0; k < PILLARS; k++) { const a = 97 * DEG + k * TAU / PILLARS; star.push(...[[2.36, 12], [2.36, 18], [2.36, 25.7], [2.36, 33.4], [2.36, 39.4]].map(([r, d]) => [r * Math.cos(a + d * DEG), r * Math.sin(a + d * DEG)]), ...[[1.36, 46.9], [1.34, 51.4], [1.36, 55.9]].map(([r, d]) => [r * Math.cos(a + d * DEG), r * Math.sin(a + d * DEG)])); }
    const base = plate(teeth, { holes: wedges, z0: 0.16, z1: 0.34, bevel: 0 }), up = plate(star, { z0: 0.3, z1: 0.96, bevel: 0.03 });
    wheelParts.push(base.top, base.edge, up.top, up.edge);
  }
  const cap = plate(ringPts(0.95, 40), { z0: 0.9, z1: 1.04, bevel: 0.05 }), cs = screw([0, 0], 0.76, 0.9, 1.12, 22);
  const column = turning(COL, [mesh(join([...wheelParts, cs.head]), F.blued, 'column wheel'), mesh(join([cap.top, cap.edge]), steel, 'column wheel cap'), mesh(plain(cs.slot), F.dark, 'column wheel slot')], 'column');

  // winding: the clutch wheel on the stem, lying on its side in its slot, and the small screw with the curled spring round it
  { const wheelX = [], n = 18; for (const [r, x0, x1] of [[1.55, -12.75, -12.05]]) { const g = plate(gearOutline(r, n, 0.3), { z0: x0, z1: x1, bevel: 0 }); wheelX.push(g.top, g.edge); }
    const g = join(wheelX).rotateY(Math.PI / 2); g.translate(0, 0.35, -0.95); put('matt', g); }
  put('dark', flatRing(0, 0.86, PERL + 0.005, { segs: 4 }).rotateZ(45 * DEG).scale(0.75, 1.9, 1).translate(-12.4, 0.5, 0));
  blueScrew([-14.0, 0.92], 0.53, 0.22, 65);
  flat('steel', [...sweep([-13.62, 1.12], 0.98, 200, -12, 26), ...sweep([-13.62, 1.12], 0.76, -12, 200, 26)], PERL, 0.1, { bevel: 0.03 });

  // ------------------------------------------------------------------------------------------------ the chronograph's levers
  flat('satinB', circle([-11.05, 4.25], 2.0, 48), PERL, -0.02, { bevel: 0.05 });
  flat('grain', outline([[-9.3, 5.6, 0.9], [-8.9, 6.7, 0.9], [-7.6, 6.7, 0.9], [-7.0, 5.7, 0.8], [-7.6, 4.0, 0.5], [-8.6, 3.55, 0.4], [-9.15, 3.9, 0.5]]), PERL, 0.3, { c: [-8.25, 5.7] });
  blueScrew([-8.25, 5.7], 0.72, 0.46, 108);
  // the operating lever: matt steel, from the corrector down past the big screw to the column wheel's click
  flat('matt', outline([[-8.35, 11.0, 0.5], [-7.85, 10.95, 0.2], [-5.1, 9.75, 0.2], [-6.65, 9.38, 0.15], [-7.2, 10.1, 0.8], [-8.3, 10.5, 1.0], [-9.4, 9.8, 1.0], [-9.4, 8.9, 0.5], [-9.12, 8.4, 0.12], [-9.35, 8.1, 0.3], [-10.6, 7.0, 0.6], [-11.1, 6.1, 0.5], [-11.52, 4.95, 0.1], [-12.1, 5.2, 0.2], [-11.95, 5.85, 0.2], [-12.22, 6.2, 0.12], [-11.5, 7.8, 1.5], [-9.9, 9.95, 2.0]]), PERL, 0.36, { bevel: 0.05 });
  flat('matt', [...sweep([-8.0, 9.15], 1.32, 60, 235, 30), ...sweep([-8.0, 9.15], 0.98, 235, 60, 24)], 0.3, 0.44, { bevel: 0.04 });
  pin([-11.15, 7.2], 0.46, 0.42);
  blueScrew([-7.87, 8.78], 0.95, 0.72, 83);
  // the satin lever over it, on its pivot, held by two pins
  flat('satinA', outline([[-8.75, 10.85, 0.3], [-7.0, 12.35, 0.6], [-5.4, 13.2, 0.5], [-4.1, 13.3, 0.7], [-3.2, 12.75, 0.6], [-2.2, 11.05, 0.25], [-4.85, 9.75, 0.5], [-5.5, 9.8, 0.4], [-7.95, 10.9, 0.3]]), 0.4, 0.74, { bevel: 0.06, holes: [circle([-4.35, 11.75], 0.62, 36), circle([-6.6, 11.05], 0.25, 20), circle([-5.15, 10.4], 0.25, 20)] });
  pin([-4.35, 11.75], 0.59, 0.72); for (const c of [[-6.6, 11.05], [-5.15, 10.4]]) pin(c, 0.17, 0.66);
  // the click: a white curved finger, and the satin pawl that reaches down to the winding wheel
  flat('steel', outline([[-12.55, 6.35, 0.4], [-12.05, 5.9, 0.12], [-12.2, 5.2, 0.6], [-12.5, 4.5, 0.6], [-12.68, 3.7, 0.2], [-12.92, 3.45, 0.18], [-13.22, 3.9, 0.4], [-13.12, 5.1, 1.2]]), PERL, 0.2, { bevel: 0.07 });
  flat('satinB', outline([[-12.35, 5.15, 0.4], [-11.5, 4.98, 0.15], [-10.7, 4.5, 0.2], [-10.92, 3.0, 0.3], [-12.75, 0.62, 0.1], [-13.0, 0.95, 0.12], [-12.3, 2.55, 0.4], [-12.05, 3.2, 0.5], [-12.75, 4.3, 0.5]]), 0.22, 0.5, { bevel: 0.05, holes: [circle([-12.13, 4.6], 0.32, 24)] });
  pin([-12.13, 4.6], 0.28, 0.48);
  // the casing clamp at the top: a steel screw in an eye, with a springy tail that runs to the winding wheel
  flat('satinA', outline([[-4.0, 13.95, 0.1], [-2.9, 12.75, 0.4], [-2.4, 12.35, 0.3], [-0.75, 10.35, 0.08], [-0.62, 10.55, 0.06], [-1.95, 12.45, 0.3], [-1.55, 13.1, 0.5], [-1.45, 14.35, 0.1], [-3.3, 14.35, 0.1]]), PERL, 0.86, { bevel: 0.05 });
  blueScrew([-2.4, 13.5], 0.8, 1.02, 86, 'steel');
  // the wire spring under the bridge's edge, and the arched lever's tip beside it
  { const a = [-2.15, 11.8], b = [-4.75, 8.45], l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.CylinderGeometry(0.09, 0.09, l, 10); g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.3); put('steel', g); }
  flat('steel', outline([[-6.35, 7.4, 0.1], [-6.0, 8.6, 0.4], [-5.2, 9.55, 0.2], [-4.3, 8.3, 0.1], [-4.6, 8.0, 0.1], [-5.3, 8.95, 0.2], [-5.75, 8.2, 0.3], [-5.9, 7.3, 0.1]]), PERL, 0.3, { bevel: 0.04 });

  // ------------------------------------------------------------------------------------------------ the half the rotor hides
  flat('satinA', outline([[-7.9, -9.0, 0.3], [-9.8, -11.0, 0.3], [-7.2, -12.95, 0.3], [-3.4, -14.2, 0.3], [-0.2, -14.4, 0.2], [0.2, -13.1, 0.3], [-1.4, -11.9, 0.4], [-4.6, -10.9, 0.8]]), PERL, 0.4, { bevel: 0.06 });
  pin([-7.8, -10.9], 0.5, 0.48); pin([-1.1, -13.3], 0.5, 0.48);
  flat('matt', outline([[-12.9, -2.9, 0.7], [-11.6, -2.9, 0.3], [-11.2, -5.4, 0.8], [-9.7, -7.4, 0.6], [-7.9, -8.8, 0.3], [-9.2, -10.2, 0.4], [-11.4, -8.3, 0.8], [-12.9, -5.4, 0.8]]), PERL, 0.3, { bevel: 0.05 });
  pin([-10.5, -9.0], 0.72, 0.38); blueScrew([-12.6, -3.3], 0.7, 0.4, 40);
  flat('satinB', outline([[-10.35, -0.6, 0.45], [-9.4, -0.6, 0.4], [-8.9, -3.6, 0.6], [-7.4, -5.6, 0.6], [-8.4, -6.7, 0.6], [-10.1, -4.6, 0.8]]), 0.98, 1.2, { bevel: 0.05, holes: [circle([-9.85, -1.1], 0.22, 18)] });
  flat('floor', [...sweep([0, 0], 11.0, 218, 268, 30), ...sweep([0, 0], 9.6, 268, 218, 30)], PERL, 0.55, { bevel: 0.05 });
  flat('floor', outline([[6.3, -8.2, 0.4], [9.3, -9.2, 0.5], [9.0, -11.3, 0.5], [6.2, -13.2, 0.4], [4.6, -13.4, 0.4], [6.2, -10.6, 0.8]]), PERL, 0.2, { bevel: 0.05 });
  flat('satinA', outline([[6.4, -0.9, 0.4], [9.0, -2.6, 0.4], [8.8, -5.2, 0.6], [6.6, -6.4, 0.4], [6.1, -4.2, 0.4]]), PERL, 0.3, { bevel: 0.05 }); blueScrew([7.75, -5.1], 0.7, 0.44, 40);
  flat('satinB', outline([[3.1, -13.2, 0.2], [4.9, -13.0, 0.2], [5.0, -14.1, 0.1], [3.2, -14.4, 0.1]]), PERL, 0.5, { bevel: 0.05 }); blueScrew([3.95, -13.6], 0.62, 0.62, 20, 'steel');

  // ------------------------------------------------------------------------------------------------ the automatic bridge
  // a matt border with the striped field let into it; the column wheel's round is cut out of its left side
  const cut = 3.5, meet = (R) => { const x = (R * R + COL[0] ** 2 - cut * cut) / (2 * COL[0]); return [x, Math.sqrt(R * R - x * x)]; };
  const bridge = (R, right) => {
    const p = meet(R), a = angleOf(p, [0, 0]), b = angleOf(p, COL), from = angleOf(right[0], [0, 0]), to = angleOf(right[right.length - 1], [0, 0]) + 360;
    return [...sweep([0, 0], R, from, a, 60), ...sweep(COL, cut, b, -b, 40).slice(1, -1), ...sweep([0, 0], R, 360 - a, to, 60), ...right.slice(1, -1).reverse()];
  };
  const side = [[1.6, 8.75], [1.5, 8.1], [1.7, 7.4], [2.15, 6.9], [5.0, 2.55], [5.72, 1.4], [5.72, -3.3], [5.95, -4.9]];
  const onR = (R, deg) => [R * Math.cos(deg * DEG), R * Math.sin(deg * DEG)];
  const wells = [[2.35, 4.2], [-4.4, -6.9], [3.5, -6.0], [1.2, -4.5]], stones = [[0.07, 7.9], [-1.35, -4.75], [-1.0, -8.0]];
  const holes = [...wells.map((c) => circle(c, 0.97, 40)), ...stones.map((c) => circle(c, 0.56, 28))];
  flat('matt', bridge(9.8, [onR(9.8, 79), [1.95, 9.3], ...side, onR(9.8, -43)]), DECK - 0.42, DECK - 0.03, { bevel: 0.05, holes });
  const field = plate(bridge(9.15, [onR(9.15, 78.5), ...side, onR(9.15, -43)]), { holes, z0: DECK - 0.1, z1: DECK, bevel: 0.03 });
  group.add(mesh(field.top, deck, 'automatic bridge')); put('steel', field.edge);
  put('grain', flatRing(0, 0.78, DECK - 0.24, { segs: 30 }).translate(2.4, 8.15, 0), [2.4, 8.15]);
  wells.forEach((c, i) => { put('grain', flatRing(0, 1.0, DECK - 0.2, { segs: 40 }).translate(c[0], c[1], 0), c); blueScrew(c, 0.75, DECK + 0.03, [143, 0, 5, 130][i], i === 3 ? 'steel' : 'blued'); });
  for (const c of stones) stone(c, 0.55, DECK + 0.02);

  // ------------------------------------------------------------------------------------------------ the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const B0 = DECK + 0.22, B1 = DECK + 0.47;               // the blade's underside and its face
  {
    const at0 = angleOf([3.0, Math.sqrt(COLLAR ** 2 - 9)], [0, 0]);
    const blade = plate([...sweep([0, 0], BLADE, 180.3, 359.7, 100), [7.0, -0.06], ...sweep([0, 0], COLLAR, at0, 180 - at0, 40), [-7.0, -0.06]], { z0: B0, z1: B1, bevel: 0.04 });
    // the printing: 500 on either side and the script below, black
    const H = 11, c = document.createElement('canvas'); c.width = c.height = 2048;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, 2048, 2048); x.setTransform(2048 / (2 * H), 0, 0, -2048 / (2 * H), 1024, 1024);
    x.strokeStyle = x.fillStyle = '#0b0b0b'; x.lineWidth = 0.17; x.lineCap = 'butt'; x.lineJoin = 'miter';
    const five = (cx, cy) => { x.beginPath(); x.moveTo(cx + 0.4, cy + 0.605); x.lineTo(cx - 0.26, cy + 0.605); x.lineTo(cx - 0.385, cy - 0.05); x.bezierCurveTo(cx - 0.2, cy + 0.2, cx + 0.38, cy + 0.25, cx + 0.385, cy - 0.19); x.bezierCurveTo(cx + 0.38, cy - 0.72, cx - 0.36, cy - 0.76, cx - 0.41, cy - 0.33); x.stroke(); };
    const nought = (cx, cy) => { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = TAU * i / 60, p = (v, e) => Math.sign(v) * Math.abs(v) ** e; x[i ? 'lineTo' : 'moveTo'](cx + 0.375 * p(Math.cos(a), 0.86), cy + 0.61 * p(Math.sin(a), 0.86)); } x.closePath(); x.stroke(); };
    for (const [cx, cy] of [[-6.95, -2.24], [6.97, -2.42]]) { five(cx - 1.12, cy); nought(cx, cy); nought(cx + 1.12, cy); }     // [R]
    for (const poly of script(7.76, {})) { x.beginPath(); poly.forEach(([px, py], i) => x[i ? 'lineTo' : 'moveTo'](px - 0.48, py - 6.92)); x.closePath(); x.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
    const printed = K.stripes({ width: STRIPE, angle: 90 * DEG, dish: 0.035, color: PLATED, roughness: 0.32, centre: [1, 0], relief: 0.06, tone: 0.14, map, engrave: 0.012 });
    rotor.add(mesh(planarUV(blade.top, H), printed, 'rotor blade'));
    // the heavy rim, sprung from the blade by a sloping step: its broad face grained outward, a darker bevel outside
    const S = { segs: 120, phi0: Math.PI, phiLen: Math.PI };
    const face = [[13.3, TOP], [10.95, TOP - 0.06]], section = [[BLADE - 0.1, B0], [14.25, B0 - 0.3], [14.25, TOP - 0.45], [13.3, TOP], [10.95, TOP - 0.06], [BLADE, B1 - 0.04]];
    const rays = K.sunburst({ rays: 1500, color: 0xd3cec6, relief: 0.07, tone: 0.16, roughness: 0.3 });
    const dusk = K.sunburst({ rays: 1500, color: 0x9f9b95, relief: 0.05, tone: 0.12, roughness: 0.34 });
    rotor.add(mesh(plain(lathe([face], S)), rays, 'rotor rim'));
    rotor.add(mesh(join([lathe([[[14.25, TOP - 0.45], [13.3, TOP]]], S), lathe([[[10.95, TOP - 0.06], [BLADE, B1 - 0.06]]], S)]), dusk, 'rotor bevels'));
    const ends = [];
    for (const [turn, x0] of [[0, 1], [Math.PI, -1]]) { const g = new THREE.ShapeGeometry(new THREE.Shape(section.map(([r, h]) => new THREE.Vector2(r, h)))); g.rotateX(Math.PI / 2); void turn; if (x0 < 0) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; } g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.computeVertexNormals(); } ends.push(g); }
    rotor.add(mesh(join([blade.edge, ...ends, lathe([[[14.25, B0 - 0.3], [14.25, TOP - 0.45]]], S)]), steel, 'rotor edges'));
    // the bearing: turned rings, a race of seven balls in a gilt cage, and the blued screw
    const hub = [], ring = (r0, r1, h0, h1) => { const p = plate(ringPts(r1, 96), { holes: r0 ? [ringPts(r0, 72)] : [], z0: h0, z1: h1, bevel: 0.05 }); hub.push(centred(p.top, [0, 0]), centred(p.edge, [0, 0])); };
    ring(2.78, 3.5, B0, B1 + 0.14); ring(2.12, 2.74, B0, B1 + 0.24); ring(1.0, 1.78, B0, B1 + 0.24);
    rotor.add(mesh(join(hub), grain, 'rotor bearing'));
    const race = [flatRing(1.7, 2.2, B1 + 0.04, { segs: 72 })], cage = [], balls = [];
    for (let k = 0; k < 7; k++) {
      const a = (80 + k * 360 / 7) * DEG, p = plate([...arc(0, 0, 2.05, a + 0.12, a + TAU / 7 - 0.12, 10), ...arc(0, 0, 1.87, a + TAU / 7 - 0.12, a + 0.12, 10)], { z0: B1, z1: B1 + 0.13, bevel: 0.02 });
      cage.push(p.top, p.edge); const b = new THREE.SphereGeometry(0.115, 12, 8); b.translate(1.96 * Math.cos(a), 1.96 * Math.sin(a), B1 + 0.1); balls.push(b);
    }
    // the little openings in the outer ring where a tool holds it
    for (const deg of [128, 38, -20, -112, -160]) { const g = plate([...arc(0, 0, 3.12, (deg - 6) * DEG, (deg + 6) * DEG, 6), ...arc(0, 0, 2.86, (deg + 6) * DEG, (deg - 6) * DEG, 6)], { z0: B1, z1: B1 + 0.145, bevel: 0 }); race.push(g.top); }
    const s = screw([0, 0], 0.87, B1, B1 + 0.32, 33);
    race.push(s.slot, flatRing(0.8, 1.02, B1 + 0.06, { segs: 48 }));
    const lip = lathe([[[1.02, B1 + 0.2], [0.98, B1 + 0.27], [0.91, B1 + 0.27], [0.89, B1 + 0.16]]], { segs: 48 });
    rotor.add(mesh(join(race), F.dark, 'rotor recesses'), mesh(join(cage), F.gold, 'rotor cage'), mesh(join([...balls, lip]), steel, 'rotor balls'), mesh(plain(s.head), F.blued, 'rotor screw'));
  }
  group.add(rotor);
  for (const key of Object.keys(L)) if (L[key].length) group.add(mesh(join(L[key]), MAT[key], `movement ${key}`));

  // ------------------------------------------------------------------------------------------------ the motion
  const REST = 0, hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 32, drag: 1.5, rotor, clear: 6 });
  const SWING = 2.3;                                      // the balance swings about 130 degrees either side of rest
  let ran = chrono ? chrono.running : false, steps = 0, turned = 0;
  const tick = (date, dt, camera) => {
    const b = beat(date, 4), ms = date.getTime();
    balance.rotation.z = frozen ? 0 : SWING * b.swing;    // stopped for a picture it stands as in Sinn's own
    spring.userData.wind(balance.rotation.z);
    escape.rotation.z = -((b.beats % (ESCAPE * 2)) - 1 + b.step) * (TAU / (ESCAPE * 2));
    fourth.rotation.z = -TAU * (((ms % 60000) + 60000) % 60000) / 60000;
    rotor.rotation.z = hang.step(dt, camera, group, frozen);
    // every start and stop turns the column wheel one ratchet tooth
    if (chrono && chrono.running !== ran) { ran = chrono.running; steps++; }
    turned += (steps - turned) * (frozen ? 1 : Math.min(1, dt * 16));
    column.rotation.z = -turned * STEP;
  };

  let tris = 0; group.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (report) report.movement = { calibre: 'La Joux-Perret L112', triangles: Math.round(tris), beatsAnHour: 28800, columns: PILLARS };
  group.rotation.y = Math.PI;
  return { group, tick, moving: { balance, escape, fourth, rotor, column } };
}
