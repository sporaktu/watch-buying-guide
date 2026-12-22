// What each dial of the Royal looks like, by the name it has in models.js: the ground and its sunray, the ink, the markers and the
// metal they and the hands are made of. Pure data. dial.js paints from it, hands.js takes the metal, roman.js draws the numerals.
//
//   ground, light, dark   the painted colour, and the pale and dark fine scratches of its brushing
//   sun                   how the ground takes the light: metal (0 to 1), rough, ior and sheen (linear) of the lacquer's gloss
//   edge                  what the dial darkens towards over its last half millimetre, r,g,b
//   print, ink            the colour of all print, and what it is: 'black' takes no light at all, 'pale' is matt paint
//   mirror                tone and strength of what the ring round the dial shows of it (dial.js)
//   disc                  the day and date discs
//   frames                the colour of the windows' sunk frames, stamped in the dial and lacquered with it; null: the markers' gold
//   markers               'sticks' (with lume dots and minute strokes) or 'roman' (with a railroad track, no lume)
//   metal                 'gold' or 'steel': markers and hands. lume: what the hands are filled with, by day
//
// Colours read off the maker's own fronts, six pictures lit alike [R]. The page's lamps and tone curve are not the studio's, so the
// grounds are set by eye and by measure to come out as the picture does: tools and figures are in research/watch3d/tudor-royal.md.
const CREAM = '#f3ead2', WHITE = '#f4f4f1';
const GOLD_ON = { metal: 'gold', lume: CREAM, disc: '#ebe6d0' }, STEEL_ON = { metal: 'steel', lume: WHITE, disc: '#e6eaea' };

const FACES = {
  'champagne-sticks': {
    ...GOLD_ON, markers: 'sticks', print: '#17130c', ink: 'black',
    ground: '#cda55c', light: '#ffe9b4', dark: '#6f4c12',      // [R] the middle tone; the sunray runs from about (173,131,52) to (243,205,131)
    sun: { metal: 0.82, rough: 0.45, ior: 2.2, sheen: [0.65, 1.7, 0.8] },
    edge: ['70,45,5', '60,38,4'], mirror: { tone: '#3a2f21', veil: 0.86 }, frames: null,
  },
  'black-sticks': {
    ...GOLD_ON, markers: 'sticks', print: '#ecd49a', ink: 'pale',
    ground: '#191817', light: '#5a5856', dark: '#000000',      // [R] (1,1,1) to (50,49,47)
    sun: { metal: 0.8, rough: 0.45, ior: 1.6, sheen: [1, 1, 1] },
    edge: ['0,0,0', '0,0,0'], mirror: { tone: '#262524', veil: 0.8 }, frames: '#3c3c3c',
  },
  'silver-sticks': {
    ...GOLD_ON, markers: 'sticks', print: '#141414', ink: 'black',
    ground: '#d2d1cf', light: '#ffffff', dark: '#8d8d8d',      // [R] (182,182,182) to (243,243,243)
    sun: { metal: 0.82, rough: 0.45, ior: 2.0, sheen: [1, 1, 1] },
    edge: ['60,60,60', '50,50,50'], mirror: { tone: '#3b3b3b', veil: 0.84 }, frames: '#cfcfce',
  },
  'blue-roman': {
    ...STEEL_ON, markers: 'roman', print: '#ece9e4', ink: 'pale',
    ground: '#1d466c', light: '#6d9bc4', dark: '#031a30',      // [R] (4,45,76) to (52,86,120)
    sun: { metal: 0.8, rough: 0.45, ior: 1.6, sheen: [1, 1, 1] },
    edge: ['0,16,34', '0,12,28'], mirror: { tone: '#26282b', veil: 0.84 }, frames: '#1f486f',
  },
  'green-roman': {
    ...STEEL_ON, markers: 'roman', print: '#ece9e4', ink: 'pale',
    ground: '#2c3d08', light: '#8aa24f', dark: '#0a1000',      // [R] (22,26,0) to (72,88,34)
    sun: { metal: 0.8, rough: 0.45, ior: 1.6, sheen: [1, 1, 1] },
    edge: ['10,14,0', '8,10,0'], mirror: { tone: '#282923', veil: 0.84 }, frames: '#33450f',
  },
  'brown-roman': {
    ...GOLD_ON, markers: 'roman', print: '#ecd08d', ink: 'pale',
    ground: '#4d3329', light: '#a98a7b', dark: '#150a06',      // [R] (60,37,28) to (118,92,80)
    sun: { metal: 0.8, rough: 0.45, ior: 1.6, sheen: [1, 1, 1] },
    edge: ['22,10,4', '18,8,3'], mirror: { tone: '#2c2724', veil: 0.84 }, frames: '#543a2f',
  },
};

export const faceOf = (dial) => { const f = FACES[dial]; if (!f) throw new Error(`no such dial: ${dial}`); return f; };
