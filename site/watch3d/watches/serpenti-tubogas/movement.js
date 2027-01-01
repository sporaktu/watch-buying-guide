// Calibre BVS 100 through the automatic's window, at its real depth: the rotor with its heavy rim and frosted snake scales; a millimetre under it the
// satin bridge with its pockets, the two winding wheels and the big gold one; lower still the balance with its bridge, and the plate with the feet
// and screws round the edge. Where everything lies and how high: movement-parts.js. Built facing +Z in a group turned half a turn about Y, so x is
// right and y up as the back shows it, heights over the bridge's top, towards the glass.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge, rng } from '../../kit/geo.js';
import { makeFinishes, gearOutline, screw, jewel, crossings, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { deepWall, underside, bentBar } from '../../kit/deep-wall.js';
import { movementShade } from '../../kit/movement-shade.js';
import { cut, face, turned, ring, loose } from '../octo-finissimo/rotor.js';
import { sheet, place } from '../octo-finissimo/logo.js';
import { word, bvlgari, round } from './movement-print.js';
import { WINDOW } from './window.js';
import * as P from './movement-parts.js';

const { Z } = P, O = [0, 0], LEVEL = 1.74;                     // the bridge's top over the watch's z 0: the rotor's face is then 0.66 in, clear of the glass

/** Straight into the lamp a satin face burns out to plain white, and the words on it and the wheels before it are lost. This holds the light it
 *  throws back under a ceiling, before the pattern's own light and dark are laid on it (as the Octo's movement does). The shade of movement-shade.js
 *  (mvAir, and mvLit for the rotor's own shadow) is taken off first and laid on again after, or the ceiling would level it out. */
function calm(m, knee, span, tone = '1.0') {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), cap = { value: new THREE.Vector2(knee, span) };      // values, not text: metals of one kind share a program
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.uCalm = cap; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uCalm;').replace('#include <opaque_fragment>', `{
    vec3 thrown = outgoingLight / ( ${tone} * max( mvAir, 0.04 ) ); float top = max( thrown.r, max( thrown.g, thrown.b ) ), over = max( top - uCalm.x, 0.0 );
    if ( over > 0.0 ) outgoingLight *= ( uCalm.x + uCalm.y * ( 1.0 - exp( - over / uCalm.y ) ) ) / top; }
  outgoingLight *= 0.45 + 0.55 * mvLit;
  #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `${key}-calm${tone}`; return m;
}
/** The openings between a wheel's spokes, their corners at the rim rounded by `soft`: the spokes widen into it. */
function spokes(r0, r1, n, wide, soft, phase) {
  return Array.from({ length: n }, (_, s) => {
    const a = phase + TAU * s / n, b = a + TAU / n, e = wide / 2, l = [], c = r1 - soft, turn = Math.asin((e + soft) / c), end = (a, way) => { const m = a + way * turn, x = c * Math.cos(m), y = c * Math.sin(m), f = a - way * Math.PI / 2, t = m; for (let i = 0; i <= 10; i++) { const k = way > 0 ? i / 10 : 1 - i / 10, q = f + (way > 0 ? 1 : -1) * k * ((way > 0 ? t - f : f - t)); l.push([x + soft * Math.cos(q), y + soft * Math.sin(q)]); } };
    const inner = Math.asin(e / r0); for (let i = 0; i <= 8; i++) { const q = b - inner - (b - a - 2 * inner) * i / 8; l.push([r0 * Math.cos(q), r0 * Math.sin(q)]); }
    end(a, 1); for (let i = 1; i < 44; i++) { const q = a + turn + (b - a - 2 * turn) * i / 44; l.push([r1 * Math.cos(q), r1 * Math.sin(q)]); } end(b, -1); return l;
  });
}
/** A strip along a run of points, on its left, black at the run and gone `w` away (its colour's alpha). */
function corner(run, z, w, dark) {
  const n = run.length, shut = Math.hypot(run[0][0] - run[n - 1][0], run[0][1] - run[n - 1][1]) < 1e-6, p = [], c = [], rows = [[0, dark], [0.3, dark * 0.5], [1, 0]];
  const side = run.map((_, i) => { const a = run[i ? i - 1 : shut ? n - 2 : 0], b = run[i < n - 1 ? i + 1 : shut ? 1 : n - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / d, (b[0] - a[0]) / d]; });
  const at = (i, k) => [run[i][0] + side[i][0] * w * rows[k][0], run[i][1] + side[i][1] * w * rows[k][0], rows[k][1]];
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 2; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) { const q = at(a, b); p.push(q[0], q[1], z); c.push(0, 0, 0, q[2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); return g;
}
const FIN = 'max( finTone, 0.05 )';
/** The frost in the scales: small bright grains without direction, as a normal map a millimetre across. */
function frost(size = 128) {
  const r = rng(100), h = new Float32Array(size * size), d = new Uint8Array(size * size * 4), at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let i = 0; i < size * size / 7; i++) { const x = (r() * size) | 0, y = (r() * size) | 0, a = r() - 0.35; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) h[((y + v + size) % size) * size + ((x + u + size) % size)] += a * Math.exp(-(u * u + v * v) / 1.6); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = at(x - 1, y) - at(x + 1, y), b = at(x, y - 1) - at(x, y + 1), l = Math.hypot(a, b, 1.1), k = (y * size + x) * 4; d[k] = 127.5 * (a / l + 1); d[k + 1] = 127.5 * (b / l + 1); d[k + 2] = 127.5 * (1.1 / l + 1); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.repeat.set(0.85, 0.85); t.needsUpdate = true; return t;
}

function materials(M) {
  const fine = frost();
  const K = makeFinishes(M), metal = (color, roughness, o) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...o }), lit = (m, strength, room = 'soft') => { m.userData.sparkle = { gem: false, room, strength }; return m; };
  const violet = K.ruby.clone(); violet.color.setHex(0x5c1a54); violet.emissive.setHex(0x6a1f5c); violet.emissiveIntensity = 0.32;
  const stone = K.ruby.clone(); stone.color.setHex(0x9c2a96); stone.emissive.setHex(0x8e2c88); stone.emissiveIntensity = 0.42;      // the balance's and the lever's, paler
  const blood = K.ruby.clone(); blood.color.setHex(0x6a0a1c); blood.emissive.setHex(0x50061a); blood.emissiveIntensity = 0.3;
  const mat = {
    bridge: calm(lit(metal(0xe7e4df, 0.42, { normalMap: fine, normalScale: new THREE.Vector2(0.5, 0.5) }), 1.3), 0.36, 0.34), plate: calm(lit(metal(0xcfcac5, 0.46, { normalMap: fine, normalScale: new THREE.Vector2(0.7, 0.7) }), 1.1), 0.26, 0.2),
    wall: lit(metal(0x9b9a9b, 0.34), 0.9), edge: lit(metal(0xd4d5d8, 0.14), 1, 'sharp'), head: calm(lit(metal(0xe2dfda, 0.3), 1.2), 0.42, 0.22), side: lit(metal(0xcfccc8, 0.3), 1),
    rotor: calm(lit(K.grain({ color: 0xe1deda, fine: 0.045, tone: 0.24, relief: 0.06, roughness: 0.36, anisotropy: 0.6 }), 1.3), 0.36, 0.34, FIN), frost: calm(lit(metal(0xd9d6d1, 0.34, { normalMap: fine, normalScale: new THREE.Vector2(1.9, 1.9) }), 0.7), 0.26, 0.42),
    sun: calm(lit(K.sunburst({ color: 0xd8d3cb, rays: 700, tone: 0.34, relief: 0.08, roughness: 0.3 }), 1.2), 0.42, 0.24, FIN), ratchet: calm(lit(K.grain({ centre: P.RATCHET.at, color: 0xd5d0d0, tone: 0.08, relief: 0.02, roughness: 0.36, anisotropy: 0.5 }), 1.2), 0.36, 0.26, FIN),
    gilt: calm(lit(metal(0xf6cb8c, 0.22), 1.3), 0.6, 0.28), rim: lit(metal(0xf2c27c, 0.12), 1.1, 'sharp'), big: calm(lit(K.grain({ centre: P.BIG.at, color: 0xecc27e, fine: 0.05, tone: 0.26, relief: 0.06, roughness: 0.3 }), 1.2), 0.46, 0.2, FIN), line: lit(K.brushed({ color: 0xe0ddd8, angle: Math.PI / 2, tone: 0.16, relief: 0.05, roughness: 0.3 }), 1.1), drum: calm(lit(K.grain({ centre: P.DRUM.at, color: 0xe2b36c, fine: 0.07, tone: 0.5, relief: 0.1, roughness: 0.34 }), 1.2), 0.42, 0.18, FIN), ink: calm(lit(metal(0xd08a45, 0.4), 1.2), 0.4, 0.16), inkShade: metal(0x4a2a12, 0.5),
    violet, blood, stone, deep: calm(lit(metal(0x8f8882, 0.46, { normalMap: fine, normalScale: new THREE.Vector2(0.9, 0.9) }), 0.9), 0.2, 0.16), dark: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.3, roughness: 0.6 }), corner: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  };
  return { mat, spare: [K.gold, K.rose, K.blued, K.ruby, K.shadow] };
}

function buildMovement({ M, frozen, report }) {
  const group = new THREE.Group(), mv = new THREE.Group(); group.name = 'movement'; mv.name = 'calibre BVS 100'; mv.rotation.y = Math.PI; mv.position.z = LEVEL; group.add(mv);
  const { mat, spare } = materials(M);
  /** Gathers geometry by material and hangs it on a group. */
  const gather = (into, name) => { const bag = {}; return {
    add(key, ...gs) { for (const g of gs) if (g) (bag[key] ||= []).push(loose(g)); },
    cut(key, c, wall = 'wall', bevel = 'edge') { this.add(key, c.top); this.add(bevel, c.bevel); this.add(wall, c.wall); },
    done() { for (const [k, list] of Object.entries(bag)) { const o = new THREE.Mesh(merge(list), mat[k]); o.name = `${name} ${k}`; o.receiveShadow = true; into.add(o); } },
  }; };
  const part = (name) => { const g = new THREE.Group(); g.name = name; mv.add(g); return g; }, fixed = part('works'), still = gather(fixed, 'movement');
  const moved = (l, [x, y]) => l.map((p) => [p[0] + x, p[1] + y]);
  const flat = (g) => { const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.9) { const x = n.getX(i) * 0.3, y = n.getY(i) * 0.3, l = Math.hypot(x, y, 1); n.setXYZ(i, x / l, y / l, 1 / l); } return g; };       // the kit domes them too much
  const set = (b, at, r, z0, z1, deg, o) => { const s = screw(at, r, z0, z1, deg, { slot: 0.13, bevel: 0.04, ...o }); b.add('head', flat(s.head)); b.add('wall', s.slot); };
  const gild = (b, c, z, d = 0.016) => { b.add('ink', sheet(c, z + 0.012)); b.add('inkShade', sheet(place(c, { x: -d, y: d }), z + 0.006)); };
  /** A screw in a round hole of a plate, or a polished pin: what lies inside the hole, whose wall the plate's own cut makes. */
  const sunk = (b, { at, r, slot }, z) => { b.add('dark', face(ring(r + 0.1, 32, at), [], z - 0.3)); set(b, at, r, z - 0.3, z - 0.03, slot); };
  const pin = (b, { at, r }, z) => { b.add('head', face(ring(r - 0.03, 32, at), [], z + 0.005)); b.add('edge', turned(at, [[r - 0.03, z + 0.005], [r, z - 0.03]], 32)); b.add('wall', turned(at, [[r, z - 0.03], [r, z - 0.3]], 32)); b.add('dark', turned(at, [[r - 0.02, z - 0.16], [r + 0.1, z - 0.16]], 32)); };
  const well = (b, { at, r }, z, deep = 0.5) => b.add('dark', face(ring(r, 28, at), [], z - deep));

  // ---- the plate: its flange, the rail on it, the level the feet stand on, the barrel's pit and the balance's well
  still.add('dark', turned(O, [[0, Z.floor], [P.R + 0.04, Z.floor]], 96));
  still.add('plate', turned(O, [[9.7, Z.rail], [9.82, Z.rail]], 180), turned(O, [[9.84, Z.flange], [P.R, Z.flange]], 180)); still.add('wall', turned(O, [[9.69, Z.well], [9.69, Z.rail]], 160), turned(O, [[9.83, Z.rail], [9.83, Z.flange]], 180), turned(O, [[P.R, Z.flange], [P.R, Z.floor]], 180));
  const low = [...P.HOLES, ...P.CLAMPS, P.BORE], under = (l, at) => at.filter((s) => Math.hypot(s.at[0], s.at[1]) < 9.6 && P.inside(s.at, l));
  for (const s of P.PLATE.top) still.cut('plate', cut(s.outer, { holes: [...s.holes.map((loop) => ({ loop, b: 0.03 })), ...under(s.outer, low).map((h) => ({ loop: ring(h.r + 0.08, 36, h.at), b: 0.03 }))], z0: Z.well, z1: Z.plate, b: 0.03 }));
  for (const s of P.CLAMPS) { sunk(still, { ...s, r: s.r }, Z.plate + 0.06); } well(still, P.BORE, Z.plate);
  const { disc, pins, screw: deepScrew } = P.WELL;
  for (const s of P.PLATE.well) still.cut('deep', cut(s.outer, { holes: [{ loop: ring(disc.r, 56, disc.at), b: 0.02 }, { loop: ring(deepScrew.r + 0.08, 40, deepScrew.at), b: 0.04 }, ...pins.map(([x, y, r]) => ({ loop: ring(r + 0.06, 28, [x, y]), b: 0.03 }))], z0: Z.floor, z1: Z.well, b: 0 }));
  still.add('deep', face(ring(disc.r + 0.01, 56, disc.at), [], Z.well - 0.09)); sunk(still, deepScrew, Z.well + 0.06); for (const [x, y, r] of pins) pin(still, { at: [x, y], r }, Z.well + 0.02);
  // the lever beside the balance, with the one stone of it that shows; what the balance's rim covers of it is an estimate [E]
  still.add('dark', turned([0.1, -4.4], [[0, Z.well + 0.006], [0.95, Z.well + 0.006]], 48)); still.cut('head', cut(P.LEVER, { z0: Z.pallets - 0.14, z1: Z.pallets, b: 0.03 })); still.cut('stone', cut(P.slab([0.37, -4.35], 0.78, 0.17, 56, 0.02), { z0: Z.pallets - 0.02, z1: Z.pallets + 0.05, b: 0.02 }), 'stone', 'stone');

  // ---- the feet of both bridges, with their screws and pins
  for (const w of P.WINGS) {
    const at = (l) => under(w, l), screws = at(P.SCREWS), pinned = at(P.PINS), open = at(P.HOLES);
    still.cut('bridge', cut(w, { holes: [...screws.map((s) => ({ loop: ring(s.r + 0.08, 40, s.at), b: 0.05 })), ...pinned.map((s) => ({ loop: ring(s.r + 0.06, 28, s.at), b: 0.035 })), ...open.map((s) => ({ loop: ring(s.r, 28, s.at), b: 0.03 }))], z0: Z.plate - 0.02, z1: Z.wing, b: 0.045 }));
    for (const s of screws) sunk(still, s, Z.wing); for (const s of pinned) pin(still, s, Z.wing); for (const s of open) well(still, s, Z.wing, 0.7);
  }

  // ---- the barrel, on the ratchet's axis: its top shows over the bridge's edge at 12 and beside the click
  {
    const { at, r, tip, teeth } = P.DRUM;
    still.add('drum', face(ring(r - 0.05, 150, at), [], Z.drum), turned(at, [[r - 0.05, Z.drum], [r, Z.drum - 0.05]], 150)); still.add('rim', turned(at, [[r, Z.drum - 0.05], [r, Z.drum - 0.42]], 150));
    still.cut('inkShade', cut(moved(gearOutline(tip, teeth, 0.1), at), { z0: Z.drum - 0.75, z1: Z.drum - 0.42, b: 0 }), 'inkShade');
  }

  // ---- the bridge, each of its levels with a fine polished edge where it is milled
  const holed = (list, z) => list.flatMap((s) => (s.pin ? [{ loop: ring(s.r + 0.06, 32, s.at), b: 0.035 }] : [{ loop: ring(s.r, 44, s.at), b: 0.035 }]));
  for (const [key, z1, b] of [['top', Z.bridge, 0.05], ['seat', Z.seat, 0], ['pocket', Z.pocket, 0], ['room', Z.room, 0]]) for (const s of P.MILLED[key]) {
    const extra = key === 'seat' ? [{ loop: ring(P.SEAT.r - 0.02, 72), b: 0 }] : [];
    still.cut('bridge', cut(s.outer, { holes: [...s.holes.map((loop) => ({ loop, b })), ...holed(s.set), ...extra], z0: Z.foot, z1, b }));
    for (const j of s.set) {
      if (j.pin) { pin(still, { at: j.at, r: j.r }, z1 + 0.03); continue; }
      if (P.BEARINGS.includes(j)) { bearing(j, z1); continue; }
      const q = jewel(j.at, j.r * 0.9, z1 - 0.03, { segs: 28 }); still.add('violet', q.stone); still.add('edge', q.pivot, turned(j.at, [[j.r * 0.88, z1 - 0.07], [j.r, z1 - 0.04]], 36));
    }
  }
  for (const t of P.TIPS) still.add('bridge', face(t, [], Z.room));
  // the dark line in the corner where a wall stands on a milled floor
  for (const [key, z, w, dark] of [['seat', Z.seat, 0.2, 0.6], ['pocket', Z.pocket, 0.24, 0.66], ['room', Z.room, 0.42, 0.78]]) for (const run of P.corners(key)) still.add('corner', corner(run, z + 0.006, w, dark));
  for (const l of P.MILLED.feet) still.add('wall', deepWall(l, Z.plate - 0.02, Z.foot + 0.01)); still.add('dark', ...P.MILLED.under.map((s) => underside(s.outer, Z.foot, s.holes)));
  function bearing({ at, r, dots }, z) {
    const k = r / 0.56;
    still.add('edge', turned(at, [[r * 0.8, z - 0.09], [r * 0.86, z - 0.05], [r - 0.02, z - 0.035], [r, z - 0.05]], 44), turned(at, [[r * 0.42, z - 0.11], [r * 0.5, z - 0.03], [r * 0.62, z - 0.015], [r * 0.72, z - 0.04], [r * 0.76, z - 0.1]], 40), turned(at, [[0, z - 0.035], [r * 0.2, z - 0.045], [r * 0.27, z - 0.09], [r * 0.27, z - 0.2]], 24));
    still.add('dark', turned(at, [[r * 0.2, z - 0.13], [r * 0.5, z - 0.12]], 28), turned(at, [[r * 0.7, z - 0.095], [r * 0.84, z - 0.092]], 40));
    if (dots) for (let i = 0; i < dots; i++) { const a = TAU * i / dots; still.add('dark', face(ring(0.022 * k, 6, [at[0] + r * 0.89 * Math.cos(a), at[1] + r * 0.89 * Math.sin(a)]), [], z - 0.03)); }
  }
  // the boss the rotor's bearing is screwed to: three threaded holes round a deep red stone
  {
    const S = P.SEAT; still.cut('bridge', cut(ring(S.r, 90), { holes: [{ loop: ring(S.stone, 40), b: 0.05 }, ...S.screws.map((at) => ({ loop: ring(S.hole, 28, at), b: 0.03 }))], z0: Z.foot, z1: Z.boss, b: 0.04 }));
    for (const at of S.screws) well(still, { at, r: S.hole }, Z.boss, 0.7); const j = jewel(O, S.stone * 0.95, Z.boss - 0.14, { segs: 32 }); still.add('blood', j.stone); still.add('edge', j.pivot);
  }

  // ---- the gilt words, struck round the middle
  for (const [text, r, a, wide] of [['TWENTY-EIGHT', 7.45, -73.5, 6.42], ['(28)', 6.58, -65.8, 1.72], ['JEWELS', 5.69, -66.7, 3.28], ['SWISS', 7.6, 78.4, 2.46], ['MADE', 6.69, 80.9, 2.2], ['BVS', 7.34, 144.9, 1.66], ['100', 6.4, 152.2, 1.32]]) gild(still, round(word(text, 0.62, wide, { w: 0.17 }), r, a), Z.bridge);

  // ---- the ratchet wheel and its screw, the click; the gold wheel on its ball bearing
  still.cut('bridge', cut(P.CLICK, { z0: Z.room - 0.1, z1: Z.wheel - 0.02, b: 0.04 }));
  {
    const { at, r, teeth, deep, line, screw: s, slot } = P.RATCHET;
    still.cut('ratchet', cut(moved(gearOutline(r, teeth, deep, { phase: 0.03 }), at), { holes: [{ loop: ring(s + 0.05, 40, at), b: 0.03 }], z0: Z.wheel - 0.2, z1: Z.wheel, b: 0 }));
    still.add('wall', turned(at, [[line - 0.012, Z.wheel + 0.004], [line + 0.012, Z.wheel + 0.004]], 90)); still.add('dark', turned(at, [[s * 0.8, Z.wheel - 0.1], [s + 0.06, Z.wheel - 0.1]], 40)); set(still, at, s, Z.wheel - 0.2, Z.wheel + 0.1, slot);
  }
  {
    const { at, r, teeth, deep, body, disc, gap, inner, screw: s, slot } = P.GOLD, z = Z.wheel, h = Z.gold;
    still.cut('gilt', cut(moved(gearOutline(r, teeth, deep, { phase: 0.05 }), at), { z0: z - 0.2, z1: z, b: 0 }), 'ink');
    still.add('gilt', turned(at, [[disc, h], [body - 0.14, h], [body - 0.05, h - 0.03], [body, h - 0.09]], 90)); still.add('rim', turned(at, [[body, h - 0.09], [body, z]], 90));
    still.add('ratchet', turned(at, [[gap[0], h + 0.012], [disc - 0.02, h + 0.012], [disc, h - 0.01]], 72), turned(at, [[inner[0], h + 0.012], [gap[1], h + 0.012]], 64)); still.add('edge', turned(at, [[inner[1] - 0.03, h - 0.03], [inner[1], h + 0.02], [inner[0], h + 0.012]], 56));
    still.add('dark', turned(at, [[s * 0.8, h - 0.08], [disc - 0.02, h - 0.08]], 64), turned(at, [[0, h - 0.19], [s, h - 0.19]], 40)); set(still, at, s, h - 0.2, h + 0.03, slot);
  }

  // ---- the balance's bridge: two arms, the lower middle with the stone in its spring, the regulator's ring and its two studs
  for (const s of P.COCK.arms) { still.cut('bridge', cut(s.outer, { z0: Z.cockFoot, z1: Z.cock, b: 0.045 })); still.add('dark', underside(s.outer, Z.cockFoot)); }
  for (const s of P.COCK.mid) { still.cut('bridge', cut(s.outer, { holes: s.holes.map((loop) => ({ loop, b: 0.04 })), z0: Z.cockFoot, z1: Z.mid, b: 0.04 })); still.add('dark', underside(s.outer, Z.cockFoot, s.holes)); }
  for (const l of P.COCK.feet) still.add('wall', deepWall(l, Z.plate - 0.02, Z.cockFoot + 0.01));
  for (const s of P.RING) still.cut('line', cut(s.outer, { holes: s.holes.map((loop) => ({ loop, b: 0.02 })), z0: Z.regulator - 0.14, z1: Z.regulator, b: 0.02 }));
  for (const { at, deg, gilt } of P.REGULATOR.studs) { still.cut(gilt ? 'gilt' : 'head', cut(P.slab(at, 0.62, 0.84, deg, 0.14), { z0: Z.regulator - 0.5, z1: Z.stud, b: 0.03 })); still.add('dark', turned(at, [[0, Z.stud + 0.003], [0.07, Z.stud + 0.003]], 16)); }
  {
    const at = P.REGULATOR.at, z = Z.stone, j = jewel(at, 0.46, z, { segs: 32 }); still.add('stone', j.stone); still.add('edge', turned(at, [[0.5, z - 0.1], [0.56, z + 0.02], [0.66, z + 0.03], [0.7, z - 0.1]], 48)); still.add('dark', turned(at, [[0.44, z - 0.2], [1.0, z - 0.2]], 48));
    still.add('head', turned(at, [[0.84, z - 0.14], [0.86, z - 0.02], [0.97, z - 0.02], [0.99, z - 0.14]], 64));
    const lyre = [];
    // the shock spring: a thin bent wire in the shape of a lyre over the stone
    for (let i = 0; i <= 40; i++) { const a = (35 + 290 * i / 40) * DEG, q = 0.55 - 0.14 * Math.cos(3 * (a - Math.PI)) * (i > 4 && i < 36 ? 1 : 0.3); lyre.push([at[0] + q * Math.cos(a), at[1] + q * Math.sin(a)]); }
    const off = lyre.map((p, i) => { const a = lyre[Math.max(0, i - 1)], b = lyre[Math.min(40, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l * 0.055, (b[0] - a[0]) / l * 0.055]; });
    still.cut('head', cut([...lyre.map((p, i) => [p[0] + off[i][0], p[1] + off[i][1]]), ...lyre.map((p, i) => [p[0] - off[i][0], p[1] - off[i][1]]).reverse()], { z0: z, z1: z + 0.06, b: 0 }), 'edge');
  }

  // ---- what turns: the big wheel with the rotor, the centre wheel under the bridge, and the balance with its spring
  const spun = (at, name) => { const g = part(name); g.position.set(at[0], at[1], 0); return g; };
  const big = spun(P.BIG.at, 'winding wheel'), centre = spun(O, 'centre wheel'), b = P.BALANCE, bal = spun(b.at, 'balance');
  {
    const g = gather(big, 'winding wheel'), { r, teeth, deep, line, screw: s, slot, hole } = P.BIG, z = Z.big;
    g.cut('big', cut(gearOutline(r, teeth, deep, { phase: 0.02 }), { holes: [{ loop: ring(s + 0.05, 44), b: 0.03 }, { loop: ring(hole[2], 30, hole), b: 0.03 }], z0: z - 0.2, z1: z, b: 0 }), 'ink', 'rim');
    g.add('inkShade', turned(O, [[line - 0.012, z + 0.004], [line + 0.012, z + 0.004]], 90)); g.add('dark', face(ring(hole[2] + 0.02, 30, hole), [], z - 0.19)); g.add('dark', turned(O, [[s * 0.8, z - 0.12], [s + 0.06, z - 0.12]], 40)); set(g, O, s, z - 0.2, z + 0.05, slot); g.done();
  }
  { const g = gather(centre, 'centre wheel'); g.cut('gilt', cut(gearOutline(2.25, 72, 0.16), { holes: crossings(0.5, 1.9, 5, 0.3).map((loop) => ({ loop, b: 0 })), z0: Z.centre - 0.12, z1: Z.centre, b: 0 }), 'ink'); g.done(); }
  {
    const g = gather(bal, 'balance'), inner = b.r - b.wide, k = spokes(b.hub, inner, 3, b.arm, 0.5, -84 * DEG);
    g.cut('gilt', cut(ring(b.r, 160), { holes: k.map((loop) => ({ loop, b: 0.03 })), z0: Z.rimLow, z1: Z.rimTop, b: 0.05 }), 'rim', 'rim'); g.add('gilt', turned(O, [[0, Z.rimTop + 0.2], [0.3, Z.rimTop + 0.2], [0.34, Z.rimTop + 0.16], [0.34, Z.rimTop]], 28)); g.done();
  }
  const spring = hairspring({ r0: 0.4, r1: 1.95, turns: 11, width: 0.035, height: 0.12, z: Z.spring - 0.12 }); spring.name = 'hairspring'; spring.position.set(b.at[0], b.at[1], 0); mv.add(spring);

  // ---- the rotor: brushed round, its scales sunk and frosted, the maker's name in gilt, and the heavy rim hanging from its edge, which runs on under
  // the window's lip; the bearing's toothed ring turns with it
  const rotor = part('rotor');
  {
    const g = gather(rotor, 'rotor'), H = P.HUB, h = Z.hub, w = Z.weight, E = P.RIM;
    g.cut('rotor', cut(P.ROTOR, { holes: [{ loop: ring(H.teeth - 0.06, 90), b: 0 }, ...P.CELLS.map((loop) => ({ loop, b: 0.028 }))], z0: Z.under, z1: w, b: 0.05 }), 'side');
    g.add('wall', underside(P.ROTOR, Z.under, [ring(H.teeth - 0.06, 90)]));
    const bar = bentBar([[E.inner, Z.rimFoot], [E.r, Z.rimFoot], [E.r, Z.rim], [P.WEIGHT, w - 0.004], [E.inner, w - 0.02]], Math.PI - P.TIP, TAU + P.TIP, 150); g.add('wall', bar.faces[0], bar.faces[4]); g.add('side', bar.faces[1], bar.ends); g.add('rotor', bar.faces[2]);
    for (const c of P.CELLS) g.add('frost', face(c, [], Z.frost));
    gild(g, round(bvlgari(0.8, 8.25), 8.56, 180, true), w);
    g.add('rotor', turned(O, [[H.teeth, w + 0.07], [H.step - 0.03, w + 0.07]], 120)); g.add('edge', turned(O, [[H.step - 0.03, w + 0.07], [H.step, w + 0.055], [H.step + 0.012, w + 0.002]], 120));
    g.add('dark', turned(O, [[H.race - 0.3, w - 0.06], [H.teeth + 0.01, w - 0.05]], 90));
    g.cut('edge', cut(gearOutline(H.teeth - 0.01, H.n, 0.11), { holes: [{ loop: ring(H.ring - 0.05, 90), b: 0 }], z0: w - 0.05, z1: w + 0.1, b: 0 }));
    g.add('edge', turned(O, [[H.groove + 0.02, h - 0.1], [H.groove + 0.05, h - 0.07], [H.ring - 0.03, h - 0.07], [H.ring, h - 0.11], [H.ring, w]], 100), turned(O, [[H.race, h - 0.2], [H.race, h - 0.05], [H.race + 0.03, h - 0.03], [H.groove - 0.04, h - 0.03], [H.groove - 0.01, h - 0.07]], 100)); g.add('dark', turned(O, [[H.groove - 0.03, h - 0.1], [H.groove + 0.04, h - 0.1]], 90));
    g.add('edge', turned(O, [[H.teeth - 0.06, Z.under], [H.teeth - 0.06, Z.under - 0.16], [1.9, Z.under - 0.16]], 90));
    g.done();
  }
  // the bearing's middle stands still: a sunray disc on three screws, and the open spring ring round it. It is screwed to the boss, and comes off with the rotor.
  const held = part('bearing');
  {
    const g = gather(held, 'bearing'), H = P.HUB, h = Z.hub, c = cut(ring(H.disc, 96), { holes: [{ loop: ring(H.bore, 28), b: 0.03 }, ...H.screws.map(([x, y]) => ({ loop: ring(H.screw + 0.045, 36, [x, y]), b: 0.02 }))], z0: h - 0.3, z1: h - 0.02, b: 0.05 });
    g.cut('sun', c); g.add('dark', turned(O, [[0.28, h - 0.24], [H.race + 0.02, h - 0.24]], 72), turned(O, [[0.3, Z.boss + 0.2], [0.3, h - 0.24]], 24)); g.add('edge', turned(O, [[1.9, Z.under + 0.1], [1.9, Z.boss + 0.22], [P.SEAT.r - 0.05, Z.boss + 0.2], [P.SEAT.r - 0.05, Z.boss]], 72));
    const j = jewel(O, 0.3, h - 0.4, { segs: 24 }); g.add('blood', j.stone);
    for (const [x, y, deg] of H.screws) set(g, [x, y], H.screw, h - 0.24, h - 0.015, deg, { slot: 0.15 });
    for (const [a0, a1] of [[80, 105], [-87, -78], [-124, -100]]) { const l = []; for (let i = 0; i <= 14; i++) { const a = (a0 + (a1 - a0) * i / 14) * DEG; l.push([Math.cos(a), Math.sin(a)]); } g.cut('edge', cut([...l.map(([x, y]) => [x * 2.17, y * 2.17]), ...l.reverse().map(([x, y]) => [x * 2.07, y * 2.07])], { z0: h - 0.24, z1: h - 0.1, b: 0.02 })); }
    g.done();
  }
  still.done();

  // ---- the checks: inside the case's bore, the rotor clear of the glass, the window's lip and the works, all of it in front of the case's floor
  let triangles = 0, meshes = 0; const v = new THREE.Vector3(), say = (bad, line) => { if (bad) report?.warnings.push(`movement: ${line}`); }, lowest = -WINDOW.floor + LEVEL;
  let far = 0, deep = 9, face_ = -9, lip = -9; group.updateMatrixWorld(true);
  mv.traverse((o) => { if (!o.isMesh) return; meshes++; const a = o.geometry.getAttribute('position'); triangles += (o.geometry.index ? o.geometry.index.count : a.count) / 3; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).add(o.parent === mv ? o.position : o.parent.position); const r = Math.hypot(v.x, v.y); far = Math.max(far, r); deep = Math.min(deep, v.z); if (r > WINDOW.clear - 0.05) lip = Math.max(lip, v.z); else face_ = Math.max(face_, v.z); } });
  if (report) report.movement = { triangles: Math.round(triangles), meshes };
  say(far > WINDOW.bore - 0.005, `reaches ${far.toFixed(2)} out`); say(face_ > Z.hub + 0.02, `stands ${face_.toFixed(2)} high`); say(lip > LEVEL - WINDOW.ledge - 0.03, `its rim is ${lip.toFixed(2)} high under the window's lip`); say(deep < lowest, `reaches ${deep.toFixed(2)} down`);

  // ---- the motion, all from the clock: the balance at 3 Hz, six steps a second; the rotor hangs, and swings only when the watch is turned over
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 9, drag: 1.3, rotor, clear: 203, bare: [held] });
  const shade = movementShade({ frame: mv, still: [...fixed.children, ...held.children, ...big.children, ...centre.children, ...bal.children], rotor, bare: held.children, wall: { r: WINDOW.bore - 0.05, h: LEVEL - WINDOW.ledge }, floor: Z.floor });
  mv.traverse((o) => { if (o.isMesh && o !== spring && o.material !== mat.corner) o.material = o.material === mat.side ? shade.on(o.material, { as: 'side' }) : shade.on(o.material); });
  const tick = (date, dt, camera) => {
    const { swing } = beat(date, 3), a = hang.step(dt, camera, mv, frozen);
    bal.rotation.z = 4.4 * swing; spring.userData.wind(4.4 * swing); centre.rotation.z = -TAU * (date.getTime() % 3600000) / 3600000;
    rotor.rotation.z = a; big.rotation.z = -0.25 * a; shade.update();
  };
  return { group, tick, dispose() { shade.dispose(); mat.frost.normalMap.dispose(); spring.geometry.dispose(); spring.material.dispose(); for (const m of [...Object.values(mat), ...spare]) m.dispose(); } };
}
export default { buildMovement };
