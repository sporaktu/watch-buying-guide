// The steel of the Horage Supersede, one set for every watch of that name, so two of them side by side are the same metal. The kit's own
// materials with settings: nothing is written into a shader here.
//
//   polish(metal)          a mirror in this steel's own light room (rooms.js, POLISH), through kit/facet.js: in the studio, in the display case
//                          with the case's lamps over it, on the wrist mixed with the wrist's own room; it goes dark with the night
//   brushed(room, shaded)  the kit's satin with a coarser lay of its own scratches, a room of its own (BAND, SATIN, RING) and less glare from
//                          the stage's hard lamps. keepLight() (families/datejust) keeps a dim copy of that room in the display case
import * as THREE from '../../vendor/three.module.js';
import { facetMetal } from '../../kit/facet.js';
import { calm } from '../datejust/finish.js';
import { keepLight } from '../datejust/caselight.js';
import { BAND, POLISH, RING, SATIN } from './rooms.js';

export const STEEL = 0xd0d1d3;           // 904L, a shade whiter than the kit's 316L (#c9cbce)
const GLARE = 0.6;                       // [E] the share of the lamps' glare taken off the brushing: they laid one white sheet over a link
const LINES = [0.8, 0.55], SCRATCHES = [0.8, 0.85];     // how often the kit's 9 mm tile repeats: its own rows melt into one tone at whole-watch size
const STREAK = 0.36;
const PLACE = 0.4;                       // [E] how much of the display case itself the brushing mirrors: at the kit's 0.8 it laid one pale tone over the steel's own light and dark
const ROOMS = { band: BAND, satin: SATIN, ring: RING };

/** A room as an environment map, for the plain studio light. */
function baked(renderer, room, size) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${room}\nvoid main() { gl_FragColor = vec4( vec3( room( normalize( vDir ) ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}

// How much of the display case the movement's metals mirror. The kit gives a matt metal 0.56, and at that the ribbed bridge and its neighbours sank to one
// dark brown behind the glass; photographs have the ribs run from dark to silver.
const LIT = [[/ribs/, 1.2], [/grid|cock|well|steel/, 1.05], [/gold|gilt|print|balance/, 1.0], [/screw/, 0.8]];
/** The K2 behind its glass, once built. */
export function lightMovement(group) {
  group.traverse((o) => { const lit = o.isMesh && LIT.find(([name]) => name.test(o.name)); if (lit) o.material.userData.sparkle = { room: 'soft', strength: lit[1] }; });
}

/** renderer: none in a check that runs in node, which gets the plain settings. */
export function makeMetal(M, renderer) {
  const maps = {}, own = [];
  if (renderer) for (const k of Object.keys(ROOMS)) maps[k] = baked(renderer, ROOMS[k], 256);
  const laid = (map, [along, across]) => { if (!map) return map; const t = map.clone(); t.repeat.set(along, across); t.needsUpdate = true; own.push(t); return t; };
  const lines = laid(M.satin.map, LINES), scratches = laid(M.satin.normalMap, SCRATCHES);
  const S = {
    polish(metal = M.polished, { shaded = false, color = STEEL, light = POLISH } = {}) {
      const m = facetMetal(metal, { light }); m.color.set(color); m.vertexColors = shaded;
      m.userData.sparkle = { room: 'sharp', strength: 1 };       // the case's sharp lamps whatever the roughness: kit/facet.js takes the soft ones for the studio's
      return m;
    },
    /** The movement's bevels: the same polish, a step quieter behind the glass. */
    bridge: () => S.polish(M.polished, { light: POLISH.replace('return all', 'return 0.6 * all') }),
    brushed(room, { shaded = false, color = STEEL } = {}) {
      const m = M.satin.clone();
      m.color.set(color); m.vertexColors = shaded; m.map = lines; m.normalMap = scratches; m.anisotropy = STREAK;
      m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: PLACE } };
      if (maps[room]) m.envMap = maps[room].texture;
      return keepLight(calm(m, GLARE), ROOMS[room], `supersede ${room}`);
    },
    dispose() { for (const t of own) t.dispose(); for (const t of Object.values(maps)) t.dispose(); },
  };
  return S;
}
