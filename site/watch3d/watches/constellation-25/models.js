// The versions Omega sells of the Constellation 25 mm without diamonds on the bezel, on 24 December 2026; the first is the default.
// Read off the maker's US pages: research/watch3d/constellation-small.md. The choices are shared by the sizes (families/constellation/faces.js).
import { axesFor } from '../../families/constellation/faces.js';

export const models = [
  { ref: '131.10.25.60.02.002', metal: 'steel', dial: 'silver-sedna' },
  { ref: '131.10.25.60.52.001', metal: 'steel', dial: 'silk-diamonds' },
  { ref: '131.10.25.60.53.001', metal: 'steel', dial: 'aventurine-diamonds' },
  { ref: '131.20.25.60.55.001', metal: 'sedna', dial: 'pearl-diamonds' },
  { ref: '131.20.25.60.55.002', metal: 'yellow', dial: 'pearl-diamonds' },
];
export const axes = axesFor(models);
