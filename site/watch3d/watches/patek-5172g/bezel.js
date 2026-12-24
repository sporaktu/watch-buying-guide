// Everything above the mid-case: the polished bezel (a short upright neck that rolls over into one gently full slope), the polished ring that leads
// down from the crystal to the dial, and the box-shaped sapphire: an upright wall, a tight round shoulder, a shallow dome.
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe } from '../../kit/geo.js';
import { D } from './dims.js';

const SEGS = 360, GLASS_SEGS = 200;
// How much of the room each face of the sapphire returns. The faces are drawn additively over the dial, so a broad dome at full strength veils it.
const GLASS = { top: 0.024, under: 0.008, wall: 0.14 };
const ROLL = 0.3;                                       // [R] side: how round the bezel's upper outer edge is
const RING = [[17.38, 6.3], [17.3, 6.18], [16.62, 4.78], [16.6, 4.6]];   // [R] front: polished, from the crystal's foot to the dial's seen edge; its height [E]

/** Points of a smooth line through `pts`, n to each stretch. */
const through = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal').getPoints(n * (pts.length - 1)).map((p) => [Math.max(0, p.x), p.y]);

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), own = [];
  const mesh = (geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = !order; m.renderOrder = order; group.add(m); return m; };

  // the bezel. The slope is a long flat arc, so that its reflections slide as the watch is tipped
  const R = D.bezelR, top = [D.bezelTopR + 0.05, D.bezelTopZ], fall = Math.atan2(top[1] - 6.18, 19.12 - top[0]);   // [R] the slope passes (19.12, 6.18)
  const roll = arc(R - ROLL, 5.98, ROLL, 0, Math.PI / 2 - fall, 8), end = roll[roll.length - 1];
  const slope = Array.from({ length: 13 }, (_, i) => { const t = i / 12, bow = 0.045 * 4 * t * (1 - t); return [end[0] + (top[0] - end[0]) * t + bow * Math.sin(fall), end[1] + (top[1] - end[1]) * t + bow * Math.cos(fall)]; });
  mesh(lathe([
    [[19.0, D.bezelZ + 0.03], [R - 0.03, D.bezelZ + 0.03]], [[R - 0.03, D.bezelZ + 0.03], [R, D.bezelZ + 0.06]],
    [[R, D.bezelZ + 0.06], ...roll, ...slope.slice(1)], [top, [D.bezelTopR, D.bezelTopZ - 0.04]], [[D.bezelTopR, D.bezelTopZ - 0.04], [D.bezelTopR, 6.28]],
  ], { segs: SEGS }), F.gold, 'bezel');
  mesh(lathe([[[D.bezelTopR, 6.3], RING[0]], [RING[0], RING[1]], [RING[1], RING[2]], [RING[2], RING[3]]], { segs: SEGS }), F.gold, 'ring round the dial');
  mesh(lathe([[[D.glassR + 0.05, 6.45], [D.glassR - 0.12, 6.33]]], { segs: 160 }), M.gasket, 'gasket');

  // the sapphire: outside, inside, and the wall apart because it stands steeper to the eye and returns more
  const glass = (from, strength) => { const m = from.clone(); m.specularIntensity = strength; own.push(m); return m; };
  const out = through(D.glass.slice(1), 5), k = out.findIndex(([, z]) => z > 7.5), inside = [];
  for (let i = 0; i <= 28; i++) { const r = (D.glassR - D.glassT) * Math.sin(i / 28 * Math.PI / 2); inside.push([r, D.glassIn(r)]); }
  const foot = inside[inside.length - 1];
  mesh(lathe([inside, [foot, [foot[0], 6.34]]], { segs: GLASS_SEGS }), glass(M.crystalInner, GLASS.under), 'crystal underside', 19);
  mesh(lathe([out.slice(k)], { segs: GLASS_SEGS }), glass(M.crystal, GLASS.top), 'crystal', 20);
  mesh(lathe([[D.glass[0], ...out.slice(0, k + 1)]], { segs: GLASS_SEGS }), glass(M.crystal, GLASS.wall), 'crystal wall', 20);

  if (Math.abs(out[out.length - 1][1] - D.glassTop) > 0.01) report.warnings.push('bezel: the crystal does not reach its height');
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
