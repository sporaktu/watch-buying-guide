// The short tour of the wrist view: three steps that point at the page's own buttons and say what they change, the watch, the arm
// and the room. js/room.js fetches this file only when it is about to show: by itself on a visitor's first time on the wrist, or
// from Show the tour in More. It opens nothing. A menu that is opened puts it aside, and once the step's own menu has been
// opened and closed again it goes on to the next step.
const KEY = 'wbm-tour-seen', REACH = 16;   // REACH: px between a button and the card
/** Marks it seen in this browser: js/room.js reads the mark, as it decides whether to fetch this file at all. */
const keepSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* it shows again on the next visit */ } };

const CSS = `
.tour{position:fixed;z-index:4;left:0;top:0;box-sizing:border-box;margin:0;padding:14px 16px 12px;border:1px solid var(--ink);background:var(--paper);color:var(--ink);font:400 16px/22px var(--font)}
.tour:focus{outline:none}
.tour[hidden],.tour-ring[hidden],.tour-hand[hidden],.tour button[hidden]{display:none}
.tour h2{margin:0 0 4px;font:500 18px/24px var(--font);letter-spacing:0;text-transform:none}
.tour p{margin:0;text-wrap:pretty}
.tour .tour-last{margin-top:6px;color:var(--muted)}
.tour-foot{display:flex;align-items:center;gap:4px;margin:10px -4px 0 0}
.tour-at{display:flex;gap:5px;margin-right:auto}
.tour-at i{width:3px;height:16px;background:var(--rule)}
.tour-at i.on{background:var(--ink)}
.tour button{min-width:44px;height:44px;margin:0;padding:0 12px;border:0;border-radius:0;background:none;color:var(--ink);font:500 16px/1 var(--font);cursor:pointer}
.tour button:hover{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.tour .tour-skip{color:var(--muted);font-weight:400}
.tour .tour-next{min-width:76px;margin-left:4px;background:#24408e;color:#fff}
.tour .tour-next:hover{background:#2d4fae;text-decoration:none}
.tour button:focus-visible{outline:2px solid var(--red);outline-offset:2px}
.tour-ring,.tour-hand{position:fixed;z-index:4;pointer-events:none}
.tour-ring{box-sizing:border-box;border:3px solid var(--yellow)}
.tour-hand{width:3px;background:var(--yellow)}
html:has(#dialStage.classic) .tour-ring{border-color:var(--ink)}
html:has(#dialStage.classic) .tour-hand{background:var(--ink)}
@media (prefers-reduced-motion:no-preference){.tour,.tour-ring,.tour-hand{animation:tour-in .2s ease-out}@keyframes tour-in{from{opacity:0}}}
/* Over a wide picture the card is low, its buttons beside the words, so that it stays clear of the dial on a low window. */
.tour.wide{display:flex;align-items:center;gap:20px;padding:10px 16px 12px}
.tour.wide[hidden]{display:none}
.tour.wide>div:first-child{flex:1;min-width:0}
.tour.wide :is(h2,.tour-last){margin:0}
.tour.wide .tour-foot{flex:none;margin:0 -4px 0 0}
.tour.wide .tour-at{margin-right:8px}
@media (max-height:440px),(max-width:359.98px){.tour,.tour.wide{padding:8px 14px;font-size:15px;line-height:19px}.tour h2{margin:0;font-size:17px;line-height:22px}.tour-foot{margin-top:2px}.tour .tour-last{margin-top:2px}}
/* On a phone the first card lies over the row of the reference and the price: the row goes while it does, so that none of it shows round the card. */
@media (max-width:599.98px) and (min-height:440.02px){html:has(.tour[data-step="list"]:not([hidden])) .r-bar :is(.r-bar-ref,.r-bar-cost){visibility:hidden}}`;

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };

/**
 * @param {{ button(id: string): HTMLElement, more: HTMLElement, open(): string, arm(): string }} o
 *        button: the picker ('list'), or a button of the foot line by its id ('configure', 'wrist-set', 'scene'), in sight or not
 *        more: More's button, which has whatever the foot line had no room for
 *        open: what is open over the wrist, by the same ids, or '' when nothing hides the tour's buttons
 *        arm: 'random' or 'saved', as the row This arm has it, or '' for one out of an address
 * @returns {{ start(): void, sync(): void, shown: boolean }}
 */
export function makeTour({ button, more, open, arm }) {
  document.head.append(make('style', '', CSS));
  const inSight = (id) => !!button(id).offsetWidth;
  /** A button's name as the page shows it now, or where to find it when it is in More. */
  const named = (id, whole) => (inSight(id) ? button(id).innerText.replace(/\s+/g, ' ').trim() : `${whole}, under More,`);
  const STEPS = [
    { id: 'list', title: 'Change the watch', says: () => `Step with the arrows, open the list, or let Random choose.${inSight('configure') ? ' Configure watch has its other versions.' : ''}`, also: 'configure' },
    { id: 'wrist-set', title: 'Change the arm', says: () => { const is = arm(); return `${is === 'random' ? 'This arm is random. ' : ''}Open ${named('wrist-set', 'Wrist settings')} for the size, skin, sleeve and wedding band${is === 'saved' ? '. Your saved arm comes back every visit.' : ', then press Save this arm and yours comes back every visit.'}`; } },
    { id: 'scene', title: 'Change the room', says: () => `Open ${named('scene', 'Scene')} for another place or another light: daylight, evening, or the moon with the lume glowing.`, last: () => `Drag to look around the watch, ${matchMedia('(pointer:coarse)').matches ? 'pinch' : 'scroll'} to zoom.` },
  ];
  const title = make('h2'), says = make('p'), last = make('p', 'tour-last'), at = make('div', 'tour-at', ...STEPS.map(() => make('i')));
  const key = (cls, words, act) => { const b = make('button', cls, words); b.type = 'button'; b.addEventListener('click', act); return b; };
  const skip = key('tour-skip', 'Skip', () => end()), back = key('tour-back', 'Back', () => go(n - 1)), next = key('tour-next', 'Next', () => (n < STEPS.length - 1 ? go(n + 1) : end()));
  const words = make('div', '', title, says, last), el = make('section', 'tour', words, make('div', 'tour-foot', at, skip, back, next));
  const rings = [make('i', 'tour-ring'), make('i', 'tour-ring')], hand = make('i', 'tour-hand');
  title.id = 'tourTitle'; says.id = 'tourSays'; words.setAttribute('aria-live', 'polite'); at.setAttribute('aria-hidden', 'true');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', title.id); el.setAttribute('aria-describedby', says.id); el.tabIndex = -1;
  let n = -1, went = false, from = null;   // the step, whether its own menu has been open, and what had the focus before

  function go(to) {
    n = to; went = false;
    const s = STEPS[n]; el.dataset.step = s.id;
    title.replaceChildren(s.title, make('span', 'vh', `, step ${n + 1} of ${STEPS.length}`)); says.textContent = s.says();
    last.textContent = s.last ? s.last() : ''; last.hidden = !s.last;
    [...at.children].forEach((i, k) => i.classList.toggle('on', k === n));
    const held = document.activeElement;
    back.hidden = !n; skip.hidden = n === STEPS.length - 1; next.textContent = skip.hidden ? 'Done' : 'Next';
    if ((held === back && back.hidden) || (held === skip && skip.hidden)) next.focus({ preventScroll: true });
    place();
  }
  function show(yes) { for (const e of [el, hand, ...rings]) e.hidden = !yes; }
  /** Beside the step's button: under it when it is on the top line, over it when it is on the foot line. It keeps to the picture's
   *  width, which is the foot line's, so that it never lies over an open Configure at the right. In the little that leaves on a
   *  phone lying down, it stands narrow at the right of the watch. */
  function place() {
    const s = STEPS[n], line = more.closest('.r-low').getBoundingClientRect(), W = line.right, main = inSight(s.id) ? button(s.id) : more, marks = [main, s.also && inSight(s.also) ? button(s.also) : null];
    marks.forEach((b, i) => { rings[i].hidden = !b; if (b) { const r = b.getBoundingClientRect(); Object.assign(rings[i].style, { left: `${r.left - 3}px`, top: `${r.top - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px` }); } });
    const wide = W >= 640, slim = !wide && innerHeight <= 440; el.classList.toggle('wide', wide); el.style.width = `${Math.min(wide ? 580 : slim ? 264 : 480, W - 32)}px`;
    const r = main.getBoundingClientRect(), under = r.top < innerHeight / 2, w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.max(16, slim ? W - w - 16 : Math.min(W - w - 16, r.left - 3)), y = Math.round(under ? r.bottom + (innerWidth < 600 ? 8 : REACH) : r.top - REACH - h);
    Object.assign(el.style, { left: `${Math.round(x)}px`, top: `${y}px` });
    const mid = Math.round(Math.max(x + 16, Math.min(x + w - 16, r.left + Math.min(r.width / 2, 80)))), a = under ? r.bottom + 3 : y + h, b = under ? y : r.top - 3;
    Object.assign(hand.style, { left: `${mid - 1}px`, top: `${a}px`, height: `${Math.max(0, b - a)}px` });
  }
  function sync() {
    if (n < 0) return;
    const is = open();
    if (is) {
      if (is === STEPS[n].id && is !== 'list') { went = true; if (n === STEPS.length - 1) { end(true); return; } }
      show(false); return;
    }
    if (el.hidden) show(true);
    if (went) go(n + 1); else place();
  }
  function end(stay) {
    keepSeen(); n = -1;
    const held = el.contains(document.activeElement);
    for (const e of [el, hand, ...rings]) e.remove();
    if (held && !stay) { if (from && from.isConnected && from.offsetWidth && from !== document.body) from.focus({ preventScroll: true }); else more.focus({ preventScroll: true }); }
  }
  el.addEventListener('keydown', (ev) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (!by || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    ev.preventDefault(); ev.stopPropagation();   // elsewhere on the page the arrows change the watch
    if (STEPS[n + by]) go(n + by);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || n < 0 || el.hidden || open() || document.querySelector('dialog[open],.rail.open')) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); end();
  }, true);
  return {
    get shown() { return n >= 0; },
    sync,
    start() {
      if (n >= 0) return;
      from = document.activeElement;
      document.body.append(...rings, hand, el); show(true); go(0); el.focus({ preventScroll: true });
    },
  };
}
