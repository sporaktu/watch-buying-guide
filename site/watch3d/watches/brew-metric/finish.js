// The Metric's own finishes, beside the kit's (M): made once by index.js and handed to every part as F, so that parts built
// separately match. A part that needs a map of its own clones a material here and adds the map; it changes no colour or
// roughness. Colours are read off the maker's photograph (retro-02) and Time+Tide's (site-04), not off the shop's renders.
//
// Every brushed material needs surface coordinates: uv = mm / BRUSH_TILE, u along the grain (kit/geo.js), or it draws flat black.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: 0x1d1e1e,       // matt black: (36,36,36) in even light; the shop's render has it bluer
  teal: 0x35a8a1,       // the seconds ring: (7,209,200) in full light, (112,202,195), (60,139,136) in shade
  yellow: 0xe9c81c,     // the 25 to 35 s arc and the five-second ticks: (253,229,31), (231,181,30), (198,174,45)
  fluo: 0xf0cf1a,       // the hour and minute hands' outer halves: (238,195,25), (192,169,44), (228,192,36) in five photographs, hue 48; the shop's render is greener
  orange: 0xf1760a,     // the centre seconds and the counter's segments: (253,141,2), (251,130,14), (248,104,18)
  silver: 0xbcbdc0,     // the counters
  ink: 0x141416,        // print on silver, the counters' hands
  white: 0xf0f0ee,      // the date's figures
  lume: 0xe9ead2,       // by day (239,240,208)
};
export const css = c => '#' + c.toString(16).padStart(6, '0');
/** Night: no picture of it glowing was found, so the colour is an estimate from its cream-green daylight look. */
export const GLOW = { color: '#5fe08a', strength: 0.7 };

/**
 * The room the polished steel mirrors: a pale tent as on the maker's photographs, brighter overhead and in front, with a few
 * soft lamps and narrow dark strips, so that an edge draws a crisp line and no broad face mirrors only black. The display-case
 * light puts its own room in place of this one. Directions are the watch's: z out of the dial, y to 12.
 */
function tent(renderer) {
  const ball = new THREE.SphereGeometry(60, 48, 32), scene = new THREE.Scene(), paint = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;
      float lamp( vec3 d, vec3 at, float from, float to ) { return smoothstep( cos( to ), cos( from ), dot( d, normalize( at ) ) ); }
      float strip( float a, float at, float half_, float soft ) { return 1.0 - smoothstep( half_, half_ + soft, abs( a - at ) ); }
      void main() {
        vec3 d = normalize( vDir );
        float az = degrees( atan( d.x, d.z ) ), el = degrees( asin( clamp( d.y, -1.0, 1.0 ) ) );
        float v = 0.42 + 0.5 * smoothstep( 0.0, 0.75, d.z ) + 0.2 * smoothstep( -0.4, 0.8, d.y ) + 0.25 * smoothstep( 0.5, 0.95, abs( d.x ) );
        v += 1.1 * lamp( d, vec3( -0.5, 0.6, 0.62 ), 0.26, 0.42 ) + 0.8 * lamp( d, vec3( 0.15, 1.0, 0.05 ), 0.3, 0.6 );
        v += 0.7 * lamp( d, vec3( 0.75, -0.25, 0.6 ), 0.2, 0.4 ) + 0.9 * lamp( d, vec3( -0.5, 0.4, -0.8 ), 0.3, 0.5 ) + 0.6 * lamp( d, vec3( 0.6, -0.5, -0.65 ), 0.25, 0.45 );
        float front = smoothstep( 0.0, 0.08, d.z );
        float line = max( strip( el, -24.0, 3.0, 2.0 ) * front, strip( abs( el ), 58.0, 2.5, 2.0 ) );
        line = max( line, 0.7 * max( strip( abs( az ), 62.0, 3.0, 2.0 ), strip( abs( az ), 116.0, 3.0, 2.0 ) ) * strip( el, 0.0, 50.0, 6.0 ) );
        gl_FragColor = vec4( vec3( mix( v, 0.12, line ) ), 1.0 );
      }`,
  });
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(scene, 0, 0.1, 200, { size: 512 });   // the studio's size: no new shader
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return room;
}

/**
 * In the display case a polished face turned away from every lamp mirrors a nearly black room. Here its darkest reflections
 * are lifted to grey; what is brighter keeps its own. The case gives a material a room about 0.2 strong, the studio 1, and
 * night next to none, so it fades with them. `classic` is the same floor in the studio. A clone needs it again: three.js does
 * not copy onBeforeCompile.
 */
export function lifted(m, inCase = 0.15, classic = 0.06) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = mix( ${inCase.toFixed(3)}, ${classic.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.08, 0.2, envMapIntensity ) * smoothstep( 0.001, 0.008, light );
        outgoingLight *= pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ) / light; }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `brew-metric lifted ${inCase} ${classic}`;
  return m;
}

/** Call once in build(). In node there is no renderer: then the polished steel mirrors the studio like the kit's. */
export function makeFinish(M, renderer) {
  const F = {}, room = renderer ? tent(renderer) : null;
  const polish = (base, strength = 1) => {
    const m = lifted(base.clone());
    if (room) { m.envMap = room.texture; m.envMapIntensity = strength; }
    m.userData.sparkle = { room: 'sharp', strength: 1.7 };
    return m;
  };
  // --- steel
  F.polished = polish(M.polished);          // bevels, crown, pushers, back rim, facets of the links, markers' facets
  F.polishedAO = polish(M.polishedAO);      // the same with vertex colours as shading (needs a color attribute)
  F.brushed = M.brushed;                    // deck, flank, bezel, links: the kit's satin, unchanged
  F.brushedAO = M.brushedAO;
  F.satin = M.satin;                        // blades, small hardware, the wrist side
  F.blasted = new THREE.MeshPhysicalMaterial({ color: 0xa3a4a7, metalness: 1, roughness: 0.52 });   // grounds of the back's engravings
  F.dark = new THREE.MeshStandardMaterial({ color: 0x121214, metalness: 0.4, roughness: 0.7 });     // behind gaps, in holes and slots
  // --- dial side
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0, roughness: 0.72, specularIntensity: 0.35 });
  F.ring = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.62, specularIntensity: 0.4 });   // white: dial.js paints the ring's colours on it
  F.silver = new THREE.MeshPhysicalMaterial({ color: COL.silver, metalness: 0.9, roughness: 0.34 });                    // dial.js adds print and grooves
  F.plate = F.polished.clone(); lifted(F.plate, 0.12, 0.05);                                                           // the frame round the ring: a dark mirror on the photographs
  if (room) F.plate.envMapIntensity = 0.55;
  F.crownEnd = F.polished.clone(); F.crownEnd.color.set(0x8f9196); lifted(F.crownEnd, 0.1, 0.06);                        // polished as well, but flat: Time+Tide's side photograph shows it as a dark mirror round a pale bean; dark grey here, never black
  F.yellow = new THREE.MeshPhysicalMaterial({ color: COL.fluo, metalness: 0, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.orange = new THREE.MeshPhysicalMaterial({ color: COL.orange, metalness: 0, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.ink, metalness: 0, roughness: 0.42, specularIntensity: 0.22 });   // no lacquer: with it the slots and counter hands went grey-brown from below
  F.slot = F.black.clone();                 // the slot and the tip of the hour and minute hands: black on every version (F.black is the counters' hands)
  F.date = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.7 });                           // the date disc's own map goes on it
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { ...GLOW };
  F.dispose = () => { if (room) room.dispose(); };
  return F;
}
