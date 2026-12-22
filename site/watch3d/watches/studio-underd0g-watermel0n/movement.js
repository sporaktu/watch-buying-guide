// The Seagull ST-1901B behind the glass, hand-wound, column wheel, a copy of the Venus 175: every part that the photographs of the bare calibre
// show, as its own piece of metal. Drawn as you look at the back (12 up, the crown on the left, facing +Z); index.js turns the group.
// The shapes, the named points and the heights: movement-shapes.js. What never moves is merged by material; what moves is a group of its own.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge } from '../../kit/geo.js';
import { finishMaterial, plate, domed, gearOutline, crossings, jewel, screw, hairspring, beat } from '../../kit/finishes.js';
import { D } from './dims.js';
import * as S from './movement-shapes.js';

const { P, smooth, strip, disc } = S;
const H = (p) => D.moveK * p[2] - D.moveH0;
const DECK = -1, LOW = -2.6;                 // [E] the black bridges' face, and the main plate's inside the balance's well
const STRIPE = { width: 2.1, angle: -46 };   // [R] on the squared photograph at h 3.3: borders 3.1 mm apart upwards, falling to the right at 46 degrees
// [R] tip radii; [E] tooth counts, from the teeth's spacing on the photograph
const RUNNER = { r: 3.23, teeth: 180 }, DRIVE = { r: 3.24, teeth: 100 }, CLUTCH = { r: 2.62, teeth: 81 }, MINUTE = { r: 3.17, teeth: 30 };
const COLUMN = { teeth: 14, pillars: 7, phase: 26 };   // counted on the loose wheel (horology-student_IMG_5964)
const WHEELS = [-0.36, -0.18];               // [E] the three fine wheels run in one plane, under the hammer and the clutch lever
const STEP = TAU / COLUMN.teeth, EASE_S = 0.1;

/** Extra lines for a finish's shader, run after the kit's own. The least light keeps any face from going black, as finish.js does. */
function after(m, key, least, edit = null) {
  const kit = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    kit(s, r);
    if (edit) for (const [from, to] of edit) { if (!s.fragmentShader.includes(from)) console.warn('movement: the kit\'s stripes have changed'); s.fragmentShader = s.fragmentShader.replace(from, to); }
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), low = ${least.toFixed(3)} * smoothstep( 0.05, 0.1, envMapIntensity );
        outgoingLight *= pow( pow( light, 4.0 ) + pow( low, 4.0 ), 0.25 ) / light; }
      #endif
      #include <opaque_fragment>`);
  };
  const was = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${was} movement ${key}`;
  return m;
}
// This maker's cutter leaves plain lines about 0.18 mm apart that start along a band's lower edge and swing 45 degrees away from it by the upper one.
const CUT = [
  ['float sn = clamp( f * w / rho, -0.96, 0.96 ), cs', 'float sn = mix( 0.97, 0.7, f + 0.5 ), cs'],
  ['b * cs - a * sn, far', 'b * cs + a * sn, far'],
  ['vec2 across = a * cs + b * sn;', 'vec2 across = a * cs - b * sn;'],
  ['v - rho * cs +', 'v - w / 0.27 * cs +'],
  ['else g = finGrooves( along, w / 26.0, px );', 'else { float q = along / 0.25; g = vec2( sin( 6.2831853 * q ), cos( 6.2831853 * q ) ) * ( 1.0 - smoothstep( 0.25, 0.6, px / ( 0.25 * cs ) ) ); }'],
];

/** A bevel turned in at a sharp tip folds a few slivers over: turn those to face the way their normals do. */
function outward(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const d = (ay * bz - az * by) * (n[i] + n[i + 3] + n[i + 6]) + (az * bx - ax * bz) * (n[i + 1] + n[i + 4] + n[i + 7]) + (ax * by - ay * bx) * (n[i + 2] + n[i + 5] + n[i + 8]);
    if (d >= 0) continue;
    for (const a of [p, n]) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
    for (let k = 0, j = i / 3 * 2; k < 2; k++) { const t = u[j + 2 + k]; u[j + 2 + k] = u[j + 4 + k]; u[j + 4 + k] = t; }
  }
  return g;
}

/** A gear with round-topped teeth, as the two coarse wheels of the minute counter have. */
function roundGear(r, teeth, depth) {
  const out = [], p = TAU / teeth, at = (rad, a) => out.push([rad * Math.cos(a), rad * Math.sin(a)]);
  for (let i = 0; i < teeth; i++) for (const [d, a] of [[1, -0.3], [0.9, -0.2], [0.3, -0.17], [0.06, -0.1], [0, 0], [0.06, 0.1], [0.3, 0.17], [0.9, 0.2], [1, 0.3]]) at(r - depth * d, (i + a) * p);
  return out;
}

export function buildMovement({ F, frozen, report }) {
  const group = new THREE.Group(), body = new THREE.Group();
  body.scale.set(D.moveK, D.moveK, 1);       // the photographs' scale to the watch's: sizes in the plane only, heights are already the watch's
  group.add(body);
  const own = [], geos = [];
  const mat = (m, name) => { m.name = name; own.push(m); return m; };
  // NOT IN DIMS: the black of the bridges is lighter here than F.plate, which showed no grain and read as a hole; F.plate keeps the walls and the rim.
  const deckMat = mat(after(finishMaterial('brushed', { color: 0x424243, roughness: 0.46, anisotropy: 0.5, measures: [0.022, -14 * DEG, 0, 0], relief: 0.03, tone: 0.035, envMapIntensity: 1.2 }), 'deck', 0.03), 'movement black bridge');
  const spotMat = mat(after(finishMaterial('perlage', { color: 0x424243, roughness: 0.48, anisotropy: 0.5, measures: [1.5, 1.5, 0.12, 0.5], relief: 0.08, tone: 0.24, envMapIntensity: 1.2 }), 'spot', 0.03), 'movement black spotted plate');
  const stripeMat = mat(after(finishMaterial('stripes', { color: 0xf0f1f2, envMapIntensity: 1.3, roughness: 0.25, anisotropy: 0.5, centre: [-6, 9.3], measures: [STRIPE.width, STRIPE.angle * DEG, 0.05, 0.62], relief: 0.62, tone: 0.42, glare: 0.6 }), 'stripes', 0.12, CUT), 'movement striped steel');
  const grainMat = mat(after(finishMaterial('grain', { color: F.gilt.color, roughness: 0.27, anisotropy: 0.55, relief: 0.05, tone: 0.12, glare: 0.7 }), 'grain', 0.08), 'movement gilt wheel');
  const rayMat = mat(after(finishMaterial('sunburst', { color: 0xc4c6c8, roughness: 0.28, centre: S.RATCHET.at, measures: [420, 0, 0, 0], relief: 0.1, tone: 0.24 }), 'rays', 0.1), 'movement ratchet wheel');
  // NOT IN DIMS: the levers' flat faces: a fine grain, rougher than their polished edges, and bright, since on the photographs they stand nearly white over the black plate
  const faceMat = mat(after(finishMaterial('brushed', { color: 0xe4e5e6, envMapIntensity: 1.3, roughness: 0.33, anisotropy: 0.45, measures: [0.028, 62 * DEG, 0, 0], relief: 0.05, tone: 0.12, glare: 0.7 }), 'lever', 0.1), 'movement satin lever');
  const slotMat = mat(new THREE.MeshPhysicalMaterial({ color: F.blued.color.clone().multiplyScalar(0.35), metalness: 0.85, roughness: 0.42 }), 'movement screw slot');   // the slot's rough floor, darker than the blued head
  const mats = { slot: slotMat, deck: deckMat, spot: spotMat, black: F.plate, dark: F.dark, stripe: stripeMat, lever: faceMat, edge: F.leverEdge, gilt: F.gilt, grain: grainMat, ray: rayMat, blued: F.blued, jewel: F.jewel, post: F.post };

  // One basket of geometry for each group and material; pour() makes the meshes.
  const basket = () => {
    const by = {};
    return {
      add(key, ...list) {
        for (let g of list) {
          if (g.index) { const flat = g.toNonIndexed(); g.dispose(); g = flat; }
          if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
          for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
          (by[key] = by[key] || []).push(outward(g));
        }
        return this;
      },
      pour(into, name) {
        for (const [key, list] of Object.entries(by)) {
          const g = merge(list);
          if (!g) { report.warnings.push(`movement: ${name}, ${key} did not merge`); continue; }
          if (list.length > 1) for (const l of list) l.dispose();
          geos.push(g);
          const mesh = new THREE.Mesh(g, mats[key]);
          mesh.name = `${name}, ${key}`; mesh.castShadow = mesh.receiveShadow = true;
          into.add(mesh);
        }
        return into;
      },
    };
  };
  const still = basket();
  // a piece of steel: satin top, polished edge
  const steel = (to, outline, z0, z1, { holes = [], bevel = 0.07, steps = 7, top = 'lever', edge = 'edge', holeBevel = 0.04 } = {}) => {
    const g = plate(smooth(outline, { steps }), { holes, z0, z1, bevel, holeBevel });
    // hand-finished steel is never quite flat: a slight swell, so that a lever carries more than one tone
    if (top === 'lever') { g.top.computeBoundingSphere(); const b = g.top.boundingSphere; domed(g.top, [b.center.x, b.center.y], b.radius, 0.14); }
    to.add(top, g.top).add(edge, g.edge);
  };
  const lathe = (at, pts, segs = 28) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])).reverse(), segs); g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0); return g; };
  const pin = (at, r, z0, z1, segs = 20) => lathe(at, [[0, z1], [r * 0.7, z1 - r * 0.05], [r * 0.92, z1 - r * 0.2], [r, z1 - r * 0.45], [r, z0]], segs);
  const cup = (at, r, z, segs = 32) => { const g = new THREE.CircleGeometry(r, segs); g.translate(at[0], at[1], z); return g; };
  const ring = (at, r0, r1, z0, z1, segs = 48) => { const b = Math.min(0.05, (r1 - r0) / 3); return lathe(at, [[r0, z0], [r0, z1 - b], [r0 + b, z1], [r1 - b, z1], [r1, z1 - b], [r1, z0]], segs); };
  const rod = (a, b, r, z, thread) => {      // a screw lying in the plane, its thread as rings
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.12)), pts = [[0, 0]];
    for (let i = 0; i <= n; i++) { const y = l * i / n; pts.push([r, y]); if (thread && i < n) pts.push([r * 0.78, y + l / n / 2]); }
    pts.push([0, l]);
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 14);
    g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2); g.translate(a[0], a[1], z);
    return g;
  };
  const stone = (to, at, r, z, chaton = 0) => { const j = jewel(at, r, z, { chaton, segs: 32 }); to.add('jewel', j.stone).add('post', j.pivot); if (j.chaton) to.add('gilt', j.chaton); };
  const wheel = (to, at, outline, r, { z, rim, hub, spokes, spokeW, phase = 0, holes = null, flat = 'grain', edge = 'gilt' }) => {
    const g = plate(outline, { holes: holes || crossings(hub, r - rim, spokes, spokeW, { phase: phase * DEG, steps: 14 }), z0: z[0], z1: z[1], bevel: 0, holeBevel: 0.03 });
    for (const [k, q] of [[flat, g.top], [edge, g.edge]]) { q.translate(at[0], at[1], 0); to.add(k, q); }
  };
  const turning = (name, at) => { const g = new THREE.Group(); g.name = name; g.position.set(at[0], at[1], 0); body.add(g); return g; };
  const O = [0, 0];

  // --- the black plate and bridges
  still.add('black', lathe(O, [[0, LOW], [14.85, LOW], [14.85, -2.02], [15.55, -2.02], [15.64, -2.1], [15.64, -2.95], [15.5, -3.05], [15.5, -D.moveFace + 0.1], [15.4, -D.moveFace], [0, -D.moveFace]], 160));
  const deck = (outline, round, windows) => {
    const g = plate(outline, { holes: [...round.map(h => disc(h[0], h[1], 48)), ...windows], z0: LOW - 0.05, z1: DECK, bevel: 0.07, holeBevel: 0.06 });
    still.add('deck', g.top).add('black', g.edge);
    for (const [at, r, z] of round) still.add('black', cup(at, r + 0.1, z));
  };
  deck(smooth(S.DECK_A, { steps: 2 }), S.DECK_HOLES, S.RATCHET_WINDOWS.map(w => smooth(w, { steps: 4 })));
  deck(smooth(S.DECK_B, { steps: 3 }), S.DECK_B_HOLES, []);
  steel(still, S.FLOOR, LOW - 0.05, -2.2, { top: 'spot', edge: 'black', steps: 2 });
  steel(still, S.BLOCK, LOW, -1.45, { top: 'black', edge: 'black' });
  steel(still, S.FORK_BRIDGE, LOW, -2.24, { top: 'black', edge: 'black' });
  still.add('black', ring(P.columnScrew, 2.28, 2.52, -1.3, DECK + 0.03));
  // the threaded hole in the notch at the right
  still.add('black', ring([14.05, -4.95], 0.45, 0.72, LOW - 0.05, -2.3)).add('dark', cup([14.05, -4.95], 0.46, -2.5));

  // --- barrel's ratchet wheel, seen through the bridge, with the click's bar across it
  { const w = plate(roundGear(S.RATCHET.r, 54, 0.4), { z0: -1.6, z1: -1.3, bevel: 0 }); for (const [k, g] of [['ray', w.top], ['edge', w.edge]]) { g.translate(...S.RATCHET.at, 0); still.add(k, g); } }
  still.add('lever', plate(strip([[-6.1, -11.15], [-2, -8.9]], 0.36), { z0: -1.25, z1: -1.04, bevel: 0.04 }).top);

  // --- going train: the centre wheel over the balance's rim, the escape wheel's glimpse
  wheel(still, O, roundGear(5.4, 72, 0.32), 5.4, { z: [-1.3, -1.12], rim: 1, hub: 1.4, spokes: 4, spokeW: 0.6, phase: 12 });
  wheel(still, [5.3, 4.25], gearOutline(1.3, 15, 0.3, { club: true }), 1.3, { z: [-2.3, -2.2], rim: 0.5, hub: 0.3, spokes: 4, spokeW: 0.15, flat: 'lever', edge: 'edge' });
  {                                          // the escape wheel's shock spring, a small steel loop beside the fork
    const g = plate(strip(smooth([[7.05, 5.75], [7.2, 6.5], [7.38, 6.72], [7.58, 6.62], [7.6, 6.35], [7.42, 5.7]], { closed: false }), 0.13), { z0: -2.3, z1: -2.12, bevel: 0 });
    still.add('lever', g.top).add('edge', g.edge);
  }
  stone(still, P.forkJewel, 0.42, -2.1);
  stone(still, [5.45, -2.75], 0.5, -0.93);   // the train jewel under the clutch wheel

  // --- the minute counter's drive: steel wheel below, and the sliding wheel
  wheel(still, [-8.4, -0.1], roundGear(3.88, 38, 0.46), 3.88, { z: [-0.94, -0.8], rim: 1, hub: 2.2, spokes: 0, holes: [], flat: 'lever', edge: 'edge' });
  still.add('dark', ring([-8.4, -0.1], 2.98, 3.03, -0.82, -0.785, 64));
  wheel(still, P.slideWheel, roundGear(1.6, 20, 0.32), 1.6, { z: [-0.66, -0.46], rim: 0.55, hub: 0.45, spokes: 4, spokeW: 0.2, phase: 20 });

  // --- the levers, lowest first
  steel(still, S.UNDER_PLATE, DECK - 0.05, -0.76);
  steel(still, S.LOW_PLATE, DECK - 0.05, -0.8);
  steel(still, S.SETTING, DECK - 0.05, -0.86, { bevel: 0.05 });
  steel(still, S.WASHER, DECK - 0.05, -0.8);
  steel(still, S.PAWL_ARM, DECK - 0.05, -0.8, { bevel: 0.05 });
  steel(still, S.PAWL, -0.78, -0.56, { bevel: 0.05 });
  steel(still, S.BRAKE, -0.86, -0.6);
  steel(still, S.FINGER, -0.42, -0.2, { bevel: 0.05 });
  steel(still, S.FINGER_BAR, DECK - 0.05, -0.82, { bevel: 0.05 });
  steel(still, S.DETENT, -0.9, -0.62);
  steel(still, S.SPRING_A, -0.92, -0.58, { bevel: 0.05 });
  still.add('edge', ...Object.values(plate(strip(smooth([[-3, -10.22], [-2.5, -10.55], [-1.7, -11.2]], { closed: false }), 0.16), { z0: -0.8, z1: -0.62, bevel: 0 })));
  steel(still, S.BLOCK_LEVER, DECK - 0.02, -0.46, { bevel: 0.09 });
  steel(still, S.BLADE_B, -0.6, -0.02, { bevel: 0.07, holeBevel: 0 });
  steel(still, S.SPRING_R, -0.7, -0.08, { bevel: 0.06 });
  still.add('black', ...Object.values(plate(smooth(S.SPRING_R.filter((p, i) => i < 7 || i > 34)), { z0: DECK - 0.1, z1: -0.68, bevel: 0 })));
  still.add('black', ...Object.values(plate(smooth([[13.35, 5.4], [13.5, 2.9], [14.6, 2.7], [14.75, 4.4], [14.2, 5.9]]), { z0: DECK - 0.1, z1: -0.58, bevel: 0 })));
  steel(still, S.YOKE, DECK - 0.05, -0.4, { bevel: 0.06 });
  steel(still, S.YOKE_CAP, -0.42, 0.02, { bevel: 0.06 });
  still.add('edge', ...Object.values(plate(strip(smooth(S.WIRE, { closed: false }), 0.075), { z0: -0.5, z1: -0.38, bevel: 0 })));
  steel(still, S.OPERATING, -0.85, -0.22, { bevel: 0.2, steps: 6, holes: [disc(P.operatingHole, 0.6)], holeBevel: 0.06 });
  still.add('edge', ring(P.operatingScrew, 1.12, 1.3, -0.4, -0.17));
  still.add('dark', cup(P.operatingHole, 0.62, -0.7)).add('edge', pin(P.operatingHole, 0.42, -0.75, -0.34)).add('dark', cup(P.operatingHole, 0.12, -0.325, 14));
  still.add('dark', ring(P.operatingRivet, 0.36, 0.42, -0.3, -0.205)).add('post', pin(P.operatingRivet, 0.37, -0.3, H(P.operatingRivet) + 0.05));
  steel(still, S.SLIDE_LEVER, -0.14, 0.08, { bevel: 0.06 });
  still.add('gilt', ring(P.slideWheel, 0.17, 0.33, 0, 0.12, 28)).add('post', pin(P.slideWheel, 0.13, -0.5, 0.14, 14));
  still.add('edge', ring(P.slidePivot, 0.38, 0.56, 0, 0.2, 32)).add('dark', cup(P.slidePivot, 0.4, 0.09)).add('post', pin(P.slidePivot, 0.33, 0, 0.52));
  still.add('edge', ring([0.42, -4.2], 0.13, 0.24, 0, 0.12, 24)).add('post', pin([0.42, -4.2], 0.13, 0, 0.13, 14), pin([-1.95, -5.55], 0.25, -0.1, 0.34), pin([-9.5, -8.15], 0.27, -1, -0.55), pin([4.98, -10.98], 0.2, -0.8, -0.45), pin([-1.25, -7.35], 0.2, -0.7, -0.5));
  steel(still, S.HAMMER, -0.13, 0.12, { bevel: 0.07, holes: [disc(P.hammerPivot, 0.4)] });
  still.add('edge', ring(P.hammerPivot, 0.34, 0.52, -0.7, 0.18, 36)).add('dark', cup(P.hammerPivot, 0.36, -0.08), ring(P.hammerSmall, 0.3, 0.36, 0, 0.125, 28)).add('blued', pin(P.hammerSmall, 0.29, 0, 0.2));

  // --- the hearts under the striped bridge, that the hammer strikes
  // (its long lobe lies opposite to `turn`: at rest to the upper right on the runner, downwards on the counter, as photographed)
  const heart = (at, k, z0, z1, turn, key, edge) => {
    const g = plate(smooth(Array.from({ length: 28 }, (_, i) => { const a = TAU * i / 28, u = Math.abs(((a / Math.PI) + 1) % 2 - 1), r = k * (0.42 + 0.58 * u); return [r * Math.cos(a + turn), r * Math.sin(a + turn)]; }), { steps: 2 }), { z0, z1, bevel: 0.03 });
    return [[key, g.top.translate(at[0], at[1], 0)], [edge, g.edge.translate(at[0], at[1], 0)]];
  };

  // --- the balance, its spring, and the cock over them
  const balance = turning('balance', P.balanceJewel), bal = basket();
  bal.add('gilt', lathe(O, [[4.52, -1.95], [4.52, -1.5], [4.6, -1.42], [4.78, -1.42], [4.82, -1.46], [5.02, -1.46], [5.12, -1.54], [5.14, -1.95]], 120));
  // three arms, not two: one is at 3 degrees, one at 246 on the photograph, and the third lies under the cock
  for (const a of [4, 125, 246]) {
    const arm = [[0.3, 0.2], [2, 0.17], [3.2, 0.25], [4.1, 0.45], [4.6, 0.74]], g = plate([...arm.map(p => [p[0], -p[1]]), ...arm.slice().reverse()], { z0: -1.82, z1: -1.58, bevel: 0.03 });
    for (const [k, q] of [['grain', g.top], ['gilt', g.edge]]) bal.add(k, q.rotateZ(a * DEG));
  }
  bal.add('gilt', pin(O, 0.6, -1.85, -1.5)).add('post', ring(O, 0.1, 0.42, -1.5, -1.2)).add('edge', lathe(O, [[0, -2], [0.7, -2], [0.75, -2.05], [0.75, -2.2], [0, -2.2]]));
  bal.add('jewel', pin([0.5, 0], 0.09, -2.3, -1.98, 10));
  bal.pour(balance, 'balance');
  const spring = hairspring({ r0: 0.45, r1: 2.95, turns: 11, width: 0.035, height: 0.12, z: -1.4, segs: 96, color: 0xb9bdc6 });
  spring.position.set(P.balanceJewel[0], P.balanceJewel[1], 0); spring.rotation.z = -12 * DEG; spring.castShadow = false; spring.receiveShadow = true; spring.name = 'balance spring';
  body.add(spring); own.push(spring.material); geos.push(spring.geometry);

  const cockTop = -0.72, B = P.balanceJewel;
  steel(still, S.COCK, -1.24, cockTop, { top: 'stripe', bevel: 0.1, holes: [disc(P.cockScrew, 0.82)], holeBevel: 0.05 });
  steel(still, S.COCK_FOOT, LOW, -1.2, { top: 'edge', bevel: 0 });
  still.add('dark', cup(P.cockScrew, 0.86, -1));
  // the marks beside the index, sunk lines read off the photograph: a cross, a stroke, a dash and two small hooks
  for (const l of [[[-2.05, 12.15], [-1.55, 12.75]], [[-2.1, 12.6], [-1.5, 12.3]], [[-2.85, 10.8], [-2.55, 11.45]], [[-1.95, 11.75], [-1.2, 11.2]]]) still.add('edge', plate(strip(l.map(p => [p[0], p[1] - 0.05]), 0.1), { z0: cockTop - 0.05, z1: cockTop + 0.022, bevel: 0 }).top);
  still.add('edge', ring(B, 1.72, 2.12, -1.1, -0.42, 96), ring(B, 1.5, 1.64, -0.9, -0.47, 80));
  still.add('dark', cup(B, 1.75, -0.68, 48));
  steel(still, disc(B, 1.46, 40), -0.8, -0.5, { bevel: 0.05, steps: 1, holes: [disc(B, 0.74, 36)] });
  // the two notches of the setting, where the lyre spring hooks in
  for (const a of [-8, 172]) still.add('dark', plate(strip([[B[0] + 0.95 * Math.cos(a * DEG), B[1] + 0.95 * Math.sin(a * DEG)], [B[0] + 1.46 * Math.cos(a * DEG), B[1] + 1.46 * Math.sin(a * DEG)]], 0.62), { z0: -0.5, z1: -0.478, bevel: 0 }).top);
  still.add('gilt', ring(B, 0.6, 0.76, -0.8, -0.46, 36));
  still.add('jewel', lathe(B, [[0, -0.36], [0.3, -0.37], [0.5, -0.41], [0.62, -0.5], [0.62, -0.7]], 32));
  for (const s of [1, -1]) {
    const line = smooth([[-1.3, 0.22], [-0.82, 0.26], [-0.62, 0.52], [-0.2, 0.68], [0.1, 0.62], [0.4, 0.62], [0.66, 0.42], [0.82, 0.2], [1.25, 0.2]].map(([x, y]) => { const a = -8 * DEG; return [B[0] + x * Math.cos(a) - y * s * Math.sin(a), B[1] + x * Math.sin(a) + y * s * Math.cos(a)]; }), { closed: false });
    const g = plate(strip(line, 0.11), { z0: -0.42, z1: -0.33, bevel: 0 }); still.add('gilt', g.top, g.edge);
  }
  { const a = -8 * DEG, g = plate(strip([[0.78, 0], [1.3, 0]].map(([x]) => [B[0] + x * Math.cos(a), B[1] + x * Math.sin(a)]), 0.44), { z0: -0.44, z1: -0.34, bevel: 0.02 }); still.add('gilt', g.top, g.edge); }
  steel(still, S.INDEX_ARM, -0.69, -0.44, { bevel: 0.05 });
  steel(still, S.INDEX_TAIL, -0.8, -0.54, { bevel: 0.05 });
  steel(still, S.STUD_ARM, -0.92, -0.64, { bevel: 0.06 });
  still.add('post', pin([6.42, 10.75], 0.25, -1.4, -0.56), pin([7.6, 7.42], 0.2, -1.5, -0.46)).add('gilt', pin([6.95, 7.55], 0.1, -1.5, -0.47, 12), pin([7.16, 7.52], 0.1, -1.5, -0.47, 12)).add('dark', ring([6.42, 10.75], 0.25, 0.32, -0.7, -0.63, 28));
  { const g = plate(strip(smooth(S.SWAN, { closed: false, steps: 6 }), t => 0.36 - 0.12 * Math.max(0, t - 0.8) / 0.2), { z0: -0.68, z1: 0.02, bevel: 0.05 }); still.add('lever', g.top).add('edge', g.edge); }
  steel(still, S.SWAN_BLOCK, -0.8, 0.02, { bevel: 0.07 });
  still.add('edge', rod([1.95, 12.75], [0.85, 10.35], 0.17, -0.33, true), rod([2.12, 13.12], [1.75, 12.3], 0.25, -0.33, false));

  // --- the wheels that turn
  const rayed = (r, teeth, depth) => {       // plain pointed teeth, as all three have
    const out = [], p = TAU / teeth;
    for (let i = 0; i < teeth; i++) for (const [d, a] of [[depth, -0.44], [0, -0.09], [0, 0.09], [depth, 0.44]]) out.push([(r - d) * Math.cos((i + a) * p), (r - d) * Math.sin((i + a) * p)]);
    return out;
  };
  const runner = turning('chronograph runner', O), run = basket();
  { // five spokes; the space at the lower left is left solid with a round hole in it
    const inner = RUNNER.r - 0.13 - 0.36, holes = crossings(0.62, inner, 5, 0.26, { phase: 39 * DEG, steps: 14 }).filter((h, i) => i !== 2);
    wheel(run, O, rayed(RUNNER.r, RUNNER.teeth, 0.13), RUNNER.r, { z: WHEELS, holes: [...holes, disc([-1.36, -1.12], 0.66, 32)] });
    run.add('post', pin(O, 0.2, -1, 0.85, 16)).add('gilt', ring(O, 0.15, 0.5, -0.3, 0.1));
    for (const [k, g] of heart(O, 2.2, 0.16, 0.36, -152 * DEG, 'lever', 'edge')) run.add(k, g);
  }
  run.pour(runner, 'runner');
  const minute = turning('minute counter wheel', P.minuteJewel), min = basket();
  wheel(min, O, roundGear(MINUTE.r, MINUTE.teeth, 0.46), MINUTE.r, { z: [-0.66, -0.44], rim: 0.98, hub: 0.7, spokes: 5, spokeW: 0.36, phase: -3 });
  min.add('post', pin(O, 0.2, -1, 0.75, 16)).add('gilt', ring(O, 0.15, 0.55, -0.5, 0.2));
  for (const [k, g] of heart(O, 2.4, -0.38, -0.2, 80 * DEG, 'grain', 'gilt')) min.add(k, g);
  min.pour(minute, 'minute counter wheel');
  const drive = turning('driving wheel', P.driveArbor), dri = basket();
  wheel(dri, O, rayed(DRIVE.r, DRIVE.teeth, 0.26), DRIVE.r, { z: WHEELS, rim: 0.62, hub: 1.05, spokes: 5, spokeW: 0.34, phase: 40 });
  wheel(dri, O, roundGear(3.55, 80, 0.24), 3.55, { z: [-1.75, -1.6], rim: 0.75, hub: 0.9, spokes: 4, spokeW: 0.4, phase: 10 });   // the fourth wheel, on the same arbor below
  dri.add('gilt', ring(O, 0.16, 0.3, -0.3, 0.42, 28), ring(O, 0.2, 0.44, -0.3, 0.02, 32)).add('post', pin(O, 0.17, -2.4, 0.66, 18));
  dri.pour(drive, 'driving wheel');

  // The clutch lever swings about the driving wheel's arbor, which keeps its wheel in mesh with that one (its screw sits in a wider hole).
  const clutch = turning('clutch', P.driveArbor), cl = basket(), C = P.clutchJewel, at = [-P.driveArbor[0], -P.driveArbor[1]];
  const moved = (pts) => S.shift(pts, ...at), cAt = [C[0] + at[0], C[1] + at[1]];
  steel(cl, moved(S.CLUTCH_LEVER), -0.1, H(P.clutchJewel) - 0.06, { bevel: 0.08, holes: [disc(moved([P.clutchScrew])[0], 0.66), disc(cAt, 0.62)], holeBevel: 0.05 });
  steel(cl, moved(S.CLUTCH_BEAK), -0.62, -0.08, { bevel: 0 });
  stone(cl, cAt, 0.36, H(P.clutchJewel), 0.3);
  cl.add('post', pin(cAt, 0.14, -1, 0.2, 14));      // the clutch wheel's own staff: round, so it need not turn with it
  cl.pour(clutch, 'clutch lever');
  still.add('dark', cup(P.clutchScrew, 0.75, -0.12));
  const cWheel = new THREE.Group(), cw = basket(); cWheel.name = 'clutch wheel'; cWheel.position.set(cAt[0], cAt[1], 0); clutch.add(cWheel);
  wheel(cw, O, rayed(CLUTCH.r, CLUTCH.teeth, 0.26), CLUTCH.r, { z: WHEELS.map(z => z + 0.03), rim: 0.42, hub: 0.6, spokes: 5, spokeW: 0.24, phase: 6 });
  cw.pour(cWheel, 'clutch wheel');
  const reach = Math.hypot(C[0], C[1]), gap = reach - RUNNER.r - CLUTCH.r, arm = Math.hypot(...cAt);
  const swingIn = -(gap + 0.07) / arm;       // closes the gap and lets the teeth in by 0.07
  if (gap < 0.03 || gap > 0.25) report.warnings.push(`movement: the clutch stands ${gap.toFixed(2)} mm off the runner`);

  // --- the column wheel: a ratchet of 14 with seven three-sided pillars on it, points inward
  const column = turning('column wheel', P.columnScrew), col = basket();
  { const teeth = [], p = STEP;
    for (let i = 0; i < COLUMN.teeth; i++) { const a = COLUMN.phase * DEG + i * p; for (const [r, t] of [[1.86, 0], [2.28, 0.04], [2.24, 0.16], [2.04, 0.6]]) teeth.push([r * Math.cos(a + t * p), r * Math.sin(a + t * p)]); }
    const rat = plate(teeth, { z0: -1.18, z1: -0.92, bevel: 0 }); col.add('lever', rat.top).add('edge', rat.edge);
    col.add('lever', lathe(O, [[1.02, -0.36], [1.26, -0.36], [1.3, -0.4], [1.3, -0.68], [1.36, -0.72], [1.88, -0.72], [1.94, -0.78], [1.94, -1]], 84));
    for (let i = 0; i < COLUMN.pillars; i++) {
      const a = COLUMN.phase * DEG + i * TAU / COLUMN.pillars, q = [[1.24, 0], [1.95, -0.15], [1.99, 0], [1.95, 0.15]].map(([r, t]) => [r * Math.cos(a + t), r * Math.sin(a + t)]);
      const g = plate(q, { z0: -0.75, z1: -0.24, bevel: 0.025 }); col.add('lever', g.top).add('edge', g.edge);
    } }
  col.pour(column, 'column wheel');
  still.add('dark', cup(P.columnScrew, 1.1, -0.5));
  { const s = screw(P.columnScrew, 1.07, -0.6, H(P.columnScrew) + 0.05, 72, { slot: 0.13 }); still.add('blued', s.head).add('slot', s.slot); }

  // --- the striped bridge over it all
  const top = 0.99;                          // [R] under the glass, the two jewels a little proud of it
  steel(still, S.CHRONO_BRIDGE, 0.5, top, { top: 'stripe', bevel: 0.11, holes: [disc(P.runnerJewel, 0.8), disc(P.minuteJewel, 0.8), disc(P.chronoBridgeScrew, 0.84)], holeBevel: 0.05 });
  steel(still, S.CHRONO_FOOT, DECK - 0.05, 0.52, { top: 'edge', bevel: 0 });
  still.add('dark', cup(P.chronoBridgeScrew, 0.88, 0.6)).add('edge', ring(P.chronoBridgeScrew, 0.68, 0.76, 0.6, 0.85, 40));
  for (const p of [P.runnerJewel, P.minuteJewel]) { stone(still, p, 0.79, 1.09); still.add('dark', cup(p, 0.3, 0.72, 24)); }
  { const s = screw(P.chronoBridgeScrew, 0.64, 0.62, 1.03, -50); still.add('blued', s.head).add('slot', s.slot); }

  // --- screws and small rivets
  for (const [p, r, z0, deg, plain, z1] of S.SCREWS) { const s = screw(p, r, z0, z1 == null ? H(p) : z1, deg); still.add(plain ? 'post' : 'blued', s.head).add(plain ? 'post' : 'slot', s.slot); }
  still.add('edge', ring(P.yokeRivet, 0.13, 0.27, -0.05, 0.1, 24)).add('dark', cup(P.yokeRivet, 0.14, 0.04, 16));
  still.add('edge', ring(P.plateScrewA, 0.68, 0.78, -1.52, -1.3, 40), ring(P.cockScrew, 0.66, 0.74, -1.02, -0.8, 40));
  still.pour(body, 'movement');

  // --- motion. Front angles run clockwise; seen from behind the same turn is anticlockwise, so it is + here.
  let was = null;
  const ease = { col: { at: 0, from: 0, to: 0 }, arm: { at: 0, from: 0, to: 0 }, t: 1 };
  const put = () => { column.rotation.z = ease.col.at; clutch.rotation.z = ease.arm.at; };
  const setChrono = ({ running = false, seconds = 0, minutes = 0 }) => {
    runner.rotation.z = seconds * DEG; minute.rotation.z = minutes * DEG;
    if (running === was) return;
    const first = was === null; was = running;
    ease.col.from = ease.col.at; ease.arm.from = ease.arm.at;
    if (!first) ease.col.to -= STEP;
    ease.arm.to = running ? swingIn : 0; ease.t = 0;
    if (first || frozen) { ease.col.at = ease.col.to; ease.arm.at = ease.arm.to; ease.t = 1; put(); }
  };
  const tick = (date, dt) => {
    const b = beat(date, 3), turn = b.beats % (360 * CLUTCH.teeth);   // six beats a second, so a beat is one degree of the small seconds
    balance.rotation.z = b.swing * 230 * DEG; spring.userData.wind(b.swing * 230 * DEG);
    drive.rotation.z = turn * DEG; cWheel.rotation.z = -turn * DRIVE.teeth / CLUTCH.teeth * DEG;
    if (frozen || ease.t >= 1) return;
    ease.t = Math.min(1, ease.t + dt / EASE_S);
    const s = ease.t * ease.t * (3 - 2 * ease.t);
    for (const k of ['col', 'arm']) ease[k].at = ease[k].from + (ease[k].to - ease[k].from) * s;
    put();
  };
  return { group, tick, setChrono, dispose() { for (const m of own) m.dispose(); for (const g of geos) g.dispose(); } };
}
