// The anOrdain Model 1 Plum Fumé, 41 mm: the Model 1's own code (../anordain-model-1-porcelain) given this watch's size, hands,
// colours and dial.
import { makeDims } from '../anordain-model-1-porcelain/dims.js';
import { assemble } from '../anordain-model-1-porcelain/assemble.js';
import { LARGE, COMPASS } from './large.js';

// The page opens on the hand-wound Sellita under a solid back; with the A1 the back is glass ("Those fitted with an SW210 or
// G101 come with a solid case back", anordain.com, FAQs).
const axes = [{ id: 'movement', name: 'Movement', choices: [
  { id: 'sw210', name: 'SW210, solid back', phrase: 'hand-wound Sellita SW210 with a solid steel back' },
  { id: 'a1', name: 'A1, display back', phrase: 'A1, anOrdain\'s decorated G101, with a display back' },
] }];
const models = [{ ref: 'SW210', movement: 'sw210', glass: false }, { ref: 'A1', movement: 'a1', glass: true }];

export const about = {
  id: 'anordain-model-1-plum-fume',
  label: '3D model of a polished steel watch with a translucent plum enamel dial that darkens toward the edge, gold numerals and straw-colored steel hands, on a black cordovan strap. The caption below names the movement. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the anOrdain Model 1 Plum Fum\u00e9, 41 mm.',
  options: { axes, models, refs: false },
};

const look = {
  hand: 0xa8875c, handEdge: 0xd9bd92, pin: 0xe0b85c,        // steel heated to straw round a yellow pinion
  leather: 0x141315, thread: 0x0c0c0d, lining: 0xc4a48c, shine: true,     // black shell cordovan: no pores, more polish
  ring: 0x9d948d,                                           // the ring under the glass, grey here: (138, 130, 124) in the maker's front picture
  hands: COMPASS,
  strap: { width: 20, end: 18 },
};

export const build = (given) => assemble({ id: about.id, D: makeDims(LARGE), look, models, dial: ['dial', () => import('./dial.js'), 'buildDial'] }, given);
