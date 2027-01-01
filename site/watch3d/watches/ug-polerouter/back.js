// The case back: a polished steel ring round a flat sapphire, facing -Z, screwed in by fifteen flats.
//
// Its plan is measured [P] on five frames of films of real watches (Time+Tide, Horas y Minutos; NOTES.md, "The case back"), solved together with the
// movement behind it: the glass to 15.7 from the middle, a rounded lip to 16.5, a broad polished slope out to an edge of fifteen straight sides, 18.4 to
// their middles and 18.8 to their corners, and below those flats a round flange that reaches 19.2 and lies on the case. It carries no lettering. The
// frames look almost straight down on it, so every height here is an estimate [E], held by the 9.5 mm of the whole watch.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { round, turned } from './bezel.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const BORE = D.backGlassR + 0.07;                                  // the gasket's width beside the glass
const LIP = { r0: 15.87, r1: 16.42, from: 200, to: 155 };          // [P] radii, [E] bow: a low round band, its crest at D.backZ
const SLOPE = { r: 16.5, z: D.backZ + 0.13, lean: 16 };            // [P] where it starts, [E] its height and its fall in degrees
const SIDES = 15, FLAT = 18.38, PHASE = 15.2;                      // [P] the flats: how many, how far from the middle, and where a corner stood on one watch (degrees from 3, as the back is seen)
const LEDGE_Z = -0.5;                                              // [E] the flange's face below the flats
// The rotor sweeps to 15.63 from the middle, behind the ring, with its face at D.moveZ0 (-1.2). So nothing here inside radius 16.25
// comes nearer to it than ROOM_Z; outside that radius the ring runs up into the case.
const ROOM_R = 16.25, ROOM_Z = -1.42;
const TUCK = 0.1;                 // how far it runs up into the case
const GLASS_Z = D.backZ + 0.06;   // the glass's outer face, a little sunk

/** The slope and the flats below it, side by side: rows across each side from the slope's start, over a small bevel, down to the flange. */
function flats(steps = 10) {
  const P = [], N = [], C = [], U = [], I = [], fall = Math.tan(SLOPE.lean * DEG), low = Math.sin(SLOPE.lean * DEG), high = -Math.cos(SLOPE.lean * DEG), BEVEL = 0.05;
  const zAt = (r) => SLOPE.z + (r - SLOPE.r) * fall;
  for (let k = 0; k < SIDES; k++) {
    const mid = (180 - PHASE - 180 / SIDES - k * 360 / SIDES) * DEG, n = [Math.cos(mid), Math.sin(mid)];       // the back is seen mirrored
    for (let j = 0; j <= steps; j++) {
      const a = mid + (j / steps - 0.5) * TAU / SIDES, c = Math.cos(a), s = Math.sin(a), reach = 1 / Math.cos(a - mid), edge = FLAT * reach, inner = (FLAT - BEVEL) * reach;
      const cone = [low * c, low * s, high], tilt = [n[0] * Math.SQRT1_2, n[1] * Math.SQRT1_2, -Math.SQRT1_2];
      for (const [r, z, v, grey] of [[SLOPE.r, SLOPE.z, cone, 0.72], [SLOPE.r + 0.12, zAt(SLOPE.r + 0.12), cone, 1], [inner, zAt(inner), cone, 1], [inner, zAt(inner), tilt, 1], [edge, zAt(inner) + BEVEL, tilt, 1],
        [edge, zAt(inner) + BEVEL, [...n, 0], 0.9], [edge, LEDGE_Z + 0.25, [...n, 0], 0.7], [edge, LEDGE_Z, [...n, 0], 0.35]]) { P.push(r * c, r * s, z); N.push(...v); C.push(grey, grey, grey); U.push(r * c, r * s); }
    }
    const at = (i, j) => (k * (steps + 1) + j) * 8 + i;
    for (let j = 0; j < steps; j++) for (const i of [0, 1, 3, 5, 6]) I.push(at(i, j), at(i + 1, j + 1), at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1));
  }
  return { P, N, C, U, I };
}
/** More faces in a turned part. */
function joined(g, { P, N, C, U, I }) {
  const n = g.getAttribute('position').count;
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute([...g.getAttribute(name).array, ...list], size));
  g.setIndex([...g.index.array, ...I.map((i) => i + n)]);
  return g;
}

/** The flange under the case's flanks, drawn in to their own foot: that foot (case.js) is an estimate and 0.36 mm narrower than the flange, which on the
 *  real watch does not reach past it. Between the lugs, where it is seen whole, the flange keeps its measured size. */
const CORNER = FLAT / Math.cos(Math.PI / SIDES) + 0.05, FOOT_R = 18.86;
function tucked(g) {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i)); if (r <= CORNER) continue;
    const t = Math.min(1, Math.max(0, (Math.atan2(Math.abs(p.getY(i)), Math.abs(p.getX(i))) / DEG - 38) / 5)), most = FOOT_R + (D.backRingR - FOOT_R) * t * t * (3 - 2 * t);
    const k = (CORNER + (r - CORNER) * (most - CORNER) / (D.backRingR - CORNER)) / r; p.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
  return g;
}

export function buildBack({ M, F, report = {} }) {
  const group = new THREE.Group();
  group.name = 'back';
  const add = (geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.castShadow = m.receiveShadow = !order; group.add(m); return m; };
  const bow = (LIP.r1 - LIP.r0) / (Math.sin(LIP.to * DEG) - Math.sin(LIP.from * DEG)), lipR = LIP.r0 - bow * Math.sin(LIP.from * DEG);
  const lip = Array.from({ length: 11 }, (_, i) => { const a = LIP.from + (LIP.to - LIP.from) * i / 10; return [lipR + bow * Math.sin(a * DEG), D.backZ + bow * (1 + Math.cos(a * DEG)), a, 1]; });
  const first = lip[0], last = lip[10];
  const ring = add(joined(turned([
    // inside, from the case down past the movement and through to the glass: in shadow
    [ROOM_R, TUCK, -90, 0.1], [ROOM_R, ROOM_Z, -90, 0.1], [ROOM_R, ROOM_Z, 0, 0.1], [BORE, ROOM_Z, 0, 0.1], [BORE, ROOM_Z, -90, 0.25], [BORE, GLASS_Z, -90, 0.45],
    // a narrow bevel, the lip, and a bevel down to the slope
    [BORE, GLASS_Z, 228, 0.8], [first[0], first[1], 228, 1], ...lip, [last[0], last[1], 133, 1], [SLOPE.r, SLOPE.z, 133, 0.6],
  ], 256), flats()), F.backAO, 'back ring');
  // the flange round the flats, open to the case above, and its upper face where it stands out between the lugs
  const R = D.backRingR, base = add(tucked(turned([[FLAT - 0.02, LEDGE_Z, 180, 0.55], [CORNER, LEDGE_Z, 180, 0.85], ...round([R, LEDGE_Z], 180, 90, 0.16, 6, 1), [R, TUCK, 90, 0.6], [R, TUCK, 0, 0.3], [R - 2.8, TUCK, 0, 0.2]], 256)), F.backAO, 'back ring flange');
  // Black: the gasket's line round the glass, and a sheet over the slit round the movement so that no light comes through it.
  add(turned([[D.backGlassR - 0.02, D.backZ + 0.12, 180], [BORE + 0.02, D.backZ + 0.12, 180]], 160), M.gasket, 'back gasket');
  add(turned([[D.moveR - 1, D.moveZ1 + 0.1, 180], [ROOM_R + 0.05, D.moveZ1 + 0.1, 180], [ROOM_R + 0.05, D.moveZ1 + 0.1, -90], [ROOM_R + 0.05, TUCK - 0.05, -90]], 96), M.dark, 'dark behind the movement');

  // The sapphire: both faces, each seen from behind the watch. The inner one is drawn from inside the glass, as the front's is.
  const G = D.backGlassR, inner = turned([[G, D.backGlassZ, 0], [7.45, D.backGlassZ, 0], [0, D.backGlassZ, 0]], 96);
  const outer = turned([[0, GLASS_Z, 180], [7.45, GLASS_Z, 180], ...round([G, GLASS_Z], 180, 90, 0.05, 3), [G, D.backGlassZ, 90]], 128);
  add(inner, F.glassInner, 'crystal back, inner face', 19);
  // The wrist is laid to the corners of the head, and this glass has none between its middle and its edge, so there it reads the works behind it.
  // These five places are where it found them before their heights were measured: [y, z]. They keep the bracelet where it lies on the arm.
  add(outer, F.glass, 'crystal back', 20).userData.inside = [[-9.54, -1.147], [-10.55, -1.145], [8.615, -0.979], [9.557, -1.103], [10.57, -1.1]].map(([y, z]) => [0, y, z]);

  const { min, max } = new THREE.Box3().setFromObject(group);
  report.back = { deepest: +min.z.toFixed(3), across: +(2 * new THREE.Box3().setFromObject(base).max.y).toFixed(3) };
  if (Math.abs(min.z - D.backZ) > 0.01 || Math.abs(max.y - D.backRingR) > 0.01) (report.warnings ||= []).push('back: it is not the size of dims.js');
  return { group };
}
