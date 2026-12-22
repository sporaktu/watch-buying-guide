// The 007 Edition's own finishes, beside the kit's (M): grade 2 titanium, the brown aluminium of dial and bezel ring, the
// darkened hands and marker frames, the red, and the two colours of lume. index.js makes them once and hands them to every
// part as F, so parts built separately match. A part that needs a map of its own clones a material here and adds the map;
// it does not change the colour or the roughness. Satin titanium needs surface coordinates: uv = mm / BRUSH_TILE, u along
// the grain.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours, sRGB. Omega's front picture is a studio composite, more orange than the watch is; Time+Tide's macro (even
 *  light, no sky in it) and three wrist photographs agree with one another, so the hues lean on those. Figures there:
 *  dial markers (193,168,145) and (209,174,139), bezel scale (170,142,121), dial (68,59,53), (58,53,49), (52,47,42).
 *  The room's lamps are warm: on the screen a colour comes out redder than it is written here, so these are paler. */
export const COL = {
  dial: 0x302d2b,       // "tropical" brown, near black, only a little warmer than grey
  insert: 0x2b2625,     // the bezel ring, a touch darker and redder
  lume: 0xc8af94,       // vintage: a cream tan
  lumeRing: 0xbea593,   // the bezel's scale, pinker than the dial's
  print: 0xd0b59a,      // dial print and ticks
  red: 0xc8242b,        // Seamaster and the seconds hand's tip
  frame: 0x8f8b87,      // marker frames: plain satin titanium grey
  hand: 0x86827e,       // the hands' brushed metal: bright where it catches a lamp, bronze-dark where it does not
};

/** Super-LumiNova in the dark: blue everywhere but the minute hand and the bezel's pip, which are green so a diver can
 *  read the one against the other. [P] three reviews; the photograph in the dark shows the two colours. */
export const GLOW = { blue: '#5fc4ff', green: '#6dffa4' };

/** Two additions to the kit's satin titanium, after its material is set up in the shader.
 *  1. Down in a groove or in the weave, metal cannot see the lamps at a glancing angle, so the glancing reflection fades with
 *     the darkening in the vertex colours.
 *  2. The brushing's highlight is drawn out along the grain, whose direction comes from the surface coordinates. On a small
 *     face where they do not change in one direction (an end, a bevel) that direction is lost and the highlight ran away to
 *     pure white, whatever the shade: white dashes under the bezel, white ends on the clasp. There it is plain satin. */
const satinFix = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
	#ifdef USE_COLOR
		material.specularF90 *= vColor.g * vColor.g;
	#endif
	#ifdef USE_ANISOTROPY
		if ( length( cross( material.anisotropyT, material.anisotropyB ) ) < 0.15 ) {
			material.anisotropyT = normalize( cross( normal, abs( normal.z ) < 0.9 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );
			material.anisotropyB = cross( normal, material.anisotropyT );
			material.anisotropy = 0.0;
			material.alphaT = pow2( material.roughness );
		}
	#endif`);
};

export function makeFinish(M) {
  const F = {};
  const { satin, satinAO, blasted, tooth } = makeTitanium(M);
  F.ti = satin;                                           // satin titanium: case, lugs, bezel edge, end bars, clasp, back
  F.tiAO = satinAO.clone();                               // the same with darkened corners in the vertex colours
  F.blast = blasted;                                      // blasted grounds of the case back, grounds of engravings
  F.blastTooth = blasted.clone(); F.blastTooth.normalMap = tooth; F.blastTooth.normalScale.setScalar(0.35);
  F.mesh = satinAO.clone();                               // the wire: darker where the coils sink into one another
  F.mesh.roughness = 0.42;                                // ground a little smoother than the case, so the ovals flash as it turns
  for (const m of [F.ti, F.tiAO, F.mesh]) m.onBeforeCompile = satinFix;   // a further clone() must be given it again
  F.dial = new THREE.MeshStandardMaterial({ color: COL.dial, metalness: 0.25, roughness: 0.62 });       // matt, fine grain
  F.insert = new THREE.MeshStandardMaterial({ color: COL.insert, metalness: 0.35, roughness: 0.5 });    // matt aluminium
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.65 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  F.frame = M.brushed.clone(); F.frame.color.set(COL.frame);
  F.hand = M.brushed.clone(); F.hand.color.set(COL.hand);
  F.ink = new THREE.MeshStandardMaterial({ color: 0x23211f, metalness: 0.3, roughness: 0.8 });          // the floor of dark engravings
  const lume = (color, glow, strength) => { const m = M.lume.clone(); m.color.set(color); m.userData.lume = { color: glow, strength }; return m; };
  F.lume = lume(COL.lume, GLOW.blue, 1);                  // markers, hour hand, seconds hand
  F.lumeGreen = lume(COL.lume, GLOW.green, 1);            // minute hand
  F.lumeRing = lume(COL.lumeRing, GLOW.blue, 0.8);        // the bezel's scale
  F.lumePip = lume(COL.lume, GLOW.green, 1);              // the bezel's pip
  return F;
}
