// The sapphire: a rounded square plate that follows the low arch of the case from 12 to 6 and is flat from side to side, its upper edge
// eased; and the grey line round it, the ground edge and seal that show through the rim of the glass. The glass only adds what it
// mirrors to what lies under it, so it cannot veil the dial. [R] measured on the front picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';
import { roundSquare } from './numerals.js';

/** The glass of a size: the heights of its top and its underside at y, arched from 12 to 6 on the steel and the titanium cases alike [R]. */
export const glassOf = (size) => ({ top: size.glassTop, under: size.glassUnder });

export default (size) => {
  const { D } = size, own = (name, value) => size.own('crystal', name, value);
  // NOT IN DIMS
  const EDGE = own('EDGE', 0.12), PLAY = 0.02;          // [E] the easing of the upper edge; the gap to the case
  const RING_DOWN = own('RING_DOWN', 0.13);             // [E] the grey line lies this far under the top of the glass
  const GLASS = { outer: 0.03, inner: 0.006 };          // [E] how strongly it mirrors: more laid a blue veil with a hard edge over the pale dial
  const LOOP = { corner: 14, side: 24 };
  // [R] across the grey line from inside to outside: an even grey, a trace darker at its inner edge, and a fine dark line against the case
  const TONES = [[0, 0.92], [0.12, 0.92], [0.2, 1], [0.8, 1], [0.88, 0.42], [1, 0.42]];

  const loop = (d) => roundSquare(D.openHalfX - PLAY - d, D.openHalfY - PLAY - d, Math.max(0.05, D.openR - PLAY - d), LOOP);
  /** A net over the plate from the line at inset d to its middle, on the arch z(y), looking up or down. */
  function arch(d, z, up) {
    const { p } = loop(d), rows = [1, 0.9, 0.75, 0.6, 0.45, 0.3, 0.15, 0], s = up ? 1 : -1;
    const g = gridGeo(rows.length, p.length, (i, j, o) => { o[0] = p[j][0] * rows[i]; o[1] = p[j][1] * rows[i]; o[2] = z(o[1]); }, null, { closedJ: true, flip: up });
    const P = g.attributes.position, N = g.attributes.normal;      // the arch's own normals: it is a parabola
    for (let i = 0; i < P.count; i++) { const k = P.getY(i) / D.faceR, l = Math.hypot(1, k); N.setXYZ(i, 0, s * k / l, s / l); }
    return g;
  }
  /** The glass from the foot of its side to where the arch begins. */
  function rim(glass) {
    const steps = 5, runs = Array.from({ length: steps + 1 }, (_, i) => { const a = Math.PI / 2 * i / steps; return [EDGE * (1 - Math.cos(a)), EDGE * (1 - Math.sin(a))]; });
    const lines = runs.map(([d]) => loop(d).p), n = lines[0].length;
    const eased = gridGeo(steps + 1, n, (i, j, o) => { const [x, y] = lines[i][j]; o[0] = x; o[1] = y; o[2] = glass.top(y) - runs[i][1]; }, null, { closedJ: true, flip: true });
    const wall = gridGeo(2, n, (i, j, o) => { const [x, y] = lines[0][j]; o[0] = x; o[1] = y; o[2] = i ? glass.top(y) - EDGE : glass.under(y); }, null, { closedJ: true, flip: true });
    return [wall, eased];
  }
  function ring(glass) {
    // where the glass stands proud of the case the line stays in the case's mouth, or its flank would show round the glass
    const DOWN = Math.max(RING_DOWN, D.glassZ - D.faceZ + 0.04);
    const at = (d) => roundSquare(D.openHalfX - d, D.openHalfY - d, Math.max(0.05, D.openR - d), LOOP).p, top = (y) => glass.top(y) - DOWN;
    const strip = (rows, shade) => { const lines = rows.map(([d]) => at(d)); return gridGeo(rows.length, lines[0].length, (i, j, o) => { const [x, y] = lines[i][j]; o[0] = x; o[1] = y; o[2] = top(y) - rows[i][1]; }, null, { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = shade[i]; } }); };
    // seen from inside a low wall down past the glass, its face, and a flank that goes down and out into the case
    return merge([
      strip([[D.ringW, Math.max(0.1, D.glassThick - DOWN + 0.05)], [D.ringW, 0]], [0.8, 0.95]),
      strip(TONES.map(([t]) => [D.ringW * (1 - t), 0]), TONES.map(([, c]) => c)),
      strip([[0, 0], [-0.25, 0.45]], [0.3, 0.3]),
    ]);
  }

  function buildCrystal({ M }) {
    const group = new THREE.Group(), glass = glassOf(size);
    group.name = 'crystal';
    const outer = M.crystal.clone(), inner = M.crystalInner.clone();
    outer.specularIntensity = GLASS.outer; inner.specularIntensity = GLASS.inner;
    const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; group.add(m); return m; };
    add(merge([arch(EDGE, glass.top, true), ...rim(glass)]), outer, 'crystal-outer', 20);
    add(arch(0, glass.under, false), inner, 'crystal-inner', 19);
    const grey = new THREE.MeshStandardMaterial({ color: own('RING_COLOUR', 0x7b7c7c), metalness: 0, roughness: 0.55, vertexColors: true });
    grey.userData.sparkle = { room: 'soft', strength: 1 };
    add(ring(glass), grey, 'gasket', 0).receiveShadow = true;
    return { group, dispose() { for (const m of [outer, inner, grey]) m.dispose(); } };
  }
  return { buildCrystal };
};
