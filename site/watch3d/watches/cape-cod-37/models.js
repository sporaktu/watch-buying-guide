// The versions of the Cape Cod Large, 37 mm, that Hermès lists, by its own references; the first is the default. None has stones. Where each was seen:
// research/watch3d/cape-cod.md. The words for the choices are the family's (choices.js).
import { axesOf } from '../../families/cape-cod/choices.js';

export const models = [
  { ref: 'W043640WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'etoupe' },
  { ref: 'W043638WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'barenia' },
  { ref: 'W043651WW00', metal: 'steel', dial: 'silver', tour: 'double', strap: 'etoupe' },
  { ref: 'W043653WW00', metal: 'steel', dial: 'silver', tour: 'double', strap: 'barenia' },
];
export const axes = axesOf(models);
