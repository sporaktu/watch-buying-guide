// Rolex calibre 7135, self-winding, 5 Hz, as it shows through the glass back: two striped bridges with the words, a third with the winding wheels, the ring round
// them, the balance with its silicon spring under its own bridge, the Dynapulse escapement below, and the yellow gold rotor on its ball bearing over all of it.
//
// Outlines and places: movement-shapes.js, which says how they were read off the pictures. Built facing +Z in a frame that is the watch's turned half round
// about X: x is the watch's x, y is minus its y, so a plan of the back lies as it is seen with 6 o'clock up, and a height h here is minus the watch's own z.
// The calibre is one and the same in the 40 and the 36; only the rotor is drawn to the size's own radius.
//
// The rotor rests where the dealer's picture has it, with balance, spring and number open to view. As the reader turns the watch it hangs and swings.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { beat, centred, domed, hairspring, jewel, makeFinishes, plate, ringPts, rotorSwing, screw, wheel } from '../../kit/finishes.js';
import { drawCoronet } from '../datejust/coronet.js';
import { fit, golden, keepLight } from './finish.js';
import * as S from './movement-shapes.js';

// Heights: tops, in this file's frame. [R] where movement-shapes.js says so, else [E].
const FLOOR = -2.35, BASE = -3.2, DEEP = -0.9;                     // the main plate's face and underside, the bridges' underside
const RING = -0.25, GEAR = 0.33, GOLD = -0.42, OVER = 0.06;        // the ring, the winding wheels, the gold wheels under the bridges, the balance's bridge
const RIM = -1.35, SPRING = -0.84, COCK = -1.35;                   // the balance's rim, the spring, the escapement's own bridge
const WEB = 1.15, UNDER = 0.9, WEIGHT = 0.48, AIR = 0.12;          // the rotor: its face, the underside of its plate and of its rim, what must stay free below it

// Yellow gold for every brightness of steel, as golden() takes it: read off Rolex's still and film of the rotor [R].
const YELLOW = { dark: [1.26, 0.97, 0.48], low: [1.22, 0.985, 0.52], high: [1.1, 0.99, 0.76], from: [0.45, 0.45, 0.5] };
// Silicon goes with the light: dark gray where it is dim, violet-blue as it brightens, pale blue at its brightest [R], by the same means.
const BLUE = { dark: [1.0, 1.0, 1.14], low: [0.84, 0.93, 2.1], high: [0.84, 1.0, 1.45], from: [0.22, 0.22, 0.22] };
// What flat metal keeps of its own light in the display case (datejust/caselight.js). The rooms stand near, so that a flat face runs from light to dark, and a
// stripe, which is a shallow trough, has a light and a dark side. 12 and the crown's side are the light ones.
const NEAR = `
vec3 nearby( vec3 d, float far ) { vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; return normalize( d + at / far ); }`;
const SATIN = `${NEAR}
float room( vec3 d ) { vec3 n = nearby( d, 62.0 ); float a = degrees( asin( clamp( 0.5 * n.x + 0.866 * n.y, - 1.0, 1.0 ) ) ); return 2.05 + 1.1 * sin( radians( 3.2 * a + 16.0 ) ); }`;
const GLOSS = `${NEAR}
float room( vec3 d ) { vec3 n = nearby( d, 30.0 ); float a = dot( n, vec3( 0.36, 0.72, - 0.59 ) ); return 0.4 + 3.9 * smoothstep( 0.1, 0.62, a ) - 2.4 * smoothstep( 0.72, 0.95, a ); }`;
const EVEN = 'float room( vec3 d ) { return 2.9; }';

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size;
  // NOT IN DIMS: the 40's rotor is 14.7 in radius, not 15.3: [R] read at its own height through the solved cameras of three pictures. D.moveR stays the limit.
  const R = Math.min(S.ROTOR_R, D.moveR);

  async function buildMovement({ M, renderer, frozen = false, report }) {
    await Promise.all(['400 40px Jost'].map((f) => document.fonts.load(f)));
    const began = performance.now(), group = new THREE.Group(), cal = new THREE.Group(), mine = [], keep = (o) => (mine.push(o), o);
    group.name = 'movement'; cal.name = 'calibre 7135'; cal.rotation.x = Math.PI; group.add(cal);
    const K = makeFinishes(M), P = ([x, y]) => [x, -y], warn = (text) => (report ? (report.warnings ||= []) : []).push(`movement: ${text}`);

    // ----------------------------------------------------------------------------------------------- metals
    const lit = (m, room, name, strength = 0.8) => { m.userData.sparkle = { ...(m.roughness < 0.2 ? { room: 'sharp' } : {}), strength }; return keepLight(m, room, `7135 ${name}`); };
    const gold = (m) => golden(m, '7135', null, YELLOW), metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
    const mats = {
      stripe: lit(K.stripes({ width: S.STRIPES.width, angle: -S.STRIPES.deg * DEG, centre: P(S.STRIPES.on), dish: 0.13, color: 0xd6d8dc, roughness: 0.34, anisotropy: 0.5, tone: 0.1, relief: 0.018 }), SATIN, 'satin', 0.8),
      line: lit(metal(0xfafbfc, 0.34), EVEN, 'even', 1),
      brush: lit(K.brushed({ angle: -31 * DEG, fine: 0.05, color: 0xc4c6ca, roughness: 0.32, tone: 0.22 }), SATIN, 'satin', 0.68),
      fan: lit(K.sunburst({ rays: 2200, color: 0xcacccf, roughness: 0.36, anisotropy: 0.55, tone: 0.14, relief: 0.03, ownCentre: true }), SATIN, 'satin', 0.64),
      pearled: lit(K.perlage({ pitch: 0.95, dish: 0.12, color: 0x737373, roughness: 0.38, anisotropy: 0.6 }), SATIN, 'satin', 0.4),
      grain: lit(K.grain({ fine: 0.06, color: 0xb6b7b9, roughness: 0.32, ownCentre: true }), SATIN, 'satin', 0.8),
      gloss: lit(metal(0xe4e4e3, 0.16), GLOSS, 'gloss', 1), slot: lit(metal(0x77777a, 0.4), GLOSS, 'gloss'),
      gold: gold(lit(metal(0xdedede, 0.17), GLOSS, 'gloss', 0.75)), ratchet: gold(lit(K.sunburst({ rays: 900, color: 0xcfcfcf, roughness: 0.32, anisotropy: 0.7, tone: 0.2, relief: 0.045, ownCentre: true }), SATIN, 'satin', 0.56)),
      silicon: golden(lit(metal(0x5c5e66, 0.24), SATIN, 'satin', 0.8), '7135', null, BLUE), red: lit(metal(0xa8585e, 0.36), EVEN, 'even'),
      white: new THREE.MeshPhysicalMaterial({ color: 0xf0f1f3, metalness: 0, roughness: 0.25 }), ruby: K.ruby.clone(), shade: K.shadow.clone(),
      blade: lit(metal(0xa3a4a8, 0.22), GLOSS, 'gloss', 0.5), wall: lit(metal(0x85868a, 0.4), SATIN, 'satin', 0.4), deep: K.ruby.clone(),
    };
    mats.weight = gold(lit(K.sunburst({ rays: 2600, color: 0xc6c6c6, roughness: 0.34, anisotropy: 0.5, tone: 0.12, relief: 0.022 }), SATIN, 'satin', 0.74));
    mats.ruby.color.set(0x7c0634); mats.ruby.emissive.set(0x5e0a34); mats.ruby.emissiveIntensity = 0.42; mats.ruby.roughness = 0.07; mats.ruby.clearcoat = 0.6;
    mats.deep.color.set(0x4e0318); mats.deep.emissive.set(0x4a0418); mats.deep.emissiveIntensity = 0.4;       // the stone deep in the bearing, where little light comes
    for (const m of Object.values(mats)) keep(m);

    // ----------------------------------------------------------------------------------------------- how a part is made; places and outlines are plans
    const still = {}, put = (key, ...g) => { (still[key] ||= []).push(...g); }, move = (g, c, z = 0) => g.translate(c[0], -c[1], z);
    const flat = (pts, z, holes = []) => plate(S.local(pts), { holes: holes.map(S.local), z0: z - 0.01, z1: z, bevel: 0 }).top;
    const slab = (key, pts, z0, z1, { holes = [], edge = 'gloss', at = null, bevel = 0.06, holeBevel = 0.04 } = {}) => { const p = plate(S.local(pts), { holes: holes.map(S.local), z0, z1, bevel, holeBevel }); put(key, at ? centred(p.top, P(at)) : p.top); put(edge, p.edge); };
    const fix = ([c, r, deg], z, key = 'gloss') => {        // a slotted screw in its countersink; the plate has a hole of r + 0.13 for it
      const s = screw(P(c), r, z - 0.3, z - 0.01, deg, { slot: 0.15 }); put(key, s.head); put(key === 'gold' ? 'gold' : 'slot', s.slot);
      put('gloss', move(lathe([[[r + 0.14, z + 0.004], [r + 0.04, z - 0.09]], [[r + 0.04, z - 0.09], [r + 0.04, z - 0.5]]], { segs: 48 }), c)); put('shade', flat(S.round(c, r + 0.1, 28), z - 0.32));
    };
    const seat = ([c, r]) => S.round(c, r + 0.13, 40);
    const stone = (c, r, z, chaton = 0) => { const j = jewel(P(c), r, z, { chaton, segs: 32 }); put('ruby', j.stone); put('ruby', flat(S.round(c, r * 0.3, 14), z - r * 0.33)); put('gloss', j.pivot); if (j.chaton) put('gold', j.chaton); };
    const gears = {};
    /** A toothed disc. mesh: the wheel already placed that its teeth stand between. */
    const gear = (name, key, edge, c, r, teeth, depth, z0, z1, mesh = null) => {
      let phase = 0; const p = TAU / teeth;
      if (mesh) { const o = gears[mesh], way = Math.atan2(-(c[1] - o.c[1]), c[0] - o.c[0]), off = (way - o.phase) / o.p, d = Math.round(off) - off; phase = way + Math.PI - d * p + p / 2; }
      gears[name] = { c, p, phase };
      const g = wheel({ r, teeth, depth, spokes: 0, z0, z1, phase }); put(key, centred(move(g.top, c), P(c))); put(edge, move(g.edge, c));
    };

    // ----------------------------------------------------------------------------------------------- the main plate and what lies on it
    slab('pearled', S.round([0, 0], S.R_OUT, 144), BASE, FLOOR);
    const casing = Math.min(D.openR - 0.1, D.moveR + 0.3);          // [E] the ring that holds the calibre in the case: what is left out to the opening
    if (casing > S.R_OUT) put('grain', centred(lathe([[[casing, BASE], [casing, -0.62]], [[casing, -0.62], [S.R_OUT - 0.1, -0.62]]], { segs: 144 }), [0, 0]));
    const lining = [Math.max(R + 0.1, D.moveR - 0.1), D.moveR + 0.1];      // [E] the ring's upper part, round the rotor: gray with a light edge, in front of the case back's dark wall
    put('wall', lathe([[[lining[0], WEB], [lining[0], BASE + 0.4]]], { segs: 144 })); if (lining[1] - lining[0] > 0.02) put('gloss', lathe([[[lining[1], WEB + 0.03], [lining[0], WEB]]], { segs: 144 }));
    slab('pearled', S.round(S.BALANCE, 4.55, 96), FLOOR, FLOOR + 0.06, { at: S.BALANCE });
    for (const [x, y, r] of [[-2.75, 2.7, 0.4], [-1.2, -2.7, 0.36], [2.15, -2.0, 0.4], [1.9, 3.0, 0.5]]) {          // [E] the bores under the balance: about four show, their places good to half a millimetre
      const c = [S.BALANCE[0] + x, S.BALANCE[1] + y]; put('gloss', move(lathe([[[r + 0.08, 0.05], [r, 0]]], { segs: 32 }), c, FLOOR + 0.06)); put('shade', flat(S.round(c, r + 0.01, 24), FLOOR + 0.085));
    }

    // ----------------------------------------------------------------------------------------------- wheels
    gear('ratchet', 'ratchet', 'gold', S.RATCHET, 4.3, 72, 0.3, 0, GEAR - 0.04);
    slab('ratchet', S.round(S.RATCHET, 3.66, 96), 0, GEAR + 0.03, { edge: 'gold', at: S.RATCHET, bevel: 0.09 });
    put('gold', move(lathe([[[1.24, GEAR], [1.22, GEAR + 0.1]], [[1.22, GEAR + 0.1], [1.0, GEAR + 0.06]], [[1.0, GEAR + 0.06], [0.98, GEAR - 0.1]]], { segs: 64 }), S.RATCHET)); fix([S.RATCHET, 0.92, 88], GEAR + 0.08);
    gear('big', 'grain', 'gloss', S.BIG, 3.15, 48, 0.3, 0, GEAR, 'ratchet');
    slab('brush', S.round(S.BIG, 2.4, 80), 0, GEAR + 0.05, { bevel: 0.05, holes: [seat([S.BIG_SCREW, 0.6]), S.round(S.BIG_JEWEL, 0.44, 28)] }); fix([S.BIG_SCREW, 0.6, 148], GEAR + 0.05); stone(S.BIG_JEWEL, 0.4, GEAR + 0.03);
    gear('small', 'grain', 'gloss', S.SMALL, 1.38, 20, 0.32, 0, GEAR, 'big'); slab('brush', S.round(S.SMALL, 0.98, 48), 0, GEAR + 0.03, { bevel: 0.03 });
    gear('next', 'grain', 'gloss', S.NEXT, 1.87, 28, 0.32, 0, GEAR, 'small'); put('gloss', move(lathe([[[0.76, GEAR + 0.004], [0.66, GEAR + 0.025]], [[0.66, GEAR + 0.025], [0.63, GEAR - 0.05]]], { segs: 40 }), S.NEXT)); fix([S.NEXT, 0.6, 90], GEAR + 0.025);
    for (const [name, c] of [['a', S.JEWELS.a], ['c', S.JEWELS.c]]) {          // the two reversers: gold teeth round a red flat
      gear(name, 'ratchet', 'gold', c, 2.6, 52, 0.24, GOLD - 0.22, GOLD, name === 'c' ? 'a' : null); put('red', flat(S.round(c, 2.02, 72), GOLD + 0.022));
    }
    gear('d', 'ratchet', 'gold', S.JEWELS.d, 3.55, 70, 0.26, GOLD - 0.2, GOLD - 0.03);                                        // the wheel after them, gray and dished in its middle
    put('grain', centred(move(lathe([[[2.7, GOLD], [2.2, GOLD - 0.06], [1.2, GOLD + 0.03], [0.8, GOLD + 0.1]]], { segs: 72 }), S.JEWELS.d), P(S.JEWELS.d)));
    gear('t', 'ratchet', 'gold', S.GOLD_SCREW, 1.62, 40, 0.2, -1.1, -0.95);                                                   // [E] a train wheel, whose teeth glint in the joint by the gold screw

    // ----------------------------------------------------------------------------------------------- the bridges
    const [hubScrew, lowScrew] = [S.SCREWS.bridge[1], S.SCREWS.bridge[0]], click = [[7.65, 8.55], 0.5, 40], jewels = Object.values(S.JEWELS);
    const bridges = [
      [S.BRIDGE_A, [seat([S.GOLD_SCREW, 0.47])]], [S.BRIDGE_B, [...jewels.map((c) => S.round(c, 0.8, 44)), seat(hubScrew)]],
      [S.BRIDGE_C, [S.SLOT, S.round(S.EYELET, 0.34, 28)]], [S.BRIDGE_D, [seat(lowScrew), seat(click), S.round([7.25, 9.75], 0.3, 24)]],
    ];
    for (const [pts, holes] of bridges) { slab('stripe', pts, DEEP, 0, { holes, bevel: 0.08, holeBevel: 0.05 }); for (const q of S.stripeLines(pts, holes, 0.17)) put('line', flat(q, 0.02)); }
    for (const c of jewels) { stone(c, 0.45, 0.01, 0.31); put('shade', flat(S.round(c, 0.82, 32), -0.3)); }
    fix(hubScrew, 0); fix(lowScrew, 0); fix(click, 0); fix([S.GOLD_SCREW, 0.47, 90], 0.03, 'gold');
    stone(S.EYELET, 0.32, -0.6); slab('ratchet', S.ribbon([[4.3, -1.35], [5.2, -2.1], [6.0, -2.9]], 0.55), -0.7, -0.5, { edge: 'gold', bevel: 0.02, at: [5.2, -2.1] });
    slab('grain', S.round([4.7, -2.3], 1.35, 48), -0.95, -0.78, { at: [4.7, -2.3] });
    fix([[-4.75, -1.95], 0.5, 120], -0.5); slab('brush', S.ribbon([[-5.4, -1.2], [-4.75, -1.95], [-4.0, -2.3]], [0.9, 1.5, 1.2]), DEEP, -0.56, { holes: [seat([[-4.75, -1.95], 0.5])] });

    // ----------------------------------------------------------------------------------------------- the ring round them
    const ringHoles = { superlative: [], top: [S.SCREWS.ring[0]], low: [S.SCREWS.ring[1], S.SCREWS.ring[5]], left: [S.SCREWS.ring[3], S.SCREWS.ring[4]], plain: [S.SCREWS.ring[2]] };
    for (const [name, { fan, pts }] of Object.entries(S.RING)) { slab('fan', pts, FLOOR, RING, { holes: [...ringHoles[name].map(seat), ...(name === 'low' ? [S.round(S.TUBE, 0.4, 28)] : [])], at: fan || [-40, -30], bevel: 0.07 }); for (const s of ringHoles[name]) fix(s, RING); }
    put('gloss', move(lathe([[[0.38, -0.5], [0.38, 0.05]], [[0.38, 0.05], [0.22, 0.05]], [[0.22, 0.05], [0.22, -0.3]]], { segs: 32 }), S.TUBE, RING), move(lathe([[[0.12, -0.3], [0.12, 0]], [[0.12, 0], [0, 0.02]]], { segs: 16 }), S.TUBE, RING)); put('shade', flat(S.round(S.TUBE, 0.39, 24), RING - 0.28));
    put('shade', flat([[-3.0, 12.13], [-1.75, 12.2], [-0.85, 12.86], [-1.7, 12.72]], GOLD + 0.2));

    // ----------------------------------------------------------------------------------------------- the balance's bridge, with its jewel under the Paraflex spring
    slab('brush', S.BALANCE_BRIDGE, -0.52, OVER, { holes: [...S.SCREWS.balance.map(seat), S.round(S.BALANCE, 1.27, 64)], bevel: 0.1 }); for (const s of S.SCREWS.balance) fix(s, OVER);
    put('gloss', move(lathe([[[1.28, OVER + 0.005], [1.25, OVER + 0.05]], [[1.25, OVER + 0.05], [1.19, OVER + 0.03]], [[1.19, OVER + 0.03], [1.19, -0.4]]], { segs: 80 }), S.BALANCE));
    {
      const b = S.BALANCE, t = 33 * DEG, q = (u, v) => [b[0] + u * Math.cos(t) - v * Math.sin(t), b[1] + u * Math.sin(t) + v * Math.cos(t)], top = OVER + 0.05, spring = (pts, holes = []) => slab('gold', pts, top - 0.03, top + 0.055, { holes, edge: 'gold', bevel: 0.015, holeBevel: 0.012 });
      slab('ratchet', S.round(b, 1.17, 72), -0.3, top, { holes: [S.round(b, 0.64, 48)], edge: 'gold', at: b, bevel: 0.04 });
      const j = jewel(P(b), 0.63, top - 0.04, { pivot: false, segs: 36 }); put('ruby', j.stone, flat(S.round(b, 0.22, 18), top - 0.24));
      spring(S.round(b, 0.76, 56), [S.round(b, 0.65, 52)]);
      const box = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => q(u * 0.94 - v * 0.34, u * 0.34 + v * 0.94)); spring(box(0.25, 0.17), [box(0.17, 0.09)]);
      for (const s of [1, -1]) {
        spring(S.ribbon([q(0.2 * s, 0.1 * s), q(0.36 * s, 0.24 * s), q(0.6 * s, 0.34 * s)], 0.07)); spring(S.ribbon([q(-0.02 * s, 0.6 * s), q(-0.05 * s, 0.42 * s)], 0.12));
        for (const v of [0.3, -0.3]) { spring(S.ribbon([q(0.62 * s, v), q(1.08 * s, v)], 0.085)); put('shade', flat([q(0.74 * s, v - 0.1 * Math.sign(v)), q(1.13 * s, v - 0.1 * Math.sign(v)), q(1.13 * s, v - 0.05 * Math.sign(v)), q(0.74 * s, v - 0.05 * Math.sign(v))], top + 0.02)); }
      }
    }

    // ----------------------------------------------------------------------------------------------- the escapement's own bridge with its two jewels
    const from = (r, deg) => S.at(r, deg, S.BALANCE);
    slab('brush', S.clean([...S.run(4.3, 106, 150, S.BALANCE), ...S.curve([from(4.6, 153), from(4.95, 153), from(5.2, 149), from(5.35, 142), from(5.9, 134), from(5.9, 124), from(5.3, 119), from(5.25, 112), from(5.0, 106)])]), COCK - 0.28, COCK, { holes: S.IMPULSE.map((c) => S.round(c, 0.31, 28)), bevel: 0.05 });
    for (const c of S.IMPULSE) stone(c, 0.3, COCK - 0.01);

    // ----------------------------------------------------------------------------------------------- what turns
    const turning = (c, name, parent = cal) => { const g = new THREE.Group(); g.position.set(c[0], -c[1], 0); g.name = name; parent.add(g); return g; };
    const mesh = (g, m, name, parent = cal, order = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; parent.add(o); return o; };
    const plain = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(h.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(n)) h.deleteAttribute(n); return h; };
    const join = (list, what) => { const l = list.map(plain); if (l.some((g) => g.attributes.finCentre)) for (const g of l) if (!g.attributes.finCentre) centred(g, [0, 0]); const g = merge(l); if (!g) throw new Error(`movement: could not merge ${what}`); return g; };
    const solid = (pts, z0, z1, o = {}) => { const p = plate(S.local(pts), { z0, z1, bevel: 0.02, ...o, holes: (o.holes || []).map(S.local) }); return [p.top, p.edge]; };
    const O = [0, 0];

    const balance = turning(S.BALANCE, 'balance'), wheelParts = [...solid(S.round(O, 4.17, 128), RIM - 0.42, RIM, { holes: [S.round(O, 3.78, 120)], bevel: 0.05 }), ...solid(S.round(O, 0.62, 40), RIM - 0.4, RIM - 0.12)];
    for (const a of [45, 135, 225, 315]) wheelParts.push(...solid(S.ribbon([0.4, 1.2, 2.6, 3.5, 3.9].map((r) => S.at(r, a)), [0.7, 0.42, 0.42, 0.55, 1.1]), RIM - 0.34, RIM - 0.14, { holes: [S.round(S.at(3.0, a), 0.09, 14)] }));
    for (const a of [0, 90, 180, 270]) {       // the Microstella nuts on their threads
      const nut = new THREE.CylinderGeometry(0.25, 0.25, 0.34, 10).toNonIndexed(), pin = new THREE.CylinderGeometry(0.07, 0.07, 0.86, 10); nut.computeVertexNormals();
      for (const [g, r] of [[nut, 3.32], [pin, 3.42]]) { g.rotateZ(Math.PI / 2); g.translate(r, 0, RIM - 0.21); g.rotateZ(a * DEG); wheelParts.push(g); }
    }
    mesh(join(wheelParts, 'the balance'), mats.gold, 'balance wheel', balance);
    mesh(lathe([[[0.2, -2.25], [0.2, -1.2], [0.14, -1.15], [0.14, -0.5], [0, -0.45]]], { segs: 24 }), mats.white, 'balance staff', balance);
    mesh(join(solid(S.round(O, 0.52, 40), -2.02, -1.9), 'the roller'), mats.gloss, 'balance roller', balance);

    const spring = hairspring({ r0: 0.4, r1: 2.24, turns: 10, width: 0.055, height: 0.11, z: SPRING - 0.11, color: 0x5c5e66 }); keep(spring.material); golden(keepLight(spring.material, SATIN, '7135 satin'), '7135', null, BLUE);
    spring.position.set(S.BALANCE[0], -S.BALANCE[1], 0); spring.rotation.z = 157 * DEG; cal.add(spring);
    const held = turning(S.BALANCE, 'hairspring end'); mesh(join(solid(S.SHIELD, SPRING - 0.12, SPRING, { bevel: 0.025 }), 'the spring\'s end'), mats.silicon, 'hairspring plate', held);
    const wheels = S.IMPULSE.map((c, i) => {
      const g = turning(c, 'distribution wheel'), z = -1.86 - 0.13 * i, parts = [...solid(S.round(O, 0.2, 20), z - 0.11, z, { bevel: 0 })];
      for (let k = 0; k < 6; k++) for (const [pts, w] of S.DYNAPULSE) { const wide = Array.isArray(w) ? w.map((v) => v * 1.1) : w * 1.1; for (const q of solid(S.ribbon(pts.map(([x, y]) => [x * 1.1, y * 1.1]), wide), z - 0.11, z, { bevel: 0 })) parts.push(q.rotateZ(k * 60 * DEG)); }
      mesh(join(parts, 'a distribution wheel'), mats.silicon, 'distribution wheel', g); put('gloss', move(lathe([[[0.09, FLOOR], [0.09, COCK - 0.2]]], { segs: 14 }), c)); return g;
    });
    const mid = 131.5, pivot = S.at(3.3, mid, S.BALANCE), lever = turning(pivot, 'lever'), facing = -(mid + 180) * DEG;
    mesh(join([S.LEVER.body, ...S.LEVER.arms.map(([pts, w]) => S.ribbon(pts, w))].flatMap((o) => solid(o, -2.12, -2.0, { bevel: 0 })), 'the lever'), mats.silicon, 'lever', lever); lever.rotation.z = facing;
    put('gloss', move(lathe([[[0.2, -2.0], [0.2, -1.9]], [[0.2, -1.9], [0.08, -1.88]], [[0.08, -1.88], [0.08, -1.8], [0, -1.78]]], { segs: 18 }), pivot));
    const carrier = turning(S.at(6.4, mid, S.BALANCE), 'transmission wheel'), cw = wheel({ r: 1.5, teeth: 40, depth: 0.16, rim: 0.12, hub: 0.3, spokes: 5, spokeW: 0.14, z0: -2.28, z1: -2.16, bevel: 0 }); mesh(join([cw.top, cw.edge], 'the transmission wheel'), mats.silicon, 'transmission wheel', carrier);

    // ----------------------------------------------------------------------------------------------- the rotor, in its own frame: y up, its weight hanging down
    const rotor = turning(O, 'rotor'), shape = S.rotor(R), far = (r) => shape.draw([r, 0])[0], a0 = 0.3 * DEG;
    const web = plate(shape.outline, { holes: [...shape.panes, ringPts(3.12, 96)], z0: UNDER, z1: WEB, bevel: 0.05 }), polish = [web.edge];
    mesh(web.top, mats.weight, 'rotor face', rotor);
    {     // the rim: a fine step, a sloping polished band, a second step, a narrow band and the wall
      const [r0, r1, r2] = [shape.step, far(14.1), R], inner = r0 - 0.35, runs = [[[r2, WEIGHT], [r2, 0.92]], [[r2, 0.92], [r2 - 0.05, 0.97], [r1 + 0.05, 1.0]], [[r1 + 0.05, 1.0], [r1, 1.04]], [[r1, 1.04], [r0 + 0.07, 1.1]], [[r0 + 0.07, 1.1], [r0 - 0.03, WEB + 0.012]], [[r0 - 0.03, WEB + 0.012], [r0 - 0.09, WEB - 0.01]], [[inner, UNDER + 0.05], [inner, WEIGHT]], [[inner, WEIGHT], [r2, WEIGHT]]];
      polish.push(lathe(runs, { segs: 150, phi0: Math.PI - a0, phiLen: Math.PI + 2 * a0 }));
      const cut = [[inner, WEIGHT], [r2, WEIGHT], [r2, 0.92], [r1, 1.02], [r0, 1.12], [inner, 1.12]], tri = THREE.ShapeUtils.triangulateShape(cut.map((p) => new THREE.Vector2(...p)), []);
      for (const [a, s] of [[a0, 1], [Math.PI - a0, -1]]) {       // its two ends
        const pos = [], nor = [], uv = [], n = [-Math.sin(a) * s, Math.cos(a) * s];
        for (const f of tri) for (const i of s > 0 ? [f[0], f[2], f[1]] : f) { const [r, z] = cut[i]; pos.push(r * Math.cos(a), r * Math.sin(a), z); nor.push(n[0], n[1], 0); uv.push(r, z); }
        const g = new THREE.BufferGeometry(); for (const [k, l, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, w)); polish.push(g);
      }
    }
    polish.push(lathe([[[3.42, WEB + 0.003], [3.38, WEB + 0.03]], [[3.38, WEB + 0.03], [3.12, WEB - 0.03]], [[3.12, WEB - 0.03], [3.12, UNDER]]], { segs: 96 }));      // the lip round the bearing
    mesh(join(polish, 'the rotor\'s polished parts'), mats.gold, 'rotor rim and edges', rotor);
    {     // the bearing: the ring that turns with the rotor, 12 small facets on it, and its balls; the rest stands still
      const steel = [lathe([[[3.12, UNDER], [3.12, WEB]], [[3.12, WEB], [3.04, WEB + 0.02]], [[3.04, WEB + 0.02], [2.82, WEB - 0.01]], [[2.82, WEB - 0.01], [2.76, WEB + 0.02], [2.58, WEB + 0.02]], [[2.58, WEB + 0.02], [2.5, WEB - 0.03]], [[2.5, WEB - 0.03], [2.5, UNDER]]], { segs: 120 })];
      for (let i = 0; i < 12; i++) { const a = 30 * i; steel.push(...solid([...S.run(3.03, a - 4, a + 4, O, 3), ...S.run(2.88, a + 4, a - 4, O, 3)], WEB - 0.05, WEB + 0.035, { bevel: 0.012 })); }
      for (let i = 0; i < 36; i++) { const g = new THREE.IcosahedronGeometry(0.135, 1), p = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < p.count; k++) { const l = Math.hypot(p.getX(k), p.getY(k), p.getZ(k)); n.setXYZ(k, p.getX(k) / l, p.getY(k) / l, p.getZ(k) / l); } steel.push(g.translate(2.32 * Math.cos(TAU * i / 36), 2.32 * Math.sin(TAU * i / 36), WEB - 0.1)); }
      mesh(join(steel, 'the bearing'), mats.gloss, 'rotor bearing', rotor);
    }
    put('shade', plate(S.local(S.round(O, 2.52, 72)), { holes: [S.local(S.round(O, 1.5, 48))], z0: UNDER, z1: UNDER + 0.06, bevel: 0 }).top, flat(S.round(O, 1.6, 48), UNDER - 0.35)); put('grain', centred(lathe([[[2.15, UNDER], [2.15, WEB - 0.01]], [[2.15, WEB - 0.01], [1.66, WEB - 0.01]]], { segs: 96 }), O));
    put('gloss', lathe([[[1.66, WEB - 0.01], [1.6, WEB + 0.035], [1.5, WEB + 0.035], [1.42, WEB - 0.06]], [[1.42, WEB - 0.06], [1.42, UNDER]], [[2.6, 0.02], [2.6, UNDER + 0.03]]], { segs: 96 }));
    const side = (k) => { const a = 60 * k + 20, r = k % 2 ? 0.4 : 0.6; return S.curve([S.at(r, a), S.at(r + 0.28, a + 10), S.at(1.12, a + 27), S.at(1.44, a + 48)], 4); };
    for (let k = 0; k < 6; k++) {      // six blades like a shutter's round a three-cornered hole, light and dark by turns [R]
      const pts = S.clean([...side(k), ...S.run(1.44, 60 * k + 68, 60 * k + 128).slice(1), ...side(k + 1).reverse().slice(1)]);
      const g = plate(S.local(pts), { z0: UNDER - 0.1, z1: WEB - 0.1, bevel: 0.01 }), t = -(60 * k + 95) * DEG, n = g.top.attributes.normal, lean = [0.12, -0.12, 0.03, -0.17, 0.15, -0.07][k]; for (let i = 0; i < n.count; i++) n.setXYZ(i, lean * Math.sin(t), -lean * Math.cos(t), Math.sqrt(1 - lean * lean)); put('blade', g.top); put('gloss', g.edge);
    }
    put('deep', jewel([0.12, 0.06], 0.4, UNDER - 0.06, { pivot: false, segs: 24 }).stone);

    // ----------------------------------------------------------------------------------------------- words: cut in, the wall of the cut darker than its gold
    const picture = (c, half) => { const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, M.maxAniso || 8); t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5); return t; };
    /** Capitals round the axis, their tops outward, from the clock angle of the first letter's middle to that of the last one's. */
    const around = (x, text, r, from, to, cap, pen, weight = 400) => {
      x.font = `${weight} ${cap / 0.7 * 100}px Jost`; const w = [...text].map((ch) => x.measureText(ch).width / 100), sum = w.reduce((a, b) => a + b, 0) - (w[0] + w.at(-1)) / 2, gap = (Math.abs(to - from) * DEG * r - sum) / Math.max(1, text.length - 1); let s = 0;
      [...text].forEach((ch, i) => { if (i) s += w[i - 1] / 2 + gap + w[i] / 2; onCircle(x, r, from + s / r / DEG, () => { x.scale(0.01, -0.01); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 200 * pen; x.fillText(ch, 0, cap * 50); if (pen > 0) x.strokeText(ch, 0, cap * 50); }); });
    };
    const inked = (n, half, wall, fill, paint, [thick, thin] = [0.028, 0.004]) => {
      const { c, x } = mmCanvas(fit(renderer, n), half); x.fillStyle = x.strokeStyle = wall; paint(x, thick); x.fillStyle = x.strokeStyle = fill; paint(x, thin);
      return keep(lit(new THREE.MeshPhysicalMaterial({ map: picture(c, half), transparent: true, depthWrite: false, metalness: 0.75, roughness: 0.42 }), EVEN, 'even', 0.8));
    };
    const words = inked(2048, 15.1, '#6e5634', '#bd9a68', (x, pen) => {
      for (const [t, a, b, r, cap] of S.WORDS) around(x, t, r, a + 90, b + 90, cap, pen);
      const c = S.local(S.FRAME), n = c.length; x.lineWidth = 0.05 + 2 * pen; x.beginPath(); x.moveTo((c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2); for (let i = 1; i <= n; i++) x.arcTo(...c[i % n], ...c[(i + 1) % n], 0.3); x.closePath(); x.stroke();
      const g = P(S.GOLD_SCREW), { from: f, step, n: m, r0, r1 } = S.RAYS; for (let i = 0; i < m; i++) { const a = -(f + step * i) * DEG; x.beginPath(); x.moveTo(g[0] + r0 * Math.cos(a), g[1] + r0 * Math.sin(a)); x.lineTo(g[0] + r1 * Math.cos(a), g[1] + r1 * Math.sin(a)); x.stroke(); }
    });
    mesh(join([flat(S.BRIDGE_A, 0.042), flat(S.RING.superlative.pts, RING + 0.022)], 'the words'), words, 'words', cal, 1);
    mesh(flat(S.SHIELD, SPRING + 0.022), inked(512, 3.3, '#0d1020', '#0d1020', (x) => around(x, 'SYLOXI', S.SYLOXI[2], S.SYLOXI[0] + 90, S.SYLOXI[1] + 90, S.SYLOXI[3], 0)), 'hairspring lettering', held, 1);
    const cutIn = plate(shape.outline, { holes: [...shape.panes, ringPts(3.45, 72)], z0: WEB, z1: WEB + 0.022, bevel: 0 }).top;
    mesh(cutIn, inked(2048, 15.1, '#57482a', '#857149', (x, pen) => { for (const [t, a, b, r, cap] of S.ROTOR_WORDS) around(x, t, far(r), 180 + a, 180 + b, cap * shape.k, pen); onCircle(x, far(11.35), 180, () => { drawCoronet(x, 0, 0, 2.45 * shape.k); if (pen > 0.02) { x.lineWidth = 0.05; x.stroke(); } }); }), 'rotor lettering', rotor, 4);

    // ----------------------------------------------------------------------------------------------- shade: what lies over a face takes its light, and no lamp here throws a shadow
    const shade = (n, half, dark, blur, shapes) => {       // drawn as the shadow of shapes that lie off the canvas: a blur every browser knows
      const { c, x, k } = mmCanvas(n, half), off = 2 * n; x.shadowColor = `rgba(8,8,10,${dark})`; x.shadowBlur = 2 * blur * k; x.shadowOffsetX = off; x.fillStyle = '#000';
      x.beginPath(); for (const s of shapes) { s.forEach((p, i) => (i ? x.lineTo(p[0] - off / k, p[1]) : x.moveTo(p[0] - off / k, p[1]))); x.closePath(); } x.fill('evenodd');
      return keep(new THREE.MeshBasicMaterial({ map: picture(c, half), transparent: true, depthWrite: false, toneMapped: false }));
    };
    mesh(flat(S.round(O, S.R_OUT - 0.05, 96), FLOOR + 0.13), shade(1024, 15.1, 0.9, 0.5, [S.BRIDGE_A, S.BRIDGE_B, S.BRIDGE_C, S.BRIDGE_D, S.BALANCE_BRIDGE, ...Object.values(S.RING).map((r) => r.pts)].map(S.local)), 'shade on the main plate', cal, 1);
    const lying = [S.round(S.RATCHET, 4.25, 72), S.round(S.BIG, 3.1, 60), S.round(S.SMALL, 1.35, 36), S.round(S.NEXT, 1.85, 40), S.BALANCE_BRIDGE];      // what lies on the bridges and the ring
    const bare = shade(1024, 15.1, 0.62, 0.26, lying.map(S.local)); bare.name = 'shade';
    mesh(join([...bridges.map(([pts, holes]) => flat(pts, 0.034, holes)), ...Object.values(S.RING).map(({ pts }) => flat(pts, RING + 0.014))], 'the shade on the bridges'), bare, 'shade on the bridges', cal, 1);
    mesh(flat(S.round(O, R - 0.1, 96), 0.66), shade(768, 15.1, 0.42, 0.38, [shape.outline, ...shape.panes]), 'shade under the rotor', rotor, 3);

    const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; cal.add(fixed);
    for (const [key, list] of Object.entries(still)) { if (!mats[key]) throw new Error(`movement: no material called ${key}`); mesh(join(list, key), mats[key], `movement, ${key}`, fixed); }

    // ----------------------------------------------------------------------------------------------- checks that fail aloud
    const inner = shape.step - 0.35; let high = -9, wide = 0;
    for (const m of fixed.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), z = p.getZ(i); if (r > 2.7 && r < R + 0.08) high = Math.max(high, z - (r > inner && r < R + 0.08 ? WEIGHT : UNDER) + AIR); wide = Math.max(wide, r); } }
    if (high > 1e-6) warn(`a fixed part stands ${high.toFixed(2)} too near the rotor`);
    if (wide > D.openR - 0.09) warn(`it is ${wide.toFixed(2)} in radius, the case's opening ${D.openR}`);
    if (WEB + 0.04 > -D.backGlassIn - 0.15) warn('the rotor is too near the glass');
    if (Math.abs(WEB + D.moveZ0) > 0.01 || -BASE > D.moveZ1) warn('it is not as high as dims.js has it');
    let triangles = 0, calls = 0; cal.traverse((o) => { if (o.isMesh) { calls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    if (report) report.movement = { triangles: Math.round(triangles), calls, rotor: R, ms: Math.round(performance.now() - began) };

    // ----------------------------------------------------------------------------------------------- motion: 36,000 beats an hour [M]
    const hang = rotorSwing({ heavy: -Math.PI / 2, rest: S.REST * DEG, pull: 26, drag: 1.5, rotor, clear: 330 }); rotor.rotation.z = S.REST * DEG;
    const tick = (date, dt, camera) => {
      rotor.rotation.z = hang.step(dt || 0, camera, cal, frozen);
      if (frozen) return;
      const b = beat(date, 5), swing = 250 * DEG * b.swing, gone = (b.beats % 48) + b.step, tock = b.beats % 2 ? 1 - 2 * b.step : 2 * b.step - 1;
      balance.rotation.z = swing; spring.userData.wind(swing);
      wheels[0].rotation.z = gone * 30 * DEG; wheels[1].rotation.z = -gone * 30 * DEG; carrier.rotation.z = -gone * 7.5 * DEG;      // [E] how far a beat takes them
      lever.rotation.z = facing + 5 * DEG * tock;
    };
    return { group, tick, dispose() { for (const o of mine) o.dispose(); } };
  }
  return { buildMovement };
};
