// The versions of the Cape Cod 41 mm, that Hermès lists, by its own references; the first is the default. None has stones. Where each was seen:
// research/watch3d/cape-cod.md. The words for the choices are the family's (choices.js).
// clasp: the automatics close with a folding clasp, the others with a pin buckle.
import { axesOf } from '../../families/cape-cod/choices.js';

export const models = [
  { ref: 'W044344WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'barenia' },
  { ref: 'W044350WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'etoupe' },
  { ref: 'W044347WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'black-barenia' },
  { ref: 'W055346WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'navy' },
  { ref: 'W055436WW00', metal: 'steel', dial: 'silver', tour: 'single', strap: 'black-alligator' },
  { ref: 'W055453WW00', metal: 'steel', dial: 'waffle', tour: 'single', strap: 'etoupe', clasp: 'folding' },
  { ref: 'W403851WW00', metal: 'steel', dial: 'waffle', tour: 'single', strap: 'green-alligator', clasp: 'folding' },
  { ref: 'W055360WW00', metal: 'steel', dial: 'waffle', tour: 'single', strap: 'havana-alligator', clasp: 'folding' },
  { ref: 'W055461WW00', metal: 'steel', dial: 'waffle', tour: 'single', strap: 'navy-alligator', clasp: 'folding' },
  { ref: 'W408196WW00', metal: 'titanium', dial: 'anthracite', tour: 'single', strap: 'rubber-black', clasp: 'folding' },
  { ref: 'W408275WW00', metal: 'titanium', dial: 'anthracite', tour: 'single', strap: 'rubber-blue', clasp: 'folding' },
  { ref: 'W408276WW00', metal: 'titanium', dial: 'anthracite', tour: 'single', strap: 'rubber-yellow', clasp: 'folding' },
  { ref: 'W408277WW00', metal: 'titanium', dial: 'anthracite', tour: 'single', strap: 'rubber-orange', clasp: 'folding' },
];
export const axes = axesOf(models);
