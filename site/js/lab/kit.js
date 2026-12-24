// What every working model draws with. kit() is given the two halves of a model's plate, the dial's (stage) and the controls'
// (side), and returns the helpers with those two built in. A model is a module with one default function, (k, mode) => ({mode}):
// it draws itself, and mode(name), when it has one, changes it to another of its kinds (#lab-gmt-caller).
//
// Every angle is in degrees clockwise from 12 o'clock, as on a dial.
import { mod } from './logic.js';

const NS = 'http://www.w3.org/2000/svg';
export const f = n => Math.round(n * 100) / 100;
export const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
export const S = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
export const H = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
export const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };   // a readout is only announced when its words change
export const at = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [f(r * Math.cos(a)), f(r * Math.sin(a))]; };
export const tick = (g, deg, r0, r1, cls) => { const [x1, y1] = at(deg, r0), [x2, y2] = at(deg, r1); return S('line', { x1, y1, x2, y2, class: cls || 'l-t' }, g); };
export const num = (g, deg, r, text, cls) => { const [x, y] = at(deg, r); return S('text', { x, y, class: 'l-n' + (cls ? ' ' + cls : '') }, g, text); };
export const band = (g, r0, r1, cls) => S('path', { class: cls, 'fill-rule': 'evenodd', d: `M0 ${-r1}A${r1} ${r1} 0 1 1 0 ${r1}A${r1} ${r1} 0 1 1 0 ${-r1}ZM0 ${-r0}A${r0} ${r0} 0 1 0 0 ${r0}A${r0} ${r0} 0 1 0 0 ${-r0}Z` }, g);
export const hand = (g, back, len, cls) => S('line', { x1: 0, y1: back, x2: 0, y2: -len, class: cls }, g);
export const arrow = (g, deg, r, size, cls) => S('path', { d: `M0 ${-r}L${-size * .6} ${-(r - size)}L${size * .6} ${-(r - size)}Z`, transform: `rotate(${f(deg)})`, class: cls }, g);
export const turn = (el, deg) => el.setAttribute('transform', `rotate(${f(deg)})`);
export const clock = min => { const m = mod(Math.round(min), 1440), h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function kit(stage, side) {
  // A dial with buttons or a crown on its side needs room for them; one without fills the frame, which matters on a phone.
  const dial = (label, buttons) => { const r = buttons ? 236 : 212; return S('svg', { viewBox: `${-r} ${-r} ${2 * r} ${2 * r}`, class: 'lab-dial', role: 'img', 'aria-label': label }, stage); };
  const scene = (h, label) => S('svg', { viewBox: `0 0 472 ${h}`, class: 'lab-scene', role: 'img', 'aria-label': label }, stage);
  const para = (text, cls) => H('p', cls || '', side, text);
  const head = text => H('h3', '', side, text);
  const row = cls => H('div', 'lab-btns' + (cls ? ' ' + cls : ''), side);
  const button = (parent, text, fn) => { const b = H('button', '', parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const slider = (parent, text, max, step, fn) => { const l = H('label', 'lab-range', parent); H('span', '', l, text); const i = H('input', '', l); i.type = 'range'; i.min = 0; i.max = max; i.step = step; i.addEventListener('input', () => fn(+i.value)); return i; };
  const steps = list => { const ol = H('ol', 'lab-steps', side); list.forEach(t => H('li', '', ol, t)); return ol; };
  const say = (ol, list) => { while (ol.children.length > list.length) ol.lastChild.remove(); list.forEach((t, i) => put(ol.children[i] || H('li', '', ol), t)); };
  const readout = () => { const p = H('p', 'lab-out', side); p.setAttribute('aria-live', 'polite'); return p; };
  const note = (title, text) => { const d = H('details', 'lab-note', side); H('summary', '', d, title); H('p', '', d, text); return d; };
  // The kinds of a model, one pressed at a time. Returns the function that presses one.
  function kinds(list, label, onPick, parent) {
    const box = H('div', 'tabs lab-mode', parent || side); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label);
    const bs = list.map(([k, t]) => { const b = button(box, t, () => onPick(k)); b.dataset.k = k; return b; });
    return k => bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(k)));
  }
  // A button that carries on while it is held down, for turning a crown a long way.
  function held(parent, text, fn) {
    const b = button(parent, text, e => { if (!ran) fn(); ran = false; });
    let t = 0, ran = false;
    const stop = () => { clearTimeout(t); t = 0; };
    const again = () => { ran = true; fn(); t = setTimeout(again, 90); };
    b.addEventListener('pointerdown', e => { if (e.button) return; ran = false; stop(); t = setTimeout(again, 420); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, stop);
    b.addEventListener('pointerleave', () => { ran = false; });
    b.addEventListener('contextmenu', e => { if (t) e.preventDefault(); });   // a long press on a phone
    return b;
  }

  // Dragging turns a ring. Only the ring itself takes over touches, so the page still scrolls from anywhere else on the dial.
  function draggable(el, svg, onTurn, onEnd) {
    let last = null;
    const ang = e => { const b = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180 / Math.PI; };
    el.addEventListener('pointerdown', e => { if (e.button) return; last = ang(e); try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('held'); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (last == null) return; const a = ang(e); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; onTurn(d); });
    const up = () => { if (last == null) return; last = null; el.classList.remove('held'); if (onEnd) onEnd(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // a finger that lands on the ring turns it and doesn't scroll the page
  }

  // The crown, at 3 o'clock unless told otherwise. Clicking it pulls it out a step, or pushes it home from the last one;
  // dragging it up or down turns it, a click for every few pixels. The buttons beside the dial do the same from the keyboard.
  function crown(svg, { deg = 90, positions = 3, onPull, onTurn, small }) {
    const out = S('g', { transform: `rotate(${deg - 90})` }, svg), g = S('g', { class: 'l-crown' }, out);
    const w = small ? 16 : 20, h = small ? 26 : 36;
    S('rect', { x: 190, y: -5, width: 24, height: 10, class: 'l-case' }, g);
    S('rect', { x: 208, y: -h / 2, width: w, height: h, rx: 3, class: 'l-crownf' }, g);
    const grip = S('g', {}, g);
    // A finger needs more than the crown's own size.
    S('rect', { x: 188, y: -40, width: 48, height: 80, class: 'l-hit' }, g);
    let pos = 0, spin = 0, y0 = null, moved = 0, acc = 0;
    const paint = () => {
      g.setAttribute('transform', `translate(${pos * 5} 0)`); grip.textContent = '';
      for (let i = -3; i <= 3; i++) { const y = (i * 5 + mod(spin * 2, 5)) * (small ? .7 : 1); if (Math.abs(y) < h / 2 - 1) S('line', { x1: 210, x2: 206 + w, y1: y, y2: y, class: 'l-t' }, grip); }
    };
    const me = { get pos() { return pos; }, set(p) { pos = p; paint(); }, spin(n) { spin += n; paint(); } };
    g.addEventListener('pointerdown', e => { if (e.button) return; y0 = e.clientY; moved = acc = 0; try { g.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    g.addEventListener('pointermove', e => {
      if (y0 == null) return;
      const d = y0 - e.clientY; y0 = e.clientY; moved += Math.abs(d); acc += d;
      if (moved > 5) while (Math.abs(acc) >= 9) { const n = Math.sign(acc); acc -= 9 * n; me.spin(-n); onTurn(n); }
    });
    g.addEventListener('pointerup', () => { if (y0 == null) return; y0 = null; if (moved <= 5) onPull((pos + 1) % positions); });
    g.addEventListener('pointercancel', () => { y0 = null; });
    g.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    paint();
    return me;
  }
  // A pusher on the case that can be clicked.
  function pusher(svg, deg, fn) {
    const p = S('rect', { x: -11, y: -232, width: 22, height: 28, rx: 2, class: 'l-push', transform: `rotate(${deg})`, 'aria-hidden': 'true' }, svg);
    const dip = () => { p.classList.add('in'); setTimeout(() => p.classList.remove('in'), 160); };
    if (fn) p.addEventListener('click', fn);
    return { el: p, dip };
  }

  // A case, a face and the hour marks, with the two hands on top of whatever over() draws on the face.
  function watch(svg, { r = 200, skip = [], hours = 92, minutes = 142, over } = {}) {
    S('circle', { r: 208, class: 'l-case' }, svg); S('circle', { r, class: 'l-face' }, svg);
    const marks = S('g', {}, svg);
    for (let m = 0; m < 60; m++) if (m % 5) tick(marks, m * 6, r - 9, r - 2, 'l-t'); else if (!skip.includes(m / 5 || 12)) tick(marks, m * 6, r - (m % 15 ? 22 : 32), r - 2, 'l-t3');
    if (over) over(svg);
    const hr = hand(svg, 14, hours, 'l-hour'), mn = hand(svg, 16, minutes, 'l-min'), cap = S('circle', { r: 7, class: 'l-inkf' }, svg);
    return { marks, hr, mn, cap, time(min) { turn(mn, mod(min, 60) * 6); turn(hr, mod(min, 720) / 2); } };
  }

  // One animation loop for each model. It runs only while the model asks for frames (by having me.frame), its plate (the dial
  // or the buttons) is on the screen and the tab is in front.
  const me = { frame: null };
  let raf = 0, seen = true;
  function loop(now) { raf = 0; if (me.frame && seen && !document.hidden) { me.frame(now); kick(); } }
  function kick() { if (!raf && me.frame && seen && !document.hidden) raf = requestAnimationFrame(loop); }
  if (window.IntersectionObserver) new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; kick(); }).observe(stage.parentElement);
  document.addEventListener('visibilitychange', kick);
  // Something that takes a moment: step(0 to 1) on each frame and end() after the last. Starting another one finishes this first.
  let finish = null;
  function glide(ms, step, end) {
    if (finish) finish();
    finish = () => { finish = null; me.frame = null; step(1); if (end) end(); };
    if (still || !ms) return finish();
    let t0 = 0;
    me.frame = now => { t0 = t0 || now; const k = (now - t0) / ms; if (k >= 1) finish(); else step(k * k * (3 - 2 * k)); };
    kick();
  }
  const busy = () => !!finish;
  // Drop it where it is, for a model that is about to start over as another of its kinds.
  const halt = () => { if (finish) finish = me.frame = null; };

  return { stage, side, dial, scene, para, head, row, button, slider, steps, say, readout, note, kinds, held, draggable, crown, pusher, watch, me, kick, glide, busy, halt };
}
