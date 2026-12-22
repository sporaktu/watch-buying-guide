// The 903 Jubilaeum's own finishes, beside the kit's (M): polished and satin grade 5 titanium, the electroplated blue
// dial, the rhodium-plated sub-dials, the solid lume ceramic, the prints, and the movement's metals. index.js makes them
// once and hands them to every part as F, so parts built separately match. A part that needs a map of its own clones a
// material here and adds the map; it does not change the colour or the roughness.
//
// NO PART USES M.polished, M.brushed OR M.satin: those are steel. This watch is titanium outside, everywhere.
// Every material that carries a grain (tiSatin, tiSatinAO, plate) needs surface coordinates: uv = mm / BRUSH_TILE, u along
// the grain (kit/geo.js), or the part comes out flat black.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';
import { BrushedMaterial } from '../../kit/brushed.js';

/** Colours sampled off Sinn's own pictures (medians of lit areas), sRGB; research/watch3d/sinn-903-jubilaeum.md. */
export const COL = {
  tiPolished: 0xbdbab5,   // lugs (243,240,235) and (227,224,219), end links (216,213,207): a pale, nearly neutral grey
  tiSatin: 0xb0aca5,      // links (207,201,191), flank (243,240,234) in full light: a touch warmer than the polished parts
  ring: 0xb2b0ab,         // slide-rule ring (196,188,182) to (242,235,227)
  dial: 0x1d3a66,         // sunburst from (51,72,103) through (68,102,150)
  dialPrint: 0xeef0f2,
  script: 0xe9ebec,       // the applied Sinn
  sub: 0xd6d3cc,          // (150,147,140) to (225,221,212)
  red: 0xc3162a,          // the scales' red and the arrow
  black: 0x0c0d0f,        // the ring's print, the sub-dial hands
  lume: 0xe6ecec,         // the ceramic by day: (232,241,242) in full light, (202,204,199) in even light
  blued: 0x113768,        // blued screws and the column wheel: (12,54,92) in even light
  gold: 0xd9b56a,         // balance and wheels
  jewel: 0xb0174a,
};

/** The hybrid ceramic at night, sampled off Sinn's lume pictures: (156,227,237) at the core of a glowing bar, one colour. */
export const GLOW = '#5fdcec';

/**
 * The room the titanium mirrors. The kit's studio is dark between its lamps, which suits steel; Sinn photographs this
 * watch in a tent of pale cloth, so that its lugs and links stay light grey to their tips. So: a pale room without any colour
 * of its own, brighter overhead and in front, with a few soft lamps, and narrow dark strips that draw a crisp line where
 * a polished edge turns. The strips are 3 to 4 degrees wide, much less than a link or a lug shows, so none turns a whole face dark. The display-case light puts its own
 * room in place of this one. Directions are the watch's: z out of the dial, y to 12.
 */
function tent(renderer) {
  const scene = new THREE.Scene(), sphere = new THREE.SphereGeometry(60, 48, 32);
  scene.add(new THREE.Mesh(sphere, new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;
      float lamp( vec3 d, vec3 at, float from, float to ) { return smoothstep( cos( to ), cos( from ), dot( d, normalize( at ) ) ); }
      float strip( float a, float at, float half_, float soft ) { return 1.0 - smoothstep( half_, half_ + soft, abs( a - at ) ); }
      void main() {
        vec3 d = normalize( vDir );
        float az = degrees( atan( d.x, d.z ) ), el = degrees( asin( clamp( d.y, -1.0, 1.0 ) ) );
        float v = 0.72 + 0.95 * smoothstep( 0.05, 0.62, d.z ) + 0.16 * smoothstep( -0.5, 0.7, d.y ) + 0.4 * smoothstep( 0.55, 0.95, abs( d.x ) );
        v += 0.6 * lamp( d, vec3( -0.45, 0.62, 0.72 ), 0.3, 0.45 );
        v += 0.7 * lamp( d, vec3( 0.1, 1.0, 0.0 ), 0.35, 0.6 );
        v += 0.4 * lamp( d, vec3( 0.0, 0.85, 0.45 ), 0.5, 0.85 ) + 0.45 * lamp( d, vec3( 0.0, -0.85, 0.45 ), 0.5, 0.85 );
        v += 1.0 * lamp( d, vec3( -0.5, 0.45, -0.8 ), 0.3, 0.5 );
        v += 0.8 * strip( az, 78.0, 4.0, 1.5 ) * strip( el, 12.0, 34.0, 6.0 );
        v += 0.7 * strip( az, -88.0, 4.0, 1.5 ) * strip( el, 8.0, 32.0, 6.0 );
        v += 0.7 * strip( az, 140.0, 5.0, 1.5 ) * strip( el, -4.0, 34.0, 6.0 );
        float front = smoothstep( 0.0, 0.08, d.z ), level = strip( el, -21.0, 1.5, 1.0 ) * front;
        level = max( level, strip( el, 72.0, 1.5, 1.0 ) * front );
        level = max( level, strip( abs( el ), 62.0, 1.2, 1.0 ) * ( 1.0 - front ) );
        float upright = 0.6 * max( strip( abs( az ), 66.0, 1.5, 1.0 ), strip( abs( az ), 112.0, 1.5, 1.0 ) ) * strip( el, 0.0, 45.0, 6.0 );
        v = mix( v, 0.06, max( level, upright ) );
        gl_FragColor = vec4( vec3( v ), 1.0 );
      }`,
  })));
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(scene, 0, 0.1, 200, { size: 512 });   // the studio's size: no new shader
  pmrem.dispose(); sphere.dispose(); scene.children[0].material.dispose();
  return room;
}

/**
 * The stage's key lamp is warm, and on satin its glow came out cream where Sinn's pictures are grey. This takes most of a
 * lamp's own tint off titanium and leaves the metal's. A clone needs it again: three.js does not copy it.
 */
function neutral(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      { float light = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );
        outgoingLight = mix( outgoingLight, light * vec3( 1.04, 0.998, 0.905 ), 0.75 * metalnessFactor ); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sinn-903 neutral';
  return m;
}

/**
 * In the display case a polished face turned away from every lamp mirrors a nearly black room. Sinn's polished titanium is
 * never darker than mid-grey, so there its darkest reflections are lifted to that; what is brighter keeps its own. Only
 * there: the case gives a material a room about 0.2 strong, the studio 1, and night next to none.
 *   studio   the least light in the studio, for parts that mirror the kit's own dark room there; its blue is taken off them too
 */
function lifted(m, studio = 0) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = mix( 0.15, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.08, 0.2, envMapIntensity ) * smoothstep( 0.001, 0.008, light );
        ${studio ? 'outgoingLight = mix( outgoingLight, light * vec3( 1.04, 0.998, 0.905 ), 0.75 * step( 0.6, envMapIntensity ) );' : ''}
        outgoingLight *= pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ) / light; }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sinn-903 lifted ${studio}`;
  return m;
}

/** Call once in build(). F.dispose() frees the room. */
export function makeFinish(M, renderer) {
  const F = {};
  // --- titanium. The brushed and the blasted parts are the kit's (makeTitanium). Its colour and sheen are set for matt
  // grade 2; this case is grade 5, whose satin is paler and catches more light, so the satin is set to Sinn's pictures.
  // The kit has no polished titanium: that one is this watch's own.
  const T = makeTitanium(M);
  F.tiPolished = new THREE.MeshPhysicalMaterial({ color: COL.tiPolished, metalness: 1, roughness: 0.075 });
  F.tiPolishedAO = F.tiPolished.clone(); F.tiPolishedAO.vertexColors = true;
  // Drawn by the kit's brushed class, which mirrors the room softly and drawn out across the grain: satin, not matt.
  F.tiSatin = new BrushedMaterial().copy(T.satin);
  F.tiSatin.color.set(COL.tiSatin); F.tiSatin.metalness = 1; F.tiSatin.roughness = 0.27; F.tiSatin.anisotropy = 0.5;
  F.tiSatin.normalScale.set(0.2, 0.2);              // that class shows the scratches more: at the kit's 0.4 they looked like wood
  F.tiSatinAO = F.tiSatin.clone(); F.tiSatinAO.vertexColors = true;
  const room = renderer ? tent(renderer) : null;                                                        // none in node
  if (room) for (const m of [F.tiPolished, F.tiPolishedAO, F.tiSatin, F.tiSatinAO]) m.envMap = room.texture;
  for (const m of [F.tiSatin, F.tiSatinAO]) {
    m.envMapIntensity = 0.72;                       // satin stands a step below the polished parts...
    m.userData.sparkle = { room: 'sharp', strength: 0.8 };   // ...and the display-case light, which has its own balance, is given that back
  }
  neutral(F.tiSatin); neutral(F.tiSatinAO); F.neutral = neutral;
  for (const m of [F.tiPolished, F.tiPolishedAO]) lifted(m).userData.sparkle = { room: 'sharp', strength: 1.8 };
  // Two polished parts that the pale room made look like plaster beside Sinn's picture. Crown and pushers are small and round and
  // show strong dark bands there: they mirror the kit's studio, but never black. The scalloped rim is a step under the lugs.
  F.tiTurned = lifted(F.tiPolishedAO.clone(), 0.15); F.tiTurned.envMap = null;
  F.tiRim = lifted(F.tiPolishedAO.clone(), 0.15); F.tiRim.envMapIntensity = 0.62; F.tiRim.userData.sparkle = { room: 'sharp', strength: 2.9 };
  F.dispose = () => { if (room) room.dispose(); };
  F.tiBlast = T.blasted;                                                                                // grounds of engravings
  F.dark = new THREE.MeshStandardMaterial({ color: 0x12110f, metalness: 0.4, roughness: 0.7 });         // behind seams and in holes
  // --- dial side
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0.85, roughness: 0.34 });       // dial.js adds its maps
  F.sub = new THREE.MeshPhysicalMaterial({ color: COL.sub, metalness: 1, roughness: 0.3 });             // dial.js adds its grooves
  F.ring = new THREE.MeshPhysicalMaterial({ color: COL.ring, metalness: 1, roughness: 0.42 });          // bezel.js adds the print
  F.white = new THREE.MeshStandardMaterial({ color: COL.dialPrint, metalness: 0, roughness: 0.55 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.42, specularIntensity: 0.5 });
  F.rhodium = M.rhodium.clone();                                                                        // hubs, sub-dial edges
  F.hand = F.sub.clone(); F.handEdge = F.rhodium.clone();                                               // hand frames: pale from every side
  if (room) F.hand.envMap = F.handEdge.envMap = room.texture;
  F.hand.envMapIntensity = 0.55; F.handEdge.envMapIntensity = 0.75;                                     // a step under the lume, as photographed
  // The applied Sinn is pale from every side on the photographs, so it is not left to mirror the room.
  F.script = new THREE.MeshPhysicalMaterial({ color: COL.script, metalness: 0, roughness: 0.45, specularIntensity: 0.6 });
  F.lume = new THREE.MeshPhysicalMaterial({ color: COL.lume, metalness: 0, roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  // --- movement
  F.blued = new THREE.MeshPhysicalMaterial({ color: COL.blued, metalness: 1, roughness: 0.16 });
  F.gold = new THREE.MeshPhysicalMaterial({ color: COL.gold, metalness: 1, roughness: 0.22 });
  F.jewel = new THREE.MeshPhysicalMaterial({ color: COL.jewel, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  return F;
}
