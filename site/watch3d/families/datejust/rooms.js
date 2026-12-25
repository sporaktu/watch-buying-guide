// What this watch's polished steel mirrors. The kit's studio is a dim room with a few lamps; the Datejust 41 is nearly all
// broad, almost flat polish (bezel, lug tops, flanks, the bracelet's centre row), and in that room it came out dark grey,
// where the maker's pictures show white steel crossed by a few hard black bands. A STATED TRICK: each kind of surface gets a
// small room of its own, written as a brightness for every direction d (the watch's axes: +Z out of the dial, +Y to 12, +X to
// 3). The rooms stand still while the camera goes round, so the bands slide over the metal as the watch turns.
import * as THREE from '../../vendor/three.module.js';

const COMMON = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
`;

// The case: white in front, a black band toward 12 and 6 that crosses the lugs near their tips, a dark sweep over the roots of
// the two lower lugs [R, front picture]; to the sides a white tent, a step darker square on (so a flank does not melt into a
// pale page), with a dark line where it opens toward the viewer [R, side view: the flank's top 0.9 mm is black].
// The bands lie where the steel of the size's own lugs and flanks turns to them, so a size may give its own (size table rooms, CASE): tips the
// two black bands, side how far to the sides they reach, flank the dark line [from, to, softness], step how much darker a flank is square on and in two stripes beside that, edge what else it shows.
const CASE_BANDS = { tips: 'bar( t, 2.17, 2.34, 0.02 ) + bar( t, - 2.06, - 1.55, 0.02 )', side: '0.28, 0.36', flank: '0.22, 0.52, 0.03', step: '0.22', edge: '' };
const caseRoom = (own) => `
float room( vec3 d ) {
  float ay = abs( d.y ), ax = abs( d.x );
  float v = mix( 0.75, 1.55, smoothstep( - 0.2, 0.8, d.z ) ) * ( 0.96 + 0.1 * d.y );
  float t = atan( d.y, d.z );
  v = mix( v, 0.02, ( ${own.tips} ) * ( 1.0 - smoothstep( ${own.side}, ax ) ) );
  v = mix( v, mix( 0.02, 0.17, 1.0 - smoothstep( - 0.42, - 0.16, d.y ) ), bar( d.y, - 0.46, - 0.03, 0.015 ) * smoothstep( 0.72, 0.82, d.z ) );
  float wall = mix( 0.98, 0.8, smoothstep( - 0.1, 0.5, - d.y ) ) * ( 1.0 - ${own.step} * smoothstep( 0.8, 0.97, ax ) );
  wall = mix( wall, 0.05, bar( d.z, ${own.flank} ) );
  wall *= 1.0 - ${own.step} * bar( ay, 0.62, 0.74, 0.05 );
  v = mix( v, wall, smoothstep( 0.5, 0.7, ax ) );${own.edge}
  return v * mix( 0.5, 1.0, smoothstep( - 0.95, - 0.2, d.z ) );
}`;

const CASE = caseRoom(CASE_BANDS);

// The date lens's face: one soft light with no edges, so that a tilted lens gleams and the studio's lamps leave no hard patch on it.
const LENS = `
float room( vec3 d ) {
  return 0.12 + 1.5 * pow( max( 0.0, dot( normalize( d ), normalize( vec3( - 0.5, 0.62, 0.6 ) ) ) ), 6.0 );
}`;

// The winding crown, whose axis lies along X: hard strips across the teeth, so each tooth has a bright side and a black one, and a
// dark ring round the shoulder with one bright line in it [R, front picture]; its end face stays pale [R, side view].
const CROWN = `
float room( vec3 d ) {
  float ax = abs( d.x ), t = atan( d.y, d.z );
  float v = 1.15 * ( 1.0 + 0.12 * d.y );
  float black = bar( t, 0.42, 0.8, 0.04 ) + bar( t, 1.35, 1.75, 0.05 ) + bar( t, 2.3, 2.6, 0.05 ) + bar( t, - 0.62, - 0.2, 0.04 ) + bar( t, - 1.75, - 1.15, 0.05 ) + bar( t, - 2.7, - 2.25, 0.05 );
  v = mix( v, 0.03, black * ( 1.0 - smoothstep( 0.3, 0.45, ax ) ) );
  float shoulder = mix( 0.06, 1.3, bar( ax, 0.6, 0.7, 0.03 ) );
  v = mix( v, shoulder, smoothstep( 0.32, 0.42, ax ) * smoothstep( - 0.2, 0.1, d.z ) * ( 1.0 - smoothstep( 0.9, 0.96, ax ) ) );
  return mix( v, 0.86 + 0.14 * d.y, smoothstep( 0.9, 0.98, ax ) );
}`;

// The bezel's sloped ring: seen from the front it mirrors one ring of directions, 64 degrees off the view, so what it shows
// goes round it like a clock. Black from 1.10 to 2.40 and from 8.15 down to 7.10, white elsewhere, greyer toward 9 and toward 3
// [R, front picture].
const BEZEL = `
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.x ) );
  float v = mix( 0.62, 1.4, smoothstep( - 0.3, 0.7, d.z ) );
  v *= 1.0 - 0.3 * bar( a, - 12.0, 11.0, 8.0 ) - 0.32 * ( smoothstep( 150.0, 185.0, a ) + 1.0 - smoothstep( - 178.0, - 140.0, a ) );
  float black = smoothstep( 9.0, 12.0, a ) * ( 1.0 - smoothstep( 50.0, 57.0, a ) );
  black = max( black, smoothstep( - 160.0, - 157.0, a ) * ( 1.0 - smoothstep( - 134.0, - 118.0, a ) ) );
  v = mix( v, 0.02, black * smoothstep( 0.2, 0.36, length( d.xy ) ) * smoothstep( - 0.55, - 0.35, d.z ) );
  return v;
}`;

// The fluted bezel draws what its faces mirror itself (fluted.js): its room is all but black, and gives way to the display case's lamps.
const FLUTES = 'float room( vec3 d ) { return 0.02; }';

// The bracelet's polished centre row: white that falls to grey along each link, once per link, as the maker's picture shows it;
// the black between two links comes from their rounded ends. The links turn about 23 degrees from one to the next, so what they
// mirror turns 46: that is the wave's length.
const BAND = `
float room( vec3 d ) {
  float t = fract( atan( d.y, d.z ) / 0.81 + 0.1 + 0.05 * d.x );
  float v = mix( 1.45, 0.62, smoothstep( 0.1, 0.86, t ) );
  v = mix( v, 1.45, smoothstep( 0.9, 1.0, t ) );
  return v * ( 1.0 - 0.35 * smoothstep( 0.45, 0.9, abs( d.x ) ) );
}`;

// Brushed steel (rows of the bracelet, underside, back): a soft neutral light from the front that falls off evenly toward 12 and 6,
// so both halves of the bracelet read alike, 200 at its lightest to 110 where a link turns away [R, front picture]. The studio's
// own light made the lower half dark and blue.
const BRUSH = `
float room( vec3 d ) {
  float v = mix( 0.3, 1.5, smoothstep( - 0.2, 0.94, d.z ) );
  v += 1.0 * smoothstep( 0.1, 0.8, - d.z );
  v *= 1.0 - 0.2 * bar( abs( d.y ), 0.5, 0.75, 0.12 );
  return v * ( 1.0 - 0.18 * smoothstep( 0.5, 0.95, abs( d.x ) ) );
}`;

// The bracelet's brushed rows. A scratch draws the room out into a streak across the grain, so this room is painted along those
// streaks: t is the slope of the link that sends the direction to a viewer square in front. [R, front picture: a bright body on
// slopes of 26 to 45 degrees, greyer toward each link's far end, dark where its two ends roll away.] Behind the watch, plain grey.
const LINKS = `
float room( vec3 d ) {
  float t = degrees( atan( abs( d.y ), max( 1.0 + d.z, 1e-3 ) ) );
  float v = mix( 0.6, 1.45, smoothstep( 8.0, 26.0, t ) );
  v = mix( v, 1.95, smoothstep( 35.0, 41.0, t ) );
  v = mix( v, 0.95, smoothstep( 45.0, 54.0, t ) );
  v = mix( v, 0.4, smoothstep( 54.0, 60.0, t ) );
  return mix( v, 1.2, smoothstep( 0.8, 0.95, - d.z ) );
}`;

// The sides of the links: white walls, a step darker square on, a dark line toward the viewer and dark poles at 12 and 6, which
// draw the round ends of the links [R, side view: white flanks with a dark edge].
const SIDE = `
float room( vec3 d ) {
  float ax = abs( d.x ), ay = abs( d.y );
  float v = 1.0 - 0.18 * smoothstep( - 0.1, 0.5, - d.y ) - 0.1 * smoothstep( 0.0, 0.6, - d.z );
  v *= 1.0 - 0.26 * smoothstep( 0.8, 0.97, ax );
  v *= 1.0 - 0.45 * bar( d.z, 0.33, 0.52, 0.05 ) - 0.3 * smoothstep( 0.6, 0.75, d.z );
  v *= 1.0 - 0.8 * bar( ay, 0.63, 0.82, 0.04 );
  return v * ( 1.0 - 0.5 * smoothstep( 0.5, 0.85, - d.z ) );
}`;

// The clasp, which is looked at from below and from the sides: never the page's own pale grey square on, or a flat blade reads
// as frosted glass. Steel grey with one lamp strip and a dark one, lighter toward the outside of the loop.
const CLASP = `
float room( vec3 d ) {
  float v = 0.3 + 0.75 * smoothstep( - 0.1, 0.6, - d.z ) + 0.25 * smoothstep( 0.45, 0.95, d.z );
  v += 0.45 * smoothstep( 0.45, 0.85, abs( d.y ) );
  v = mix( v, 1.5, bar( d.y + 0.2 * d.x, - 0.2, 0.12, 0.05 ) * smoothstep( 0.2, 0.5, - d.z ) );
  v = mix( v, 0.05, bar( d.y + 0.2 * d.x, 0.16, 0.34, 0.03 ) * smoothstep( 0.1, 0.4, - d.z ) );
  return v * ( 1.0 - 0.35 * smoothstep( 0.8, 0.97, abs( d.x ) ) );
}`;

// The case back's polished cone and gutters: an even soft light, so the cone shows one slow turn from pale to grey [R, a dealer's
// photograph], with dark strips only round the sides, where the gutters' steep walls look and the cone does not.
const BACK = `
float room( vec3 d ) {
  float v = 0.92 + 0.34 * dot( d, vec3( - 0.45, 0.6, - 0.3 ) );
  float strips = smoothstep( 0.3, 0.7, 0.5 + 0.5 * sin( 5.0 * atan( d.y, d.x ) + 0.6 ) );
  return v * ( 1.0 - 0.85 * strips * smoothstep( 0.1, 0.25, d.z ) );
}`;

/** Two of them as text, a function `float room( vec3 d )`, for a finish that works out a part's own light in its shader (caselight.js). */
export const LIGHTS = { case: COMMON + CASE, side: COMMON + SIDE };

function paint(pmrem, glsl) {
  const scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${COMMON} ${glsl}\nvoid main() { gl_FragColor = vec4( vec3( 1.0, 0.997, 0.99 ) * max( 0.0, room( normalize( vDir ) ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose();
  return target;
}

/**
 * The rooms as environment maps. Call dispose() when the watch is freed: the stage does not own them. size: for a size that gives bands of
 * its own for the case; caseLight is then that room as text and a name for it, for the finish (caselight.js).
 */
export function makeRooms(renderer, size) {
  const own = size ? size.own('rooms', 'CASE', CASE_BANDS) : CASE_BANDS, caseText = caseRoom(own);
  const pmrem = new THREE.PMREMGenerator(renderer), made = {};
  for (const [name, glsl] of Object.entries({ case: caseText, lens: LENS, crown: CROWN, bezel: BEZEL, flutes: FLUTES, band: BAND, brush: BRUSH, links: LINKS, side: SIDE, clasp: CLASP, back: BACK })) made[name] = paint(pmrem, glsl);
  pmrem.dispose();
  const maps = Object.fromEntries(Object.entries(made).map(([k, t]) => [k, t.texture]));
  return { ...maps, caseLight: [COMMON + caseText, caseText === CASE ? 'case' : `case ${own.tips}${own.side}${own.flank}${own.step}${own.edge}`], dispose() { for (const t of Object.values(made)) t.dispose(); } };
}
