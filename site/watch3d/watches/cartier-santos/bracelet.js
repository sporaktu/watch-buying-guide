// The bracelet of this size, built on its own: tools/watch3d-loopcheck.mjs reads it here. The page builds it by way of index.js.
import makeBracelet from '../../families/santos/bracelet.js';
import { size } from './dims.js';

export const { BRACELET, buildBracelet } = size.part(makeBracelet);
