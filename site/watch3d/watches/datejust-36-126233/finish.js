// The Datejust's own finishes. Its steel is the kit's, unchanged; its gold is the kit's steel recoloured, so the two
// metals take the light alike and differ only in colour, as they do on the watch. Every part is given these as F.
//
// 18 ct yellow gold: on the maker's picture it runs from a pale cream (255, 239, 204) where it mirrors a lamp, through
// (200, 164, 104), to a near black (30, 8, 0) where it mirrors the dark [R]. The metal's own colour is what turns white
// light into the middle of that range: a yellow with a little red, neither orange nor green.
import * as THREE from '../../vendor/three.module.js';

export const GOLD = 0xffd992;        // the polished metal
const GOLD_SATIN = 0xf5cd88;         // the same gold brushed: a shade deeper, as the grain hides from the lamps
const INK = 0x120d08;                // the dial's printing: black, with the dial's warmth in it

// The studio is made for steel: its dark is a mid grey, which this gold turns olive, and its lamps reach only a tan. On the
// real watch polished gold jumps from a red-brown near black to cream. So polished gold gets a steeper curve: what comes back
// dark is held darker and redder, what comes back bright is lifted and paler. It works on the light the metal has mirrored,
// so the pattern and its movement stay the studio's own.
// The band's gold is broad and bowed, and in photographs it stays yellow where the bezel's flutes go black: only its valleys
// are dark. So its dark end is held up (BAND_DARK), and its valleys get their dark from their vertex colours.
const DARK = 'vec3( 0.42, 0.27, 0.2 )', BAND_DARK = 'vec3( 2.1, 1.62, 1.0 )';
const curve = (dark) => `
  {
    float goldY = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );
    float goldT = smoothstep( 0.02, 0.4, goldY );
    vec3 goldDark = outgoingLight * ${dark};
    vec3 goldLit = mix( outgoingLight, goldY * vec3( 1.12, 1.0, 0.74 ), 0.3 ) * 1.6;
    outgoingLight = mix( goldDark, goldLit, goldT );
  }
#include <opaque_fragment>`;
function curved(m, dark = DARK) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', curve(dark)); };
  m.customProgramCacheKey = () => `datejust-36 gold ${dark}`;
  return m;
}

/** Makes the watch's own materials from the kit's. Call once per build. */
export function makeFinish(M) {
  const F = {};
  const from = (base, color, more = {}) => { const m = base.clone(); m.color.set(color); Object.assign(m, more); return m; };
  // Polished gold: crown, hands, settings, coronets, the clasp's strip, the Jubilee's middle rows.
  F.gold = curved(from(M.polished, GOLD, { roughness: 0.06 }));
  // A sharper mirror with flat facets only: the bezel's flutes, the settings' bevels.
  F.goldMirror = curved(from(M.polished, GOLD, { roughness: 0.025 }));
  // Polished, with vertex colours as shading (a groove's dark). Give every vertex a grey, 1 = none.
  F.goldAO = curved(from(M.polishedAO, GOLD, { roughness: 0.06 }));
  // The same for the bracelet and the clasp's strip.
  F.goldBand = curved(from(M.polishedAO, GOLD, { roughness: 0.06 }), BAND_DARK);
  // Brushed gold: UVs in mm / BRUSH_TILE with U along the grain, as M.brushed.
  F.goldSatin = from(M.brushed, GOLD_SATIN);
  F.ink = new THREE.MeshStandardMaterial({ color: INK, metalness: 0, roughness: 0.42 });
  return F;
}
