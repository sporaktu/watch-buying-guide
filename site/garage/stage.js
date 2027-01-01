// The garage's stage: the truck on a floor in a studio, turning slowly from the start. Drag to turn, wheel or two fingers to come nearer.
// The studio goes with the eye: it is the truck that turns under the lamps, as on a turntable, and the light runs along its body as it does.
import { detail } from './detail.js';
import * as THREE from '../watch3d/vendor/three.module.js';
import { pickQuality, holdTo } from '../watch3d/kit/quality.js';
import { ROOM, makeRoom, makeGround, lookOf, toneCurve } from './studio.js';
import { makeShared, makeMaterials, onFlare } from './materials.js';
import { loadShade, LEVELS } from './baked.js';
import { shapeOf, stockOf } from './bronco-raptor/parts.js';
import { stanceOf } from './bronco-raptor/pose.js';
import { boxed, from } from './cuts.js';
import { within, OUTSIDE, sky } from './bronco-raptor/room.js';
import { cabinLook } from './bronco-raptor/cabin-look.js';
import { unofficialLine } from '../watch3d/kit/mark.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TURN_S = 70, REST_MS = 2600;
export const HOME = { az: 38, el: 7, dist: 8300, x: 1560, y: 440, z: 0, fov: 24 };

/** Low places to look from, near the running gear. */
export const STOPS = { front: { az: 6, el: -9, dist: 1500, x: 20, y: 60, z: 540, fov: 34 }, driver: { seat: [1500, 1130, 380], az: 180, el: 9, fov: 62 }, back: { seat: [2390, 1165, 0], az: 180, el: 9, fov: 64 }, rear: { az: 175, el: -8, dist: 1900, x: 2860, y: 80, z: 440, fov: 34 } };

/** The levels: which cut of the truck each shows (baked.js), and how its edges are smoothed. */
const LEVEL = { full: { ...LEVELS.full, cut: 'full', samples: 4 }, tablet: { ...LEVELS.full, cut: 'full', samples: 4, reach: 3000 }, light: { ...LEVELS.light, cut: 'light', samples: 4 }, lightest: { ...LEVELS.lightest, cut: 'lightest', samples: 0 } };

export async function mount(box, { build, colours, lightUrl, look = 'light', colour, slots = [], addons = [], extrasOf = [], makePart, still = false, extras = {}, onReady, onView } = {}) {
  const quality = pickQuality(), level = LEVEL[quality.id], H = { ready: false, errors: [], notes: [], quality: quality.id, look }, t0 = performance.now(); detail.k = level.detail;
  const canvas = document.createElement('canvas'); canvas.className = 'garage3d'; canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); box.append(canvas);
  const line = unofficialLine(); line.shown(true); box.append(line.el);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: level.samples > 0, alpha: true, powerPreference: 'default' });
  holdTo(renderer, quality);
  renderer.outputColorSpace = THREE.SRGBColorSpace; toneCurve(renderer); renderer.toneMappingExposure = lookOf(look).exposure; renderer.setClearColor(0, 0);
  renderer.debug.onShaderError = (gl, program, vs, fs) => { H.errors.push('shader: ' + ((gl.getShaderInfoLog(fs) || '') + (gl.getShaderInfoLog(vs) || '')).trim().slice(0, 400)); };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(HOME.fov, 1, 300, 60000), shade = await loadShade(lightUrl(level.cut));
  if (shade.failed) H.notes.push('no shade: ' + shade.failed);
  const shared = makeShared(shade), pick = (id) => colours.find(c => c.id === id) || colours[0]; let now = pick(colour), M = cabinLook(shared, makeMaterials(shared, now)), truck, room = makeRoom(renderer, quality.room, look);
  scene.environment = room.texture; shared.roomFill.value.set(...lookOf(look).fill);
  let ground = makeGround(look, shade); scene.add(ground);
  const how = { fine: level.fine, near: level.reach > 0, most: quality.texture, note: (s) => { H.notes.push(s); if (/failed/.test(s)) H.errors.push(s); } }; truck = build(M, how); scene.add(truck); how.gear = truck.userData.gear; how.shared = shared;
  const lands = [];                              // the grounds that have been made: they stand in the room, not on the truck
  const lit = () => { const odd = [truck, ...lands].flatMap(o => shade.onto(o)); if (odd.length) H.notes.push(`no baked light for ${odd.length}: ${odd.slice(0, 4).join(', ')}`); }; lit();
  H.built = performance.now() - t0;

  // the parts that can be swapped: made and lit when first asked for, then only shown or hidden
  const worn = Object.fromEntries(slots.map(s => [s.id, s.items[0].id])), bolted = new Set(), made = new Map(), places = new Set([...slots, ...slots.flatMap(s => s.items), ...addons].flatMap(s => s.stock || [])); let asked = 0;
  const show = () => {
    let drop = 0; const names = [], away = new Set(); for (const s of slots) { const item = s.items.find(i => i.id === worn[s.id]); if (s.trims) { M.trimmed(item.id); continue; } const shape = shapeOf(item), kept = s.items[0].id === shape; for (const i of s.items) { const g = made.get(`${s.id}-${i.id}`); if (g) g.visible = i.id === shape; } if (!kept) { for (const n of stockOf(s, item)) away.add(n); names.push(`${s.id}-${shape}`); made.get(`${s.id}-${shape}`)?.userData.finish?.(item.finish); } drop = Math.max(drop, item.drop || 0); }
    for (const a of addons) { const on = bolted.has(a.id), g = made.get('add-' + a.id); if (g) g.visible = on; if (on) { names.push('add-' + a.id); for (const n of a.stock || []) away.add(n); } }
    truck.traverse(o => { if (o.isGroup && places.has(o.name)) o.visible = !away.has(o.name); }); sky.doors = away.has('doors'); sky.top = away.has('top-front') && worn.top !== 'supertop'; sky.back = sky.top && away.has('top'); H.open = (sky.top ? 1 : 0) + (sky.doors ? 0.5 : 0);
    const land = made.get(`terrain-${worn.terrain}`)?.userData.scene || null, pose = stanceOf(worn, land); truck.userData.strike(pose, shared); H.pose = pose; H.land = land; H.rise = land ? pose.stance.y : 0; H.drop = land ? 0 : drop;
    shade.wear(names); lit(); ground.position.y = -H.drop; H.worn = { ...worn }; H.bolted = [...bolted]; dirty = true;
  };

  // the view
  const view = { ...HOME }, goal = { ...HOME }; let side = null, turning = !still, touched = -1e9, last = 0, dirty = true, more = 0, raf = 0, gone = false, hold = false;
  const wide = () => { const r = box.clientWidth / Math.max(1, box.clientHeight); return r < 1.55 ? clamp(1.55 / r, 1, goal.stop ? 1.7 : 3.4) : 1; };     // a narrow box stands further off, so the whole truck is in it
  const seat = new THREE.Vector3(), ahead = new THREE.Vector3(), lean = new THREE.Quaternion();
  /** From a seat: the head stays where it is and turns; it leans with the truck. */
  function sit() {
    const a = view.az * DEG, e = view.el * DEG, c = Math.cos(e), wide = camera.aspect; seat.fromArray(view.seat); ahead.set(Math.cos(a) * c, -Math.sin(e), -Math.sin(a) * c).add(seat).applyMatrix4(truck.matrixWorld); seat.applyMatrix4(truck.matrixWorld);
    camera.fov = Math.min(92, Math.max(view.fov, 2 * Math.atan(Math.tan(view.fov * 0.42 * DEG) / wide) / DEG)); camera.position.copy(seat); camera.up.set(0, 1, 0).applyQuaternion(lean.setFromRotationMatrix(truck.matrixWorld)); camera.lookAt(ahead); camera.up.set(0, 1, 0); camera.near = 25; camera.far = 16000; camera.updateProjectionMatrix();
  }
  function aim() {
    if (view.seat) return sit();
    const a = view.az * DEG, e = view.el * DEG, d = view.dist * wide(), c = Math.cos(e), mid = view.y + (H.rise || 0), x = view.x - Math.cos(a) * c * d, z = view.z + Math.sin(a) * c * d, y = Math.max(-395 - (H.drop || 0), (H.land ? H.land.high(x, z) : -1e4) + 90, mid + d * Math.sin(e));
    camera.fov = view.fov; camera.position.set(x, y, z); camera.lookAt(view.x, mid, view.z);
    camera.near = d < 2500 ? 60 : Math.max(60, d - 5200); camera.far = d + 9000; camera.updateProjectionMatrix();
  }
  function size() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.ratio, Math.sqrt(quality.pixels / (w * h)))); renderer.setSize(w, h, false); camera.aspect = w / h; dirty = true; if (H.ready) draw();      // a canvas is empty once its size has changed: draw before it is shown
  }
  /** Turns the studio so that its dark side is behind the eye. */
  function light() { const x = view.seat ? seat.x - ahead.x : camera.position.x - ROOM.mid[0], z = view.seat ? seat.z - ahead.z : camera.position.z - ROOM.mid[1], l = Math.hypot(x, z) || 1, s = x / l, c = z / l; shared.roomTurn.value.set(c, 0, -s, 0, 1, 0, s, 0, c); }
  const view3 = new THREE.Frustum(), both = new THREE.Matrix4(); view3.intersectsBall = view3.intersectsSphere;
  const eye = () => { if (H.cullOff) return; camera.updateMatrixWorld(); view3.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const k = Math.tan(HOME.fov / 2 * DEG) / Math.tan(camera.fov / 2 * DEG); truck.traverseVisible(o => o.userData.eye?.(camera.position, level.reach * k, view3, (level.reach || 2400) * k)); boxed(scene, both, within(from(truck, camera.position)) ? truck.children.filter(o => OUTSIDE.test(o.name)) : null); };      // a wider view shows things smaller, so they turn plain sooner
  // inside, the eye opens to the cabin's own light
  const draw = () => { aim(); light(); eye(); renderer.toneMappingExposure = lookOf(H.look).exposure * (view.seat ? [1.9, 1.5, 1.15, 1][(H.open || 0) * 2] : 1); renderer.render(scene, camera); };
  function tick(t) {
    raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (document.hidden || hold) return;
    if (turning && t - touched > REST_MS) { goal.az += dt * 360 / TURN_S; view.az += dt * 360 / TURN_S; dirty = true; }
    const k = 1 - Math.exp(-dt * 9); for (const n of ['az', 'el', 'dist', 'x', 'y', 'z', 'fov']) { const s = goal[n] - view[n]; if (Math.abs(s) > 1e-3 * (n === 'dist' ? 100 : 1)) { view[n] += s * k; dirty = true; } }
    // a frame can lose a part on some cards, so a few more are drawn once the truck stands still
    if (dirty) more = 4; if (dirty || more-- > 0) { dirty = false; draw(); H.frames = (H.frames || 0) + 1; onView && onView(view); }
  }
  // hands
  const down = new Map(); let gap = 0, jumps = 0;
  const lowest = () => (goal.stop ? -16 : -3.2), touch = () => { touched = performance.now(); };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); down.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; touch(); });
  canvas.addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId); if (!p) return; touch(); const dx = e.clientX - p[0], dy = e.clientY - p[1]; down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size === 1 && goal.seat) { const k = camera.fov / Math.max(1, box.clientHeight); goal.az += dx * k; goal.el = clamp(goal.el - dy * k, -70, 75); }
    else if (down.size === 1) { goal.az -= dx * 0.28; goal.el = clamp(goal.el + dy * 0.2, lowest(), 80); }
    else if (down.size === 2) { const [a, b] = [...down.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; }
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { down.delete(e.pointerId); gap = 0; touch(); });
  const zoom = (k) => { if (goal.seat) { goal.fov = clamp(goal.fov * k, 26, 78); return touch(); } goal.dist = clamp(goal.dist * k, goal.stop ? 1000 : 2600, 15000); touch(); };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0011)); }, { passive: false });
  canvas.addEventListener('keydown', (e) => { const s = { ArrowLeft: ['az', 6], ArrowRight: ['az', -6], ArrowUp: ['el', 4], ArrowDown: ['el', -4] }[e.key]; if (s) { goal[s[0]] += s[0] === 'el' && goal.seat ? -s[1] : s[1]; goal.el = goal.seat ? clamp(goal.el, -70, 75) : clamp(goal.el, lowest(), 80); touch(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(0.9); else if (e.key === '-') zoom(1.1); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); H.errors.push('graphics lost'); box.dispatchEvent(new CustomEvent('garage-lost')); });
  const ro = new ResizeObserver(size); ro.observe(box); size();

  Object.assign(H, {
    three: { renderer, scene, camera, THREE }, shared, materials: M, truck, canvas, view, goal,
    /** Stands the eye somewhere at once: { az, el, dist, x, y, z, fov }. az 0 is the front, 90 the driver's side. */
    setView(v) { goal.stop = 0; goal.seat = null; Object.assign(goal, v); Object.assign(view, goal); dirty = true; draw(); },
    /** Goes to one of the places to look from (STOPS), at its own pace. */
    goTo(name) { const v = STOPS[name] || HOME, jump = !!(v.seat || view.seat); Object.assign(goal, HOME, { seat: null }, v); goal.stop = v === HOME ? 0 : 1; view.az += 360 * Math.round((goal.az - view.az) / 360);
      // into the cabin and out of it the picture fades over: there is no way through the door
      if (jump) { const turn = ++jumps, go = () => { if (turn !== jumps || gone) return; Object.assign(view, goal); draw(); canvas.style.opacity = ''; }; canvas.style.opacity = 0; if (still) go(); else { hold = true; setTimeout(() => { hold = false; go(); }, 220); } }
      touched = performance.now() + (goal.stop ? 1e9 : 0); H.stop = goal.stop ? name : ''; box.classList.toggle('near', !!goal.stop); dirty = true; },
    /** A solved camera of a maker's picture: { eye, at, roll, f, h } with f in the picture's pixels and h its height; the picture's middle is the view's. */
    setCamera(c) { camera.fov = 2 * Math.atan(c.h / 2 / c.f) / DEG; camera.position.set(...c.eye); camera.up.set(0, 1, 0); camera.lookAt(...c.at); camera.rotateZ(c.roll || 0); camera.near = 2000; camera.far = 40000; camera.updateProjectionMatrix(); light(); renderer.render(scene, camera); },
    setColour(id) { now = pick(id); M.paint.userData.set(now); M.flare.userData.set(onFlare(now)); M.sideview.userData.set(now); H.colour = now.id; canvas.setAttribute('aria-label', `Ford Bronco Raptor in ${now.name}, in 3D`); dirty = true; },
    /** Black flares are Ford's option 90C, the side graphic its option 50D. */
    setFlares(black) { truck.traverse(o => { if (o.isMesh && /^flare/.test(o.name)) o.material = black ? M.lowgloss : M.flare; }); H.flares = black; dirty = true; },
    /** The amber running lights: ring, bar and grille lamps. */
    setLamps(on) { M.pipe.userData.lit(on); H.lamps = on; dirty = true; },
    /** Puts a part on: setPart('wheels', 'standard'). Asking again before the last one has come leaves the last one asked for. */
    async setPart(slot, id) {
      const s = slots.find(q => q.id === slot), item = s?.items.find(i => i.id === id); if (!item) return null; const name = `${slot}-${shapeOf(item)}`, extra = extrasOf.find(e => e.name === name), turn = ++asked; s.asked = turn;
      if (extra && !made.has(name)) { const [g, sad] = await Promise.all([makePart(M, extra, how), shade.add(name, lightUrl(level.cut, name))]); if (sad) H.notes.push(sad); if (!made.has(name)) { made.set(name, g); g.visible = false; if (g.userData.scene) { lands.push(g); scene.add(g); } else truck.add(g); } }
      if (gone || s.asked !== turn) return null; worn[slot] = id; const changed = []; for (const a of addons) if (a.needs && slot in a.needs && a.needs[slot] !== id && bolted.delete(a.id)) changed.push(a.id); show(); draw(); return changed;
    },
    /** Bolts an add-on on or takes it off: setAddon('winch', true). What cannot be on with it comes off, or goes back to Ford's own; returns what else changed. */
    async setAddon(id, on) {
      const a = addons.find(q => q.id === id), name = 'add-' + id; if (!a) return null; const turn = ++asked; a.asked = turn; const extra = extrasOf.find(e => e.name === name);
      if (on && !made.has(name)) { const [g, sad] = await Promise.all([makePart(M, extra, how), shade.add(name, lightUrl(level.cut, name))]); if (sad) H.notes.push(sad); if (!made.has(name)) { made.set(name, g); g.visible = false; truck.add(g); } }
      if (gone || a.asked !== turn) return null; const changed = [];
      if (on) { for (const o of a.off || []) if (bolted.delete(o)) changed.push(o); for (const [slot, v] of Object.entries(a.needs || {})) if (worn[slot] !== v) { worn[slot] = v; changed.push(slot); } bolted.add(id); } else bolted.delete(id);
      show(); draw(); return changed;
    },
    async setGraphic(on) { if (on && !side) { const { graphic, AREA } = await extras.graphic(); side = [graphic(Math.min(2048, quality.texture)), AREA]; } M.paint.userData.side(on ? side[0] : null, on ? side[1] : null); H.graphic = on; dirty = true; },
    setLook(name) { const r = makeRoom(renderer, quality.room, name); scene.environment = r.texture; shared.roomFill.value.set(...lookOf(name).fill); room.dispose(); room = r; scene.remove(ground); ground.geometry.dispose(); ground.material.dispose(); ground = makeGround(name, shade); ground.position.y = -(H.drop || 0); scene.add(ground); renderer.toneMappingExposure = lookOf(name).exposure; H.look = name; box.dataset.look = name; dirty = true; },
    turn(on) { turning = on; dirty = true; }, draw, aim,
    counts() { renderer.info.reset(); draw(); const i = renderer.info.render; return { triangles: i.triangles, calls: i.calls }; },
    unmount() { gone = true; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); canvas.remove(); line.el.remove(); },
  });
  H.setColour(now.id); box.dataset.look = look; if (slots.length) show();
  draw(); renderer.getContext().finish();
  if (!gone) raf = requestAnimationFrame((t) => { last = t; tick(t); });
  H.ready = !H.errors.length; H.shown = performance.now() - t0; onReady && onReady(H);
  return H;
}
