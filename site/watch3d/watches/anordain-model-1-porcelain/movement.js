// The anOrdain A1 through the glass back: La Joux-Perret's G101 with anOrdain's own dark bridges and its rotor of fourteen
// curved fins. Built from the maker's back picture (M1_Large_A1_G101.webp), Mainspring's of the 38 mm watch
// (mainspring-caseback.jpg) and La Joux-Perret's drawing of the bare movement: movement-parts.js has every outline and says how
// they were read; movement-finish.js has the fan stripes, the matt ground and the turning. This file gives them their heights.
//
// Built in the movement's own millimetres, facing +Z in a group turned half a turn about Y: x is right and y up as the back
// shows it with 12 up, z 0 is the rotor's face (D.moveBottom) and z -4.45 the dial side (D.moveTop).
// Words: none. Only part of "... MADE" by the balance shows in any picture, and it cannot be read.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, merge } from '../../kit/geo.js';
import { plate, screw, centred, hairspring, beat } from '../../kit/finishes.js';
import { holdRotor } from '../../kit/rotor.js';
import * as P from './movement-parts.js';
import { fanned, blasted, turned, plain, bridgeGrey } from './movement-finish.js';

// NOT IN DIMS: heights below the rotor's face, mm of a movement 4.45 high. The order is what the pictures' shadows and overlaps
// show; the amounts are estimates (no picture shows the movement from the side with its bridges in view).
const T = 4.45, Z = {
  hub: -0.03, fin: -0.1, base: -0.16, under: -0.5, rim: -1.2,          // the rotor: hub, fins, floor between them, undersides
  wheel: -0.64, index: -0.8, bridge: -0.85, floor: -1.2, plate: -1.45, // reverser, regulator, bridges, the cock's sunk floor, outer plates
  main: -1.75, spring: -1.62, balance: -1.78, deep: -2.6, back: -T,    // main plate, balance spring, balance rim, the wells' floors, dial side
};
const FALL = 0.115;                                      // the rim's outer slope, mm down per mm out: its reflections go dark outside r 10.2

const B = P.BALANCE.at;
const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count;
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre', 'color'].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!o.attributes.finCentre) o.setAttribute('finCentre', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!o.attributes.color) o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return o;
};
/** Paint a part's ambient shade: k(x, y, z, normal z) is 0..1. */
const shaded = (g, k) => {
  const o = loose(g), p = o.attributes.position, m = o.attributes.normal, c = o.attributes.color;
  for (let i = 0; i < p.count; i++) { const v = k(p.getX(i), p.getY(i), p.getZ(i), m.getZ(i)); c.setXYZ(i, v, v, v); }
  return o;
};
/** A turned part about `at`: runs of [radius, z] from the middle outward, faces up and out; every run ends in a crease. */
const lathe = (at, runs, segs = 48) => merge(runs.map((run) => {
  const g = new THREE.LatheGeometry(run.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
  return centred(loose(g), at);
}));
const face = (loop, z, holes = []) => plate(loop, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;
/** Teeth with rounded tips and hollow flanks, as the reverser's are. */
const gear = (r, teeth, depth, c = [0, 0], turn = 0) => {
  const out = [], form = [[-0.5, 1], [-0.34, 0.86], [-0.24, 0.45], [-0.13, 0.08], [0, 0], [0.13, 0.08], [0.24, 0.45], [0.34, 0.86]];
  for (let i = 0; i < teeth; i++) for (const [t, d] of form) out.push(P.polar(r - depth * d, turn + 360 * (i + t) / teeth, c));
  return out;
};
/** Bent wire of radius r along points [x, y, z]. */
const wire = (pts, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 6);

/** The rotor's edges run with its fan: the angle at radius r of a line that stands at `a` degrees at the fan's own radius. */
const along = (r, a) => a + P.ROTOR_FAN.a * (r - P.ROTOR_FAN.r0) + P.ROTOR_FAN.b * (r - P.ROTOR_FAN.r0) ** 2;
const fall = (r) => Math.max(0, r - P.ROTOR.bevel) * FALL;

function buildRotor(add) {
  const R = P.ROTOR, H = P.HUB, out = R.r - 0.06, first = R.gap0 - R.pitch / 2, radii = [];
  for (let i = 0; i <= 44; i++) radii.push(R.gapIn + (out - R.gapIn) * i / 44);
  const place = (r, a, z, o) => { o[0] = r * Math.cos(a * DEG); o[1] = r * Math.sin(a * DEG); o[2] = z; };
  const planar = (pos) => (i, j, u) => { const o = [0, 0, 0]; pos(i, j, o); u[0] = o[0]; u[1] = o[1]; };
  const grid = (ni, nj, pos, flip = false) => gridGeo(ni, nj, pos, planar(pos), { flip });
  for (let k = 0; k <= R.gaps; k++) {
    const mid = first + k * R.pitch, b = 0.045;                         // bevel, mm
    const edge = (r, side, inset) => along(r, mid) + side * (R.pitch / 2 - P.gapHalf(r) - inset / r / DEG);
    add('fin', grid(radii.length, 4, (i, j, o) => { const r = radii[i]; place(r, edge(r, -1, b) + (edge(r, 1, b) - edge(r, -1, b)) * j / 3, Z.fin - fall(r), o); }));
    for (const side of [-1, 1]) {
      const end = (k === 0 && side < 0) || (k === R.gaps && side > 0);
      // the bevel, a little round so that it holds a line of light, and the wall under it
      add('bevel', grid(radii.length, 4, (i, j, o) => { const r = radii[i], t = j / 3 * Math.PI / 2; place(r, edge(r, side, b * (1 - Math.sin(t))), Z.fin - fall(r) - b * (1 - Math.cos(t)), o); }, side < 0));
      const foot = (r) => (end ? (r > R.rimIn ? Z.rim : Z.under) : r > R.gapOut ? Z.base - fall(r) - 0.02 : Z.under);
      add('wall', shaded(grid(radii.length, 3, (i, j, o) => { const r = radii[i], hi = Z.fin - fall(r) - b; place(r, edge(r, side, 0), hi + (foot(r) - hi) * j / 2, o); }, side < 0), (x, y, z) => 1 - 0.55 * Math.min(1, (Z.fin - z) / 0.4)));
    }
  }
  // the floor between the fins: matt, then the turned slope; its inner wall, and the heavy rim beneath
  const from = (r) => along(r, first) - R.pitch / 2 + P.gapHalf(r) + 0.3, to = (r) => along(r, first + R.gaps * R.pitch) + R.pitch / 2 - P.gapHalf(r) - 0.3;
  const sweep = (rows, flip = false) => grid(rows.length, 181, (i, j, o) => { const [r, z] = rows[i]; place(r, from(r) + (to(r) - from(r)) * j / 180, z, o); }, flip);
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  add('floor', sweep(span(R.gapOut + 0.02, R.bevel, 3).map((r) => [r, Z.base])));
  add('slope', sweep(span(R.bevel, out, 10).map((r) => [r, Z.base - fall(r)])));
  add('bevel', sweep([[R.gapOut, Z.base - 0.02], [R.gapOut + 0.02, Z.base]]), sweep([[out, Z.fin - fall(out) - 0.005], [out + 0.04, Z.fin - fall(out) - 0.025], [R.r, Z.fin - fall(out) - 0.07]]));
  add('wall', shaded(sweep([[R.gapOut, Z.under], [R.gapOut, Z.base - 0.02]]), () => 0.5), shaded(sweep([[R.r, Z.fin - fall(out) - 0.07], [R.r, Z.rim]]), () => 0.6),
    shaded(sweep([[R.gapOut, Z.under], [R.rimIn, Z.under]], true), () => 0.35), shaded(sweep([[R.rimIn, Z.rim], [R.rimIn, Z.under]]), () => 0.35));

  // the hub: a matt ring, a sunk floor, the notched ring, the race with its balls, and the steel disc with three blued screws
  const o = [0, 0], h = Z.hub;
  add('ring', lathe(o, [[[H.land + 0.03, h], [R.hub - 0.05, h]]], 120), shaded(lathe(o, [[[H.teeth - 0.1, h - 0.24], [H.floor - 0.03, h - 0.19]]], 120), (x, y) => 0.55 + 0.35 * Math.min(1, (H.floor - Math.hypot(x, y)) / 0.2)));
  add('wall', shaded(lathe(o, [[[R.hub, h - 0.05], [R.hub, Z.under]]], 120), (x, y, z) => 1 + 1.1 * z), shaded(lathe(o, [[[H.floor - 0.03, h - 0.19], [H.floor, h - 0.05]]], 120), () => 0.6));
  add('bevel', lathe(o, [[[H.floor, h - 0.05], [H.floor + 0.03, h - 0.015], [H.land + 0.03, h]], [[R.hub - 0.05, h], [R.hub - 0.02, h - 0.015], [R.hub, h - 0.05]]], 120));
  const notched = [];
  for (let i = 0; i < H.notches; i++) for (const [t, d] of [[-0.42, 0], [0.18, 0], [0.24, 0.1], [0.36, 0.1]]) notched.push(P.polar(H.teeth - d, 360 * (i + t) / H.notches));
  const ring = plate(notched, { holes: [P.ring(H.race, o, 100)], z0: h - 0.3, z1: h - 0.09, bevel: 0, holeBevel: 0.03 });
  add('disc', ring.top); add('polish', ring.edge);
  add('race', lathe(o, [[[H.gap + 0.05, h - 0.1], [H.race, h - 0.12]]], 100)); add('polish', lathe(o, [[[H.gap, h - 0.15], [H.gap + 0.02, h - 0.11], [H.gap + 0.05, h - 0.1]]], 100));
  add('dark', lathe(o, [[[H.disc - 0.03, h - 0.32], [H.teeth + 0.1, h - 0.31]]], 80));
  for (const a of H.balls) { const s = new THREE.SphereGeometry(H.ball, 14, 10), c = P.polar((H.gap + H.disc) / 2 + 0.02, a); s.translate(c[0], c[1], h - 0.27); add('polish', s); }
  const cut = H.screws.at.map((a) => P.polar(H.screws.r, a));
  const disc = plate(P.ring(H.disc, o, 100), { holes: cut.map((c) => P.ring(H.screws.head + 0.02, c, 40)), z0: h - 0.32, z1: h, bevel: 0.03, holeBevel: 0.02 });
  add('disc', disc.top); add('polish', disc.edge);
  cut.forEach((c, i) => { const s = screw(c, H.screws.head, h - 0.28, h - 0.01, H.screws.slot[i], { slot: 0.19, bevel: 0.035 }); add('screws', s.head); add('polish', s.slot); add('dark', lathe(c, [[[0, h - 0.27], [H.screws.head + 0.02, h - 0.27]]], 24)); });
}

/** What stands still: plates, bridges, wheels, screws, jewels. */
function buildStill(add) {
  const ZF = Z.bridge, ZP = Z.plate;
  // ---- parts let into a face at height z; each returns the hole it needs
  const sink = (at, r, R, z, d) => add('edge', lathe(at, [[[r, z - d], [r + (R - r) * 0.45, z - d * 0.72], [R, z - 0.02]]]));
  const well = (at, R, z, d) => { const r = Math.min(R + 0.02, P.R0 - 0.1 - Math.hypot(...at)); add('dark', lathe(at, [[[0, z - d], [r, z - d]]], 28)); };
  const onPlate = ZP - Z.main - 0.012;                    // a countersink in an outer plate goes down to the main plate
  const jewel = (at, r, z) => {
    add('jewel', lathe(at, [[[r * 0.16, z - r * 0.42], [r * 0.34, z - r * 0.2], [r * 0.5, z - r * 0.13]], [[r * 0.5, z - r * 0.13], [r * 0.56, z - 0.02], [r * 0.8, z], [r * 0.95, z - 0.03], [r, z - 0.12]]], 36));
    add('bright', lathe(at, [[[0, z - r * 0.22], [r * 0.1, z - r * 0.24], [r * 0.17, z - r * 0.36], [r * 0.17, z - r]]], 14));
  };
  const setJewel = (j, z) => { jewel(j.at, j.r, z - 0.09); sink(j.at, j.r * 0.99, j.sink, z, 0.12); return P.ring(j.sink, j.at, 44); };
  const setScrew = (s, r, R, z, key = 'blue', stand = -0.04) => {
    const g = screw(s.at, r, z - 0.42, z + stand, s.deg, { slot: 0.15, bevel: 0.05 });
    add(key, g.head); add('bright', g.slot); well(s.at, R, z, z === ZP ? onPlate : 0.28);
    return P.ring(R, s.at, 48);
  };
  const setStud = (s, z) => {
    const { at, r } = s, R = r * 1.25;
    if (s.matt) add('steel', lathe(at, [[[0, z - 0.03], [r * 0.86, z - 0.03]]], 30)), add('edge', lathe(at, [[[r * 0.86, z - 0.03], [r, z - 0.08], [r, z - 0.3]]], 30));
    else add('bright', lathe(at, [[[0, z + 0.02], [r * 0.35, z + 0.005], [r * 0.66, z - 0.06], [r * 0.88, z - 0.17], [r * 0.92, z - 0.3]]], 28));
    well(at, R, z, 0.27);
    return P.ring(R, at, 32);
  };
  const bridge = (key, loop, holes, z0, z1, bevel = 0.045) => { const b = plate(loop, { holes, z0, z1, bevel, holeBevel: 0.035 }); add(key, b.top); add('edge', b.edge); };

  // ---- the main plate: a drum with wells for the balance, the barrel and the slot, matt all over
  const wells = [P.ring(P.BALANCE.well, B, 120), P.ring(P.BARREL.r + 0.25, P.BARREL.at, 140), P.slotLoop(0.02), ...P.DARKSCREWS.map((s) => P.ring(P.DARKSCREW.well - 0.04, s.at, 48))];
  const main = plate(P.ring(P.R0 - 0.02, [0, 0], 180), { holes: wells, z0: Z.deep - 0.05, z1: Z.main, bevel: 0.06, holeBevel: 0.05 });
  add('ground', main.top); add('edge2', main.edge);
  add('pit', face(P.ring(P.R0 - 0.1, [0, 0], 120), Z.deep));
  add('drum', lathe([0, 0], [[[P.R0 - 0.02, Z.main - 0.06], [P.R0, Z.main - 0.1], [P.R0, Z.back + 0.08], [P.R0 - 0.08, Z.back]]], 160), new THREE.CircleGeometry(P.R0 - 0.08, 120).rotateX(Math.PI).translate(0, 0, Z.back));
  // the turned step in the balance's well
  add('ground', lathe(B, [[[2.7, Z.deep + 0.18], [3.62, Z.deep + 0.18]]], 90)); add('edge2', lathe(B, [[[3.62, Z.deep + 0.18], [3.66, Z.deep + 0.14], [3.66, Z.deep]]], 90));

  // ---- the outer plates and what they carry
  const plates = P.PLATES.map((loop) => ({ loop, holes: [] }));
  const put = (s, hole) => {                             // a hole in the plate it lies on, or a bite where it runs over the plate's rim
    const p = plates.find((q) => P.inside(q.loop, s.at));
    if (!p) throw new Error(`movement: no plate under the part at ${s.at}`);
    if (hole.every((h) => P.inside(p.loop, h))) p.holes.push(hole); else p.loop = P.splice(p.loop, hole, true);
  };
  for (const s of P.SCREWS) put(s, setScrew(s, P.SCREW.r, P.SCREW.sink, ZP));
  for (const s of P.CLAMPS) {
    put(s, setScrew(s, P.CLAMP.r, P.CLAMP.sink, ZP, 'steel', 0.02));
    add('bright', lathe(s.at, [[[P.CLAMP.r + 0.03, ZP - 0.07], [P.CLAMP.r + 0.07, ZP - 0.02], [P.CLAMP.ring - 0.05, ZP - 0.02], [P.CLAMP.ring, ZP - 0.08], [P.CLAMP.ring, ZP - 0.4]]], 56));
  }
  for (const s of P.DARKSCREWS) {
    const g = screw(s.at, P.DARKSCREW.r, ZP - 0.7, ZP - 0.34, s.deg, { slot: 0.13, bevel: 0.05 });
    add('edge', g.head); add('pit', g.slot); well(s.at, P.DARKSCREW.well, ZP, 0.66); put(s, P.ring(P.DARKSCREW.well, s.at, 48));
  }
  for (const s of P.PLATEPINS) put(s, setStud({ ...s, matt: true }, ZP));
  for (const { loop, holes } of plates) bridge('bridges', loop, holes, Z.main - 0.02, ZP, 0.05);
  // in the slot: a grey lever with a slanting edge, and a pin
  add('ground', face([[9.35, -1.3], [10.1, -0.05], [11.8, -0.05], [11.8, -1.36]], Z.deep + 0.45)); add('edge2', plate([[9.35, -1.3], [10.1, -0.05], [11.8, -0.05], [11.8, -1.36]], { z0: Z.deep, z1: Z.deep + 0.45, bevel: 0.05 }).edge);
  add('bright', lathe([10.65, -1.02], [[[0, Z.deep + 0.62], [0.16, Z.deep + 0.6], [0.24, Z.deep + 0.5], [0.24, Z.deep + 0.4]]], 24));

  // ---- the barrel: its toothed rim over black, the turned cover, and the gilt wheel in its middle
  const A = P.BARREL, ratchet = plate(gear(A.r, A.teeth, 0.3, A.at), { z0: ZP - 0.5, z1: ZP - 0.3, bevel: 0 });
  add('barrel', centred(ratchet.top, A.at)); add('bright', ratchet.edge);
  add('barrel', lathe(A.at, [[[A.open, ZP - 0.12], [A.cover - 0.06, ZP - 0.12]], [[A.open - 0.6, ZP - 0.4], [A.open - 0.05, ZP - 0.38]]], 140));
  add('bright', lathe(A.at, [[[A.cover - 0.06, ZP - 0.12], [A.cover - 0.01, ZP - 0.15], [A.cover, ZP - 0.32]], [[A.open - 0.05, ZP - 0.38], [A.open - 0.03, ZP - 0.16], [A.open, ZP - 0.12]]], 140));
  const core = plate(gear(A.wheel, 60, 0.2, A.at), { z0: ZP - 0.36, z1: ZP - 0.22, bevel: 0 }); add('gear', centred(core.top, A.at)); add('gearEdge', core.edge);

  // ---- the bridges. The main one has the reverser's well, whose outline is three circles run together
  const V = P.REVERSER, reach = (c, r, a) => { const x = c.at[0] - V.at[0], y = c.at[1] - V.at[1], p = x * Math.cos(a) + y * Math.sin(a), q = r * r - (x * x + y * y - p * p); return q > 0 ? p + Math.sqrt(q) : 0; };
  const pool = Array.from({ length: 200 }, (_, i) => { const a = TAU * i / 200, r = Math.max(V.well, reach(P.DEEPJEWEL, P.DEEPJEWEL.well, a), reach(P.WELLSCREW, P.WELLSCREW.well, a)); return [V.at[0] + r * Math.cos(a), V.at[1] + r * Math.sin(a)]; });
  const mainHoles = [pool, ...P.JEWELS.map((j) => setJewel(j, ZF)), ...P.STUDS.map((s) => setStud(s, ZF)), ...P.HOLES.map((h) => P.ring(h.r, h.at, 48))];
  bridge('bridges', P.MAIN, mainHoles, Z.main - 0.02, ZF);
  const zw = ZF - 0.32, gilt = { at: [4.72, 0.4], r: 0.66 };            // the well's floor, and the opening in it that shows a gilt wheel
  const bed = plate(pool, { holes: [P.ring(P.WELLSCREW.r + 0.16, P.WELLSCREW.at, 40), P.ring(P.DEEPJEWEL.r + 0.06, P.DEEPJEWEL.at, 40), P.ring(gilt.r, gilt.at, 40)], z0: Z.main - 0.01, z1: zw, bevel: 0, holeBevel: 0.03 });
  add('bed', bed.top); add('edge', bed.edge);
  setScrew({ at: P.WELLSCREW.at, deg: 35 }, P.WELLSCREW.r, P.WELLSCREW.r + 0.16, zw); jewel(P.DEEPJEWEL.at, P.DEEPJEWEL.r, zw + 0.02);
  bridge('bridges', P.COCK, [], ZF - 0.7, ZF); bridge('sunk', P.COCKFLOOR, [], Z.floor - 0.3, Z.floor, 0.04);
  // the wide polished slope from the bridges' face down to the outer plate, a little hollow so that it carries a gradient
  for (const [a0, a1] of P.SLOPES) {
    const n = Math.ceil((a1 - a0) / 1.5), at = (t) => [P.EDGE - 0.03 + (P.SLOPE - P.EDGE + 0.03) * t, ZF - 0.012 + (ZP - 0.03 - ZF) * (t + 0.16 * Math.sin(Math.PI * t))];
    add('slopes', gridGeo(9, n + 1, (i, j, o) => { const [r, z] = at(i / 8), a = (a0 + (a1 - a0) * j / n) * DEG; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; }, null));
    for (const [a, turn] of [[a0, false], [a1, true]]) add('edge', gridGeo(9, 2, (i, j, o) => { const [r, z] = at(i / 8), p = P.polar(r, a); o[0] = p[0]; o[1] = p[1]; o[2] = j ? Z.main : z; }, null, { flip: turn }));
  }
  // gilt wheels in the openings, over a dark floor
  const cog = (at, r, teeth, z, turn = 0) => { const w = plate(gear(r, teeth, 0.26, at, turn), { z0: z - 0.14, z1: z, bevel: 0 }); add('gear', centred(w.top, at)); add('gearEdge', w.edge); };
  cog(P.JEWELS[0].at, 1.88, 34, ZF - 0.5); cog([5.85, 2.18], 0.42, 9, ZF - 0.66, 12); cog([-4.35, 6.3], 1.15, 30, ZF - 0.5); cog([-4.75, 2.3], 0.6, 16, ZF - 0.5); cog([5.36, 1.2], 1.3, 40, ZF - 0.75);
  for (const h of P.HOLES) well(h.at, h.r, ZF, 0.86);

  // ---- the reverser: a steel wheel with five windows, dished in the middle, and the clicks on their toothed ring
  const window5 = (k) => {                                 // a bent slot with rounded corners
    const m = V.win0 + 72 * k, [r0, r1] = V.win, c = 0.14, out = [];
    for (const [r, s, q] of [[r1, -1, -90], [r1, 1, 0], [r0, 1, 90], [r0, -1, 180]]) {
      const inr = r === r1 ? r - c : r + c, a = m + s * (V.winHalf - c / inr / DEG), mid = P.polar(inr, a, V.at);
      for (let i = 0; i <= 5; i++) out.push(P.polar(c, a + q + 18 * i, mid));
      if (s === (r === r1 ? -1 : 1)) for (let i = 1; i < 10; i++) out.push(P.polar(r, a + (2 * m - 2 * a) * i / 10, V.at));
    }
    return out;
  };
  const wheel = plate(gear(V.r, V.teeth, V.depth, V.at, 2), { holes: [...[0, 1, 2, 3, 4].map(window5), P.ring(V.dish[0], V.at, 72)], z0: Z.wheel - 0.2, z1: Z.wheel, bevel: 0.018, holeBevel: 0.03 });
  add('steel', centred(wheel.top, V.at)); add('bright', wheel.edge);
  add('bright', lathe(V.at, [[[V.dish[1], Z.wheel - 0.12], [V.dish[1] + 0.12, Z.wheel - 0.085], [V.dish[0], Z.wheel - 0.02]]], 72)); add('dark', lathe(V.at, [[[0, Z.wheel - 0.24], [V.dish[1] + 0.02, Z.wheel - 0.24]]], 40));
  const pinion = plate(P.ring(V.dish[1] + 0.01, V.at, 60), { holes: [gear(V.dish[1] - 0.04, 18, 0.13, V.at)], z0: Z.wheel - 0.24, z1: Z.wheel - 0.14, bevel: 0, holeBevel: 0.012 }); add('edge', pinion.top); add('bright', pinion.edge);
  const click = Array.from({ length: 72 }, (_, i) => P.polar(0.64 + 0.1 * Math.tanh(4 * Math.sin(3 * TAU * i / 72)), 5 * i + 20, V.at));
  const clicks = plate(click, { holes: [0, 120, 240].map((a) => P.ring(0.13, P.polar(0.42, a + 40, V.at), 16)), z0: Z.wheel - 0.24, z1: Z.wheel - 0.12, bevel: 0.03 }); add('edge', clicks.top); add('bright', clicks.edge);
  add('bright', lathe(V.at, [[[0.17, Z.wheel - 0.1], [0.2, Z.wheel - 0.04], [V.pin - 0.05, Z.wheel - 0.03], [V.pin, Z.wheel - 0.08], [V.pin, Z.wheel - 0.2]]], 32)); add('edge', lathe(V.at, [[[0, Z.wheel - 0.07], [0.17, Z.wheel - 0.1]]], 24));

  // ---- the regulator on the cock: the carrier's ring and arms, the forked index, the stud and the gilt block
  const zi = Z.index, black = (loop, z0, z1, holes = [], bevel = 0.03) => { const b = plate(loop, { holes, z0, z1, bevel }); add('index', b.top); add('bright', b.edge); };
  const C = P.CARRIER, carrier = [...P.bow(C.r, C.a0, C.a1, B), ...P.bow(C.bore, C.a1, C.a0, B)];
  black(P.splice(P.splice(carrier, P.FORK), P.STUDARM), Z.floor - 0.02, zi - 0.15, [P.STUDSLOT]);
  black(P.INDEX, zi - 0.14, zi, [P.INDEXHOLE, P.ring(P.INDEXBORE, B, 72)]);
  const block = plate(P.BLOCK, { z0: zi - 0.5, z1: zi - 0.02, bevel: 0.03 }); add('gilt', centred(block.top, P.BLOCKPIN)); add('giltEdge', block.edge);
  add('giltEdge', lathe(P.BLOCKPIN, [[[0, zi + 0.01], [0.06, zi + 0.02], [0.12, zi], [0.16, zi - 0.03]]], 20));
  black(P.STUD, zi - 0.6, zi - 0.03); add('bright', lathe(P.STUDPIN, [[[0, zi + 0.04], [0.08, zi + 0.03], [0.15, zi - 0.02], [0.17, zi - 0.06]]], 24));
  const s = screw(P.INDEXSCREW.at, P.INDEXSCREW.r, Z.floor, zi + 0.01, P.INDEXSCREW.deg, { slot: 0.17, bevel: 0.05 }); add('index', s.head); add('bright', s.slot);
  // the shock setting: gilt ring with its ledge, the bowl, the ruby and the bent spring
  const K = P.SHOCK, zs = zi + 0.08, lift = (l, z) => l.map(([x, y]) => [x + B[0], y + B[1], z]);
  add('gilt', lathe(B, [[[K.step + 0.03, zs], [K.r - 0.05, zs]], [[K.bowl, zs - 0.09], [K.step, zs - 0.08]]], 80));
  add('giltEdge', lathe(B, [[[K.r - 0.05, zs], [K.r - 0.015, zs - 0.015], [K.r, zs - 0.05], [K.r, Z.floor]], [[K.step, zs - 0.08], [K.step + 0.005, zs - 0.02], [K.step + 0.03, zs]], [[K.stone, zs - 0.3], [K.bowl - 0.05, zs - 0.16], [K.bowl, zs - 0.09]]], 80));
  add('jewel', lathe(B, [[[0, zs - 0.13], [0.12, zs - 0.13], [K.stone * 0.6, zs - 0.15], [K.stone * 0.9, zs - 0.22], [K.stone, zs - 0.32]]], 48));
  for (const l of P.LYRE) add('giltEdge', wire(lift(l, zs - 0.05), 0.036));
  for (const [x, y] of [[0.17, 1.0], [0.92, 0.36], [-0.62, -0.5]]) add('giltEdge', lathe([B[0] + x * 0.93, B[1] + y * 0.93], [[[0, zs - 0.065], [0.13, zs - 0.07], [0.17, zs - 0.09]]], 24));

  // ---- under the balance: the pallet bridge with its jewel and screw
  const pj = P.PALLETJEWEL, ps = P.PALLETSCREW, zb = Z.deep + 0.42;
  const pb = plate(P.PALLETBRIDGE, { holes: [P.ring(pj.r + 0.03, pj.at, 36), P.ring(ps.r + 0.08, ps.at, 36)], z0: Z.deep, z1: zb, bevel: 0.05 }); add('blast', pb.top); add('bright', pb.edge);
  jewel(pj.at, pj.r, zb - 0.02); setScrew({ at: ps.at, deg: 60 }, ps.r, ps.r + 0.08, zb, 'edge');
}

export async function buildMovement({ F, D, frozen = false, report }) {
  const group = new THREE.Group(), mv = new THREE.Group(), turn = { value: 0 };
  group.name = 'movement'; mv.name = 'A1'; group.add(mv);
  mv.rotation.y = Math.PI; mv.position.z = D.moveBottom; mv.scale.set(D.moveR / P.R0, D.moveR / P.R0, D.moveT / T);

  const A = bridgeGrey(F.bridgeAO), under = { rotor: turn };          // what the rotor passes over takes its shade
  const fan = (name, o = {}) => fanned(A, P.BRIDGE_FAN, name, { sweep: 4.6, ...under, ...o });
  const mat = {
    // the dark bridges and plates
    bridges: fan('bridges'), bed: fan('bed', { dim: 0.7 }), sunk: blasted(A, 'sunk', { tone: 0.8, ...under }), ground: blasted(A, 'ground', { tone: 0.8, ...under }), pit: blasted(A, 'pit', { dim: 0.55, ...under }),
    edge2: plain(A, 'edge2', { soft: 0.5, dim: 0.8, ...under }), drum: F.bridge, edge: plain(F.bridgeEdge, 'edge', under), slopes: plain(F.bridgeEdge, 'slopes', under),
    // steel, gilt, blue and stones that stand still
    steel: turned(F.fine, 'steel', under), barrel: turned(F.fine, 'barrel', { dim: 0.45, ...under }), bright: plain(F.fine, 'bright', under), blast: blasted(F.fine, 'blast', { tone: 0.75, rough: 2, soft: 0, ...under }),
    index: plain(F.bridgeEdge, 'index', { dim: 0.6 }), gilt: turned(F.gilt, 'gilt', under), giltEdge: plain(F.gilt, 'giltEdge', under), gear: turned(F.gilt, 'gear', { dim: 0.5, ...under }), gearEdge: plain(F.gilt, 'gearEdge', { dim: 0.4, ...under }),
    blue: plain(F.screwBlue, 'blue', under), jewel: plain(F.jewel, 'jewel', { dim: 0.6, ...under }), dark: F.dark,
    // the balance, in its own frame
    rim: blasted(F.gilt, 'rim', { rough: 1.6, soft: 0, dim: 0.7 }), rimEdge: F.gilt, arm: turned(F.gilt, 'arm'), staff: F.fine,
    // the rotor
    fin: fanned(A, P.ROTOR_FAN, 'fins', { sweep: 8, depth: 0.08, ground: 1.25, matt: 1.1 }), floor: blasted(A, 'floor', { tone: 1.1 }), ring: blasted(A, 'ring', { tone: 1.7 }), wall: plain(A, 'wall', { soft: 0.5 }),
    slope: turned(A, 'slope', { rough: 0.85, tone: 0.1, depth: 0.015, soft: 0.2 }), race: turned(A, 'race', { rough: 0.8, soft: 0.2 }),
    disc: turned(F.fine, 'steel'), polish: F.fine, bevel: F.bridgeEdge, screws: F.screwBlue,
  };
  const CASTS = /bridges|fin|ring|wall|slope|steel|index|gilt|floor|disc|rim/;
  /** Meshes by material: parts added under names that share one are drawn together. */
  const gather = (into, build) => {
    const bags = new Map();
    build((key, ...gs) => { const m = mat[key]; if (!m) throw new Error(`no finish called ${key}`); if (!bags.has(m)) bags.set(m, { key, list: [] }); bags.get(m).list.push(...gs.map(loose)); });
    for (const [m, { key, list }] of bags) { const o = new THREE.Mesh(merge(list), m); o.name = `movement ${key}`; o.receiveShadow = true; o.castShadow = CASTS.test(key); into.add(o); }
    return into;
  };
  const still = gather(new THREE.Group(), buildStill), rotor = gather(new THREE.Group(), buildRotor);
  still.name = 'plates and bridges'; rotor.name = 'rotor';

  // the balance: gilt rim and two arms that widen outward, on its staff; its spring breathes between it and the stud
  const N = P.BALANCE, balance = gather(new THREE.Group(), (add) => {
    const zt = Z.balance, half = [[0.5, 0.26], [1.6, 0.24], [2.6, 0.33], [3.3, 0.46], [N.rin + 0.05, 0.72]];
    const arm = (a) => [...half.map(([x, y]) => [x, -y]), ...half.slice().reverse()].map(([x, y]) => P.polar(Math.hypot(x, y), Math.atan2(y, x) / DEG + a));
    add('rim', lathe([0, 0], [[[N.rin + 0.03, zt], [N.r - 0.03, zt]]], 140));
    add('rimEdge', lathe([0, 0], [[[N.r - 0.03, zt], [N.r, zt - 0.03], [N.r, zt - 0.36]], [[N.rin, zt - 0.36], [N.rin, zt - 0.03], [N.rin + 0.03, zt]]], 140));
    for (const a of [N.arm, N.arm + 180]) { const b = plate(arm(a), { z0: zt - 0.3, z1: zt - 0.16, bevel: 0.025 }); add('arm', b.top); add('rimEdge', b.edge); }
    add('arm', lathe([0, 0], [[[0, zt - 0.14], [0.58, zt - 0.14]]], 40)); add('rimEdge', lathe([0, 0], [[[0.58, zt - 0.14], [0.6, zt - 0.17], [0.6, zt - 0.32]]], 40));
    add('staff', lathe([0, 0], [[[0.02, Z.spring + 0.14], [0.3, Z.spring + 0.14], [0.34, Z.spring + 0.1], [0.34, zt - 0.2]]], 32));
  });
  const spring = hairspring({ r0: 0.36, r1: 2.55, turns: 11.35, width: 0.028, height: 0.12, z: Z.spring, segs: 44, color: 0xb4b6ba });   // grey in both photographs
  balance.name = 'balance'; balance.position.set(B[0], B[1], 0); spring.position.set(B[0], B[1], 0);
  mv.add(still, balance, spring, rotor);

  // ---- checks: inside the movement's own room, clear of the back's glass
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group), warn = (text) => report.warnings.push(`movement: ${text}`);
  if (box.min.z < D.moveBottom - 1e-3) warn(`stands ${(D.moveBottom - box.min.z).toFixed(3)} mm out towards the back's glass`);
  if (box.max.z > D.moveTop + 1e-3) warn(`stands ${(box.max.z - D.moveTop).toFixed(3)} mm into the dial`);
  if (Math.max(box.max.x, -box.min.x, box.max.y, -box.min.y) > D.moveR + 1e-3) warn('is wider than D.moveR');

  // ---- the motion. The rotor rests where the maker's picture has it; when the watch is turned it lags a little and settles
  // back, never far enough to cover the balance. The balance swings about 270 degrees either way, four times a second.
  let speed = 0, angle = 0, before = null, back = false;
  const SWING = 0.16, look = new THREE.Vector3();                      // the most it leaves its rest, radians
  const hold = holdRotor(rotor, { clear: 329, kick: (v) => { speed += Math.sign(v) * 0.5; } });
  const tick = (date, dt, camera) => {
    if (frozen || hold.held) { angle = rotor.rotation.z = turn.value = hold.at(0, dt); speed = 0; before = null; back = true; }
    if (frozen) return;
    const b = beat(date, 4).swing * 4.7;
    balance.rotation.z = b; spring.userData.wind(b);
    if (camera && !hold.held) {
      camera.getWorldDirection(look); const az = Math.atan2(look.x, look.z), h = Math.min(dt, 0.05);
      if (before !== null) speed += Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(az - before), Math.cos(az - before)) * 1.4)) * Math.hypot(look.x, look.z);
      before = az; speed += (-9 * angle - 1.1 * speed) * h; angle += speed * h;
      // let go far from its rest, it comes back the short way round before it is held to its little swing
      angle -= TAU * Math.round(angle / TAU);
      if (Math.abs(angle) > SWING) { if (back) speed -= 4 * speed * h; else { angle = Math.sign(angle) * SWING; speed *= -0.2; } } else back = false;
      rotor.rotation.z = turn.value = hold.at(angle);
    }
  };
  return { group, tick };
}
