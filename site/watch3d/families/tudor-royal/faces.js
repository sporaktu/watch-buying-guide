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
//   markers               'sticks' (with lume dots and minute strokes), 'roman' (with a railroad track, no lume) or 'roman-diamonds'
//                         (numerals at the quarters, a set diamond at every other hour)
//   pearl                 a dial of mother-of-pearl (kit/pearl.js) in place of the sunray
//   bright                the steel numerals are nearly white: about 228 of 255 where they are about 195 on the other dials [R]
//   metal                 'gold', 'steel' or 'blue': markers and hands. lume: what the hands are filled with, by day
//
// Colours read off the maker's own fronts, all lit alike [R]. The page's lamps and tone curve are not the studio's, so the
// grounds are set by eye and by measure to come out as the picture does: tools and figures are in research/watch3d/tudor-royal.md.
const CREAM = '#f3ead2', WHITE = '#f4f4f1';
const GOLD_ON = { metal: 'gold', lume: CREAM, disc: '#ebe6d0' }, STEEL_ON = { metal: 'steel', lume: WHITE, disc: '#e6eaea' }, BLUE_ON = { ...STEEL_ON, metal: 'blue' };

const EVEN = [1, 1, 1], SUN = { metal: 0.8, rough: 0.45, ior: 2.0, sheen: EVEN }, PALE_SUN = { ...SUN, metal: 0.82 };
// Tudor paints the same colours in every size: each is given once. [R] beside a ground: the darkest and lightest of the maker's sunray
const COLOURS = {
  champagne: {
    print: '#17130c', ink: 'black',
    ground: '#cda55c', light: '#ffe9b4', dark: '#6f4c12',      // [R] the middle tone; the sunray runs from about (173,131,52) to (243,205,131)
    sun: { metal: 0.82, rough: 0.45, ior: 2.2, sheen: [0.65, 1.7, 0.8] },
    edge: ['70,45,5', '60,38,4'], mirror: { tone: '#3a2f21', veil: 0.86 }, frames: null,
  },
  black: {
    print: '#ecd49a', ink: 'pale',
    ground: '#191817', light: '#5a5856', dark: '#000000', sun: SUN,      // [R] (1,1,1) to (50,49,47)
    edge: ['0,0,0', '0,0,0'], mirror: { tone: '#262524', veil: 0.8 }, frames: '#3c3c3c',
  },
  silver: {
    print: '#141414', ink: 'black',
    ground: '#d6d7d9', light: '#ffffff', dark: '#8b8d90', sun: { ...PALE_SUN, sheen: [0.98, 1, 1.04] },      // [R] (182,182,182) to (243,243,243)
    edge: ['60,60,60', '50,50,50'], mirror: { tone: '#3b3b3b', veil: 0.84 }, frames: '#cfcfce',
  },
  blue: {
    print: '#dedcd8', ink: 'pale',
    ground: '#21415b', light: '#6d9bc4', dark: '#031a30', sun: SUN,      // [R] (4,45,76) to (52,86,120)
    edge: ['0,16,34', '0,12,28'], mirror: { tone: '#26282b', veil: 0.84 }, frames: '#1f486f',
  },
  'deep-blue': {      // [R] the blue of the 36 and 30 mm is printed darker than the 40's: (0,20,42) to (32,68,102)
    print: '#dedcd8', ink: 'pale',
    ground: '#142f47', light: '#56809f', dark: '#021322', sun: SUN,
    edge: ['0,12,28', '0,10,22'], mirror: { tone: '#24262a', veil: 0.84 }, frames: '#153852',
  },
  green: {
    print: '#dedcd8', ink: 'pale',
    ground: '#232f03', light: '#8aa24f', dark: '#0a1000', sun: SUN,      // [R] (22,26,0) to (72,88,34)
    edge: ['10,14,0', '8,10,0'], mirror: { tone: '#282923', veil: 0.84 }, frames: '#33450f',
  },
  brown: {
    print: '#ecd08d', ink: 'pale',
    ground: '#644e41', light: '#a98a7b', dark: '#150a06', sun: SUN,      // [R] (60,37,28) to (118,92,80)
    edge: ['22,10,4', '18,8,3'], mirror: { tone: '#2c2724', veil: 0.84 }, frames: '#543a2f',
  },
  salmon: {
    print: '#141210', ink: 'black',
    ground: '#cdac9b', light: '#ffe6d8', dark: '#8a6a5b', sun: PALE_SUN,      // [R] (171,138,122) to (249,220,204)
    edge: ['64,42,32', '54,36,28'], mirror: { tone: '#3b3431', veil: 0.84 }, frames: '#cfae9d',
  },
  'light-blue': {
    print: '#101c48', ink: 'black',      // [R] navy, as the shield and every line of it
    ground: '#a1bad2', light: '#e8f4ff', dark: '#5f7894', sun: PALE_SUN,      // [R] (109,127,149) to (196,220,243)
    edge: ['34,48,70', '28,40,60'], mirror: { tone: '#33383e', veil: 0.84 }, frames: '#a4bcd2',
  },
  ivory: {
    print: '#16130e', ink: 'black', bright: true,
    ground: '#c4b295', light: '#fff0d6', dark: '#7e6d52', sun: PALE_SUN,      // [R] (159,142,117) to (236,219,192)
    edge: ['58,46,26', '50,40,22'], mirror: { tone: '#39342c', veil: 0.84 }, frames: '#c4b194',
  },
  'pale-ivory': {      // Tudor calls this one ivory too, but the 30 mm with bars is paler and pinker than the 36 mm with diamonds [R]
    print: '#16130e', ink: 'black',
    ground: '#d2c0ab', light: '#fff4e4', dark: '#8c7c68', sun: PALE_SUN,      // [R] (174,158,137) to (248,234,215)
    edge: ['60,50,36', '52,42,30'], mirror: { tone: '#3a3630', veil: 0.84 }, frames: '#d0beaa',
  },
  burgundy: {
    print: '#dedcd8', ink: 'pale',
    ground: '#7a0c10', light: '#d2565a', dark: '#2a0002', sun: SUN,      // [R] (90,0,0) to (160,42,46)
    edge: ['30,0,2', '24,0,2'], mirror: { tone: '#2c2424', veil: 0.84 }, frames: '#6b0c10',
  },
  pearl: {      // mother-of-pearl: a real shell, so no brushing; kit/pearl.js draws its clouds and their colours
    print: '#141414', ink: 'black',
    ground: '#a1a5a8', light: '#ffffff', dark: '#9aa0a0', pearl: { gain: 4.2, seed: 30, tint: 0.5 },      // [R] (163,163,163) to (222,222,222), with hints of green and pink
    sun: { metal: 0, rough: 0.35, ior: 1.5, sheen: EVEN },
    edge: ['60,60,60', '50,50,50'], mirror: { tone: '#3b3b3b', veil: 0.84 }, frames: '#cfcfce',
  },
};

/** colour: its name above; markers: 'sticks', 'roman' or 'roman-diamonds'; ON: the metal, lume and disc that go with it. */
const face = (colour, markers, ON) => ({ ...ON, markers, ...COLOURS[colour] });
const FACES = {
  'champagne-sticks': face('champagne', 'sticks', GOLD_ON), 'champagne-roman': face('champagne', 'roman', GOLD_ON),
  'black-sticks': face('black', 'sticks', GOLD_ON), 'black-roman': face('black', 'roman', GOLD_ON),
  'silver-sticks': face('silver', 'sticks', GOLD_ON), 'silver-roman': face('silver', 'roman', GOLD_ON),
  'brown-sticks': face('brown', 'sticks', GOLD_ON), 'brown-roman': face('brown', 'roman', GOLD_ON), 'brown-roman-diamonds': face('brown', 'roman-diamonds', GOLD_ON),
  'blue-sticks': face('deep-blue', 'sticks', STEEL_ON), 'blue-roman': face('blue', 'roman', STEEL_ON), 'blue-roman-diamonds': face('deep-blue', 'roman-diamonds', STEEL_ON),
  'green-sticks': face('green', 'sticks', STEEL_ON), 'green-roman': face('green', 'roman', STEEL_ON),
  'salmon-sticks': face('salmon', 'sticks', STEEL_ON), 'salmon-roman': face('salmon', 'roman', STEEL_ON),
  'light-blue-sticks': face('light-blue', 'sticks', BLUE_ON), 'light-blue-roman': face('light-blue', 'roman', BLUE_ON),
  'ivory-roman-diamonds': face('ivory', 'roman-diamonds', STEEL_ON), 'ivory-sticks': face('pale-ivory', 'sticks', GOLD_ON),
  'pearl-roman-diamonds': face('pearl', 'roman-diamonds', STEEL_ON), 'burgundy-roman-diamonds': face('burgundy', 'roman-diamonds', STEEL_ON),
};

export const faceOf = (dial) => { const f = FACES[dial]; if (!f) throw new Error(`no such dial: ${dial}`); return f; };
