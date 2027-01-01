// STAND-IN, to be written when the calibre's parts are there
export const LOOK = {
  stem: 0, dialFeet: [[10, 9], [-10, -9]],
  make: ({ M, metal, coil }) => { const a = metal(0xbfbdb8, 0.4, 'plain'), b = metal(0xbfbdb8, 0.27, 'edges'), w = metal(0xc9cacc, 0.32, 'weight'), e = metal(0xbfbdb8, 0.27, 'edges of the weight'); return { dress: (p, slot, way) => (slot === 'spring' ? coil : way === 'edge' ? b : a), weight: (slot, way) => (way === 'edge' ? e : w) }; },
  rotor: { weight: '31-1', bearing: ['31-2', '106'], rest: Math.PI, reach: 12.7 },
  stemParts: { 4: true, 3: 9.5, 2: 8 },
  rig: { swing: { pull: 30, drag: 1.6, clear: 138 }, wall: { r: 14.6, h: 5.1 }, edges: 0.5 },
  kits: [['1', '1-1', '1-2'], ['16', '101'], ['31-1', '31-2', '106'], ['25', '30', '105', '104'], ['26', '29', '28', '27'], ['24-1', '23', '24-3', '24-4', '24-2', '24-6', '24-5'], ['13', '12', '11', '10', '9'], ['14', '20', '103', '19', '102', '17', '18', '15'], ['22', '21'], ['43', '46', '44', '45', '100'], ['47'], ['42', '35', '33', '34', '32', '107'], ['40', '38', '39', '36', '37', '41'], ['8', '6', '7', '5']],
  moves: (swing) => [['23', 2.3 * swing]],
};
