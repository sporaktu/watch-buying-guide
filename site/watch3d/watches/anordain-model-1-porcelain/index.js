// The anOrdain Model 1 Porcelain, 38 mm: what the stage needs to know about it. Its case, hands, strap, back and movement are
// the Model 1's own code (assemble.js and the parts it names), its dial is dial.js.
import { MEDIUM, makeDims } from './dims.js';
import { assemble } from './assemble.js';
import { HANDS } from './hand-shapes.js';

// The maker's page sells it with two movements. The plain G101 has a solid screwed back, the A1 (their decorated G101) a
// glass one: "Those fitted with an SW210 or G101 come with a solid case back" (anordain.com, FAQs).
const axes = [{ id: 'movement', name: 'Movement', choices: [
  { id: 'g101', name: 'G101, solid back', phrase: 'La Joux-Perret G101 with a solid steel back' },
  { id: 'a1', name: 'A1, display back', phrase: 'A1, anOrdain\'s decorated G101, with a display back' },
] }];
const models = [{ ref: 'G101', movement: 'g101', glass: false }, { ref: 'A1', movement: 'a1', glass: true }];

export const about = {
  id: 'anordain-model-1-porcelain',
  label: '3D model of a polished steel watch with a glossy white porcelain dial, blue calligraphic numerals and blued steel hands, on a black leather strap. The caption below names the movement. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the anOrdain Model 1 Porcelain, 38 mm.',
  options: { axes, models, refs: false },
};

const look = {
  hand: 0x0f467e, handEdge: 0x1f70b4,                       // thermally blued steel
  leather: 0x17171a, thread: 0x0d0d0f, lining: 0xc4a48c,    // smooth black calf, black waxed thread, tan lining
  hands: HANDS,
  strap: { width: 18, end: 16 },                            // strapband.js knows the rest
};

/** frozen: the time is pinned for a screenshot. model: the version to wear, one of models (the first by default). */
export const build = (given) => assemble({ id: about.id, D: makeDims(MEDIUM), look, models, dial: ['dial', () => import('./dial.js'), 'buildDial'] }, given);
