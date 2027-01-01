// The live 3D watch in a pick's picture frame, in place of its photo. picks.js brings this in at the first press of a
// card's "View in 3D", and nothing of the 3D watch (watch3d/) is fetched before that. One card is live at a time: another
// card's press puts the first back to its photo and frees its graphics memory.
//
// The page keeps its scrolling: the wheel is the page's (Ctrl or Cmd with it zooms), and so is a finger going up or down,
// always. A finger going sideways turns the watch, and two fingers zoom it. There is no tap to switch that over: a card
// is as wide as a phone, and a tapped one would hold the reader there with nothing to show why.
import { loadingDial } from './loading-dial.js';
import { SITE_BASE } from './util.js';

// The same words as the watch's own page has (watch3d.js), which can't be imported; tools/picks-3d-check.mjs compares them.
const FAILED = 'The 3D watch could not be shown on this device';
const WHY = {
  W1: 'the browser wouldn’t start 3D graphics',
  W2: 'the device shut down the 3D graphics while the watch was loading, most likely because it ran out of memory',
  W3: 'graphics memory ran out',
  W4: 'the device shut down the 3D graphics while the watch was showing, most likely because it ran out of memory',
  W5: 'part of the watch didn’t download',
  W6: 'something went wrong while the watch was loading',
  W7: 'something went wrong while the watch was showing',
  W8: 'the site was updated while this page was open',
};
const MINE = (document.querySelector('meta[name="version"]') || {}).content;
const V = MINE && MINE !== 'dev' ? `?v=${encodeURIComponent(MINE)}` : '';
const pause = ms => new Promise(done => setTimeout(done, ms));
const coded = (err, code) => { const e = err instanceof Error ? err : new Error(String(err)); e.code3d = e.code3d || code; return e; };

let live = null;                    // the card that is live, loading or failed: see open()
let mounting = Promise.resolve();   // stages are made one after another, so two never hold memory together
let seenAt = 0;                     // when the page last came back into sight
const triedFiles = new Set();       // cards tried again after files failed

/** kit/load.js, asked for again under another spelling of its address when it does not arrive (as in watch3d.js). */
async function loader() {
  const waits = [1000, 3000, 8000];
  for (let n = 0; ; n++) {
    const q = n ? (V ? `${V}&r=${n}` : `?r=${n}`) : V;
    try { return await import(n ? `${location.origin}${SITE_BASE}${'/'.repeat(n)}watch3d/kit/load.js${q}` : `${SITE_BASE}watch3d/kit/load.js${V}`); }
    catch (err) { if (n === waits.length) throw coded(err, 'W5'); await pause(waits[n]); }
  }
}
/** watches.js, for which watches are one model in several sizes: a version can be of another size than the watch named. */
let rows = null;
const families = () => window.WBMFamilies ? Promise.resolve() : rows = rows || new Promise((done, no) => {
  const s = document.createElement('script');
  s.src = `${SITE_BASE}watches.js${V}`;
  s.onload = done;
  s.onerror = () => { rows = null; s.remove(); no(coded('watches.js did not arrive', 'W5')); };
  document.head.append(s);
});
function hasWebgl() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    return true;
  } catch (e) { return false; }
}

const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
const say = (l, words) => { l.host.querySelector('[role="status"]').textContent = words; };
/** The card's button: its words on it, and the watch's name after them for a screen reader. */
function label(b, words) {
  b.querySelector('span').textContent = words;
  b.setAttribute('aria-label', `${words}: ${b.dataset.name}`);
}

/** The card's button was pressed. */
export function toggle(button) {
  const host = button.closest('.photo');
  if (live && live.host === host) close('Photo shown'); else open(host, button);
}

/** The card's Cool movement was pressed: the watch turned to its movement, live already or not, or back from it. */
export function toggleCool(mark) {
  const host = mark.closest('.photo');
  if (!live || live.host !== host) { open(host, host.querySelector('.btn3d'), mark); return; }
  const l = live, back = l.cool;
  turned(l, back ? null : mark);
  if (l.handle) { l.handle.setView(back ? 'hero' : mark.dataset.view); say(l, back ? 'Three-quarter view.' : `${mark.dataset.why}.`); }
}
/** cool: the mark whose movement the watch is turned to, or null. */
function turned(l, cool) {
  l.cool = cool;
  const mark = l.host.querySelector('.cool3d');
  if (mark) mark.setAttribute('aria-pressed', String(!!cool));
}

function open(host, button, cool = null) {
  close();
  const l = live = { host, button, id: button.dataset.watch3d, ref: button.dataset.ref || null, handle: null, near: true, restarts: [], undo: [] };
  l.box = el('div', 'live3d');
  l.stage = el('div', 'live3d-stage');
  l.box.append(l.stage);
  l.dial = loadingDial(l.box);
  button.after(l.box);   // after the button, so Tab goes on from it to the watch
  label(button, host.querySelector('img') ? 'Show photo' : 'Close 3D');
  turned(l, cool);
  const eye = new IntersectionObserver(([e]) => { l.near = e.isIntersecting; run(l); }, { rootMargin: '120px' });
  eye.observe(host);
  // A window opened over the page covers the card, unless the card is in it.
  const over = new MutationObserver(() => run(l));
  over.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  l.undo.push(() => eye.disconnect(), () => over.disconnect());
  build(l);
}

/** Back to the photo, with the graphics memory freed. */
function close(words) {
  const l = live;
  if (!l) return;
  live = null;
  l.undo.forEach(f => f());
  free(l);
  l.box.remove();
  l.host.classList.remove('is-loading', 'is-3d', 'is-failed');
  label(l.button, 'View in 3D');
  turned(l, null);
  say(l, words || '');
}
function free(l) {
  const h = l.handle;
  l.handle = null;
  if (h) h.dispose();
}

/** Runs the watch only while it can be seen. */
function run(l) {
  if (!l.handle) return;
  const top = [...document.querySelectorAll('dialog[open]')].pop();
  if (l.near && !document.hidden && (!top || top.contains(l.host))) l.handle.start(); else l.handle.stop();
}

async function build(l, words = 'Loading the watch') {
  const mine = l.turn = {}, wanted = () => live === l && l.turn === mine;
  l.host.classList.remove('is-3d', 'is-failed');
  l.host.classList.add('is-loading');
  l.dial.start(words);
  say(l, 'Loading the 3D watch');
  try {
    if (!hasWebgl()) throw coded('No WebGL 2 context', 'W1');
    const [load] = await Promise.all([loader(), families()]);
    const kit = await load.fresh(['./stage.js', `../watches/${l.id}/index.js`], undefined, (n, of) => { if (wanted()) l.dial.at('files', n, of); });
    l.kit = kit;
    const made = mounting.then(() => wanted() ? kit.mount(l.stage, {
      watch: l.id, model: l.ref, families: window.WBMFamilies, opens: l.cool ? l.cool.dataset.view : undefined,
      embedded: true, wheelZoom: 'modifier', fullscreen: false, shadowSize: 2048,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onInteract: () => { if (live === l) turned(l, null); },
      onStep: (...step) => { if (wanted()) l.dial.at(...step); },
      onLost: () => { if (wanted()) fail(l, coded('The WebGL context was lost.', 'W4')); },
      onError: err => { if (wanted()) fail(l, coded(err, 'W7')); },
    }) : null);
    mounting = made.catch(() => {});
    const h = await made;
    if (!h) return;
    if (!wanted()) { h.dispose(); return; }
    l.handle = h;
    if (l.cool) { h.setView(l.cool.dataset.view, true); h.setView(l.cool.dataset.view); }   // there at once, then as the reader's own choice, so the slow turn waits
    l.host.classList.remove('is-loading');
    l.host.classList.add('is-3d');
    l.dial.stop();
    run(l);
    say(l, `3D watch shown. ${l.cool ? `${l.cool.dataset.why}. ` : ''}Drag to rotate it.`);
  } catch (err) { if (wanted()) fail(l, err); else console.warn('The 3D watch could not be shown.', err); }
}

function reasonOf(err) {
  if (err && WHY[err.code3d]) return err.code3d;
  return !(err instanceof SyntaxError) && /import|fetch|load failed|network/i.test(err && err.message || '') ? 'W5' : 'W6';
}
/** Graphics taken away are asked for again, at most twice in a minute, and a step lighter unless the page was out of sight. */
function restart(l, code) {
  const now = performance.now(), away = document.hidden || seenAt && now - seenAt < 3000;
  l.restarts = l.restarts.filter(t => now - t < 60000);
  if (!l.kit || !['W1', 'W2', 'W3', 'W4'].includes(code) || l.restarts.length >= 2) return false;
  l.restarts.push(now);
  if (!away && code !== 'W1') l.kit.stepDown(l.kit.pickQuality().id);
  const mine = l.turn = {}, again = () => { if (live === l && l.turn === mine) build(l, 'Starting the 3D graphics again'); };
  l.host.classList.remove('is-3d');
  l.host.classList.add('is-loading');
  l.dial.start('Starting the 3D graphics again');
  if (document.hidden) document.addEventListener('visibilitychange', again, { once: true }); else setTimeout(again, 500);
  return true;
}
function fail(l, err) {
  const code = reasonOf(err);
  free(l);
  if (restart(l, code)) { console.warn(`The 3D graphics stopped (${code}); starting again.`, err); return; }
  l.turn = null;
  explain(l, code, err);
  // Files of two deploys do not always fit together: when one failed, ask the server which version it has now.
  if ((code === 'W5' || code === 'W6') && V) {
    loader().then(k => k.served()).then(now => { if (now && now !== MINE && live === l && !l.turn) explain(l, 'W8', err); }).catch(() => {});
  }
}
function explain(l, code, err) {
  const words = `${FAILED}: ${WHY[code]} (${code}).`;
  const had = l.box.querySelector('.live3d-fail'), held = had && had.contains(document.activeElement);
  if (had) had.remove();
  const box = el('div', 'live3d-fail'), again = el('button', 'btn3d', code === 'W8' ? 'Reload the page' : 'Try again');
  again.type = 'button';
  again.addEventListener('click', () => {
    // The browser keeps the files a page has loaded for as long as it is open, faulty or not, so a second try is a new page.
    const files = code === 'W5' || code === 'W6';
    if (code === 'W8' || files && triedFiles.has(l.id)) { location.reload(); return; }
    if (files) triedFiles.add(l.id);
    l.button.focus({ preventScroll: true });   // this button goes
    box.remove();
    build(l);
  });
  box.append(el('p', '', words), again);
  l.box.append(box);
  if (held) again.focus({ preventScroll: true });
  l.host.classList.remove('is-loading', 'is-3d');
  l.dial.stop();
  l.host.classList.add('is-failed');
  l.host.dataset.watch3dFail = JSON.stringify({ code, watch: l.id, ref: l.ref, error: err ? String(err.message || err) : '', ...(err && err.detail3d) });
  say(l, words);
  console.warn(words, err || '');
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) seenAt = performance.now(); if (live) run(live); });
document.addEventListener('wbm-3d-again', () => { if (live && live.host.classList.contains('is-loading')) live.dial.start('Still downloading the watch'); });
document.addEventListener('wbm-picks', () => { if (live && !live.host.isConnected) close(); });   // the list was drawn anew
const shot = document.getElementById('shot');
if (shot) shot.addEventListener('close', () => { if (live && shot.contains(live.host)) close(); });
/** The stage of the card that is live, for tools/picks-3d-check.mjs; null while there is none. */
export const stageNow = () => live && live.handle;
