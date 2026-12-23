// The bezel set with diamonds, steel in all versions: a smooth polished ring as wide and as high as the notched one, with a channel
// round it and one row of round stones in the channel, each held by small claws of the ring's own steel. Also the polished steel
// ring inside it, which is the notched bezel's.
//
// Read off the maker's fronts of M2836C1S0-0001 (28.04 px a mm) and M2830A1S0-0001 and -0002 (28.99 px a mm), the ring unwrapped
// round the dial's centre: the count (even spacing fitted to each picture's light: 62 fits seven times better than its neighbours in all
// three), a stone at 12, and the radii of the channel and the stones. No picture shows it from the side: the heights are the notched bezel's [E].
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate } from '../../kit/geo.js';
import { STONE_ROOM, channel, gemMaterial, relief, stoneRow, turned } from '../../kit/gems.js';
import bezelOf from './bezel.js';
import { brightSteel } from './finish.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size, { steelRing, underside } = size.part(bezelOf);

  // The 40 is not sold with stones, so what stands here is the 36's. mm.
  const SET = own('gem-bezel', 'SET', { stones: 62, r: 16.73, radius: 0.71 });      // [R] circle of the stones' middles, a stone's radius
  const RIM = own('gem-bezel', 'RIM', { outIn: 17.49, inOut: 16.03 });              // [R] the channel's edges: the outer rim's inner one, the inner rim's outer one
  const CLAWS = own('gem-bezel', 'CLAWS', { out: 17.2, in: 16.2, wide: 0.2, long: 0.22, high: 0.17 });   // [R] a pair in each gap at the outer wall and at the inner one; half sizes
  const DEEP = own('gem-bezel', 'DEEP', 0.45);                                      // [E] the channel's floor under its edges
  const INNER_Z = own('bezel', 'INNER_Z', 7.75), WALL_FOOT = own('bezel', 'WALL_FOOT', 7.0);     // where the notched bezel's inner bevel and wall end

  // The stones lie on the slope of the notched bezel's face.
  const SLOPE = (D.bezelTop - D.bezelFaceZ1) / (D.bezelFaceR1 - D.bezelFaceR0), LEAN = Math.atan(SLOPE) / DEG;
  const faceZ = (r) => D.bezelTop - SLOPE * Math.max(0, r - RIM.inOut);

  // [R] a claw is a wedge, broad at the channel's wall and pointed where two stones come closest, with a dark line between the two of a pair.
  const wedge = (wide, long, high, side, inner) => {
    const y = inner ? -long : long, line = [[-side * wide, y], [side * wide, y], [side * wide * 0.55, y * 0.2], [-side * wide * 0.7, -y], [-side * wide, -y]];
    return bevelPlate((side > 0) === inner ? line : line.reverse(), -high, high, Math.min(wide, long) * 0.3);
  };
  // What the claws mirror: a pale grey, brighter toward 12, with only their steep sides dark.
  const CLAW_ROOM = 'return mix( 0.3, 0.62 + 0.3 * smoothstep( - 0.3, 0.5, d.y ), smoothstep( - 0.75, 0.1, d.z ) );';

  /** The ring without its stones, as rows of the section from the foot over the outer rim, across the channel and over the inner rim. */
  function ring() {
    const { outIn, inOut } = RIM, R = D.bezelR, one = () => 1, dim = (v) => () => v, top = faceZ(outIn), inner = D.bezelBevelR;
    const bevel = Math.atan2(D.bezelTop - INNER_Z, inOut - 0.1 - inner) / DEG;
    // the outer rim: an upright band, a broad rounding and a slope that flattens towards the stones
    const shoulder = [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = 90 - (90 - LEAN) * i / 6, q = 0.16; return [R - q + q * Math.sin(a * DEG), faceZ(R) - 0.1 + q * Math.cos(a * DEG), a, one]; });
    return [
      [[R - 0.3, D.bezelZ0, 180, dim(0.05)], [R - 0.04, D.bezelZ0, 180, dim(0.05)], [R - 0.04, D.bezelZ0, 120, dim(0.3)], [R, D.bezelZ0 + 0.05, 90, dim(0.6)], [R, D.bezelZ0 + 0.12, 90, one],
        ...shoulder, [outIn + 0.05, top, LEAN * 0.6, one], [outIn + 0.02, top - 0.005, -20, one], [outIn, top - 0.03, -70, dim(0.4)]],
      channel({ stones: SET.stones, lean: LEAN, outIn, outTop: top, floorOut: [outIn - 0.12, faceZ(outIn) - DEEP], floorIn: [inOut + 0.05, D.bezelTop - DEEP], inOut, inTop: D.bezelTop,
        outer: [[0.03, 0.1], [0.02, 0.08]], floor: [0.008, 0.025, 0.008] }),       // [R] a black line runs along the outer wall, and the gaps between the claws are black
      [[inOut, D.bezelTop - 0.05, 60, one], [inOut - 0.03, D.bezelTop - 0.01, 30, one], [inOut - 0.1, D.bezelTop, -0.5 * bevel, one], [inner + 0.05, INNER_Z + 0.02, -bevel, one],
        [inner + 0.02, INNER_Z, -60, dim(0.5)], [inner, INNER_Z - 0.03, -90, dim(0.15)], [inner, WALL_FOOT, -90, dim(0.05)]],
    ];
  }

  async function buildGemBezel({ M, report, rooms, model, trim }) {
    const group = new THREE.Group(), { polished, polishedAO } = trim(model);
    group.name = 'bezel';
    const row = stoneRow({ ...SET, girdle: faceZ(SET.r) - 0.06, lean: LEAN, pairs: [[CLAWS.out, CLAWS.wide, CLAWS.long], [CLAWS.in, CLAWS.wide * 0.85, CLAWS.long * 0.7]], bead: CLAWS.high, shape: wedge });
    let triangles = 0, casters = 0, widest = 0, top = -Infinity;
    const add = (geo, mat, name, cast = false) => {
      const mesh = new THREE.Mesh(geo, mat), n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
      mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true;
      group.add(mesh); triangles += n; if (cast) casters += n;
    };
    for (const [i, rows] of ring().entries()) {
      add(turned(rows, SET.stones * 8), polishedAO, ['bezel outer rim', 'bezel channel', 'bezel inner rim'][i], true);
      for (const [r, z] of rows) { widest = Math.max(widest, r); top = Math.max(top, z); }
    }
    const claw = relief(polished, { room: CLAW_ROOM, share: 0.92, name: 'claw' });
    claw.roughness = 0.24;                                    // each is a pixel or two wide in most views: a sharp mirror would only flicker
    add(row.beads, claw, 'bezel claws', true);
    add(row.stones, gemMaterial(M, { room: STONE_ROOM, share: 0.85, name: 'bezel stone', strength: 2.6 }), 'bezel stones', true);
    add(underside(), polished, 'bezel underside');
    add(steelRing(), brightSteel(M.polishedAO, rooms), 'bezel steel ring');
    if (report) {
      report.bezel = { stones: SET.stones, triangles, casters, widest: +widest.toFixed(3), top: +top.toFixed(3) };
      if (triangles > 75000) report.warnings.push(`bezel: ${triangles} triangles, over 75000`);
      if (Math.abs(widest - D.bezelR) > 0.01) report.warnings.push(`bezel: widest at r ${widest.toFixed(3)}, not ${D.bezelR}`);
      if (Math.abs(top - D.bezelTop) > 0.03) report.warnings.push(`bezel: its top is at z ${top.toFixed(3)}, not ${D.bezelTop}`);
      if (2 * SET.r * Math.sin(Math.PI / SET.stones) < 2 * SET.radius) report.warnings.push('bezel: the stones run into each other');
    }
    return { group };
  }

  return { buildGemBezel };
};
