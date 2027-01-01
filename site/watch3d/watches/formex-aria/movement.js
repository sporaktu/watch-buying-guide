// Calibre FX01 as it shows through the back glass: four bridges in dark-grey plating, brushed from 12 to 6 with polished
// bevels, grained fields sunk in them with raised lettering, the gilt train, the silicon escapement, a free-sprung balance
// under its open bridge, and the tungsten micro-rotor in its well. Outlines in movement-shapes.js.
// Built as you look at the back: x to the right, y up (12), z toward you; back.js turns the group round, so z here is minus
// the watch's z. Heights: measured on a slanted photograph of a real watch whose camera was worked out from sixteen jewels and
// screws [M], good to about 0.15 mm; what it does not show is taken from the Horage K2, the calibre this one is made from (NOTES.md).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, merge } from '../../kit/geo.js';
import { makeFinishes, finishMaterial, plate, wheel, jewel, screw, centred, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { soft } from '../../kit/soft.js';
import { deepWall, underside } from '../../kit/deep-wall.js';
import { movementShade } from '../../kit/movement-shade.js';
import { D } from './dims.js';
import * as S from './movement-shapes.js';

const { AT, R, DEG, TAU, ring, arcPts, ccw } = S;
const Z = {
  low: -2.05, base: -1.9, floor: -1.6, wellFloor: -1.5, recess: -1.78, foot: 0.3, sink: 0.24, field: 0.58, top: 0.72,
  barrel: -0.18, third: -0.24, centre: 0.28, fourth: 0.3, escape: -0.86, balance: 0.04,
  drive: [-1.56, -1.08], winder: [-1.66, -1.46],         // the toothed wheel under the rotor, and the winding wheel it turns, sunk in the floor
  rotor: 0.74, rotorField: 0.64, rotorPlate: -0.86, rotorFoot: -1.24, rotorScrew: -0.05,   // the weight hangs down round the toothed wheel
};
const DEEP_R = 3.62;             // the weight is outside this radius, the thinner plate inside it
const GATE = [146, 166];         // degrees round the rotor's axis: the window in the well's wall where the barrel's teeth show
/** Holds a plate's mirror image of the room below white: true to about mid grey, then it levels off. The studio's soft box
 *  behind the watch would otherwise bleach every plate it faces, and a material's own envMapIntensity does nothing here
 *  (three.js puts the scene's figure in its place). */
function calm(m) {
  const make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (shader, renderer) => {
    make.call(m, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 s = reflectedLight.indirectSpecular; float l = max(s.r, max(s.g, s.b));
        if (l > 0.28) reflectedLight.indirectSpecular = s * (0.28 + 0.34 * (1.0 - exp((0.28 - l) / 0.34))) / l; }`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}-calm`;
  return m;
}
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(loose));
const both = (p) => [p.top, p.edge];
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.02, z1: z, bevel: 0 }).top;
const disc = (r, z, at = [0, 0], n = 40) => flat(ring(r, at, n), z);
/** An outline kept inside the movement's rim. */
const within = (l, r = R.edge - 0.05) => l.map(p => { const d = Math.hypot(p[0], p[1]); return d > r ? [p[0] * r / d, p[1] * r / d] : p; });
/** Soft darkness under raised parts, on see-through films: the page's lamps throw no shadows in here.
 *  Drawn by the processor (willReadFrequently): a graphics card's canvas can come back blank. */
function dusk(layers, aniso, half = 15.6, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = soft(c.getContext('2d', { willReadFrequently: true })), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  for (const { shapes, holes = [], blur = 0.4, dark = 0.6 } of layers) {
    x.filter = `blur(${(blur * k).toFixed(1)}px)`; x.fillStyle = `rgba(6,7,9,${dark})`;
    for (const s of shapes) { x.beginPath(); for (const l of [s, ...holes]) { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } x.fill('evenodd'); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
}

/** M: the kit's materials. tooth: the watch's map of blasting pits, for the grained fields. */
export function buildMovement({ M, tooth, frozen }) {
  const group = new THREE.Group(); group.name = 'calibre FX01';
  const K = makeFinishes(M), aniso = M.maxAniso || 8;
  const add = (g, mat, name, to = group) => { const m = new THREE.Mesh(g, mat); m.name = name; to.add(m); return m; };
  // How much of the lamps' own image the plates keep: at the kit's 0.45 a flat plate goes white where it faces a lamp.
  const glare = 0.05, up = 90 * DEG;
  const pits = tooth ? tooth.clone() : null;                       // plate() lays its coordinates in mm, the map in tiles
  if (pits) { pits.repeat.set(4 / BRUSH_TILE, 4 / BRUSH_TILE); pits.needsUpdate = true; }
  const grained = (color, roughness, deep) => {                    // an even laser grain: no direction, no gloss
    const m = finishMaterial('brushed', { color, roughness, anisotropy: 0, relief: 0, tone: 0, glare });
    if (pits) { m.normalMap = pits; m.normalScale.set(deep, deep); }
    return m;
  };
  const steel = (color, roughness) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness });
  const purple = K.ruby.clone(); purple.color.set(0x86186a); purple.emissive.set(0x4a0a3e); purple.emissiveIntensity = 0.35;   // these stones are purple, not red
  // The movement's grays are neutral to cool and lighter than the titanium round them (three photographs: Monochrome 01 and 07, A Blog to Watch 13); the
  // display case's lamps are warm, so the colours here lean the other way.
  const mats = {
    top: K.brushed({ color: 0xb2b6bf, angle: up, roughness: 0.5, fine: 0.045, tone: 0.26, relief: 0.07, glare }),
    bevel: steel(0xc8cad0, 0.1), field: grained(0x9da1aa, 0.56, 0.4), floor: grained(0x7c7f87, 0.6, 0.45), wall: steel(0x5a5c62, 0.34),
    screw: steel(0xa9abb1, 0.2),
    satin: K.brushed({ color: 0xa6a9b1, angle: 0.5, roughness: 0.4, glare }), polished: M.polished, shadow: K.shadow,
    gold: K.gold, ruby: purple, cap: K.grain({ color: 0xc2c5cc, roughness: 0.36, centre: AT.balance, glare }),
  };
  const spare = {
    gilt: K.grain({ color: 0xe0c488, roughness: 0.32, ownCentre: true, glare: 0.3 }), black: K.grain({ color: 0x4c4d50, roughness: 0.3, ownCentre: true, glare }), toothed: K.grain({ color: 0xa3a7b0, roughness: 0.42, ownCentre: true, glare }),
    silicon: new THREE.MeshPhysicalMaterial({ color: 0x2f6f96, metalness: 0.75, roughness: 0.16, iridescence: 0.45, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 260 }),
    balance: K.brushed({ color: 0x7c7e84, angle: 0.4, roughness: 0.34, glare: 0.3 }),
    tungsten: K.brushed({ color: 0xeceff5, angle: up, roughness: 0.5, fine: 0.045, tone: 0.2, glare }), tungstenField: grained(0xe2e5ec, 0.55, 0.32), tungstenWall: K.brushed({ color: 0xa9acb4, angle: 0, roughness: 0.36, fine: 0.045, tone: 0.16, glare: 0.2 }),
  };
  for (const m of [mats.top, mats.field, mats.floor, mats.satin, mats.cap, spare.tungsten, spare.tungstenField, spare.tungstenWall, spare.balance, spare.toothed]) calm(m);
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (p, top, edge = 'bevel') => { still[top].push(p.top); still[edge].push(p.edge); };
  const fix = (at, r, z0, z1, deg) => { const s = screw(at, r, z0, z1, deg, { slot: 0.13 }); still.screw.push(s.head); still.shadow.push(s.slot); };
  const stone = (at, r, z, o) => { const j = jewel(at, r, z, o); still.ruby.push(j.stone); if (j.pivot) still.polished.push(j.pivot); };

  // ---- the plate at the bottom, its rim, and the well with its wall
  const wellAt = (r) => within(ring(r, AT.rotor, 120));
  still.floor.push(disc(R.edge, Z.base, [0, 0], 96));
  // the rim stands up to the bridges, but not beside the rotor, whose weight passes over the movement's very edge: there the well is open to the side
  still.wall.push(...both(plate(ring(R.edge, [0, 0], 160), { holes: [ring(R.edge - 0.12, [0, 0], 160)], z0: Z.low, z1: Z.wellFloor - 0.02, bevel: 0 })));
  still.wall.push(...both(plate(ccw([...arcPts(R.edge, 27.8, 357.8), ...arcPts(R.edge - 0.12, 357.8, 27.8)]), { z0: Z.wellFloor - 0.05, z1: Z.foot - 0.01, bevel: 0 })));
  still.floor.push(flat([...arcPts(R.edge - 0.05, 27.8, 357.8), ...arcPts(7.74, 342.3, 43.4, AT.rotor)], Z.floor));
  const recess = S.twoRings(AT.winder, 2.42, AT.rotor, 3.78);
  put(plate(wellAt(7.74), { holes: [recess], z0: Z.recess, z1: Z.wellFloor, bevel: 0, holeBevel: 0.05 }), 'floor', 'wall');
  still.floor.push(flat(insetPoly(ccw(recess), -0.05), Z.recess + 0.01));
  const wellWall = (a0, a1, z0, z1) => still.wall.push(...both(plate([...arcPts(7.84, a0, a1, AT.rotor, 4), ...arcPts(7.7, a1, a0, AT.rotor, 4)], { z0, z1, bevel: 0 })));
  wellWall(42, GATE[0], Z.wellFloor - 0.05, Z.foot + 0.02); wellWall(GATE[1], 343, Z.wellFloor - 0.05, Z.foot + 0.02);
  wellWall(...GATE, Z.wellFloor - 0.05, Z.barrel - 0.5); wellWall(...GATE, Z.barrel + 0.08, Z.foot + 0.02);
  for (const l of S.NUMBER) still.wall.push(flat(l[0], Z.wellFloor + 0.012, [l[1]]));

  // ---- the bridges: brushed tops, polished bevels; the fields are holes in them with a grained floor
  // how far down a bridge's wall goes: to the floor, but over a wheel no further than the wheel lets it
  const OVER = [[AT.barrel, R.barrel, Z.barrel], [AT.centre, R.centre, Z.centre], [AT.third, R.third, Z.third], [AT.fourth, R.fourth, Z.fourth], [AT.balance, R.balance + 0.1, Z.balance + 0.1], [AT.escape, R.escape, Z.escape]];
  const under = ([x, y]) => (Math.hypot(x - AT.rotor[0], y - AT.rotor[1]) < 7.72 ? Z.foot : OVER.reduce((z, [at, r, top]) => (Math.hypot(x - at[0], y - at[1]) < r + 0.1 ? Math.max(z, top + 0.06) : z), Z.floor));
  const islands = [ring(S.BIG_JEWEL.sink, AT.barrel, 48), ring(S.SMALL_BOSS.hole, S.SMALL_BOSS.at, 24)];
  for (const b of S.BRIDGES) {
    const cut = [...b.through, ...b.cuts, ...b.sinks];
    put(plate(b.outline, { holes: b.field ? [...cut, b.field] : cut, z0: Z.foot, z1: Z.top, bevel: 0.07, holeBevel: 0.05 }), 'top');
    still.wall.push(deepWall(b.outline, under, Z.foot)); for (const l of b.through) still.wall.push(deepWall(l, under, Z.foot, { inside: true }));
    if (b.field) still.field.push(flat(insetPoly(ccw(b.field), -0.03), Z.field, b.name === 'barrel' ? islands : []));
    for (const [at, r] of S.JEWELS[b.name] || []) { still.wall.push(disc(r + 0.05, 0.34, at)); stone(at, r * 0.86, 0.62, {}); }
    for (const [at, r, deg] of S.SCREWS[b.name] || []) { still.wall.push(disc(r + 0.06, Z.sink, at)); fix(at, r * 0.72, Z.sink, 0.5, deg); }
  }
  put(plate(ring(S.BIG_JEWEL.ring, AT.barrel, 72), { holes: [islands[0]], z0: Z.sink, z1: Z.top, bevel: 0.05 }), 'top');
  still.wall.push(disc(S.BIG_JEWEL.sink + 0.05, 0.27, AT.barrel)); stone(AT.barrel, 1.0, 0.62, { segs: 40 });
  put(plate(ring(S.SMALL_BOSS.r, S.SMALL_BOSS.at, 32), { holes: [islands[1]], z0: Z.sink, z1: Z.top, bevel: 0.04 }), 'top');
  still.wall.push(disc(0.33, 0.35, S.SMALL_BOSS.at)); stone(S.SMALL_BOSS.at, 0.28, 0.62, {});
  for (const [at, r] of S.PINS) { still.wall.push(disc(r + 0.05, Z.sink, at, 28)); still.polished.push(...both(plate(ring(r * 0.62, at, 24), { z0: Z.sink, z1: 0.52, bevel: 0.05 }))); }
  still.wall.push(flat(insetPoly(S.SLOT, -0.05), Z.sink)); still.polished.push(...both(plate(ring(0.3, [-13.5, 2.93], 24), { z0: Z.sink, z1: 0.46, bevel: 0.05 })));
  for (const [outer, ...holes] of S.LETTERING) put(plate(outer, { holes, z0: Z.field - 0.01, z1: Z.top - 0.02, bevel: 0.022, steps: 1 }), 'field');

  // ---- what stands in the notches of the edge: screws on a lower storey, the clamps that hold the movement in the case
  put(plate(S.TAB, { z0: Z.floor, z1: 0.42, bevel: 0.04 }), 'satin');
  put(plate(S.TAB_LOW, { z0: Z.floor, z1: 0.14, bevel: 0.04 }), 'satin');
  put(plate(ring(0.98, [7.75, 10.58], 32), { z0: Z.floor, z1: 0.14, bevel: 0.04 }), 'satin');
  for (const [at, r, deg] of S.LOW_SCREWS) fix(at, r, 0.1, 0.42, deg);
  for (const [at, r, deg] of S.CASE_SCREWS) { put(plate(within(ring(r > 0.9 ? 1.42 : 0.92, at, 40)), { z0: Z.floor, z1: -0.02, bevel: 0.05 }), 'wall'); fix(at, r, -0.05, r > 0.9 ? 0.45 : 0.2, deg); }
  put(plate(within(ring(1.25, [11.15, -11.1], 36)), { z0: Z.floor, z1: -0.02, bevel: 0.05 }), 'wall');
  still.wall.push(disc(0.5, 0.05, [0.02, 0.13], 28)); stone([0.02, 0.05], 0.4, 0.34, {});

  // ---- the balance's cap and jewel, the stud, and what lies under the balance
  const near = (r, n = 64) => ring(r, AT.balance, n);
  put(plate(near(2.2), { holes: [near(1.0, 48)], z0: 0.27, z1: 0.5, bevel: 0.07 }), 'satin');
  put(plate(near(1.63), { holes: [near(1.02, 48)], z0: 0.45, z1: Z.top + 0.05, bevel: 0.07, holeBevel: 0.05 }), 'cap');
  still.gold.push(...both(plate(near(1.01, 48), { holes: [near(0.8, 40)], z0: 0.35, z1: 0.66, bevel: 0.05 })));
  still.gold.push(...both(plate(near(0.84, 40), { holes: [S.TRILOBE.map(p => [p[0] + AT.balance[0], p[1] + AT.balance[1]])], z0: 0.5, z1: 0.6, bevel: 0.03 })));
  stone(AT.balance, 0.68, 0.56, { pivot: false, segs: 32 }); still.ruby.push(disc(0.3, 0.44, AT.balance, 20));
  put(plate(S.STUD, { holes: S.STUD_HOLES.map(p => ring(0.15, p, 16)), z0: 0.28, z1: 0.46, bevel: 0.04, holeBevel: 0.02 }), 'wall');
  put(plate(S.PIT_PLATE, { z0: Z.floor, z1: -1.05, bevel: 0.05 }), 'field');
  put(plate(S.PALLET_COCK, { holes: [ring(0.4, AT.pallet, 28)], z0: Z.escape + 0.06, z1: Z.escape + 0.15, bevel: 0.03 }), 'satin');
  stone(AT.pallet, 0.38, Z.escape + 0.18, {});

  // ---- the parts that turn, one mesh each where they can
  const turning = (at, name) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; group.add(g); return g; };
  const turner = (at, name, mat, o) => { const g = turning(at, name); add(centred(join(both(wheel(o))), [0, 0]), mat, name, g); return g; };
  const barrel = turner(AT.barrel, 'barrel', spare.black, { r: R.barrel, teeth: 108, depth: 0.28, spokes: 0, z0: Z.barrel - 0.45, z1: Z.barrel, bevel: 0.03 });
  const gear = (at, name, r, teeth, z, o = {}) => turner(at, name, spare.gilt, { r, teeth, depth: 0.24, rim: 0.42, hub: 1.0, spokes: 5, spokeW: 0.36, z0: z - 0.13, z1: z, bevel: 0.025, ...o });
  const centre = gear(AT.centre, 'centre wheel', R.centre, 96, Z.centre), third = gear(AT.third, 'third wheel', R.third, 90, Z.third);
  const fourth = gear(AT.fourth, 'fourth wheel', R.fourth, 90, Z.fourth, { depth: 0.19, rim: 0.36, hub: 1.35, spokeW: 0.27, z0: Z.fourth - 0.11 });
  const TEETH = 20, escape = turner(AT.escape, 'escape wheel', spare.silicon, { r: R.escape, teeth: TEETH, depth: 0.42, club: true, spokes: 4, rim: 0.16, hub: 0.42, spokeW: 0.24, z0: Z.escape - 0.12, z1: Z.escape, bevel: 0.02 });
  const fork = turning(AT.pallet, 'pallet fork'), LEVER = Math.atan2(AT.balance[1] - AT.pallet[1], AT.balance[0] - AT.pallet[0]);
  add(join(both(plate(S.FORK, { z0: Z.escape - 0.12, z1: Z.escape, bevel: 0.02 }))), spare.silicon, 'pallet fork', fork);

  const balance = turning(AT.balance, 'balance');
  {
    const z = Z.balance, dull = [], bright = [], turned = (g, i) => g.rotateZ(TAU * i / 4), hub = plate(ring(0.7, [0, 0], 36), { z0: z - 0.2, z1: z - 0.02, bevel: 0.05 });
    dull.push(...both(hub));
    for (let i = 0; i < 4; i++) {
      for (const p of [plate(S.RIM_PART, { z0: z - 0.24, z1: z, bevel: 0.03 }), plate(S.ARM_BAR, { z0: z - 0.18, z1: z - 0.01, bevel: 0.03 })]) { dull.push(turned(p.top, i)); bright.push(turned(p.edge, i)); }
      const arm = plate(S.ARM, { holes: [S.ARM_HOLE], z0: z - 0.18, z1: z - 0.05, bevel: 0.03 }); dull.push(turned(arm.top, i)); bright.push(turned(arm.edge, i));
      for (const [r, x0, x1] of [[0.1, 3.85, 4.42], [0.19, 4.06, 4.2]]) { const g = new THREE.CylinderGeometry(r, r, x1 - x0, 14).toNonIndexed(); g.rotateZ(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, z - 0.12); bright.push(turned(g, i)); }
    }
    add(join(dull), spare.balance, 'balance', balance); add(join(bright), M.polished, 'balance edges and screws', balance);
  }
  const spring = hairspring({ r0: 0.5, r1: 2.15, turns: 11, width: 0.034, height: 0.1, z: 0.1, color: 0x565c86 });
  const STUD_ANGLE = Math.atan2(S.STUD_HOLES[0][1] - AT.balance[1], S.STUD_HOLES[0][0] - AT.balance[0]);
  spring.position.set(...AT.balance, 0); spring.rotation.z = STUD_ANGLE; group.add(spring);

  // the automatic's wheels in their recess: 67 teeth and 41, counted on Monochrome's slanted photograph; a tooth of the one stands in a gap of the other
  const MESH = Math.atan2(AT.winder[1] - AT.rotor[1], AT.winder[0] - AT.rotor[0]), TEETH_DRIVE = 67, TEETH_WINDER = 41;
  const reverser = turning(AT.rotor, 'reversing wheel');
  {
    // a flat satin disc; the rotor is held on it by its two screws, whose threaded holes are all that stays when the rotor is taken off
    const top = Z.drive[1], bored = [], rims = [], on = (g, mat, name) => add(g, mat, name, reverser).geometry.rotateZ(S.ROTOR_REST * DEG);
    for (const p of S.ROTOR_SCREWS) { bored.push(disc(0.34, top + 0.006, p, 28)); rims.push(...both(plate(ring(0.44, p, 28), { holes: [ring(0.34, p, 28)], z0: top - 0.02, z1: top + 0.014, bevel: 0.01 }))); }
    on(centred(join(both(wheel({ r: R.reverser, teeth: TEETH_DRIVE, depth: 0.25, phase: MESH - S.ROTOR_REST * DEG, spokes: 0, z0: Z.drive[0], z1: top, bevel: 0.03 }))), [0, 0]), spare.toothed, 'reversing wheel');
    on(join(bored), K.shadow, 'threaded holes'); on(join(rims), M.polished, 'threaded holes, rims');
  }
  const winder = turner(AT.winder, 'winding wheel', spare.gilt, { r: R.winder, teeth: TEETH_WINDER, depth: 0.25, phase: MESH + Math.PI * (1 + 1 / TEETH_WINDER), spokes: 0, z0: Z.winder[0], z1: Z.winder[1], bevel: 0.03 });
  {
    const w = Z.winder[1], d = Z.drive[1], on = (at, r, hole, z0, z) => both(plate(ring(r, at, 56), { holes: hole ? [ring(hole, at, 48)] : [], z0: z0 - 0.05, z1: z, bevel: 0.04 }));
    // flat steel in the middle of the gilt wheel, level with it, parted by a thin groove with two bridges; a gilt ring, and the screw in it
    still.satin.push(...on(AT.winder, 1.53, 0.75, w, w + 0.03)); still.gold.push(...on(AT.winder, 0.74, 0.44, w, w + 0.06)); fix(AT.winder, 0.43, w - 0.05, w + 0.05, 128);
    for (const [a, b] of [[84, 278], [290, 431]]) still.shadow.push(flat(ccw([...arcPts(1.22, a, b, AT.winder), ...arcPts(1.13, b, a, AT.winder)]), w + 0.036));
    // the rotor's bearing, which stands still in the notch of the rotor: a collar, an open clip round it (its gap at 97 degrees) and one big slotted screw, whose
    // face lies at -0.75 by the camera of Monochrome's slanted photograph
    const c = AT.rotor, clip = ccw([...arcPts(1.56, 106, 448, c), ...arcPts(1.34, 448, 106, c)]);
    still.shadow.push(disc(1.6, d + 0.012, c, 56)); still.polished.push(...both(plate(clip, { z0: d, z1: d + 0.13, bevel: 0.035 })));
    still.satin.push(...both(plate(ring(1.26, c, 64), { holes: [ring(0.99, c, 56)], z0: d, z1: d + 0.17, bevel: 0.045 }))); still.shadow.push(disc(1.02, d + 0.03, c, 48)); fix(c, 0.95, d + 0.05, d + 0.33, 31);
  }

  // ---- the still meshes
  const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; group.add(fixed);
  for (const [k, list] of Object.entries(still)) if (list.length) add(join(list), mats[k], `movement ${k}`, fixed);

  // ---- the rotor, its weight toward -y
  const rotor = turning(AT.rotor, 'rotor');
  {
    const sinks = S.ROTOR_SCREWS.map(p => ring(S.ROTOR_SINK, p, 32)), tops = [], edges = [], heads = [], gaps = [];
    const take = (p) => { tops.push(p.top); edges.push(p.edge); };
    take(plate(S.ROTOR, { holes: [S.ROTOR_FIELD], z0: Z.rotor - 0.12, z1: Z.rotor, bevel: 0.05, holeBevel: 0.04 }));
    take(plate(S.ROTOR_DISC, { holes: sinks, z0: Z.rotor - 0.14, z1: Z.rotor - 0.05, bevel: 0.03, holeBevel: 0.05 }));
    take(plate(ccw(S.ROTOR_LOGO), { z0: Z.rotorField - 0.01, z1: Z.rotor, bevel: 0.025, steps: 1 }));
    // the body under that face: a plate nearly as thick as the wheel under it allows, and outside the wheel the weight, down to the well's floor
    const sector = (r0, r1) => ccw([...arcPts(r1, 180, 360), ...arcPts(r0, 360, 180)]), body = sector(1.63, R.rotor), weight = sector(DEEP_R, R.rotor), web = sector(1.63, DEEP_R);
    const walls = [deepWall(body, Z.rotorPlate, Z.rotor - 0.1), deepWall(weight, Z.rotorFoot, Z.rotorPlate), underside(weight, Z.rotorFoot), underside(web, Z.rotorPlate)];
    sinks.forEach(l => walls.push(deepWall(l, Z.rotorScrew - 0.25, Z.rotor - 0.1, { inside: true })));
    S.ROTOR_SCREWS.forEach((p, i) => { const s = screw(p, 0.43, Z.rotorScrew - 0.2, Z.rotorScrew, i ? 70 : 20); heads.push(s.head); gaps.push(s.slot, disc(0.66, Z.rotorScrew - 0.2, p, 28)); });
    add(join(walls), spare.tungstenWall, 'rotor wall', rotor);
    add(join(tops), spare.tungsten, 'rotor', rotor); add(flat(insetPoly(S.ROTOR_FIELD, -0.03), Z.rotorField), spare.tungstenField, 'rotor field', rotor);
    add(join([...edges, ...heads]), M.polished, 'rotor edges', rotor); add(join(gaps), K.shadow, 'rotor gaps', rotor);
  }

  // ---- the soft dark round the raised letters and along the fields' edges, too fine for the shade below
  const film = (g, mat, name, to = group) => { const m = add(g, mat, name, to); m.renderOrder = 2; return m; }, round = [ring(17)];
  film(join(S.BRIDGES.filter(b => b.field).map(b => flat(b.field, Z.field + 0.01, b.name === 'barrel' ? [ring(1.66, AT.barrel, 48), ring(0.56, S.SMALL_BOSS.at, 24)] : []))),
    dusk([{ shapes: round, holes: S.BRIDGES.filter(b => b.field).map(b => b.field), blur: 0.1, dark: 0.6 }, ...S.LETTERING.map(([outer, ...holes]) => ({ shapes: [outer], holes, blur: 0.07, dark: 0.5 })), { shapes: [ring(1.62, AT.barrel), ring(0.53, S.SMALL_BOSS.at)], blur: 0.07, dark: 0.5 }], aniso, 15.6, 2048), 'dusk in the fields');

  // ---- the shade: under the rotor and beside it, down the well and the bridges' walls
  const solid = [], wheels = [barrel, centre, third, fourth, escape, reverser, winder];
  group.traverse(o => { if (o.isMesh && o.material !== K.shadow && !o.material.isMeshBasicMaterial) solid.push(o); });
  const plain = new Set(solid.map(o => o.material));
  const shade = movementShade({ frame: group, still: [...fixed.children, ...wheels.flatMap(g => g.children)], rotor, wall: { r: D.windowR, h: -D.backZ - D.backGlassT }, floor: Z.recess });
  for (const o of solid) o.material = shade.on(o.material, { as: o.name === 'rotor wall' ? 'side' : '' });

  // ---- the motion: the escapement keeps the clock's time, the rotor hangs toward whatever is down on the screen
  const rest = S.ROTOR_REST * DEG, hang = rotorSwing({ heavy: -Math.PI / 2, rest, pull: 34, drag: 1.4, rotor, clear: 88, bare: [] }), AMPLITUDE = 2.4;
  rotor.rotation.z = rest;
  const tick = (date, dt, camera, parent) => {
    const b = beat(date, 3.5), s = date.getTime() / 1000, turn = (b.beats % (TEETH * 2)) - 1 + b.step;
    balance.rotation.z = 20 * DEG + AMPLITUDE * b.swing; spring.userData.wind(AMPLITUDE * b.swing);
    escape.rotation.z = -turn * TAU / (TEETH * 2);
    fork.rotation.z = LEVER + (b.beats % 2 ? 1 : -1) * (1 - 2 * b.step) * 5 * DEG;
    fourth.rotation.z = -23 * DEG + TAU * (s % 60) / 60; third.rotation.z = -TAU * (s % 450) / 450; centre.rotation.z = 39 * DEG + TAU * (s % 3600) / 3600;
    barrel.rotation.z = -TAU * (s % 21600) / 21600;
    const a = hang.step(dt, camera, parent, frozen), d = a - rest;
    rotor.rotation.z = a; shade.update(); reverser.rotation.z = d; winder.rotation.z = -d * TEETH_DRIVE / TEETH_WINDER;
  };
  const dispose = () => {
    shade.dispose();
    const seen = new Set([...plain, ...Object.values(K), ...Object.values(mats), ...Object.values(spare)]);
    group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); seen.add(o.material); } });
    const kits = new Set(Object.values(M));                         // the kit frees its own
    for (const m of seen) if (m && m.isMaterial && !kits.has(m)) { if (m.map) m.map.dispose(); m.dispose(); }
    if (pits) pits.dispose();
  };
  return { group, tick, dispose, moving: { balance, hairspring: spring, escape, fork, fourth, third, centre, rotor, winder } };
}
