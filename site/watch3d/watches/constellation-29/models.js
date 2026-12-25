// The versions Omega sells of the Constellation 29 mm without diamonds on the bezel, on 24 December 2026; the first is the default.
// Read off the maker's US pages: research/watch3d/constellation-small.md. The choices are shared by the sizes (families/constellation/faces.js).
import { axesFor } from '../../families/constellation/faces.js';

export const models = [
  { ref: '131.20.29.20.02.002', metal: 'yellow', dial: 'crystal' },
  { ref: '131.20.29.20.05.002', metal: 'yellow', dial: 'pearl' },
  { ref: '131.10.29.20.55.001', metal: 'steel', dial: 'pearl-diamonds' },
  { ref: '131.10.29.20.52.001', metal: 'steel', dial: 'silk-diamonds' },
  { ref: '131.20.29.20.55.001', metal: 'sedna', dial: 'pearl-diamonds' },
  { ref: '131.20.29.20.52.001', metal: 'sedna', dial: 'crystal-diamonds' },
  { ref: '131.20.29.20.53.002', metal: 'sedna', dial: 'aventurine-diamonds' },
  { ref: '131.20.29.20.55.002', metal: 'yellow', dial: 'pearl-diamonds' },
  { ref: '131.20.29.20.52.002', metal: 'yellow', dial: 'crystal-diamonds' },
  { ref: '131.20.29.20.58.001', metal: 'yellow', dial: 'champagne-diamonds' },
];
export const axes = axesFor(models);
