// The President bracelet by itself, for tools/watch3d-loopcheck.mjs (FILE=president.js), which reads it without a page.
import president from '../../families/datejust/president.js';
import { size } from './dims.js';

export const { PRESIDENT: BRACELET, buildPresident: buildBracelet } = size.part(president);
