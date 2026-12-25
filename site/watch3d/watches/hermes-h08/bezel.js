// The bezel and what lies inside it, from the outside in: the tall polished side (its lower edge waves with the case), the brushed top with its
// grain running out from the center, a hairline groove, the polished slope, the ring at the crystal (steel, or colored on the four
// glass-fiber watches with a colored seconds hand) and the wall down to the dial's rim.
// [R] 049628WW00_front_101 (40 px/mm), 056950WW00_crop_103, 049427WW00_side_105.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, gridGeo, merge } from '../../kit/geo.js';
import { D, ringOf, BEZEL_Q, bezelTop, bezelFoot, deckZ } from './dims.js';

const EDGE = 0.05;                  // [R] the bright line where the brushed top turns into the side
const SEAM = 0.09;                  // [R] the dark line between the bezel and the case
const LINE = 0.18;                  // [R] the black line on the case round the bezel's foot: it shows 0.07 wide beside the side's bulge
const BULGE = 0.055;                // [E] how far the polished side stands out in its middle: its reflections sweep, 049427WW00_side_105
const GROOVE = [18.0, 17.93];       // [R] the hairline between the top and the slope
const SLOPE = [17.93, 7.56, 17.17, 7.43], ROUND = 0.045;   // [R] radii and heights; [E] how much it arches
const RING = [17.13, 16.72];        // [R] the ring at the crystal, 0.4 wide
const RIM = [16.66, 7.3];           // [E] where the wall down to the dial begins
const N = 72;                       // steps in a quarter of the outline

export function buildBezel({ F, look, face }) {
  const group = new THREE.Group(), B = F.bezels[look.bezel], line = ringOf(BEZEL_Q, N), n = line.length;
  const per = 4 * line[N].s, V = Math.round(per / BRUSH_TILE) / per;          // whole tiles round, so that the grain closes
  const add = (list, material, name) => { const m = new THREE.Mesh(list.length > 1 ? merge(list) : list[0], material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const at = (i, d) => [line[i % n].x + d * line[i % n].nx, line[i % n].y + d * line[i % n].ny];
  const arcV = (i) => (i === n ? per : line[i].s) * V;
  /** A band round the bezel: rows(i) gives the points [x, y, z] of the profile at step i, outside to inside. */
  const band = (rows, flip = false) => {
    const all = line.map((_, i) => rows(i)), k = all[0].length;
    return gridGeo(n, k, (i, j, o) => { [o[0], o[1], o[2]] = all[i][j]; }, (i, j, o) => { const p = all[i % n][j]; o[0] = Math.hypot(p[0], p[1]) / BRUSH_TILE; o[1] = arcV(i); }, { closedI: true, flip });
  };
  const span = (a, b, m) => Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m);

  // The top runs from the outline to a circle: at each step, straight in towards the center.
  add([band((i) => {
    const [x, y] = at(i, -EDGE), r = Math.hypot(x, y);
    return span(0, 1, 6).map((t) => { const q = r + (GROOVE[0] - r) * t, X = x * q / r, Y = y * q / r; return [X, Y, bezelTop(X, Y)]; });
  })], B.top, 'bezel top');
  add([band((i) => {
    const p = at(i, 0), top = bezelTop(...p), low = bezelFoot(...p) + SEAM, out = [];
    const round = span(0, 1, 5).map((t) => [-EDGE + EDGE * Math.sin(t * Math.PI / 2), top + D.bezCone * EDGE - EDGE + EDGE * Math.cos(t * Math.PI / 2)]);
    for (const t of span(0, 1, 9).reverse()) out.push([BULGE * Math.sin(Math.PI * t), round[5][1] + (low - round[5][1]) * t]);
    out.push(...round.reverse().slice(1));
    return out.map(([d, z]) => [...at(i, d), z]);
  })], B.wall, 'bezel side');

  const circle = (rows, m = 240) => gridGeo(m, rows.length, (i, j, o) => { const a = i / m * TAU, [r, z] = rows[j]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; },
    (i, j, o) => { o[0] = rows[j][0] / BRUSH_TILE; o[1] = i / m * 12; }, { closedI: true });
  add([circle(span(0, 1, 8).map((t) => [SLOPE[0] + (SLOPE[2] - SLOPE[0]) * t, SLOPE[1] + (SLOPE[3] - SLOPE[1]) * t + ROUND * Math.sin(Math.PI * t)]))], B.bevel, 'bezel slope');
  add([circle(span(0, 1, 6).map((t) => [RING[0] + (RING[1] - RING[0]) * t, 7.44 + 0.07 * Math.sin(Math.PI * t) - 0.06 * t]))], look.line ? F.lines[look.line] : B.ring, 'bezel inner ring');
  // Dark: the seam under the side, the hairline, and the gaps on both sides of the ring.
  add([
    band((i) => { const p = at(i, LINE), q = at(i, -0.06); return [[...p, deckZ(...p) + 0.012], [...q, deckZ(...at(i, 0)) + 0.012]]; }),      // the black line round its foot
    band((i) => { const p = at(i, 0), low = bezelFoot(...p); return [[...at(i, -0.06), low - 0.25], [...at(i, -0.06), low + SEAM + 0.05]]; }),
    circle([[GROOVE[0] + 0.05, bezelTop(18, 0) - 0.05], [GROOVE[1] - 0.05, bezelTop(18, 0) - 0.05]]),
    circle([[SLOPE[2] + 0.06, 7.38], [RIM[0] - 0.02, 7.3]]),
  ], F.shadow, 'bezel gaps');
  // The wall is seen through the crystal's edge: it takes the dial's color, in shade.
  const wall = new THREE.MeshStandardMaterial({ color: new THREE.Color(face ? face.field : '#444444').multiplyScalar(0.75).lerp(new THREE.Color('#8a8886'), 0.12), metalness: 0.35, roughness: 0.38 });
  add([circle(span(0, 1, 6).map((t) => [RIM[0] - (RIM[0] - D.dialR + 0.12) * t, RIM[1] - (RIM[1] - D.bowlZ + 0.1) * t ** 0.8]))], wall, 'bezel rehaut');
  return { group };
}
