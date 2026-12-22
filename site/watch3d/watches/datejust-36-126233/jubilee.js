// The Jubilee bracelet by itself, for tools/watch3d-loopcheck.mjs (FILE=jubilee.js), which reads it without a page.
import jubilee from '../../families/datejust/jubilee.js';
import { size } from './dims.js';

export const { JUB: BRACELET, buildJubilee: buildBracelet } = size.part(jubilee);
