// The Benchmarks page: every run in data/benchmarks.json, grouped by benchmark and, within one, by the version of its
// brief, because results are only compared within a version. In each group the best final score comes first, then the
// shortest total time; runs without scores come after those that have them.
//
// A build shows as a still picture until it is pressed. Only one is live in 3D at a time: opening another frees the
// first, so the page never holds more than one 3D context.
import { SITE_BASE, still } from './util.js';
import { data } from './data.js';
import { keepOffline } from './offline.js';
import { start } from './nav.js';

start();   // the floating bar, as on every page

const REPO = 'https://github.com/sporaktu/watch-buying-guide/';
const make = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids.filter(k => k != null)); return n; };
// ?light=classic: the builds in the studio's light they were judged in, not the display case (as on the home page).
const CLASSIC = new URLSearchParams(location.search).get('light') === 'classic';
const known = v => v !== null && v !== undefined;

// ---- What a run says
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = d => { const [y, m, n] = d.split('-').map(Number); return `${n} ${MONTHS[m - 1]} ${y}`; };
const time = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
// The sum of a full set of part scores, or null when any part is missing.
const total = (set, parts) => set && parts.every(p => known(set[p.id])) ? parts.reduce((t, p) => t + set[p.id], 0) : null;

function facts(run, scored, parts){
  const dl = make('dl', 'b-facts'), about = k => (run.approx || []).includes(k) ? 'about ' : '';
  const row = (label, value, cls) => dl.append(make('div', cls, make('dt', '', label), make('dd', value === null ? 'none' : '', value === null ? 'not known' : value)));
  const num = (k, show = v => v.toLocaleString('en-US')) => known(run[k]) ? about(k) + show(run[k]) : null;
  if (scored) {
    const s = run.scores || {}, first = total(s.first, parts), final = total(s.final, parts), of = ` of ${parts.length * 5}`;
    dl.append(make('div', 'score', make('dt', '', 'Final score'), make('dd', final === null ? 'none' : '', final === null ? 'not scored yet' : final + of)));
    if (first !== null) row('Score at first submission', first + of);
  }
  row('Time to first submission', num('firstPrMinutes', time));
  row('Fix rounds', num('fixRounds'));
  row('Total time', num('totalMinutes', time));
  row('Triangles', num('triangles'));
  row('Draw calls', num('drawCalls'));
  row('Warnings', num('warnings'));
  row('Load time', num('loadSeconds', s => `${s.toFixed(1)} s`));
  row('Stalls', num('stalls'));
  row('Restarts', num('restarts'));
  row('Effort setting', known(run.effort) ? run.effort : null);
  return dl;
}

// Part by part, first submission to end, once anything is scored.
function partScores(run, parts){
  const s = run.scores || {}, has = p => known((s.first || {})[p.id]) || known((s.final || {})[p.id]);
  if (!parts.some(has)) return null;
  const dl = make('dl', 'b-parts'), show = (set, p) => known((set || {})[p.id]) ? String(set[p.id]) : '–';
  for (const p of parts) dl.append(make('div', '', make('dt', '', p.name), make('dd', '', `${show(s.first, p)} → ${show(s.final, p)}`)));
  return make('details', '', make('summary', '', 'Score by part, first submission to final'), dl,
    run.scoredBy ? make('p', '', `Out of 5 each, in the judgement of ${run.scoredBy}.`) : null);
}

// ---- The one live 3D view
const STILL_CAM = '28,9,172,0,0,-7';   // the camera of og/watch/ (PREVIEW_CAM in tools/watch3d-shots.sh)
let live = null, turn = 0;
const running = () => { if (live && live.handle) { if (live.seen && !document.hidden) live.handle.start(); else live.handle.stop(); } };
document.addEventListener('visibilitychange', running);
const sight = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (live && e.target === live.pic) { live.seen = e.isIntersecting; running(); } }) : null;

function closeLive(){
  const was = live; live = null;
  if (!was) return;
  if (sight) sight.unobserve(was.pic);
  if (was.handle) was.handle.dispose();
  was.pic.classList.remove('live');
}
async function openLive(run, pic, btn, say){
  const mine = ++turn, label = btn.textContent;
  closeLive();
  btn.disabled = true; btn.textContent = 'Loading…'; say.textContent = '';
  const failed = err => {
    console.error(err);
    if (live && live.pic === pic) closeLive();
    say.textContent = 'This build couldn’t be shown in 3D here. The picture is a view of the same model.';
  };
  try {
    const { fresh } = await import(SITE_BASE + 'watch3d/kit/load.js'), { mount } = await fresh(['./stage.js', `../watches/${run.watch}/index.js`]);
    if (mine !== turn) return;
    const box = live = {pic, handle: null, seen: true};
    pic.classList.add('live');
    const handle = await mount(pic, {
      watch: run.watch, light: CLASSIC ? 'classic' : null, shadowSize: matchMedia('(max-width:820px)').matches ? 2048 : 4096, reducedMotion: still(),
      onError: failed, onLost: () => failed(new Error('the 3D context was lost')),
    });
    // Another build was opened while this one was loading.
    if (live !== box) { handle.dispose(); return; }
    box.handle = handle;
    handle.setCamera(STILL_CAM, true);   // the still's own view, so the picture seems to come alive
    handle.canvas.setAttribute('aria-label', `${run.model}’s build in 3D. Drag to turn it.`);
    if (sight) sight.observe(pic);
    running();
  } catch (err) {
    if (mine === turn) failed(err);
  } finally {
    btn.disabled = false; btn.textContent = label;
  }
}

// ---- One build
function card(run, scored, parts){
  const w = window.WBMWatches.find(x => x.id === run.watch);
  const plain = w ? w.shareName.replace(/, built by .*$/, '') : run.watch;
  const img = make('img'); Object.assign(img, {src: `${SITE_BASE}og/watch/${run.watch}.webp`, width: 1200, height: 630, loading: 'lazy', decoding: 'async', alt: `${plain} as built by ${run.model}`});
  const btn = make('button', 'b-open', 'Turn it in 3D'); btn.type = 'button';
  btn.setAttribute('aria-label', `Turn ${run.model}’s build in 3D`);
  const pic = make('div', 'b-pic', img, btn), say = make('p', 'b-say'); say.setAttribute('role', 'status');
  btn.addEventListener('click', () => openLive(run, pic, btn, say));
  const view = make('a', '', 'Open the full viewer'); view.href = `${SITE_BASE}watch/${run.watch}/${CLASSIC ? '?light=classic' : ''}`;
  let pr = null;
  if (known(run.pr)) { pr = make('a', '', `Pull request ${run.pr}`); pr.href = `${REPO}pull/${run.pr}`; }
  const star = w && w.featured ? make('span', 'b-star', 'In the main watch list') : null;
  const faults = run.faults && run.faults.length ? make('details', '', make('summary', '', 'Known faults'), make('ul', '', ...run.faults.map(f => make('li', '', f)))) : null;
  const notes = run.notes ? make('details', '', make('summary', '', 'Notes on this run'), make('p', '', run.notes)) : null;
  const art = make('article', 'b-run', pic, say,
    make('div', 'b-name', make('h4', '', run.model), known(run.date) ? make('span', '', day(run.date)) : null, star,
      w && w.lowQuality ? make('span', '', 'Lower-quality render') : null),
    scored ? null : make('p', 'b-watch', plain),
    make('div', 'b-links', view, pr), facts(run, scored, parts), partScores(run, parts), faults, notes);
  return art;
}

// ---- The page
function draw(B){
  const main = document.getElementById('groups'); main.textContent = '';
  for (const b of B.benchmarks) {
    const scored = !!b.version, runs = B.runs.filter(r => r.benchmark === b.id);
    if (!runs.length) continue;
    const last = v => v === null || v === undefined ? Infinity : v;
    const rank = r => { const t = total((r.scores || {}).final, B.parts); return t === null ? -1 : t; };
    runs.sort((x, y) => rank(y) - rank(x) || (last(x.totalMinutes) === last(y.totalMinutes) ? 0 : last(x.totalMinutes) - last(y.totalMinutes)));
    const sec = make('section', 'b-group', make('div', 'sec-head', make('h2', '', b.name), make('p', '', (b.ref ? `The ${b.ref}. ` : '') + b.intro)));
    sec.id = b.id;
    const grid = list => make('div', 'b-runs', ...list.map(r => card(r, scored, B.parts)));
    if (scored) {
      // The newest version of the brief first.
      for (const v of Object.keys(B.versions).reverse()) {
        const those = runs.filter(r => r.brief === v);
        if (those.length) sec.append(make('div', 'b-ver', make('h3', '', `Brief ${v}`), make('p', '', B.versions[v])), grid(those));
      }
    } else sec.append(grid(runs));
    main.append(sec);
  }
}

data('benchmarks')
  .then(draw)
  .catch(err => { console.error(err); document.getElementById('groups').firstElementChild.textContent = 'The builds couldn’t be loaded. Check the connection and reload the page.'; });
keepOffline();
