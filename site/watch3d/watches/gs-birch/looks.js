// What tells the four versions apart (models.js), for the parts that are built per version. Every wording is read off the
// maker's own pictures of that reference (research/watch3d/gs-birch.md, Wording); null is what could not be read, and such a
// thing is left plain. No three.js.
//   cal      the calibre: which movement, how the seconds hand moves, the lug to lug length (dims.js lugTipY)
//   metal    'steel' (Ever-Brilliant Steel) or 'titanium' (High-Intensity Titanium): which set of metals finish.js hands out
//   birch    which pattern the dial is pressed with: 'fine' thin dark lines on a light ground, 'deep' broad ridges with dark hollows
//   tone     the dial's colour, a key of COL.dials in finish.js
//   seconds  'blue' or 'steel'
//   print    the dial's small print, top to bottom; foot: either side of the 6
//   ring     the engraving on the case back that differs: letter after JAPAN, the boxed mark, the case code, the serial, and the
//            metal: ST.STEEL follows EB in a hexagon, TITANIUM stands alone. No picture shows the green one's back
const HI_BEAT = { cal: '9SA5', birch: 'deep', print: ['HI-BEAT 36000', '80 HOURS'] };
export const LOOKS = {
  SLGB009: { cal: '9RB2', metal: 'steel', birch: 'fine', tone: 'white', seconds: 'blue', print: ['SPRING DRIVE', 'UFA'], foot: ['JAPAN 9RB2', '-0AB0 T 1'], ring: { origin: 'J', box: 'B6', code: '9RB2-0AE0', serial: '000001', metal: 'ST.STEEL' } },
  SLGH031: { ...HI_BEAT, metal: 'steel', tone: 'white', seconds: 'blue', foot: ['JAPAN 9SA5', '-00C0 R 2'], ring: { origin: 'A', box: 'A4', code: '9SA5-00N0', serial: '000001', metal: 'ST.STEEL' } },
  SLGH033: { ...HI_BEAT, metal: 'steel', tone: 'green', seconds: 'steel', foot: ['JAPAN 9SA5', '-00C0 R 2'], ring: { origin: 'A', box: null, code: null, serial: '000001', metal: 'ST.STEEL' } },
  SLGH029: { ...HI_BEAT, metal: 'titanium', tone: 'night', seconds: 'steel', foot: ['JAPAN 9SA5', '-00C0 R 2'], ring: { origin: 'A', box: 'A4', code: '9SA5-00M0', serial: '000001', metal: 'TITANIUM' } },
};
