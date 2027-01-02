// What the calibre MT5633's parts are made of, how they lie on the table and what moves, for apart.js: the back and the rotor read on Tudor's own picture of it, the rest
// on photographs of its sibling MT5652 taken apart. Plate and bridges are blasted, their lower lands at the rim milled in slanted cuts, the rotor is brushed in rays.
import { makeFinishes } from '../../kit/finishes.js';
import { frosting } from '../../kit/apart-watch.js';
import { sweptCuts } from '../../kit/swept-cuts.js';

const DEG = Math.PI / 180, SLOT = -0.1;              // mm under a screw's head, over the floor of its slot
export const LOOK = {
  dialSide: 1.564, stem: 1.832,                      // mm: how far the day ring's face lies before the calibre's zero, and the winding stem's axis behind it (calibres/mt5633.js)
  dateRing: 'date-ring', dateTurn: -1.25 * DEG,      // the ring that carries the dates, and how it lies in the list
  dayRing: 'day-ring',
  make({ M, metal, coil }) {
    const F = makeFinishes(M), named = (m, name) => { m.name = name; return m; }, frosted = frosting(M.maxAniso || 8, 256, 3);
    const blasted = frosted(0xb6b7ba, 0.64, 0.11, 'blasted bridges'), words = frosted(0x85868b, 0.55, 0.11, 'floors of the engraving'), edge = metal(0xc6c8cb, 0.24, 'polished bevels'), cuts = named(sweptCuts(F, { color: 0xc6c8cb, roughness: 0.3, dish: 0.5, relief: 0, tone: 0, line: 0.45 }), 'slanted cuts');
    const straight = named(F.brushed({ color: 0xb6b8bc, roughness: 0.3 }), 'brushed steel'), turned = named(F.grain({ color: 0xb4b6ba, roughness: 0.28 }), 'turned steel'), steel = metal(0xb4b6ba, 0.2, 'polished steel'), dark = metal(0x55575c, 0.2, 'dark polished steel'), strip = metal(0x55575c, 0.22, 'mainspring');      // the mainspring's shape carries its turns: a metal of its own
    const gilt = named(F.grain({ color: 0xedc97f, roughness: 0.32 }), 'gilt'), gold = metal(0xe2bd74, 0.2, 'gilt edges'), sunray = named(F.sunburst({ rays: 360, color: 0xb4b6ba, roughness: 0.28 }), 'barrel');
    const head = metal(0xdcdde0, 0.26, 'screw heads'), slotted = metal(0x5b5c62, 0.45, 'screw slots'), mirror = frosted(0xe9eaed, 0.36, 0.04, 'polished rings'), stone = F.ruby.clone(); stone.name = 'rubies'; stone.color.set(0x8a2458); stone.emissive.set(0x2c0a1c);
    const plain = [straight, edge], matt = [blasted, edge], faces = {
      'main-plate': [[blasted, [words, blasted, 2.29], 2.33], edge], 'barrel-bridge': [[cuts, blasted, 3.75], edge], 'train-bridge': [[blasted, [words, [blasted, [cuts, blasted, 3.49], 3.6], 4.54], 4.566], edge], 'balance-bridge': [[blasted, cuts, 4.3], edge], 'auto-bridge': [[blasted, [words, blasted, 4.865], 4.9], edge], 'auto-cover': matt, 'date-platform': matt, 'centre-bridge': matt, 'pallet-bridge': matt, 'stud-holder': [mirror, edge],
      'date-ring': [turned, edge], 'day-ring': [turned, edge], 'balance-wheel': [gilt, gold], 'barrel-drum': [sunray, edge], 'barrel-cover': [sunray, edge], ratchet: [gilt, steel], 'crown-wheel': [turned, steel], 'escape-wheel': [metal(0xa9abb0, 0.22, 'escape wheel'), steel], 'pallet-fork': [metal(0x9a9ca2, 0.24, 'pallet fork'), steel],
      'setting-wheel-small': [turned, steel], 'setting-wheel-large': [turned, steel], 'setting-wheel-minute': [turned, steel], 'wheel-bush': [turned, steel], 'winding-pinion-upright': [turned, steel], stem: [dark, dark], 'rotor-screw': [[mirror, metal(0x8d8e93, 0.4, 'slot of the rotor screw'), 5.525], steel],
    };
    const rays = named(F.sunburst({ rays: 420, color: 0xb9bbbf, roughness: 0.3 }), 'oscillating weight'), bevel = metal(0xc2c4c7, 0.24, 'edges of the oscillating weight');
    const weights = { main: rays, heavy: named(F.sunburst({ rays: 420, color: 0xa4a6ab, roughness: 0.3 }), 'heavy rim'), letters: frosted(0xf0f1f3, 0.5, 0.11, 'letters of the weight'), gold: metal(0xe2bd74, 0.24, 'gilt ball cage'), steel: metal(0xaeb0b5, 0.2, 'ball bearing'), mirror: frosted(0xe9eaed, 0.36, 0.04, 'polished ring of the bearing'), gear: metal(0x85878b, 0.26, 'gear of the rotor') };
    return {
      dress(p, slot, way) {
        if (slot === 'ruby') return stone;
        if (slot === 'spring') return coil;
        if (slot === 'strip') return strip;
        if (slot === 'mirror') return mirror;
        if (slot === 'letters' || slot === 'gold' || slot === 'heavy') return gold;
        if (slot === 'screw') return way === 'top' ? (p.side > 0 ? head : [head, slotted, SLOT]) : way === 'under' ? (p.side > 0 ? [slotted, head, -SLOT] : head) : edge;
        if (slot === 'brass') return way === 'edge' || way === 'teeth' ? gold : gilt;
        if (slot === 'steel') return p.axis ? dark : way === 'edge' || way === 'teeth' ? steel : turned;
        const f = faces[p.n] || plain; if (way === 'edge' || way === 'teeth') return f[1];
        return way !== 'under' ? f[0] : Array.isArray(f[0]) ? blasted : f[0];
      },
      weight: (slot, way) => (slot === 'main' && way === 'edge' ? bevel : weights[slot] || weights.main),
    };
  },
  rotor: { weight: 'rotor', bearing: ['rotor-screw'], rest: 180 * DEG, reach: 14.4 },
  stemParts: { stem: true, 'stem-pinion': 10.3, 'stem-pinion-hub': 9.6 },
  rig: { swing: { heavy: -90 * DEG, pull: 30, drag: 1.6, clear: 350 }, wall: { r: 15.7, h: 5.2 }, edges: -0.45, foot: 0.18 },
  kits: [['main-plate'], ['rotor', 'rotor-screw'], ['auto-bridge', 'screw-auto', 'auto-cover'], ['reversers', 'reduction-1', 'reduction-2'], ['balance-bridge', 'screw-balance', 'balance-wheel', 'hairspring', 'stud-holder', 'height-nut', 'shock-upper', 'shock-lower'],
    ['train-bridge', 'screw-train', 'third-wheel', 'seconds-wheel'], ['centre-bridge', 'screw-centre', 'centre-wheel'], ['pallet-bridge', 'screw-pallet', 'pallet-fork', 'escape-wheel'], ['barrel-bridge', 'screw-barrel'], ['barrel-drum', 'barrel-cover', 'mainspring', 'barrel-arbor'],
    ['ratchet', 'screw-ratchet', 'crown-wheel', 'screw-crown', 'click-spring', 'screw-click', 'wheel-bush', 'winding-pinion-upright', 'long-pinions', 'fork-spring', 'screw-fork'],
    ['date-platform', 'screw-platform'], ['day-ring'], ['date-ring', 'date-clips', 'screw-clips'], ['date-bridge', 'screw-date-bridge', 'date-driver', 'screw-date-driver', 'date-lever', 'date-intermediate'], ['hour-wheel', 'minute-wheel', 'cannon-pinion'],
    ['keyless-cover', 'screw-keyless', 'setting-lever', 'edge-lever-a', 'edge-lever-b', 'setting-wheel-small', 'setting-wheel-large', 'setting-wheel-minute']],
  /** Where its wheels have got to: a, the seconds wheel's angle, a turn a minute; the escapement lets the train go eight times a second. */
  moves: (swing, a) => [['balance-wheel', 2.3 * swing], ['pallet-fork', 0.1 * Math.max(-1, Math.min(1, 6 * swing))], ['seconds-wheel', a], ['third-wheel', -a / 8], ['centre-wheel', a / 60], ['escape-wheel', -12 * a]],
};
