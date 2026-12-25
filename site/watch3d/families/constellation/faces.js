// What each dial of the small Constellations looks like, and the choices the three sizes share. A dial is named once and has the same id,
// name, group and phrase in every size that has it. Colours are what the maker's front pictures show, read at 8 places round the dial [R];
// dial.js works back from what must be seen to what has to be painted.
//
//   ground   how the dial is made: 'lacquer' (gloss, even), 'sunray' (brushed in rays, clear lacquer), 'pearl' (mother-of-pearl),
//            'silk' (the maker's "silk-like pattern", cream silver), 'crystal' (its "crystal white silvery": a fine frosted grain),
//            'aventurine' (dark blue glass with copper sparks)
//   top      the colour seen toward 12, foot: toward 6
//   fans     a sunray's pattern of light in dial.js, with the colours it runs between: dark where no fan lies, pale in the middle of one [R]
//   print    the wordmark and the script; small: the lines the Co-Axial adds, its minute track and SWISS MADE
//   metal    hands, omega, star, markers or diamond holders: 'white', 'sedna' or 'yellow' gold. 'trim': the gold of the watch itself
//   markers  'baton' or 'diamond'
//   bezelInk the colour of the bezel's numerals, where the maker fills them with the dial's shade
const DIALS = {
  // batons
  black: { name: 'Black', swatch: '#0d0d0e', phrase: 'black dial', ground: 'lacquer', dark: [1, 1, 1], pale: [148, 148, 148], top: [72, 72, 72], foot: [2, 2, 2], print: '#e4e4e4', metal: 'white', markers: 'baton' },
  silver: { name: 'Silver', swatch: '#d9d9d9', phrase: 'silver dial', ground: 'sunray', fans: 'north-south', dark: [190, 190, 190], pale: [242, 242, 241], top: [246, 246, 246], foot: [201, 201, 201], print: '#3c3c3e', metal: 'white', markers: 'baton' },
  'silver-sedna': { name: 'Silver, Sedna gold hands', swatch: '#dcd6d3', phrase: 'silver dial with Sedna gold hands', ground: 'sunray', fans: 'north-south', dark: [200, 200, 199], pale: [240, 240, 239], top: [242, 242, 242], foot: [189, 189, 189], print: '#2f2f31', metal: 'sedna', markers: 'baton' },
  peacock: { name: 'Peacock blue', swatch: '#1b6a80', phrase: 'peacock blue dial', ground: 'sunray', fans: 'peacock', dark: [9, 61, 77], pale: [46, 139, 163], top: [34, 120, 144], foot: [15, 74, 91], print: '#dfe7ea', metal: 'white', markers: 'baton' },
  sky: { name: 'Light blue', swatch: '#6fa3cd', phrase: 'light blue dial with matching bezel numerals', ground: 'sunray', fans: 'four-eight', dark: [142, 186, 225], pale: [21, 72, 112], top: [74, 121, 160], foot: [132, 178, 216], print: '#eef3f7', metal: 'white', markers: 'baton', bezelInk: [66, 124, 168] },
  blush: { name: 'Pink', swatch: '#c9949a', phrase: 'pink dial with matching bezel numerals', ground: 'sunray', fans: 'four-eight', dark: [225, 176, 176], pale: [138, 79, 93], top: [171, 120, 125], foot: [216, 169, 168], print: '#f7eeee', metal: 'white', markers: 'baton', bezelInk: [206, 122, 132] },
  crystal: { name: 'Silver, frosted', swatch: '#e6e1da', phrase: 'frosted silver dial', ground: 'crystal', top: [242, 237, 232], foot: [243, 239, 233], print: '#4a4a4c', metal: 'trim', markers: 'baton' },
  pearl: { name: 'Mother-of-pearl', swatch: '#eceff2', phrase: 'mother-of-pearl dial', ground: 'pearl', top: [245, 247, 249], foot: [243, 244, 246], print: '#4b4a4e', metal: 'trim', markers: 'baton' },
  // diamond markers
  'silk-diamonds': { name: 'Silver, silk pattern', swatch: '#ece6e1', phrase: 'silk-patterned silver dial with diamond markers', ground: 'silk', top: [243, 240, 238], foot: [240, 237, 234], print: '#4b4a4e', metal: 'sedna', markers: 'diamond' },
  'crystal-diamonds': { name: 'Silver, frosted', swatch: '#e6e1da', phrase: 'frosted silver dial with diamond markers', ground: 'crystal', top: [242, 237, 232], foot: [243, 239, 233], print: '#4a4a4c', metal: 'trim', markers: 'diamond' },
  'pearl-diamonds': { name: 'Mother-of-pearl', swatch: '#eceff2', phrase: 'mother-of-pearl dial with diamond markers', ground: 'pearl', top: [245, 247, 249], foot: [243, 244, 246], print: '#4b4a4e', metal: 'trim', markers: 'diamond' },
  'champagne-diamonds': { name: 'Champagne', swatch: '#d9ab6c', phrase: 'champagne dial with diamond markers', ground: 'sunray', fans: 'north-south', dark: [203, 153, 93], pale: [242, 202, 144], top: [239, 200, 143], foot: [206, 161, 104], print: '#4a3d2a', metal: 'trim', markers: 'diamond' },
  'green-diamonds': { name: 'Green', swatch: '#79806a', phrase: 'green dial with diamond markers and matching bezel numerals', ground: 'sunray', fans: 'four-eight', dark: [136, 140, 123], pale: [58, 67, 48], top: [100, 107, 89], foot: [140, 144, 127], print: '#eef0ea', metal: 'white', markers: 'diamond', bezelInk: [84, 92, 76] },
  'purple-diamonds': { name: 'Purple', swatch: '#9a82a1', phrase: 'purple dial with diamond markers and matching bezel numerals', ground: 'sunray', fans: 'four-eight', dark: [183, 161, 179], pale: [84, 65, 99], top: [128, 107, 136], foot: [186, 164, 180], print: '#f1edf3', metal: 'white', markers: 'diamond', bezelInk: [118, 92, 142] },
  'aventurine-diamonds': { name: 'Blue aventurine', swatch: '#0c1040', phrase: 'blue aventurine glass dial with diamond markers', ground: 'aventurine', top: [11, 15, 56], foot: [12, 16, 61], print: '#e8e8ec', metal: 'trim', markers: 'diamond' },
};
const METALS = {
  steel: { name: 'Steel', phrase: 'steel' },
  sedna: { name: 'Steel and Sedna gold', phrase: 'steel and Sedna gold' },
  yellow: { name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
};

/** The two choices of a size, in one order for all three: only what one of its models has. */
export function axesFor(models) {
  const has = (axis, id) => models.some((m) => m[axis] === id), groups = { baton: 'Batons', diamond: 'Diamond markers' };
  return [
    { id: 'metal', name: 'Metal', choices: Object.entries(METALS).filter(([id]) => has('metal', id)).map(([id, m]) => ({ id, ...m })) },
    { id: 'dial', name: 'Dial', choices: Object.entries(DIALS).filter(([id]) => has('dial', id)).map(([id, d]) => ({ id, name: d.name, group: groups[d.markers], swatch: d.swatch, phrase: d.phrase })) },
  ];
}

/** The dial of a version: its row above, with the gold its hands and markers are made of. A steel watch's own is white gold [M]. */
export function faceOf(model) {
  const d = DIALS[model.dial];
  return { ...d, id: model.dial, metal: d.metal === 'trim' ? (model.metal === 'steel' ? 'white' : model.metal) : d.metal };
}

/** 'polished' or 'satin': the case's top, the bezel and the links. The maker polishes all of it on its plain steel dials, and brushes it on the rest [M], [R]. */
export const surfaceOf = (model) => (['black', 'silver', 'silver-sedna', 'peacock'].includes(model.dial) ? 'polished' : 'satin');
