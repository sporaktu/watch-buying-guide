// The Tsuyosa's own finishes. index.js makes them once and hands them to every part as F, so parts built apart match. A part that
// needs a map of its own clones a material here and adds the map; it does not retune colour or roughness. All steel here is F's,
// not M's: it carries the room below.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the pictures, sRGB (research/watch3d/citizen-tsuyosa.md has where). The dials' own are in dial.js. */
export const COL = {
  steel: 0xd2d3d5,       // 316L: a shade over the kit's, as on the maker's front picture
  rhodium: 0xdcdcdd,     // hands and marker frames
  lumeDay: 0xf2f2ee,     // the lume by day, on markers and squares: white
  lumeHandDay: 0xeae4dc, // and in the hands: a little warmer on the press macros
  engrave: 0x3a3b3e,     // the back's lettering, dark on the pale ring (tbz_4, the maker's back)
  claspEngrave: 0xf0f1f2,   // CITIZEN on the clasp reads frosted white on satin
};
/** The glow, green with a little blue: (90, 245, 160) in the dark on 12&60's picture. */
export const GLOW = { color: '#4be08c', strength: 1 };

/**
 * STATED TRICK: steel that never goes black. A polished face shows one patch of the room, and in the page's light, a few small
 * lamps in the dark, that patch is mostly black. The real watch is seen in a room, pale above and grey below with a dark
 * window-bar or two, and its polish shows that. So this steel mirrors, besides the page's lamps, the plain room written here for every
 * direction d (the watch's axes at rest: +Z out of the dial, +Y to 12). It follows the strength of the light it stands in, so it
 * goes out at night, and it is off on the wrist, which has a room of its own.
 *   level   the room's strength on this finish      bars   how dark the dark bars are, 0 none to 1 black
 */
const CASE_DAY = 1 / 8;     // envMapIntensity of a material dressed for the display case by day (kit/display.js: 1 / GAIN)
const ROOM = `
float tsBar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float tsRoom( vec3 d, float bars ) {
  float v = 0.50 + 0.30 * smoothstep( -0.7, 0.8, d.y ) + 0.10 * d.x * d.z;
  v += 0.16 * sin( 4.6 * d.y + 2.7 * d.x + 0.6 );
  v += 0.22 * tsBar( d.y, 0.30, 0.62, 0.05 ) * smoothstep( -0.2, 0.3, d.z );
  float dark = max( tsBar( d.y + 0.35 * d.x, -0.34, -0.12, 0.05 ), tsBar( d.y - 0.25 * d.x, 0.74, 0.86, 0.04 ) );
  dark = max( dark, 0.8 * tsBar( d.x - 0.4 * d.y, 0.44, 0.58, 0.05 ) );
  return max( 0.05, v * ( 1.0 - bars * dark ) );
}`;
function inRoom(m, level, bars, key) {
  const fill = { value: 0 };
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    fill.value = scene.children.some(o => o.name === 'wrist') ? 0 : level * Math.min(1, day);
  };
  const before = m.onBeforeCompile, k = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.tsFill = fill;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float tsFill;\n${ROOM}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 tsRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix );
        vec3 tsLeast = tsFill * tsRoom( tsRay, ${bars.toFixed(2)} ) * diffuseColor.rgb, tsSeen = reflectedLight.indirectSpecular;
        reflectedLight.indirectSpecular = sqrt( tsSeen * tsSeen + tsLeast * tsLeast ); }`);
  };
  m.customProgramCacheKey = () => `${k}|tsuyosa ${key} ${bars}`;
  return m;
}
/** A clone of one of F's steels that keeps its room (three's clone() leaves out what was written into the shader). */
export function steelClone(m, change = {}) {
  const c = Object.assign(m.clone(), change), [level, bars, key] = m.userData.room;
  return inRoom(c, level, bars, key);
}

export function makeFinish(M) {
  const F = { steelClone };
  const steel = (from, level, bars, key, more = {}) => {
    const m = Object.assign(from.clone(), more);
    m.color.setHex(COL.steel);
    m.userData.room = [level, bars, key];
    return inRoom(m, level, bars, key);
  };
  // Polished: bezel, chamfers, flanks, crown, the back's ring, the links' sides and the centre row. *AO: vertex colours as shading.
  F.polished = steel(M.polished, 0.78, 0.85, 'polish');
  F.polishedAO = steel(M.polishedAO, 0.78, 0.85, 'polish');
  // Brushed: the case's top and lug facets, the drum, the outer rows, the clasp's cover, every wrist side. Coordinates as the kit's:
  // mm / BRUSH_TILE with U along the grain.
  F.brushed = steel(M.brushed, 0.55, 0.3, 'satin');
  F.brushedAO = steel(M.brushedAO, 0.55, 0.3, 'satin');
  F.satin = steel(M.satin, 0.5, 0.35, 'satin');          // clasp blades and small hardware
  // Hands and markers: rhodium. Hands are a fine satin on two sloped faces; the markers' facets are polished.
  F.rhodium = steel(M.rhodium, 0.62, 0.8, 'polish');
  F.rhodium.color.setHex(COL.rhodium);
  F.hand = steel(M.rhodium, 0.62, 0.7, 'polish', { roughness: 0.16 });
  F.hand.color.setHex(COL.rhodium);
  F.rehaut = steel(M.polished, 0.4, 0.3, 'polish', { roughness: 0.12 });   // the steel wall round the dial
  F.lume = M.lume.clone(); F.lume.color.setHex(COL.lumeDay);
  F.lume.userData.lume = { ...GLOW };                               // markers
  F.lumeHand = M.lume.clone(); F.lumeHand.color.setHex(COL.lumeHandDay);
  F.lumeHand.userData.lume = { ...GLOW };
  F.lumePrint = F.lume.clone(); F.lumePrint.userData.lume = { ...GLOW, strength: 0.75 };   // the printed squares: thinner, a shade dimmer
  F.date = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.6 });   // the date disc; dial.js adds its map
  F.engrave = new THREE.MeshStandardMaterial({ color: COL.engrave, metalness: 0.4, roughness: 0.7 });
  F.claspEngrave = new THREE.MeshStandardMaterial({ color: COL.claspEngrave, metalness: 0.35, roughness: 0.75 });
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x0a0b0c, metalness: 0.2, roughness: 0.85 });   // what lies dark behind seams and in slots
  return F;
}
