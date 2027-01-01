// Calibre 39-11 as it shows through the sapphire back: three-quarter plate and balance cock with stripes and gilt
// engraving, the swan-neck regulator, the balance with its spring, the plates round the rim a storey lower, and the
// skeletonised rotor whose two gilt letters are the brand's mirrored G. Outlines in movement-shapes.js.
// Built as you look at the back: x to the right, y up (12), z toward you; back's group turns it round. z is minus the
// watch's z. Heights are [E], from how far the parts shift against each other between three pictures taken at a slant;
// the calibre's own height is not published. Under the parts the case ends at z -3.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly, merge } from '../../kit/geo.js';
import { makeFinishes, CALIBRE, plate, wheel, jewel, screw, domed, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { soft } from '../../kit/soft.js';
import * as S from './movement-shapes.js';
import { SERIF } from './movement-glyphs.js';
import { RING } from './back-glyphs.js';
import { WORDMARK, ORIGINAL } from './dial-shapes.js';

const { AT, R, DEG, TAU, ring, arcPts, ribbon } = S;
const Z = {
  floor: -1.9, lowRing: -1.15, rim: -0.7, rimFoot: -1.3, lower: 0.12, plate: 0.4, foot: -0.35, cockFoot: -0.15,
  index: 0.85, indexFoot: 0.62, stud: 0.7, swan: 0.8, stone: 1.0, rotor: 1.5, rotorFoot: 1.15, weightFoot: 0.5,
};

const loose = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(loose));
const both = (p) => [p.top, p.edge];
const disc = (r, z, at = [0, 0], n = 48) => plate(ring(r, at, n), { z0: z - 0.02, z1: z, bevel: 0 }).top;
const pairs = (l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
/** Outlines sorted into bodies and the holes in them, by what lies inside what. */
function bodies(loops) {
  const deep = loops.map((l, i) => loops.filter((o, j) => j !== i && inside(l[0], o)).length);
  return loops.flatMap((l, i) => (deep[i] % 2 ? [] : [{ l, holes: loops.filter((h, j) => deep[j] === deep[i] + 1 && inside(h[0], l)) }]));
}

// --- engraving -------------------------------------------------------------------------------------------------------------
/** Letters spread evenly along a line of points, their feet on it; narrowed when the line is short, as the real ones are. */
function wordAlong({ text, cap, along }) {
  const s = [0]; for (let i = 1; i < along.length; i++) s.push(s[i - 1] + Math.hypot(along[i][0] - along[i - 1][0], along[i][1] - along[i - 1][1]));
  const full = s[s.length - 1] / cap, chars = [...text], air = 0.5 * chars.filter(c => c === ' ').length, letters = chars.reduce((n, c) => n + (c === ' ' ? 0 : SERIF[c][0]), 0);
  const sx = Math.min(1, (full - air) / letters), list = chars.map(ch => [ch, ch === ' ' ? 0.5 : SERIF[ch][0] * sx]);
  const gap = (full - air - letters * sx) / (list.length - 1), out = []; let x = 0;
  for (const [ch, adv] of list) {
    const m = (x + adv / 2) * cap; x += adv + gap;
    if (ch === ' ') continue;
    let i = 0; while (i < s.length - 2 && s[i + 1] < m) i++;
    const l = s[i + 1] - s[i], t = (m - s[i]) / l, d = [(along[i + 1][0] - along[i][0]) / l, (along[i + 1][1] - along[i][1]) / l];
    const p = [along[i][0] + d[0] * l * t, along[i][1] + d[1] * l * t];
    out.push(SERIF[ch][1].map(loop => loop.map(([a, b]) => [p[0] + ((a * sx - adv / 2) * d[0] - b * d[1]) * cap, p[1] + ((a * sx - adv / 2) * d[1] + b * d[0]) * cap])));
  }
  return out;
}
/** A traced word turned by `deg`, sized by `k`, its middle at `at`. */
function stamped(loops, { at, deg, k }) {
  const all = loops.flat(), mid = [0, 1].map(i => (Math.min(...all.map(p => p[i])) + Math.max(...all.map(p => p[i]))) / 2), c = Math.cos(deg * DEG) * k, s = Math.sin(deg * DEG) * k;
  return loops.map(l => l.map(p => { const x = p[0] - mid[0], y = p[1] - mid[1]; return [at[0] + x * c - y * s, at[1] + x * s + y * c]; }));
}
/** One letter with its middle at `at`, its top toward `deg`. */
const letterAt = (font, ch, at, deg, cap) => {
  const [adv, loops] = font[ch], u = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
  return loops.map(l => l.map(([x, y]) => { const a = (x - adv / 2) * cap, b = (y - 0.5) * cap; return [at[0] + a * u[1] + b * u[0], at[1] - a * u[0] + b * u[1]]; }));
};
/**
 * Cut letters: flat shapes a hair above the plate whose rounded edges lean inward, so that they catch the light as the
 * walls of a groove do. As geometry they stay sharp at any distance.
 */
export function engraved(sets, z, lip = 0.035) {
  const floor = [], wall = [];
  for (const loops of sets) for (const { l, holes } of bodies(loops)) {
    const p = plate(l, { holes, z0: 0, z1: lip, bevel: lip, steps: 1 });
    for (const g of both(p)) { g.scale(1, 1, 0.1); g.translate(0, 0, z + 0.002); }
    const n = p.edge.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new THREE.Vector3(-n.getX(i), -n.getY(i), Math.max(0.45, n.getZ(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    const t = p.top.attributes.normal; for (let i = 0; i < t.count; i++) t.setXYZ(i, 0, 0, 1);
    floor.push(p.top); wall.push(p.edge);
  }
  return { floor, wall };
}

// --- dusk --------------------------------------------------------------------------------------------------------------------
// The lamps throw no shadows inside the movement; without these soft dark films under the parts the bridges seem to float.
// Drawn by the processor (willReadFrequently): a graphics card's canvas can come back blank.
function dusk(layers, aniso, half = 13.4, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = soft(c.getContext('2d', { willReadFrequently: true })), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  for (const { shapes, holes = [], blur = 0.4, dark = 0.6 } of layers) {
    x.filter = `blur(${(blur * k).toFixed(1)}px)`; x.fillStyle = `rgba(7,8,11,${dark})`;
    for (const s of shapes) { x.beginPath(); for (const l of [s, ...holes]) { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } x.fill('evenodd'); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
}

/** bright: the watch's own polished steel in a pale room (finish.js); the screw heads mirror that, or half of each goes black.
 *  They are flat, as in the pictures; a domed one keeps a white dot of lamp light at night. */
export function buildMovement({ M, frozen, bright = M.polished }) {
  const group = new THREE.Group(); group.name = 'calibre 39-11';
  const F = makeFinishes(M), aniso = M.maxAniso || 8;
  const add = (g, mat, name, to = group) => { const m = new THREE.Mesh(g, mat); m.name = name; to.add(m); return m; };
  // How much of the lamps' own image the plated parts keep. At the kit's 0.45 the plates went white where they faced the
  // lamp behind the watch (az 150, el -35), and the stripes and the gilt lettering went with them.
  const glare = 0.16;
  const plated = { color: CALIBRE.rhodium, roughness: 0.3, glare };
  const mats = {
    stripes: F.stripes({ ...plated, width: S.STRIPE.width, angle: S.STRIPE.plate * DEG, dish: 0.05 }),
    rim: F.grain({ ...plated, fine: 0.13, centre: AT.snail, roughness: 0.32 }),
    base: F.brushed({ color: 0x9a9da3, angle: 0.6, roughness: 0.42, glare }),
    satin: F.brushed({ color: 0xc6c8cc, angle: 1.1, roughness: 0.32, glare }),
    wheel: F.grain({ color: 0xc4c6cb, centre: AT.winder, roughness: 0.3, glare }),
    polished: M.polished, shadow: F.shadow, gold: F.gold, ruby: F.ruby,
    gilt: F.grain({ color: 0xd9a24e, roughness: 0.28, centre: AT.fourth }),
    cut: new THREE.MeshPhysicalMaterial({ color: 0xb4752f, metalness: 1, roughness: 0.42 }),
    cutWall: new THREE.MeshPhysicalMaterial({ color: 0x8a5520, metalness: 1, roughness: 0.3 }),
    pink: F.ruby.clone(), heads: bright,
  };
  if (bright.envMap) mats.base.envMap = bright.envMap;   // the floor lies in the pale room too: light grey in the maker's picture
  mats.pink.color.set(0x98106e); mats.pink.emissive.set(0x68084e);
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (p, top, edge = 'polished') => { still[top].push(p.top); still[edge].push(p.edge); return p; };
  const level = (g) => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.93) n.setXYZ(i, 0, 0, 1); return g; };
  const fix = (at, r, z0, z1, deg, o) => { const s = screw(at, r, z0, z1, deg, o); still.heads.push(level(s.head)); still.shadow.push(s.slot); };
  const stone = (at, r, z, o, mat = 'ruby') => { const j = jewel(at, r, z, o); still[mat].push(j.stone); if (j.pivot) still.polished.push(j.pivot); if (j.chaton) still.gold.push(j.chaton); };
  const sink = (at, r) => ring(r, at, 40);

  // ---- base plate, and the plates round the rim
  still.base.push(disc(R.inside + 0.15, Z.floor, [0, 0], 96));
  const lowRing = [...arcPts(R.inside, 128, 223), ...arcPts(10.2, 223, 128)];
  put(plate(S.ccw(lowRing), { holes: [S.EIGHT], z0: Z.floor, z1: Z.lowRing, bevel: 0.05 }), 'satin');
  fix([-11.15, 4.6], 0.5, Z.floor, Z.lowRing - 0.1, 60);
  for (const l of [S.RIM_LEFT, S.RIM_LOW, S.RIM_RIGHT]) put(plate(l, { z0: Z.rimFoot, z1: Z.rim, bevel: 0.08 }), 'rim');
  for (const at of S.PINS) { const p = plate(ring(0.3, at, 24), { z0: Z.rim - 0.05, z1: Z.rim + 0.08, bevel: 0.06 }); still.heads.push(p.top, p.edge); still.shadow.push(disc(0.37, Z.rim + 0.006, at, 24)); }
  for (const [at, r, deg] of S.RIM_SCREWS) { still.shadow.push(disc(r + 0.09, Z.rim + 0.006, at, 32)); fix(at, r, Z.rim - 0.05, Z.rim + 0.16, deg); }

  // ---- under the balance: the pad with the maker's stamp
  put(plate(S.ccw([[-2.3, 8.7], [1.3, 9.0], [0.95, 11.4], [-1.0, 13.0], [-3.3, 12.7]]), { z0: Z.floor, z1: -1.55, bevel: 0.06 }), 'satin');
  const six = RING['6'], nine = [six[0], six[1].map(l => l.map(([x, y]) => [six[0] - x, 1 - y]))], up = 22.5;
  for (const [font, ch, at, cap] of [[RING, 'G', [-0.87, 9.86], 0.75], [RING, 'O', [-1.27, 10.8], 0.75], [RING, '3', [-0.02, 10.3], 0.55], [{ 9: nine }, '9', [-0.18, 10.72], 0.55]]) {
    for (const { l, holes } of bodies(letterAt(font, ch, at, up + 180, cap))) put(plate(l, { holes, z0: -1.56, z1: -1.48, bevel: 0.03, steps: 1 }), 'satin');
  }

  // ---- what shows between cock and plate: the pallet bridge, and the barrel and ratchet wheel at the plate's edge
  put(plate(ribbon([[-0.95, 4.72], [-0.1, 4.72], [0.6, 4.95], [1.3, 5.9]], [1.05, 1.15, 0.95, 0.9]), { z0: -1.32, z1: -1.12, bevel: 0.06 }), 'satin');
  stone(AT.pallet, 0.38, -1.09, {}, 'pink');
  const barrel = wheel({ r: R.barrel, teeth: 90, depth: 0.3, spokes: 0, z0: -1.02, z1: -0.78, bevel: 0.03 }), drum = plate(ring(5.2, [0, 0], 90), { z0: -0.8, z1: -0.64, bevel: 0.06 });
  add(join([...both(barrel), ...both(drum)]), F.grain({ color: 0xb9bcc2, roughness: 0.36 }), 'barrel').position.set(...AT.barrel, 0);
  const ratchet = wheel({ r: R.ratchet, teeth: 32, depth: 0.32, spokes: 0, z0: -0.62, z1: -0.4, bevel: 0.05 });
  add(join(both(ratchet)), M.polished, 'ratchet wheel').position.set(...AT.ratchet, 0);

  // ---- the three-quarter plate, in two storeys: its edge screws stand on the lower one
  const lower = [S.WINDER_WELL, sink(AT.hole, 0.85)];
  put(plate(S.PLATE, { holes: lower, z0: Z.foot, z1: Z.lower, bevel: 0.05 }), 'satin');
  const upper = [S.WINDER_WELL, sink(AT.hole, 0.85), sink(AT.ratchet, 1.72), sink(AT.screwB, 1.15), sink(AT.screwF, 0.9), ...AT.jewels.map(p => sink(p, 0.37))];
  put(plate(S.PLATE_UPPER, { holes: upper, z0: Z.lower - 0.02, z1: Z.plate, bevel: 0.11, holeBevel: 0.08 }), 'stripes');
  for (const [k, deg] of [['screwA', 90], ['screwE', -35], ['screwW', 15]]) fix(AT[k], 0.74, Z.lower - 0.02, Z.plate + 0.03, deg);
  fix(AT.screwB, 0.93, Z.lower - 0.02, Z.plate + 0.03, 90); fix(AT.screwF, 0.7, Z.lower - 0.02, Z.plate + 0.02, 60);
  for (const p of AT.jewels) stone(p, 0.34, Z.plate - 0.03, {});   // set straight into the plate, no gilt ring in any picture
  // the hole that shows the click
  still.shadow.push(disc(1.0, Z.foot + 0.02, AT.hole));
  put(plate(ribbon([[-5.6, 2.9], [-5.85, 1.9], [-6.5, 1.1]], [0.5, 0.62, 0.4]), { z0: Z.foot, z1: -0.12, bevel: 0.07 }), 'polished');
  // the ratchet wheel's big screw, with three slots, on its turned washer
  { const [cx, cy] = AT.ratchet, slot = (x, h) => S.ccw([[cx + x - 0.075, cy - h], [cx + x + 0.075, cy - h], [cx + x + 0.075, cy + h], [cx + x - 0.075, cy + h]]);
    const washer = plate(ring(1.6, AT.ratchet, 56), { holes: [ring(1.0, AT.ratchet, 40)], z0: Z.lower - 0.02, z1: Z.lower + 0.16, bevel: 0.2, holeBevel: 0.03 }), head = plate(ring(0.95, AT.ratchet, 48), { holes: [slot(-0.36, 0.7), slot(0, 0.8), slot(0.36, 0.7)], z0: Z.lower, z1: Z.plate + 0.02, bevel: 0.07, holeBevel: 0.015 });
    put(washer, 'polished'); still.polished.push(domed(head.top, AT.ratchet, 0.95, 0.2), head.edge); still.shadow.push(disc(0.95, Z.lower + 0.02, AT.ratchet)); }

  // ---- the automatic's wheel in its well
  still.base.push(disc(3.5, Z.foot + 0.03, AT.winder), disc(1.0, Z.foot + 0.03, AT.pinion, 24));
  still.shadow.push(plate(ring(3.4, AT.winder, 72), { holes: [ring(2.6, AT.winder, 64)], z0: Z.foot, z1: Z.foot + 0.05, bevel: 0 }).top);   // the dark between its teeth
  const turning = (at, name) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; group.add(g); return g; };
  const winder = turning(AT.winder, 'winding wheel');
  { const w = wheel({ r: R.winder, teeth: 56, depth: 0.27, spokes: 0, bore: 0, z0: -0.08, z1: 0.1, bevel: 0.03 }), rings = [[2.35, 0.17], [1.62, 0.26]].map(([r, z]) => plate(ring(r, [0, 0], 72), { z0: 0.08, z1: z, bevel: 0.06 }));
    const flat = F.grain({ color: 0xd6d8dc, roughness: 0.3, glare });
    add(join([w.top, ...rings.map(p => p.top)]), flat, 'winding wheel', winder); add(join([w.edge, ...rings.map(p => p.edge)]), M.polished, 'winding wheel edges', winder); }
  stone(AT.winder, 0.45, Z.plate + 0.03, { chaton: 0.53, segs: 28 });
  const pinion = turning(AT.pinion, 'pinion'); add(join(both(wheel({ r: 0.6, teeth: 12, depth: 0.18, spokes: 0, z0: -0.08, z1: 0.16, bevel: 0.03 }))), M.polished, 'pinion', pinion);

  // ---- the balance cock, and what stands on it
  put(plate(S.COCK, { z0: Z.cockFoot, z1: Z.plate, bevel: 0.12 }), 'stripes');
  fix(AT.screwS, 0.72, Z.rim, Z.plate - 0.05, 75); put(plate(ring(0.82, AT.screwS, 40), { z0: Z.rimFoot, z1: Z.cockFoot, bevel: 0.05 }), 'satin');
  put(plate(S.SWAN, { z0: Z.plate, z1: Z.swan, bevel: 0.1 }), 'polished'); put(plate(S.SWAN_BLOCK, { z0: Z.plate, z1: Z.swan + 0.02, bevel: 0.08 }), 'polished');
  S.SWAN_SCREWS.forEach((at, i) => fix(at, 0.36, Z.swan - 0.05, Z.swan + 0.14, i ? 60 : 82));
  { const rod = (r, y0, y1) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, 20); g.translate(-2.62, (y0 + y1) / 2, 0.68); return g; }; still.polished.push(rod(0.12, 6.95, 9.3), rod(0.24, 9.3, 9.52), rod(0.2, 7.42, 7.6)); }
  put(plate(S.ccw(S.INDEX), { holes: [ring(1.4, AT.balance, 56)], z0: Z.indexFoot, z1: Z.index, bevel: 0.07 }), 'polished');
  put(plate(S.ccw(S.STUD), { z0: Z.plate + 0.06, z1: Z.stud, bevel: 0.06 }), 'satin');
  for (const at of S.STUD_PINS) { const p = plate(ring(0.17, at, 20), { z0: Z.stud - 0.02, z1: Z.stud + 0.1, bevel: 0.05 }); still.gold.push(domed(p.top, at, 0.17, 0.4), p.edge); }
  // the shock setting: steel ring, gilt lyre spring, the pink stone
  put(plate(ring(1.35, AT.balance, 56), { holes: [ring(1.08, AT.balance, 48)], z0: Z.plate - 0.02, z1: 0.78, bevel: 0.06 }), 'polished');
  still.satin.push(disc(1.1, 0.6, AT.balance));
  { const lobe = Array.from({ length: 90 }, (_, i) => { const a = TAU * i / 90, r = 0.86 + 0.13 * Math.pow(Math.max(0, Math.cos(3 * (a - 0.55))), 3); return [AT.balance[0] + r * Math.cos(a), AT.balance[1] + r * Math.sin(a)]; });
    const eye = Array.from({ length: 90 }, (_, i) => { const a = TAU * i / 90, r = 0.6 + 0.13 * Math.pow(Math.max(0, Math.cos(3 * (a + 0.5))), 6); return [AT.balance[0] + r * Math.cos(a), AT.balance[1] + r * Math.sin(a)]; });
    const p = plate(lobe, { holes: [eye], z0: 0.72, z1: 0.84, bevel: 0.03 }); still.gold.push(p.top, p.edge); }
  stone(AT.balance, 0.57, Z.stone - 0.02, { pivot: false, segs: 32 }, 'pink'); still.pink.push(disc(0.2, Z.stone - 0.14, AT.balance, 20));

  // ---- the engraving
  const wide = (r, a0, a1, w) => [...arcPts(r + w / 2, a0, a1, AT.balance, 2), ...arcPts(r - w / 2, a1, a0, AT.balance, 2)];
  const sc = S.SCALE, ray = (r, a) => [AT.balance[0] + r * Math.cos(a * DEG), AT.balance[1] + r * Math.sin(a * DEG)];
  const scale = [wide(sc.r0, sc.a0, sc.a1, 0.075), wide(sc.r1, sc.a0, sc.a1, 0.075)];
  for (let i = 0; i < sc.ticks; i++) { const a = sc.a0 + 2.5 + (sc.a1 - sc.a0 - 5) * i / (sc.ticks - 1); scale.push(ribbon([ray(sc.r0 + 0.05, a - sc.slant / 2), ray(sc.r1 - 0.05, a + sc.slant / 2)], 0.075, 2)); }
  const script = engraved([stamped(WORDMARK.map(pairs), S.WORDS.script), stamped(ORIGINAL.map(pairs), S.WORDS.original)], Z.plate);
  const text = engraved([   // the serifs are 0.03 wide: a wider lip would turn the letters inside out
    ...wordAlong(S.WORDS.number), ...wordAlong(S.WORDS.jewels), ...wordAlong(S.WORDS.origin),
    ...S.SCALE_LETTERS.map(([ch, at]) => letterAt(SERIF, ch, at, Math.atan2(at[1] - AT.balance[1], at[0] - AT.balance[0]) / DEG, 0.55)),
  ], Z.plate, 0.01);
  const lines = engraved(scale.map(l => [l]), Z.plate, 0.02);
  for (const e of [script, text, lines]) { still.cut.push(...e.floor); still.cutWall.push(...e.wall); }

  // ---- the balance and the escapement
  const balance = turning(AT.balance, 'balance');
  { const w = wheel({ r: R.balance, rim: 0.6, hub: 0.75, spokes: 4, spokeW: 0.5, z0: -1.05, z1: -0.7, bevel: 0.08, round: 128 }), staff = plate(ring(0.42, [0, 0], 28), { z0: -1.2, z1: -0.35, bevel: 0.05 });
    add(w.top, F.grain({ color: 0xd3d5da, roughness: 0.24, glare }), 'balance', balance); add(join([w.edge, ...both(staff)]), M.polished, 'balance edges', balance); }
  const spring = hairspring({ r0: 0.55, r1: 2.75, turns: 12, width: 0.034, height: 0.12, z: -0.55, color: 0x8b93a3 });
  spring.position.set(...AT.balance, 0); spring.rotation.z = S.STUD_ANGLE * DEG; group.add(spring);
  const TEETH = 20, escape = turning(AT.escape, 'escape wheel');
  add(join(both(wheel({ r: 1.25, teeth: TEETH, depth: 0.25, club: true, spokes: 4, rim: 0.12, hub: 0.3, spokeW: 0.14, z0: -1.45, z1: -1.35 }))), F.grain({ color: 0xc4c6cb }), 'escape wheel', escape);
  const fourth = turning(AT.fourth, 'fourth wheel');
  add(join(both(wheel({ r: 2.1, teeth: 80, depth: 0.1, spokes: 4, spokeW: 0.3, z0: -1.5, z1: -1.36 }))), F.grain({ color: 0xd9a24e, roughness: 0.26 }), 'fourth wheel', fourth);

  // ---- the bearing the rotor turns on: its post, inner race and screw stand still
  put(plate(ring(1.32, [0, 0], 56), { holes: [ring(0.84, [0, 0], 40)], z0: Z.plate - 0.05, z1: Z.rotor - 0.02, bevel: 0.05 }), 'satin');
  fix([0, 0], 0.8, Z.rotor - 0.3, Z.rotor + 0.02, 68); still.shadow.push(disc(0.86, Z.rotor - 0.28));

  // ---- the still meshes
  const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; group.add(fixed);
  for (const [k, list] of Object.entries(still)) if (list.length) add(join(list), mats[k], `movement ${k}`, fixed);

  // ---- dusk
  const film = (g, mat, name, to = group) => { const m = add(g, mat, name, to); m.renderOrder = 2; return m; };
  const wheels = [ring(R.barrel, AT.barrel), ring(2.1, AT.fourth)], rims = [S.RIM_LEFT, S.RIM_LOW, S.RIM_RIGHT];
  film(disc(R.inside, Z.floor + 0.012, [0, 0], 96), dusk([{ shapes: [...rims, ...wheels, lowRing], blur: 0.35, dark: 0.55 }, { shapes: [S.PLATE, S.COCK], blur: 0.7, dark: 0.75 }], aniso), 'dusk on the base plate');
  const near = dusk([{ shapes: [S.PLATE, S.COCK], blur: 0.5, dark: 0.7 }], aniso);
  film(join([...rims, lowRing].map((l, i) => plate(S.ccw(l), { holes: i === 3 ? [S.EIGHT] : [], z0: -2, z1: (i === 3 ? Z.lowRing : Z.rim) + 0.012, bevel: 0.08 }).top)), near, 'dusk on the rim plates');
  film(disc(R.barrel - 0.35, -0.625, AT.barrel, 64), near, 'dusk on the barrel');
  film(disc(3.2, 0.275, AT.winder), dusk([{ shapes: [ring(9, AT.winder)], holes: [ring(3.12, AT.winder)], blur: 0.25, dark: 0.5 }], aniso), 'dusk in the well');
  const on = [plate(S.PLATE_UPPER, { holes: upper, z0: 0, z1: Z.plate + 0.008, bevel: 0.11, holeBevel: 0.08 }).top, plate(S.COCK, { z0: 0, z1: Z.plate + 0.008, bevel: 0.12 }).top];
  film(join(on), dusk([{ shapes: [S.SWAN, S.SWAN_BLOCK, S.INDEX, S.STUD, ring(1.8, AT.balance)], blur: 0.16, dark: 0.55 }, { shapes: [ring(2.0)], blur: 0.6, dark: 0.45 }], aniso), 'dusk on the bridges');

  // ---- the rotor, its weight toward +x
  const rotor = new THREE.Group(); rotor.name = 'rotor'; group.add(rotor);
  {
    const shine = [], heads = [], gaps = [], body = plate(S.ROTOR, { holes: [ring(2.11, [0, 0], 72), ...S.OPENINGS], z0: Z.rotorFoot, z1: Z.rotor, bevel: 0.07, holeBevel: 0.05 });
    const stripes = (color, roughness) => F.stripes({ width: S.STRIPE.width, angle: 0, dish: 0.05, color, roughness, glare });
    add(body.top, stripes(CALIBRE.rhodium, 0.3), 'rotor plate', rotor); shine.push(body.edge);
    const gs = S.LETTERS.map(l => plate(insetPoly(l, -0.014), { z0: Z.rotorFoot - 0.01, z1: Z.rotor + 0.012, bevel: 0.05 }));
    add(join(gs.map(p => p.top)), stripes(0xddb063, 0.32), 'rotor letters', rotor); add(join(gs.map(p => p.edge)), F.gold, 'rotor letter edges', rotor);
    // the polished flats that run up to the letters' corners, leaning away from them
    for (const s of [1, -1]) for (const [q, lean] of S.CHAMFERS) {
      const p = plate(S.ccw(q.map(v => [v[0], v[1] * s])), { z0: Z.rotor - 0.02, z1: Z.rotor + 0.006, bevel: 0 }).top, n = p.attributes.normal, l = Math.hypot(lean[0], lean[1], 1);
      for (let i = 0; i < n.count; i++) n.setXYZ(i, lean[0] / l, lean[1] * s / l, 1 / l);
      shine.push(p);
    }
    const weight = plate(S.WEIGHT, { z0: Z.weightFoot, z1: Z.rotor - 0.01, bevel: 0.09 });
    add(weight.top, F.sunburst({ rays: 1300, color: 0xb6b8bd, roughness: 0.36, glare }), 'rotor weight', rotor); shine.push(weight.edge);
    S.ROTOR_SCREWS.forEach((at, i) => { const p = screw(at, 0.46, Z.rotor, Z.rotor + 0.05, S.ROTOR_SLOTS[i], { slot: 0.14, bevel: 0.03 }); heads.push(level(p.head)); gaps.push(p.slot, disc(0.52, Z.rotor + 0.008, at, 32)); });
    // outer race, balls and the gilt cage between them
    const race = plate(ring(2.13, [0, 0], 72), { holes: [ring(1.62, [0, 0], 56)], z0: Z.rotorFoot - 0.1, z1: Z.rotor + 0.05, bevel: 0.12, holeBevel: 0.05 }); shine.push(...both(race));
    const cage = [];
    for (let i = 0; i < 7; i++) { const a = 360 * i / 7, b = new THREE.SphereGeometry(0.13, 14, 10); b.translate(1.47 * Math.cos(a * DEG), 1.47 * Math.sin(a * DEG), Z.rotor - 0.14); shine.push(b); cage.push(...both(plate([...arcPts(1.58, a + 14, a + 37), ...arcPts(1.36, a + 37, a + 14)], { z0: Z.rotor - 0.3, z1: Z.rotor - 0.12, bevel: 0.02 }))); }
    gaps.push(plate(ring(1.66, [0, 0], 56), { holes: [ring(1.3, [0, 0], 48)], z0: Z.rotorFoot - 0.2, z1: Z.rotorFoot, bevel: 0 }).top);
    add(join(cage), F.gold, 'bearing cage', rotor); add(join(shine), M.polished, 'rotor polished', rotor); add(join(heads), bright, 'rotor screws', rotor); add(join(gaps), F.shadow, 'rotor gaps', rotor);
    // its own soft shadow turns with it, just above the bridges
    film(disc(R.rotor + 0.5, Z.plate + 0.05, [0, 0], 96), dusk([{ shapes: [S.ROTOR], holes: S.OPENINGS, blur: 0.42, dark: 0.72 }, { shapes: [S.WEIGHT], blur: 0.3, dark: 0.6 }], aniso), 'dusk under the rotor', rotor);
  }

  // ---- the motion: the escapement keeps the clock's time, the rotor hangs toward whatever is down on the screen
  const rest = S.ROTOR_REST * DEG, hang = rotorSwing({ heavy: 0, rest, pull: 32, drag: 1.5, rotor, clear: 257 }), AMPLITUDE = 2.3;
  rotor.rotation.z = rest;
  const tick = (date, dt, camera, parent) => {
    const b = beat(date, 4), ms = date.getTime();
    balance.rotation.z = 31 * DEG + AMPLITUDE * b.swing; spring.userData.wind(AMPLITUDE * b.swing);
    escape.rotation.z = -((b.beats % (TEETH * 2)) - 1 + b.step) * (TAU / (TEETH * 2));
    fourth.rotation.z = -TAU * (ms % 60000) / 60000;
    const a = hang.step(dt, camera, parent, frozen);
    rotor.rotation.z = a; winder.rotation.z = -0.65 * (a - rest); pinion.rotation.z = 3.3 * (a - rest);
  };
  return { group, tick, moving: { balance, hairspring: spring, escape, fourth, rotor, winder } };
}
