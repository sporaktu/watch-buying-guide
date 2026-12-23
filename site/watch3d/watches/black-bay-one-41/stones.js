// The eight diamonds that stand in the round markers' places: a round collet with four small claws, and the stone in it. Loaded only
// with a version that has them. The stone is the Datejust's (families/datejust/diamonds.js), scaled; the collet is this watch's own.
// Everything that comes from the Datejust is asked for here and nowhere else; the light on small faces is the kit's (kit/gems.js).
import { DEG, TAU, bevelPlate, merge, xform } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import datejustDiamonds from '../../families/datejust/diamonds.js';
import { relief } from '../../kit/gems.js';
import { D } from './dims.js';

// [R] Tudor's fronts of the six versions with stones, 18.9 px a mm, against the dots' 1.2 on the same picture. Heights [E].
export const COLLET = { r: 1.12, slope: 0.2, drop: 0.15, land: 0.24, hole: 0.84, high: 0.36, stone: 0.8, girdle: 0.26 };
const CLAW = { from: 0.93, to: 0.66, wide: 0.27, high: 0.44 };
// [R] which way the first claw points at each hour, degrees from 12
const TURN = { 1: 0, 2: 45, 4: 0, 5: 5, 7: 48, 8: 43, 10: 45, 11: 47 };
export const HOURS = Object.keys(TURN).map(Number);

const { diamonds } = datejustDiamonds({ D, own: (part, name, value) => value });

/** The collet's section for dial.js's Faces to sweep: [drawn in by, height], from the dial up the wall, over the slope and down to the stone. */
export function colletProfile(z) {
  const c = COLLET, top = z + c.high, hole = c.r - c.hole;
  return [[0, z - 0.04], [0, top - c.drop], [c.slope, top - 0.012], [c.land, top], [hole, top], [hole + 0.015, z + 0.1], [hole + 0.14, z + 0.08]];
}

/** Four claws a stone, bent over its edge, for every hour that has one. */
export function claws(z) {
  const list = [];
  for (const h of HOURS) for (let q = 0; q < 4; q++) {
    const w = CLAW.wide / 2, g = bevelPlate([[-w, CLAW.from], [w, CLAW.from], [w * 0.8, CLAW.to], [-w * 0.8, CLAW.to]], z + 0.2, z + CLAW.high, 0.06);
    list.push(xform(g, { rz: -(TURN[h] + 90 * q) * DEG, t: [...polar(D.dotR, h * 30), 0] }));
  }
  return merge(list);
}

// In the studio a slope this small mirrors one dark patch of the room, and the collet looked like a black ring. On Tudor's fronts it is pale
// at the lower left and a middle tone at the upper right, so it takes most of its light from this plain room.
const COLLET_ROOM = `return mix( 0.42, 0.98, smoothstep( - 0.75, 0.6, dot( d.xy, vec2( - 0.77, - 0.64 ) ) ) ) * mix( 0.3, 1.0, smoothstep( - 0.45, 0.05, d.z ) );`;
export const colletMaterial = (metal) => relief(metal, { room: COLLET_ROOM, share: 0.8, name: 'collet' });

/** The eight stones, no two turned alike. */
export function stones(z) {
  return merge(HOURS.map((h) => xform(diamonds.roundStone(COLLET.stone), { rz: (h * 0.37 % 1) * TAU, t: [...polar(D.dotR, h * 30), z + COLLET.girdle] })));
}

export const stoneMaterial = (M) => diamonds.stoneMaterial(M);
