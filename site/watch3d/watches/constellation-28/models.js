// The versions Omega sells of the Constellation 28 mm without diamonds on the bezel, on 24 December 2026; the first is the default.
// Read off the maker's US pages: research/watch3d/constellation-small.md. The choices are shared by the sizes (families/constellation/faces.js).
import { axesFor } from '../../families/constellation/faces.js';

export const models = [
  { ref: '131.10.28.60.05.001', metal: 'steel', dial: 'pearl' },
  { ref: '131.10.28.60.01.001', metal: 'steel', dial: 'black' },
  { ref: '131.10.28.60.02.002', metal: 'steel', dial: 'silver' },
  { ref: '131.10.28.60.03.002', metal: 'steel', dial: 'peacock' },
  { ref: '131.10.28.60.03.001', metal: 'steel', dial: 'sky' },
  { ref: '131.10.28.60.11.001', metal: 'steel', dial: 'blush' },
  { ref: '131.20.28.60.05.001', metal: 'sedna', dial: 'pearl' },
  { ref: '131.20.28.60.05.002', metal: 'yellow', dial: 'pearl' },
  { ref: '131.10.28.60.55.001', metal: 'steel', dial: 'pearl-diamonds' },
  { ref: '131.10.28.60.52.001', metal: 'steel', dial: 'silk-diamonds' },
  { ref: '131.10.28.60.60.001', metal: 'steel', dial: 'green-diamonds' },
  { ref: '131.10.28.60.60.002', metal: 'steel', dial: 'purple-diamonds' },
  { ref: '131.20.28.60.55.001', metal: 'sedna', dial: 'pearl-diamonds' },
  { ref: '131.20.28.60.55.002', metal: 'yellow', dial: 'pearl-diamonds' },
  { ref: '131.20.28.60.58.001', metal: 'yellow', dial: 'champagne-diamonds' },
];
export const axes = axesFor(models);
