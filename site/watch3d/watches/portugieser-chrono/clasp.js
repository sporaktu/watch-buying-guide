// The steel folding clasp of the blue strap, as IWC fits it to the IW371605: a brushed D-shaped cover with polished
// edges, a slot across it through which one hole of the strap shows, a round medallion engraved PROBUS / IWC /
// SCAFUSIA that cuts into the slot's lower edge; two polished posts at the strap's edges holding the hinge bar the short
// piece is folded round; and under the long piece, on the wrist side, the two folded blades.
// Built in the clasp's own frame and then laid on the strap from solveStrap(FOLD_STRAP), as buckle.js is: x runs
// across the strap, `a` along it from the hinge bar P towards 6 o'clock, `o` outward (away from the wrist). The clasp
// sits on the straight under the wrist, so in this frame the strap is flat.
//
// Measured on the Watch I Love macro of the clasp [P], with the strap's 18 mm beside it as the scale: the cover 21.3
// across and 13.0 long, its lower edge an arc of radius about 12 with corners of about 3.2; the slot 18.1 by 3.6, its
// top 3.65 below the cover's straight edge, 4.4 deep beside the medallion; the medallion 5.6 across, its centre 8.5
// below the straight edge, its engraved ring 4.6; the posts 3.0 long, 0.7 from the cover, their outer faces flush with
// its sides. Thicknesses, the blades and anything under the leather: [E].
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, roundPoly, merge } from '../../kit/geo.js';
import { soft } from '../../kit/soft.js';
import { D } from './dims.js';
import { FOLD_STRAP, solveStrap } from './band.js';

const COVER_HALF = 10.65;     // half the cover's width
const COVER_A0 = 2.2;         // its straight edge, this far on from P (the posts' end and a 0.7 gap)
const COVER_LEN = 13.0;       // straight edge to the lowest point of the arc
const ARC_R = 12, CORNER_R = 3.2;
const COVER_T = 1.2;          // the cover's thickness [E]
const COVER_AIR = 0.12;       // between the cover and the leather under it
const CHAMFER = 0.28;         // the polished chamfer round its rim
const SLOT_HALF = 9.05, SLOT_A0 = 3.65, SLOT_H = 3.6, SLOT_DEEP = 4.4, SLOT_R = 0.8;
const SLOT_NOTCH = 3.7;       // half the width of the slot's deeper part beside the medallion
const MEDAL_R = 2.8, MEDAL_A = 8.5, RING_R = 2.3;
const POST_IN = 9.1, POST_A = 1.5, POST_LOW = -1.5;   // posts: inner face, half length about P, foot
const BLADE = [{ half: 7.4, a0: 2.4, a1: 17.4 }, { half: 6.6, a0: 3.2, a1: 16.8 }];   // outer blade, inner blade [E]

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; return m; };
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
const shapeOf = (pts) => new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
const pathOf = (pts) => new THREE.Path(pts.map(p => new THREE.Vector2(p[0], p[1])));

/** A flat part: outline (and holes) in the (x, a) plane, from o0 to o1, with a chamfer round both faces. */
function slab(outline, holes, o0, o1, chamfer, uv) {
  const shape = shapeOf(outline);
  for (const h of holes) shape.holes.push(pathOf(h));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: o1 - o0 - 2 * chamfer, bevelEnabled: chamfer > 0, bevelThickness: chamfer, bevelSize: chamfer,
    bevelOffset: -chamfer, bevelSegments: 3, curveSegments: 8,
  });
  g.translate(0, 0, o0 + chamfer);
  const p = g.attributes.position, t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const q = uv(p.getX(i), p.getY(i)); t.setXY(i, q[0], q[1]); }
  return g;
}

/** The cover's outline: straight edge, straight sides, corners into a wide arc (anticlockwise in x, a). */
function coverOutline() {
  const cy = COVER_A0 + COVER_LEN - ARC_R;                                  // the arc's centre
  const fx = COVER_HALF - CORNER_R, fy = cy + Math.sqrt((ARC_R - CORNER_R) ** 2 - fx * fx);   // the right corner's centre
  const join = Math.atan2(fy - cy, fx);                                     // where the corner meets the arc
  const pts = [];
  for (let k = 0; k <= 8; k++) { const t = join * k / 8; pts.push([fx + CORNER_R * Math.cos(t), fy + CORNER_R * Math.sin(t)]); }
  for (let k = 1; k < 40; k++) { const t = join + (Math.PI - 2 * join) * k / 40; pts.push([ARC_R * Math.cos(t), cy + ARC_R * Math.sin(t)]); }
  for (let k = 0; k <= 8; k++) { const t = Math.PI - join + join * k / 8; pts.push([-fx + CORNER_R * Math.cos(t), fy + CORNER_R * Math.sin(t)]); }
  const corners = roundPoly([[-COVER_HALF, fy, 0], [-COVER_HALF, COVER_A0, 0.35], [COVER_HALF, COVER_A0, 0.35], [COVER_HALF, fy, 0]], 0.35, 4);
  // along the straight edge from left to right, then down the right side and round the curve back to the left side
  return [...corners.slice(1, -1), ...pts];
}

/** The slot: a rounded oblong, deeper beside the medallion, whose round top cuts into it. */
function slotOutline() {
  const a0 = COVER_A0 + SLOT_A0, a1 = a0 + SLOT_H, ac = COVER_A0 + MEDAL_A;
  const deep = Math.min(a0 + SLOT_DEEP, ac - 0.05);
  const meet = Math.sqrt(MEDAL_R * MEDAL_R - (deep - ac) ** 2);              // where the medallion's edge meets the deep floor
  const right = [[-SLOT_HALF, a0, SLOT_R], [SLOT_HALF, a0, SLOT_R], [SLOT_HALF, a1, SLOT_R], [SLOT_NOTCH + 0.4, a1, 0.35], [SLOT_NOTCH, deep, 0.3], [meet, deep, 0]];
  const poly = roundPoly([...right, [-meet, deep, 0], [-SLOT_NOTCH, deep, 0.3], [-SLOT_NOTCH - 0.4, a1, 0.35], [-SLOT_HALF, a1, SLOT_R]], 0.3, 5);
  // replace the straight floor between the two meeting points by the medallion's top
  const iR = poly.findIndex(p => Math.abs(p[0] - meet) < 1e-9 && Math.abs(p[1] - deep) < 1e-9);
  const iL = poly.findIndex(p => Math.abs(p[0] + meet) < 1e-9 && Math.abs(p[1] - deep) < 1e-9);
  // from the right meeting point over the medallion's top (towards the straight edge, a smaller) to the left one
  const t0 = Math.atan2(deep - ac, meet), top = [];
  for (let k = 1; k < 36; k++) { const t = t0 - (Math.PI + 2 * t0) * k / 36; top.push([MEDAL_R * Math.cos(t), ac + MEDAL_R * Math.sin(t)]); }
  return [...poly.slice(0, iR + 1), ...top, ...poly.slice(iL)];
}

/** The medallion's engraving, for colour (dark in the cut) and depth. */
function engraving(aniso) {
  const draw = (base, ink, blur) => {
    const k = 180, c = document.createElement('canvas');
    c.width = c.height = Math.round(2 * MEDAL_R * k);
    const x = soft(c.getContext('2d', { willReadFrequently: true }));
    x.fillStyle = base; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2);   // mm, y down: the top of the canvas faces the cover's straight edge
    if (blur) x.filter = `blur(${blur}px)`;
    x.strokeStyle = ink; x.fillStyle = ink;
    x.lineWidth = 0.09;
    x.beginPath(); x.arc(0, 0, RING_R, 0, TAU); x.stroke();
    // the eye: two arcs meeting at points either side, IWC inside it
    x.lineWidth = 0.08;
    x.beginPath(); x.arc(0, 1.15, 1.75, -Math.PI / 2 - 0.92, -Math.PI / 2 + 0.92); x.arc(0, -1.15, 1.75, Math.PI / 2 - 0.92, Math.PI / 2 + 0.92); x.closePath(); x.stroke();
    x.font = 'bold 0.62px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('IWC', 0, 0.04);
    const around = (text, r, top) => {
      x.font = '0.36px Georgia, "Times New Roman", serif';
      const step = 0.205;   // radians a letter
      for (let i = 0; i < text.length; i++) {
        const t = (i - (text.length - 1) / 2) * step;
        x.save();
        if (top) { x.rotate(t); x.translate(0, -r); } else { x.rotate(-t); x.translate(0, r); }
        x.fillText(text[i], 0, 0);
        x.restore();
      }
    };
    around('PROBUS', 1.72, true);
    around('SCAFUSIA', 1.78, false);
    return c;
  };
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso;
    return t;
  };
  return { map: tex(draw('#d2d4d8', '#7d8085', 0), true), bump: tex(draw('#ffffff', '#000000', 2), false) };
}

export async function buildClasp({ M, report }) {
  const warn = msg => report.warnings.push(`clasp: ${msg}`);
  const strap = solveStrap(FOLD_STRAP);
  const B = strap.buckle, L = strap.loop(B.uP);
  if (B.clasp !== 'fold') warn('the strap is not set for a folding clasp');
  const local = (y, z) => { const dy = y - B.P[0], dz = z - B.P[1]; return [dy * L.ty + dz * L.tz, dy * L.ny + dz * L.nz]; };
  // The long piece in this frame, by a: its centre's height and half-thickness (it lies flat here).
  const longAt = (a) => {
    const s = strap.long.u(B.uP + a), c = strap.long.centre(s);
    return { o: local(c.y, c.z)[1], half: strap.long.thick(s) / 2, hw: strap.long.width(s) / 2 };
  };

  // --- the cover ------------------------------------------------------------------------------------------------
  let leatherTop = -Infinity;
  for (let a = COVER_A0; a <= COVER_A0 + COVER_LEN; a += 0.1) { const l = longAt(a); leatherTop = Math.max(leatherTop, l.o + l.half); }
  const O0 = leatherTop + COVER_AIR, O1 = O0 + COVER_T;
  const brushUV = (x, a) => [x / BRUSH_TILE, a / BRUSH_TILE];   // brushed across the strap, as on the clasp
  const cover = slab(coverOutline(), [slotOutline()], O0, O1, CHAMFER, brushUV);
  // the medallion: a disc standing a hair proud of the cover, its own chamfer polished
  const ac = COVER_A0 + MEDAL_A, disc = [];
  for (let k = 0; k < 96; k++) { const t = TAU * k / 96; disc.push([MEDAL_R * Math.cos(t), ac + MEDAL_R * Math.sin(t)]); }
  const medal = slab(disc, [], O0 + 0.15, O1 + 0.05, 0.1, (x, a) => [0.5 - x / (2 * MEDAL_R), 0.5 - (a - ac) / (2 * MEDAL_R)]);

  // --- the posts and the hinge bar --------------------------------------------------------------------------------
  const postTop = O1;
  const post = side => {
    const plan = roundPoly([[POST_IN, -POST_A], [COVER_HALF, -POST_A], [COVER_HALF, POST_A], [POST_IN, POST_A]].map(([x, a]) => [side * x, a, 0.45]), 0.45, 5);
    return slab(plan, [], POST_LOW, postTop, 0.22, brushUV);
  };
  const bar = new THREE.CylinderGeometry(D.barR, D.barR, 2 * POST_IN + 0.4, 24, 1);
  bar.rotateZ(Math.PI / 2);

  // --- the blades, folded flat on the wrist side of the long piece ------------------------------------------------
  const bladeTop = FOLD_STRAP.bladeTop, each = FOLD_STRAP.bladeThick / 2;
  const blades = BLADE.map((b, i) => {
    const plan = roundPoly([[-b.half, b.a0, 1.2], [b.half, b.a0, 1.2], [b.half, b.a1, 2.2], [-b.half, b.a1, 2.2]], 1.2, 6);
    return slab(plan, [], bladeTop - (i + 1) * each, bladeTop - i * each - 0.02, 0.12, (x, a) => [a / BRUSH_TILE, x / BRUSH_TILE]);
  });
  // the hinge where the blades fold, at their far end
  const knuckle = new THREE.CylinderGeometry(each * 0.95, each * 0.95, 2 * BLADE[1].half - 1, 20, 1);
  knuckle.rotateZ(Math.PI / 2);
  knuckle.translate(0, BLADE[1].a1 - 0.2, bladeTop - each);

  // --- checks, in this frame ---------------------------------------------------------------------------------------
  // 1. The cover lies close over the leather, all along its length.
  let coverGap = Infinity;
  for (let a = COVER_A0; a <= COVER_A0 + COVER_LEN; a += 0.1) { const l = longAt(a); coverGap = Math.min(coverGap, O0 - (l.o + l.half)); }
  if (coverGap < 0.05 || coverGap > 0.3) warn(`the cover is ${coverGap.toFixed(3)} off the leather under it`);
  // 2. The blades stay under the long piece.
  let bladeRoom = Infinity;
  for (const b of BLADE) for (let a = b.a0; a <= b.a1; a += 0.1) { const l = longAt(a); bladeRoom = Math.min(bladeRoom, l.o - l.half - bladeTop); }
  if (bladeRoom < 0.02) warn(`the blades cut ${(-bladeRoom).toFixed(3)} into the long piece`);
  // 3. The long piece passes between the posts, and the short piece's fold round the bar fits between them too.
  let postRoom = Infinity;
  for (let a = -POST_A; a <= POST_A; a += 0.1) postRoom = Math.min(postRoom, POST_IN - longAt(a).hw, POST_IN - strap.short.width(B.uP) / 2);
  if (postRoom < 0.05) warn(`the posts come within ${postRoom.toFixed(3)} of the strap's edges`);
  // 4. A hole of the strap shows in the slot, and the clasp's pin hole is under the cover.
  const slotMid = B.uP + COVER_A0 + SLOT_A0 + SLOT_H / 2;
  const holeU = strap.holes.map(s => strap.long.u(s));
  const slotHole = Math.min(...holeU.map(u => Math.abs(u - slotMid)));
  if (slotHole > SLOT_H / 2 - FOLD_STRAP.holeR) warn(`no hole shows whole in the slot (nearest ${slotHole.toFixed(2)} from its middle)`);
  const pinU = strap.long.u(B.tangS);
  if (pinU < B.uP + COVER_A0 + SLOT_A0 + SLOT_DEEP + 0.5 || pinU > B.uP + COVER_A0 + COVER_LEN - 1) warn(`the clasp's pin (u ${pinU.toFixed(1)}) is not hidden under the cover`);
  const stack = O1 - (bladeTop - 2 * each);
  if (stack < 3) warn(`the clasp stands only ${stack.toFixed(2)} high from the blades to the cover`);

  // --- assembly ----------------------------------------------------------------------------------------------------
  const group = new THREE.Group();
  group.name = 'clasp';
  const tex = engraving(M.maxAniso);
  const medallion = M.satin.clone();
  medallion.map = tex.map; medallion.normalMap = null; medallion.bumpMap = tex.bump; medallion.bumpScale = 0.4;   // satin like the cover, the engraving shallow and low in contrast [P: clasp macro]
  medallion.anisotropy = 0;
  group.add(mesh(cover, [M.brushed, M.polished], 'clasp-cover'));
  group.add(mesh(medal, [medallion, M.polished], 'clasp-medallion'));
  group.add(mesh(merge([post(1), post(-1)]), M.polished, 'clasp-posts'));
  const loose = g => { g.clearGroups(); return g.index ? g.toNonIndexed() : g; };
  group.add(mesh(merge([bar, ...blades, knuckle].map(loose)), M.satin, 'clasp-bar-blades'));

  let count = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  report.clasp = {
    triangles: Math.round(count), coverGap: +coverGap.toFixed(3), bladeRoom: +bladeRoom.toFixed(3), postRoom: +postRoom.toFixed(3),
    slotHole: +slotHole.toFixed(2), stack: +stack.toFixed(2),
  };

  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, L.ty, L.tz), new THREE.Vector3(0, L.ny, L.nz));
  place.setPosition(0, B.P[0], B.P[1]);
  group.applyMatrix4(place);
  return { group };
}
