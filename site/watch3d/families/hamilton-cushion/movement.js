// The H-42 behind the glass: puts its parts together, lays the shade between its storeys and lets it run.
//   movement-data.js      the stack of levels, where everything stands, how it turns; movement-outlines.js and movement-letters.js: read-off outlines
//   movement-bridges.js   main plate, barrel, train wheel, balance and pallet bridge, their screws and the engraving
//   movement-winding.js   ratchet and crown wheel, click, stem, barrel
//   movement-train.js     wheels, pallet fork, balance and spring, jewels, regulator, shock setting
//   movement-shapes.js, movement-finish.js   how shapes are made, and the metals
//
// THE STACK OF LEVELS, in mm over the dial seat: sourced (ETA's sheets), read off two of Hamilton's pictures, or estimated.
//   0     the dial seat                               sourced
//   0.45  the flange, lower edge                      sourced
//   0.6   the plate's lower floor under the balance   read
//   1.0   the flange, upper edge                      sourced
//   1.05  the plate's upper floor                     read
//   1.08  the pallet bridge                           read
//   1.2   the balance's rim, lower edge               estimated
//   1.25  the winding stem's middle                   sourced
//   1.5   the balance's arms                          estimated
//   1.6   the main plate                              sourced
//   1.6   the balance's rim, upper edge               read
//   1.7   the third wheel                             estimated
//   1.95  the balance spring                          estimated
//   2.05  the center wheel                            read
//   2.08  the floor of the winding wheels             estimated
//   2.43  jewels and bridge screws                    read
//   2.50  THE BRIDGES' FACES                          sourced
//   2.51  the ratchet wheel                           read
//   2.56  the crown wheel                             read
//   2.59  the regulator                               sourced
// The bridges slope down 17 degrees outside radius 10.31, to 2.15 at 11.45 (sourced and read).
import * as THREE from '../../vendor/three.module.js';
import { beat } from '../../kit/finishes.js';
import { movementShade } from '../../kit/movement-shade.js';
import { makeMetals } from './movement-finish.js';
import { HZ, checkData, poseAt } from './movement-data.js';
import { buildBridges } from './movement-bridges.js';
import { buildWinding } from './movement-winding.js';
import { buildTrain } from './movement-train.js';

export default (size) => {
  const { D } = size;
  return {
    async buildMovement({ M, frozen, report }) {
      const group = new THREE.Group(), S = makeMetals(M); group.name = 'movement';
      group.rotation.y = Math.PI; group.position.z = D.dialZ - D.dialThick - D.movementThick;      // built facing the reader of the back, turned over once; h 0 is the bridges' faces
      report.warnings.push(...checkData().map((t) => `movement: ${t}`));
      const train = buildTrain({ S }), halves = [buildBridges({ S }), buildWinding({ S }), train];
      for (const h of halves) group.add(...h.group.children);
      // the shade: from how high what stands still, or turns on the spot, is over each point. The balance's arms and the fork swing, so they only receive it
      const all = [], swings = new Set(); for (const o of train.moving) o.traverse((q) => { if (q.name !== 'balance, rim') swings.add(q); });
      group.traverse((o) => { if (o.isMesh) all.push(o); });
      const shade = movementShade({ frame: group, still: all.filter((o) => !swings.has(o)), wall: { r: D.windowR + 0.2, h: group.position.z - (D.backZ + D.backGlass) }, floor: -2.1 });
      for (const o of all) if (o !== train.coil) o.material = shade.on(o.material);
      return {
        group,
        tick(date) { shade.update(); if (!frozen) train.pose(poseAt(beat(date, HZ))); },
        dispose() { shade.dispose(); for (const m of new Set(all.map((o) => o.material))) m.dispose(); S.dispose(); },
      };
    },
  };
};
