// The page's side of a watch taken apart (kit/apart.js): where the camera stands for each way of showing the parts, the slider that takes the
// watch apart and puts it together, the surface the parts lie on, and their names. Brought by kit/stage.js, setParts(), when one is asked for.
//
// openParts(stage) returns what the stage keeps while the parts are shown: { way, still, reach, farthest, views, report, lid, set(way, instant),
// take(amount, instant), placed(name), step(dt), drawn(), box(), dispose() }.
import * as THREE from '../vendor/three.module.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
const FOV = 26, TAN = Math.tan(FOV * Math.PI / 360);
const LIFTED = 0.05;                     // how far apart the watch is once its crystal does nothing to the light on the dial any more
const OPENING = 4.6;                     // s, the watch coming apart by itself when it is first shown so, and then its movement
const SLANT = [[0.58, 0.66, 0.4], [0.85, 0.42, -0.5]];      // where the camera stands for the one and for the other: on the dial's side, then on the bridges'
const TAP = 5, TAP_MS = 600;             // a tap is this still (px) and this short; anything more turns the watch
const PAD = 3, LETTER = 11;              // px, round a name and its size
const SURFACE = 0x34363a;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const Cap = (s) => s[0].toUpperCase() + s.slice(1);

function styles() {
  const href = new URL('../apart.css', import.meta.url).href; if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  const link = el('link'); link.rel = 'stylesheet'; link.href = href;
  return new Promise((done) => { link.onload = link.onerror = done; document.head.append(link); });
}

export async function openParts(S) {
  const { parts, container, canvas, camera, controls, home, key, scene, VIEWS } = S, { root, state } = parts;
  await styles();

  // ---- the surface under the parts on the table: plain and matt, and gone before its edge is seen
  const table = new THREE.Mesh(new THREE.CircleGeometry(520, 96), new THREE.MeshStandardMaterial({ color: SURFACE, roughness: 0.94, metalness: 0, transparent: true, alphaMap: rimless(), envMapIntensity: 0.6 }));
  table.name = 'table'; table.position.z = -0.02; table.receiveShadow = true; table.renderOrder = -1; root.add(table);
  const lamp = key.shadow.camera, lampWas = { left: lamp.left, right: lamp.right, top: lamp.top, bottom: lamp.bottom, near: lamp.near, far: lamp.far };
  const buttonsWas = { ...controls.mouseButtons }, touchesWas = { ...controls.touches };

  // ---- what the page shows over the picture
  const ui = el('div', 'apart'), names = el('div', 'apart-names'), card = el('p', 'apart-card'), cardName = el('b'), cardNote = el('span'), cardSure = el('span'), bar = el('div', 'apart-bar'), slide = el('input', 'apart-slide'), all = el('button', 'apart-all', 'Names');
  names.setAttribute('aria-hidden', 'true'); card.setAttribute('aria-live', 'polite'); card.append(cardName, cardNote, cardSure);
  Object.assign(slide, { type: 'range', min: 0, max: 1000, step: 1, value: 0 }); slide.setAttribute('aria-label', 'Take the watch apart');
  all.type = 'button'; all.setAttribute('aria-pressed', 'false');
  bar.append(slide, all); ui.append(names, card, bar); container.append(ui);

  const page = { way: null, still: false, reach: 16, farthest: 520 };
  const pose = () => parts.tick(S.clock(), 0, camera);
  const pressed = { at: null, id: null, when: 0 };
  let goal = 0, run = 0, follows = false, reader = false, listed = false, over = null, pinned = null, point = null, frame = null, disposed = false;

  // ------------------------------------------------------------------------------------- where the camera stands
  const tall = () => camera.aspect < 0.8;
  /** A view of what shows now: everything in the frame, clear of the slider. In the stage's own terms: its distance is multiplied by fit(). */
  function fitted(dir, up = [0, 1, 0], list = parts.corners()) {
    const low = lowest(), v = parts.fitTo(list, dir, up, camera.aspect / (1 - low), { fov: FOV, fill: 0.93 });
    v.dist /= 1 - low;                   // the part of the frame over the slider is filled, and its middle is higher than the frame's
    const d = V(...v.dir), r = V(...v.up).cross(d).normalize(), u = d.clone().cross(r), t = V(...v.target).addScaledVector(u, -low * TAN * v.dist);
    page.farthest = Math.max(page.farthest, 520, v.dist * 1.35);
    return { ...v, target: t.toArray() };
  }
  // The slider's strip at the foot of the frame, in px and as a part of its height. On a phone held upright with the browser's own bars showing, the frame is some 250 px high: a lower strip there.
  // The line at the picture's foot (kit/mark.js) may stand in the frame: the strip is then lifted until Names clears it.
  let lift = 0; const low = (f) => f.h < 320; function lifted(f) { const line = container.querySelector(':scope > .w3-unofficial'), b = line && line.getClientRects().length ? line.getBoundingClientRect().top - container.getBoundingClientRect().top : Infinity; lift = Math.max(0, Math.ceil(f.y + f.h - b - (low(f) ? 2 : 8))); ui.style.setProperty('--lift', `${lift}px`); }
  const barFoot = () => (page.way === 'exploded' || page.way === 'table' ? (low(S.frame()) ? 46 : 60) + lift : 0), lowest = () => Math.min(0.4, barFoot() / Math.max(1, S.frame().h));
  /** The shape of what is over the strip, for which the table is laid. */
  const shape = () => camera.aspect / (1 - lowest());
  const ofMovement = (it) => !!it.item.calibre || it.item.along === 'stem', mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  /** The corners of all there is when the watch is apart and its movement still whole. Nothing of it changes while the page is open. */
  let wide = null; const whole = () => { if (wide) return wide; const { amount, flight } = state; state.flight = null; parts.setAmount(parts.WATCH); pose(); wide = parts.corners(); parts.setAmount(amount); pose(); state.flight = flight; return wide; };
  /** A view of the parts as far apart as they are: of all of them while the watch comes apart, and then closer and closer to its movement, until that fills the frame. */
  function closer(dir, up) {
    const [, c] = parts.steps(state.amount); if (!c) return fitted(dir, up);
    const all = fitted(dir, up, whole()), near = fitted(dir, up, parts.corners(ofMovement)), k = ease(c);
    return { ...near, dist: all.dist * (near.dist / all.dist) ** k, target: mix(all.target, near.target, k) };
  }
  /** In how many lines the movement's parts stand, and how the camera is held, for them to be as large as they can be in a frame of this shape: the way up, for each of the two places it stands. */
  let held = null; function slants() {
    if (held && Math.abs(held.aspect - shape()) < 0.05) return held.list;
    const { amount, flight } = state; state.flight = null; parts.setAmount(1);
    const upFor = (dir, deg) => { const d = V(...dir).normalize(), u = V(0, 0, -1); return u.addScaledVector(d, -u.dot(d)).normalize().applyAxisAngle(d, (90 - deg) * Math.PI / 180); };
    let best = null; for (const n of [1, 2, 3]) {
      parts.fold(n, SLANT[1]); pose(); const far = parts.corners(ofMovement);
      for (let deg = 0; deg <= 90; deg += 5) { const dist = fitted(SLANT[1], upFor(SLANT[1], deg).toArray(), far).dist * (1 + 0.06 * n); if (!best || dist < best[0]) best = [dist, deg, n]; }
    }
    parts.fold(best[2], SLANT[1]); pose(); page.beyond = fitted(SLANT[1], undefined, parts.corners()).dist;
    parts.setAmount(amount); pose(); state.flight = flight;
    // and for the watch round its movement, turned no more than it must be from there
    const all = whole(); let first = null; for (let deg = 0; deg <= 90; deg += 5) { const dist = fitted(SLANT[0], upFor(SLANT[0], deg).toArray(), all).dist * (1 + 0.12 * Math.abs(deg - best[1]) / 90); if (!first || dist < first[0]) first = [dist, deg]; }
    held = { aspect: shape(), list: [first[1], best[1]].map((deg, i) => [V(...SLANT[i]).normalize(), upFor(SLANT[i], deg)]) }; return held.list;
  }
  /** From the watch as it always opens, whole, round to where its parts are best seen along their whole length, and on to the movement's own side. */
  function along(a) {
    const [w, c] = parts.steps(a), [[d1, u1], [d2, u2]] = slants(), k = ease(w), d = V(...VIEWS.hero.dir).normalize().lerp(d1, k).lerp(d2, ease(c)).normalize(), u = V(0, 1, 0).lerp(u1, k).lerp(u2, ease(c));
    u.addScaledVector(d, -u.dot(d)).normalize(); return closer(d.toArray(), u.toArray());
  }
  const LOOKS = {
    exploded: { front: [0, 0, 1], side: [1, 0.06, 0.03], back: [0.64, 0.5, -0.5], clasp: [0.12, -0.16, -1], bracelet: [0.5, -0.9, 0.33] },
    movement: { hero: [0.42, 0.34, -0.84], front: [0, 0, 1], side: [1, 0.06, -0.12], back: [0, 0, -1], clasp: [-0.5, -0.3, 0.8], bracelet: [0.5, -0.8, -0.4] },
    table: { hero: [0, -0.3, 0.95], front: [0, 0, 1], side: [0.7, -0.3, 0.65], back: [0, 0.5, 0.86], clasp: [-0.6, -0.4, 0.7], bracelet: [0.1, -0.8, 0.58] },
  };
  const looks = (name) => {
    const dir = LOOKS[page.way][name], { dist, ...v } = page.way === 'table' ? fitted(dir, undefined, parts.corners((it) => !it.item.beside)) : page.way !== 'exploded' ? fitted(dir) : name === 'hero' ? along(state.amount) : closer(dir, tall() && name === 'side' ? [0, 0, 1] : undefined);
    return { ...v, dist: dist / S.fit() };
  };
  page.views = {}; for (const name of Object.keys(VIEWS)) Object.defineProperty(page.views, name, { enumerable: true, get: () => looks(name) });

  /** The camera goes with the slider: along its own path until the reader has moved it, and then only as far off as the parts need. */
  function goAlong(before) {
    const was = before && V(...before.target); S.stop();
    let v; if (follows) v = along(state.amount); else {
      const off = camera.position.clone().sub(controls.target), now = closer(off.toArray(), camera.up.toArray()), k = now.dist / before.dist;
      if (off.length() < before.dist * 0.6) return;             // a close look at something: it stays where it is
      controls.target.sub(was).multiplyScalar(k).add(V(...now.target)); camera.position.copy(controls.target).addScaledVector(off, k); return;
    }
    S.upright(V(...v.up)); controls.target.set(...v.target); camera.position.copy(controls.target).addScaledVector(V(...v.dir), v.dist); home.target.copy(controls.target); home.dist = v.dist;
  }
  /** Apart by so much, now. */
  function put(a) {
    const before = follows || reader === false ? null : closer(camera.position.clone().sub(controls.target).toArray(), camera.up.toArray());
    parts.setAmount(a); pose(); if (before || follows) goAlong(before);
    slide.value = Math.round(a * 1000); { const [w, c] = parts.steps(a); slide.setAttribute('aria-valuetext', w < 0.01 ? 'Together' : c > 0.99 ? 'The watch and its movement apart' : c ? `The movement ${Math.round(c * 100)} percent apart` : `The watch ${Math.round(w * 100)} percent apart`); }
    S.moved();
  }

  /** What is left of the watch beyond the frame, once the camera is close to its movement, goes out softly at the frame's edges: the page has words there. by: 0 not at all, 1 wholly. */
  let faded = ''; function fade(by) {
    const f = frame, out = `rgba(0,0,0,${(1 - by).toFixed(2)})`, soft = Math.min(34, f.w * 0.035), px = (v) => `${Math.round(v)}px`;
    const along = (to, a, b) => `linear-gradient(${to},${out} ${px(a)},#000 ${px(a + soft)},#000 ${px(b - soft)},${out} ${px(b)})`;
    const mask = by ? `${along('to right', f.x, f.x + f.w)},${along('to bottom', f.y, f.y + f.h - barFoot())}` : ''; if (mask === faded) return; faded = mask;
    for (const k of ['maskImage', 'webkitMaskImage']) canvas.style[k] = mask; canvas.style.maskComposite = mask ? 'intersect' : ''; if (!('maskComposite' in canvas.style)) canvas.style.webkitMaskComposite = mask ? 'source-in' : '';
  }

  // ------------------------------------------------------------------------------------- the names
  const pen = document.createElement('canvas').getContext('2d'), tags = new Map(), p = V(0, 0, 0);
  /** On which side of a part the camera stands: above 0 before its face, below behind it. Only parts with a name of their own for the back are asked. */
  const face = V(0, 0, 0), to = V(0, 0, 0), seen = (item) => { const { node } = parts.pieces.find((it) => it.item === item); face.set(0, 0, 1).applyQuaternion(node.quaternion); parts.boxOf(parts.pieces.find((it) => it.item === item)).getCenter(to); return face.dot(p.copy(camera.position).sub(to)); };
  const numberOf = (item) => (item.word ? '' : item.n || ''), named = (item) => (item.behind && seen(item) < 0 ? item.behind : item.name), full = (item) => (numberOf(item) ? `${item.n} ${item.name}` : Cap(named(item)));
  /** The part's own number without the calibre's before it (3235-570: 570), for a place too narrow for both. */
  const tailOf = (item) => numberOf(item).replace(/^\d{4}-/, '');
  for (const item of parts.items) { const e = el('span'); names.append(e); tags.set(item, { e, long: 0, short: 0, tail: 0, was: '' }); }
  function measureNames() { const font = getComputedStyle(names); pen.font = `${font.fontWeight} ${LETTER}px ${font.fontFamily}`; for (const [item, t] of tags) { t.long = pen.measureText(full(item)).width; t.short = pen.measureText(numberOf(item) || Cap(item.name)).width; t.tail = pen.measureText(tailOf(item)).width; } }
  /** Where a point of the parts is in the frame, in px. */
  const onPage = (v) => { p.copy(v).applyMatrix4(root.matrixWorld).project(camera); return [(p.x + 1) / 2 * canvas.clientWidth - frame.x, (1 - p.y) / 2 * canvas.clientHeight - frame.y, p.z]; };
  const say = (t, x, y, text) => { const at = text ? `translate(${Math.round(x)}px,${Math.round(y)}px)` : ''; if (t.was === at + text) return; t.was = at + text; t.e.hidden = !text; if (text) { t.e.textContent = text; t.e.style.transform = `${at} translate(-50%,-50%)`; } };
  function write() {
    if (!listed || state.flight) { if (names.hidden) return; names.hidden = true; return; }
    if (names.hidden) { names.hidden = false; }
    const taken = [], free = (x, y, w, h) => { if (x - w / 2 < 2 || x + w / 2 > frame.w - 2 || y - h / 2 < 2 || y + h / 2 > frame.h - barFoot()) return false; for (const t of taken) if (Math.abs(t[0] - x) < (t[2] + w) / 2 && Math.abs(t[1] - y) < (t[3] + h) / 2) return false; taken.push([x, y, w, h]); return true; };
    if (page.way === 'table') {
      for (const [item, t] of tags) {
        if (!item.note) { say(t, 0, 0, ''); continue; }
        const [x, y] = onPage(item.note), [x1] = onPage(V(item.note.x + item.room / 2, item.note.y, item.note.z)), [x0] = onPage(V(item.note.x - item.room / 2, item.note.y, item.note.z)), room = x1 - x0, [word, wide] = t.long + PAD < room ? [full(item), t.long] : t.short < room + 4 ? [numberOf(item) || Cap(item.name), t.short] : t.tail && t.tail < room + 4 ? [tailOf(item), t.tail] : ['', 0];
        say(t, x, y, word && free(x, y, wide + PAD, LETTER + 1) ? word : '');
      }
      return;
    }
    // along the stack: each at the edge of its part, as many as there is room for
    const seen = new Set(), edge = V(0, 0, 0);
    for (const it of parts.pieces) {
      if (!it.shown || seen.has(it.item)) continue; seen.add(it.item);
      const t = tags.get(it.item), b = parts.boxOf(it), h = b.getSize(V(0, 0, 0)), on = Math.max(h.x, h.y, h.z) > 56, side = tall(), w = t.long + PAD; let [x, y] = onPage(b.getCenter(V(0, 0, 0)));      // a strap's name lies on it
      if (!on) { let top = null; for (const v of it.hull()) { const q = onPage(edge.copy(v).applyMatrix4(it.node.matrix)); if (!top || (side ? q[0] > top[0] : q[1] < top[1])) top = q; } if (side) x = top[0]; else { x = (x + top[0]) / 2; y = top[1]; } }
      const X = side && !on ? x + w / 2 + 6 : x, Y = side || on ? y : y - 9;
      say(t, X, Y, free(X, Y, w, LETTER + 2) ? full(it.item) : '');
    }
    for (const [item, t] of tags) if (!seen.has(item)) say(t, 0, 0, '');
  }
  function tell(it) {
    if (!parts.mark(it)) return;
    if (!it) { card.hidden = true; return; }
    const { item } = it, n = item.pieces.length;
    cardName.textContent = Cap(named(item)); cardNote.textContent = [numberOf(item) ? `${parts.maker} part ${item.n}` : '', n > 1 ? `${n} of them` : ''].filter(Boolean).join(', '); cardSure.textContent = item.sure || ''; card.hidden = false;
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  /** The part under a place on the picture, or null. */
  function under(x, y) { const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); const hit = parts.pick(ray); return hit && hit.it; }

  // ------------------------------------------------------------------------------------- the pointer
  const off = []; const listen = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
  listen(canvas, 'pointerdown', (ev) => { pressed.at = pressed.at ? 'many' : [ev.clientX, ev.clientY]; pressed.when = ev.timeStamp; point = null; }, { capture: true });
  listen(window, 'pointerup', (ev) => {
    const at = pressed.at; pressed.at = null; if (!Array.isArray(at) || ev.target !== canvas || ev.timeStamp - pressed.when > TAP_MS || Math.hypot(ev.clientX - at[0], ev.clientY - at[1]) > TAP) return;
    const it = under(ev.clientX, ev.clientY); pinned = it && !(pinned && pinned.item === it.item) ? it : null; over = null; tell(pinned); S.redraw();
  }, { capture: true });
  listen(window, 'pointercancel', () => { pressed.at = null; }, { capture: true });
  listen(canvas, 'pointermove', (ev) => { if (ev.pointerType === 'mouse' && !ev.buttons) { point = [ev.clientX, ev.clientY]; if (S.standing()) { look(); S.redraw(); } } });
  listen(canvas, 'pointerleave', () => { point = null; if (over) { over = null; tell(pinned); S.redraw(); } });
  const moved = () => { follows = false; reader = true; }; controls.addEventListener('start', moved); off.push(() => controls.removeEventListener('start', moved));
  listen(canvas, 'wheel', moved, { capture: true, passive: true });
  // On the table two fingers hold it as they would a sheet of paper: what is under them stays under them, whether they part, turn or slide.
  const fingers = new Map(), plane = new THREE.Plane(V(0, 0, 1), 0), P0 = V(0, 0, 0), P1 = V(0, 0, 0), rayAt = (x, y, out) => { const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, out); };
  const two = () => { const [a, b] = [...fingers.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, far: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), turn: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  listen(canvas, 'pointerdown', (ev) => { if (ev.pointerType === 'touch' && page.way === 'table') fingers.set(ev.pointerId, [ev.clientX, ev.clientY]); }, { capture: true });
  for (const type of ['pointerup', 'pointercancel']) listen(window, type, (ev) => fingers.delete(ev.pointerId), { capture: true });
  listen(window, 'pointermove', (ev) => {
    if (!fingers.has(ev.pointerId)) return; const was = fingers.size === 2 && two(); fingers.set(ev.pointerId, [ev.clientX, ev.clientY]); if (!was || page.way !== 'table') return;
    const now = two(), T = controls.target, C = camera.position; if (!rayAt(was.x, was.y, P0)) return;
    S.stop(); moved(); const d = C.distanceTo(T), k = clamp(d * was.far / now.far, controls.minDistance, page.farthest) / d, by = now.turn - was.turn;
    for (const p of [C, T]) p.sub(P0).multiplyScalar(k).applyAxisAngle(plane.normal, by).add(P0);
    S.upright(camera.up.clone().applyAxisAngle(plane.normal, by)); camera.lookAt(T);
    if (rayAt(now.x, now.y, P1)) { P0.sub(P1); C.add(P0); T.add(P0); }
    S.hold(); S.redraw();
  }, { capture: true });
  listen(slide, 'input', () => { run = 0; goal = slide.value / 1000; put(goal); S.hold(); S.redraw(); });
  for (const type of ['pointerdown', 'wheel', 'keydown', 'dblclick', 'touchstart']) listen(bar, type, (ev) => ev.stopPropagation(), { passive: true });
  listen(all, 'click', () => { listed = !listed; all.setAttribute('aria-pressed', listed); measureNames(); S.redraw(); });
  function look() { const it = under(...point); point = null; if (it === over) return; over = it; canvas.style.cursor = it ? 'pointer' : ''; tell(it || pinned); }

  // ------------------------------------------------------------------------------------- what the stage calls
  const report = () => ({ way: page.way, amount: +state.amount.toFixed(3), named: parts.named ? full(parts.named.item) : null, parts: parts.items.length, pieces: parts.pieces.length, names: listed });
  Object.defineProperty(page, 'report', { get: report, enumerable: true });      // not in the list below: Object.assign would read it once and keep that
  Object.defineProperty(page, 'lid', { get: () => (page.way === 'exploded' ? 1 - clamp(state.amount / LIFTED) : 0) });      // how far the crystal is still over the dial, for what it does to the light there (kit/dome.js)
  Object.assign(page, {
    /** Another way of showing them. */
    set(way, instant) {
      const first = page.way === null; page.way = way; page.still = way !== 'movement'; page.farthest = 520; pinned = over = null; tell(null); run = 0;
      frame = S.frame(); lifted(frame); if (way === 'table') parts.lay(shape());
      table.visible = way === 'table';
      const r = way === 'table' ? Math.max(...Object.values(state.sized.all).map(Math.abs)) + 12 : 75, near = way === 'table' ? 5 : 20, far = way === 'table' ? 420 : 320; Object.assign(lamp, way === 'table' ? { left: -r, right: r, top: r, bottom: -r, near, far } : lampWas); lamp.updateProjectionMatrix();
      const flat = way === 'table'; controls.enablePan = flat; controls.screenSpacePanning = true; controls.minAzimuthAngle = flat ? -1.3 : -Infinity; controls.maxAzimuthAngle = flat ? 1.3 : Infinity;
      controls.mouseButtons = flat ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE } : buttonsWas; controls.touches = flat ? { ONE: THREE.TOUCH.PAN, TWO: null } : touchesWas;
      bar.hidden = way === 'movement'; slide.hidden = way !== 'exploded'; ui.dataset.way = way; all.hidden = way === 'movement'; if (way === 'movement') listed = false; all.setAttribute('aria-pressed', listed); if (listed) measureNames();
      if (way === 'exploded') { goal = 1; if (instant) parts.setAmount(1); else if (first) { parts.setAmount(0); run = OPENING; } slide.value = state.amount * 1000; }
      // the views are of where the parts are going, and then they set out from where they are
      parts.setWay(way, instant); const f = state.flight; state.flight = null; pose();
      if (way === 'exploded') { slants(); page.farthest = Math.max(page.farthest, page.beyond * 1.1); } else if (way === 'table') fitted([0, 0, 1]);
      const size = V(0, 0, 0); new THREE.Box3().setFromPoints(parts.corners()).getSize(size); page.reach = Math.max(16, size.length() * (way === 'table' ? 1 : 0.5));
      if (!(first && way === 'exploded' && !instant)) S.place(looks('hero'), instant, 'hero'); else { page.placed('hero'); }
      state.flight = f; pose(); S.moved();
    },
    /** Apart by so much (0 to 1): at once, or going there. */
    take(a, instant) { if (page.way !== 'exploded') return; goal = clamp(a); if (instant) { run = 0; put(goal); S.redraw(); } else run = Math.max(0.3, OPENING * Math.abs(goal - state.amount)); },
    /** The stage put the camera at a view of its own. */
    placed(name) { follows = page.way === 'exploded' && name === 'hero'; reader = !follows; },
    step(dt) {
      if (page.way === 'table') {      // the point looked at stays on the table, and over the parts
        const t = controls.target, d = p.copy(camera.position).sub(t), s = state.sized.all, x = clamp(t.x, s.x0, s.x1), y = clamp(t.y, s.y0, s.y1); camera.position.x += x - t.x; camera.position.y += y - t.y; t.x = x; t.y = y;
        if (d.z > 1e-3) { const k = -t.z / d.z; t.addScaledVector(d, k); }
      }
      if (run > 0 && !S.held()) {
        const left = goal - state.amount, k = Math.min(1, dt / run), a = Math.abs(left) < 1e-4 ? goal : state.amount + left * k; run = Math.max(0, run - dt); put(run ? a : goal);
      }
      if (point && !S.held()) look();
    },
    drawn() {
      const edge = page.way === 'exploded' ? ease(clamp(parts.steps(state.amount)[1] * 3)) : 0;
      const f = S.frame(); if (!frame || f.x !== frame.x || f.y !== frame.y || f.w !== frame.w || f.h !== frame.h || !ui.style.width) Object.assign(ui.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px`, height: `${f.h}px` }), ui.classList.toggle('low', low(f)), lifted(f);
      const other = frame && Math.abs(f.w / f.h - frame.w / frame.h) > 0.02; frame = f; if (other && page.way) page.sized();
      fade(edge); write();
    },
    /** Another shape of window: the table is laid again for it. */
    sized() { if (page.way === 'table' && Math.abs(shape() - state.sized.aspect) > 0.15) { parts.lay(shape()); pose(); } if (!reader || page.way === 'table') S.place(looks('hero'), true, 'hero'); S.moved(); },
    box() { pose(); return new THREE.Box3().setFromPoints(parts.corners().map((c) => c.applyMatrix4(root.matrixWorld))); },
    dispose() {
      if (disposed) return; disposed = true; fade(0); for (const f of off) f(); ui.remove(); canvas.style.cursor = ''; parts.mark(null); if (page.way) { parts.setWay('exploded', true); parts.setAmount(0); pose(); }
      Object.assign(lamp, lampWas); lamp.updateProjectionMatrix(); controls.enablePan = false; controls.mouseButtons = buttonsWas; controls.touches = touchesWas; controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      table.removeFromParent(); table.geometry.dispose(); table.material.alphaMap.dispose(); table.material.dispose();
    },
  });
  return page;
}

/** Whole in the middle, nothing at the rim: how much of the surface is seen. */
function rimless() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), w = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  w.addColorStop(0, '#fff'); w.addColorStop(0.45, '#fff'); w.addColorStop(0.97, '#000'); w.addColorStop(1, '#000'); g.fillStyle = w; g.fillRect(0, 0, n, n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
