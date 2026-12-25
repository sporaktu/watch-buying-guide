// The sharper look (?look=sharp): what a photograph of a watch has and the plain picture lacks. Off, this file is not even
// fetched, and every shader is the one it was. On, the stage owns one of these. Its parts:
//   - contact shade: how closed in each spot is by the metal round it, from the depth of the picture (a horizon search,
//     GTAO), so links, lugs, bezel and hands sit on what is under them. It holds back the room and, less, the lamps;
//   - the watch in its own metal: a polished face follows its reflection through the depth of the picture, and where that
//     meets another part it shows that part, from the frame before, and not the room;
//   - lamp shadows that are crisp where a part touches and soften with the drop;
//   - a macro lens: close up and nearly still, what is far out of the focus softens.
//
// The first three are done inside the watches' own shaders, at the point where the room's light is known and before the
// colour of the metal is counted, so gold reflects as gold and a brushed face blurs what it shows. That is done by adding to
// three.js's shader text, never by changing a line of it (but one, in the shadows), as many watches look lines up in it. All of it
// waits on uniforms that are 0 until `wear` ties a watch's materials to them.
//
// The longer shaders take seconds to build on a first visit. So a watch is first drawn plain, with the text left out
// (SHARP_LOOK); the longer ones are built beside it while it can be turned, and the look then comes in over half a second.

import * as THREE from '../vendor/three.module.js';

const LAYER = 9;                 // the parts drawn into the depth picture
const REACH = 30;                // mm a reflection is followed
const RADIUS = 2.4;              // mm round a spot that can shade it
const chunk = THREE.ShaderChunk;

// ---- What every metal, dial and strap gets ---------------------------------------------------------------------------
const DEPTH = `float sharpFar( float z ) { return sharpProj[ 3 ][ 2 ] / ( 2.0 * z - 1.0 + sharpProj[ 2 ][ 2 ] ); }   // mm from the eye, along the view`;
const PARS = `
#ifdef SHARP_LOOK
	uniform sampler2D sharpG, sharpZ, sharpP;   // facing and shade; depth; the picture before
	uniform vec4 sharpOn;                       // how much: shade, reflections; the rays of a satin face
	uniform vec4 sharpSize;                     // one over the picture's size, its height, the steps of a reflection
	uniform mat4 sharpProj, sharpPrev;
	uniform float sharpGain;                    // one over the exposure
	${DEPTH}
	/** The shade here, and in y whether the depth picture holds this very surface (a part moved by its own shader is not in it). */
	vec2 sharpShade( const in float here ) {
		vec2 at = gl_FragCoord.xy * sharpSize.xy, sum = vec2( 0.0 );
		float slack = 0.08 + 2.0 * fwidth( here );
		for ( int i = 0; i < 5; i ++ ) {
			vec2 o = i == 0 ? vec2( 0.0 ) : vec2( i == 1 || i == 3 ? 1.0 : -1.0, i < 3 ? 1.0 : -1.0 );
			vec2 p = at + o * sharpSize.xy;
			float w = max( 0.0, 1.0 - abs( sharpFar( textureLod( sharpZ, p, 0.0 ).r ) - here ) / slack ) * ( i == 0 ? 2.0 : 1.0 );
			sum += vec2( textureLod( sharpG, p, 0.0 ).a, 1.0 ) * w;
		}
		return sum.y > 0.05 ? vec2( sum.x / sum.y, 1.0 ) : vec2( 1.0, 0.0 );
	}
	/** The shade with the light that comes back off the walls themselves: pale, steel and golden ones fill their own corners (Jimenez 2016). */
	vec3 sharpOpen( const in float ao, const in vec3 wall ) {
		return max( vec3( ao ), ( ( ao * ( 2.0404 * wall - 0.3324 ) + ( - 4.7951 * wall + 0.6417 ) ) * ao + ( 2.7552 * wall + 0.6903 ) ) * ao );
	}
	/** The light a pixel of the finished picture stood for: sRGB and the Neutral tone mapping undone. */
	vec3 sharpLight( vec3 c ) {
		c = mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) );
		float peak = max( c.r, max( c.g, c.b ) );
		if ( peak > 0.76 ) {
			float top = min( peak, 0.995 ), was = 0.0576 / ( 1.0 - top ) + 0.52, g = 1.0 - 1.0 / ( 0.15 * ( was - top ) + 1.0 );
			c = max( ( c - top * g ) / ( 1.0 - g ), 0.0 ) * was / top;
		}
		float low = min( c.r, min( c.g, c.b ) );
		return ( c + ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 ) ) * sharpGain;
	}
	vec4 sharpTrace( const in vec3 P, const in vec3 N, const in vec3 R, const in float rough, const in float jitter, const in float steps ) {
		float ahead = 1.0 - smoothstep( 0.3, 0.8, R.z );       // back at the viewer: only the far sides of things are there
		if ( ahead <= 0.0 ) return vec4( 0.0 );
		float reach = R.z > 0.0 ? min( ${REACH.toFixed(1)}, ( - P.z - 4.0 ) / R.z ) : ${REACH.toFixed(1)};
		if ( reach <= 0.0 ) return vec4( 0.0 );
		vec3 from = P + N * 0.04;
		vec4 a = sharpProj * vec4( from, 1.0 ), b = sharpProj * vec4( from + R * reach, 1.0 );
		vec3 A = a.xyz / a.w * 0.5 + 0.5, L = b.xyz / b.w * 0.5 + 0.5 - A;
		vec2 edge = ( step( 0.0, L.xy ) - A.xy ) / ( L.xy + sign( L.xy ) * 1e-6 + 1e-9 );
		float most = clamp( min( edge.x, edge.y ), 0.0, 1.0 );
		float n = clamp( length( L.xy / sharpSize.xy ) * most / 1.5, 6.0, steps );
		float last = 0.0, before = - from.z;
		for ( float i = 0.0; i < 64.0; i ++ ) {
			if ( i >= n ) break;
			float s = most * pow( ( i + 0.3 + 0.7 * jitter ) / n, 1.7 );
			vec3 q = A + L * s;
			float z = textureLod( sharpZ, q.xy, 0.0 ).r, ray = sharpFar( q.z ), over = ray - sharpFar( z );
			if ( z < 1.0 && over > 0.015 && over < 0.9 + abs( ray - before ) ) {
				float lo = last, hi = s;
				for ( int k = 0; k < 5; k ++ ) {
					float mid = 0.5 * ( lo + hi ); vec3 m = A + L * mid;
					if ( sharpFar( m.z ) - sharpFar( textureLod( sharpZ, m.xy, 0.0 ).r ) > 0.015 ) hi = mid; else lo = mid;
				}
				q = A + L * hi;
				float gap = sharpFar( q.z ) - sharpFar( textureLod( sharpZ, q.xy, 0.0 ).r );
				float t = reach * hi * a.w / mix( b.w, a.w, hi );
				vec3 faces = textureLod( sharpG, q.xy, 0.0 ).xyz * 2.0 - 1.0;
				if ( gap < 0.7 && t > 0.12 && dot( faces, R ) < 0.1 ) {
					vec4 c = sharpPrev * vec4( from + R * t, 1.0 );
					vec2 at = c.xy / c.w * 0.5 + 0.5;
					vec2 rim = smoothstep( vec2( 0.0 ), vec2( 0.06 ), at ) * smoothstep( vec2( 0.0 ), vec2( 0.06 ), 1.0 - at );
					float blur = rough * rough * 0.9 * t * sharpProj[ 1 ][ 1 ] * 0.5 * sharpSize.z / sharpFar( q.z );
					vec3 light = sharpLight( textureLod( sharpP, at, log2( max( 1.0, 2.0 * blur ) ) ).rgb );
					float off = length( ( q.xy - A.xy ) / sharpSize.xy );      // a part met within a few pixels is not resolved: the shade tells of it
					return vec4( light, ahead * smoothstep( 1.5, 5.0, off ) * rim.x * rim.y * ( 1.0 - smoothstep( 0.75, 1.0, t / ${REACH.toFixed(1)} ) ) );
				}
			}
			last = s; before = ray;
		}
		return vec4( 0.0 );
	}
	/** 1 on a face, 0 where it turns within two pixels either way: a groove or a thin edge, which rays through a depth picture only speckle. */
	float sharpCalm() {
		vec2 at = gl_FragCoord.xy * sharpSize.xy;
		vec3 here = textureLod( sharpG, at, 0.0 ).xyz * 2.0 - 1.0; float least = 1.0;
		for ( int i = 0; i < 8; i ++ ) {
			float a = float( i ) * 0.7853982;
			least = min( least, dot( here, textureLod( sharpG, at + 2.2 * vec2( cos( a ), sin( a ) ) * sharpSize.xy, 0.0 ).xyz * 2.0 - 1.0 ) );
		}
		return smoothstep( 0.8, 0.97, least );
	}
	/** What the lobe of a face meets: one ray for a mirror, a few spread over the lobe for satin. */
	vec4 sharpMirror( const in vec3 P, const in vec3 N, const in vec3 V, const in float rough ) {
		vec3 R = reflect( - V, N );
		vec2 cell = floor( gl_FragCoord.xy * 0.5 ), turn = floor( gl_FragCoord.xy ) - 2.0 * cell;
		float mine = turn.x + 2.0 * turn.y, square = fract( 52.9829189 * fract( dot( cell, vec2( 0.06711056, 0.00583715 ) ) ) ), noise = fract( square + 0.25 * mine );
		if ( rough < 0.09 || sharpOn.z < 1.5 ) return sharpTrace( P, N, R, rough, noise, sharpSize.w );
		vec3 T = normalize( cross( abs( R.z ) < 0.9 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), R ) ), B = cross( R, T );
		vec4 sum = vec4( 0.0 );
		for ( float i = 0.0; i < 8.0; i ++ ) {
			if ( i >= sharpOn.z ) break;
			float k = 4.0 * i + mine;      // of the 4 x rays the square has between its pixels
			float r = rough * rough * 1.3 * sqrt( ( k + 0.5 ) / ( 4.0 * sharpOn.z ) ), a = 2.39996 * k + 6.2831853 * square;
			vec3 way = normalize( R + r * ( cos( a ) * T + sin( a ) * B ) );
			if ( dot( way, N ) <= 0.01 ) continue;
			vec4 hit = sharpTrace( P, N, way, rough, fract( square + k * 0.618 ), 0.4 * sharpSize.w );
			sum += vec4( min( hit.rgb, vec3( 6.0 ) ) * hit.a, hit.a );
		}
		return vec4( sum.rgb / max( sum.a, 1e-4 ), sum.a / sharpOn.z );
	}
#endif
`;
const ROOM = `
#if defined( SHARP_LOOK ) && defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#define SHARP_HERE
	float sharpAO = 1.0;
	vec4 sharpHit = vec4( 0.0 );
	if ( sharpOn.x + sharpOn.y > 0.0 ) {
		vec2 shade = sharpShade( - geometryPosition.z );
		float ao = sharpAO = mix( 1.0, shade.x, sharpOn.x ), facing = saturate( dot( geometryNormal, geometryViewDir ) );
		float kept = saturate( pow( facing + ao, exp2( - 16.0 * material.roughness - 1.0 ) ) - 1.0 + ao );
		// a groove that turns within a pixel cannot be followed by one ray: it would only speckle
		float shows = ( 1.0 - smoothstep( 0.3, 0.55, material.roughness ) ) * ( 1.0 - smoothstep( 0.2, 0.6, length( fwidth( geometryNormal ) ) ) ), most = max( material.specularColorBlended.r, max( material.specularColorBlended.g, material.specularColorBlended.b ) );
		if ( sharpOn.y > 0.0 && shade.y > 0.0 && shows > 0.0 && most + pow( 1.0 - facing, 5.0 ) > 0.025 ) {
			sharpHit = sharpMirror( geometryPosition, geometryNormal, geometryViewDir, material.roughness );
			sharpHit = vec4( sharpHit.rgb * sharpHit.a, sharpHit.a ) * sharpOn.y * shows * sharpCalm();
		}
		// between metal walls light goes on from one to the next: a gap is dark, not black
		radiance *= mix( sharpOpen( kept, material.specularColorBlended ), vec3( 1.0 ), 0.35 * material.specularColorBlended ); clearcoatRadiance *= kept;
		vec3 open = sharpOpen( ao, material.diffuseColor );
		iblIrradiance *= open; irradiance *= open;
	}
	if ( sharpOn.y > 0.0 ) {      // the four pixels of a square share what they found, which takes the grain out
		vec2 side = fract( floor( gl_FragCoord.xy ) * 0.5 ) * 2.0 - 0.5;
		vec4 mean = max( sharpHit - dFdx( sharpHit ) * side.x - dFdy( sharpHit - dFdx( sharpHit ) * side.x ) * side.y, 0.0 );
		float torn = smoothstep( 0.1, 0.5, abs( dFdx( sharpHit.a ) ) + abs( dFdy( sharpHit.a ) ) );      // a mirror stays sharp but where one found a part and the next did not
		sharpHit = mix( sharpHit, mean, max( torn, smoothstep( 0.05, 0.12, material.roughness ) ) );
		radiance = radiance * ( 1.0 - min( sharpHit.a, 1.0 ) ) + sharpHit.rgb;
		clearcoatRadiance = clearcoatRadiance * ( 1.0 - min( sharpHit.a, 1.0 ) ) + sharpHit.rgb;
	}
#endif
`;
const LAMPS = `
#ifdef SHARP_HERE
	reflectedLight.directDiffuse *= mix( 1.0, sharpAO, 0.55 );
	reflectedLight.directSpecular *= mix( 1.0, sharpAO, 0.55 );
#endif
`;
// A soft lamp: near what casts it a shadow is crisp, further off its edge widens. The map answers only "nearer or not", so how far
// off the caster is comes from asking again with the spot raised towards the lamp.
const SOFT_PARS = `
#ifdef SHARP_LOOK
	uniform vec4 sharpSoft;   // on; the widest edge in texels; how far up is asked, as depth in the map
#endif
`;
const PCF = /bool frustumTest = inFrustum && shadowCoord\.z <= 1\.0;\s*if \( frustumTest \) \{/;
const SOFT = `bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			#ifdef SHARP_LOOK
			if ( frustumTest && sharpSoft.x > 0.0 ) {
				vec2 texel = vec2( 1.0 ) / shadowMapSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, high = 0.0, lit = 0.0;
				for ( int i = 0; i < 8; i ++ ) {
					vec2 at = shadowCoord.xy + vogelDiskSample( i, 8, phi ) * texel * sharpSoft.y;
					high += 2.0 - texture( shadowMap, vec3( at, shadowCoord.z - sharpSoft.z ) ) - texture( shadowMap, vec3( at, shadowCoord.z - 3.0 * sharpSoft.z ) );
				}
				float wide = mix( shadowRadius * 0.7, sharpSoft.y, smoothstep( 0.0, 1.0, high / 9.0 ) );
				for ( int i = 0; i < 16; i ++ ) lit += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * texel * wide, shadowCoord.z ) );
				return mix( 1.0, lit / 16.0, shadowIntensity );
			}
			#endif
			if ( frustumTest ) {`;

const blank = () => ({
  sharpG: { value: null }, sharpZ: { value: null }, sharpP: { value: null },
  sharpOn: { value: new THREE.Vector4() }, sharpSize: { value: new THREE.Vector4() }, sharpSoft: { value: new THREE.Vector4() },
  sharpProj: { value: new THREE.Matrix4() }, sharpPrev: { value: new THREE.Matrix4() },
  sharpGain: { value: 1 },
});
chunk.lights_physical_pars_fragment += PARS;
chunk.lights_fragment_maps += ROOM;
chunk.aomap_fragment += LAMPS;
if (PCF.test(chunk.shadowmap_pars_fragment)) chunk.shadowmap_pars_fragment = SOFT_PARS + chunk.shadowmap_pars_fragment.replace(PCF, () => SOFT);
else console.warn('watch3d: this three.js words its shadows in another way; the sharper look keeps the plain ones (kit/sharp.js)');
Object.assign(THREE.ShaderLib.physical.uniforms, blank());

// ---- The passes ------------------------------------------------------------------------------------------------------
const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const SPOT = `uniform sampler2D facing, depth; uniform mat4 sharpProj; uniform vec2 px; varying vec2 vUv; ${DEPTH}
	float farAt( vec2 p ) { return sharpFar( textureLod( depth, p, 0.0 ).r ); }
	vec3 spot( vec2 p ) { float d = farAt( p ); vec2 n = p * 2.0 - 1.0; return vec3( ( n.x + sharpProj[ 2 ][ 0 ] ) * d / sharpProj[ 0 ][ 0 ], ( n.y + sharpProj[ 2 ][ 1 ] ) * d / sharpProj[ 1 ][ 1 ], - d ); }`;
const SHADE = `${SPOT} uniform float height; uniform vec2 count;
	void main() {
		vec4 g = textureLod( facing, vUv, 0.0 );
		if ( textureLod( depth, vUv, 0.0 ).r >= 1.0 ) { gl_FragColor = vec4( 0.5, 0.5, 1.0, 1.0 ); return; }
		vec3 P = spot( vUv ), V = normalize( - P ), N = normalize( g.xyz * 2.0 - 1.0 );
		P += N * 0.01;
		float reach = min( ${RADIUS.toFixed(1)} * sharpProj[ 1 ][ 1 ] * 0.5 * height / - P.z, 0.16 * height );
		vec2 cell = mod( gl_FragCoord.xy, 4.0 );
		float turn = ( mod( cell.x * 5.0 + cell.y * 7.0, 16.0 ) + 0.5 ) / 16.0, slide = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), seen = 0.0;
		for ( float i = 0.0; i < count.x; i ++ ) {
			float phi = ( i + turn ) / count.x * 3.14159265;
			vec2 way = vec2( cos( phi ), sin( phi ) );
			vec3 flatWay = vec3( way, 0.0 ), up = flatWay - dot( flatWay, V ) * V, axis = normalize( cross( up, V ) ), n = N - axis * dot( N, axis );
			float len = max( length( n ), 1e-4 ), cosN = clamp( dot( n, V ) / len, 0.0, 1.0 ), a = sign( dot( up, n ) ) * acos( cosN );
			float low0 = cos( a + 1.5707963 ), low1 = cos( a - 1.5707963 ), h0 = low0, h1 = low1;
			for ( float j = 0.0; j < count.y; j ++ ) {
				float r = pow( ( j + slide ) / count.y, 2.0 ) * reach + 1.2;
				vec2 o = way * r * px;
				vec3 d0 = spot( vUv + o ) - P, d1 = spot( vUv - o ) - P;
				float l0 = length( d0 ), l1 = length( d1 );
				h0 = max( h0, mix( low0, dot( d0, V ) / l0, clamp( 2.2 - 2.2 * l0 / ${RADIUS.toFixed(1)}, 0.0, 1.0 ) ) );
				h1 = max( h1, mix( low1, dot( d1, V ) / l1, clamp( 2.2 - 2.2 * l1 / ${RADIUS.toFixed(1)}, 0.0, 1.0 ) ) );
			}
			float b0 = - acos( clamp( h1, - 1.0, 1.0 ) ), b1 = acos( clamp( h0, - 1.0, 1.0 ) );
			seen += len * 0.25 * ( 2.0 * cosN + 2.0 * ( b0 + b1 ) * sin( a ) - cos( 2.0 * b0 - a ) - cos( 2.0 * b1 - a ) );
		}
		gl_FragColor = vec4( g.xyz, pow( clamp( seen / count.x, 0.0, 1.0 ), 1.25 ) );
	}`;
const BLUR = `${SPOT} uniform vec2 way;
	void main() {
		vec4 g = textureLod( facing, vUv, 0.0 );
		float here = farAt( vUv ), sum = g.a, all = 1.0, slope = abs( farAt( vUv + way * px ) - farAt( vUv - way * px ) ) * 0.5;
		for ( int i = 1; i <= 4; i ++ ) for ( float s = - 1.0; s < 2.0; s += 2.0 ) {
			vec2 p = vUv + way * px * float( i ) * s;
			vec4 t = textureLod( facing, p, 0.0 );
			float w = exp( - 0.09 * float( i * i ) ) * max( 0.0, 1.0 - abs( farAt( p ) - here ) / ( 0.12 + 1.5 * slope * float( i ) ) ) * smoothstep( 0.6, 0.95, dot( t.xyz * 2.0 - 1.0, g.xyz * 2.0 - 1.0 ) );
			sum += t.a * w; all += w;
		}
		gl_FragColor = vec4( g.xyz, sum / all );
	}`;
const LENS_VERTEX = `uniform sampler2D depth; uniform mat4 sharpProj; uniform vec2 aim; varying vec2 vUv; varying float vFocus; ${DEPTH}
	void main() {
		vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 );
		// the focus is on the nearest of what is about the middle, not on what is seen past it
		float near = 1e4; vec2 sum = vec2( 0.0 );
		for ( int k = 0; k < 2; k ++ ) for ( int i = 0; i < 40; i ++ ) {
			float a = float( i ) * 2.39996, r = 0.16 * sqrt( float( i ) / 40.0 ), z = textureLod( depth, aim + r * vec2( cos( a ), sin( a ) ), 0.0 ).r;
			if ( z >= 1.0 ) continue;
			float d = sharpFar( z );
			if ( k == 0 ) near = min( near, d + 25.0 * r ); else sum += vec2( d, 1.0 ) * exp( - max( d + 25.0 * r - near, 0.0 ) );
		}
		vFocus = sum.y > 0.0 ? sum.x / sum.y : 0.0;
	}`;
const LENS = `uniform sampler2D map, depth; uniform mat4 sharpProj; uniform vec2 px; uniform float strength, height; varying vec2 vUv; varying float vFocus; ${DEPTH}
	float blurOf( float z ) { if ( z >= 1.0 ) return 0.0; float d = sharpFar( z ); return min( strength * height * max( abs( d - vFocus ) - 12.0, 0.0 ) / d, 0.011 * height ); }
	void main() {
		vec4 c = textureLod( map, vUv, 0.0 );
		float z = textureLod( depth, vUv, 0.0 ).r, mine = blurOf( z ), wide = mine;
		if ( vFocus <= 0.0 ) discard;
		for ( int i = 0; i < 16; i ++ ) {          // something nearer and out of the focus spills over this spot
			float r = 0.011 * height * ( i < 8 ? 1.0 : 0.5 ), a = float( i ) * 0.7853982;
			float there = textureLod( depth, vUv + r * vec2( cos( a ), sin( a ) ) * px, 0.0 ).r;
			if ( there < z ) wide = max( wide, blurOf( there ) );
		}
		if ( wide < 0.6 ) discard;                 // in the focus the picture is left as it is
		vec3 sum = c.rgb * c.rgb; float all = 1.0;
		for ( int i = 0; i < 64; i ++ ) {
			float r = wide * sqrt( ( float( i ) + 0.5 ) / 64.0 ), a = float( i ) * 2.39996;
			vec2 p = vUv + r * vec2( cos( a ), sin( a ) ) * px;
			float there = textureLod( depth, p, 0.0 ).r, its = blurOf( there );
			if ( there > z ) its = min( its, mine );       // what lies behind does not spill over what is in front
			float w = smoothstep( r - 1.5, r + 0.5, its ) * step( there, 0.99999 );
			vec3 s = textureLod( map, p, clamp( log2( wide * 0.25 ), 0.0, 3.0 ) ).rgb;
			sum += s * s * w; all += w;
		}
		gl_FragColor = vec4( sqrt( sum / all ), c.a );
	}`;
/** level: the quality level's `look` (kit/quality.js). frozen: the clock is held, for pictures: nothing steps down and nothing eases in.
 *  redraw: draws a frame if none follows by itself. */
export function makeSharp({ renderer, scene, camera, level, frozen, keyLight, redraw }) {
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; quadScene.add(quad);
  const given = blank();
  const { sharpG, sharpZ, sharpP, sharpOn, sharpSize, sharpSoft, sharpProj, sharpPrev, sharpGain } = given;
  const pass = (uniforms, fragmentShader, vertexShader = VERTEX) => new THREE.ShaderMaterial({
    uniforms: { sharpProj, ...uniforms }, vertexShader, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const small = { value: new THREE.Vector2() }, whole = { value: new THREE.Vector2() };
  const shade = pass({ facing: { value: null }, depth: sharpZ, px: small, height: { value: 1 }, count: { value: new THREE.Vector2(...(level.shade || [1, 1])) } }, SHADE);
  const blur = pass({ facing: { value: null }, depth: sharpZ, px: small, way: { value: new THREE.Vector2() } }, BLUR);
  const lens = pass({ map: sharpP, depth: sharpZ, px: whole, aim: { value: new THREE.Vector2(0.5, 0.5) }, strength: { value: 0 }, height: { value: 1 } }, LENS, LENS_VERTEX);
  // What still runs, and in what order it goes when the device cannot keep up: the lens, reflections and soft shadows, shade.
  const LADDER = ['lens', 'mirror', 'shade'], runs = Object.fromEntries(LADDER.map((k) => [k, !!level[k]]));
  let slow = 0, crawl = 0, seen = 0, since = 0;
  let group = null, solid = [], ties = new Map(), held = false;
  let deep = null, a = null, b = null, picture = null, w = 0, h = 0;
  const size = new THREE.Vector2(), v = new THREE.Vector3(), eye = new THREE.Vector3(), was = { eye: new THREE.Vector3(), view: new THREE.Matrix4() };
  let open = 0;                   // how far the macro lens is in, 0 to 1
  let warm = false, building = null, come = 0, fullMirror = 0;   // whether any material has the longer shader; the build under way; how far the look has come in

  // Made now and not at their first use, which would hold up the first zoom.
  for (const k of [runs.shade && shade, runs.shade && blur, runs.lens && lens]) if (k) { quad.material = k; renderer.compile(quadScene, quadCamera); }

  const facing = {};              // the plain material a part wears in the depth picture, by its sides and shading
  const plain = (m) => {
    const k = `${m.side}${m.flatShading ? 'f' : ''}`;
    return facing[k] || (facing[k] = new THREE.MeshNormalMaterial({ side: m.side, flatShading: !!m.flatShading }));
  };
  const blind = new THREE.MeshBasicMaterial({ visible: false });
  // A copy of a part that its own shader moves (what a date lens shows) is not where its shape says.
  const moved = (o, m) => /, magnified$/.test(o.name) || (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && /replace\(\s*['"`]#include <(project_vertex|begin_vertex)>['"`][^;]*(gl_Position|transformed\s*[+*-]?=)/.test(String(m.onBeforeCompile)));
  const hides = (o, m) => m.visible && m.depthWrite && m.depthTest && m.colorWrite && !m.transparent && !m.isShaderMaterial && !moved(o, m);
  const none = () => {};

  function wear(g) {
    bare();
    if (!g) return;
    group = g;
    g.traverse((o) => {
      if (!o.isMesh) return;
      const list = [].concat(o.material || []);
      const dress = list.map((m) => (hides(o, m) ? plain(m) : blind));
      if (dress.some((m) => m !== blind)) { o.layers.enable(LAYER); solid.push([o, Array.isArray(o.material) ? dress : dress[0]]); }
      for (const m of list) if (m.isMeshStandardMaterial && !m.transparent && !ties.has(m)) ties.set(m, null);
    });
    held = false;
    if (frozen) for (const m of ties.keys()) lengthen(m);
    warm = [...ties.keys()].some(long);
    if (!warm) come = frozen ? 1 : 0;
  }
  const long = (m) => !!m.defines && 'SHARP_LOOK' in m.defines;
  function lengthen(m) { if (!long(m)) { m.defines = { ...m.defines, SHARP_LOOK: '' }; m.needsUpdate = true; } }
  /** Builds the longer shaders one at a time, with frames drawn between them: all at once they would hold the picture for
   *  seconds. Each is built on a stand-in for its material, which takes it over once it is ready: three.js shares a shader
   *  between materials that ask for the same text, so the material itself then has nothing to wait for. */
  function build() {
    const mine = building = { twin: null, timer: 0 }, wearer = new Map(), jobs = [];
    for (const [o, dress] of solid) {
      [].concat(o.material).forEach((m, i) => { if (ties.has(m) && !long(m) && !wearer.has(m)) { wearer.set(m, [o, i]); jobs.push([o, i, m]); } });
      [].concat(dress).forEach((m, i) => { if (m !== blind && !wearer.has(m)) { wearer.set(m, [o, i]); jobs.push([o, i, null, m]); } });   // and what it wears in the depth picture
    }
    const compile = (o, i, m) => {      // m on that part alone, in the light of the whole scene
      const was = o.material;
      o.material = Array.isArray(was) ? was.map((x, k) => (k === i ? m : x)) : m;
      try { renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, camera, scene); } finally { o.material = was; }
    };
    let at = 0, until = 0;
    const next = (ms) => { mine.timer = setTimeout(() => { try { step(); } catch (err) { failed(err); } }, ms); };
    function step() {
      if (building !== mine) return;
      const [o, i, m, dress] = jobs[at] || [];
      if (!o) {
        for (const k of ties.keys()) lengthen(k);      // those on nothing that hides: they build theirs when they are first drawn
        building = null; warm = true;
        if (redraw) redraw();
        return;
      }
      if (!until) {
        until = performance.now() + 20000;
        if (m) {
          mine.twin = Object.create(m);
          Object.defineProperty(mine.twin, '_listeners', { value: {}, writable: true });
          mine.twin.defines = { ...m.defines, SHARP_LOOK: '' };
        }
        compile(o, i, mine.twin || dress);
      }
      const p = renderer.properties.get(mine.twin || dress).currentProgram;
      if (p && !p.isReady() && performance.now() < until) { next(4); return; }
      if (m) { lengthen(m); compile(o, i, m); mine.twin.dispose(); mine.twin = null; }
      at++; until = 0;
      next(12);
    }
    step();
  }
  // The watch is on screen already: whatever goes wrong here, it stays there, plain.
  function tryBuild() {
    try { build(); } catch (err) { failed(err); }
  }
  function failed(err) { console.warn('watch3d: the sharper look could not be built; the watch stays plain.', err); cancel(); for (const k of LADDER) runs[k] = false; }
  function cancel() {
    if (!building) return;
    const { twin, timer } = building; building = null; clearTimeout(timer);
    if (twin) twin.dispose();
  }
  function bare() {
    cancel();
    for (const [o] of solid) o.layers.disable(LAYER);
    for (const [m, u] of ties) if (u) Object.assign(u, blank());
    solid = []; ties = new Map(); group = null; held = false;
  }
  /** The watch's materials take the shared uniforms once three.js has made theirs, and again if it makes them anew. */
  function tie() {
    for (const [m, had] of ties) {
      const u = renderer.properties.get(m).uniforms;
      if (u && u !== had) { Object.assign(u, given); ties.set(m, u); }
    }
  }

  function fit() {
    renderer.getDrawingBufferSize(size);
    if (w === size.x && h === size.y) return;
    w = size.x; h = size.y;
    drop();
    const k = Math.min(1, Math.sqrt(level.pixels / (w * h))), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    const opts = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
    deep = new THREE.WebGLRenderTarget(W, H, { ...opts, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    a = new THREE.WebGLRenderTarget(W, H, { ...opts, depthBuffer: false });
    b = new THREE.WebGLRenderTarget(W, H, { ...opts, depthBuffer: false });
    picture = new THREE.FramebufferTexture(w, h);
    picture.generateMipmaps = true; picture.minFilter = THREE.LinearMipmapLinearFilter; picture.magFilter = THREE.LinearFilter;
    small.value.set(1 / W, 1 / H); whole.value.set(1 / w, 1 / h);
    shade.uniforms.height.value = H; lens.uniforms.height.value = h;
    sharpZ.value = deep.depthTexture; sharpP.value = picture;
    sharpSize.value.set(1 / w, 1 / h, h, level.mirror || 0);
    held = false;
  }
  function drop() { for (const t of [deep, a, b, picture]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } deep = a = b = picture = null; }

  const alive = () => group && warm && (runs.lens || runs.mirror || runs.shade);
  function paint(material, to) { quad.material = material; renderer.setRenderTarget(to); renderer.render(quadScene, quadCamera); }

  /** Before the scene: the depth picture and the shade. dark: how much of night has fallen. alone: no frame follows by itself.
   *  True when the scene must be drawn twice, the first time only for its reflections. */
  function before(dark, alone) {
    if (!alive() || !camera.isPerspectiveCamera) { sharpOn.value.set(0, 0, 0, 0); sharpSoft.value.x = 0; return false; }
    fit(); tie();
    camera.updateMatrixWorld();
    const set = { clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), auto: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate,
      background: scene.background, layers: camera.layers.mask, override: scene.overrideMaterial }, had = [];
    try {
      renderer.setClearColor(0x000000, 0); renderer.autoClear = true; renderer.shadowMap.autoUpdate = false; scene.background = null; scene.overrideMaterial = null;
      camera.layers.set(LAYER);
      // Some parts hide themselves from any material not their own as they are drawn: here they must not.
      for (const [o, m] of solid) { had.push(o.material, o.onBeforeRender, o.onAfterRender); o.material = m; o.onBeforeRender = o.onAfterRender = none; }
      renderer.setRenderTarget(deep); renderer.render(scene, camera);
    } finally {
      for (let i = 0; i < had.length; i += 3) { const o = solid[i / 3][0]; o.material = had[i]; o.onBeforeRender = had[i + 1]; o.onAfterRender = had[i + 2]; }
      camera.layers.mask = set.layers; scene.background = set.background; scene.overrideMaterial = set.override;
    }
    try {
      sharpProj.value.copy(camera.projectionMatrix);
      renderer.autoClear = false;
      if (runs.shade) {
        shade.uniforms.facing.value = deep.texture; paint(shade, a);
        blur.uniforms.facing.value = a.texture; blur.uniforms.way.value.set(1, 0); paint(blur, b);
        blur.uniforms.facing.value = b.texture; blur.uniforms.way.value.set(0, 1); paint(blur, a);
      }
    } finally {
      renderer.setRenderTarget(null); renderer.autoClear = set.auto; renderer.shadowMap.autoUpdate = set.shadows; renderer.setClearColor(set.clear, set.alpha);
    }
    sharpG.value = runs.shade ? a.texture : deep.texture;
    sharpGain.value = 1 / renderer.toneMappingExposure;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const jump = !held || eye.distanceTo(was.eye) > 0.25 * eye.length();
    if (jump) was.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    sharpPrev.value.multiplyMatrices(was.view, camera.matrixWorld);
    const day = (1 - dark) * (alone ? 1 : come), twice = runs.mirror && day > 0 && (jump || alone || frozen);
    sharpOn.value.set(runs.shade ? day : 0, runs.mirror && !jump ? day : 0, level.rays || 1, 0);
    fullMirror = day;
    const cam = keyLight.shadow.camera;
    sharpSoft.value.set(runs.mirror && level.soft ? 1 : 0, level.soft * keyLight.shadow.mapSize.x / 4096, 1.2 / (cam.far - cam.near), 0);
    return twice;
  }
  /** Between the two: the first picture is what the second one mirrors. */
  function again() {
    keep();
    was.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    sharpPrev.value.multiplyMatrices(was.view, camera.matrixWorld);
    sharpOn.value.y = fullMirror;
  }
  /** The canvas as it is now, with its smaller copies, which three.js does not make for a picture taken this way. */
  function keep() {
    renderer.copyFramebufferToTexture(picture);
    const gl = renderer.getContext();
    renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(picture).__webglTexture);
    gl.generateMipmap(gl.TEXTURE_2D);
    renderer.state.unbindTexture();
    held = true;
  }
  /** After the scene: its picture is kept for the next frame's reflections, and the macro lens is put over it. */
  function after(target, dt, alone, worn) {
    if (group && !building && LADDER.some((k) => runs[k]) && [...ties.keys()].some((m) => !long(m))) building = { twin: null, timer: setTimeout(tryBuild, 0) };
    if (warm) come = Math.min(1, come + dt / 0.5);
    if (!alive() || !camera.isPerspectiveCamera) return;
    const far = eye.distanceTo(target), close = runs.lens && !worn ? THREE.MathUtils.smoothstep(105 - far, 0, 40) : 0;
    const speed = held && dt > 0 ? eye.distanceTo(was.eye) / dt : 0;
    open = alone || frozen ? 1 : THREE.MathUtils.clamp(open + (speed < 4 ? dt / 0.6 : -dt / 0.2), 0, 1);
    if (runs.mirror || (close > 0 && open > 0)) keep();
    was.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); was.eye.copy(eye);
    if (!(close * open > 0)) return;
    v.copy(target).project(camera);
    lens.uniforms.aim.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    lens.uniforms.strength.value = 0.035 * close * open * open * (3 - 2 * open);
    const auto = renderer.autoClear;
    try { renderer.autoClear = false; paint(lens, null); } finally { renderer.autoClear = auto; }
  }

  return {
    wear, bare, before, again, after,
    /** The parts drawn now: none until the longer shaders are built. */
    get parts() { return warm ? LADDER.filter((k) => runs[k]) : []; },
    /** Told each frame's true length, in seconds. Under ten frames a second two parts go at a time. False once there is nothing left to take off: the glare is then next (kit/display.js). */
    pace(dt) {
      if (!LADDER.some((k) => runs[k])) return false;
      if (!warm || building) { seen = slow = crawl = since = 0; return true; }   // building shaders slows the frames; that passes
      seen++; since += dt; if (dt > 0.028) slow++; if (dt > 0.1) crawl++;
      if (seen < 60 && (since < 2 || seen < 4)) return true;   // four at least: the first after the page was hidden is long
      if (slow > seen * 0.75) {
        for (const next of LADDER.filter((k) => runs[k]).slice(0, crawl > seen * 0.75 ? 2 : 1)) runs[next] = false;
        if (!LADDER.some((k) => runs[k])) { drop(); w = h = 0; }
      }
      seen = slow = crawl = since = 0;
      return true;
    },
    dispose() {
      bare(); drop();
      for (const m of [shade, blur, lens, blind, ...Object.values(facing)]) m.dispose();
      tri.dispose();
    },
  };
}
