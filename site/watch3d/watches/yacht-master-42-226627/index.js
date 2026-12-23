// The Rolex Yacht-Master 42 in the versions Rolex sells (models.js), by default in RLX titanium, ref. 226627-0001:
// what the stage needs to know about it. How it is built is shared by the Yacht-Master's sizes (site/watch3d/families/yacht-master/);
// its measurements are in dims.js.
import { yachtMaster } from '../../families/yacht-master/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'yacht-master-42-226627',
  name: 'Rolex Yacht-Master 42',
  label: '3D model of a watch in titanium or in gold, with a raised scale on its bezel. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s grip edge to turn it a minute, or drag the edge round.',
  caption: 'After the Rolex Yacht-Master 42, ref. 226627.',
  options: { axes, models },
};

export const build = yachtMaster(size, models);
