// The Watermel0n's own finishes and colours beside the kit's (M). index.js makes them once and hands them to every part as F. A part that
// needs a map of its own clones a material here and adds the map; it changes neither the colour nor the roughness. Materials with a grain
// (F.satin, F.satinAO) need surface coordinates: uv = mm / BRUSH_TILE, u along the grain, or the part comes out flat black.
import * as THREE from '../../vendor/three.module.js';

/** Colours, sRGB. [R] sampled on two of the maker's photographs of the current dial, a straight-on one (01WMB_Nav_Menu_Thumbnail.jpg) and a close
 *  one (01WMB_1.png), in lit areas; where they differ, the middle of the two. */
export const COL = {
  ring: '#b5c87b',            // the pale yellow-green rind that carries the tachymeter
  ringBright: '#8ccb5d',      // the brighter green just inside it...
  ringDash: '#30b858',        // ...and the deeper green dashes on that
  // the flesh, from the middle outwards: [radius in mm, colour]. A dusty pink that ripens to watermelon red
  pink: [[0, '#d08c8e'], [4, '#d58e90'], [6, '#d98386'], [7.75, '#d57277'], [9.25, '#da6367'], [10.75, '#d95358'], [12.25, '#d7474c'], [13.75, '#d63a3f'], [14.4, '#d2343a']],
  counter: ['#b6cd7b', '#a2d476', '#89cc5b'],   // the minute counter's three thirds, clockwise from 0
  seconds: '#de7376', secondsDark: '#d05255',   // the small seconds' floor, and its deeper parts
  ink: '#0d0e0e',             // every line of print, the seeds, the hands
  tip: '#e3e2e9',             // the white ends of the chronograph's two hands
  lume: '#d6d2cc',            // the hands' lume by day: (173,165,161) to (181,162,158) in the shade of the photo, near white in the light
  glow: '#8dffa8',            // C3 at night: yellow-green [M for the grade; its hue is inferred]
  leather: '#202022', leatherLit: '#2f2f34', thread: '#151516', lining: '#1d1c1c',
  gilt: 0xd8b065, blued: 0x1c56a8, jewel: 0xa3164f, blackPlate: 0x17181a,
};

/**
 * A polished face turned away from every lamp mirrors a nearly black room. The owner's rule is that none may go black, so the darkest
 * reflections are lifted to a grey and what is brighter keeps its own.
 *   studio, box   the least light of the face in the studio and in the display case (whose rooms are about 0.2 strong)
 * Night leaves next to no room at all, and there the lift goes with it. A clone needs lifted() again: three.js does not copy it.
 */
export function lifted(m, studio = 0.12, box = 0.12) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
        outgoingLight *= pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ) / light; }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `watermel0n lifted ${studio} ${box}`;
  return m;
}

export function makeFinish(M) {
  const F = {}, own = [];
  const mat = (name, m) => { F[name] = m; m.name = m.name || name; own.push(m); return m; };
  const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  const plain = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, ...more });
  // --- the case
  mat('steel', lifted(M.polished.clone()));                                 // polished: bezel, lug edges and tips, crown, pushers, the back's bevel, buckle
  mat('steelAO', M.polished.clone()).vertexColors = true; lifted(F.steelAO); //   the same with vertex-colour shading
  F.satin = M.brushed; F.satinAO = M.brushedAO;                             // the band and the lugs' flanks: the kit's satin steel, as it is
  mat('blast', metal(0xb0b2b5, 0.46));                                      // the back's lettered ring and slope, a fine even grey; sunk letters' floors
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside of the case
  mat('gasket', M.gasket.clone());
  mat('flange', lifted(metal(0xbfc2c5, 0.16), 0.1, 0.1));                   // the steel ring between dial and crystal
  // --- hands
  mat('handBlack', plain(0x0b0b0c, 0.3, { clearcoat: 0.35, clearcoatRoughness: 0.25 }));   // black paint, all five hands
  mat('handWhite', plain(COL.tip, 0.5));                                    // the painted ends of the chronograph's hands
  mat('lume', new THREE.MeshStandardMaterial({ color: COL.lume, metalness: 0, roughness: 0.62 }));
  F.lume.userData.lume = { color: COL.glow, strength: 0.9 };                // the stage lights it at night
  mat('post', lifted(metal(0xd2d3d4, 0.12)));                               // the pinions' ends
  // --- movement
  mat('plate', metal(COL.blackPlate, 0.42, { envMapIntensity: 1.3 }));      // the all-black main plate
  mat('lever', lifted(metal(0xc4c6c8, 0.22)));                              // the chronograph's steelwork: levers, springs, hammer
  mat('leverEdge', lifted(metal(0xd4d6d8, 0.1)));                           // its polished edges
  mat('gilt', lifted(metal(COL.gilt, 0.2), 0.08, 0.08));                    // wheels
  mat('blued', lifted(metal(COL.blued, 0.12), 0.05, 0.05));                 // screws
  mat('jewel', plain(COL.jewel, 0.08, { clearcoat: 1, clearcoatRoughness: 0.03 }));
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
