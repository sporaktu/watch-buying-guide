// The three-row Oyster of the GMT-Master II: the shared bracelet (site/watch3d/families/datejust/bracelet.js) in this watch's
// measures (oyster-size.js). Its clasp is oyster-clasp.js. FILE=oyster.js tools/watch3d-loopcheck.mjs reads it without a page.
import bracelet from '../../families/datejust/bracelet.js';
import { size } from './oyster-size.js';

export const { BRACELET, buildBracelet } = size.part(bracelet);
