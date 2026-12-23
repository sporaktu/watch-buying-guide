// The Model 1 Porcelain's dial: a white porcelain disc under a clear glaze, with a cobalt print fired onto the glaze.
// The glass, its reflection and what one sees down in it are enamel.js; the print is porcelain-print.js. Here is the disc's shape.
// Seen in the maker's loose dial (porcelain-dsc08548-sq.jpg) and macro (porcelain-dsc09667.webp): a face with slight waves, a
// low swelling round the hole, and outside the track a fall to a round rim, where the glaze has run and lies deeper.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { makeEnamel, moundData, moundTex, slopes, waveData } from './enamel.js';
import { kept } from '../../kit/kept.js';
import { paintPorcelain, D_UNIT } from './porcelain-print.js';

// NOT IN DIMS, all [E] from those two pictures: the disc's edge, where the fall begins and how deep it goes, the swelling, the glaze
const EDGE = 16.95, FALL = 15.75, DROP = 0.42, SWELL = 0.05, GLAZE = 0.24, POOL = 0.2, REACH = 17.0;

export async function buildDial({ D, F, frozen, report }) {
  const group = new THREE.Group();
  const began = performance.now();
  const [art, moundPic, peelPic] = await kept('anordain-model-1-porcelain', 'dial', [], () => {
    const c = document.createElement('canvas'); c.width = c.height = 4096;
    paintPorcelain(c, REACH / D_UNIT);
    return [c, moundData(c, 2 * REACH, 0.03), { data: waveData(256, 11, [[1, 3, 0.0022], [6, 14, 0.0024]]), width: 256, height: 256 }];
  });
  const swell = (r) => { const t = Math.min(1, Math.max(0, (2.7 - r) / 1.2)); return SWELL * t * t * (3 - 2 * t); };
  const top = (r) => D.dialTop - DROP * Math.pow(Math.max(0, r - FALL) / (EDGE - FALL), 2.4) + swell(r);
  const enamel = makeEnamel({
    R: EDGE, hole: D.centreHole, top, thick: [GLAZE, 0, POOL], absorb: [0.1, 0.07, 0.09],
    base: { color: 0xe2e5ea, metal: false, roughness: 0.55 },
    peel: { texture: slopes(peelPic.data, peelPic.width), mm: 11, amount: 1 },
    coat: 0.7,      // [E] a full mirror paled the print at low angles in the studio light, which the maker's pictures do not show
    art, mound: moundTex(moundPic.data, moundPic.width), artR: REACH, print: { color: 0x0c3a9e, metal: 0, roughness: 0.4, coat: 1, height: 0.03, edge: 0.03, shade: 0.3 },
  });
  const low = top(EDGE), body = new THREE.MeshPhysicalMaterial({ color: 0xf1f0ec, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const disc = new THREE.Mesh(lathe([[[D.centreHole, D.moveTop], [EDGE, D.moveTop]], [[EDGE, D.moveTop], [EDGE, low]], [[D.centreHole, top(D.centreHole)], [D.centreHole, D.moveTop]]], { segs: 128 }), body);
  disc.name = 'porcelain body'; disc.receiveShadow = true;
  group.add(enamel.mesh, disc);
  report.dial = { texture: art.width, pixelsPerMm: +(art.width / (2 * REACH)).toFixed(1), paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: enamel.dispose };
}
