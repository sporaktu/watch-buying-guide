// Horage's K2 as the sapphire back shows it: the ribbed main bridge with its gilt lettering, the two grid bridges (brushed ribs round
// blasted squares), the gilt train in its two openings, the free-sprung balance under its cock, and the gold micro-rotor in its well.
//
// Where everything lies: movement-data.js, traced on the maker's plan; how it is finished: photographs of real watches (Fratello
// no. 10, Time+Tide, A Blog to Watch nos. 7 and 14), which win where the maker's drawing differs. Built facing +Z in a group turned
// half a turn about Y, so x is right and y up as the back shows it (12 up, crown on the left).
// Heights: measured on Horage's slanted picture of the bare K2 (NOTES.md, "The movement's heights"), its camera solved from fifteen jewels and
// screws of the plan [R]; what no picture shows is an estimate [E] that keeps the order of the wheels, inside D.movementZ and D.movementT.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge, lathe, insetPoly as insetOf } from '../../kit/geo.js';
import { makeFinishes, plate, jewel, screw, hairspring, beat, rotorSwing, gearOutline, ringPts, crossings } from '../../kit/finishes.js';
import { movementShade } from '../../kit/movement-shade.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { wordmark } from './logo.js';
import { word, ringWord, grooves } from './strokes.js';
import * as P from './movement-data.js';
import { loose, move, circle, face, rim, bridge, turned, tongue, gear, ribbed, blast, rotorParts, balanceWheel } from './movement-parts.js';

// heights toward the glass (the world's z is the negative of these)
const Z = {
  roof: 0.85,                                  // nothing stands over this: the sapphire's inner face is at 1.0
  face: -D.movementZ, grid: -D.movementZ - 0.02, pocket: 0.1, corner: -D.movementZ - 0.2, ledge: 0.12,   // [R] the grid is level with the ribs
  head: 0.17, under: -0.9,                     // [R] how far the screws' heads lie down their holes; [E] the bridges' undersides, but over a wheel
  rotor: [-1.3, 0.7], plate: -0.9,           // [R] the rotor's weight is two millimetres deep; [E] its plate passes over the toothed wheel
  drive: [-1.49, -1.02], well: -1.5, wheel: [-1.62, -1.39], pocket2: -1.72,   // [R] the toothed wheel, the well's floor; the reversing wheel in its pocket
  second: [0.02, 0.18], third: [-0.5, -0.36], fourth: [0.04, 0.17], barrel: [-0.75, -0.3], escape: [-1.1, -0.98], fork: [-0.95, -0.81],   // second [R]
  balance: [-0.6, -0.22], spring: -0.13, floor: -1.9, back: -D.movementZ - D.movementT + 0.02,
  holder: 0.18, gate: [-0.86, -0.22],
};
const AMPLITUDE = 4.7;            // the balance's swing either way, radians (270 degrees) [E]
const BEARING_Z = 0.42;            // the face of the rotor's bearing
const PUSH = 20;                  // rad/s, when spin() is called without a speed
const HZ = 3.5;                   // [M]
const GATE = [146 * DEG, 166 * DEG];   // the window in the well's wall [R]
const DEEP_R = 3.62;               // the rotor's weight begins outside the toothed wheel [E]

export async function buildMovement({ M, F, frozen = false, report }) {
  const group = new THREE.Group(), mv = new THREE.Group();
  mv.name = 'calibre K2'; mv.rotation.y = Math.PI; group.add(mv);
  const K = makeFinishes(M);

  // ---- the metals. Black gold plating (Horage's words), a neutral anthracite in four tones: ribbed bridge, brushed ribs, blasted squares, the well. Toned
  // against the case's brushed steel as on photographs of real watches (NOTES.md); the maker's product pages show it paler, but those are renders
  const own = (m, color, roughness) => { const c = m.clone(); c.color.setHex(color); if (roughness != null) c.roughness = roughness; return c; };
  const metal = (color, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...o });
  const mat = {
    ribs: ribbed({ color: 0x666667, x0: P.STRIPE.x, w: P.STRIPE.w }),
    grid: K.brushed({ color: 0x7e7e80, angle: 90 * DEG, fine: 0.045, roughness: 0.34, anisotropy: 0.6, tone: 0.16 }),
    cock: K.brushed({ color: 0x6e6f71, angle: 90 * DEG, fine: 0.05, roughness: 0.36, anisotropy: 0.6, tone: 0.18 }),
    pocket: blast({ color: 0x78787a, grain: 0.05, depth: 0.16, tone: 0.16 }),
    well: K.grain({ color: 0x57585a, centre: P.ROTOR.at, fine: 0.05, roughness: 0.5, anisotropy: 0.35, relief: 0.03, tone: 0.07 }),
    bevel: own(F.polished, 0xabacae, 0.1),
    wall: metal(0x505153, 0.32),
    soft: own(F.polished, 0x868789, 0.24),                  // the small edges round the squares
    screw: metal(0xc6c3bf, 0.36),
    gilt: K.brushed({ color: 0xe8c88f, angle: 30 * DEG, fine: 0.04, roughness: 0.34, anisotropy: 0.4, tone: 0.08, envMapIntensity: 1.1 }),
    balance: metal(0xe8c184, 0.22, { envMapIntensity: 1.1 }),
    cap: K.grain({ color: 0xeaca8d, centre: P.BALANCE.at, fine: 0.035, roughness: 0.28, tone: 0.1 }),
    print: metal(0xecc48a, 0.4, { envMapIntensity: 1.35, vertexColors: true }),
    silicon: metal(0x39424f, 0.25),
    jewel: K.ruby.clone(),
    floor: metal(0x2b2929, 0.6), plate: blast({ color: 0x656261, roughness: 0.46, grain: 0.018, depth: 0.05, tone: 0.03 }),
    shadow: F.shadow,
  };
  mat.jewel.color.setHex(0x6c2257); mat.jewel.emissive.setHex(COL.jewel); mat.jewel.emissiveIntensity = 0.13; mat.jewel.envMapIntensity = 0.9; mat.jewel.specularIntensity = 1;
  const bag = {}, add = (key, ...gs) => { for (const g of gs) (bag[key] ||= []).push(loose(g, key === 'print' ? ['color'] : [])); };

  // ---- small parts let into a face at height z; each returns the opening it needs
  const setJewel = (j, z) => {
    const R = j.r + 0.05, big = j.r > 0.6, g = jewel(j.at, j.r, z - 0.05, { segs: big ? 56 : 28 });
    add('jewel', g.stone); add('screw', g.pivot); add('shadow', turned(j.at, [[j.r * 0.95, z - 0.2], [R + 0.01, z - 0.19]], 32));
    return { loop: circle(j.at, R, big ? 64 : 36), b: 0.03, deep: 0.25 };
  };
  const setScrew = (s, z) => {
    const R = s.r ?? P.SCREW_R, sink = s.sink ?? P.SINK_R, g = screw(s.at, R, z - Z.head - 0.33, z - Z.head, s.deg, { slot: 0.11, bevel: 0.05 });
    add('screw', g.head); add('shadow', g.slot, turned(s.at, [[R * 0.95, z - Z.head - 0.24], [sink + 0.01, z - Z.head - 0.23]], 40));
    return { loop: circle(s.at, sink, 48), b: 0.045, deep: Z.head + 0.27 };
  };
  const setPin = (p, z) => {
    add('screw', turned(p.at, [[0, z + 0.03], [p.r * 0.5, z + 0.015], [p.r * 0.8, z - 0.04], [p.r * 0.86, z - 0.25]], 20));
    add('shadow', turned(p.at, [[0, z - 0.22], [p.r * 1.3, z - 0.21]], 20));
    return { loop: circle(p.at, p.r * 1.25, 24), b: 0.02, deep: 0.25 };
  };
  // a bridge's walls go down to `Z.under`, but stop over whatever wheel it passes over
  const G = P.WHEELS, OVER = [[G.second, Z.second], [G.third, Z.third], [G.fourth, Z.fourth], [P.BARREL, Z.barrel], [P.BALANCE, Z.balance], [{ at: P.BALANCE.at, r: P.BALANCE.spring[1] }, [0, Z.spring + 0.05]]];
  // round the rotor's well they go down to its floor, but for the window the barrel's teeth show in
  const Q = P.ROTOR.at, B = P.BALANCE.at, inGate = (x, y) => { const t = Math.atan2(y - Q[1], x - Q[0]); return t > GATE[0] && t < GATE[1]; };
  const atWell = (x, y) => Math.hypot(x - Q[0], y - Q[1]) < 7.7 && Math.hypot(x - B[0], y - B[1]) > P.BALANCE.r + 0.3;
  const under = ([x, y]) => atWell(x, y) ? (inGate(x, y) ? Z.gate[1] : Z.well) : OVER.reduce((z, [w, [, top]]) => (Math.hypot(x - w.at[0], y - w.at[1]) < w.r + 0.1 ? Math.max(z, top + 0.06) : z), Z.under);
  const addBridge = (key, b) => { add(key, b.top); add('bevel', ...b.edges); add('wall', ...b.walls); };
  const edged = (loop, z0, z1, b, inside) => { add('wall', rim(loop, z0, z1, b, inside, 'wall')); add('bevel', rim(loop, z0, z1, b, inside, 'bevel')); };

  // ---- the ribbed main bridge
  const zf = Z.face, main = [{ loop: P.WINDOW, b: 0.09 }, ...P.JEWELS.main.map(j => setJewel(j, zf)), ...P.SCREWS.main.map(s => setScrew(s, zf)), ...P.PINS.map(p => setPin(p, zf))];
  {
    const h = P.DARKHOLE, p = P.POST;
    main.push({ loop: circle(h.at, h.r, 24), b: 0.02, deep: 0.25 }, { loop: P.SLOT, b: 0.03, deep: 0.3 }, { loop: circle(p.at, p.r * 1.18, 32), b: 0.03, deep: 0.25 });
    add('shadow', turned(h.at, [[0, zf - 0.22], [h.r + 0.01, zf - 0.21]], 20), face(P.SLOT, [], zf - 0.27), turned(p.at, [[0, zf - 0.22], [p.r * 1.2, zf - 0.21]], 28));
    add('screw', turned(p.at, [[p.r * 0.35, zf - 0.08], [p.r * 0.45, zf + 0.02], [p.r * 0.8, zf + 0.02], [p.r * 0.95, zf - 0.05], [p.r * 0.95, zf - 0.25]], 28));
    add('screw', turned([-13.32, 2.82], [[0, zf - 0.05], [0.12, zf - 0.07], [0.2, zf - 0.14], [0.2, zf - 0.27]], 20));   // the lever's pin in its slot
  }
  addBridge('ribs', bridge(P.MAIN, main, under, zf, 0.09));

  // ---- the grid bridges: the ribs are what is left standing between the sunk squares
  const zg = Z.grid;
  for (const [name, line, windows] of [['train', P.TRAIN, [P.LENS]], ['auto', P.AUTO, []]]) {
    const cells = P.pockets(line, windows, P.PLAIN[name]);
    const holes = [...windows.map(loop => ({ loop, b: 0.08 })), ...P.JEWELS[name].map(j => setJewel(j, zg)), ...P.SCREWS[name].map(s => setScrew(s, zg))];
    add('grid', face(line.length ? insetOf(line, 0.08) : line, [...holes.map(h => insetOf(h.loop, -h.b)), ...cells.map(c => insetOf(c, -0.025))].map(l => l.slice().reverse()), zg));
    edged(line, under, zg, 0.08); for (const h of holes) edged(h.loop, h.deep == null ? under : zg - h.deep, zg, h.b, true);
    add('soft', ...cells.map(c => rim(c, zg - Z.pocket - 0.01, zg, 0.025, true)));
    // one blasted sheet under all the squares, open where the bridge is
    add('pocket', face(insetOf(line, 0.1), holes.map(h => insetOf(h.loop, -0.06).slice().reverse()), zg - Z.pocket));
  }
  addBridge('cock', bridge(P.LEDGES[1], [...P.SCREWS.corner.map(s => setScrew(s, Z.corner)), ...P.JEWELS.corner.map(j => setJewel(j, Z.corner))], Z.under, Z.corner, 0.03));
  addBridge('cock', bridge(P.LEDGES[0], [], Z.floor, Z.ledge, 0.05));
  addBridge('cock', bridge(P.COCK, [{ loop: P.COCKWIN, b: 0.08 }, ...P.SCREWS.cock.map(s => setScrew(s, zg))], under, zg, 0.08));

  // ---- the seams: dark, with a bright strip of the bridge under them where the photographs show one
  const strip = (a, b, w, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; return plate([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], { z0: z - 0.3, z1: z, bevel: 0.04 }); };
  const seam = (l) => add('shadow', face(l, [], Z.under + 0.02));
  seam([[-1.6, 14.6], [-0.7, 14.6], [4.3, 8.45], [3.5, 8.3]]); seam([[-11.4, -5.1], [-11.4, -5.9], [-6.6, -5.9], [-6.6, -5.1]]); seam([[-4.2, -0.4], [-3.6, -0.6], [0.2, 2.6], [-0.2, 3.1]]);
  for (const s of [strip([-0.75, 14.05], [1.95, 10.8], 0.09, 0.25), strip([2.2, 10.5], [3.75, 8.62], 0.09, 0.25), strip([-10.9, -5.49], [-8.9, -5.49], 0.1, 0.2)]) add('bevel', s.top, s.edge);

  // ---- the clamps that hold the movement in the case, and the two deep holes
  for (const c of P.CLAMPS) {
    const far = 14.9 - Math.hypot(...c.at), tab = plate(tongue(c.at, 1.02, c.deg, far), { z0: -0.35, z1: 0.08, bevel: 0.07 }), s = screw(c.at, 0.8, 0, 0.4, c.slot, { slot: 0.1, bevel: 0.08 });
    add('screw', tab.top, s.head); add('bevel', tab.edge); add('shadow', s.slot, face(tongue(c.at, 1.7, c.deg, far), [], -0.6));
  }
  for (const h of P.DEEP) {
    const far = 14.8 - Math.hypot(...h.at), s = screw(h.at, 0.55, -0.6, -0.25, h.slot, { slot: 0.14 });
    add('screw', s.head); add('shadow', s.slot, face(tongue(h.at, h.r + 0.12, h.deg, far), [], -0.5));
  }

  // ---- the well, its wall, the main plate, and the ring that closes the case
  {
    const pit = circle([6.55, -4.3], 0.3, 28), V = P.REVERSER, b = bridge(P.WELL, [{ loop: pit, b: 0.04 }, { loop: circle(V.at, V.r + 0.16, 72), b: 0.05, deep: Z.well - Z.pocket2 }], Z.floor, Z.well, 0.04);
    add('well', b.top); add('soft', ...b.edges); add('floor', ...b.walls);
    // what the rotor leaves when it is taken off: two turned steps in the well's floor and, on a post in the middle, the bearing's still part with the one screw
    // that holds it, which does not turn with the rotor (no picture of a K2 without its rotor was found: the steps and the post are estimates)
    const zh = BEARING_Z, hold = screw(Q, 0.72, zh - 0.3, zh + 0.12, 25, { slot: 0.1, bevel: 0.05 });
    add('soft', turned(Q, [[P.DRIVE.r + 0.1, Z.well + 0.03], [P.DRIVE.r + 0.14, Z.well + 0.03], [P.DRIVE.r + 0.17, Z.well]], 120), turned(Q, [[2.05, Z.well + 0.03], [2.09, Z.well + 0.03], [2.12, Z.well]], 90));
    add('wall', turned(Q, [[0.97, zh - 0.02], [0.97, Z.well + 0.2], [1.3, Z.well + 0.2], [1.34, Z.well + 0.16], [1.34, Z.well]], 72));
    add('bevel', turned(Q, [[0.74, zh - 0.2], [0.78, zh + 0.05], [0.94, zh + 0.05], [0.98, zh]], 72)); add('screw', hold.head); add('shadow', hold.slot);
    add('floor', turned(V.at, [[0, Z.pocket2], [V.r + 0.17, Z.pocket2]], 60));
    const ring = (z0, z1, a, b) => add('wall', move(loose(lathe([[[7.42, z1], [7.42, z0]]], { segs: Math.ceil((b - a) * 24), phi0: a, phiLen: b - a })), Q[0], Q[1]));
    ring(Z.well - 0.05, 0.3, -90 * DEG, GATE[0]); ring(Z.well - 0.05, 0.3, GATE[1], 237 * DEG); ring(Z.well - 0.05, Z.gate[0], ...GATE);
    add('plate', turned([0, 0], [[0, Z.floor], [14.72, Z.floor]], 120));
    add('floor', loose(lathe([[[14.72, Z.holder], [14.72, Z.floor]]], { segs: 160 })));
    add('floor', turned([0, 0], [[D.movementR, Z.floor], [D.movementR, Z.back]], 120), face(ringPts(D.movementR, 90), [], Z.back).rotateX(Math.PI).translate(0, 0, 2 * Z.back));
    add('holder', turned([0, 0], [[14.72, Z.holder], [15.02, Z.holder]], 160), turned([0, 0], [[15.08, Z.holder - 0.1], [D.caseHoleR + 0.1, Z.holder - 0.1], [D.caseHoleR + 0.1, Z.holder - 1.2]], 160));
    add('shadow', turned([0, 0], [[15.0, Z.holder - 0.16], [15.1, Z.holder - 0.16]], 160));
    mat.holder = metal(0x4a4747, 0.42);
  }

  // ---- the lettering: gilt, cut with a round tool, but for the blocks of HORAGE, which are laid on
  {
    const W = P.WORDS, at = (lines, c) => lines.map(l => l.map(([x, y]) => [x + c[0], y + c[1]]));
    for (const b of wordmark(W.horage.cap)) { const g = loose(face(b.map(([x, y]) => [x + W.horage.at[0], y + W.horage.at[1]]), [], zf + 0.022)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); add('print', g); }
    const o = { steep: 14, floor: 0.94 };
    add('print', grooves(at(word(W.calibre.text, W.calibre.cap, { width: W.calibre.width }), [W.calibre.at[0], W.calibre.at[1] - W.calibre.cap / 2]), 0.082, zf + 0.022, o));
    add('print', grooves(at(ringWord(W.jewels.text, W.jewels.cap, W.jewels.r + W.jewels.cap / 2, W.jewels.from, W.jewels.to), W.jewels.at), 0.08, zf + 0.022, o));
    add('print', grooves(at(ringWord(W.number.text, W.number.cap, W.number.r, W.number.from, W.number.to, { inward: true }), Q), 0.11, Z.well + 0.022, o));
  }

  // ---- the cap over the balance: steel stud carrier, gold ring, the shock spring and its ruby
  {
    const zc = zg + 0.03, holes = [circle([3.0, -11.42], 0.13, 16), circle([3.5, -11.25], 0.13, 16)], c = plate(P.CARRIER, { holes, z0: zg - 0.15, z1: zc, bevel: 0.05 });
    add('screw', c.top); add('bevel', c.edge);
    const cap = plate(circle(B, 1.62, 72), { holes: [circle(B, 0.86, 48)], z0: zc - 0.05, z1: zc + 0.13, bevel: 0.06 }); add('cap', cap.top, cap.edge);
    add('cap', turned(B, [[0.72, zc + 0.04], [0.88, zc + 0.05]], 48)); add('wall', turned(B, [[0, zc + 0.012], [0.62, zc + 0.012], [0.74, zc + 0.035]], 40));
    const lyre = []; for (let i = 0; i < 72; i++) { const a = TAU * i / 72, r = 0.47 + 0.2 * Math.max(0, Math.cos(3 * a + 0.5)) ** 2; lyre.push([B[0] + r * Math.cos(a), B[1] + r * Math.sin(a)]); }
    const l = plate(lyre, { holes: [lyre.map(([x, y]) => [B[0] + (x - B[0]) * 0.74, B[1] + (y - B[1]) * 0.74])], z0: zc + 0.02, z1: zc + 0.09, bevel: 0.02 }); add('cap', l.top, l.edge);
    add('jewel', turned(B, [[0, zc + 0.075], [0.2, zc + 0.068], [0.36, zc + 0.045], [0.44, zc + 0.015]], 28));
  }

  { const s = P.BALANCE.stud, r = P.BALANCE.spring[1]; add('screw', turned([B[0] + (r + 0.02) * Math.cos(s), B[1] + (r + 0.02) * Math.sin(s)], [[0, zg - 0.08], [0.13, zg - 0.08], [0.13, Z.spring - 0.05]], 20)); }   // the stud

  // ---- what stands still deep down: the barrel, the lever's bridge with its stone, the reversing wheel's stud
  const giltOf = (w, z, depth = 0.24) => gear({ ...w, depth }, ...z);
  add('barrel', move(giltOf({ ...P.BARREL, rim: 1 }, Z.barrel, 0.28), ...P.BARREL.at));
  mat.barrel = K.grain({ color: 0xb9b7b5, centre: P.BARREL.at, fine: 0.05, roughness: 0.36, tone: 0.1 });
  { const f = plate(P.FORK.loop, { z0: Z.fork[0], z1: Z.fork[1], bevel: 0.04 }), j = jewel(P.FORK.at, 0.3, Z.fork[1] + 0.03); add('screw', f.top, j.pivot); add('bevel', f.edge); add('jewel', j.stone); }
  const still = new THREE.Group(); still.name = 'movement-still'; mv.add(still);
  const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list), m); o.name = name; return o; };
  for (const [k, list] of Object.entries(bag)) still.add(mesh(list, mat[k], `movement-${k}`));

  // ---- the wheels that turn, each a mesh about its own middle
  const turning = (name, at, list, m) => { const o = mesh(list, m, name); o.position.set(at[0], at[1], 0); mv.add(o); return o; };
  const arbor = (r, z0, z1) => turned([0, 0], [[0, z1], [r, z1], [r, z0]], 20);
  const wheels = {
    second: turning('gilt second wheel', G.second.at, [giltOf(G.second, Z.second, 0.26), arbor(0.3, Z.second[0], Z.second[1] + 0.2)], mat.gilt),
    third: turning('gilt third wheel', G.third.at, [giltOf(G.third, Z.third), arbor(0.42, Z.third[0], Z.second[1])], mat.gilt),
    fourth: turning('gilt fourth wheel', G.fourth.at, [giltOf(G.fourth, Z.fourth, 0.17), arbor(0.42, Z.third[0], Z.fourth[1] + 0.05)], mat.gilt),
  };
  {
    const e = G.escape, g = plate(gearOutline(e.r, e.teeth, 0.36, { club: true }), { holes: crossings(0.5, e.r - 0.62, 5, 0.22, { steps: 10 }), z0: Z.escape[0], z1: Z.escape[1], bevel: 0, holeBevel: 0.02 });
    wheels.escape = turning('escape wheel', e.at, [loose(g.top), loose(g.edge)], mat.silicon);
    const v = P.REVERSER;
    wheels.reverser = turning('gilt reversing wheel', v.at, [giltOf({ ...v, rim: 1 }, Z.wheel, 0.2)], mat.gilt);
    still.add(mesh([turned(v.at, [[0.62, Z.wheel[1] + 0.02], [0.66, Z.wheel[1] + 0.03], [1.15, Z.wheel[1] + 0.03], [1.24, Z.wheel[1] + 0.01], [1.24, Z.wheel[0]]], 56), turned(v.at, [[0, Z.wheel[1] + 0.03], [0.42, Z.wheel[1] + 0.03], [0.5, Z.wheel[1] + 0.015], [0.5, Z.wheel[0]]], 40), turned(v.at, [[1.3, Z.wheel[1] + 0.02], [1.4, Z.wheel[1] + 0.02], [1.42, Z.wheel[1] - 0.02]], 56)], mat.bevel, 'reversing wheel hub'));
  }
  const balance = turning('balance', B, [balanceWheel(P.BALANCE, ...Z.balance)], mat.balance);
  const spring = hairspring({ r0: P.BALANCE.spring[0], r1: P.BALANCE.spring[1], turns: 12, width: 0.04, height: 0.1, z: Z.spring, color: 0x2c3244 });
  spring.position.set(B[0], B[1], 0); spring.rotation.z = P.BALANCE.stud; mv.add(spring);   // its fixed end at the stud

  // ---- the rotor; and the toothed wheel with the bearing's outer half, which turn with it but are a part of their own: the rotor is held on that wheel at two
  // bores, as photographs of its sister calibre show (the Formex FX01), so the wheel stays, with two holes in it, when the rotor is taken off
  const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.set(Q[0], Q[1], 0); mv.add(rotor);
  const drive = new THREE.Group(); drive.name = 'toothed wheel and bearing'; drive.position.copy(rotor.position); mv.add(drive); wheels.drive = drive;
  {
    const R = P.ROTOR, [r0, r1] = Z.rotor, parts = rotorParts(R, r0, Z.plate, DEEP_R, r1), o = [0, 0], zh = BEARING_Z;
    const gold = K.brushed({ color: 0xf0d9b0, angle: 8 * DEG, fine: 0.05, roughness: 0.32, anisotropy: 0.55, tone: 0.1, relief: 0.05, envMapIntensity: 1.2 });
    const deep = metal(0xb99e74, 0.58), shine = own(F.polished, 0xf0d29a, 0.13);
    rotor.add(mesh(parts.top, gold, 'rotor-gold'), mesh(parts.edge, shine, 'rotor-edges'), mesh(parts.wall, metal(0xdcb67a, 0.38), 'rotor-wall'), mesh([...parts.floor, ...parts.frost].map(g => loose(g)), deep, 'rotor-floor'));
    const bright = [turned(o, [[1.02, zh - 0.2], [1.05, zh - 0.02], [1.1, zh + 0.03], [1.36, zh + 0.03], [1.42, zh - 0.03], [1.42, Z.drive[1]]], 80)], dull = [], dark = [], clip = [];
    for (let k = 0; k < 12; k++) bright.push(turned([1.0 * Math.cos(k * TAU / 12), 1.0 * Math.sin(k * TAU / 12)], [[0, zh + 0.045], [0.035, zh + 0.03], [0.05, zh - 0.02]], 10));
    for (let k = 0; k < 4; k++) { const a = (k * 90 + 45) * DEG, l = [[1.24, -0.2], [1.45, -0.2], [1.45, 0.2], [1.24, 0.2]].map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); clip.push(face(l, [], zh + 0.04)); }
    // what holds the rotor: at the foot of each bore a round stepped pin, without a slot (Horage's two pictures and Fratello's close one)
    for (const c of R.screws) { dull.push(turned(c, [[0, 0.2], [0.2, 0.2], [0.25, 0.17], [0.25, 0.08], [0.37, 0.08], [0.41, 0.04], [0.41, -0.06]], 36)); dark.push(turned(c, [[0.4, -0.05], [R.screwR + 0.02, -0.05]], 36)); }
    const top = Z.drive[1], wheel = [gear({ ...P.DRIVE, depth: 0.22, rim: 1 }, ...Z.drive)], holes = [];
    for (const c of R.screws) { wheel.push(turned(c, [[0.3, top + 0.005], [0.33, top + 0.02], [0.43, top + 0.02], [0.46, top]], 32)); holes.push(face(circle(c, 0.31, 28), [], top + 0.006)); }
    const turnedSteel = K.grain({ color: 0xc4c2bf, fine: 0.04, roughness: 0.3, tone: 0.1 });
    drive.add(mesh(bright.map(g => loose(g)), mat.bevel, 'bearing-balls-and-race'), mesh(wheel.map(g => loose(g)), turnedSteel, 'toothed-wheel-steel'), mesh([...clip, ...holes].map(g => loose(g)), F.shadow, 'bearing-dark'));
    rotor.add(mesh(dull.map(g => loose(g)), own(F.polished, 0xb4b5b7, 0.34), 'rotor-pins-steel'), mesh(dark.map(g => loose(g)), F.shadow, 'rotor-dark'));
  }

  // ---- the shade: under and beside the rotor, down the bridges' walls, in the wells, along the foot of the case back's wall
  const shade = movementShade({ frame: mv, still: [...still.children, ...Object.values(wheels).flatMap(w => (w.isMesh ? [w] : w.children))], rotor, wall: { r: D.bevelR0, h: -D.backZ - 0.68 }, floor: Z.floor });
  mv.traverse(o => { if (o.isMesh && o.material !== F.shadow) o.material = shade.on(o.material, { as: o.name === 'rotor-wall' ? 'side' : '' }); });

  // ---- the checks
  const warn = (t) => report && report.warnings && report.warnings.push(`movement: ${t}`);
  mv.updateMatrixWorld(true);
  const all = []; mv.traverse(m => { if (m.isMesh) all.push(m); });
  const back = new THREE.Matrix4().copy(mv.matrixWorld).invert(), v = new THREE.Vector3();
  let tris = 0, hi = -9, lo = 9, far = 0, bad = 0, way = -9, inner = -9, wheelTop = -9, weights = -9, coilTop = -9;
  for (const m of all) {
    const p = m.geometry.attributes.position, k = new THREE.Matrix4().multiplyMatrices(back, m.matrixWorld), fixed = m.parent === still; tris += p.count / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(k); if (!Number.isFinite(v.x + v.y + v.z)) { bad++; continue; }
      hi = Math.max(hi, v.z); lo = Math.min(lo, v.z); far = Math.max(far, Math.hypot(v.x, v.y));
      const q = Math.hypot(v.x - Q[0], v.y - Q[1]); if (m.parent !== rotor && m.parent !== drive && q < P.ROTOR.r + 0.05 && q > 1.45) { if (q > DEEP_R - 0.05) way = Math.max(way, v.z); else inner = Math.max(inner, v.z); }
      if (m === balance) { weights = Math.max(weights, v.z); if (Math.hypot(v.x - B[0], v.y - B[1]) < P.BALANCE.spring[1] + 0.2) wheelTop = Math.max(wheelTop, v.z); } if (m === spring) coilTop = Math.max(coilTop, v.z);
    }
  }
  if (bad) warn(`${bad} points are not numbers`);
  if (hi > Z.roof) warn(`stands ${hi.toFixed(3)} high, over ${Z.roof}`);
  if (-lo > D.dialUnderZ - 0.1) warn(`reaches z ${(-lo).toFixed(2)}, into the dial's room`);
  if (way > Z.rotor[0] - 0.02) warn(`a part ${way.toFixed(3)} high is in the rotor's way at ${Z.rotor[0]}`);
  if (inner > Z.plate - 0.02) warn(`a part ${inner.toFixed(3)} high is in the way of the rotor's plate at ${Z.plate}`);
  if (wheelTop > Z.spring - 0.01) warn('the balance touches its spring');
  if (weights > Z.fourth[0] - 0.05) warn('the balance touches the fourth wheel');
  if (coilTop > Z.fourth[0] - 0.02) warn('the spring touches the fourth wheel');
  if (report) report.movement = { triangles: Math.round(tris), meshes: all.length, highest: +hi.toFixed(3), deepest: +lo.toFixed(3), radius: +far.toFixed(2), underRotor: +way.toFixed(3) };

  // ---- the motion. The balance, the escape wheel and the train keep the clock's time; the rotor hangs, and swings when pushed.
  // The fourth wheel goes round once a minute (420 beats); the escape wheel lets half a tooth by a beat. The slower wheels' rates are [E].
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: P.ROTOR.rest, pull: 30, drag: 1.6, rotor, clear: 79, bare: [] });
  const slow = (date, period) => TAU * (date.getTime() % period) / period;
  const tick = (date, dt, camera) => {
    const b = beat(date, HZ), s = AMPLITUDE * b.swing;
    balance.rotation.z = s; spring.userData.wind(s);
    wheels.escape.rotation.z = -TAU * (b.beats % (2 * G.escape.teeth) + b.step) / (2 * G.escape.teeth);
    wheels.fourth.rotation.z = TAU * (b.beats % 420 + b.step) / 420;
    wheels.third.rotation.z = -slow(date, 450e3);
    wheels.second.rotation.z = slow(date, 3600e3);
    const a = hang.step(dt, camera, mv, frozen);
    rotor.rotation.z = drive.rotation.z = a; shade.update(); wheels.reverser.rotation.z = -(a - P.ROTOR.rest) * P.DRIVE.r / P.REVERSER.r;
  };
  const spin = (speed = PUSH) => { if (!frozen) hang.kick(speed); };
  const mats = new Set(all.map(m => m.material)); for (const m of Object.values(F)) mats.delete(m);
  return { group, tick, spin, dispose() { for (const m of mats) m.dispose(); shade.dispose(); }, moving: { rotor, balance, spring, wheels } };
}
