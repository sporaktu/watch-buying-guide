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
// The clasp's cover is one broad, gently bowed strip: on photographs it is a smooth run of yellow [R, clasp-closed-2.jpg], so
// its dark end is held up.
const DARK = 'vec3( 0.42, 0.27, 0.2 )', COVER_DARK = 'vec3( 2.1, 1.62, 1.0 )';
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

// A hand is a roof with two faces. On the maker's picture one of them is always pale (about 244 of 255) and the other nearly
// black (10 to 80), the pale one towards 12 [R]; that is what makes a gold hand readable on a gold dial. In the studio, for
// many hours of the day, both faces mirror the same lamp and the hand is lost. So here the two are made to differ: which is
// pale goes by the hand's own direction, and they change places when the watch is tipped some 35 degrees to 12 or to 6.
// This is a drawing aid, like the bezel's cards, and not a thing in the room. Night dims it with the rest.
const TWO_TONE = `
#ifdef USE_ENVMAP
  {
    vec2 handUp = vec2( - 0.39, 0.92 );
    vec3 handEye = inverseTransformDirection( normalize( vViewPosition ), viewMatrix );
    float handLit = vHandSide * ( dot( vHandAcross, handUp ) < 0.0 ? - 1.0 : 1.0 ) * cos( 2.7 * dot( handEye.xy, handUp ) );
    vec3 handLight = diffuseColor.rgb * envMapIntensity;
    vec3 handTone = mix( min( outgoingLight, 0.05 * handLight ), max( outgoingLight, handLight * vec3( 4.2, 4.6, 5.6 ) ), smoothstep( - 0.05, 0.05, handLit ) );
    outgoingLight = mix( outgoingLight, handTone, smoothstep( 0.6, 0.9, abs( vHandSide ) ) );
  }
#endif
#include <opaque_fragment>`;
function twoTone(gold) {
  const m = gold.clone(), before = gold.onBeforeCompile, key = gold.customProgramCacheKey();
  const vary = 'varying float vHandSide;\nvarying vec2 vHandAcross;\n';
  m.onBeforeCompile = (s, renderer) => {
    // A roof face leans 13 degrees to its side of the ridge, which runs along Y; the hubs' flat tops do not lean at all.
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vHandSide = normal.z > 0.9 ? clamp( normal.x / 0.22, - 1.0, 1.0 ) : 0.0;
      vHandAcross = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xy;`);
    s.fragmentShader = vary + s.fragmentShader.replace('#include <opaque_fragment>', TWO_TONE);
    before.call(m, s, renderer);
  };
  m.customProgramCacheKey = () => `${key}|two tone`;
  return m;
}

/** Makes the watch's own materials from the kit's. Call once per build. */
export function makeFinish(M, rooms) {
  const F = {};
  const from = (base, color, more = {}) => { const m = base.clone(); m.color.set(color); Object.assign(m, more); return m; };
  // Polished gold: crown, hands, settings, coronets, the clasp's strip, the Jubilee's middle rows.
  F.gold = curved(from(M.polished, GOLD, { roughness: 0.06 }));
  // A sharper mirror with flat facets only: the bezel's flutes, the settings' bevels.
  F.goldMirror = curved(from(M.polished, GOLD, { roughness: 0.025 }));
  // Polished, with vertex colours as shading (a groove's dark). Give every vertex a grey, 1 = none.
  F.goldAO = curved(from(M.polishedAO, GOLD, { roughness: 0.06 }));
  // The same for the bracelet's middle rows, in the band's own room, and for the clasp's strip.
  F.goldBand = curved(from(M.polishedAO, GOLD, { roughness: 0.06, envMap: rooms.band }));
  F.goldCover = curved(from(M.polishedAO, GOLD, { roughness: 0.06 }), COVER_DARK);
  // The hands' roofs, which hands.js builds with a ridge along Y.
  F.goldHand = twoTone(F.goldMirror);
  // Brushed gold: UVs in mm / BRUSH_TILE with U along the grain, as M.brushed.
  F.goldSatin = from(M.brushed, GOLD_SATIN);
  F.ink = new THREE.MeshStandardMaterial({ color: INK, metalness: 0, roughness: 0.42 });
  return F;
}

/** The kit's materials with this watch's bright room in the steel. The kit's own are left alone; M.dark and the rest pass through. */
export function brightSteel(M, rooms) {
  const S = { ...M };
  for (const [k, strength] of [['polished', 1], ['polishedAO', 1], ['brushed', 1.05], ['brushedAO', 1.05], ['satin', 0.9]]) {
    S[k] = M[k].clone();
    S[k].envMap = rooms.steel;
    S[k].envMapIntensity = strength;
  }
  S.linkEnds = S.polishedAO.clone();
  S.linkEnds.envMap = rooms.ends;
  return S;
}
