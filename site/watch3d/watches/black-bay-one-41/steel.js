// The Black Bay One's steel. Nearly all one sees of it is mirror polish: flanks, bevels, bezel, crown, rows 2 to 4, the sides of the links and
// of the clasp. In the kit's own rooms that polish was dark grey (a flank 21 to 36 of 255, the bezel 124) and the watch looked like titanium.
// So it wears the Tudors' steel (families/tudor/steel.js), whose polish has pale rooms of its own to mirror, and its bezel one more, here.
import { POLISH_LIGHT, lightFor, makeSteel as tudorSteel } from '../../families/tudor/steel.js';
import { golden, twin } from '../../families/datejust/finish.js';
import { YELLOW } from '../../families/tudor/gold.js';

// The bezel's slope. Seen from the front it mirrors one ring of directions, 72 degrees off the view, so what it shows goes round it like a
// clock [R, front picture, 144 greys from 3 o'clock on, anticlockwise]: a black wedge from 1.10 to 2.20, black again from 9.10 back to 8, pale elsewhere.
const CLOCK = 'kllllib52011uuuuuutuutsrrrrrttuvvvvvvvvvusrqqpoonmmlkkjihgffeedcba98642000000000000000acdefgijlmoppqqqqrrrrqqqqrrqqqqqqqqqqqqqqqqqqqqqqqppnmkkkk';
const BEZEL = `
const float CLOCK[ 144 ] = float[ 144 ]( ${[...CLOCK].map((c) => Math.max(0.02, lightFor(parseInt(c, 36) / 35 * 255) / POLISH_LIGHT).toFixed(3)).join(', ')} );
float room( vec3 d ) {
  float at = degrees( atan( d.y, d.x ) ) / 2.5 + 144.0; int i = int( floor( at ) );
  float v = mix( CLOCK[ i % 144 ], CLOCK[ ( i + 1 ) % 144 ], fract( at ) );
  v = mix( 1.0, v, smoothstep( 0.2, 0.4, length( d.xy ) ) );
  return v * mix( 0.6, 1.0, smoothstep( - 0.8, 0.0, d.z ) );
}`;

/** The kit's materials with this watch's steel in their places, also as M.flank and M.bezel. gold(): the yellow gold twins. */
export function makeSteel(M, renderer, keep) {
  const steel = tudorSteel(M, renderer, keep, { bezel: BEZEL });
  let hands = null;
  return {
    M: steel.M,
    /** polished: hands and frames, the kit's polish in gold. polishedAO: crown and links. bezel. */
    gold() {
      if (!hands) { hands = golden(twin(M.polished), 'yellow', null, YELLOW); hands.name = 'one gold'; keep(hands); }
      const { polishedAO, bezel } = steel.gold(['polishedAO', 'bezel']);
      return { polished: hands, polishedAO, bezel };
    },
    dispose() { if (hands) hands.dispose(); steel.dispose(); },
  };
}
