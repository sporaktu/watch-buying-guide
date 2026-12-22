// The Alpine Eagle 41's bezel: the dark joint over the case's step, the round-brushed flank, the polished bevel, the flat
// top brushed straight from 12 to 6, eight slotted screws, the step down to the glass, the rehaut and the sapphire.
// Radii from the front picture (a-chopard-01.jpg, 46.4 px/mm), heights from the side one (c-chopard-05.jpg).
import * as THREE from '../../vendor/three.module.js';
import { lathe, bevelPlate, merge, xform, BRUSH_TILE, DEG } from '../../kit/geo.js';
import { D } from './dims.js';

// Each screw: [direction, clockwise from 12; its slot's angle, anticlockwise from 3 o'clock]. The slots were read by
// turning a line about each head's middle until it lay darkest: they stray up to 2 degrees from the tangent.
const SCREWS = [[-1, 0, 13.5], [1, 0, -11.5], [-1, 90, -77], [1, 90, -100.5], [-1, 180, 13.5], [1, 180, -11.5], [-1, 270, -78.5], [1, 270, -103]];
const HOLE_R = 1.09, HEAD_R = 1.0;   // NOT IN DIMS: the fine dark ring runs from 0.98 to 1.08; screwHeadR (1.05) lies inside it
const SLOT = 0.33, SLOT_D = 0.3;     // slot width on the front picture (15 px); depth estimated
const SEGS = 256;

function mesh(list, mat, name, glass) {
  const m = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), mat);
  m.name = name; m.castShadow = m.receiveShadow = !glass;
  if (glass) m.renderOrder = glass;
  return m;
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), polished = [], brushed = [], shadow = [];
  const zt = D.bezelTop, run = (list) => list.slice(1).map((b, i) => [list[i], b]);   // every span its own run: sharp creases
  const turned = (list, segs = SEGS) => lathe(run(list), { segs });

  // The joint: dark, with the thin bright ring the side picture shows in it (y pixels 1332 to 1337).
  shadow.push(turned([[19.45, D.caseTop - 0.1], [19.45, D.bezelUnder + 0.05]], 128));
  polished.push(turned([[19.4, 6.15], [19.72, 6.17], [19.72, 6.28], [19.4, 6.3]], 192));
  // The upright flank, brushed round, with a hairline ease at its foot, then the bevel.
  brushed.push(turned([[D.bezelR, D.bezelUnder + 0.05], [D.bezelR, D.bezelEdgeZ]]));
  polished.push(turned([[19.3, D.bezelUnder], [D.bezelR - 0.05, D.bezelUnder], [D.bezelR, D.bezelUnder + 0.05]]));
  polished.push(turned([[D.bezelR, D.bezelEdgeZ], [D.bezelFlatR, zt]]));

  // The flat top with eight real holes. U runs along y, so the brushing is straight.
  const arc = (P, r, x = 0, y = 0, n = 48) => { const p = new P(); for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n; p[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)); } return p; };
  const face = arc(THREE.Shape, D.bezelFlatR, 0, 0, SEGS); face.holes.push(arc(THREE.Path, D.bezelInnerR, 0, 0, SEGS));
  for (const [side, q, slot] of SCREWS) {
    const t = (q + side * D.screwDeg) * DEG, x = D.screwR * Math.sin(t), y = D.screwR * Math.cos(t), at = { rz: slot * DEG, t: [x, y, 0] };
    face.holes.push(arc(THREE.Path, HOLE_R, x, y));
    const a0 = Math.asin((SLOT / 2) / HEAD_R);
    for (const h of [0, Math.PI]) {                                        // the head's two halves, either side of the slot
      const o = []; for (let i = 0; i <= 28; i++) { const a = h + a0 + (Math.PI - 2 * a0) * i / 28; o.push([HEAD_R * Math.cos(a), HEAD_R * Math.sin(a)]); }
      polished.push(xform(bevelPlate(o, zt - SLOT_D - 0.05, zt, 0.035), at));
    }
    shadow.push(xform(lathe([[[HOLE_R, zt - 0.005], [HOLE_R, zt - SLOT_D]], [[HOLE_R, zt - SLOT_D], [0, zt - SLOT_D]]], { segs: 48 }), at));
  }
  const top = new THREE.ShapeGeometry(face); top.translate(0, 0, zt);
  const p = top.attributes.position, uv = top.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);
  brushed.push(top);

  // Inside the flat top: a small step (radius 724 to 714 px), a polished slope to the glass (697 px), and its seat. The
  // front picture gives the radii; the heights are estimated.
  polished.push(turned([[D.bezelInnerR, zt], [15.4, zt - 0.09], [15.04, zt - 0.2], [15.02, zt - 0.4]]));
  shadow.push(turned([[15.06, zt - 0.36], [D.glassR - 0.05, zt - 0.36]], 128));   // the black hairline round the glass
  // The rehaut, up to a ledge just under the glass.
  polished.push(turned([[15.1, D.glassUnder - 0.05], [D.rehautR1, D.glassUnder - 0.05], [D.rehautR0 + 0.03, D.dialZ - 0.2]]));

  // The sapphire: a flat top 0.35 over the bezel, its edge bevelled 0.5 wide (side picture, pixels 1148 to 1166).
  const R = D.glassR, B = 0.5;
  // A flat glass mirrors a whole lamp at once: at the kit's strength (0.2, 0.09) it whites the dial out from below, so the
  // two flat faces are copies at a tenth of that. The bevelled edge keeps the kit's.
  const quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const edge = [lathe([[[R, D.glassUnder], [R, zt]], [[R, zt], [R - B, D.glassTop]]], { segs: SEGS })];
  const pane = lathe([[[R - B, D.glassTop], [7, D.glassTop], [0, D.glassTop]]], { segs: SEGS });
  const inner = lathe([[[0, D.glassUnder], [7, D.glassUnder], [R - 0.02, D.glassUnder]]], { segs: 128 });

  group.add(mesh(brushed, F.brushed, 'bezel brushed'), mesh(polished, F.polished, 'bezel polished'), mesh(shadow, F.shadow, 'bezel joints'),
    mesh(edge, M.crystal, 'crystal edge', 20), mesh([pane], quiet(M.crystal, 0.02), 'crystal', 20), mesh([inner], quiet(M.crystalInner, 0.01), 'crystal underside', 19));
  const triangles = group.children.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  report.bezel = { triangles, meshes: group.children.length };
  if (triangles > 40000) report.warnings.push(`bezel: ${triangles} triangles, over 40000`);
  return { group };
}
