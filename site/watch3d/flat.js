// The 3D watches' own dials for the flat dials (dials.js): a watch's model, seen square-on, baked into pictures a
// Canvas 2D can show. dials.js imports this only when a face with a watch is on show as a flat face, so the page pays
// for it only then; three.js, the kit and the watch's files are the same modules the 3D stage imports (the same
// addresses), so the browser fetches each once whichever of the two asks first.
//
// Why bake the model rather than reuse its drawing code: only the print of a watch's dial is drawn on a canvas (each
// dial.js's paint functions); the markers and their lume, the coronet, the rehaut, the sub-dial floors, the bezel and
// the hands are meshes, lit and shaded. Rendering the model is the only way to show them as the 3D watch shows them.
// Keeping a scene drawing every frame would cost a GPU frame loop for a flat picture, so the model is rendered a few
// times, once, and then let go to Canvas 2D:
//   base     everything but the hands and the glass, straight on, cut to the round of the case (lugs, crown and
//            bracelet fall outside it), at the canvas's own size in device pixels (rendered at twice that and
//            reduced, so fine print stays sharp)
//   sprites  each hand (each child of the watch's 'hands' group) rendered alone, cut to its own box
// Each frame the watch's own tick() poses the hands for the time (so a 24-hour hand, a stopped chronograph, a
// running small seconds all move as the 3D watch moves them; no picture is drawn by it), and each sprite is drawn
// turned and moved as its hand's transform has changed since it was baked. Seen straight on with an orthographic
// camera, a hand turning about the dial's axis is exactly a turn of its picture, so the hands land where the model's
// would. The light on a hand is the light it had where it was baked; the hands' shadows on the dial are left out.
// The pictures are baked again when the size changes or the day does (a date disc lives in the dial). The light
// drifts: see rig() below.
//
// The studio, lamps and tone mapping are the stage's (kit/stage.js, mount()), copied here because mount() keeps its
// scene to itself: keep the two the same. That is the stage's classic light (?light=classic): the flat dial and its
// stills do not use the display case the 3D watches now open in.
import * as THREE from './vendor/three.module.js';
import { makeEnvironment } from './kit/env.js';
import { makeMaterials } from './kit/materials.js';
import { bring } from './kit/load.js';

const SUPER = 2;            // render at this many pixels a device pixel, then reduce
const MAX_GL = 4096;        // and never more than this across
const LIGHTS = [-1, -0.5, 0, 0.5, 1];   // the turns of the lamps the dial is baked under, as fractions of SWING
const SWING = 9 * Math.PI / 180;        // the most the lamps turn either way about the line of sight
const GLASS = /crystal|lens|glass/i, NOT_GLASS = /seat|gasket/i;
const OFF_HEAD = /bracelet|clasp|strap|buckle|back/i;   // parts of the watch (children of its group) not seen on the flat dial
const OFF_PART = /^(bracelet|clasp|strap|buckle|back)$/i;   // the same one level down, by the whole name

/** An affine map of the XY plane from an object's world matrix (dropping z): [a, b, c, d, e, f] as Canvas takes it. */
const flat = m => { const e = m.elements; return [e[0], e[1], e[4], e[5], e[12], e[13]]; };
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const inv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
// A segment of a digital display is a child of 'hands' that stands still and comes and goes with the time. It says when in
// its userData.shown = { of, on }: on[v] is '1' for each value v of the clock's field `of` at which it shows (stills/still.js
// reads the same rule from stills/data.js). A hand without one always shows.
const FIELD = { second: d => d.getSeconds(), minute: d => d.getMinutes(), hour: d => d.getHours(), day: d => d.getDay(), date: d => d.getDate(), month: d => d.getMonth(), year: d => d.getFullYear() % 100 };
const showing = (o, d) => { const s = o.userData.shown; return !s || s.on[FIELD[s.of](d)] === '1'; };
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/**
 * Builds the watch `id` (its folder under watches/) for the flat dial, frozen (nothing moves by dt: the hands are
 * posed from the time alone, as the stage's shots are). Resolves to a face:
 *   bake(size, date): bool   render the pictures for a square canvas `size` device pixels across, covering the flat
 *                            dial's box (400 units, the case 396 across), the dial showing `date`; false if it could not
 *   more(): bool             bake the next of the lights turned for the drift (one a call, a few hundred ms each);
 *                            true while more are left. Until all are baked, draw() keeps the lamps still
 *   draw(ctx, date, still, scale, drift)  paint the base and the hands for `date` onto ctx (a canvas of that size
 *                            times scale, default 1); still: leave out the seconds hands, as the flat dials do with
 *                            reduced motion; drift (-1 to 1, default 0): how far the lamps are turned, of SWING;
 *                            false (nothing drawn) if it has no pictures, as after a failed bake
 *   key(date, still, drift): string  what draw() would show, to skip a frame that would not change
 *   size: number             the size baked last (0 before the first)
 *   pending: bool            some of the turned lights are still to bake (more() bakes them)
 *   snapshot(dates)          the last bake's pictures and the hands' poses at `dates` (for tools/flat-stills.mjs)
 *   dispose()                free the scene and the GL context
 * Rejects if the watch cannot be built or WebGL 2 is not there.
 */
export async function open(id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('flat: bad watch id');
  await document.fonts.load('600 40px Jost');   // the print is lettered on canvases in Jost (as the stage waits)
  const mod = await bring(`../watches/${id}/index.js`);

  const gl = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: 'default' });
  let scene = null, built = null, lamps = [];
  try {
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    scene.environment = makeEnvironment(renderer, 512);
    // The stage's three lamps (see mount() in kit/stage.js), and the watch's about.light over them.
    const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
    key.position.set(-70, 85, 100);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -75; sc.right = 75; sc.top = 75; sc.bottom = -75; sc.near = 20; sc.far = 320;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 2.2;
    key.target.position.set(0, -4, -22);
    const rim = new THREE.DirectionalLight(0xdde8ff, 0.9);
    rim.position.set(95, 20, 50);
    const back = new THREE.DirectionalLight(0xe8eeff, 1.1);
    back.position.set(-45, 45, -95);
    scene.add(key, key.target, rim, back);
    lamps = [key, rim, back];
    const a = mod.about && mod.about.light;
    for (const [k, l] of Object.entries({ key, rim, back })) {
      const mine = (a && a[k]) || {};
      l.intensity *= mine.strength ?? 1;
      if (mine.dir) {
        const reach = l.position.distanceTo(l.target.position);
        l.position.copy(l.target.position).addScaledVector(new THREE.Vector3(...mine.dir).normalize(), reach);
      }
    }
    renderer.toneMappingExposure = (a && a.exposure) ?? 1;
    scene.environmentIntensity = (a && a.environment) ?? 1;

    const M = makeMaterials(renderer);
    built = await mod.build({ M, renderer, frozen: true, report: { warnings: [] } });
    if (!built || !built.group || typeof built.tick !== 'function') throw new Error(`flat: ${id} built nothing`);
    scene.add(built.group);
    built.group.updateMatrixWorld(true);
  } catch (e) {
    try { renderer.dispose(); renderer.forceContextLoss(); } catch (_) { /* going anyway */ }
    throw e;
  }
  const group = built.group;
  const hands = group.getObjectByName('hands');
  const handList = hands ? hands.children.slice() : [];
  // The glass only adds reflections; on the flat dial it is left out, as the flat drawings have none.
  const glass = [];
  group.traverse(o => { if (o.isMesh && GLASS.test(o.name) && !NOT_GLASS.test(o.name)) glass.push(o); });
  for (const o of glass) o.visible = false;
  // Nor the bracelet or strap and its fastening, or the back: the flat dial is the head alone.
  // A watch sold in versions may keep its parts one level down, in the units it changes together (families/assemble.js).
  for (const c of group.children) {
    if (OFF_HEAD.test(c.name)) c.visible = false;
    else for (const o of c.children) if (OFF_PART.test(o.name)) o.visible = false;
  }

  // The case's radius: how far the head reaches at 9 o'clock (no crown or lug there), a hair over.
  let reach = 0;
  const v = new THREE.Vector3();
  group.traverseVisible(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (Math.abs(v.y) < 0.6 && -v.x > reach) reach = -v.x;
    }
  });
  // A head that is not round gives its outline, about.flat.outline: [[x, y], ...] in mm. The picture is scaled to it and cut to it.
  const outline = (mod.about && mod.about.flat && mod.about.flat.outline) || null;
  if (outline) reach = Math.max(...outline.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))));
  if (!(reach > 5 && reach < 40)) throw new Error(`flat: ${id}: could not find the case's edge (${reach})`);
  // The flat drawings' case is 396 of the box's 400 units across.
  const half = (reach + 0.05) * 200 / 198;
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 1, 1000);
  camera.position.set(0, 0, 400);
  camera.lookAt(0, 0, 0);

  const pose = date => { built.tick(date, 0, camera); group.updateMatrixWorld(true); };

  // Which hands are seconds hands: those that go a sixth of a turn in ten seconds.
  const angleOf = o => { const m = flat(o.matrixWorld); return Math.atan2(m[1], m[0]); };
  const t0 = new Date(2026, 0, 5, 10, 8, 0);
  pose(t0); const a0 = handList.map(angleOf);
  pose(new Date(t0.getTime() + 10000)); const a1 = handList.map(angleOf);
  const seconds = handList.map((o, i) => { if (o.userData.shown) return o.userData.shown.of === 'second'; const d = Math.abs(Math.atan2(Math.sin(a1[i] - a0[i]), Math.cos(a1[i] - a0[i]))); return d > 0.8 && d < 1.3; });

  let size = 0, k = 1, day = '', base = null, sprites = [], lights = [], lost = false, failed = 0, warm = false;
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  gl.addEventListener('webglcontextrestored', () => { lost = false; warm = false; });
  // millimetres (x right, y up) to the canvas's pixels
  const P = () => [k, 0, 0, -k, size / 2, size / 2];

  // The part (x, y, w, h) of the square picture, in the canvas's pixels, rendered `over` times finer and reduced to a
  // canvas of w x h. Only that part is rendered (the camera's view offset), so a hand costs its own box, not the dial.
  // If the browser gives a smaller drawing buffer than asked (it may when the GPU is short of memory; three would then
  // draw past the buffer's edge, a zoomed-in corner), the part is rendered at what it gave.
  function picture(over, x, y, w, h) {
    let f = over, W = Math.ceil(w * f), H = Math.ceil(h * f);
    renderer.setSize(W, H, false);
    const c = renderer.getContext(), gw = c.drawingBufferWidth, gh = c.drawingBufferHeight;
    if (gw < W || gh < H) { f *= Math.min(gw / W, gh / H); W = Math.floor(w * f); H = Math.floor(h * f); renderer.setSize(W, H, false); }
    camera.setViewOffset(size * f, size * f, x * f, y * f, W, H);
    renderer.render(scene, camera);
    camera.clearViewOffset();
    const out = canvas2d(w, h), o = out.getContext('2d');
    o.imageSmoothingQuality = 'high';
    o.drawImage(gl, 0, 0, W, H, 0, 0, w, h);
    return out;
  }

  // The lamps turn a little about the line of sight, slowly back and forth (drift), as if the watch were tilted in a
  // still room: the highlights on the bevels, hands and metal print creep along. A live render every frame would be a
  // GPU frame loop for a flat picture, so the dial is baked under a few turns of the lamps (LIGHTS, of SWING) and
  // draw() fades between the two nearest; the middle one (no turn) is baked first, the others later, one per more().
  const rigged = lamps.map(l => ({ l, at: l.position.clone().sub(l.target.position) }));
  const rig = turn => {
    const c = Math.cos(turn), n = Math.sin(turn);
    for (const { l, at } of rigged) l.position.set(at.x * c - at.y * n, at.x * n + at.y * c, at.z).add(l.target.position);
    scene.environmentRotation.set(0, 0, turn);
  };
  const MID = LIGHTS.indexOf(0);

  // A GPU short of memory can fail to take a texture (the print, a ring) and say so only through getError(); the
  // stage draws again every frame and recovers, but a bake is kept, so a bake that met an error is not used.
  const ctxGL = renderer.getContext();
  const clearErrors = () => { for (let i = 0; i < 16 && ctxGL.getError() !== ctxGL.NO_ERROR; i++); };
  let bakedAt = null, over = 1;
  // The base and each hand's picture under the lamps turned by LIGHTS[j], at the size and pose of the last bake().
  function shoot(j) {
    rig(LIGHTS[j] * SWING);
    pose(bakedAt);
    const shown = new Map();
    group.traverse(o => shown.set(o, o.visible));
    clearErrors();
    let out;
    try {
      // the base: no hands, no glass, cut to the case
      if (hands) hands.visible = false;
      const b = picture(over, 0, 0, size, size);
      const bx = b.getContext('2d');
      bx.globalCompositeOperation = 'destination-in';
      bx.beginPath();
      if (outline) { for (const [x, y] of outline) bx.lineTo(size / 2 + x * k, size / 2 - y * k); bx.closePath(); } else bx.arc(size / 2, size / 2, reach * k, 0, 2 * Math.PI);
      bx.fill();
      // each hand alone, in its box
      const pics = [];
      if (hands) {
        hands.visible = true;
        // all that stands beside the hands, at every level up to the watch: the dial may share a group with them
        for (let o = hands; o !== group; o = o.parent) for (const c of o.parent.children) c.visible = c === o;
        for (const s of sprites) {
          for (const o of handList) o.visible = o === s.hand;
          pics.push(picture(over, s.x, s.y, s.w, s.h));
        }
      }
      out = { base: b, pics };
    } finally {
      for (const [o, v] of shown) o.visible = v;
      rig(0);
      renderer.setSize(1, 1, false);   // the big buffer is not needed between bakes
    }
    const err = ctxGL.getError();
    if (err !== ctxGL.NO_ERROR) { failed = err; return null; }
    return out;
  }
  function bake(px, date) {
    if (lost || !(px > 0)) return false;
    clearErrors();
    // A first, throwaway frame: it compiles the shaders and uploads the textures, which a GPU may otherwise not have
    // done in time for the first picture (seen as a print or a case missing from one bake in a few).
    if (!warm) { pose(date); renderer.setSize(256, 256, false); renderer.render(scene, camera); ctxGL.finish(); warm = true; }
    size = Math.round(px); k = size / (2 * half);
    over = Math.min(SUPER, MAX_GL / size);
    bakedAt = new Date(date.getTime());
    day = date.toDateString();
    pose(date);
    // each hand's box (with a margin for its antialiased edge), lowest first, as they stack on the watch
    sprites = []; lights = [];
    const box = new THREE.Box3();
    for (const h of handList) {
      box.setFromObject(h);
      if (box.isEmpty()) continue;
      const x0 = Math.max(0, Math.floor(size / 2 + box.min.x * k) - 2), x1 = Math.min(size, Math.ceil(size / 2 + box.max.x * k) + 2);
      const y0 = Math.max(0, Math.floor(size / 2 - box.max.y * k) - 2), y1 = Math.min(size, Math.ceil(size / 2 - box.min.y * k) + 2);
      if (x1 <= x0 || y1 <= y0) continue;
      sprites.push({ hand: h, x: x0, y: y0, w: x1 - x0, h: y1 - y0, back: inv(flat(h.matrixWorld)), z: box.max.z, seconds: seconds[handList.indexOf(h)] });
    }
    sprites.sort((p, q) => p.z - q.z);
    const mid = shoot(MID);
    if (!mid) { base = null; sprites = []; size = 0; return false; }
    lights = LIGHTS.map((_, j) => (j === MID ? mid : null));
    base = mid.base;
    return true;
  }
  // Bakes the next of the turned lights; true while there are more to bake.
  function more() {
    if (lost || !base) return false;
    const j = lights.findIndex(x => !x);
    if (j < 0) return false;
    const got = shoot(j);
    if (!got) { lights = lights.map((x, i) => (i === MID ? x : x || false)); return false; }   // a GL error: no drift
    lights[j] = got;
    return lights.some(x => x === null);
  }
  // The turned lights to fade between for a drift (-1 to 1): [index, weight of the next], or null if not all baked.
  function blend(drift) {
    if (!drift || lights.some(x => !x)) return [MID, 0];
    const at = (drift + 1) / 2 * (LIGHTS.length - 1), i = Math.min(LIGHTS.length - 2, Math.floor(at));
    return [i, at - i];
  }

  function draw(ctx, date, still, scale = 1, drift = 0) {
    if (base && date.toDateString() !== day) bake(size, date);
    if (!base) return false;
    const [i, f] = blend(drift), A = lights[i], B = f > 0.002 ? lights[i + 1] : null;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.drawImage(A.base, 0, 0);
    if (B) { ctx.globalAlpha = f; ctx.drawImage(B.base, 0, 0); ctx.globalAlpha = 1; }
    pose(date);
    const p = P(), pi = inv(p), sp = mul([scale, 0, 0, scale, 0, 0], p);
    sprites.forEach((s, n) => {
      if ((still && s.seconds) || !showing(s.hand, date)) return;
      // canvas pixels -> mm -> (undo the baked pose) -> (the pose now) -> canvas pixels
      const m = mul(sp, mul(flat(s.hand.matrixWorld), mul(s.back, pi)));
      ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      ctx.drawImage(A.pics[n], s.x, s.y);
      if (B) { ctx.globalAlpha = f; ctx.drawImage(B.pics[n], s.x, s.y); ctx.globalAlpha = 1; }
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return true;
  }

  function key(date, still, drift = 0) {
    pose(date);
    const [i, f] = blend(drift);
    return sprites.map(s => (still && s.seconds) || !showing(s.hand, date) ? '' : angleOf(s.hand).toFixed(4) + ',' + flat(s.hand.matrixWorld)[4].toFixed(3)).join() + day + i + (f * 100 | 0);   // a hundred steps between two lights: a few redraws a second
  }

  // For tools/flat-stills.mjs: the last bake's pictures, each hand's matrix (in mm) as baked, and each hand's matrix at
  // each of `dates`, from which the tool works out how each hand turns with the time.
  function snapshot(dates) {
    const poses = dates.map(d => { pose(d); return sprites.map(s => flat(s.hand.matrixWorld)); });
    return { size, k, base, sprites: sprites.map((s, n) => ({ pic: lights[MID].pics[n], x: s.x, y: s.y, seconds: s.seconds, m0: inv(s.back), shown: s.hand.userData.shown })), poses };
  }

  function dispose() {
    try { if (built.dispose) built.dispose(); } catch (e) { /* the context goes anyway */ }
    const seen = new Set();
    const drop = x => { if (x && typeof x.dispose === 'function' && !seen.has(x)) { seen.add(x); x.dispose(); } };
    scene.traverse(o => {
      drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        for (const t of Object.values(m)) if (t && t.isTexture) drop(t);
        if (m.uniforms) for (const u of Object.values(m.uniforms)) for (const t of [].concat(u && u.value)) if (t && t.isTexture) drop(t);
        drop(m);
      }
      if (o.isLight && o.shadow) drop(o.shadow);
    });
    drop(scene.environment);
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    base = null; sprites = []; lights = [];
  }

  return { bake, more, draw, key, dispose, snapshot, get size() { return size; }, get pending() { return !!base && lights.some(x => x === null); }, get error() { return failed; } };
}
