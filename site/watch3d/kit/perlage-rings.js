// Perlage ground in rings about a centre, as on a round plate: kit/finishes.js sets its spots in straight rows. The same light, scratches and dish; only where the spots lie is another.
// A spot lies over its neighbour farther out, and over the one before it in its own ring.
const ROWS = /vec2 base = floor\( d \/ s \);[\s\S]*?vec2 q = d - centre;/;
const RINGS = /* glsl */`float best = -1e9, near = floor( r / s + 0.5 ); vec2 centre = d;
    for ( int dk = -1; dk <= 1; dk ++ ) {
      float k = near + float( dk );
      if ( k < 0.0 ) continue;
      float n = max( 1.0, floor( 6.2831853 * k / uFinP.w + 0.5 ) ), at = atan( d.y, d.x ) / 6.2831853 * n - 0.5 * mod( k, 2.0 );
      for ( int di = -1; di <= 2; di ++ ) {
        float i = mod( floor( at ) + float( di ), n ), a = 6.2831853 * ( i + 0.5 * mod( k, 2.0 ) ) / n;
        vec2 c = k * s * vec2( cos( a ), sin( a ) );
        float order = - k * 512.0 - i;
        if ( distance( d, c ) < R && order > best ) { best = order; centre = c; }
      }
    }
    vec2 q = d - centre;`;

/** F: makeFinishes(M). pitch: mm from ring to ring. spot: a spot's radius in mm. along: how much wider the spots stand along a ring than the rings themselves. centre: [x, y] in the part's mm. */
export function ringedPerlage(F, { pitch = 1.1, spot = pitch, along = 1.15, ...o } = {}) {
  const m = F.perlage({ pitch, spot, stagger: along, ...o }), own = m.userData.finish, was = m.onBeforeCompile;
  m.onBeforeCompile = (s, renderer) => {
    was.call(m, s, renderer); const t = s.fragmentShader.replace(ROWS, RINGS);
    if (t === s.fragmentShader) console.warn('perlage-rings: kit/finishes.js has changed, its spots stay in rows');
    s.fragmentShader = t;
  };
  const key = `${own.key}-rings`; m.customProgramCacheKey = () => key;
  Object.assign(own, { hook: m.onBeforeCompile, key });
  return m;
}
