// What the steel of a Royal mirrors. A polished face reads as a mirror because it shows light and dark side by side with a hard edge between them: on
// photographs one flat of the bezel is white and the next one black, the clasp is half white and half black, and a long black band runs down the
// flank [R]. So each kind of face has a room of its own here, a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12,
// +X to 3), drawn as white soft boxes between black cards. The rooms stand still while the camera goes round, so the edges run over the metal as it turns.
//
//   LINKS  what bends along the band or round the crown: the slim rows, the clasp's cover, the crown
//   FLANK  the case's upright walls
//   SIDES  the sides of the bracelet and of the clasp
//   LANDS  what lies round the dial: the bezel's flats and ribs, its bevels, the ring inside it
//   RIBS   the same with half the contrast, for the notches between the flats
//   FACE   small flat tops: applied numerals, the hands' hubs. White from straight ahead and from the opening view, or steel numerals are lost on a dark dial. The hands and sticks take the kit's own room for them (kit/facet.js)
//   BAND, SATIN   the brushed links, and the brushed case: broad and soft, a step under the polish, so that the two never read alike
const ANGLES = 'float a = degrees( atan( d.y, d.z ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) );';

/** On the wrist kit/facet.js shows less than half of a metal's own room, over a place that is dimmer than the display case: there the lights are this much stronger. */
const WORN = 1.7;                  // [E] beside the Datejust and the Supersede on the same wrist
export const worn = (room) => room.replace(/return ([^;]+);\s*$/, (_, sum) => `return ( ${sum} ) * mix( 1.0, ${WORN.toFixed(2)}, cutThrough );`);

/** Where a small face turns through much of the room in three or four dots, one look a dot would draw a row of stitches: eight looks are averaged there. */
const averaged = (core) => worn(`vec3 mid = d, dx = dFdx( d ), dy = dFdy( d ); float all = 0.0;
    int looks = max( dot( dx, dx ), dot( dy, dy ) ) > 0.0004 ? 8 : 1;
    for ( int i = 0; i < looks; i ++ ) {
      float k = float( i ), p = looks == 1 ? 0.0 : ( k + 0.5 ) / 8.0 - 0.5, q = looks == 1 ? 0.0 : fract( ( k + 0.5 ) * 0.375 + 0.0625 ) - 0.5;
      d = normalize( mid + dx * p + dy * q );
      ${core}
      all += v;
    }
    return all / float( looks );`);

// One slim piece's top turns through some 30 degrees of this room and its round ends through the rest, so with 38 degrees from box to box each shows a white
// stretch, a black one and the edge between. The slant lays that edge across the piece. `away`: the halves of 12 and 6 join smoothly behind the watch.
export const LINKS = averaged(`${ANGLES}
      float away = 180.0 - abs( a ), u = 180.0 - sqrt( away * away + 400.0 ) + 0.9 * s * sin( radians( a ) ) + 4.0 * sin( radians( 2.7 * a + 70.0 ) );
      float t = fract( ( u - 58.0 ) / 38.0 );
      float v = mix( 1.9, 0.5, smoothstep( 0.06, 0.56, t ) );
      v = mix( v, 0.028, smoothstep( 0.46, 0.66, t ) );
      v = mix( v, 1.9, smoothstep( 0.9, 0.985, t ) );
      float wall = mix( 0.03, 1.5, smoothstep( - 0.12, 0.12, sin( 6.2 * d.y + 5.3 * d.z + 1.1 * sign( d.x ) + 0.4 ) ) );
      v = mix( v, wall, smoothstep( 0.72, 0.84, abs( d.x ) ) );
      v = mix( v, 0.62, smoothstep( 0.965, 0.99, d.z ) );`);

// A flank is bowed by a few degrees from its top edge to its foot, so an edge that follows the height runs along it, and the slope of d.y takes it slowly
// from one side to the other: one long sweep from white through grey into black, as on the press picture of the crown side [R].
export const FLANK = averaged(`
      float t = fract( ( d.z + 0.5 * d.y + 0.05 * sin( 3.0 * d.y + 1.0 ) ) / 1.05 + 0.2 );
      float v = mix( 1.7, 0.3, smoothstep( 0.02, 0.56, t ) );
      v = mix( v, 0.035 + 0.16 * smoothstep( 0.68, 0.95, t ), smoothstep( 0.52, 0.6, t ) );
      v = mix( v, 1.7, smoothstep( 0.955, 0.995, t ) );`);

// The sides of the links stand upright one behind the other: dark on photographs, but each shades softly from its one end to the other [R].
export const SIDES = averaged(`
      float t = 0.5 + 0.5 * sin( 5.0 * d.y + 4.0 * d.z - 0.35 );
      float v = mix( 0.08, 0.75, t * t * ( 3.0 - 2.0 * t ) );`);

// The flats look out in a ring, one every 15 degrees, and follow each other round it: long swells from white to black and back, three of them, each over some
// four flats, so that every flat carries a part of the way and the ring stays one piece [R]. The dark side of a swell is steeper than the light one. d.z slants them, so a tilt moves them too.
export const LANDS = averaged(`float turn = atan( d.x, d.y );
      float w = sin( 3.0 * turn + 1.0 + 1.6 * d.z + 0.5 * sin( 2.0 * turn + 0.6 ) ) + 0.35 * sin( turn - 0.7 ) + 0.3 * dot( d.xy, vec2( - 0.34, 0.94 ) ) + 0.12;
      float v = 0.035 + 0.5 * smoothstep( - 0.85, 0.15, w ) + 1.15 * smoothstep( 0.0, 0.95, w );
      v = mix( v, 0.62, smoothstep( 0.955, 0.985, d.z ) );`);

/** For a broad flat mirror, the clasp's cover: the display case's lamps, points on every curved part, stand in it as round discs. A material that takes `share` of the case (finish.js) gets its own room back in full with this. */
export const lessCase = (room, share) => room.replace(/return ([^;]+);\s*$/, (_, sum) => `return ( ${sum} ) * mix( 1.0, ${(1 / share).toFixed(2)}, cutPlace * ( 1.0 - cutThrough ) );`);

// The ribs of the notches turn through the same swells five times in two millimetres: with half their contrast they stay a grey comb with pale crests [R].
export const RIBS = LANDS.replace('all += v;', 'all += mix( 0.34, v, 0.5 );');

export const FACE = worn(`float up = dot( d.xy, vec2( - 0.34, 0.94 ) ), over = dot( d.xy, vec2( 0.94, 0.34 ) );
    return mix( 0.07, 1.25, smoothstep( - 0.66, - 0.26, up + 0.35 * over ) ) * mix( 1.0, 0.62, smoothstep( 0.25, 0.7, up ) );`);

/** As whole functions, for the map in the studio light and for keepLight() (families/datejust/caselight.js) in the display case. */
const whole = (body) => `\nfloat room( vec3 d ) { ${ANGLES} ${body} }`;
export const BAND = whole(`
    float up = abs( a ), t = fract( ( up - 48.0 + 0.2 * s ) / 46.0 );
    float v = mix( mix( 2.9, 0.8, smoothstep( 0.0, 0.8, t ) ), 2.9, smoothstep( 0.84, 1.0, t ) );
    v *= mix( 1.0, 0.8, smoothstep( 100.0, 150.0, up ) );
    return v * mix( 1.0, 0.7 + 0.4 * sin( 6.0 * d.y + 4.0 * d.z ), smoothstep( 0.7, 0.95, abs( d.x ) ) );`);
export const SATIN = whole(`
    float turn = atan( d.x, d.y ), low = length( d.xy );
    float fan = 0.5 + 0.5 * sin( 2.0 * turn + 2.3 + 1.5 * d.z );
    float v = mix( 1.9, mix( 0.8, 3.3, fan * fan * ( 3.0 - 2.0 * fan ) ), smoothstep( 0.1, 0.6, low ) ) * ( 1.0 + 0.14 * low * sin( 5.0 * turn + 3.0 * d.z ) );
    return v * mix( 1.0, 0.8, smoothstep( 0.1, 0.8, - d.z ) );`);
