// What the calibre 3235's parts are made of, how they lie on the table and what moves, for apart.js: read on photographs of two Datejust 41 taken apart.
// The plate and the bridges' inner fields carry perlage, their lettered rings are brushed, the engraving is gilt.
import { makeFinishes } from '../../kit/finishes.js';
import { ringedPerlage } from '../../kit/perlage-rings.js';

const DEG = Math.PI / 180, SLOT = -0.06, BARREL = [2.464, -7.226];      // mm under a screw's head, over the floor of its slot
export const LOOK = {
  stem: 1.605,                                       // mm: the winding stem's axis over the dial's seat (calibres/3235.js)
  dialFeet: [],                                      // the dial of a 41 is held by its rim: no feet are seen on its back
  dateRing: '3235-2557', dateTurn: -4.25 * DEG,      // the ring that carries the dates, and how it lies in the list
  make({ M, metal, coil }) {
    const F = makeFinishes(M), named = (m, name) => { m.name = name; return m; };
    const edge = metal(0xc2c1be, 0.24, 'polished bevels'), spots = (name, centre = [0, 0]) => named(ringedPerlage(F, { pitch: 1.1, spot: 1.15, along: 1.15, dish: 0.014, color: 0xb6b8bc, roughness: 0.34, centre }), name);
    const perlage = spots('perlage'), pocket = spots('perlage of the barrel\'s pocket', BARREL), fine = spots('perlage of the calendar plate');
    const ringed = named(F.grain({ color: 0xb2b4b8, roughness: 0.3 }), 'brushed rings'), rays = named(F.sunburst({ rays: 420, color: 0xb4b6ba, roughness: 0.3 }), 'brushed in rays'), straight = named(F.brushed({ color: 0xb6b8bc, roughness: 0.3 }), 'brushed steel');
    const turned = named(F.grain({ color: 0xb4b6ba, roughness: 0.28 }), 'turned steel'), steel = metal(0xb4b6ba, 0.2, 'polished steel'), dark = metal(0x55575c, 0.2, 'dark polished steel'), black = metal(0x36373c, 0.24, 'black steel');
    const gilt = named(F.grain({ color: 0xedc97f, roughness: 0.32 }), 'gilt'), sunray = named(F.sunburst({ rays: 360, color: 0xedc97f, roughness: 0.28 }), 'gilt sunray'), gold = metal(0xe2bd74, 0.2, 'gilt edges');
    const red = named(F.grain({ color: 0x8c2f43, roughness: 0.34 }), 'red coating'), blued = metal(0x1d3f86, 0.2, 'blued screws'), silver = metal(0xb4b6bb, 0.26, 'screw heads'), slotted = metal(0x3a3b40, 0.4, 'screw slots'), mirror = metal(0x7c7e83, 0.14, 'polished fields');
    const stone = F.ruby.clone(); stone.name = 'rubies'; stone.color.set(0x8a2458); stone.emissive.set(0x2c0a1c);
    const plain = [straight, edge], faces = {
      '3235-100': [[perlage, pocket, 0.9], edge, perlage], '3235-105': [[ringed, perlage, 3.11], edge], '3235-110': [[ringed, [perlage, ringed, 3.6], 4.155], edge, perlage], 'auto-lower-bridge': [[ringed, rays, 5.0], edge], '3235-140': [rays, edge], '3235-120': [straight, edge], 'calendar-plate': [fine, edge],
      'pallet-bridge': [fine, edge], '3235-125': plain, '3235-450': plain, 'keyless-cover': plain, '3235-2557': [turned, edge], '3235-210': [turned, steel], 'winding-idler': [turned, steel], '3230-250': [turned, steel], 'setting-idler': [turned, steel],
      '3235-410': [metal(0xd6d8dc, 0.22, 'escape wheel'), steel], '3235-421': [black, black], 'black-pinion': [dark, dark], '3230-201': [dark, dark], 'balance-stop': [gilt, gold], '3235-432': [gilt, gold], 'bridge-nut': [gilt, gold], '3235-540': [turned, steel], 'rotor-nut': [[turned, mirror, 5.86], steel], 'date-driver': [turned, steel],
    };
    const weights = { main: named(F.sunburst({ rays: 420, color: 0xb9bbbf, roughness: 0.3 }), 'oscillating weight'), heavy: named(F.grain({ color: 0x636468, roughness: 0.34 }), 'heavy rim'), letters: metal(0xe0b768, 0.24, 'gilt coronet'), steel: metal(0xc0c2c6, 0.22, 'ball bearing'), gear: metal(0x85878b, 0.26, 'gear of the rotor'), edge: metal(0xc2c1be, 0.24, 'edges of the oscillating weight'), rim: metal(0x77787c, 0.24, 'edges of the heavy rim') };
    return {
      dress(p, slot, way) {
        if (slot === 'ruby') return stone;
        if (slot === 'spring') return coil;
        if (slot === 'strip') return dark;
        if (slot === 'letters' || slot === 'gold') return gold;
        if (slot === 'red') return red;
        if (slot === 'screw') { const head = p.n === 'screw-calendar' ? blued : silver; return way === 'top' ? (p.side > 0 ? head : [head, slotted, SLOT]) : way === 'under' ? (p.side > 0 ? [slotted, head, -SLOT] : head) : p.n === 'screw-calendar' ? blued : edge; }
        if (slot === 'brass') return way === 'edge' ? gold : /^3235-3(05|10)$|^barrel-cover$/.test(p.n) ? sunray : gilt;
        if (slot === 'steel') return p.n === 'calendar-plate' || p.n === '3235-614' ? (way === 'edge' ? edge : p.n === 'calendar-plate' ? straight : turned) : p.n === 'star-black' || p.axis ? dark : way === 'edge' ? steel : turned;
        const f = faces[p.n] || plain; if (way === 'edge' || way === 'teeth') return f[1];
        return way !== 'under' ? f[0] : f[2] || (Array.isArray(f[0]) ? f[0][1] : f[0]);
      },
      weight: (slot, way) => (slot === 'main' && way === 'edge' ? weights.edge : slot === 'heavy' && way === 'edge' ? weights.rim : weights[slot] || weights.main),
    };
  },
  rotor: { weight: '3235-570', bearing: ['rotor-nut'], rest: 205.2 * DEG, reach: 13.8 },
  stemParts: { '3230-201': true, '3230-204': 10.3, '3230-205': 9.8 },
  rig: { swing: { heavy: -115.2 * DEG, pull: 30, drag: 1.6, clear: 76 }, wall: { r: 15.6, h: 5.1 }, edges: 0.3 },
  kits: [['3235-100'], ['3235-570', 'rotor-nut'], ['auto-lower-bridge', 'screw-auto-lower', '3235-140', 'screw-auto-upper'], ['3235-540', 'star-black', 'star-grey', 'auto-large', 'auto-small-gold'],
    ['3235-120', 'screw-balance', '3235-432', 'hairspring', '3235-450', 'ring-gear', 'bridge-nut', '3235-0915', '3235-95019'], ['3235-110', 'screw-train', '3235-340', '3235-360'], ['3235-125', 'screw-centre', '3235-330'], ['pallet-bridge', 'screw-pallet', '3235-421', '3235-410'],
    ['3235-105', 'screw-barrel'], ['3235-310', 'barrel-cover', '3235-311', 'barrel-arbor'], ['3235-305', 'screw-ratchet', '3235-210', 'winding-idler', 'click-arm', 'screw-crown', 'black-pinion', 'click-plate', 'star-click', 'screw-click'],
    ['calendar-plate', 'screw-calendar'], ['3235-2557'], ['date-driver', 'screw-datewheel', 'cross-cam', '3235-614'], ['hour-wheel', '3235-260', 'cannon-pinion', 'small-gold'], ['date-plate-upper', 'date-spring-plate', 'date-lever', 'date-spring-long', 'screw-date-large', 'screw-date-small'],
    ['keyless-cover', 'screw-keyless', '3235-220', '3235-230', 'screw-jumper', 'yoke', 'balance-stop'], ['3230-250', 'setting-idler', 'yellow-holed', 'date-hook-spring']],
  /** Where its wheels have got to: a, the seconds wheel's angle, a turn a minute; the escapement lets the train go eight times a second. */
  moves: (swing, a) => [['3235-432', 2.3 * swing], ['3235-421', 0.1 * Math.max(-1, Math.min(1, 6 * swing))], ['3235-360', a], ['3235-340', -a / 9], ['3235-330', a / 60], ['3235-410', -12 * a]],
};
