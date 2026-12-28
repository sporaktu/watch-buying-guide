// What the steel of a Supersede mirrors: three rooms, each a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to
// 12, +X to 3). They stand still while the camera goes round, so their lights and darks slide over the metal as the watch turns.
//
//   POLISH  the polished faces: the centre links, the chamfers, the bezel's band. Soft boxes with crisp dark cards between them
//   BAND    the brushed links and the clasp: one soft box after another
//   SATIN   the brushed case
//   RING    the brushed bezel ring and case back ring, whose grain runs round: two fans of light
//
// The links of the draped band look one after another round a circle: seen from the front the bar in the end link from 86 to 88 degrees of a,
// the next from 85 to 110, then 115 to 142 and 148 to 178, all the same towards 6 (tools: the ray sums in NOTES.md). So each bar
// spans some 25 degrees, falls from light to grey away from the case as on the maker's front picture, and one turn of 10 degrees brings a dark
// card over it or takes one away. The slant (1.05 of s) lays the edge of a card across a link at an angle, so it runs sideways too.
const ANGLES = `float a = degrees( atan( d.y, d.z ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) );`;

/** A bar's rounded edge turns through half the room in three or four dots, and one look a dot would draw it as a row of stitches: where the room runs that
 *  fast, eight looks spread over the dot are averaged. The body of a function of d, as kit/facet.js takes it; `core` works out v for the direction d. */
const averaged = (core) => `vec3 mid = d, dx = dFdx( d ), dy = dFdy( d ); float all = 0.0;
    int looks = max( dot( dx, dx ), dot( dy, dy ) ) > 0.0004 ? 8 : 1;
    for ( int i = 0; i < looks; i ++ ) {
      float k = float( i ), p = looks == 1 ? 0.0 : ( k + 0.5 ) / 8.0 - 0.5, q = looks == 1 ? 0.0 : fract( ( k + 0.5 ) * 0.375 + 0.0625 ) - 0.5;
      d = normalize( mid + dx * p + dy * q );
      ${core}
      all += v;
    }
    return all / float( looks );`;

// `away`: straight down through the watch the two halves of the room meet, 12's and 6's. Rounded over 20 degrees, or a card bends there like a chevron.
export const POLISH = averaged(`${ANGLES}
      float away = 180.0 - abs( a ), u = 180.0 - sqrt( away * away + 400.0 ) + 1.05 * s * sin( radians( a ) ) + 5.0 * sin( radians( 2.3 * a + 40.0 ) );
      float t = fract( ( u - 70.0 ) / 43.0 );
      // a soft box: from its brightest edge down to a grey, then the dark card, then the next box at once
      float v = mix( 1.95, 0.3, smoothstep( 0.08, 0.74, t ) );
      v = mix( v, 0.025, smoothstep( 0.71, 0.75, t ) * ( 1.0 - smoothstep( 0.945, 0.98, t ) ) );
      v = mix( v, 1.95, smoothstep( 0.945, 0.98, t ) );
      // a strip light through the middle of the card: the bright line in a dark link
      v += 0.5 * exp( - pow( ( t - 0.86 ) / 0.013, 2.0 ) ) * smoothstep( - 0.2, 0.3, d.y );
      // to the sides, where the chamfers look: a wall with dark uprights
      float wall = mix( 0.03, 1.55, smoothstep( - 0.5, 0.42, sin( 7.4 * d.y + 6.1 * d.z + 1.1 * sign( d.x ) + 0.5 ) ) );
      v = mix( v, wall, smoothstep( 0.7, 0.86, abs( d.x ) ) );
      // straight out over the dial a dim grey, where a flat back or a rim looks
      v = mix( v, 0.62, smoothstep( 0.965, 0.99, d.z ) );`);

/** For the bezel's teeth, 120 small lands that look outwards all round: bright and dark uprights round the watch, lit from 12, so the tone runs from land to land. */
export const TEETH = averaged(`float turn = atan( d.x, d.y );
      float v = mix( 0.03, 1.7, smoothstep( - 0.75, 0.75, sin( 5.0 * turn + 3.4 * d.z + 0.6 ) + 0.4 * dot( d.xy, vec2( - 0.34, 0.94 ) ) ) );
      v = mix( v, 0.12, smoothstep( 0.8, 0.95, d.z ) );`);

/** The others as whole functions, as families/datejust/caselight.js and the map below take them. */
const whole = (body) => `\nfloat room( vec3 d ) { ${ANGLES} ${body} }`;
export const BAND = whole(`
    float up = abs( a ), t = fract( ( up - 60.0 + 0.2 * s ) / 52.0 );
    float v = mix( mix( 3.1, 0.75, smoothstep( 0.0, 0.8, t ) ), 3.1, smoothstep( 0.86, 1.0, t ) );
    v *= mix( 1.0, 0.72, smoothstep( 100.0, 150.0, up ) );
    return v * ( 1.0 - 0.004 * s ) * mix( 1.0, 0.6 + 0.5 * sin( 6.0 * d.y + 4.0 * d.z ), smoothstep( 0.7, 0.95, abs( d.x ) ) );`);
export const SATIN = whole(`
    float low = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) );
    float v = mix( 1.1, 2.1, smoothstep( 6.0, 70.0, low ) );
    v *= 1.0 + 0.5 * sin( radians( 3.6 * a + 1.8 * s + 30.0 ) );
    return v * mix( 1.0, 0.95 + 0.55 * sin( 5.0 * d.y + 3.0 * d.z + 0.8 ), smoothstep( 0.6, 0.9, abs( d.x ) ) );`);
export const RING = whole(`
    float low = length( d.xy ), turn = atan( d.x, d.y );
    float fan = 0.5 + 0.5 * cos( 2.0 * ( turn + 0.75 ) );          // light towards half past ten and half past four
    fan = fan * fan * ( 3.0 - 2.0 * fan );
    float v = mix( 1.1, mix( 0.45, 3.6, fan ), smoothstep( 0.04, 0.17, low ) );
    return v * ( 1.0 - 0.3 * smoothstep( 0.5, 0.95, low ) );`);
