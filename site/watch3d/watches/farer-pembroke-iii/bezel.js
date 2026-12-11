// Farer Pembroke III: the knurled bezel, the flat crystal, its seat and its gasket.
// Everything of steel above D.caseTop and outside D.bezelInnerR, plus the glass. Millimetres; the dial faces +Z.
//
// The knurl, as the side pictures show it (research/watch3d/farer-pembroke-iii.md, press pictures tt-1 and
// iab-8): the bezel's upright face leans out to a girdle a little above its foot, and 120 V-grooves are cut
// straight down through that girdle. Each groove therefore shows as a small kite, tall point up and short point
// down, with one flank lit and the other dark; the steel left between two grooves is a brushed point hanging down
// from the wall above. Seen from straight above the same cut reads as a fine sawtooth: tips on the girdle
// (D.toothR), valleys on the groove's floor (D.toothValleyR), which is also where the wall above stands.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// NOT IN DIMS: the fine polished step the bezel stands on, and how far it reaches down into the mid-case.
const STEP_R = 19.25, STEP_TUCK = 0.25;
// NOT IN DIMS: the girdle, where the grooves are deepest and the teeth come to their points, above the foot.
const GIRDLE_RISE = 0.3;
// NOT IN DIMS: the height of one kite, foot to upper point. D.toothZ1 (9.15) would make each kite 2.3 mm tall on
// a 1.02 mm pitch; the pictures show it about 1.2 times as tall as it is wide, with twice its height of plain
// brushed wall above it.
const KNURL_H = 1.25;
const SEAT_CROWN = 0.04; // NOT IN DIMS: the seat's crown, so that it is not one flat mirror
const RIM_IN = 0.02;      // NOT IN DIMS: the glass's ground margin stops this far outside the dial opening
const KNURL_Z1 = D.toothZ0 + KNURL_H, GIRDLE_Z = D.toothZ0 + GIRDLE_RISE;

// The crystal's reflections. The kit's glass returns 0.2 of the studio at a glancing angle, which on a flat
// crystal lays one bright panel over the whole dial when the watch is tipped; with six anti-reflective layers
// underneath, the real one returns very little. `edge` is the return at a glancing angle, `face` scales the
// return face on, `inner` the underside's share, `chamfer` the polished edge, which is what catches the light.
const GLASS = { edge: 0.06, face: 1.5, inner: 0.35, chamfer: 0.55 };

const SEGS = 2 * D.teeth; // every lathe shares the knurl's columns, so the wall meets the teeth point for point

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/**
 * The knurled band, D.toothZ0 to KNURL_Z1: true facets, each with its own normal.
 * Per tooth: two brushed lands (the lean above the girdle and the short chamfer below it) and the two flanks of
 * one groove, each flank split at the girdle so the valley can be darkened where it is deepest.
 */
function knurl() {
  const n = D.teeth, pitch = TAU / n, h = pitch / 2;
  const rt = D.toothR, rv = D.toothValleyR, zB = D.toothZ0, zG = GIRDLE_Z, zA = KNURL_Z1;
  const reps = Math.round(TAU * rt / BRUSH_TILE);
  const pos = [], nrm = [], uv = [], col = [];
  const P = (phi, r, z) => new THREE.Vector3(r * Math.cos(phi), r * Math.sin(phi), z);
  const out = (phi, k, dz) => new THREE.Vector3(Math.cos(phi) * k, Math.sin(phi) * k, dz).normalize();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  // a, b, c: { p, n?, u, v, s }. Wound to face `ref`; a corner without a normal of its own takes the facet's.
  const tri = (a, b, c, ref) => {
    fn.crossVectors(e1.subVectors(b.p, a.p), e2.subVectors(c.p, a.p)).normalize();
    if (fn.dot(ref) < 0) { const t = b; b = c; c = t; fn.negate(); }
    for (const q of [a, b, c]) {
      const m = q.n || fn;
      pos.push(q.p.x, q.p.y, q.p.z); nrm.push(m.x, m.y, m.z); uv.push(q.u, q.v); col.push(q.s, q.s, q.s);
    }
  };
  const land = (phi, r, z, up) => ({
    p: P(phi, r, z),
    n: up ? out(phi, zA - zG, rt - rv) : out(phi, zG - zB, -(rt - rv)),
    u: (phi / TAU) * reps, v: z / BRUSH_TILE, s: up ? 1 : 0.86,
  });
  const flankLen = Math.hypot(rt - rv, rt * Math.sin(h));
  for (let k = 0; k < n; k++) {
    const c = k * pitch, ref = out(c, 1, 0);
    // the groove centred on c: valley line straight up and down at rv; tips either side on the girdle
    for (const side of [-1, 1]) {
      const cut = (z, s) => ({ p: P(c, rv, z), u: z / BRUSH_TILE + k * 0.37, v: 0, s });
      const tip = { p: P(c + side * h, rt, zG), u: zG / BRUSH_TILE + k * 0.37, v: side * flankLen / BRUSH_TILE, s: 1 };
      tri(cut(zA, 0.9), cut(zG, 0.52), tip, ref);
      tri(cut(zG, 0.52), cut(zB, 0.62), tip, ref);
    }
    // the steel between this groove and the next
    const c1 = c + pitch, m = c + h, refM = out(m, 1, 0);
    tri(land(c, rv, zA, true), land(m, rt, zG, true), land(c1, rv, zA, true), refM);
    tri(land(c, rv, zB, false), land(m, rt, zG, false), land(c1, rv, zB, false), refM);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function steel(M) {
  const g = new THREE.Group();
  const T = D.toothZ0, e = 0.04;
  // the polished step on the mid-case shoulder, its top corner eased so it catches a line of light
  g.add(part(lathe([
    [[STEP_R, D.bezelZ0 - STEP_TUCK], [STEP_R, T - e]],
    [[STEP_R, T - e], [STEP_R - e, T]],
  ], { segs: SEGS }), M.polished, 'bezel step'));
  // The ledge the teeth stand on, drawn out as far as their tips: it is seen only down the grooves, where no
  // light reaches it, and it is what makes the grooves read dark from above (nothing here works out occlusion).
  // Outside the step it is a skin with no underside, so from below the teeth are seen as they are.
  const dark = r => 0.22 + 0.2 * Math.min(1, Math.max(0, (r - D.toothValleyR) / (D.toothR - D.toothValleyR)));
  g.add(part(lathe([[[D.toothR - 0.02, T + 0.004], [STEP_R, T + 0.004], [D.toothValleyR - 0.25, T + 0.004]]], { segs: SEGS, shade: dark }), M.polishedAO, 'bezel ledge'));
  g.add(part(knurl(), M.brushedAO, 'bezel knurl'));
  // the plain wall above the teeth and the top, brushed round the bezel
  g.add(part(lathe([
    [[D.toothValleyR, KNURL_Z1 - 0.03], [D.bezelTopR1, D.bezelTopZ1 - e]],
    [[D.bezelTopR1, D.bezelTopZ1 - e], [D.bezelTopR1 - e, D.bezelTopZ1]],
    [[D.bezelTopR1 - e, D.bezelTopZ1], [D.bezelTopR0, D.bezelTop]],
  ], { segs: SEGS }), M.brushed, 'bezel top'));
  // the polished chamfer down to the glass
  g.add(part(lathe([[[D.bezelTopR0, D.bezelTop], [D.bezelInnerR, D.bezelInnerZ]]], { segs: SEGS }), M.polished, 'bezel chamfer'));
  // the wall the glass sits against: steel in shadow, seen through the crystal's edge
  g.add(part(lathe([[[D.bezelInnerR, D.bezelInnerZ], [D.bezelInnerR, D.seatZ - SEAT_CROWN - 0.05]]], { segs: SEGS }), M.rehaut, 'bezel inner wall'));
  return g;
}

/** The polished ring the crystal rests on, and the black gasket closing the sliver above the dial's sloped ring. */
function seat(M) {
  const g = new THREE.Group();
  // Crowned by SEAT_CROWN: a dead flat polished ring mirrors one patch of the studio and is one flat tone (dark,
  // from most sides); the crown spreads its normals about 13 degrees either way so it carries a gradient, and
  // keeps it out of the plane of the glass. It takes no shadow: the bezel's shadow across 0.7 mm only speckled.
  const R0 = D.seatR0, R1 = D.bezelInnerR, top = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, u = 2 * t - 1;
    top.push([R1 + (R0 - R1) * t, D.seatZ - SEAT_CROWN * u * u]);
  }
  g.add(part(lathe([
    [[R1 + 0.2, D.seatZ - SEAT_CROWN - 0.02], ...top],
    [[R0, D.seatZ - SEAT_CROWN], [R0, D.gasketZ - 0.02]],
  ], { segs: SEGS }), M.polished, 'crystal seat', { receive: false }));
  g.add(part(lathe([
    [[D.seatR0 + 0.4, D.gasketZ], [D.seatR0 + 0.03, D.gasketZ]],
    [[D.seatR0 + 0.03, D.gasketZ], [D.seatR0 + 0.03, D.ringZ1 - 0.35]],
  ], { segs: SEGS }), M.gasket, 'crystal gasket', { cast: false }));
  return g;
}

/**
 * A body for the glass's upright edge. The kit's crystal only adds reflections, so the edge standing proud of the
 * bezel could not be seen at all, and the bezel's inner wall behind it mirrors the dark room and reads as a black
 * ring round the dial. A sapphire's edge is ground, not polished: it is a pale, milky band, and through it the
 * metal behind is the bright ring the pictures show round the dial opening. Strongest at a glancing angle.
 * Normal blending, which leaves the canvas's alpha alone over the watch.
 */
function glassBody(tint, floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(tint) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/** Flat sapphire: two additive shells, a body for its upright edge, and the polished chamfer round its top. */
function crystal(M) {
  // M is this build's own set, and nothing else on this watch wears the crystal's materials.
  for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
    glass.specularIntensity = GLASS.edge * k;
    glass.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, 1.0 * GLASS.face);
  }
  // cloned after the stage set the crystal's blending for the transparent canvas, so it carries that too
  const chamferGlass = M.crystal.clone();
  chamferGlass.specularIntensity = GLASS.chamfer;
  chamferGlass.specularColor.setRGB(0.86, 0.92, 1.0);

  const R = D.glassR, T = D.glassTop, U = D.glassUnder, c = D.glassChamfer;
  const g = new THREE.Group();
  const off = { cast: false, receive: false };
  const shell = part(lathe([
    [[R, U], [R, T - c]],
    [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
  ], { segs: 200 }), M.crystal, 'crystal', off);
  const chamfer = part(lathe([[[R, T - c], [R - c, T]]], { segs: 200 }), chamferGlass, 'crystal edge chamfer', off);
  const under = part(lathe([[[0, U], [0.2, U], [R - 0.25, U], [R - 0.05, U]]], { segs: 160 }), M.crystalInner, 'crystal underside', off);
  const edge = part(lathe([
    [[R - 0.03, U + 0.05], [R - 0.03, T - c - 0.01]],
    [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
  ], { segs: 200 }), glassBody(0xc3cad0, 0.55, 0.3), 'crystal edge body', off);
  // The margin of the glass over its seat. On the press pictures the whole band from the bezel's top to the dial
  // opening is one pale, matt ring from every side: the ground margin of the sapphire on its gasket. Without it
  // the polished seat below mirrors the dark room and reads as a black crescent round the dial when tipped.
  const rim = part(lathe([[[R - 0.03, U + 0.03], [D.seatR0 + RIM_IN, U + 0.03]]], { segs: 200 }),
    glassBody(0xc3cad0, 0.7, 0.25), 'crystal edge rim', off);
  shell.renderOrder = 20; chamfer.renderOrder = 21; under.renderOrder = 19; edge.renderOrder = 18; rim.renderOrder = 17;
  g.add(rim, edge, under, shell, chamfer);
  return g;
}

export async function buildBezel({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(steel(M), seat(M), crystal(M));

  // checks of its own
  const warn = msg => report.warnings.push(`bezel: ${msg}`);
  let triangles = 0, teeth = 0;
  const glassy = /crystal|glass|lens/;
  const allowed = new Set(['crystal', 'crystal underside', 'crystal edge body', 'crystal edge chamfer', 'crystal edge rim', 'crystal seat', 'crystal gasket']);
  group.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry, count = (g.index ? g.index.count : g.attributes.position.count) / 3;
    triangles += count;
    if (o.name === 'bezel knurl') teeth = count / 6;
    if (glassy.test(o.name) && !allowed.has(o.name)) warn(`the mesh "${o.name}" is named like glass and is not`);
  });
  if (teeth !== D.teeth) warn(`${teeth} teeth built, ${D.teeth} wanted`);
  if (triangles > 60000) warn(`${triangles} triangles, over the 60000 allowed`);
  if (!(KNURL_Z1 < D.bezelTopZ1 - 0.5)) warn('the knurl leaves no plain wall under the top');
  if (!(STEP_R > D.toothValleyR && STEP_R < D.toothR)) warn('the step does not stand between the valleys and the tips');
  if (!(D.glassTop - D.glassChamfer > D.bezelTop)) warn('the crystal\'s chamfer starts below the bezel\'s top');
  report.bezel = {
    teeth, triangles,
    pitch: +(TAU * D.toothR / D.teeth).toFixed(3),
    knurl: [D.toothZ0, +GIRDLE_Z.toFixed(2), +KNURL_Z1.toFixed(2)],
    glass: GLASS,
  };
  return { group };
}
