// What stands on the case's 3 o'clock side: the crown on its bare tube and the two screw-down pushers. They are built once and stay for
// as long as the watch does, so a stopwatch that runs, a pusher held down and what the stage listens to outlive a change of
// version; between steel and gold only their metal changes (wear).
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, bevelPlate, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { D, flankX, pusherAxis } from './dims.js';
import { rose } from './emblem.js';

// Estimates by eye from the photographs; none is in dims.js.
const ROSE_RISE = 0.12;       // the crown's rose and rim stand this far above the end's field
const FLANGE_R = 1.95;        // the pusher tube's foot on the flank, under the collar
const THREAD_R = 1.5;         // the threaded neck that shows when a collar is unscrewed

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** A raised line along a closed outline: `w` wide, rising from z0 at its edges to z1 along its middle. Flat shaded. */
function ridge(outline, w, z0, z1) {
  let poly = outline.map(p => [p[0], p[1]]);
  if (polyArea(poly) < 0) poly.reverse();
  const mid = insetPoly(poly, w / 2), inn = insetPoly(poly, w), P = [], U = [];
  const quad = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) { P.push(v[0], v[1], v[2]); U.push(v[0], v[1]); } };
  for (let i = 0, n = poly.length; i < n; i++) {
    const j = (i + 1) % n;
    quad([poly[i][0], poly[i][1], z0], [poly[j][0], poly[j][1], z0], [mid[j][0], mid[j][1], z1], [mid[i][0], mid[i][1], z1]);
    quad([mid[i][0], mid[i][1], z1], [mid[j][0], mid[j][1], z1], [inn[j][0], inn[j][1], z0], [inn[i][0], inn[i][1], z0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** Crown: built along +Z from its inner face, then laid along +X. Its end carries the rose inside a raised rim. */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, depth = 0.24;
  const run = [[R - 0.45, 0], [R - 0.12, 0.1], [R, 0.35]];
  const zEnd = L - 0.8;
  for (let i = 1; i <= 12; i++) run.push([R, 0.35 + (zEnd - 0.35) * (i / 12)]);
  run.push([R - 0.07, L - 0.58], [R - 0.26, L - 0.34], [R - 0.52, L - 0.15]);
  const cut = (phi) => { const u = clamp01((Math.abs(Math.sin(n * phi / 2)) - 0.15) / 0.85); return u * u * (3 - 2 * u); };
  const fade = (z) => clamp01(Math.min((z - 0.06) / 0.3, (L - 0.42 - z) / 0.45));
  const fluted = lathe([run], {
    segs: n * 8,
    mod: (r, z, phi) => [r - depth * cut(phi) * fade(z), z],
    shade: (r, z, phi) => 1 - 0.6 * cut(phi) * fade(z),
  });
  const rimR = R - 0.82, fieldR = rimR - 0.14, fieldZ = L - ROSE_RISE;
  const plain = lathe([
    [[D.crownTubeR - 0.2, 0], [R - 0.45, 0]],
    [[D.crownTubeR, -(D.crownX0 - 19.4)], [D.crownTubeR, 0.05]],
    [[R - 0.52, L - 0.15], [R - 0.68, L - 0.05], [rimR, L]],
    [[rimR, L], [fieldR + 0.03, L]],
    [[fieldR + 0.03, L], [fieldR, L - 0.03], [fieldR, fieldZ - 0.01]],
  ], { segs: 120 });
  const field = lathe([[[fieldR + 0.01, fieldZ], [1.2, fieldZ], [0.2, fieldZ], [0, fieldZ]]], { segs: 96 });
  // The rose: each ring of the drawing at its own height (they overlap), a petal towards the dial. The drawing's +Y
  // is turned to the crown's -X, which is the watch's +Z once the crown is laid along +X.
  const drawn = rose(2 * fieldR - 0.5, 0, 0, 24), turn = (poly) => poly.map(([x, y]) => [-y, x]);
  const plates = [];
  // Petals are raised outlines, as the crown's relief is a line drawing; the leaves and the centre are solid.
  for (const p of drawn.petals) plates.push(ridge(turn(p), 0.13, fieldZ - 0.01, fieldZ + ROSE_RISE));
  for (const p of drawn.inner) plates.push(ridge(turn(p), 0.11, fieldZ - 0.01, fieldZ + ROSE_RISE * 0.9));
  for (const p of drawn.leaves) plates.push(bevelPlate(turn(p), fieldZ - 0.02, fieldZ + ROSE_RISE * 0.6, 0.04));
  plates.push(bevelPlate(turn(drawn.centre), fieldZ - 0.02, fieldZ + ROSE_RISE, 0.07));
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(fluted, M.polishedAO, 'crown flutes'), part(plain, M.polished, 'crown tube and rim'),
    part(field, M.satin, 'crown end'), part(merge(plates), M.polished, 'crown rose', { cast: false }));
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

/**
 * One pusher, built along +Z with z the distance from the watch's centre, then turned onto its axis. The tube's foot
 * and threaded neck are fixed to the case; the collar and the button ride on a slide that moves out as the collar
 * unscrews. `set` only moves and turns these.
 */
function pusher(M, side, geo) {
  const axis = pusherAxis(side);
  const object = new THREE.Group();
  object.name = side > 0 ? 'start pusher' : 'reset pusher';
  object.position.set(0, 0, D.pusherZ);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(axis.dir[0], axis.dir[1], 0));
  const slide = new THREE.Group();
  const collar = part(geo.collar, M.polishedAO, 'pusher collar');
  const button = part(geo.button, M.polished, 'pusher button');
  slide.add(collar, button);
  object.add(part(geo.neck, M.polished, 'pusher tube', { cast: false }), slide);
  const set = (press, screw) => {
    slide.position.z = screw * D.pusherUnscrew;
    collar.rotation.z = screw * 2 * TAU;
    button.position.z = -press * D.pusherTravel;
  };
  set(0, 0);
  return { object, set };
}

function pusherGeo() {
  const R0 = D.pusherR0, R1 = D.pusherR1, R2 = D.pusherR2, cR = D.collarR, bR = D.buttonR, n = D.collarFlutes;
  // Fixed: the tube's foot against the flank, and a neck with a fine thread that only shows once the collar is out.
  const thread = [];
  const tEnd = R0 + D.pusherUnscrew + 0.25;
  for (let z = R0 - 0.04, k = 0; z <= tEnd; z += 0.09, k++) thread.push([THREAD_R + (k % 2 ? 0.07 : 0), z]);
  const neck = lathe([
    [[FLANGE_R, 19.4], [FLANGE_R, R0 - 0.14], [FLANGE_R - 0.1, R0 - 0.04]],
    [[FLANGE_R - 0.1, R0 - 0.04], [THREAD_R, R0 - 0.04]],
    thread,
  ], { segs: 56 });
  // The collar: coarse flutes with broad lands, then a smooth ring chamfered down to the button.
  const fl0 = R0 + 0.06, fl1 = R0 + 1.42, ringR = cR - 0.2;
  const run = [[cR - 0.22, R0], [cR - 0.05, R0 + 0.1], [cR, R0 + 0.25]];
  for (let i = 1; i <= 8; i++) run.push([cR, R0 + 0.25 + 0.95 * (i / 8)]);
  run.push([cR - 0.04, R0 + 1.3], [cR - 0.14, R0 + 1.4], [ringR, R0 + 1.46]);
  const groove = (phi) => { const u = 1 - clamp01(Math.abs(Math.sin(n * phi / 2)) / 0.5); return u * u * (3 - 2 * u); };
  const fade = (z) => clamp01(Math.min((z - fl0) / 0.14, (fl1 - z) / 0.16));
  const fluted = lathe([run], {
    segs: n * 14,
    mod: (r, z, phi) => [r - 0.22 * groove(phi) * fade(z), z],
    shade: (r, z, phi) => 1 - 0.55 * groove(phi) * fade(z),
  });
  const smooth = lathe([
    [[THREAD_R - 0.1, R0], [cR - 0.22, R0]],
    [[ringR, R0 + 1.46], [ringR, R1 - 0.42], [ringR - 0.04, R1 - 0.3], [ringR - 0.2, R1 - 0.06], [ringR - 0.27, R1]],
    [[ringR - 0.27, R1], [bR - 0.05, R1]],
  ], { segs: 80 });
  white(smooth);
  // The button: a polished shank, a chamfer and a gently domed cap.
  const capR = bR - 0.3, capZ = R2 - 0.16, dome = [];
  for (let k = 0; k <= 10; k++) { const q = 1 - k / 10; dome.push([capR * q, capZ + (R2 - capZ) * (1 - q * q)]); }
  const button = lathe([
    [[bR, R0 + 0.9], [bR, R2 - 0.62], [bR - 0.03, R2 - 0.52]],
    [[bR - 0.03, R2 - 0.52], [capR + 0.03, capZ - 0.03], [capR, capZ]],
    dome,
  ], { segs: 72 });
  return { neck, collar: merge([fluted, smooth]), button };
}

/** Give a geometry a white vertex colour, so it can be merged with one that carries shading. */
function white(g) {
  const c = new Float32Array(g.attributes.position.count * 3).fill(1);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

export function buildCrown({ M, report }) {
  const group = new THREE.Group();
  group.name = 'crown and pushers';
  const geo = pusherGeo(), start = pusher(M, 1, geo), reset = pusher(M, -1, geo);
  group.add(crown(M), start.object, reset.object);

  // A collar must clear the flank where the lug's straight edge leaves the round, on its lug side.
  const ax = pusherAxis(1), px = ax.dir[0] * D.pusherR0 - ax.dir[1] * D.collarR, py = ax.dir[1] * D.pusherR0 + ax.dir[0] * D.collarR;
  const clears = +(px - flankX(py)).toFixed(3);
  if (!(clears >= 0.05)) report.warnings.push(`case: a pusher's collar is ${clears} mm from the flank on its lug side`);
  report.crown = { collarClearsFlank: clears };

  const worn = [];
  group.traverse((o) => { if (o.isMesh) worn.push([o, Object.keys(M).find((k) => M[k] === o.material)]); });
  /** Steel, or the gold of finish.js. The crown's tube is part of its plain turning, so it goes with it. */
  const wear = (gold) => { for (const [mesh, key] of worn) mesh.material = (gold || M)[key]; };
  return { group, pushers: { start, reset }, wear };
}
