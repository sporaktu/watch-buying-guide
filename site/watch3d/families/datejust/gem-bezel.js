// The bezel set with diamonds: a channel between two polished rims, sloping like the smooth bezel, and in it one row of round stones,
// each held by four beads of the ring's own metal.
//
// Read off Rolex's fronts of 126283RBR-0003, 126284RBR-0007 and 126281RBR-0001 at 45.8 px a mm, the ring unwrapped round the dial's
// centre: the count (even spacing fitted to each picture's light and colour: 52 fits three times better than its neighbours in all
// three), a stone at 12, the radii of rims, stones and beads. Heights and the slope are off the side view of 126284RBR-0011.
import * as THREE from '../../vendor/three.module.js';
import { BEAD_ROOM, STONE_ROOM, channel, gemMaterial, greyed, relief, stoneRow, turned } from '../../kit/gems.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  // The 36's, the only size built so far that Rolex sells with it. A size that has one gives its own.
  const SET = size.own('gem-bezel', 'SET', { stones: 52, r: 16.57, radius: 0.92, girdle: 7.74, lean: 28 });     // [M] the count; [R] mm: circle of the stones' middles, a stone, its girdle's height, degrees
  const RIM = size.own('gem-bezel', 'RIM', { out: 17.8, outTop: 7.4, outIn: 17.64, floorOut: [17.56, 7.02], floorIn: [15.83, 7.94], inOut: 15.77, inTop: 8.42, lip: [15.51, 8.1] });   // [R]
  const PAIRS = [[17.22, 0.235, 0.24], [15.99, 0.21, 0.24]];     // [R] the beads of a gap, a pair at the channel's outer wall and a pair at the inner one
  const SLIT_R = size.own('bezel', 'SLIT_R', 19.2), FOOT_Z = size.own('bezel', 'FOOT_Z', 5.56);

  /** The ring without its stones, as rows of the section from the foot over the outer rim, across the channel's floor and over the inner rim. */
  function ring() {
    const { out, outTop, outIn, inOut, inTop, lip } = RIM, one = () => 1, dim = (v) => () => v;
    return [
      [[SLIT_R, D.seatZ - 0.08, 90, dim(0.05)], [SLIT_R, D.bezelZ0, 90, dim(0.05)], [SLIT_R, D.bezelZ0, 180, dim(0.05)], [D.bezelBaseR, D.bezelZ0, 180, dim(0.05)],
        [D.bezelBaseR, D.bezelZ0, 118, dim(0.2)], [out - 0.03, 6.52, 112, dim(0.24)], [out - 0.03, 6.52, 95, one], [out, 6.62, 90, one], [out, outTop - 0.08, 90, one],
        [out - 0.02, outTop - 0.02, 48, one], [out - 0.07, outTop, 6, one], [outIn + 0.03, outTop, 0, one], [outIn, outTop - 0.03, -60, one]],
      channel({ ...SET, ...RIM }),
      [[inOut, inTop - 0.05, 60, one], [inOut - 0.03, inTop - 0.01, 30, one], [inOut - 0.07, inTop, 6, one], [inOut - 0.15, inTop - 0.01, -14, one],
        [inOut - 0.17, inTop - 0.03, -50, dim(0.4)], [lip[0], lip[1], -65, dim(0.12)], [D.bezelInnerR, lip[1] - 0.12, -90, dim(0.05)], [D.bezelInnerR, FOOT_Z, -90, dim(0.05)]],
    ];
  }

  async function buildGemBezel({ M, F, report }) {
    const group = new THREE.Group(), metal = greyed(F.bezel), row = stoneRow({ ...SET, pairs: PAIRS, bead: 0.24 });
    let triangles = 0;
    const add = (geo, mat, name) => {
      const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    };
    for (const [i, rows] of ring().entries()) add(turned(rows, SET.stones * 8), metal, ['bezel, outer rim', 'bezel, channel', 'bezel, inner rim'][i]);
    const bead = relief(F.bezel, { room: BEAD_ROOM, share: 0.92, name: 'bead' });
    bead.roughness = 0.24;                                    // each is a pixel or two wide in most views: a sharp mirror would only flicker
    add(row.beads, bead, 'bezel, beads');
    add(row.stones, gemMaterial(M, { room: STONE_ROOM, share: 0.85, name: 'bezel stone', strength: 2.6 }), 'bezel, stones');
    report.bezel = { stones: SET.stones, across: 2 * RIM.out, triangles };
    return { group };
  }

  return { buildGemBezel };
};
