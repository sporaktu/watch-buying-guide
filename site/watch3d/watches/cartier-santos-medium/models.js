// The versions Cartier sells of the Santos de Cartier medium, the first is the default. Where each was found: research/watch3d/cartier-santos.md.
import { axesOf, twice } from '../../families/santos/models.js';

export const axes = axesOf(['steel', 'two', 'yellow'], ['silver', 'green', 'blue', 'patent'], ['bracelet', 'strap']);

export const models = twice([
  { ref: 'WSSA0029', metal: 'steel', dial: 'silver', leather: 'tan' },
  { ref: 'WSSA0063', metal: 'steel', dial: 'blue', leather: 'blue' },
  { ref: 'WSSA0061', metal: 'steel', dial: 'green', leather: 'green' },
  { ref: 'WSSA0107', metal: 'steel', dial: 'patent', leather: 'charcoal' },
  { ref: 'W2SA0016', metal: 'two', dial: 'silver', leather: 'brown' },
  { ref: 'WGSA0030', metal: 'yellow', dial: 'silver', leather: 'burgundy' },
]);
