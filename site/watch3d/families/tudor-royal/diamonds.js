// The hour markers set with a diamond: a round stone in a small square setting with rounded corners, held by a broad claw from each
// corner, turned to the dial's centre. They stand at eight hours, between the Roman XII, VI and IX (and III, or the date).
// Read off the maker's fronts of M2836C1S0-0001 (28.04 px a mm), M2830A1A0-0001, M2830A1A3-0001 and M2830A1S0-0001 and -0002 (28.99 px a mm),
// each setting turned upright and enlarged: all eight are one shape. Heights are over the dial [E].
import { DEG, merge, xform } from '../../kit/geo.js';
import { SETTING_ROOM, SMALL_STONE_ROOM, gemMaterial, relief, roundAt, setting, smallBrilliant } from '../../kit/gems.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;

  const HOURS = [1, 2, 4, 5, 7, 8, 10, 11];
  // The 40 is not sold with them, so what stands here is the 36's. mm.
  const SET = own('diamonds', 'SET', { r: 11.735, half: 0.735, stone: 0.605 });      // [R] middle of a setting, half its width, the stone's radius
  // From the foot of the outer wall in to the wall round the stone: half width and corner radius as shares of `half`, height in mm.
  const STEPS = [[1, 0.24, -0.02], [1, 0.24, 0.22], [0.93, 0.22, 0.27], [0.87, 0.18, 0.285], [0.855, 0.175, 0.24], [0.84, 0.17, 0.3]];
  const CLAW = { from: 1.09, to: 0.58, wide: 0.4, high: 0.4 };                       // [R] shares of `half`; height in mm
  const STONE = { table: 0.56, star: 0.78, low: 0.2, rise: 0.16 };                  // [E] shares of its radius; heights in mm

  /** [[geometry, material, name], ...]. metal: the trims of the dial's markers (finish.js), gold or steel. */
  function diamonds({ M, metal }) {
    const h = SET.half, steps = STEPS.map(([half, round, high]) => [half * h, round * h, high]);
    const seat = () => setting({ steps, prong: { from: CLAW.from * h, to: CLAW.to * h, wide: CLAW.wide * h, high: CLAW.high }, stone: SET.stone, z: D.dialZ, edge: roundAt });
    const stone = () => smallBrilliant({ ...STONE, radius: SET.stone, z: D.dialZ });
    const each = (make) => merge(HOURS.map((hour) => xform(make(), { rz: -hour * 30 * DEG, t: [SET.r * Math.sin(hour * 30 * DEG), SET.r * Math.cos(hour * 30 * DEG), 0] })));
    return [
      [each(seat), relief(metal.facet, { room: SETTING_ROOM, share: 0.9, name: 'setting' }), 'marker settings'],
      [each(stone), gemMaterial(M, { room: SMALL_STONE_ROOM, share: 0.75, name: 'stone', strength: 4 }), 'marker stones'],
    ];
  }

  return { diamonds };
};
