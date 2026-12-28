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
// card over it or takes one away. The slant (0.5 of s) lays the edge of a card across a link at an angle, so it runs sideways too.
const ANGLES = `float a = degrees( atan( d.y, d.z ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) );`;

/** The body of a function of d, as kit/facet.js takes it. */
export const POLISH = `${ANGLES}
    float u = abs( a ) + 0.5 * s * ( a < 0.0 ? - 1.0 : 1.0 ) + 9.0 * sin( radians( 2.3 * a + 40.0 ) );
    float t = fract( ( u - 71.0 ) / 43.0 );
    // a soft box: from its brightest edge down to a grey, then the dark card, then the next box at once
    float v = mix( 1.95, 0.34, smoothstep( 0.02, 0.74, t ) );
    v = mix( v, 0.025, smoothstep( 0.7, 0.75, t ) * ( 1.0 - smoothstep( 0.945, 0.985, t ) ) );
    v = mix( v, 1.95, smoothstep( 0.945, 0.985, t ) );
    // thin light through the middle of the card: the bright line that a photographer's strip light leaves in a dark link
    v += 0.5 * exp( - pow( ( t - 0.86 ) / 0.013, 2.0 ) ) * smoothstep( - 0.2, 0.3, d.y );
    // to the sides, where the chamfers look: a wall with dark uprights
    float wall = mix( 0.03, 1.55, smoothstep( - 0.5, 0.42, sin( 7.4 * d.y + 6.1 * d.z + 1.1 * sign( d.x ) + 0.5 ) ) );
    v = mix( v, wall, smoothstep( 0.7, 0.86, abs( d.x ) ) );
    // straight out over the dial a dim grey, where a flat back or a rim looks
    return mix( v, 0.62, smoothstep( 0.965, 0.99, d.z ) );`;

/** The others as whole functions, as families/datejust/caselight.js and the map below take them. */
const whole = (body) => `\nfloat room( vec3 d ) { ${ANGLES} ${body} }`;
export const BAND = whole(`
    float up = abs( a ), t = fract( ( up - 60.0 + 0.2 * s ) / 52.0 );
    float v = mix( mix( 2.3, 0.3, smoothstep( 0.0, 0.8, t ) ), 2.3, smoothstep( 0.86, 1.0, t ) );
    v *= mix( 1.0, 0.72, smoothstep( 100.0, 150.0, up ) );
    return v * ( 1.0 - 0.004 * s ) * mix( 1.0, 0.6 + 0.5 * sin( 6.0 * d.y + 4.0 * d.z ), smoothstep( 0.7, 0.95, abs( d.x ) ) );`);
export const SATIN = whole(`
    float low = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) );
    float v = mix( 0.72, 1.5, smoothstep( 6.0, 70.0, low ) );
    v *= 1.0 + 0.5 * sin( radians( 3.6 * a + 1.8 * s + 30.0 ) );
    return v * mix( 1.0, 0.95 + 0.55 * sin( 5.0 * d.y + 3.0 * d.z + 0.8 ), smoothstep( 0.6, 0.9, abs( d.x ) ) );`);
export const RING = whole(`
    float low = length( d.xy ), turn = atan( d.x, d.y );
    float fan = 0.5 + 0.5 * cos( 2.0 * ( turn + 0.75 ) );          // light towards half past ten and half past four
    fan = fan * fan * ( 3.0 - 2.0 * fan );
    float v = mix( 1.1, mix( 0.28, 2.3, fan ), smoothstep( 0.05, 0.2, low ) );
    return v * ( 1.0 - 0.3 * smoothstep( 0.5, 0.95, low ) );`);
