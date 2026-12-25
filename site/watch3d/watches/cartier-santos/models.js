// The versions Cartier sells of the Santos de Cartier large, the first is the default. Where each was found: research/watch3d/cartier-santos.md.
import { axesOf, twice } from '../../families/santos/models.js';

export const axes = axesOf(['steel', 'two', 'yellow', 'rose', 'black', 'titanium'], ['silver', 'green', 'blue', 'black', 'gray', 'matte'], ['bracelet', 'rubber', 'strap']);

export const models = twice([
  { ref: 'WSSA0018', metal: 'steel', dial: 'silver', leather: 'tan' },
  { ref: 'WSSA0071', metal: 'steel', dial: 'blue', leather: 'blue' },
  { ref: 'WSSA0062', metal: 'steel', dial: 'green', leather: 'green' },
  { ref: 'WSSA0096', metal: 'steel', dial: 'black', leather: 'slate' },
  { ref: 'W2SA0009', metal: 'two', dial: 'silver', leather: 'brown' },
  { ref: 'W2SA0030', metal: 'two', dial: 'gray', leather: 'gray' },
  { ref: 'WGSA0029', metal: 'yellow', dial: 'silver', leather: 'espresso' },
  { ref: 'WGSA0018', metal: 'rose', dial: 'silver', leather: 'gray' },
  { ref: 'WSSA0039', metal: 'black', dial: 'matte', band: 'rubber', leather: 'black' },
  { ref: 'WSSA0089', metal: 'titanium', dial: 'silver', leather: 'slate' },
]);
