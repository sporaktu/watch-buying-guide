// What the hard top leaves behind when it comes off, whole or only its two front panels: the painted rails over the doors, which run on into the bars
// down to the body's rear corners, the rubber the panels closed on, and the sockets of their latches. Read off two pictures of Code Orange Raptors
// without their tops (stage-3/reference/interior/roof-off and doors-off) [P]; no picture shows a Raptor with only its front panels off.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { Bag, drape } from '../bag.js';
import { roundBox, sweep, bend, bolt, plate } from '../shapes.js';
import { roundPoly } from '../../watch3d/kit/geo.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const bar = (w, h, r) => roundPoly([[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]], 0, fewer(5, 2)), V = (p) => new THREE.Vector3(...p), SEAM = D.ROOF.seam1;
function rails(B, whole) {
  if (detail.k < 0.4) B.least = 60;
  const end = whole ? [[2300, 1366, 690], [2480, 1364, 686], [2640, 1351, 664], [2760, 1346, 655]] : [[SEAM + 60, 1366, 690]], low = whole ? [[2300, 1332, 700], [2560, 1332, 699]] : [[SEAM + 60, 1332, 700]];
  B.both(sweep(bar(48, 50, 16), bend([[1112, 1360, 682], [1400, 1366, 690], ...end], 200, fewer(5, 2)), { up: [0, 1, 0] }), 'paint'); B.both(sweep(bar(20, 28, 6), bend([[1096, 1328, 694], [1400, 1332, 700], ...low], 200, fewer(4, 2)), { up: [0, 1, 0] }), 'rubber');
  // the rubber on the rail that the panels lay on, and the black pads with the latches' sockets
  B.both(sweep(bar(15, 9, 4), bend([[1130, 1389, 672], [1400, 1394, 679], [whole ? 2480 : SEAM + 40, 1394, 679]], 200, fewer(4, 2)), { up: [0, 1, 0] }), 'rubber');
  // they lie on the cabin's own padded rails, whose top is not level
  for (const x of whole ? [1190, 1690, 1910, 2440] : [1190, 1690]) { const y = x < 1300 ? D.lerp(1381, 1401, (x - 1070) / 230) : x < 1800 ? D.lerp(1401, 1405, (x - 1300) / 500) : D.lerp(1405, 1397, (x - 1800) / 800); B.both(roundBox(112, 14, 46, 6, 2).translate(x, y - 1, 636), 'trim'); B.both(roundBox(44, 4, 24, 1.5, 1).translate(x, y + 7, 634), 'dark'); if (detail.k > 0.5) for (const d of [-42, 42]) B.both(bolt(6, 4, { socket: true }).rotateX(-Math.PI / 2).translate(x + d, y + 6, 640), 'zincbolt'); }
  // along the back of the windshield's header: rubber, and two sockets a side
  const lip = [], n = fewer(20, 8), o = [0, 0, 0]; for (let i = -n; i <= n; i++) { const z = i / n * 640; D.roof(D.LIP_X(z) + 22, z, o); lip.push(V([o[0], o[1] - 14, z])); }
  B.add(sweep(bar(30, 22, 8), lip, { up: [0, 1, 0] }), 'rubber'); 
  // it goes round the header's corner and down to the rail, broad there: a black block on every picture
  { const P = [], m = fewer(12, 5), q = [0, 0, 0]; for (let i = 0; i <= m; i++) { const v = D.lerp(560, 792, i / m), x = D.LIP_X(Math.min(690, v)) + 35; D.roof(x, v, o); D.roof(x, v - 1, q); const dy = q[1] - o[1], dz = o[2] - q[2], l = Math.hypot(dy, dz) || 1; P.push(V([x, o[1] - 5 * dz / l, o[2] - 5 * dy / l])); } B.both(sweep(bar(80, 26, 7), P, { up: [0, 0.8, 0.6] }), 'rubber'); }
  for (const z of [150, 470]) { D.roof(D.LIP_X(z) + 62, z, o); B.both(roundBox(56, 16, 70, 6, 2).translate(o[0], o[1] - 22, z), 'trim'); B.both(roundBox(24, 4, 34, 1.5, 1).translate(o[0], o[1] - 13, z), 'dark'); }
}
/** Only the two front panels off: the panel behind them shows its front edge, with its rubber. */
export function front(M) {
  const B = new Bag(M, 'opentop-front'); rails(B, false); const path = (d) => { const L = [], n = fewer(28, 12), o = [0, 0, 0]; for (let i = -n; i <= n; i++) { const v = i / n * (D.ROOF.z + D.ROOF.len - 24), q = [0, 0, 0]; D.roof(SEAM + 8, v, o); D.roof(SEAM + 8, v + (v < 0 ? 1 : -1), q); const dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dy, dz) || 1, ny = Math.abs(dz) / l, nz = (v < 0 ? -1 : 1) * Math.abs(dy) / l; L.push(V([SEAM + 6, o[1] - ny * d, o[2] - nz * d])); } return L; };
  B.add(sweep(bar(16, 26, 3), path(17), { up: [0, 1, 0] }), 'coarse'); B.add(sweep(bar(22, 13, 6), path(35), { up: [0, 1, 0] }), 'rubber');
  for (const z of [60, 500]) B.both(roundBox(70, 18, 60, 7, 2).translate(SEAM - 34, 1388 - 24 * (z / 600) ** 2, z), 'trim'); void drape; void plate; return B.done();
}
/** The whole top off. */
export function off(M) { const B = new Bag(M, 'opentop'); rails(B, true); return B.done(); }
