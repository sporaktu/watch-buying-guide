// This watch's finishes beside the kit's (M). index.js makes them once and hands them to every part as F.
// A part that needs a map of its own clones a material here and adds the map. Materials with a grain (satin, satinAO, wire) need
// surface coordinates: uv = mm / BRUSH_TILE, u along the grain (kit/geo.js), or the part comes out flat black.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the maker's pictures and Monochrome's photographs, sRGB; research/watch3d/stowa-marine-41.md. */
export const COL = {
  steel: 0xc9cbcd,
  hand: 0x132c4b, handEdge: 0x2d5a88,      // [R] heat-blued steel: near black-blue in shade, bright blue where a lamp catches it
  lacquer: 0xf3f3f2,                       // [R] the dial, 243 to 245 grey
  ink: 0x222222,                           // [R] numerals and track
  logo: 0x565656,                          // [R] the emblem and STOWA are printed in grey
  gilt: 0xd3ab57, script: 0xc79a3c,        // balance and wheels; the gold filling of the engraved Stowa
  jewel: 0xa3164f,
  screwBlue: 0x17457c,
};

/**
 * A polished face turned away from every lamp mirrors a nearly black room. The owner's rule is that none may go black, so the
 * darkest reflections are lifted to a grey and what is brighter keeps its own.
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
  m.customProgramCacheKey = () => `marine lifted ${studio} ${box}`;
  return m;
}

export function makeFinish(M) {
  const F = { COL }, own = [];
  const mat = (name, m) => { F[name] = m; own.push(m); return m; };
  const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  // --- the case, bezel, lugs, crown and clasp blades are polished; the turned back ring and the clasp bars satin
  mat('steel', lifted(M.polished.clone()));
  mat('steelAO', M.polished.clone()).vertexColors = true; lifted(F.steelAO);
  F.satin = M.brushed; F.satinAO = M.brushedAO;                      // the kit's satin steel, as it is
  mat('blast', metal(0xb4b6b9, 0.5));                                // engraved grounds, floors of slots
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside
  mat('gasket', M.gasket.clone());
  // --- the mesh: polished round wire, darkened by vertex colour where it dives under its neighbours
  mat('wire', lifted(metal(COL.steel, 0.16), 0.05, 0.05)).vertexColors = true;
  // --- hands
  mat('hand', lifted(metal(COL.hand, 0.16), 0.03, 0.03));
  mat('handEdge', lifted(metal(COL.handEdge, 0.12), 0.04, 0.04));
  mat('post', lifted(metal(0xd2d3d4, 0.12)));                        // the pinions' ends
  // --- movement
  mat('fine', lifted(metal(0xc6c8ca, 0.2)));                         // plain polished steel parts of the movement
  mat('gilt', lifted(metal(COL.gilt, 0.2), 0.08, 0.08));
  mat('script', lifted(metal(COL.script, 0.3), 0.08, 0.08));
  mat('screwBlue', lifted(metal(COL.screwBlue, 0.12), 0.04, 0.04));
  mat('jewel', new THREE.MeshPhysicalMaterial({ color: COL.jewel, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
