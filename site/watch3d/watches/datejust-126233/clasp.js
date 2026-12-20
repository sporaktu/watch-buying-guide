// The Jubilee folding clasp: ONE rigid body across the seam at the bottom of the loop, from pin N of the
// 6 o'clock half to pin N of the 12 o'clock half (band.js). Drawn closed, as worn. The cover is Oystersteel
// with a yellow-gold centre band; the safety catch carries the coronet in gold. The wrist side has two blades
// and knuckles in the outer rows. Built in a local frame (x across, y along the bracelet, o outward from the
// pin line), then turned half a turn about Y and set down on the seam.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge, bevelPlate } from '../../kit/geo.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { coronetShapes } from './coronet.js';
import { makeGold } from './finish.js';

const HEAD = BAND.head; // |y| of the two screws from the seam
const WIDTH = 16.5;     // [E] across the cover

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Extruded plate from a (y, o) profile across [x0, x1]. */
function plate(profile, x0, x1, mat, name) {
  const e = extrude(profile, x1 - x0, { edge: 0.12, x0: () => x0, x1: () => x1 });
  return mesh(merge([e.skin, e.capA, e.capB]), mat, name);
}

export function buildClasp({ M, report }) {
  const { L, failures } = solveBand();
  if (report && failures.length) report.warnings.push(...failures.map(f => `clasp: ${f}`));
  const group = new THREE.Group();
  group.name = 'clasp';
  const gold = makeGold(M);
  const hw = WIDTH / 2;
  // Cover: a channel from y -14 to +14, o -1.2 to 2.0, with tall side walls.
  group.add(plate([[-14, -1.2], [14, -1.2], [14, 2.0], [-14, 2.0]], -hw, hw, M.brushed, 'clasp cover'));
  group.add(plate([[-14, -0.8], [14, -0.8], [14, 2.0], [-14, 2.0]], -hw, -hw + 0.5, M.polished, 'clasp wall'));
  group.add(plate([[-14, -0.8], [14, -0.8], [14, 2.0], [-14, 2.0]], hw - 0.5, hw, M.polished, 'clasp wall'));
  // Gold centre band, raised 0.35 above the cover face.
  group.add(plate([[-14, 2.0], [14, 2.0], [14, 2.35], [-14, 2.35]], -3.2, 3.2, gold.brushed, 'clasp centre band'));
  // Safety catch at the 6 o'clock end (local y < 0), folded over the cover's end.
  group.add(plate([[-HEAD, -1.0], [-10.2, -1.0], [-10.2, 2.15], [-HEAD, 2.15]], -hw + 0.5, hw - 0.5, M.brushed, 'clasp catch'));
  // Coronet plate in gold on the catch, with the emblem in relief.
  group.add(plate([[-14.6, 2.15], [-10.6, 2.15], [-10.6, 2.45], [-14.6, 2.45]], -2.6, 2.6, gold.polished, 'clasp coronet plate'));
  const shapes = coronetShapes(4.2, 0, 0, 14);
  const relief = merge(shapes.map(poly => bevelPlate(poly, 2.45, 2.75, 0.08, { drop: 0.06 })));
  const emb = mesh(relief, gold.polished, 'clasp coronet');
  emb.position.set(0, -12.6, 0);
  emb.rotation.x = -Math.PI / 2; // bevelPlate faces +Z in (x, y); lay it flat facing +o
  group.add(emb);
  // The cover face carries the coronet too, in gold on a gold plate, as the worn clasp shows.
  group.add(plate([[-2.2, 2.0], [2.2, 2.0], [2.2, 2.3], [-2.2, 2.3]], -2.6, 2.6, gold.polished, 'clasp cover coronet plate'));
  const coverRelief = merge(shapes.map(poly => bevelPlate(poly, 2.3, 2.6, 0.08, { drop: 0.06 })));
  const coverEmb = mesh(coverRelief, gold.polished, 'clasp cover coronet');
  coverEmb.position.set(0, 0, 0);
  coverEmb.rotation.x = -Math.PI / 2;
  group.add(coverEmb);
  // Knuckles in the outer rows at each end, holding the two screws.
  const rows = rowsAt(BAND.widthClasp);
  for (const yEnd of [-HEAD, HEAD]) {
    // Rows 1, 3 and 5: the bracelet's last pieces are in rows 2 and 4 (band.js, rowsOf). Each knuckle runs from just
    // past its screw back to the cover's end, the centre one in gold as the centre rows are.
    const sg = Math.sign(yEnd), tip = Math.abs(yEnd) + 1.2, root = 13.8;
    for (const row of [rows[0], rows[2], rows[4]]) {
      const prof = [[sg * root, -1.0], [sg * (tip - 0.5), -1.0], [sg * tip, -0.5], [sg * tip, 0.9], [sg * (tip - 0.7), 1.55], [sg * root, 1.55]];
      group.add(plate(sg > 0 ? prof : prof.reverse(), row.x0, row.x1, row.outer ? M.brushed : gold.polished, 'clasp knuckle'));
    }
    const pin = mesh(new THREE.CylinderGeometry(0.5, 0.5, WIDTH, 20), M.polished, 'clasp pin');
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, yEnd, 0);
    group.add(pin);
  }
  // Wrist side: two blades, estimates after how a Rolex folding clasp works.
  group.add(plate([[-12, -1.6], [12, -1.6], [12, -0.9], [-12, -0.9]], -4.5, 4.5, M.satin, 'clasp middle blade'));
  group.add(plate([[-12, -2.2], [12, -2.2], [12, -1.7], [-12, -1.7]], -5.5, 5.5, M.satin, 'clasp inner blade'));
  // Turn half a turn about Y and set down on the seam.
  group.rotation.y = Math.PI;
  group.position.set(0, L.seam[0], L.seam[1]);
  return { group };
}
