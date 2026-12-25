// The versions of the Cape Cod Mini, 27 mm, that Hermès lists, by its own references; the first is the default. None has stones. Where each was seen:
// research/watch3d/cape-cod.md. The words for the choices are the family's (choices.js).
// leather: where the strap has another thread than the color of that name has elsewhere.
import { axesOf } from '../../families/cape-cod/choices.js';

export const models = [
  { ref: 'W408339WW00', metal: 'steel', dial: 'sun-silver', tour: 'single', strap: 'barenia' },
  { ref: 'W408330WW00', metal: 'steel', dial: 'sun-silver', tour: 'double', strap: 'barenia' },
  { ref: 'W408329WW00', metal: 'steel', dial: 'sun-silver', tour: 'double', strap: 'etoupe' },
  { ref: 'W408302WW00', metal: 'steel', dial: 'sun-silver', tour: 'single', strap: 'gris-perle' },
  { ref: 'W408304WW00', metal: 'steel', dial: 'sun-etoupe', tour: 'single', strap: 'etoupe', leather: 'etoupe-tonal' },
  { ref: 'W408308WW00', metal: 'steel', dial: 'sun-slate', tour: 'single', strap: 'slate' },
  { ref: 'W408307WW00', metal: 'gold', dial: 'sun-red', tour: 'single', strap: 'rouge-h' },
  { ref: 'W408310WW00', metal: 'gold', dial: 'sun-gold', tour: 'single', strap: 'gold-goat' },
  { ref: 'W408355WW00', metal: 'gold', dial: 'sun-gold', tour: 'double', strap: 'gold-goat' },
];
export const axes = axesOf(models);
