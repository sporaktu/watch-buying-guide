// Steel that is told what it mirrors, for the Tudors that are mostly polish. The kit's studio is a dim, bluish room with a few lamps and the
// display case one that is all but black between them (kit/display.js). A brushed face gathers light from all round and comes out pale in
// both; a mirror shows one patch of the room, and that patch was dark grey: a polished steel watch read as titanium.
//
// A STATED TRICK, the Datejust's (families/datejust/rooms.js, caselight.js): a polished surface gets a small room of its own, written as a
// brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3), white with a few hard dark bands. The
// room stands still while the camera goes round, so the bands run over the metal as the watch turns. In the display case, which takes
// that room away, the steel keeps a share of it under the case's lamps. On the wrist it mirrors the wrist's own room and nothing else.
import * as THREE from '../../vendor/three.module.js';
import { calm, golden, twin } from '../datejust/finish.js';
import { YELLOW } from './gold.js';

/** For the rooms' texts: 1 between a and b, with edges e wide. */
export const BAR = 'float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }\n';

/** The light that the stage's tone curve turns into this grey of the screen, 0 to 255. */
export function lightFor(grey) {
  const c = Math.min(0.96, grey / 255), v = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const x = v < 0.04 ? Math.sqrt(v / 6.25) : v + 0.04;
  return v <= 0.76 ? x : 0.0576 / (1 - v) + 0.56;
}

/** Rooms as environment maps, by name. texts: { name: 'float room( vec3 d ) { ... }' }. The stage does not own them: call dispose() with the watch. */
export function paintRooms(renderer, texts) {
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32), targets = [], maps = {};
  for (const [name, text] of Object.entries(texts)) {
    const scene = new THREE.Scene(), mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, toneMapped: false, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vDir;\n${text}\nvoid main() { gl_FragColor = vec4( vec3( max( 0.0, room( normalize( vDir ) ) ) ), 1.0 ); }`,
    });
    scene.add(new THREE.Mesh(geo, mat));
    const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
    mat.dispose(); targets.push(target); maps[name] = target.texture;
  }
  geo.dispose(); pmrem.dispose();
  return { ...maps, dispose() { for (const t of targets) t.dispose(); } };
}

const CASE_DAY = 1 / 8;      // envMapIntensity the display case gives polished steel by day (kit/display.js, GAIN)

/**
 * In the display case `m` keeps `share` of its own room, never less than `least` of it, under the case's lamps. Changes m in place, whose
 * envMap must be that room already. text: the room's. As night falls it fades with the case. A clone() of m does the same.
 */
export function keepRoom(m, text, { share, least, name }) {
  const own = m.envMap, by = m.envMapIntensity, day = by * CASE_DAY, kept = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeRender = (_, scene) => {
    kept.value = m.envMap === own || scene.children.some((o) => o.name === 'wrist room') ? 0 : share * Math.min(1, m.envMapIntensity / day);
  };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.uniforms.keptRoom = kept;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float keptRoom;\n${text}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if ( keptRoom > 0.0 ) {
        vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 under = keptRoom * max( ${least.toFixed(2)}, room( ray ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + under * under ); }`);
  };
  m.customProgramCacheKey = () => `${key}|kept room ${name}`;
  // On a prototype of its own: the stage gives a material it has dressed another clone(), which asks the prototype for the copy.
  Object.setPrototypeOf(m, Object.create(Object.getPrototypeOf(m), { clone: { value() {
    const c = Object.assign(new m.constructor().copy(m), { envMap: own, envMapIntensity: by, onBeforeCompile: before, customProgramCacheKey: () => key });
    return keepRoom(c, text, { share, least, name });
  }, writable: true } }));
  return m;
}

// --- the rooms -------------------------------------------------------------------------------------------------------------------
// [R] is read off Tudor's pictures of the Black Bay One 41, M79680-0002, the front and the upright one with the bracelet closed; [E] by eye,
// beside those and the photographs of used watches named in its NOTES.md.

// What the walls to either side show: panes of light, each white at one edge and falling to grey before the next begins at a hard, slightly
// slanting line. A lug's flank is all but flat, so it mirrors only some 8 degrees of the room, less than half a pane: a fall of grey, and as
// the watch turns an edge that runs along it [R, beauty shot; the photographs of the flank show the same].
const PANES = `${BAR}
float panes( vec3 d ) {
  float t = fract( ( d.y + 0.3 * d.z ) / 0.38 + 0.2 );
  return mix( mix( 1.02, 0.4, smoothstep( 0.0, 0.93, t ) ), 1.02, smoothstep( 0.95, 1.0, t ) );
}`;

// The flanks and the lugs' bevels: the panes, dimmer behind the watch, and a dark line where the wall opens toward the viewer, which runs
// along under the bevel [R, beauty shot].
export const FLANK = `${PANES}
float room( vec3 d ) {
  float wall = panes( d ) * mix( 0.75, 1.0, smoothstep( - 1.0, - 0.3, d.z ) );
  wall = mix( wall, 0.05, bar( d.z, 0.2, 0.42, 0.025 ) );
  float front = mix( 0.8, 1.4, smoothstep( - 0.2, 0.8, d.z ) );
  return mix( front, wall, smoothstep( 0.15, 0.5, abs( d.x ) ) );
}`;

// Everything polished on bracelet, clasp, back and crown. A link is a lens, so its face mirrors a third of the way round the watch: white
// that greys towards a black band, three times over, unevenly, or the links would all look alike [R, upright picture: white, a grey fall, a
// hard black line, pale again; rows 2 and 4 28 to 246 with a median of 172]. To the sides the panes.
const SHINE = `${PANES}
float room( vec3 d ) {
  float t = degrees( atan( d.y, d.z ) );
  float v = 1.15 - 0.85 * smoothstep( 46.0, 90.0, t ) * ( 1.0 - smoothstep( 104.0, 106.0, t ) ) - 0.8 * smoothstep( 112.0, 156.0, t ) * ( 1.0 - smoothstep( 168.0, 170.0, t ) )
    - 0.85 * smoothstep( - 30.0, - 74.0, t ) * ( 1.0 - smoothstep( - 88.0, - 90.0, t ) ) - 0.8 * smoothstep( - 98.0, - 144.0, t ) * ( 1.0 - smoothstep( - 158.0, - 160.0, t ) );
  v = mix( v, 0.03, bar( t, 33.0, 43.0, 1.0 ) + bar( t, 90.0, 104.0, 1.0 ) + bar( t, 156.0, 168.0, 1.0 ) + bar( t, - 26.0, - 16.0, 1.0 ) + bar( t, - 88.0, - 74.0, 1.0 ) + bar( t, - 158.0, - 144.0, 1.0 ) );
  float wall = panes( d ) * ( 1.0 - 0.75 * bar( d.z, 0.26, 0.44, 0.03 ) );
  float near = mix( 0.2, 0.5, smoothstep( - 0.35, 0.0, d.z ) );   // a side face seen from in front mirrors what is behind the watch: wall there, or a whole link turns black
  return mix( v, wall, smoothstep( near, near + 0.22, abs( d.x ) ) );
}`;

// Brushed steel: lug tops, underside, rows 1 and 5. A scratch draws the room out across the grain, so the room is painted along those streaks,
// by the slope of the face alone: pale, with one bright band that lies right across a link, and dark where the link's end rolls away [R: a
// lug top 146 to 244 with a median of 229, an outer link 94 to 225 with 183].
const BRUSH = `${BAR}
float room( vec3 d ) {
  float t = degrees( atan( abs( d.y ), d.z ) );
  float v = 1.05 + 0.55 * bar( t, 26.0, 52.0, 9.0 ) - 0.72 * smoothstep( 58.0, 86.0, t ) + 0.95 * smoothstep( 94.0, 114.0, t ) - 0.75 * smoothstep( 132.0, 158.0, t ) + 0.4 * smoothstep( 164.0, 176.0, t );
  return v * ( 1.0 - 0.2 * smoothstep( 0.5, 0.95, abs( d.x ) ) );
}`;

const POLISH = 0xf0f1f2, SATIN = 0xd4d7db;   // [E] the kit's steel is 0xc9cbce
export const POLISH_LIGHT = 0.88;            // POLISH as light: a room's brightness times this leaves the steel
const IN_CASE = 1.3;         // [E] the display case lights the brushed steel by this much more than the kit's; BRUSH is laid out for 1

/**
 * The kit's materials with a Tudor's steel in their places: polished, polishedAO, brushed, brushedAO and satin, and one more, flank. Hand the
 * result (M) to every part but the dial and the hands, whose frames keep the kit's own polish. bezel: the text of a room for the bezel
 * alone, which makes M.bezel. keep(material) is told of each one made. gold(names): their yellow gold twins, each made when first asked for.
 */
export function makeSteel(M, renderer, keep, { bezel = null } = {}) {
  const rooms = paintRooms(renderer, { flank: FLANK, shine: SHINE, brush: BRUSH.replace('return v', `return ${(1 / IN_CASE).toFixed(3)} * v`), ...(bezel && { bezel }) }), made = [];
  const own = (m, name) => { m.name = name; made.push(m); keep(m); return m; };
  const polish = (base, room) => { const m = Object.assign(base.clone(), { envMap: rooms[room], envMapIntensity: 1, roughness: 0.04 }); m.color.set(POLISH); return m; };
  const brushed = (base) => { const m = Object.assign(base.clone(), { envMap: rooms.brush, envMapIntensity: IN_CASE }); m.color.set(SATIN); return calm(m, 0.6); };
  const gilt = (m) => golden(twin(m), 'yellow', null, YELLOW), plain = (m) => m;
  // what each is made of; `tint` is gilt or plain, and comes before the room is kept, for a twin would lose that
  const kinds = {
    polished: (tint) => keepRoom(tint(calm(polish(M.polished, 'shine'), 0.6)), SHINE, { share: 0.55, least: 0.1, name: 'tudor shine' }),
    polishedAO: (tint) => keepRoom(tint(calm(polish(M.polishedAO, 'shine'), 0.6)), SHINE, { share: 0.55, least: 0.1, name: 'tudor shine' }),
    flank: (tint) => keepRoom(tint(polish(M.polished, 'flank')), FLANK, { share: 0.6, least: 0.1, name: 'tudor flank' }),
    brushed: (tint) => tint(brushed(M.brushed)), brushedAO: (tint) => tint(brushed(M.brushedAO)), satin: (tint) => tint(brushed(M.satin)),
    ...(bezel && { bezel: (tint) => keepRoom(tint(calm(polish(M.polishedAO, 'bezel'), 1)), bezel, { share: 0.95, least: 0.1, name: 'tudor bezel' }) }),
  };
  const dressed = { ...M }, gold = {};
  for (const [k, make] of Object.entries(kinds)) dressed[k] = own(make(plain), `tudor ${k}`);
  return {
    M: dressed,
    gold: (names) => { for (const k of names) gold[k] ||= own(kinds[k](gilt), `tudor gold ${k}`); return gold; },
    dispose() { for (const m of made) m.dispose(); rooms.dispose(); },
  };
}
