// The bracelet by itself, for tools/watch3d-loopcheck.mjs, which reads it without a page.
import bracelet from '../../families/oyster-perpetual/bracelet.js';
import { size } from './dims.js';

export const { BRACELET, buildBracelet } = size.part(bracelet);
