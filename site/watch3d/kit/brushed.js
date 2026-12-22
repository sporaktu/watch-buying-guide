// Brushed metal that mirrors the room. Every scratch is a tiny groove, so a brushed face still reflects what is round it:
// nearly sharp along the grain, and drawn out into a long soft streak across it.
//
// three.js cannot show that by itself. For an anisotropic material it reads the room once, blurred by the full roughness
// in every direction alike, so the steel came out as an even grey: matt. BrushedMaterial reads the room TAPS times
// instead, along a line across the grain, each time only lightly blurred, and adds the readings up.
//   roughness   the blur along the grain, which every reading shares: how fuzzy an edge in the room looks
//   anisotropy  how far the streak runs across the grain (three.js works both widths out from the two numbers)
// Lamps are left as they are: three.js already draws them stretched. A flat face that catches one head-on would go blank
// white, so the light is held back smoothly from KNEE up and never passes TOP. That is done before the colour of the steel
// and its scratches is counted, so the grain shows on the brightest face too.
//
// Close up, the light on one scratch is a line far thinner than a pixel. Read at one point a pixel it is caught in one row
// and missed in the next, and the grain breaks up into rows of dots. So GRAIN takes the scratches' slope over the whole
// pixel, and WIDEN gives the slopes it averaged away back as a wider streak: the line stays whole, and as bright in all.
//
// It is a class and not an onBeforeCompile, because watches copy the kit's steel and put an onBeforeCompile of their own
// on the copy; a copy of this one stays brushed. The shader's own text is changed once, behind BRUSHED_ROOM, so every
// other material is drawn as before. If a new three.js words that line differently, steel falls back to the matt look and
// the console says so, which fails tools/watch3d-shots.sh.
import * as THREE from '../vendor/three.module.js';

const TAPS = 13;
const KNEE = 1, TOP = 2.1;   // the light coming off the face, where 1 is a white wall; steel sends back about half

/** The readings: x, how far the scratch's slope is from the face's, over the spread; y, the gap to the next one.
 *  Each stands for an equal share of the light: they are the quantiles of a GGX surface's slopes along one line. */
const taps = Array.from({ length: TAPS }, (_, i) => {
  const at = u => { const q = 2 * u - 1; return q / Math.sqrt(1 - q * q); };
  return [at((i + 0.5) / TAPS), at(Math.min((i + 1) / TAPS, 0.97)) - at(Math.max(i / TAPS, 0.03))];
});

// The slope runs across the grain, so it is read along the one direction on the screen in which the grain changes fastest:
// five points, half a pixel apart, the middle one counting most.
const GRAIN = `
#if defined( BRUSHED_ROOM ) && defined( USE_NORMALMAP_TANGENTSPACE )
	{
		vec2 px = dFdx( vNormalMapUv ), py = dFdy( vNormalMapUv ), rise = vec2( px.y, py.y );
		vec2 pixel = ( px * rise.x + py * rise.y ) / max( length( rise ), 1e-9 );
		vec4 sum = vec4( 0.0 );
		for ( int i = - 2; i <= 2; i ++ ) {
			vec3 grain = texture2D( normalMap, vNormalMapUv + pixel * 0.5 * float( i ) ).xyz * 2.0 - 1.0;
			vec2 slope = grain.xy / max( grain.z, 0.05 ) * normalScale;
			sum += vec4( slope, slope.y * slope.y, 1.0 ) * ( 3.0 - abs( float( i ) ) );
		}
		sum /= sum.w;
		normal = normalize( tbn * vec3( sum.xy, 1.0 ) );
		brushedSpread = max( sum.z - sum.y * sum.y, 0.0 );
	}
#endif
`;
const WIDEN = `
#if defined( BRUSHED_ROOM ) && defined( USE_ANISOTROPY )
	material.alphaT = min( sqrt( pow2( material.alphaT ) + 2.0 * brushedSpread ), 1.0 );
#endif
`;

const PARS = `
#ifdef BRUSHED_ROOM
	float brushedSpread = 0.0;   // the variance of the scratches' slopes inside this pixel
#endif
#if defined( BRUSHED_ROOM ) && defined( USE_ENVMAP ) && defined( USE_ANISOTROPY )
	const vec2 BRUSHED_TAPS[ ${TAPS} ] = vec2[ ${TAPS} ]( ${taps.map(t => `vec2( ${t[0].toFixed(5)}, ${t[1].toFixed(5)} )`).join(', ')} );
	vec3 getBrushedRadiance( const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial m ) {
		vec3 across = normalize( m.anisotropyT - normal * dot( m.anisotropyT, normal ) );
		float along = pow2( m.roughness );
		vec4 sum = vec4( 0.0 );
		for ( int i = 0; i < ${TAPS}; i ++ ) {
			vec3 n = normalize( normal + across * ( BRUSHED_TAPS[ i ].x * m.alphaT ) );
			// Far out the readings stand further apart, so each is blurred enough to meet the next: no row of dots.
			float blur = sqrt( max( along, min( 0.7 * BRUSHED_TAPS[ i ].y * m.alphaT, 0.3 ) ) );
			float w = saturate( dot( normal, reflect( - viewDir, n ) ) ) + 1e-3;
			sum += vec4( getIBLRadiance( viewDir, n, blur ), 1.0 ) * w;
		}
		return sum.rgb / sum.a;
	}
#endif
`;

// The room is held by itself and the lamps get what is left under TOP. Some watches turn the lamps down after this chunk,
// and a lit face must then still be no darker than one in shadow.
const HOLD = `
#ifdef BRUSHED_ROOM
	{
		vec3 tint = max( material.specularColorBlended, vec3( 1e-3 ) );
		vec3 room = reflectedLight.indirectSpecular / tint, all = room + reflectedLight.directSpecular / tint;
		vec2 most = max( vec2( max( room.r, max( room.g, room.b ) ), max( all.r, max( all.g, all.b ) ) ), 1e-4 );
		vec2 held = mix( most, ${TOP.toFixed(3)} - ${(TOP - KNEE).toFixed(3)} * exp( ( ${KNEE.toFixed(3)} - most ) / ${(TOP - KNEE).toFixed(3)} ), step( ${KNEE.toFixed(3)}, most ) );
		reflectedLight.indirectSpecular *= held.x / most.x;
		reflectedLight.directSpecular *= ( held.y - held.x ) / max( most.y - most.x, 1e-4 );
	}
#endif
`;

const CALL = 'vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );';

const chunk = THREE.ShaderChunk;
if (chunk.lights_fragment_maps.includes(CALL)) {
  chunk.lights_fragment_maps = chunk.lights_fragment_maps.replace(CALL, `#ifdef BRUSHED_ROOM
			vec3 iblRadiance = getBrushedRadiance( geometryViewDir, geometryNormal, material );
		#else
			${CALL}
		#endif`);
  chunk.lights_physical_pars_fragment += PARS;
  chunk.normal_fragment_maps += GRAIN;
  chunk.lights_physical_fragment += WIDEN;
  chunk.lights_fragment_end += HOLD;
} else console.warn('watch3d: this three.js reads the room for anisotropic metal in another way; brushed steel is drawn matt (kit/brushed.js)');

export class BrushedMaterial extends THREE.MeshPhysicalMaterial {
  constructor(parameters) {
    super(parameters);
    this.defines.BRUSHED_ROOM = '';
  }
  copy(source) {
    super.copy(source);
    this.defines.BRUSHED_ROOM = '';   // three.js's copy() sets the defines afresh
    return this;
  }
}
