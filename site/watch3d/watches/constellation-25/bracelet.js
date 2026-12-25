// The Constellation 25's bracelet by itself, for tools/watch3d-loopcheck.mjs, which builds it in node: the family's bracelet at this size.
import bracelet from '../../families/constellation/bracelet.js';
import { size } from './dims.js';

export const { BRACELET, buildBracelet } = size.part(bracelet);
