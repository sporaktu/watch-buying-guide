// Calibre 400 through the back glass, as real parts: matt bridges with their engraving, two copper-coloured barrel
// wheels, the balance beating at 4 Hz with its spring and blued escapement, and the skeleton rotor with the Oris shield.
//
// Laid out as the back is seen with 12 up (crown on the left): x right, y up, h toward the viewer, in mm from the middle
// of the back, in a group turned half a turn about Y. h = -z of the watch. Places and sizes are read off the straightened
// back picture (research, section E) to about 0.1 mm; heights are estimates that fit between dial and glass.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, roundPoly, merge, lathe } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { makeFinishes, finishMaterial, plate, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { D } from './dims.js';
import { textArc, textLine } from './engrave.js';

const AX = [-0.3, 0.1];              // [R] the rotor's axis
const R1 = 11.0, LINE_R = 8.7;       // [R] edge of the upper bridges; the line engraved inside it
const BAL = [-5.2, -7.1], WELL = 5.2;                  // [R] balance staff; radius of the opening round it
const BARRELS = [{ at: [-4.4, 6.2], r: 6.3 }, { at: [7.1, 0.15], r: 6.0 }];   // [R]
const H = { floor: 0.1, dark: 0.95, ledge: 1.1, gear: 1.32, bridge: 1.6, rotor0: 1.9, rotor: 2.26 };   // [E]
const REST = 86 * DEG;               // [R] where the maker's Kermit back shows the rotor's heavy side: up, near the lugs

const circle = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
const far = (p, c) => Math.hypot(p[0] - c[0], p[1] - c[1]);
const angleOf = (p, c) => Math.atan2(p[1] - c[1], p[0] - c[0]) / DEG;

/** The S-shaped gap between the barrel bridge and the train bridge, from the left edge round the hub to the right one. */
function gapLine(shift) {
  const pts = [[-11.6, 3.0], [-10.2, 2.45], [-8.7, 1.6], [-6.35, 0.25], [-4.85, -0.13], [-3.1, -0.1], [-1.2, -0.5], [0.2, -1.7], [1.0, -2.9], [1.8, -3.8], [3.2, -4.7], [5.85, -5.76], [7.8, -6.5], [9.4, -7.8]];
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(150);
  return c.map((p, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y);
    return [p.x - (b.y - a.y) / l * shift, p.y + (b.x - a.x) / l * shift];
  }).filter(p => far(p, AX) < R1 - 0.01);
}

/** Every line and word cut into the upper bridges and the plate round them. Dark ink in shallow cuts, on white. */
function engraved() {
  const half = 15, { c, x } = mmCanvas(2048, half);
  x.fillStyle = '#fff'; x.fillRect(-half, -half, 2 * half, 2 * half);
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#6a6a6c';
  const line = (pts, w) => { x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };
  x.save(); x.translate(AX[0], AX[1]);
  x.lineWidth = 0.055; x.beginPath(); x.arc(0, 0, LINE_R, 0, TAU); x.stroke();
  x.save(); x.strokeStyle = '#0c0c0e'; x.lineWidth = 0.16; x.beginPath(); x.arc(0, 0, R1 + 0.05, 0, TAU); x.stroke(); x.restore();   // the shadow at the bridges' foot
  // [R] the words and their places; the start of the row that ends FIVE (5) POSITIONS is under the rotor on every
  // picture, so it is left off
  const cap = { weight: 0.115, squeeze: 0.86 };
  textArc(x, 'POWER RESERVE 5 DAYS', 10.36, 324, 0.6, { ...cap, gap: 0.05 });
  textArc(x, 'CAL.400-2 / SN.020771', 9.42, 324, 0.58, { ...cap, gap: 0.0 });
  textArc(x, 'FIVE (5) POSITIONS', 10.36, 84, 0.6, { ...cap, gap: 0.05 });
  textArc(x, 'TWENTY-ONE (21) JEWELS', 9.42, 71, 0.58, { ...cap, gap: 0.04 });
  textArc(x, 'SWISS MADE', 10.3, 165, 0.6, { ...cap, gap: 0.05, inward: true });
  textArc(x, 'ORIS', 9.36, 165.4, 0.58, { ...cap, gap: 0.05, inward: true });
  x.restore();
  // the click's arrow beside its slot; the arrow and the curl on the plate by the winding wheel
  line([[0.45, 6.05], [0.1, 5.5], [-0.65, 5.3]], 0.06); line([[-0.35, 5.6], [-0.7, 5.28], [-0.3, 5.12]], 0.06);
  line([[-13.35, 0.9], [-13.35, -0.4]], 0.06); line([[-13.6, -0.1], [-13.35, -0.45], [-13.1, -0.1]], 0.06);
  line(circle([-11.6, -3.05], 0.42, -200, 40, 14), 0.07);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);
  return t;
}

/** The dark disc in the rotor's hub: a pale pair of jaws round the pin, the maker's sign for its slide bearing. */
function hubArt() {
  const half = 2.1, { c, x } = mmCanvas(512, half);
  x.fillStyle = '#6f6f70'; x.fillRect(-half, -half, 2 * half, 2 * half);
  x.fillStyle = '#b9b9b9'; x.strokeStyle = '#4a4a4b'; x.lineWidth = 0.05; x.lineJoin = 'round';
  const shape = pts => { x.beginPath(); roundPoly(pts, 0.1, 5).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill(); x.stroke(); };
  for (const s of [1, -1]) shape([[-1.5, 0.3 * s], [-1.12, 1.1 * s], [1.62, 0.52 * s], [1.62, 0.3 * s], [0.75, 0.32 * s], [0.45, 0.58 * s], [-0.45, 0.56 * s], [-0.85, 0.24 * s]]);
  shape([[-1.55, 0.13], [-0.5, 0.13], [-0.5, -0.13], [-1.55, -0.13]]); shape([[0.5, 0.13], [1.66, 0.13], [1.66, -0.13], [0.5, -0.13]]);
  x.fillStyle = '#6f6f70'; x.beginPath(); x.arc(0, 0, 0.6, 0, TAU); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** The shield: a dark grained ground, with the frame, the stripes and ORIS standing on it in pale metal. */
function shieldArt() {
  const half = 3, { c, x } = mmCanvas(1024, half);            // centred on (6.05, 0) of the rotor; +x is toward the rim
  x.fillStyle = '#77777a'; x.fillRect(-half, -half, 2 * half, 2 * half);
  x.strokeStyle = '#e6e6e6';
  x.save(); x.translate(0.02, -0.08); x.rotate(Math.PI / 2); textLine(x, 'ORIS', 0.92, { gap: 0.07, weight: 0.2, squeeze: 0.98 }); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5 - 6.05 / (2 * half), 0.5);
  return t;
}

/** The rotor's blade in its own frame, heavy side along +x: half a disc with two windows and the arm that carries the shield. */
function blade() {
  const up = [[1.02, 8.6, 1], [1.46, 6.8, 1], [1.5, 5.4, 1], [1.15, 4.35, 0.8], [0.35, 3.25, 0.8]];
  const outline = [
    ...circle([0, 0], 12.4, -89, 89, 90), ...roundPoly([[0.21, 12.4, 0], ...up, [-0.5, 2.81, 0]], 0, 5).slice(1, -1),
    ...circle([0, 0], 2.86, 100, 260, 40), ...roundPoly([[-0.5, -2.81, 0], ...up.map(p => [p[0], -p[1], p[2]]).reverse(), [0.21, -12.4, 0]], 0, 5).slice(1, -1),
  ];
  const win = s => roundPoly([...circle([0, 0], 9.9, 75.2, 3.6, 26).map(p => [...p, 0]).map((p, i, a) => (i === 0 || i === a.length - 1 ? [p[0], p[1], 0.18] : p)),
    [9.2, 0.6, 0.35], [8.2, 2.1, 0.5], [7.5, 2.95, 0.7], [3.6, 2.95, 0.18], [3.28, 5.8, 1]].map(p => [p[0], s * p[1], p[2]]), 0, 6);
  return { outline, holes: [win(1), win(-1)] };
}

export async function buildMovement({ M, F, frozen }) {
  const group = new THREE.Group(); group.name = 'movement';
  const face = new THREE.Group(); face.rotation.y = Math.PI; group.add(face);
  const K = makeFinishes(M), pits = F.tooth.clone(); pits.repeat.set(0.2, 0.2); pits.needsUpdate = true;
  const put = (geos, mat, name, to = face, shadow = true) => {
    const g = merge([].concat(geos).map(q => (q.index ? q.toNonIndexed() : q))), o = new THREE.Mesh(g, mat);
    o.name = `movement: ${name}`; o.castShadow = shadow; o.receiveShadow = true; to.add(o); return o;
  };

  // ---- finishes: the bridges are matt, blasted evenly; edges are cut bright
  const art = engraved();
  const matt = new THREE.MeshPhysicalMaterial({ color: 0xc6c4c0, metalness: 0.9, roughness: 0.5, map: art, normalMap: pits, normalScale: new THREE.Vector2(0.22, 0.22) });
  const grey = new THREE.MeshStandardMaterial({ color: 0x77777a, metalness: 0.85, roughness: 0.5 });
  const wall = new THREE.MeshPhysicalMaterial({ color: 0x98989a, metalness: 1, roughness: 0.42 });
  const edge = new THREE.MeshPhysicalMaterial({ color: 0xc4c5c7, metalness: 1, roughness: 0.25 });
  const copper = finishMaterial('grain', { color: 0xf6c592, roughness: 0.4, ownCentre: false, centre: BARRELS[0].at, measures: [0.04, 0, 0, 0], relief: 0.03, tone: 0.08 });
  const rose = new THREE.MeshPhysicalMaterial({ color: 0xf3bda0, metalness: 1, roughness: 0.3 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc9cbce, metalness: 1, roughness: 0.28 });
  const silicon = new THREE.MeshPhysicalMaterial({ color: 0x4a4f86, metalness: 0.7, roughness: 0.25 });
  const ruby = K.ruby.clone(); ruby.color.set(0xa3085a); ruby.emissive.set(0x5e0735);   // [R] the maker's jewels are more magenta than the kit's
  const edges = [], tops = [], gems = [], pivots = [], heads = [], slots = [], greys = [], steels = [], cock = [];
  const both = (p, t = tops) => { t.push(p.top); edges.push(p.edge); };

  // ---- the plate: a dark floor, the raised ledge round the bridges, the well under the balance
  put(new THREE.CircleGeometry(D.movementR - 0.1, 120).translate(0, 0, H.floor), grey, 'main plate');
  const inWell = a => far([AX[0] + (R1 - 0.05) * Math.cos(a * DEG), AX[1] + (R1 - 0.05) * Math.sin(a * DEG)], BAL) < WELL;
  let w0 = 180, w1 = 300; while (!inWell(w0)) w0 += 0.25; while (!inWell(w1)) w1 -= 0.25;
  const p0 = circle(AX, R1 - 0.05, w0, w0, 1)[0], p1 = circle(AX, R1 - 0.05, w1, w1, 1)[0];
  let b0 = angleOf(p0, BAL), b1 = angleOf(p1, BAL); while (b0 < 90) b0 += 360; while (b1 < b0) b1 += 360;
  const union = [...circle(AX, R1 - 0.05, w1, w0 + 360, 120), ...circle(BAL, WELL, b0, b1, 50).slice(1, -1)];
  both(plate(ringPts(D.movementR - 0.1, 160), { holes: [union], z0: H.floor, z1: H.ledge, bevel: 0.04 }));
  const bite = circle(BAL, WELL - 0.02, b0, b1 - 360, 60);       // the well's edge where it runs under the bridges
  const dark = new THREE.Shape([...circle(AX, R1 - 0.02, w1, w0 + 360, 120), ...bite.slice(1, -1)].map(p => new THREE.Vector2(...p)));
  put(new THREE.ShapeGeometry(dark).translate(0, 0, H.dark), K.shadow, 'under the bridges', face, false);
  put(lathe([[[WELL - 0.025, H.dark], [WELL - 0.025, H.floor]]], { segs: 96 }).translate(BAL[0], BAL[1], 0), grey, 'balance well');

  // ---- the barrel wheels, seen outside the bridges' edge
  const gears = [], pockets = [];
  for (const { at, r } of BARRELS) {
    const g = wheel({ r, teeth: Math.round(r * 13), depth: 0.42, rim: 0.85, hub: 1.8, spokes: 5, spokeW: 0.75, z0: H.ledge + 0.06, z1: H.gear, bevel: 0.03, phase: 17 * DEG });
    gears.push(g.top.translate(at[0], at[1], 0), g.edge.translate(at[0], at[1], 0));
    pockets.push(new THREE.RingGeometry(r - 1.5, r + 0.22, 120).translate(at[0], at[1], H.ledge + 0.015));
  }
  put(gears, copper, 'barrel wheels'); put(pockets, K.shadow, 'barrel pockets', face, false);

  // ---- the two upper bridges, with the S-shaped gap between them
  const slot = (c, l, w, deg) => roundPoly([[-l, -w], [l, -w], [l, w], [-l, w]].map(p => { const a = deg * DEG; return [c[0] + p[0] * Math.cos(a) - p[1] * Math.sin(a), c[1] + p[0] * Math.sin(a) + p[1] * Math.cos(a), w * 0.98]; }), 0, 8);
  const above = gapLine(0.13), below = gapLine(-0.13), end = a => angleOf(a, AX);
  const barrel = [...above, ...circle(AX, R1, end(above[above.length - 1]), end(above[0]), 110).slice(1, -1)];
  const click = slot([-0.75, 6.4], 0.98, 0.5, 45), clickR = slot([-7.7, -0.62], 0.78, 0.45, 80);
  both(plate(barrel, { holes: [click, ringPts(1.0, 30, ...BARRELS[0].at), ringPts(1.0, 30, ...BARRELS[1].at), ringPts(0.62, 24, 3.05, 5.8), ringPts(0.5, 24, 1.1, 10.1)], z0: H.dark, z1: H.bridge, bevel: 0.05 }));
  const lobe = [-2.5, -2.5], c0 = 153, a1 = -46;
  const train = [
    ...below.slice().reverse(), ...circle(AX, R1, end(below[0]), 206.5, 14).slice(1, -1),
    ...circle(BAL, WELL, c0, 80, 26), ...circle(lobe, 0.98, 172, 335, 18), ...circle(BAL, WELL, 50, a1, 34),
    ...circle(AX, R1, 263.4, end(below[below.length - 1]) + 360, 26).slice(1, -1),
  ];
  both(plate(train, { holes: [clickR, ringPts(0.44, 20, ...lobe), ringPts(0.46, 20, 1.15, -4.45), ringPts(0.58, 22, 6.2, -7.1)], z0: H.dark, z1: H.bridge, bevel: 0.05 }));
  put(plate(gearOutline(1.5, 26, 0.24), { z0: H.dark + 0.05, z1: H.dark + 0.3, bevel: 0 }).top.translate(-0.2, 6.2, 0), copper, 'wheel in the slot');

  // ---- jewels and screws
  const gem = (at, r, z = H.bridge - 0.02) => { const j = jewel(at, r, z, { segs: 32 }); gems.push(j.stone); pivots.push(j.pivot); };
  gem(BARRELS[0].at, 0.97); gem(BARRELS[1].at, 0.97); gem([3.05, 5.8], 0.6); gem([1.1, 10.1], 0.48); gem(lobe, 0.42); gem([1.15, -4.45], 0.42); gem([6.2, -7.1], 0.56);
  const bolt = (at, r, deg, z1 = H.ledge + 0.12) => { const s = screw(at, r, z1 - 0.3, z1, deg); heads.push(s.head); slots.push(s.slot); };
  for (const [x, y, r, deg] of [[-12.6, 4.84, 0.62, 80], [-12.95, -3.9, 0.66, 80], [-12, -6.1, 0.42, 20], [-3.5, -12.95, 0.66, 5], [-0.6, -13.3, 0.55, 130], [5.6, -12.2, 0.62, 40], [11.9, -6.0, 0.62, 65], [11.3, 7.0, 0.6, 15]]) bolt([x, y], r, deg);

  // ---- the winding side: a toothed wheel in its opening and the cap that holds it
  put(new THREE.CircleGeometry(2.05, 60).translate(-10.35, 0.25, H.ledge + 0.02), K.shadow, 'winding pocket', face, false);
  both({ top: plate(gearOutline(1.78, 24, 0.3), { z0: H.ledge + 0.03, z1: H.ledge + 0.2, bevel: 0 }).top.translate(-10.35, 0.25, 0), edge: new THREE.CircleGeometry(0.01, 3) }, steels);
  { const cap = wheel({ r: 0.74, teeth: 12, depth: 0.1, spokes: 0, z0: H.bridge - 0.1, z1: H.bridge + 0.12, bore: 0.3 }); steels.push(cap.top.translate(-10.35, 0.25, 0), cap.edge.translate(-10.35, 0.25, 0)); bolt([-10.35, 0.25], 0.29, 0, H.bridge + 0.1); }
  { const pin = plate(ringPts(0.4, 28, -7.75, -0.86), { z0: H.dark, z1: H.bridge - 0.12, bevel: 0.05 }); steels.push(pin.top, pin.edge); }
  { const pin = plate(ringPts(0.24, 20, -1.67, 7.43), { z0: H.bridge - 0.1, z1: H.bridge + 0.08, bevel: 0.08 }); steels.push(pin.top, pin.edge); }

  // ---- under the balance: two grey cocks, the blued lever and escape wheel, and a wheel of the train
  const shift = (pts, c) => pts.map(p => [c[0] + p[0], c[1] + p[1], p[2]]);
  both(plate(roundPoly(shift([[-2.3, 2.9], [-1.2, 3.3], [0.4, 2.6], [1.9, 2.7], [2.6, 2.2], [3.7, 0.4], [3.6, -1.4], [2.5, -1.2], [1.6, 1.2], [-1.4, 1.4]], BAL), 0.45, 6), { z0: 0.2, z1: 0.55, bevel: 0.05 }), greys);
  bolt([BAL[0] - 0.65, BAL[1] + 2.5], 0.5, 25, 0.66); bolt([BAL[0] + 3.0, BAL[1] + 0.6], 0.5, 80, 0.66); gem([-3.6, -4.7], 0.38, 0.6);
  both(plate(roundPoly([[-1.6, -2.75], [-0.75, -3.2], [0.0, -4.1], [-0.3, -4.55], [-0.9, -4.3], [-1.5, -3.5]], 0.2, 5), { z0: 0.9, z1: 1.3, bevel: 0.04 }), greys);
  const blue = [];
  for (const pts of [[[1.0, 4.3], [2.9, 3.4], [3.0, 2.9], [2.0, 3.1], [0.9, 3.8]], [[0.6, 3.6], [1.5, 3.5], [1.4, 2.8], [0.8, 2.8]]]) { const p = plate(roundPoly(shift(pts, BAL), 0.12, 4), { z0: 0.3, z1: 0.48, bevel: 0.03 }); blue.push(p.top, p.edge); }
  put(blue, silicon, 'lever');
  const escape = new THREE.Group(); escape.position.set(BAL[0] + 3.15, BAL[1] + 2.0, 0); face.add(escape);
  { const e = wheel({ r: 1.0, teeth: 20, depth: 0.22, spokes: 4, z0: 0.6, z1: 0.68, bevel: 0.02, club: true }); put([e.top, e.edge], silicon, 'escape wheel', escape); }
  { const g = plate(gearOutline(2.0, 60, 0.18), { z0: 0.2, z1: 0.32, bevel: 0 }); put(g.top.translate(BAL[0] + 4.6, BAL[1] + 0.9, 0), copper, 'train wheel'); }

  // ---- the balance: a copper-coloured rim on four arms that widen toward it, and its spring
  const balance = new THREE.Group(); balance.position.set(BAL[0], BAL[1], 0); face.add(balance);
  {
    const inner = 4.28, holes = [];
    for (let k = 0; k < 4; k++) {
      const a0 = 90 * k + 4, a1b = 90 * k + 86;          // an opening between two arms: narrow arms at the hub, flared at the rim
      holes.push(roundPoly([...circle([0, 0], inner, a0 + 6, a1b - 6, 16).map((p, i) => [...p, i === 0 || i === 16 ? 0.5 : 0]), ...circle([0, 0], 1.7, a1b + 1, a0 - 1, 6).map(p => [...p, 0]), ].map((p, i) => (i > 16 && (i === 17 || i === 23) ? [p[0], p[1], 0.2] : p)), 0, 5));
    }
    const b = plate(ringPts(4.7, 128), { holes, z0: 0.86, z1: 1.14, bevel: 0.05 }), hub = wheel({ r: 0.9, spokes: 0, z0: 0.86, z1: 1.2, bevel: 0.05 });
    put([b.top, b.edge, hub.top, hub.edge], rose, 'balance', balance);
  }
  const spring = hairspring({ r0: 0.85, r1: 2.75, turns: 11, width: 0.03, height: 0.12, z: 1.16, color: 0x6b6b70 }); spring.position.set(BAL[0], BAL[1], 0); face.add(spring);

  // ---- the balance cock, its regulator, and the shock setting over the staff
  both(plate(roundPoly(shift([[0.2, 1.2], [1.15, 1.0], [4.75, -4.35], [3.2, -4.25], [0.9, -3.75], [-0.35, -3.2], [-0.9, -1.4]], BAL), 0.35, 6), { z0: 1.3, z1: H.bridge, bevel: 0.04 }), cock);
  const arm = deg => [[0.9, 0.42], [2.95, 0.42], [2.95, 0.2], [2.0, 0.2], [2.0, -0.2], [2.95, -0.2], [2.95, -0.42], [0.9, -0.42]].map(p => { const a = deg * DEG; return [BAL[0] + p[0] * Math.cos(a) - p[1] * Math.sin(a), BAL[1] + p[0] * Math.sin(a) + p[1] * Math.cos(a)]; });
  { const ring = plate(ringPts(1.72, 72, ...BAL), { holes: [ringPts(1.36, 60, ...BAL)], z0: H.bridge - 0.05, z1: H.bridge + 0.14, bevel: 0.05 }); steels.push(ring.top, ring.edge);
    for (const deg of [150, 207]) { const p = plate(arm(deg), { z0: H.bridge - 0.05, z1: H.bridge + 0.08, bevel: 0.03 }); steels.push(p.top, p.edge); }
    const tail = plate(roundPoly(shift([[0.7, -1.35], [1.55, -0.7], [1.9, -1.5], [2.7, -2.3], [1.4, -3.3], [0.0, -3.35], [0.2, -2.8], [1.2, -2.6], [1.5, -2.2]], BAL), 0.2, 5), { z0: H.bridge - 0.02, z1: H.bridge + 0.09, bevel: 0.03 }); steels.push(tail.top, tail.edge); }
  const blocks = [];
  for (const deg of [150, 207]) { const c = [BAL[0] + 2.98 * Math.cos(deg * DEG), BAL[1] + 2.98 * Math.sin(deg * DEG)]; const p = plate(roundPoly(slotBox(c, 0.36, 0.5, deg), 0.12, 4), { z0: H.bridge - 0.25, z1: H.bridge + 0.16, bevel: 0.05 }); blocks.push(p.top, p.edge); }
  put(blocks, rose, 'regulator blocks');
  for (const [c, r, deg] of [[[0.35, -2.25], 0.62, 60], [[2.75, -2.25], 0.74, 95]]) {
    const at = [BAL[0] + c[0], BAL[1] + c[1]], g = plate(gearOutline(r, 20, 0.16), { z0: H.bridge, z1: H.bridge + 0.13, bevel: 0 });
    steels.push(g.top.translate(at[0], at[1], 0)); bolt(at, r * 0.62, deg, H.bridge + 0.2);
  }
  const gilt = [];
  { const g = plate(ringPts(1.36, 64, ...BAL), { holes: [ringPts(1.2, 60, ...BAL)], z0: H.bridge - 0.1, z1: H.bridge + 0.12, bevel: 0.04 }); gilt.push(g.top, g.edge); }
  greys.push(new THREE.CircleGeometry(1.22, 48).translate(BAL[0], BAL[1], H.bridge - 0.06));
  { const curve = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, r = 0.84 + 0.13 * Math.cos(3 * a); return new THREE.Vector3(BAL[0] + r * Math.cos(a), BAL[1] + r * Math.sin(a), H.bridge + 0.12); }), true); gilt.push(new THREE.TubeGeometry(curve, 72, 0.05, 6, true)); }
  put(gilt, K.gold, 'shock setting'); gem(BAL, 0.62, H.bridge + 0.14);

  const bare = matt.clone(); bare.map = null; bare.color.multiplyScalar(0.96);
  put(tops, matt, 'bridges'); put(cock, bare, 'balance cock'); put(edges, wall, 'bridge edges'); put(greys, grey, 'grey cocks'); put(steels, steel, 'steel parts');
  put(gems, ruby, 'jewels'); put(pivots, steel, 'pivots', face, false); put(heads, steel, 'screws'); put(slots, K.shadow, 'screw slots', face, false);

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.set(AX[0], AX[1], 0); face.add(rotor);
  const shape = blade(), b = plate(shape.outline, { holes: shape.holes, z0: H.rotor0, z1: H.rotor, bevel: 0.07 });
  put(b.top, K.brushed({ angle: 0, color: 0xd2d3d4, roughness: 0.34, tone: 0.1 }), 'rotor blade', rotor); put(b.edge, edge, 'rotor edges', rotor);
  // the heavy rim: a slope falling away from the blade, scratched outward, and its wall
  const rim = lathe([[[13.4, 1.42], [13.4, 1.9]], [[13.4, 1.9], [12.35, H.rotor - 0.01]], [[12.35, H.rotor0 - 0.4], [13.4, 1.42]]], { segs: 160, phi0: -Math.PI / 2 + 0.01, phiLen: Math.PI - 0.02 });
  const caps = [-1, 1].map(s => { const g = new THREE.ShapeGeometry(new THREE.Shape([[12.35, 1.5], [13.4, 1.42], [13.4, 1.9], [12.35, H.rotor - 0.02]].map(p => new THREE.Vector2(...p)))); g.rotateX(Math.PI / 2); g.rotateZ(s * (Math.PI / 2 - 0.01)); return g; });
  const heavy = K.sunburst({ rays: 1400, color: 0x8b8b8d, roughness: 0.36, tone: 0.2 }); heavy.side = THREE.DoubleSide;
  put([rim, ...caps], heavy, 'rotor rim', rotor);
  const discArt = hubArt(), disc = new THREE.MeshPhysicalMaterial({ map: discArt, metalness: 0.75, roughness: 0.45 });
  put(new THREE.CircleGeometry(2.08, 72).translate(0, 0, H.rotor + 0.008), disc, 'rotor hub', rotor, false);
  put([wheel({ r: 0.4, spokes: 0, z0: H.rotor, z1: H.rotor + 0.09, bevel: 0.05 })].flatMap(p => [p.top, p.edge]), steel, 'rotor pin', rotor, false);
  // the shield
  const outer = [[3.42, -2.36], [7.5, -2.36, 0.5], [8.75, 0], [7.5, 2.36, 0.5], [3.42, 2.36]], inner = [[3.7, -2.1], [7.4, -2.1, 0.5], [8.42, 0], [7.4, 2.1, 0.5], [3.7, 2.1]];
  const words = shieldArt(), ground = new THREE.MeshPhysicalMaterial({ map: words, metalness: 0.75, roughness: 0.45 });
  const pane = plate(roundPoly(outer, 0.04, 5), { z0: H.rotor0, z1: H.rotor + 0.006, bevel: 0 }); put(pane.top, ground, 'shield ground', rotor, false);
  const lines = [plate(roundPoly(outer.map(p => [6.0 + (p[0] - 6.0) * 0.965, p[1] * 0.955, p[2]]), 0.04, 5), { holes: [roundPoly(inner, 0.04, 5)], z0: H.rotor, z1: H.rotor + 0.035, bevel: 0.015 })];
  const bar = (x0, x1, y0, y1) => lines.push(plate([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { z0: H.rotor, z1: H.rotor + 0.035, bevel: 0.015 }));
  for (let i = 0; i < 4; i++) { bar(3.95 + i * 0.29, 4.1 + i * 0.29, -2.08, -0.25); const x = 6.85 + i * 0.29; bar(x, x + 0.15, 0.05, Math.min(2.08, (8.42 - x - 0.15) * 2.0)); }
  put(lines.flatMap(p => [p.top, p.edge]), steel, 'shield lines', rotor, false);

  const swing = rotorSwing({ heavy: 0, rest: REST, rotor, clear: 19 });
  const tick = (date, dt, camera) => {
    const t = beat(date, 4), a = t.swing * 2.4;
    balance.rotation.z = a + 47 * DEG; spring.userData.wind(a); escape.rotation.z = -(t.beats % 40 + t.step) * Math.PI / 20;
    rotor.rotation.z = swing.step(dt, camera, face, frozen);
  };
  rotor.rotation.z = REST;
  return { group, tick, dispose: () => { for (const t of [art, discArt, words, pits]) t.dispose(); } };
}

/** A small box as a rounded outline: half sizes along and across the direction `deg`. */
function slotBox(c, l, w, deg) {
  const a = deg * DEG;
  return [[-l, -w], [l, -w], [l, w], [-l, w]].map(p => [c[0] + p[0] * Math.cos(a) - p[1] * Math.sin(a), c[1] + p[0] * Math.sin(a) + p[1] * Math.cos(a)]);
}
