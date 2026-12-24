// What each of the two references has that the other has not. Colours are sRGB, sampled from the maker's straight front pictures (medians of
// 40 to 120 px squares, research/watch3d/patek-5172g.md) and are what the eye should see, not what the light should be multiplied by.
// No three.js: node reads this.
export const FACES = {
  '5172G-001': {
    ref: '5172G-001', id: 'blue',
    dial: { kind: 'varnish', seen: '#22355c', deep: '#16223e', print: '#eef0f4' },    // [R] (32, 43, 71) to (46, 59, 90) in the front picture, (30, 52, 96) in the close ones
    applied: { metal: 0xd9d5cf, lume: '#dde6cf', edge: 'polished' },                  // [R] white gold rims; lume (202, 206, 189), pale green
    hands: { metal: 0xe2ded8, lume: '#c4ccbf', chrono: 0xc3c3c3, small: 0xeeeff0 },   // [R] polished white gold; the stopwatch hand satin (195, 195, 195); both small hands white
    glow: { color: '#58f0a0', strength: 0.75 },                                       // [E] no picture of it lit: the pale green day colour is that of a green-glowing lume
    strap: { kind: 'nubuck', leather: '#2b3354', dark: '#171d33', thread: '#d8d2c6', lining: '#b99c80' },     // [R] navy (40, 44, 64), in the close picture (52, 66, 110); cream thread
  },
  '5172G-010': {
    ref: '5172G-010', id: 'rose',
    dial: { kind: 'opaline', seen: '#e3ad8e', deep: '#c98d6b', print: '#15110f' },    // [R] (227, 173, 142)
    applied: { metal: 0x4a4744, lume: '#e6e4e2', edge: 'charcoal' },                  // [M] charcoal gray white gold; [R] lume (227, 216, 211), white
    hands: { metal: 0x6b6663, lume: '#e4e0df', chrono: 0x625d5a, small: 0x625d5a },   // [R] (40, 36, 35) to (80, 76, 74) as the light falls: charcoal, never black
    glow: { color: '#7fd8ff', strength: 0.6 },                                        // [E] white by day: a blue-glowing lume
    strap: { kind: 'alligator', leather: '#4a2a21', dark: '#24110c', thread: '#5a3a24', lining: '#9a7a5e' },   // [R] (65, 38, 34), shiny; brown thread
  },
};
