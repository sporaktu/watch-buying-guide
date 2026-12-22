// The Model 1's finishes beside the kit's (M). index.js of each Model 1 makes them once, through assemble.js, and hands them
// to every part as F. A part that needs a map of its own clones a material here and adds the map; it changes neither the
// colour nor the roughness. Materials with a grain (satin, satinAO, bridge) need surface coordinates: uv = mm / BRUSH_TILE,
// u along the grain (kit/geo.js), or the part comes out flat black.
//   makeFinish(M, look)   look: { hand, handEdge, pin?, ring?, leather, thread, lining } colours that differ from one Model 1 to the next
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the maker's own pictures (medians of lit areas), sRGB; research/watch3d/anordain-model-1-porcelain.md. */
export const COL = {
  steel: 0xc9cbcd,
  bridge: 0x4c4e53,        // the A1's dark galvanised bridges and rotor: (62,64,69) to (118,121,127) by the light
  gilt: 0xd3ab57,          // balance, regulator ring
  jewel: 0xa3164f,
  screwBlue: 0x16406b,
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
  m.customProgramCacheKey = () => `model-1 lifted ${studio} ${box}`;
  return m;
}

export function makeFinish(M, look) {
  const F = {}, own = [];
  const mat = (name, m) => { F[name] = m; own.push(m); return m; };
  const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  // --- the case: polished bezel, lug tops, bevels and crown; satin flank, lug undersides and back ring
  mat('steel', lifted(M.polished.clone()));
  mat('steelAO', M.polished.clone()).vertexColors = true; lifted(F.steelAO);
  F.satin = M.brushed; F.satinAO = M.brushedAO;                                       // the kit's satin steel, as it is
  mat('blast', metal(0xb4b6b9, 0.5));                                                 // the key slots' floors and engraved grounds
  mat('dark', new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.7 }));   // seams, holes, the inside
  mat('gasket', M.gasket.clone());
  // --- hands
  mat('hand', lifted(metal(look.hand, 0.16), 0.02, 0.02));
  mat('handEdge', lifted(metal(look.handEdge, 0.12), 0.03, 0.03));
  mat('post', lifted(metal(look.pin ?? 0xd2d3d4, 0.12)));                             // the pinion's end in the middle of the hands
  // --- movement
  mat('bridge', metal(COL.bridge, 0.34)); mat('bridgeAO', F.bridge.clone()).vertexColors = true;
  mat('bridgeEdge', lifted(metal(0x7d8086, 0.14)));                                   // a bridge's bevelled edge
  mat('fine', lifted(metal(0xc6c8ca, 0.2)));                                          // plain steel parts of the movement
  mat('gilt', lifted(metal(COL.gilt, 0.2), 0.08, 0.08));
  mat('screwBlue', lifted(metal(COL.screwBlue, 0.12), 0.03, 0.03));
  mat('jewel', new THREE.MeshPhysicalMaterial({ color: COL.jewel, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
  F.look = look;
  F.dispose = () => { for (const m of own) m.dispose(); };
  return F;
}
