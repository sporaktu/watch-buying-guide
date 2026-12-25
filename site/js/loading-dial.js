// The loading dial: a small watch being set, shown while a 3D watch is on its way. The crown is pulled out, turned in three
// grips and pushed home; the hands follow it as they would in a watch (twelve turns of the long one to one of the short),
// and so do the sun and moon in the window at 6. Then the seconds hand ticks, and it starts again.
//
// The hands claim nothing about how far things have got. The track round the edge does: at() lights its sixty minutes, for
// files that have arrived and steps that are done (see BUILT). Where nothing can be counted it stays dark.
//
// A build can hold the page up for seconds. So each part that moves is an element of its own and moves by transform or opacity
// alone, which the browser does off the page's thread; and painted() is there to wait for before such work begins.
// Its look is in style.css (.ld). It takes no presses, is hidden from screen readers (the page says what is happening in
// words of its own), and is not in the page at all while nothing is loading.
const LATE = 250, FADE = 180;   // ms: a shorter wait shows nothing; how long it takes to go. style.css has the first too
const BUILT = { files: 45, parts: 55, ready: 60 };   // the minute the track reaches once the files are here, the parts are built, and the first picture can be drawn

const SHOT = new URLSearchParams(location.search).get('shot') === '1';   // shooting mode: never in a picture of a watch, wherever it is asked for

const spoke = (a, from, to) => { const s = Math.sin(a * Math.PI / 30), c = -Math.cos(a * Math.PI / 30); return [from, to].map((r, n) => `${n ? 'L' : 'M'}${(50 + r * s).toFixed(2)} ${(50 + r * c).toFixed(2)}`).join(''); };
const path = (width, list) => `<path stroke-width="${width}" d="${list.join('')}"/>`;
const minutes = [...Array(60).keys()], hours = [1, 2, 4, 5, 7, 8, 10, 11], svg = (cls, inside) => `<svg class="${cls}" viewBox="0 0 100 100" fill="none" stroke="currentColor">${inside}</svg>`;
const LOOK = `<div class="ld-watch"><i class="ld-crown"><i></i></i>${svg('ld-face', `<circle cx="50" cy="50" r="47" fill="var(--ld-face)" stroke="var(--ld-case)" stroke-width="4"/>
<g opacity=".32">${path(1, minutes.map((m) => spoke(m, 42.4, 39)))}</g>${path(2.6, hours.map((h) => spoke(h * 5, 36, 30.5)))}${path(2.6, [15, 45].map((m) => spoke(m, 36, 27)))}${path(5.6, [spoke(0, 36, 27)])}`)}${svg('ld-track', path(1.7, minutes.map((m) => spoke(m, 42.4, 39))))}
<i class="ld-window"><i class="ld-sky"><b></b><b></b></i></i><i class="ld-hour"></i><i class="ld-minute"></i><i class="ld-second"></i><i class="ld-cap"></i></div><p></p>`;

// The story, as shares of its length. A grip: from, to, and how far it takes the long hand.
const STORY = 3600, GRIPS = [[0.10, 0.27, 260], [0.32, 0.50, 290], [0.55, 0.72, 170]], TURNED = 720, AT = { hour: 304, minute: 48, second: 222, sky: 0 };
const turned = (deg) => `rotate(${deg}deg)`;
/** One part's way through the story, told as often as it takes to be back where it began. gear: its turn for one of the long hand. */
function geared(gear, from, put = turned) {
  const times = Math.round(360 / (TURNED * gear % 360 || 360)), frames = [];
  let at = from;
  for (let n = 0; n < times; n++) {
    for (const [a, b, by] of GRIPS) {
      frames.push({ offset: (n + a) / times, transform: put(at), easing: 'cubic-bezier(.45,.05,.3,1)' });
      at += by * gear;
      frames.push({ offset: (n + b) / times, transform: put(at) });
    }
  }
  return [[{ offset: 0, transform: put(from) }, ...frames, { offset: 1, transform: put(at) }], times];
}
function ticking(from) {
  const frames = [], times = 12;
  for (let n = 0; n < times; n++) for (let k = 0; k < 6; k++) frames.push({ offset: (n + (k ? 0.78 + k * 0.04 : 0)) / times, transform: turned(from + n * 30 + k * 6), easing: 'step-end' });
  return [[...frames, { offset: 1, transform: turned(from + 360) }], times];
}
let parts = null;   // worked out once, for the first dial
const story = () => (parts ||= {
  '.ld-minute': geared(1, AT.minute), '.ld-hour': geared(1 / 12, AT.hour), '.ld-sky': geared(1 / 24, AT.sky), '.ld-second': ticking(AT.second),
  '.ld-crown>i': [geared(1, 0, (d) => `translateY(${(d / TURNED * 100 - 100) / 1.5}%)`)[0], 1],
  '.ld-crown': [[[0, 0], [0.03, 0], [0.08, 26], [0.75, 26], [0.79, 0], [1, 0]].map(([offset, x]) => ({ offset, transform: `translateX(${x}%)`, easing: 'ease-out' })), 1],
});

/** Resolves once what has just been changed is on the screen, or after a moment if the page is not drawing. */
export const painted = () => new Promise((done) => { setTimeout(done, 60); requestAnimationFrame(() => setTimeout(done, 0)); });

/**
 * The loading dial of one place in the page.
 * @param {HTMLElement} host   what it stands in the middle of (positioned). While it is there the host has data-ld: "full" or "small"
 * @returns {{ start(words: string, how?: { small?: boolean, still?: boolean }): void, at(step: string, done?: number, of?: number): void, stop(): void, readonly on: boolean }}
 *   start: shows it, if the wait turns out to be a long one. Already there, it only takes the new words. small: for a watch that is
 *          still there to be turned, in a corner of its place; still: it is not this one's turn yet, and nothing moves
 *   at: 'files', with how many are here and how many are known of; 'parts', once they are built; 'ready', once the first picture
 *       can be drawn. The track never goes back, as more files come to be known of
 *   stop: it goes, at once if it had not been seen
 */
export function loadingDial(host) {
  let el = null, kind = '', since = 0, minute = 0;
  const drop = (gone) => gone && gone.remove();
  function stop() {
    if (!el) return;
    const was = el;
    el = null; delete host.dataset.ld;
    if (performance.now() - since < LATE) { drop(was); return; }
    was.classList.add('ld-gone');
    setTimeout(drop, FADE, was);
  }
  function start(words, { small = false, still = false } = {}) {
    if (SHOT) return;
    const now = `${small ? 'small' : 'full'}${still ? ' still' : ''}`;
    if (!el || kind !== now) {
      const seen = !!el && performance.now() - since >= LATE;   // another kind takes the place of one in sight at once
      drop(el);
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      el = document.createElement('div');
      el.className = `ld${small ? ' ld-small' : ''}${still ? ' ld-still' : ''}${calm ? ' ld-calm' : ''}${seen ? ' ld-now' : ''}`; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = LOOK;
      for (const k of ['hour', 'minute', 'second']) el.querySelector(`.ld-${k}`).style.transform = turned(AT[k]);
      kind = now; since = seen ? -LATE : performance.now(); minute = 0;
      host.append(el); host.dataset.ld = small ? 'small' : 'full';
      if (!calm && !still && el.animate) {
        for (const [part, [frames, times]] of Object.entries(story())) el.querySelector(part).animate(frames, { duration: STORY * times, iterations: Infinity, delay: seen ? 0 : LATE });
      }
    }
    el.lastElementChild.textContent = words;
  }
  function at(step, done = 1, of = 1) {
    const now = step === 'files' ? Math.floor(BUILT.files * done / of) : BUILT[step];
    if (!el || !(now > minute)) return;
    minute = now;
    el.style.setProperty('--ld-at', now);
  }
  return { start, at, stop, get on() { return !!el; } };
}
