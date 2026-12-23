// The case back: a steel ledge with four screws and a raised engraved ring round a sapphire window. Calibre 69355
// behind the glass is in movement.js.
// Everything here is built facing +Z, as you would hold the watch to look at its back, and the whole group
// is turned half a turn at the end. Heights are measured up from the caseband's underside.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc, bevelPlate, merge, xform, rng } from '../../kit/geo.js';
import { arcLetters, onCircle, polar } from '../../kit/type.js';
import { soft } from '../../kit/soft.js';
import { D } from './dims.js';
import { texture, mmCanvas } from './engrave.js';
import { buildMovement, PLATE_Z } from './movement.js';

const LEDGE = -D.backLedgeZ;      // height of the flat ledge that carries the screws
const FACE = -D.backZ;            // height of the engraved ring's face
const GLASS = FACE - 0.1;         // the sapphire sits a little below the ring
const RING_IN = D.backRingR0, RING_OUT = D.backRingR1 - 0.35;   // the flat, engraved part of the ring
const TEXT_R = (RING_IN + RING_OUT) / 2, CAP = 1.1;
const RING_HALF = 16.5;           // half-extent of the ring's engraving canvas, mm
const SCREW_BORE = 0.8;           // the counterbore round each case screw, kept inside the room dims.js checks

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** A slotted steel screw head of radius r, its top at z1; the slot lies at `deg`. Returns the head and the slot's floor. */
function screw(r, z0, z1, deg, at = [0, 0]) {
  const slot = r * 0.17, a0 = Math.asin(slot / r);
  const half = arc(0, 0, r, a0, Math.PI - a0, 14);
  const place = { rz: deg * DEG, t: [at[0], at[1], 0] };
  const head = join([bevelPlate(half, z0, z1, 0.05), xform(bevelPlate(half, z0, z1, 0.05), { rz: Math.PI })]);
  const floor = new THREE.CircleGeometry(r * 0.97, 24);
  floor.translate(0, 0, z1 - Math.min(0.16, r * 0.3));
  return { head: xform(head, place), floor: xform(loose(floor), place) };
}

// ---------------------------------------------------------------------------------------------- the steel

/** The engraving on the ring, drawn once for colour and once for depth. */
function paintRing(x, ink) {
  x.fillStyle = ink; x.strokeStyle = ink;
  const type = { weight: 600, tracking: 0.19 };
  // clockwise from the top as you look at the back; the stretch from 124 to 168 degrees is where the
  // serial number sits on the watch and is left plain
  arcLetters(x, 'IWC PORTUGIESER', TEXT_R, 0, CAP, type);
  arcLetters(x, 'CHRONOGRAPH', TEXT_R, 84.5, CAP, type);
  arcLetters(x, 'INTL. WATCH CO.', TEXT_R, 275.5, CAP, type);
  arcLetters(x, '3 BAR', TEXT_R, 191, CAP, { ...type, inward: true });
  for (const deg of [315, 45, 124, 168, 236]) {
    const p = polar(TEXT_R, deg);
    x.beginPath(); x.arc(p[0], p[1], 0.16, 0, TAU); x.fill();
  }
  // the small fish outline to the left of 3 BAR, nose to the left
  onCircle(x, TEXT_R, 213, () => {
    x.lineWidth = 0.13; x.lineCap = 'round';
    x.beginPath();
    x.moveTo(1.35, -0.52);
    x.bezierCurveTo(0.25, 0.9, -0.9, 0.6, -1.3, 0);
    x.bezierCurveTo(-0.9, -0.6, 0.25, -0.9, 1.35, 0.52);
    x.stroke();
  }, true);
}

function ringTextures(aniso) {
  const colour = mmCanvas(4096, RING_HALF);
  colour.x.fillStyle = '#e8e9eb'; colour.x.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
  // fine circular graining
  const rnd = rng(37);
  for (let i = 0; i < 2600; i++) {
    const r = RING_IN - 0.3 + rnd() * (RING_OUT - RING_IN + 0.6), a = rnd() * TAU;
    colour.x.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(40,44,50,0.07)';
    colour.x.lineWidth = 0.012 + rnd() * 0.02;
    colour.x.beginPath(); colour.x.arc(0, 0, r, a, a + 0.25 + rnd() * 1.2); colour.x.stroke();
  }
  paintRing(colour.x, '#34373c');
  const depth = mmCanvas(2048, RING_HALF);
  depth.x.fillStyle = '#ffffff'; depth.x.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
  soft(depth.x).filter = 'blur(1px)';
  paintRing(depth.x, '#000000');
  return { map: texture(colour.c, true, aniso), bump: texture(depth.c, false, aniso) };
}

/**
 * One quarter of the ledge with the counterbore for its screw. The grain runs round the watch, so the ledge is cut
 * into narrow strips along radii: a strip that crosses the bore is two pieces, one inside it and one outside, and
 * the strips' ends follow the bore's circle. (Large triangles here would each have a grain of their own.)
 */
function ledgeQuarter(k, r0, r1) {
  const a0 = k * 90 * DEG, a1 = a0 + 90 * DEG, mid = a0 + 45 * DEG;
  const half = Math.asin(SCREW_BORE / D.backScrewR);          // the bore lies between mid - half and mid + half
  const touch = D.backScrewR * Math.cos(half);                // where the two radii that graze the bore touch it
  const phis = [];
  const run = (from, to, n) => { for (let i = 0; i < n; i++) phis.push(from + (to - from) * i / n); };
  run(a0, mid - half, 84); run(mid - half, mid + half, 64); run(mid + half, a1, 84); phis.push(a1);
  /** The radii at which the strip's edge at phi stops and starts again: the bore's two crossings, or one point. */
  const gap = (phi) => {
    const d = phi - mid, across = D.backScrewR * Math.sin(d), h2 = SCREW_BORE * SCREW_BORE - across * across;
    if (h2 <= 1e-12) return [touch, touch];
    const along = D.backScrewR * Math.cos(d), h = Math.sqrt(h2);
    return [along - h, along + h];
  };
  const reps = Math.round(TAU * D.backScrewR / 9);
  const P = [], N = [], U = [];
  const put = (phi, r) => {
    P.push(r * Math.cos(phi), r * Math.sin(phi), LEDGE); N.push(0, 0, 1); U.push(phi / TAU * reps, r / 9);
  };
  for (let i = 0; i + 1 < phis.length; i++) {
    const pa = phis[i], pb = phis[i + 1], ga = gap(pa), gb = gap(pb);
    for (const [la, ha, lb, hb] of [[r0, ga[0], r0, gb[0]], [ga[1], r1, gb[1], r1]]) {
      put(pa, la); put(pb, hb); put(pb, lb);
      put(pa, la); put(pa, ha); put(pb, hb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

function steel(M, aniso) {
  const group = new THREE.Group();
  group.name = 'back-steel';
  const R = D.backR, SEG = 360;
  const ledgeIn = D.backRingR1 + 0.22;
  const polished = [], satin = [], shadow = [];

  // the flange's outer wall, the polished chamfer on its edge, and the ledge
  satin.push(lathe([[[R, 0], [R, LEDGE - 0.18]]], { segs: SEG }));
  polished.push(lathe([[[R, LEDGE - 0.18], [R - 0.18, LEDGE]]], { segs: SEG }));
  for (let k = 0; k < 4; k++) satin.push(ledgeQuarter(k, ledgeIn, R - 0.18));

  // the raised ring's outer wall with a small fillet at its foot, and the chamfer up to the face
  const foot = arc(ledgeIn, LEDGE + 0.22, 0.22, -Math.PI / 2, -Math.PI, 6);
  polished.push(lathe([
    [...foot, [D.backRingR1, FACE - 0.35]],
    [[D.backRingR1, FACE - 0.35], [RING_OUT, FACE]],
    [[RING_IN, FACE], [D.backGlassR, GLASS]],
  ], { segs: SEG }));

  // four screws on the diagonals, their heads a little below the ledge and their slots at different angles
  const slots = [18, 74, -31, 52];
  slots.forEach((deg, k) => {
    const a = (45 + 90 * k) * DEG, at = [D.backScrewR * Math.cos(a), D.backScrewR * Math.sin(a)];
    const bore = lathe([[[SCREW_BORE, LEDGE], [SCREW_BORE, LEDGE - 0.5]], [[SCREW_BORE, LEDGE - 0.5], [0, LEDGE - 0.5]]], { segs: 48 });
    shadow.push(xform(bore, { t: [at[0], at[1], 0] }));
    const s = screw(SCREW_BORE - 0.05, LEDGE - 0.5, LEDGE - 0.07, deg, at);
    polished.push(s.head); shadow.push(s.floor);
  });

  // the wall under the glass, down to the movement
  shadow.push(lathe([[[D.backGlassR, GLASS], [D.backGlassR, PLATE_Z]]], { segs: SEG }));

  // the engraved face: its own steel, grained round the ring, with the lettering sunk into it
  const face = gridGeo(5, SEG, (i, j, out) => {
    const r = RING_IN + (RING_OUT - RING_IN) * i / 4, a = TAU * j / SEG;
    out[0] = r * Math.cos(a); out[1] = r * Math.sin(a); out[2] = FACE;
  }, (i, j, out) => {
    const r = RING_IN + (RING_OUT - RING_IN) * i / 4, a = TAU * j / SEG;
    out[0] = 0.5 + r * Math.cos(a) / (2 * RING_HALF); out[1] = 0.5 + r * Math.sin(a) / (2 * RING_HALF);
  }, { closedJ: true });
  // tangents point outward, across the grain, which is the way a circular grain spreads its highlight
  const pos = face.attributes.position, tan = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const l = Math.hypot(pos.getX(i), pos.getY(i));
    tan[i * 4] = pos.getX(i) / l; tan[i * 4 + 1] = pos.getY(i) / l; tan[i * 4 + 3] = 1;
  }
  face.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  const tex = ringTextures(aniso);
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9cbce, metalness: 1, roughness: 0.3, anisotropy: 0.55,
    map: tex.map, bumpMap: tex.bump, bumpScale: 0.45,
  });

  group.add(mesh(join(polished), M.polished, 'back-polished'));
  group.add(mesh(join(satin), M.satin, 'back-satin'));
  group.add(mesh(join(shadow), M.rehaut, 'back-recesses'));
  group.add(mesh(face, faceMat, 'back-engraved-ring'));
  return group;
}

export async function buildBack({ M, F, renderer, frozen, report }) {
  void F; void renderer;
  await document.fonts.load('500 40px Jost');
  await document.fonts.load('600 40px Jost');
  if (!document.fonts.check('500 40px Jost')) report.warnings.push('back: Jost is not loaded, the engraving fell back to another face');
  const aniso = M.maxAniso;
  const group = new THREE.Group();
  group.name = 'back';

  group.add(steel(M, aniso));
  const movement = buildMovement({ M, aniso, frozen });
  group.add(movement.group);

  const glass = new THREE.CircleGeometry(D.backGlassR, 180);
  glass.translate(0, 0, GLASS);
  const pane = mesh(glass, M.crystal, 'back-glass');
  pane.renderOrder = 20;
  group.add(pane);

  let count = 0, moving = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  movement.group.traverse(o => { if (o.isMesh) moving += triangles(o.geometry); });
  report.back = { triangles: Math.round(count), movement: Math.round(moving) };

  // seen from behind, 3 o'clock is on the left: a half turn about the 12-6 axis puts the lettering right
  group.rotation.y = Math.PI;

  // the escapement runs off the clock and the rotor hangs toward the bottom of the screen; index.js hands over the
  // chronograph once the hands are built, and the column wheel and its levers then answer the pushers
  const tick = (date, dt, camera) => movement.tick(date, dt, camera, group);
  return { group, tick, follow: movement.follow, moving: movement.moving };
}
