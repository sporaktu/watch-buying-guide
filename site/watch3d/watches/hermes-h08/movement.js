// The Hermès Manufacture H1837 through the back's sapphire: the rotor with its H pattern, HERMÈS PARIS and the words round its rim; the two
// train bridges and the balance bridge in the same pattern, with their stones and screws; the gold barrel wheel, the reversing wheel and the
// train behind the openings; the gold balance on its spring. Outlines and where they were read: movement-shapes.js. Metals: movement-finish.js.
//
// Built facing +z in a group turned half round, like back.js: x is right and y up as seen from behind, and the heights below count towards the
// wrist, so all of them are negative. The number on the plate by the balance is each movement's own and is left out; the star beside it is there.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, merge } from '../../kit/geo.js';
import { plate, wheel, gearOutline, screw, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { deepWall, underside } from '../../kit/deep-wall.js';
import { movementShade } from '../../kit/movement-shade.js';
import { D } from './dims.js';
import { groove, round, line } from './engrave.js';
import { GLYPHS } from './word.js';
import * as S from './movement-shapes.js';
import { makeMetals, loose, shade, sheet, sunk, turned } from './movement-finish.js';

// Heights. D.mvZ0 is the rotor's highest point; the rest was measured on two photographs solved together (NOTES.md has the table with what is
// measured and what is not), and told from the bridges' face, which lies 0.65 under the rotor's.
const TOP = -D.mvZ0, H_ROTOR = TOP - 0.1, H_WEB = H_ROTOR - 0.3, H_RIM = H_ROTOR - 0.42, H_RIMFOOT = H_ROTOR - 1.0;
const H_TRAIN = H_ROTOR - 0.65, H_COCK = H_TRAIN - 0.25, H_COCKFOOT = H_COCK - 0.58, H_HEAD = H_COCK + 0.06, H_COVER = H_TRAIN - 0.6, H_RING = H_TRAIN - 1.0, H_LOW = H_RING - 0.04, H_UNDER = H_TRAIN - 0.9;
const H_BAL = H_TRAIN - 1.2, H_SPRING = H_BAL + 0.21, H_WHEEL = H_TRAIN - 1.25, H_PLATE = H_TRAIN - 1.9, H_WELL = H_TRAIN - 2.45, H_FLOOR = H_TRAIN - 2.85;
const H_SINK = H_TRAIN - 0.3;      // the floor under the rotor's pinion
const DEEP = 0.07;                 // [E] how deep the pattern is sunk
const WALL_R = D.windowR + 0.3;    // the dark floor runs on under the back's wall
const AMPLITUDE = 270 * DEG;       // [E] the balance's swing to either side
const THREE_ = [[[0.02, 1], [0.5, 1], [0.24, 0.6], ...Array.from({ length: 11 }, (_, i) => { const a = (75 - 235 * i / 10) * DEG; return [0.24 + 0.28 * Math.cos(a), 0.3 + 0.3 * Math.sin(a)]; })]];   // the 3 that engrave.js has no use for [R] beyondthedial-10

export function buildMovement({ M, frozen = false, report = {} }) {
  report.warnings = report.warnings || [];
  const warn = (t) => report.warnings.push(`movement: ${t}`);
  for (const f of S.checkShapes()) warn(f);
  const group = new THREE.Group(), mv = new THREE.Group(); mv.name = 'H1837'; mv.rotation.y = Math.PI; group.add(mv);
  const { mats, dispose: drop } = makeMetals(M);
  const bag = {}, middle = {};
  const add = (key, g, s = 1, to = bag) => { if (g.userData.lost > 0.02) warn(`a face of ${key} lost ${g.userData.lost.toFixed(3)} mm2 (${g.attributes.position.count})`); (to[key] ||= []).push(shade(g, s)); };
  const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list), m); o.name = name; return o; };
  const wall = (top, low = 0.7) => (z) => (z > top - 0.12 ? 1 : 1 - (1 - low) * Math.min(1, (top - z) / 0.45));
  const lay = (key, part, top, to = bag) => { add(key, part.top, 1, to); add('edge', part.edge, wall(top), to); };

  /** A bridge: brushed face, rounded polished edge, and the pattern sunk in it to a blasted floor. field: where the pattern may lie. */
  const patterned = (key, outline, z, { holes = [], figs, under = H_UNDER, to = bag }) => {
    const body = plate(outline, { holes, z0: under, z1: z, bevel: 0.075, holeBevel: 0.05 }); add('edge', body.edge, wall(z), to);
    add(key, sheet(S.inward(outline, 0.075), z, [...holes.map((h) => S.inward(h, -0.05)), ...figs]), 1, to);
    for (const f of figs) { add('frost', sunk(f, z, DEEP, 0.034), 0.24, to); add('frost', sheet(f, z - DEEP), 0.92, to); }
  };
  /** A slotted screw in its sink. */
  const setScrew = ([at, r, deg], z, up = 0.07, sink = 0.035, to = bag) => {
    const s = screw(at, r, z - 0.25, z + up, deg, { slot: 0.13, bevel: 0.04 }); s.slot.computeBoundingBox(); s.slot.translate(0, 0, z + 0.022 - s.slot.boundingBox.max.z);      // the kit's slot floor would lie under the plate
    add('steel', s.head, 0.95, to); add('dark', s.slot, 1, to);
    add('dark', turned(at, [[r - 0.03, z + 0.006], [r + sink, z + 0.006]], 40), 0.9, to);
  };
  /** A pierced stone in its sink: domed ring, oil cup, the pivot's end. */
  const setStone = ([at, r], z) => {
    add('stone', turned(at, [[r * 0.16, z - 0.16], [r * 0.3, z - 0.1], [r * 0.52, z - 0.03], [r * 0.74, z - 0.012], [r * 0.93, z - 0.04], [r, z - 0.1]], 32), (h, x, y) => (Math.hypot(x - at[0], y - at[1]) < r * 0.45 ? 0.5 : 1));
    add('steel', turned(at, [[0, z - 0.07], [r * 0.15, z - 0.09], [r * 0.18, z - 0.16]], 14), 1);
    add('edge', turned(at, [[r * 0.98, z - 0.1], [r + 0.05, z - 0.02]], 32), 0.7);
    return S.circle(at, r + 0.05, 36);
  };

  // ---- floor, main plate, the ring of the automatic work, the small plates
  add('dark', turned([0, 0], [[0, H_FLOOR], [WALL_R, H_FLOOR]], 96), 0.35);
  const well = S.circle(S.BAL.at, S.BAL.r + 0.3, 72);
  { const p = plate(S.circle([0, 0], S.R_P, 140), { holes: [well], z0: H_FLOOR, z1: H_PLATE, bevel: 0.05, holeBevel: 0 }); add('pearl', p.top, 1); add('edge', p.edge, 0.4); }
  add('pearl', sheet(S.circle(S.BAL.at, S.BAL.r + 0.35, 72), H_WELL), 0.36);
  {
    const barrel = S.circle(S.BARREL.at, S.BARREL.r + 0.3, 90), left = S.circle(S.LEFT.at, S.LEFT.r + 0.12, 60);
    let ring = [S.RING]; for (const h of [barrel, left, S.circle(S.THIRD.at, S.THIRD.r + 0.14, 80)]) ring = ring.flatMap((l) => S.cut(S.ccw(l), h, true)).filter((l) => Math.abs(S.area(l)) > 0.5);
    for (const l of ring) lay('face', plate(l, { holes: S.within(S.CLICK[0], l) ? [S.CLICK] : [], z0: H_PLATE - 0.02, z1: H_RING, bevel: 0.05, holeBevel: 0.05 }), H_RING);
    S.SCREWS.ring.forEach((s) => setScrew(s, H_RING));
    lay('face', plate(S.LOW, { holes: S.PINS.map((p) => S.circle(p, 0.24, 24)), z0: H_PLATE - 0.02, z1: H_LOW, bevel: 0.06, holeBevel: 0.03 }), H_LOW);
    S.PINS.forEach((p) => add('steel', turned(p, [[0, H_LOW - 0.12], [0.19, H_LOW - 0.12], [0.22, H_LOW - 0.2]], 20), 0.7));
    S.SCREWS.low.forEach((s) => setScrew(s, H_LOW, 0.14));
    // the click wheel's teeth in their slot
    add('steel', loose(plate(S.CLICK.map(([x, y]) => [x, y]), { z0: H_PLATE, z1: H_RING - 0.36, bevel: 0 }).top), 0.25);
    for (let i = 0; i < 6; i++) { const y = 0.82 - i * 0.31; add('steel', plate([[-9.55, y - 0.07], [-9.15, y - 0.04], [-9.15, y + 0.04], [-9.55, y + 0.07]], { z0: H_PLATE, z1: H_RING - 0.16, bevel: 0.03 }).top, 0.85); }
    // the clamps that hold the movement in the case, and the eccentric beside the lower one
    const far = (l) => l.map(([x, y]) => { const a = -187.5 * DEG; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }), t = S.SCREWS.tab;
    for (const [l, c] of [[S.TAB, t], [far(S.TAB), [far([t[0]])[0], t[1], 70]]]) { lay('steel', plate(l, { z0: H_PLATE - 0.02, z1: H_LOW + 0.03, bevel: 0.06 }), H_LOW + 0.03); setScrew(c, H_LOW + 0.03, 0.08); }
    for (const [x, y, r] of S.EIGHT) add('dark', turned([x, y], [[0, H_PLATE + 0.02], [r, H_PLATE + 0.02]], 32), 0.8);
    S.SCREWS.eight.forEach((s) => setScrew(s, H_PLATE + 0.1, 0.12)); add('steel', turned([-4.5, -10.85], [[0, H_PLATE + 0.12], [0.2, H_PLATE + 0.1], [0.24, H_PLATE + 0.02]], 20), 0.8);
    // the star: four points, a groove along its outline
    const st = S.STAR, star = Array.from({ length: 9 }, (_, i) => S.polar(i % 2 ? st.waist : st.r, st.turn + 45 * i, st.at)); add('dark', groove([star], 0.05, H_PLATE + 0.02), 1);
    // the winding stem's end, at 3 o'clock
    add('dark', plate(S.soft([[-12.3, -0.3], [-11.5, -0.3], [-11.5, 0.35], [-12.3, 0.35]], 0.12), { z0: H_PLATE, z1: H_PLATE + 0.03, bevel: 0 }).top, 0.7);
    add('steel', turned([-11.9, 0.02], [[0, H_PLATE + 0.12], [0.2, H_PLATE + 0.1], [0.24, H_PLATE + 0.04]], 20), 0.5);
  }

  // ---- the bridges
  {
    const field = (l) => S.inward(l, 0.2), lands = (j) => j.map(([p, , R]) => S.circle(p, R, 40));
    const N = S.NAME, box = [[-N.w / 2, -N.h / 2], [N.w / 2, -N.h / 2], [N.w / 2, N.h / 2], [-N.w / 2, N.h / 2]].map(([x, y]) => [x + N.at[0], y + N.at[1]]);
    patterned('face', S.TRAIN, H_TRAIN, {
      holes: [...S.JEWELS.train.map((j) => setStone(j, H_TRAIN)), S.SINKS],
      figs: S.figures(field(S.TRAIN), S.PATTERN.train, [...lands(S.JEWELS.train), S.circle(S.REV.at, S.REV.hole + 0.17, 56), S.inward(box, -0.12), S.circle([0, 0], 3.3, 60)]),
    });
    let x = -1.22; const word = [['H', 0.64], ['1', 0.3], ['8', 0.56], ['3', 0.52], ['7', 0.54]].flatMap(([c, w]) => {      // [R] spread over 2.45 of the frame's 3.1
      const x0 = N.at[0] + x, l = c === '3' ? THREE_.map((q) => q.map(([u, v]) => [x0 + u * N.cap, N.at[1] + (v - 0.5) * N.cap])) : line(c, N.cap, { x: x0 + w * N.cap / 2, y: N.at[1] }); x += w * N.cap + 0.277; return l; });
    add('dark', groove(word, 0.085, H_TRAIN + 0.006, 0.4), 2.2); add('dark', groove([[...box, box[0]]], N.line, H_TRAIN + 0.006, 0.4), 2.2);
    patterned('face', S.RIGHT, H_TRAIN, { holes: S.JEWELS.right.map((j) => setStone(j, H_TRAIN)), figs: S.figures(field(S.RIGHT), S.PATTERN.right, [...lands(S.JEWELS.right), S.circle([0, 0], 3.3, 60)]) });
    patterned('face', S.COCK, H_COCK, { figs: S.figures(field(S.COCK), S.PATTERN.cock, [S.circle(S.BAL.at, 1.62, 60)]), under: H_COCKFOOT });
    const big = S.SCREWS.big;
    lay('face', plate(S.COVER, { z0: H_PLATE, z1: H_COVER, bevel: 0.07 }), H_COVER); S.SCREWS.cover.forEach((s) => setScrew(s, H_COVER)); setScrew(big, H_COVER, 0.1, 0.06); add('edge', turned(big[0], [[big[1] + 0.05, H_COVER + 0.003], [big[1] + 0.17, H_COVER + 0.012]], 48), 0.55);
    for (const k of [-0.42, 0.42]) add('dark', groove([[[-0.62, k], [0.62, k]].map(([x, y]) => { const a = big[2] * DEG; return [big[0][0] + x * Math.cos(a) - y * Math.sin(a), big[0][1] + x * Math.sin(a) + y * Math.cos(a)]; })], 0.07, H_COVER + 0.112), 1);     // [R] two more lines beside its slot
    add('steel', turned([-6.55, -0.12], [[0, H_COVER - 0.03], [0.17, H_COVER - 0.03], [0.24, H_COVER + 0.03], [0.27, H_COVER - 0.04]], 24), 0.9);
    // the polished head of the balance bridge: its arm with the stud, the ring round the shock setting
    const c = S.BAL.at;
    const head = plate(S.HEAD, { holes: [S.circle(c, 0.98, 48), S.circle(S.STUD, 0.2, 20)], z0: H_COCKFOOT, z1: H_HEAD, bevel: 0.1, holeBevel: 0.05 }); add('steel', head.top, 1.05); add('edge', head.edge, wall(H_HEAD));
    add('steel', turned(S.STUD, [[0, H_HEAD - 0.03], [0.17, H_HEAD - 0.05]], 20), 0.85);
    add('dark', groove([S.arcs(1.13, -60, 245, c, 6)], 0.045, H_HEAD + 0.006), 1); add('dark', groove([[S.polar(1.13, -40, c), S.polar(1.5, -40, c)]], 0.05, H_HEAD + 0.006), 1);
    add('steel', turned(c, [[0.72, H_HEAD - 0.16], [0.8, H_HEAD - 0.05], [0.98, H_HEAD - 0.05]], 48), 0.95); add('dark', turned(c, [[0, H_HEAD - 0.24], [0.8, H_HEAD - 0.24]], 40), 0.8);
    add('stone', turned(c, [[0, H_HEAD - 0.07], [0.2, H_HEAD - 0.074], [0.4, H_HEAD - 0.09], [0.56, H_HEAD - 0.13], [0.6, H_HEAD - 0.2]], 36), 1.7);
    // the shock spring: a gold wire bent into a lyre, three waves round the stone
    const lyre = Array.from({ length: 73 }, (_, i) => { const a = i * 5, w = Math.max(0, Math.cos(3 * (a - 20) * DEG)); return S.polar(0.74 - 0.27 * w * w, a, c); });
    add('gold', sheet(S.inward(lyre.slice(0, -1), -0.045), H_HEAD - 0.045, [S.inward(lyre.slice(0, -1), 0.045)]), 1.05);
  }

  // ---- what lies under them: barrel, winding wheels, train, the escapement's bridge
  {
    const at = (g, p) => { g.translate(p[0], p[1], 0); return g; }, set = (key, part, p, s = 1, e = 0.7) => { add(key, at(part.top, p), s); add(key, at(part.edge, p), e); };
    const b = S.BARREL;
    set('ray', plate(gearOutline(b.r + 0.24, 96, 0.13), { z0: H_WHEEL - 0.25, z1: H_WHEEL - 0.12, bevel: 0 }), b.at, 0.55, 0.3);
    set('gold', wheel({ r: b.r, teeth: 80, depth: 0.19, rim: 0.62, hub: 0.8, spokes: 5, spokeW: 0.42, z0: H_WHEEL - 0.08, z1: H_WHEEL + 0.06, bevel: 0.03, phase: 90 * DEG }), b.at, 1, 0.55);
    set('gold', wheel({ r: S.LEFT.r, teeth: 36, depth: 0.22, rim: 0.4, hub: 0.5, spokes: 4, spokeW: 0.3, z0: H_WHEEL - 0.05, z1: H_WHEEL + 0.1 }), S.LEFT.at, 1.05, 0.5);
    // [R] the sinks' floors, turned, and in the big one the polished boss the rotor's bearing is screwed to, round the middle's stone
    add('sink', sheet(S.circle([0, 0], S.SINK + 0.04, 90), H_SINK, [S.circle([0, 0], 1.3, 60)]), 1); add('sink', sheet(S.circle(S.REV.at, S.REV.hole + 0.04, 48), H_SINK - 0.06), 0.8);
    const taps = S.SCREWS.cap.map(([c]) => c), boss = plate(S.circle([0, 0], 1.35, 72), { holes: [S.circle([0, 0], 0.36, 32), ...taps.map((c) => S.circle(c, 0.2, 20))], z0: H_SINK - 0.02, z1: H_TRAIN, bevel: 0.07, holeBevel: 0.03 });
    add('ray', boss.top, 1); add('edge', boss.edge, 1); for (const c of taps) add('dark', turned(c, [[0, H_SINK], [0.22, H_SINK]], 16), 0.6);
    setStone([[0, 0], 0.33], H_TRAIN - 0.03); setScrew([S.REV.at, 0.42, 55], H_TRAIN - 0.2, 0.06);
    // the lever's bridge, seen between the balance's arms, with the escape wheel's stone and a pallet's
    lay('steel', plate(S.soft([[-3.0, -2.6], [-1.9, -2.7], [-1.7, -3.7], [-1.25, -4.3], [-1.5, -5.1], [-2.6, -4.9], [-3.2, -5.8], [-5.6, -6.6], [-6.8, -5.6], [-6.4, -4.4]], 0.35), { z0: H_WELL - 0.02, z1: H_PLATE - 0.03, bevel: 0.05 }), H_PLATE - 0.03); for (const k of ['steel', 'edge']) { const g = bag[k][bag[k].length - 1]; shade(g, 0.6); }
    setStone([[-2.2, -3.55], 0.3], H_PLATE - 0.02); add('stone', plate([[-2.15, -5.0], [-1.55, -4.8], [-1.6, -4.62], [-2.2, -4.82]], { z0: H_PLATE - 0.08, z1: H_PLATE + 0.02, bevel: 0.02 }).top, 1.5);
    setScrew([[-6.55, -1.75], 0.42, 70], H_PLATE - 0.18); setScrew([[-3.9, -6.9], 0.5, 20], H_PLATE - 0.23);
  }

  // ---- the middle: the inner race of the rotor's bearing, screwed to the boss by three screws. It stands still while the rotor turns, and comes off with it
  add('ray', turned([0, 0], [[0.3, H_ROTOR], [1.84, H_ROTOR], [1.88, H_ROTOR - 0.05], [1.88, H_ROTOR - 0.3]], 72), 1, middle);
  add('dark', turned([0, 0], [[1.8, H_ROTOR - 0.14], [2.06, H_ROTOR - 0.14]], 64), 0.8, middle); add('dark', turned([0, 0], [[0, H_ROTOR - 0.3], [0.34, H_ROTOR - 0.3]], 24), 0.8, middle);
  S.SCREWS.cap.forEach((s) => setScrew(s, H_ROTOR + 0.004, 0.06, 0.03, middle));

  const fixed = new THREE.Group(), bearing = new THREE.Group(); fixed.name = 'caliber fixed'; bearing.name = 'rotor bearing, still'; mv.add(fixed, bearing);
  for (const [k, list] of Object.entries(bag)) fixed.add(mesh(list, mats[k], `caliber ${k}`));
  for (const [k, list] of Object.entries(middle)) bearing.add(mesh(list, mats[k], `bearing ${k}`));

  // ---- what turns: each wheel an object of its own
  const turner = (name, p, parts, key = 'gold') => { const o = mesh(parts.map(([g, s]) => shade(g, s)), mats[key], name); o.position.set(p[0], p[1], 0); mv.add(o); return o; };
  const both = (w, s = 1, e = 0.6) => [[w.top, s], [w.edge, e]];
  const reversing = turner('reversing wheel', S.REV.at, [...both(wheel({ r: S.REV.r, teeth: 20, depth: 0.2, rim: 0.36, hub: 0.3, spokes: 0, bore: 0.6, z0: H_TRAIN - 0.32, z1: H_TRAIN - 0.2, bevel: 0.03 }))]);
  const third = turner('third wheel', S.THIRD.at, both(wheel({ r: S.THIRD.r, teeth: 70, depth: 0.16, rim: 0.34, hub: 0.5, spokes: 4, spokeW: 0.28, z0: H_WHEEL - 0.1, z1: H_WHEEL + 0.04 })));
  const fourth = turner('fourth wheel', S.FOURTH.at, both(wheel({ r: S.FOURTH.r, teeth: 60, depth: 0.15, rim: 0.4, hub: 0.5, spokes: 4, spokeW: 0.25, z0: H_BAL - 0.62, z1: H_BAL - 0.48 })));
  const B = S.BAL, balance = turner('balance', B.at, [
    ...both(plate(S.circle([0, 0], B.r, 130), { holes: [S.circle([0, 0], B.r - 0.36, 120)], z0: H_BAL - 0.42, z1: H_BAL, bevel: 0.05 }), 1, 0.7),
    ...both(wheel({ r: B.r - 0.3, rim: 0.08, hub: 0.62, spokes: 4, spokeW: 0.5, z0: H_BAL - 0.32, z1: H_BAL - 0.16, bevel: 0.03, phase: 20 * DEG }), 1, 0.7),
    ...[0, 1, 2, 3].flatMap((k) => { const p = S.polar(3.05, 20 + 90 * k); return [[turned(p, [[0, H_BAL - 0.05], [0.17, H_BAL - 0.05], [0.22, H_BAL - 0.09], [0.22, H_BAL - 0.17]], 20), 1]]; }),
    [turned([0, 0], [[0, H_BAL + 0.08], [0.3, H_BAL + 0.08], [0.34, H_BAL + 0.02], [0.34, H_BAL - 0.2]], 20), 0.7]]);
  const spring = hairspring({ r0: 0.42, r1: 2.45, turns: 15, width: 0.045, height: 0.1, z: H_SPRING - 0.12, color: 0xa6a6aa }); spring.name = 'balance spring'; spring.position.copy(balance.position); mv.add(spring);

  // ---- the rotor, drawn hanging
  const rotor = new THREE.Group(); rotor.name = 'rotor';
  {
    const R = S.ROTOR, own = {}, z = H_ROTOR, put = (k, g, s) => add(k, g, s, own), low = z - DEEP;
    const body = plate(S.WEB, { holes: [S.circle([0, 0], R.eye, 90)], z0: H_WEB, z1: z, bevel: 0.075, holeBevel: 0 }); put('edge', body.edge, 1);
    // under its rim it is a millimetre thick, from a step at 9.3 outward; the plate inside that is 0.3
    put('ray', underside(S.WEIGHT, H_RIMFOOT), 0.6); put('ray', underside(S.WEB, H_WEB, [S.circle([0, 0], R.eye, 90)]), 0.6);
    put('edge', deepWall(S.WEIGHT, ([x, y]) => (Math.hypot(x, y) < 10.45 ? H_RIMFOOT : H_WEB), H_WEB), 0.8);
    { const g = plate(gearOutline(2.6, 50, 0.2), { holes: [S.circle([0, 0], 2.25, 60)], z0: H_SINK + 0.06, z1: H_TRAIN - 0.04, bevel: 0 }); put('steel', g.top, 0.9); put('edge', g.edge, 0.8); put('edge', turned([0, 0], [[2.5, H_TRAIN - 0.04], [2.5, H_WEB]], 72), 0.8); }   // [E] the pinion under its hub; 50 teeth counted on the sister calibre
    const band = (l, w) => [S.inward(l, -w / 2), S.inward(l, w / 2)], [f0, f1] = band(S.FIELD, R.line), [n0, n1] = band(S.FRAME, S.FRAME_LINE);
    // letters: HERMÈS from the maker's outlines (word.js), PARIS from movement-shapes.js
    const letters = [], islands = [], W = S.HERMES, sum = GLYPHS.reduce((s, g) => s + g[0], 0), gap = ((W.x1 - W.x0) / W.cap - sum) / (GLYPHS.length - 1); let x = W.x0;
    const seat = (l, x0, y0, cap) => l.map((p) => [x0 + p[0] * cap, y0 + p[1] * cap]);
    GLYPHS.forEach(([own_, a, ...more], i) => { letters.push(seat(a, x, W.y, W.cap)); for (const l of more) (i === 2 ? islands : letters).push(seat(l, x, W.y, W.cap)); x += (own_ + gap) * W.cap; });     // the R's eye stands; the accent is cut
    for (const [x0, c] of S.PARIS.at) { const [a, e] = S.SANS[c]; letters.push(seat(a, x0, S.PARIS.y, S.PARIS.cap)); if (e) islands.push(seat(e, x0, S.PARIS.y, S.PARIS.cap)); }
    const figs = S.figures(S.inward(f1, 0.13), S.PATTERN.rotor, [S.inward(n0, -0.13)]);
    put('rotor', sheet(S.inward(S.WEB, 0.075), z, [S.circle([0, 0], R.eye, 90), f0]), 1);
    put('rotor', sheet(f1, z, [n0, ...figs]), 1); put('rotor', sheet(n1, z, letters), 1); for (const l of islands) put('rotor', sheet(l, z), 1);
    put('frost', sheet(S.inward(f0, 0.02), low), 0.76);
    for (const l of [f0, n0, ...figs, ...letters]) put('frost', sunk(l, z, DEEP, 0.034), 0.24);
    for (const l of [f1, n1, ...islands]) put('frost', sunk(l, z, DEEP, 0.022, true), 0.3);
    // the words round the rim, cut and filled dark
    const r = S.RIM, words = r.words.flatMap(([w, a, b]) => round(w, r.cap, r.feet, (a + b) / 2, { inward: true, span: b - a + (w === '-' ? 0.6 : 1.45) }));
    put('dark', groove(words, r.pen, z + 0.006, 0.4), 2);
    // the heavy rim: it falls away from the face in a round, upright at its edge, its two ends rounded
    const n = 180, prof = [[R.face - 0.02, z - 0.012], [R.face + 0.12, z - 0.05], [11.5, z - 0.17], [11.95, z - 0.22], [12.25, z - 0.27], [R.rim, H_RIM], [R.lip, H_RIM - 0.22], [R.lip, H_RIMFOOT]];
    const ends = prof.map(([q]) => Math.asin(S.tipY(Math.min(q, R.lip)) / q)), spot = (i, j, o) => { const [q, h] = prof[i], a0 = Math.PI - ends[i], a = a0 + (TAU + ends[i] - a0) * j / n; o[0] = q * Math.cos(a); o[1] = q * Math.sin(a); o[2] = h; };
    put('ray', gridGeo(prof.length, n + 1, spot, (i, j, u) => { const o = []; spot(i, j, o); u[0] = o[0]; u[1] = o[1]; }), (h, px, py) => { const q = Math.hypot(px, py); return h < H_RIM - 0.1 ? 0.35 : q < 11.05 ? 0.5 : q < 11.4 ? 0.36 : q < 11.8 ? 0.3 : q < 12.1 ? 0.6 : 1; });
    for (const s of [-1, 1]) {      // the end's own wall
      const m = 14, g = gridGeo(m + 1, 2, (i, j, o) => { const q = 10.4 + (R.lip - 10.4) * i / m, k = prof.findIndex(([v]) => v >= q), a = prof[Math.max(0, k - 1)], b = prof[Math.max(0, k)], h = q <= prof[0][0] ? z - 0.02 : a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0] || 1); const y = q < 10.97 ? -0.13 + 0.05 * (q - 10.4) / 0.57 : S.tipY(q); o[0] = s * Math.sqrt(q * q - y * y); o[1] = y; o[2] = j ? h : H_RIMFOOT; }, null, { flip: s > 0 });
      put('edge', g, 0.75);
    }
    // the hub: a polished lip, a dark groove, a flat ring and the bearing's gap
    put('edge', turned([0, 0], [[2.44, z - 0.12], [2.5, z - 0.01], [2.6, z + 0.045], [2.75, z + 0.05], [2.86, z + 0.01], [2.9, z - 0.03]], 96), 0.95);
    put('rotor', turned([0, 0], [[2.05, z - 0.03], [2.38, z - 0.03]], 96), 0.85); put('edge', turned([0, 0], [[2.03, z - 0.1], [2.05, z - 0.03]], 96), 0.5);
    for (const [k, list] of Object.entries(own)) rotor.add(mesh(list, mats[k], `rotor ${k}`));
  }
  mv.add(rotor);

  // ---- the motion. Everything but the rotor follows the clock, so a pinned clock gives one still picture; the rotor hangs, or stands as photographed
  const rest = S.REST * DEG, hang = rotorSwing({ heavy: -Math.PI / 2, rest: frozen ? rest : 0, pull: 30, drag: 1.6, rotor, clear: 130, bare: bearing.children.slice() });
  const shadeOf = movementShade({ frame: mv, still: [...fixed.children, ...bearing.children, reversing, third, fourth, balance], rotor, bare: bearing.children, wall: { r: 13.1, h: -D.backZ - 0.07 }, floor: H_WELL });
  mv.traverse((o) => { if (o.isMesh && o !== spring && !/ dark$/.test(o.name)) o.material = shadeOf.on(o.material); });
  const tick = (date, dt, camera) => {
    const t = beat(date, D.beats / 2), turns = (t.beats + t.step) % (D.beats * 3600) / (D.beats * 60);     // minutes, within the hour
    balance.rotation.z = AMPLITUDE * t.swing; spring.userData.wind(balance.rotation.z);
    fourth.rotation.z = turns * TAU; third.rotation.z = -turns * TAU / 7.5;
    rotor.rotation.z = hang.step(dt, camera, mv, frozen); reversing.rotation.z = -2.5 * rotor.rotation.z; shadeOf.update();
  };
  rotor.rotation.z = frozen ? rest : 0;

  // ---- the checks
  let tris = 0, calls = 0; const room = -D.backGlassIn - 0.2;
  mv.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position; calls++; tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    let hi = -1e9, lo = 1e9, sum = 0; for (let i = 0; i < p.count; i++) { const h = p.getZ(i); hi = Math.max(hi, h); lo = Math.min(lo, h); sum += p.getX(i) + p.getY(i) + h; }
    if (!Number.isFinite(sum)) warn(`${o.name} has points that are not numbers`);
    if (hi > Math.min(room, TOP + 0.02)) warn(`${o.name} stands ${hi.toFixed(2)} high, over ${TOP}`);
    if (lo < -D.mvZ1 - 0.01) warn(`${o.name} hangs down to ${lo.toFixed(2)}, into the dial`);
  });
  report.movement = { triangles: Math.round(tris), meshes: calls };
  return { group, tick, spin(v = 16) { if (!frozen) hang.kick(v); }, dispose() { drop(); shadeOf.dispose(); spring.material.dispose(); } };
}
