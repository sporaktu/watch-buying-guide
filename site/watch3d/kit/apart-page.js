// The page's side of a watch taken apart (kit/apart.js): where the camera stands for each way of showing the parts, the slider that takes the
// watch apart and puts it together, the surface the parts lie on, and their names. Brought by kit/stage.js, setParts(), when one is asked for.
//
// openParts(stage) returns what the stage keeps while the parts are shown: { way, still, reach, farthest, views, report, set(way, instant),
// take(amount, instant), placed(name), step(dt), drawn(), box(), dispose() }.
import * as THREE from '../vendor/three.module.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
const FOV = 26, TAN = Math.tan(FOV * Math.PI / 360);
const OPENING = 2.8;                     // s, the watch coming apart by itself when it is first shown so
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
  const table = new THREE.Mesh(new THREE.CircleGeometry(520, 96), new THREE.MeshStandardMaterial({ color: SURFACE, roughness: 0.94, metalness: 0, transparent: true, alphaMap: fade(), envMapIntensity: 0.6 }));
  table.name = 'table'; table.position.z = -0.02; table.receiveShadow = true; table.renderOrder = -1; root.add(table);
  const lamp = key.shadow.camera, lampWas = { left: lamp.left, right: lamp.right, top: lamp.top, bottom: lamp.bottom, near: lamp.near, far: lamp.far };
  const buttonsWas = { ...controls.mouseButtons }, touchesWas = { ...controls.touches };

  // ---- what the page shows over the picture
  const ui = el('div', 'apart'), names = el('div', 'apart-names'), card = el('p', 'apart-card'), cardName = el('b'), cardNote = el('span'), bar = el('div', 'apart-bar'), slide = el('input', 'apart-slide'), all = el('button', 'apart-all', 'Names');
  names.setAttribute('aria-hidden', 'true'); card.setAttribute('aria-live', 'polite'); card.append(cardName, cardNote);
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
  const barFoot = () => (page.way === 'exploded' || page.way === 'table' ? (S.frame().h < 320 ? 46 : 60) : 0), lowest = () => Math.min(0.4, barFoot() / Math.max(1, S.frame().h));
  /** The shape of what is over the strip, for which the table is laid. */
  const shape = () => camera.aspect / (1 - lowest());
  /** From the watch as it always opens, whole, round to where its parts are best seen along their whole length. */
  function along(a) {
    const k = ease(clamp(a / 0.5)), d0 = V(...VIEWS.hero.dir).normalize(), d1 = (tall() ? V(0.62, -0.62, 0.34) : V(0.58, 0.66, 0.4)).normalize(), u1 = tall() ? V(0, 0, 1) : V(0, 1, 0);
    const d = d0.lerp(d1, k).normalize(), u = V(0, 1, 0).lerp(u1, k); u.addScaledVector(d, -u.dot(d)).normalize();
    return fitted(d.toArray(), u.toArray());
  }
  const LOOKS = {
    exploded: { front: [0, 0, 1], side: [1, 0.06, 0.03], back: [0.64, 0.5, -0.5], clasp: [0.12, -0.16, -1], bracelet: [0.5, -0.9, 0.33] },
    movement: { hero: [0.42, 0.34, -0.84], front: [0, 0, 1], side: [1, 0.06, -0.12], back: [0, 0, -1], clasp: [-0.5, -0.3, 0.8], bracelet: [0.5, -0.8, -0.4] },
    table: { hero: [0, -0.3, 0.95], front: [0, 0, 1], side: [0.7, -0.3, 0.65], back: [0, 0.5, 0.86], clasp: [-0.6, -0.4, 0.7], bracelet: [0.1, -0.8, 0.58] },
  };
  const looks = (name) => { const { dist, ...v } = page.way === 'exploded' && name === 'hero' ? along(state.amount) : fitted(LOOKS[page.way][name], page.way === 'exploded' && tall() && name === 'side' ? [0, 0, 1] : undefined); return { ...v, dist: dist / S.fit() }; };
  page.views = {}; for (const name of Object.keys(VIEWS)) Object.defineProperty(page.views, name, { enumerable: true, get: () => looks(name) });

  /** The camera goes with the slider: along its own path until the reader has moved it, and then only as far off as the parts need. */
  function goAlong(before) {
    const was = before && V(...before.target); S.stop();
    let v; if (follows) v = along(state.amount); else {
      const off = camera.position.clone().sub(controls.target), now = fitted(off.toArray(), camera.up.toArray()), k = now.dist / before.dist;
      if (off.length() < before.dist * 0.6) return;             // a close look at something: it stays where it is
      controls.target.sub(was).multiplyScalar(k).add(V(...now.target)); camera.position.copy(controls.target).addScaledVector(off, k); return;
    }
    S.upright(V(...v.up)); controls.target.set(...v.target); camera.position.copy(controls.target).addScaledVector(V(...v.dir), v.dist); home.target.copy(controls.target); home.dist = v.dist;
  }
  /** Apart by so much, now. */
  function put(a) {
    const before = follows || reader === false ? null : fitted(camera.position.clone().sub(controls.target).toArray(), camera.up.toArray());
    parts.setAmount(a); pose(); if (before || follows) goAlong(before);
    slide.value = Math.round(a * 1000); slide.setAttribute('aria-valuetext', a < 0.005 ? 'Together' : a > 0.995 ? 'Apart' : `${Math.round(a * 100)} percent apart`);
    S.moved();
  }

  // ------------------------------------------------------------------------------------- the names
  const pen = document.createElement('canvas').getContext('2d'), tags = new Map(), p = V(0, 0, 0);
  const numberOf = (item) => item.n || '', full = (item) => (item.n ? `${item.n} ${item.name}` : Cap(item.name));
  for (const item of parts.items) { const e = el('span'); names.append(e); tags.set(item, { e, long: 0, short: 0, was: '' }); }
  function measureNames() { const font = getComputedStyle(names); pen.font = `${font.fontWeight} ${LETTER}px ${font.fontFamily}`; for (const [item, t] of tags) { t.long = pen.measureText(full(item)).width; t.short = pen.measureText(numberOf(item) || Cap(item.name)).width; } }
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
        const [x, y] = onPage(item.note), [x1] = onPage(V(item.note.x + item.room / 2, item.note.y, item.note.z)), [x0] = onPage(V(item.note.x - item.room / 2, item.note.y, item.note.z)), room = x1 - x0, word = t.long + PAD < room ? full(item) : t.short < room + 4 ? numberOf(item) || Cap(item.name) : '';
        say(t, x, y, word && free(x, y, (word === full(item) ? t.long : t.short) + PAD, LETTER + 1) ? word : '');
      }
      return;
    }
    // along the stack: each at the edge of its part, as many as there is room for
    const seen = new Set(), up = V(0, 1, 0).applyQuaternion(camera.quaternion), right = V(1, 0, 0).applyQuaternion(camera.quaternion);
    for (const it of parts.pieces) {
      if (!it.shown || seen.has(it.item)) continue; seen.add(it.item);
      const t = tags.get(it.item), b = parts.boxOf(it), c = b.getCenter(V(0, 0, 0)), h = b.getSize(V(0, 0, 0)).multiplyScalar(0.5), rise = Math.abs(up.x) * h.x + Math.abs(up.y) * h.y + Math.abs(up.z) * h.z, wide = Math.abs(right.x) * h.x + Math.abs(right.y) * h.y + Math.abs(right.z) * h.z;
      const on = Math.max(h.x, h.y, h.z) > 28, side = tall(), [x, y] = onPage(on ? c : c.addScaledVector(side ? right : up, side ? wide : rise)), w = t.long + PAD, X = side && !on ? x + w / 2 + 6 : x, Y = side || on ? y : y - 9;      // a strap's name lies on it
      say(t, X, Y, free(X, Y, w, LETTER + 2) ? full(it.item) : '');
    }
    for (const [item, t] of tags) if (!seen.has(item)) say(t, 0, 0, '');
  }
  function tell(it) {
    if (!parts.mark(it)) return;
    if (!it) { card.hidden = true; return; }
    const { item } = it, n = item.pieces.length;
    cardName.textContent = Cap(item.name); cardNote.textContent = [item.n ? `${parts.maker} part ${item.n}` : '', n > 1 ? `${n} of them` : ''].filter(Boolean).join(', '); card.hidden = false;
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
  listen(slide, 'input', () => { run = 0; goal = slide.value / 1000; put(goal); S.hold(); S.redraw(); });
  for (const type of ['pointerdown', 'wheel', 'keydown', 'dblclick', 'touchstart']) listen(bar, type, (ev) => ev.stopPropagation(), { passive: true });
  listen(all, 'click', () => { listed = !listed; all.setAttribute('aria-pressed', listed); measureNames(); S.redraw(); });
  function look() { const it = under(...point); point = null; if (it === over) return; over = it; canvas.style.cursor = it ? 'pointer' : ''; tell(it || pinned); }

  // ------------------------------------------------------------------------------------- what the stage calls
  const report = () => ({ way: page.way, amount: +state.amount.toFixed(3), named: parts.named ? full(parts.named.item) : null, parts: parts.items.length, pieces: parts.pieces.length, names: listed });
  Object.defineProperty(page, 'report', { get: report, enumerable: true });      // not in the list below: Object.assign would read it once and keep that
  Object.assign(page, {
    /** Another way of showing them. */
    set(way, instant) {
      const first = page.way === null; page.way = way; page.still = way !== 'movement'; page.farthest = 520; pinned = over = null; tell(null); run = 0;
      frame = S.frame(); if (way === 'table') parts.lay(shape());
      table.visible = way === 'table';
      const r = way === 'table' ? 190 : 75, near = way === 'table' ? 5 : 20, far = way === 'table' ? 420 : 320; Object.assign(lamp, way === 'table' ? { left: -r, right: r, top: r, bottom: -r, near, far } : lampWas); lamp.updateProjectionMatrix();
      const flat = way === 'table'; controls.enablePan = flat; controls.screenSpacePanning = true; controls.minAzimuthAngle = flat ? -1.3 : -Infinity; controls.maxAzimuthAngle = flat ? 1.3 : Infinity;
      controls.mouseButtons = flat ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE } : buttonsWas; controls.touches = flat ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE } : touchesWas;
      bar.hidden = way === 'movement'; slide.hidden = way !== 'exploded'; ui.dataset.way = way; all.hidden = way === 'movement'; if (way === 'movement') listed = false; all.setAttribute('aria-pressed', listed); if (listed) measureNames();
      if (way === 'exploded') { goal = 1; if (instant) parts.setAmount(1); else if (first) { parts.setAmount(0); run = OPENING; } slide.value = state.amount * 1000; }
      // the views are of where the parts are going, and then they set out from where they are
      parts.setWay(way, instant); const f = state.flight; state.flight = null; pose();
      const size = V(0, 0, 0); new THREE.Box3().setFromPoints(parts.corners()).getSize(size); page.reach = Math.max(16, size.length() / 2);
      if (!(first && way === 'exploded' && !instant)) S.place(looks('hero'), instant, 'hero'); else { page.placed('hero'); }
      state.flight = f; pose(); S.moved();
    },
    /** Apart by so much (0 to 1): at once, or going there. */
    take(a, instant) { if (page.way !== 'exploded') return; goal = clamp(a); if (instant) { run = 0; put(goal); S.redraw(); } else run = Math.max(0.3, OPENING * Math.abs(goal - state.amount)); },
    /** The stage put the camera at a view of its own. */
    placed(name) { follows = page.way === 'exploded' && name === 'hero'; reader = !follows; },
    step(dt) {
      if (page.way === 'table') {      // the point looked at stays on the table, and over the parts
        const t = controls.target, d = p.copy(camera.position).sub(t), s = state.sized, x = clamp(t.x, -s.w / 2, s.w / 2), y = clamp(t.y, -s.h / 2, s.h / 2); camera.position.x += x - t.x; camera.position.y += y - t.y; t.x = x; t.y = y;
        if (d.z > 1e-3) { const k = -t.z / d.z; t.addScaledVector(d, k); }
      }
      if (run > 0 && !S.held()) {
        const left = goal - state.amount, k = Math.min(1, dt / run), a = Math.abs(left) < 1e-4 ? goal : state.amount + left * k; run = Math.max(0, run - dt); put(run ? a : goal);
      }
      if (point && !S.held()) look();
    },
    drawn() {
      const f = S.frame(); if (!frame || f.x !== frame.x || f.y !== frame.y || f.w !== frame.w || f.h !== frame.h || !ui.style.width) Object.assign(ui.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px`, height: `${f.h}px` }), ui.classList.toggle('low', f.h < 320);
      const other = frame && Math.abs(f.w / f.h - frame.w / frame.h) > 0.02; frame = f; if (other && page.way) page.sized();
      write();
    },
    /** Another shape of window: the table is laid again for it. */
    sized() { if (page.way === 'table' && Math.abs(shape() - state.sized.aspect) > 0.15) { parts.lay(shape()); pose(); } if (!reader || page.way === 'table') S.place(looks('hero'), true, 'hero'); S.moved(); },
    box() { pose(); return new THREE.Box3().setFromPoints(parts.corners().map((c) => c.applyMatrix4(root.matrixWorld))); },
    dispose() {
      if (disposed) return; disposed = true; for (const f of off) f(); ui.remove(); canvas.style.cursor = ''; parts.mark(null); if (page.way) { parts.setWay('exploded', true); parts.setAmount(0); pose(); }
      Object.assign(lamp, lampWas); lamp.updateProjectionMatrix(); controls.enablePan = false; controls.mouseButtons = buttonsWas; controls.touches = touchesWas; controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      table.removeFromParent(); table.geometry.dispose(); table.material.alphaMap.dispose(); table.material.dispose();
    },
  });
  return page;
}

/** Whole in the middle, nothing at the rim: how much of the surface is seen. */
function fade() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), w = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  w.addColorStop(0, '#fff'); w.addColorStop(0.45, '#fff'); w.addColorStop(0.97, '#000'); w.addColorStop(1, '#000'); g.fillStyle = w; g.fillRect(0, 0, n, n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
