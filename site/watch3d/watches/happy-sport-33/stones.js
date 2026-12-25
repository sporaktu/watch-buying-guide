// The loose stones. Each is set in a little capsule of the version's metal: a bright rim with a grained edge, a smooth flank that
// slopes out and mirrors the dial, and under its widest edge a cone that runs down to a point, like a spinning top [P, Revolution; R, the maker's fronts], and lies free between the two sapphires: motion.js says where it slides and how it
// spins, gem.js how the cut stone looks. 278608-3012 has two hearts of mother-of-pearl among three diamonds, 275378-5011 three rubies among
// two diamonds.
//
// Down is worked out from the camera, because the stage turns the camera and never the watch. With the clock pinned the stones lie where
// that down takes them from their first places, the same in every picture; otherwise they run there.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, gridGeo, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeStones, checkStones, downFrom } from './motion.js';
import { buildGem, gemMaterial, gemHeights, checkGem } from './gem.js';

const TAU = 2 * Math.PI, GRAINS = 96, LEAN = 0.06;      // round the rim's edge; rad, how far a stone at rest leans over on its point

// Where they lie at first, seen from the front, read off the maker's pictures: [what, x, y, turn]. The solver lets them settle from here.
const row = (kinds) => kinds.map((kind, i) => { const a = -Math.PI / 2 + (i - 2) * 0.262, r = D.roomR - D.seatR - 0.02; return [kind, r * Math.cos(a), r * Math.sin(a), i * 1.3]; });
export const LAID = {
  diamonds: row(['diamond', 'diamond', 'diamond', 'diamond', 'diamond']),
  rubies: row(['diamond', 'ruby', 'ruby', 'diamond', 'ruby']),
  hearts: [['diamond', -8.256, -7.7, 0.4], ['shell', -3.562, -9.437, 0.255], ['diamond', -0.117, -11.289, 1.1], ['shell-pink', 3.363, -9.507, -0.269], ['diamond', 8.095, -7.869, 2]],       // as the solver left them, from the picture's places
};
const heartR = (a) => { const t = Math.abs(((a - Math.PI / 2) % TAU + 3 * Math.PI) % TAU - Math.PI) / (5 * Math.PI / 180), i = Math.min(35, Math.floor(t)); return D.heart[i] + (D.heart[i + 1] - D.heart[i]) * (t - i); };
/** A heart as joined rounds, for its knocks: [x, y, r], all inside its outline and touching it. */
const HEART = (() => {
  const out = [], fit = (x, y) => { let r = 9; for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, h = heartR(a); r = Math.min(r, Math.hypot(h * Math.cos(a) - x, h * Math.sin(a) - y)); } out.push([x, y, r + 0.005]); };
  for (const s of [-1, 1]) { fit(s * 1.55, 0.85); fit(s * 2.05, 0.95); fit(s * 1.2, 0); fit(s * 0.75, -0.9); fit(s * 0.35, -1.6); }
  fit(0, -2.05);
  return out;
})();
export const seatOf = ([kind, x, y, a]) => (kind.startsWith('shell') ? { x, y, a, parts: HEART } : { x, y, a, r: D.seatR, spin: Math.sin(7 * x) > 0 ? 1 : -1 });

/** Where the knocking and sliding of a version is checked: whole in node, which takes up to 2.4 s, and a short run of it on the page for report.warnings. */
export const checkVersion = (stones, full = true) => checkStones({ seats: LAID[stones].map(seatOf), room: D.roomR }, full);

function buildSeat() {
  const h = D.seatH, g = D.seatGirdle, R = D.seatR, r = D.seatRimR, s = D.stoneShowR;
  const grained = (rr, z, phi) => { const k = Math.max(0, 1 - Math.abs(rr - r) / 0.035); return [rr, z - 0.016 * k * (0.5 + 0.5 * Math.cos(GRAINS * phi))]; };
  return merge([
    lathe([[[0.1, 0], [0.24, 0.03], [R - 0.14, g - 0.22], [R - 0.05, g - 0.12], [R - 0.01, g - 0.06]]], { segs: 96 }),
    lathe([[[R - 0.01, g - 0.06], [R, g - 0.03], [R - 0.004, g]], [[R - 0.004, g], [r + 0.015, h - 0.03]]], { segs: 96 }),
    lathe([[[r + 0.015, h - 0.03], [r + 0.004, h - 0.008], [r - 0.014, h], [r - 0.034, h - 0.002]]], { segs: GRAINS * 6, mod: grained }),
    lathe([[[r - 0.034, h - 0.002], [s + 0.014, h - 0.006], [s, h - 0.02], [s, h - 0.12]]], { segs: 96 }),
    lathe([[[s, h - 0.12], [s - 0.02, h - 0.45], [0, 0.12]]], { segs: 48 }),       // the cup behind the stone
  ]);
}
/** A heart's setting: a flat polished rim round the shell, a straight side, and a floor. */
function buildHeart() {
  const h = D.seatH, n = 144, w = D.heartRim;
  const inner = Array.from({ length: n }, (_, i) => { // the rim's inner edge, square to the outline
    const a = i / n * TAU, e = 0.02, p = (t) => [heartR(t) * Math.cos(t), heartR(t) * Math.sin(t)], [x, y] = p(a), [x0, y0] = p(a - e), [x1, y1] = p(a + e), l = Math.hypot(x1 - x0, y1 - y0);
    return [-(y1 - y0) / l, (x1 - x0) / l, x, y];
  });
  // [how far in from the outline, height], from the foot in the middle, up the side, over the rim and down to the shell
  const line = [[1.6, 0], [0.5, 0.02], [0.12, 0.12], [0.03, 0.3], [0, 0.45], [0, h - 0.1], [0.02, h - 0.04], [0.06, h - 0.005], [0.1, h], [w - 0.05, h], [w - 0.01, h - 0.02], [w, h - 0.06], [w, h - 0.2]];
  const at = (i, j, out) => { const [d, z] = line[i], [nx, ny, x, y] = inner[j], k = i ? 1 : 0; out[0] = k ? x + nx * d : 0; out[1] = k ? y + ny * d : 0; out[2] = z; };
  return { rim: gridGeo(line.length, n, at, (i, j, out) => { out[0] = j / n; out[1] = i / line.length; }, { closedJ: true }), inner: inner.map(([nx, ny, x, y]) => [x + nx * (w + 0.02), y + ny * (w + 0.02)]) };
}
/** The shell in a heart: white, or dyed from blue at the point to pink at the lobes, with a glitter in it. */
function shellMap(pink) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), next = rng(pink ? 71 : 29), g = x.createLinearGradient(S * 0.4, S * 0.88, S * 0.55, S * 0.12);
  for (const [t, v] of pink ? [[0, '#3f7fc4'], [0.35, '#5a93d6'], [0.55, '#8a8fdc'], [0.75, '#bd7dd6'], [1, '#c77bcb']] : [[0, '#c9c9d2'], [0.5, '#d6d6df'], [1, '#dcdce6']]) g.addColorStop(t, v);
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { // the shell's growth: long soft folds
    const y = next() * S, w = 40 + 190 * next(); x.strokeStyle = next() < 0.5 ? 'rgba(255,255,255,0.07)' : pink ? 'rgba(20,40,120,0.07)' : 'rgba(90,90,110,0.06)'; x.lineWidth = 3 + 13 * next();
    x.beginPath(); const x0 = next() * S; x.moveTo(x0 - w, y); x.bezierCurveTo(x0 - w / 3, y - 26 * next(), x0 + w / 3, y + 26 * next(), x0 + w, y + 10 * next()); x.stroke();
  }
  if (pink) for (let i = 0; i < 9000; i++) { x.fillStyle = next() < 0.6 ? `rgba(255,205,255,${0.1 + 0.3 * next()})` : `rgba(60,40,140,${0.1 + 0.2 * next()})`; const r = 0.6 + 1.3 * next(); x.fillRect(next() * S, next() * S * 0.8, r, r); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** For tests of a real page, which can import this file too: where the stones of the watch built last are, and whether any overlap. */
export const live = { now: null };

function buildStones({ frozen = false, report, model, F, metals }) {
  const kind = model.stones, laid = LAID[kind], group = new THREE.Group(), trim = metals(model).trim;
  group.name = 'stones';
  const checked = checkVersion(kind, false);
  if (report) { report.warnings.push(...checked.bad.map((t) => `stones: ${t}`), ...checkGem().map((t) => `stones: ${t}`)); report.stones = checked; }

  const seat = buildSeat(), metal = F.overDial(F.copy(trim.polished)), cup = trim.polished.color, girdle = D.seatH + 0.04 - gemHeights().top * D.stoneR;
  const gems = {}, gem = (k) => (gems[k] = gems[k] || gemMaterial(F, k, { cup }));
  let heart = null;
  const items = laid.map(([what]) => {
    const spot = new THREE.Group(), body = new THREE.Group();     // spot: where it stands and leans; body: how far it has spun
    spot.add(body); group.add(spot);
    if (what.startsWith('shell')) {
      heart = heart || buildHeart();
      const face = new THREE.Shape(heart.inner.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ShapeGeometry(face), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7 + 0.5, uv.getY(i) / 7 + 0.5);
      const shell = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: shellMap(what === 'shell-pink'), roughness: 0.32, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.12, envMapIntensity: 0.8 }));
      shell.position.z = D.seatH - 0.1; shell.name = 'shell';
      body.add(new THREE.Mesh(heart.rim, metal), shell);
    } else {
      const stone = buildGem(D.stoneR, gem(what)); stone.position.z = girdle;
      body.add(new THREE.Mesh(seat, metal), stone);
    }
    return { spot, body, pivot: what.startsWith('shell') ? 0 : D.seatGirdle, round: !what.startsWith('shell') };
  });
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  const run = makeStones({ seats: laid.map(seatOf), room: D.roomR }), foot = D.floorTop + (D.glassUnder - D.floorTop - D.seatH) / 2;
  const place = (down) => {
    const flat = Math.hypot(down[0], down[1]) || 1;
    run.stones.forEach((p, i) => {
      const { spot, body, pivot, round } = items[i];
      // a top at rest leans over on its point, away from the upper side; whirling, it stands up
      const lean = round ? LEAN * Math.min(1, flat * 1.6) / (1 + 0.12 * Math.abs(p.w)) : 0, ax = down[1] / flat, ay = -down[0] / flat;
      spot.position.set(p.x, p.y, foot + pivot); spot.quaternion.setFromAxisAngle(axis.set(-ax, -ay, 0).normalize(), lean);
      body.position.z = -pivot; body.rotation.z = p.a;
    });
  };
  const axis = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(), back = new THREE.Vector3(), turn = new THREE.Matrix3(), FRONT = [0, -0.62, -0.785];
  let held = null;
  run.settle(FRONT); place(FRONT);

  function tick(_, dt, camera) {
    if (!camera) return;
    // the camera's axes in the watch's own; where the view has an up of its own (the arm, the hand), that is the real one
    turn.setFromMatrix4(group.matrixWorld).transpose();
    const e = camera.matrixWorld.elements, tall = Math.abs(camera.up.y) < 0.999;
    back.set(e[8], e[9], e[10]).normalize().applyMatrix3(turn).normalize();
    if (tall) up.copy(camera.up).normalize(); else up.set(e[4], e[5], e[6]).normalize();
    up.applyMatrix3(turn).normalize();
    const down = tall ? downFrom(null, null, up.toArray()) : downFrom(up.toArray(), back.toArray());
    if (!frozen) { run.step(down, Math.min(dt || 0, 0.1)); place(down); return; }
    if (held && held.every((v, i) => Math.abs(v - down[i]) < 1e-5)) return;
    held = down; run.settle(down); place(down);
  }
  live.now = () => ({ at: run.stones.map((p) => [p.x, p.y, p.a, p.w]), deepest: run.deepest() });
  return { group, tick };
}
export default { buildStones };
