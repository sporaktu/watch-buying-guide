// The floating bar, the same on every page: a search box over the whole guide, the list of the site's pages (pages.js) with
// the places inside the one being read, and on the brand pages the list's filters. All of it stays on screen. On a wide
// window it is a rail down the left edge, as tall as the window. On a narrow one it is a bar along the bottom with a menu
// button and a search field: search opens the rail as a full-screen sheet, and the menu button opens it as a sheet that slides up from
// the bottom.
// Its lists come from the page's data (picks.js, brands.js, data/labs.js), not from what is drawn, so they hold every pick
// and brand while the lists show a page at a time. The search has a file of its own, so it finds everything from any page:
// a result on this page is gone to, and one on another page is a link there, which that page follows when it opens
// (main.js). The brand list's filters are driven through the list's own controls. The matching itself is in find.js.
import { FIND } from './find.js';
import { $, still, PAGE, SITE_BASE, brandSlug } from './util.js';
import { PAGES, pathOf } from './pages.js';
import { LAB } from './data/labs.js';
import { ORDER, ensure, drawn, mod } from './sections.js';
import { data } from './data.js';
import { keyboard, watchKeyboard } from './keyboard.js';

export function start(){
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  // On the home page a wide window is one dark room (room.css), with the pages along its top: there the rail is a panel, opened
  // by the buttons that carry data-nav.
  const wideOnes = matchMedia('(min-width:1200px)'), room = PAGE === 'home' ? matchMedia('(scripting:enabled)') : null;
  const wide = {get matches(){ return wideOnes.matches && !(room && room.matches); }, addEventListener(type, f){ wideOnes.addEventListener(type, f); if (room) room.addEventListener(type, f); }};
  // The page the navigation marks: a brand's own page is under Brands.
  const HERE = PAGE === 'brand' ? 'brands' : PAGE, FILTERS = !!$('index'), LIST = FILTERS && PAGE !== 'map';

  const rail = el('nav', 'rail'); rail.id = 'rail';
  const shade = el('div', 'rail-shade'); shade.hidden = true;
  const dock = el('div', 'dock');

  // ---- Filters for the brand list. Each control here sets the matching control in the list and lets app.js redraw.
  const tools = el('div', 'rail-tools'); tools.hidden = true;
  const fBtn = el('button', 'rail-fbtn', 'Filters'); fBtn.type = 'button'; fBtn.setAttribute('aria-expanded', 'false'); fBtn.setAttribute('aria-controls', 'railFilters');
  const fBox = el('div', 'rail-filters'); fBox.id = 'railFilters'; fBox.hidden = true;
  const count = el('p', 'rail-count');
  const field = (label, control) => { const l = el('label', 'rail-fld'); l.append(el('span', '', label), control); fBox.append(l); return control; };
  const showSel = field('Show', el('select'));
  const tierSel = field('Price', el('select'));
  const landSel = field('Country', el('select'));
  const sortSel = field('Sort by', el('select'));
  // The choices copy the list's own controls, once brands.js has drawn them.
  const fromButtons = (s, box, key) => box.querySelectorAll('button').forEach(b => { const o = el('option', '', b.firstChild.textContent); o.value = b.dataset[key]; s.append(o); });
  const copyOf = (s, src) => [...src.options].forEach(o => { const c = el('option', '', o.textContent); c.value = o.value; s.append(c); });
  let filled = false;
  function fill(){
    if (filled || !FILTERS || !$('show').querySelector('button')) return;
    filled = true;
    fromButtons(showSel, $('show'), 'k'); fromButtons(tierSel, $('tabs'), 't'); copyOf(landSel, $('country')); copyOf(sortSel, $('sort'));
  }
  const num = ph => { const i = el('input'); i.type = 'number'; i.min = '0'; i.step = '50'; i.inputMode = 'numeric'; i.placeholder = ph; return i; };
  const lo = num('from'), hi = num('to'); lo.setAttribute('aria-label', 'Lowest price in dollars'); hi.setAttribute('aria-label', 'Highest price in dollars');
  const money = el('div', 'rail-fld rail-money'); money.setAttribute('role', 'group'); money.setAttribute('aria-label', 'Price range in dollars'); money.append(el('span', '', 'Budget $'), lo, hi); fBox.append(money);
  const reset = el('button', 'rail-reset', 'Reset'); reset.type = 'button'; fBox.append(reset);
  tools.append(fBtn, fBox, count);

  // After a change made from the bar, bring the list (or on its page the map) into view unless its top is already on screen.
  const toList = () => ensure('index').then(() => { const n = LIST ? $('rows') : $('map'), r = n.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) n.scrollIntoView({block: 'start'}); });
  const send = (target, type, value) => { target.value = value; target.dispatchEvent(new Event(type, {bubbles: true})); toList(); };
  const press = (box, key, value) => { const b = box.querySelector(`[data-${key}="${CSS.escape(value)}"]`); if (b) b.click(); toList(); };
  showSel.addEventListener('change', () => press($('show'), 'k', showSel.value));
  tierSel.addEventListener('change', () => press($('tabs'), 't', tierSel.value));
  landSel.addEventListener('change', () => send($('country'), 'change', landSel.value));
  sortSel.addEventListener('change', () => send($('sort'), 'change', sortSel.value));
  lo.addEventListener('input', () => send($('pmin'), 'input', lo.value));
  hi.addEventListener('input', () => send($('pmax'), 'input', hi.value));
  reset.addEventListener('click', () => { $('reset').click(); toList(); });
  // In the Pages sheet the open filters take the room of the places list.
  fBtn.addEventListener('click', () => { fBox.hidden = !fBox.hidden; fBtn.setAttribute('aria-expanded', String(!fBox.hidden)); rail.classList.toggle('filtering', !fBox.hidden); if (fBox.hidden) showHere(); });
  const pressed = box => { const b = box.querySelector('[aria-pressed="true"]'); return b ? b.dataset.k || b.dataset.t : ''; };
  // Until the brand list's controls are drawn there is nothing to filter, and the block stays away.
  let listed = false;
  function syncTools(){
    fill(); listed = filled;
    if (!listed) return;
    showSel.value = pressed($('show')); tierSel.value = pressed($('tabs'));
    landSel.value = $('country').value; sortSel.value = $('sort').value;
    if (document.activeElement !== lo) lo.value = $('pmin').value;
    if (document.activeElement !== hi) hi.value = $('pmax').value;
    count.textContent = $('count').textContent;
    // A search in the list's own box looks through every brand, so Show reads All brands while it lasts. That isn't a filter the reader set.
    const n = [!$('q').value && showSel.value !== 'rec', tierSel.value !== 'all', landSel.value, sortSel.value !== 'tier', lo.value, hi.value].filter(Boolean).length;
    fBtn.textContent = n ? `Filters (${n})` : 'Filters';
  }

  // ---- The pages. The one being read has a list of the places inside it, which scrolls inside the bar when it is longer than
  // the room left.
  const secs = el('div', 'rail-secs');
  // part: the page being read, {node, head, list, items, live}. An item is a place: {a, node, target}. node() finds it on the
  // page, where it may not be yet (a pick on another page of the list); act() puts it there first.
  let part = null;
  const draw = id => ORDER.includes(id) ? ensure(id) : Promise.resolve();
  const go = (node, act) => async e => {
    e.preventDefault();
    if (act) await act();
    if (!wide.matches) close();
    const t = node(); if (t) t.scrollIntoView({block: 'start', behavior: still() ? 'auto' : 'smooth'});
  };
  const item = (list, label, node, cls, act) => { const a = el('a', cls || '', label), n = node(); a.href = n && n.id ? '#' + n.id : '#'; a.addEventListener('click', go(node, act)); list.append(a); return {a, node}; };
  const tierHead = t => [...$('rows').querySelectorAll('.tiername')].find(n => n.textContent === t.name);
  function places(list){
    const out = [];
    if (HERE === 'guide') document.querySelectorAll('#guide h3').forEach(h => out.push(item(list, h.textContent, () => h)));
    const P = mod.picks;
    if (P && drawn('picks')) {
      // Every pick the filter keeps, on whichever page it is.
      let stepped = false;
      for (const p of P.list()) {
        const show = () => draw('picks').then(() => P.show(p));
        if (p.tier === 'step-up' && !stepped) { stepped = true; out.push(item(list, 'Worth stretching for', () => $('stepHead').hidden ? null : $('stepHead'), 'sub', show)); }
        out.push(item(list, p.brand + ' ' + p.model, () => P.cardOf(p), '', show));
      }
    }
    if (HERE === 'lab') LAB.forEach(([id, name]) => out.push(item(list, name, () => $('lab-' + id), '', () => openLab(id))));
    const B = mod.brands && mod.brands.BRAND_INDEX;
    if (LIST && B && drawn('index')) {
      out.push(item(list, 'Search and filters', () => document.querySelector('#index .controls'), 'sub'));
      if ($('map') && !$('map').hidden) out.push(item(list, 'Brand map', () => $('map'), 'sub'));
      // All the brands the filters keep, in the list's order, with the price tiers' names when the list shows them.
      let at = null;
      for (const x of B.order) {
        const show = () => draw('index').then(() => B.page(x));
        if (B.named && x.tier !== at) { const t = at = x.tier; out.push(item(list, t.name, () => tierHead(t), 'sub', show)); }
        out.push(item(list, x.r[0], () => rowOf(x), '', show));
      }
    }
    return out;
  }
  function build(){
    secs.textContent = ''; part = null;
    for (const {id, path, label} of PAGES) {
      const node = el('div', 'rs'), head = el('a', 'rs-h', label);
      head.href = SITE_BASE + path; node.append(head); secs.append(node);
      if (id !== HERE) continue;
      // The link to this page goes to its top, unless it is a watch's or a brand's own page, where it is a link like the others.
      if (PAGE !== 'brand' && head.pathname === location.pathname) head.addEventListener('click', e => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (!wide.matches) close(); scrollTo({top: 0, behavior: still() ? 'auto' : 'smooth'}); });
      head.setAttribute('aria-current', 'page'); node.classList.add('on');
      const list = el('div', 'rs-list'), items = places(list);
      if (items.length) node.append(list);
      // The places on the page now, in page order, for the marker that follows the reader.
      items.forEach(i => { i.target = i.node(); });
      part = {node, head, list, items, live: items.filter(i => i.target)};
      dockName.textContent = label;
    }
    here = null;
    mark(); track();
    buildIndex(); search();
  }

  // ---- Which place on the page the reader is at: the last one whose top has passed a line a third of the way down.
  let here = null, queued = false;
  function mark(){
    const line = innerHeight * .34, p = part;
    if (!p) return;
    // The places are in page order, so a halving search finds the last one above the line.
    let a = 0, b = p.live.length - 1, hit = -1;
    while (a <= b) { const m = (a + b) >> 1; if (p.live[m].target.getBoundingClientRect().top <= line) { hit = m; a = m + 1; } else b = m - 1; }
    // Of places side by side (the guide's columns, a row of cards), the first.
    while (hit > 0 && Math.abs(p.live[hit - 1].target.getBoundingClientRect().top - p.live[hit].target.getBoundingClientRect().top) < 1) hit--;
    const it = hit < 0 ? null : p.live[hit];
    if (it !== here) {
      if (here) here.a.classList.remove('here');
      here = it;
      if (it) {
        it.a.classList.add('here');
        // Keep it in view inside its own list without moving the page: when it has left the list's window, put it in the middle.
        const l = p.list, box = l.getBoundingClientRect(), r = it.a.getBoundingClientRect();
        if (r.top < box.top || r.bottom > box.bottom) l.scrollTop += r.top - box.top - (l.clientHeight - r.height) / 2;
      }
    }
  }
  // Put the marker for where the reader is back in view, after its list was out of sight or scrolled by hand.
  function showHere(){ if (here) here.a.classList.remove('here'); here = null; mark(); }
  function track(){
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false; mark();
      // On a wide window the filters join the bar once the first screen has scrolled away, and stay while one of them is in use.
      // On a narrow one they are always in the Pages sheet.
      const past = scrollY > innerHeight * .85, was = tools.hidden;
      if (!listed) tools.hidden = true;
      else if (!wide.matches) tools.hidden = false;
      else if (past || !tools.contains(document.activeElement)) tools.hidden = !past;
      if (tools.hidden !== was) point();      // the results under them moved
    });
  }

  // ---- Search over the whole guide. The index is one entry for everything a reader can go to: the pages, the guide's
  // headings, the picks, the working models, every brand (whatever the filters show) and every main model line.
  // Each entry has a name, secondary text that is also searched (pieces joined by SEP), and a way to go there.
  const KINDS = [['sec', 'Pages', 'Page'], ['guide', 'Guide headings', 'Guide'], ['pick', 'Picks', 'Pick'], ['lab', 'Working models', 'Working model'], ['brand', 'Brands', 'Brand'], ['model', 'Model lines', 'Model line']];
  const FEW = 5;        // how many of a kind are listed before "Show all"
  const SEP = ' \u00b7 ';
  let index = [], S = null;
  // Somewhere on another page of the site.
  const away = to => { location.href = SITE_BASE + to; };
  const uniq = list => { const seen = new Set(); return list.filter(s => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())); };
  // keep: how many of the secondary pieces always show on the result. The rest show only when they matched.
  const add = (kind, name, sub, keep, to) => index.push({kind, name: FIND.prep(name), sub: sub ? FIND.prep(sub) : null, keep, to});
  // The search reads data/search.json (made by tools/data.mjs from the picks' and the brands' data), fetched the first
  // time the box is used (need).
  let ready = null;
  const need = () => ready || (ready = data('search').then(s => { S = s; buildIndex(); search(); }, e => { ready = null; console.error(e); }));
  function buildIndex(){
    index = [];
    for (const p of PAGES) add('sec', p.label, '', 0, () => away(p.path));
    if (!S) return;
    for (const [name, id] of S.guide) add('guide', name, '', 0, () => { const h = $(id); if (HERE === 'guide' && h) land(h); else away(pathOf('guide') + '#' + id); });
    // A pick is found by its brand and name, and by its chips and the filters it belongs to.
    for (const [name, sub, key] of S.picks) add('pick', name, sub, 0, () => (HERE === 'picks' ? toPick(key) : away(`${pathOf('picks')}?pick=${encodeURIComponent(key)}`)));
    // A working model is found by its name, and by the names the cards use for what it shows ("GMT" for the second time zone).
    LAB.forEach(([id, name]) => add('lab', name, (S.lab[id] || []).join(SEP), 0, () => (HERE === 'lab' ? toLab(id) : away(`${pathOf('lab')}#lab-${id}`))));
    // A brand is found by its name, its country and its standout watch ("royal oak"), which its row shows; a model line
    // by its name, with its brand beside it.
    for (const [name, sub, keep] of S.brands) add('brand', name, sub, keep, () => (LIST ? toBrand(name) : away(`brand/${brandSlug(name)}/`)));
    for (const [name, b, i] of S.models) add('model', name, S.brands[b][0], 1, () => (LIST ? toModel(S.brands[b][0], i) : away(`brand/${brandSlug(S.brands[b][0])}/?model=${i}`)));
  }

  // Mark something for a moment. The mark starts once the page has stopped moving, so it isn't spent before the reader
  // gets there: a smooth scroll down a page this long can take seconds. The browser says when a scroll ends (scrollend);
  // where it doesn't, or when there was nothing to scroll, the page counts as stopped once it has stayed put for a while.
  let lit = null, litT = 0, litF = 0, litEnd = null;
  function flash(node){
    clearTimeout(litT); cancelAnimationFrame(litF); if (litEnd) removeEventListener('scrollend', litEnd); if (lit) lit.classList.remove('nav-found');
    lit = node;
    const y = scrollY, tells = 'onscrollend' in window;
    let from = 0, at = y, since = 0, frames = 0, moving = false;
    const show = () => {
      cancelAnimationFrame(litF); removeEventListener('scrollend', litEnd); litEnd = null;
      lit.classList.add('nav-found');
      litT = setTimeout(() => { lit.classList.remove('nav-found'); lit = null; }, 2600);
    };
    litEnd = () => { if (moving || scrollY !== y) show(); };
    addEventListener('scrollend', litEnd);
    // Counted from the first frame, and over a few frames: the click's own work can hold the first one back.
    const wait = now => {
      if (!from) from = since = now;
      frames++;
      if (scrollY !== at) { at = scrollY; since = now; moving = true; }
      const quiet = moving ? tells ? 1500 : 200 : 400;
      if ((frames < 3 || now - since < quiet) && now - from < 6000) litF = requestAnimationFrame(wait); else show();
    };
    litF = requestAnimationFrame(wait);
  }
  // Arrive somewhere: scroll to it, move the keyboard there so Tab carries on from it, and mark it.
  function land(target, shown, block){
    shown = shown || target;
    if (shown.tabIndex < 0) { shown.tabIndex = -1; shown.addEventListener('blur', () => shown.removeAttribute('tabindex'), {once: true}); }
    shown.focus({preventScroll: true});
    target.scrollIntoView({block: block || 'start', behavior: still() ? 'auto' : 'smooth'});
    flash(shown);
  }
  // A pick's card is drawn only while the picks filter keeps it and its page is shown: show() in picks.js puts the
  // filter back to All if it hides the pick, and shows the card's page.
  async function toPick(key){
    await draw('picks');
    if (!mod.picks) return;     // the picks failed to load; draw() logged why
    const p = mod.picks.PICKS.find(p => p.key === key);
    const c = p && mod.picks.show(p);
    if (c) land(c);
  }
  // Every model above the one asked for is drawn first (lab.js), so the page doesn't grow while it scrolls there.
  const openLab = async id => { await draw('lab'); return mod.lab && mod.lab.open(id, null, {quiet: true}); };
  async function toLab(id){
    await openLab(id);
    const s = $('lab-' + id);
    if (s) land(s, s.querySelector('h2'));
  }
  // reveal() in brands.js clears the filters that hide a brand, shows its page, scrolls to its row and focuses it. Its
  // own mark starts at once and can be over before a long scroll ends, so the bar's mark takes its place. Returns the row.
  const rowOf = x => document.querySelector(`#rows .row[data-b="${x.i}"]`);
  async function showBrand(name){
    await draw('index');
    if (!mod.brands) return null;   // the brand list failed to load; draw() logged why
    const x = mod.brands.BRAND_INDEX.all.find(x => x.r[0] === name);
    if (!x) return null;
    mod.brands.BRAND_INDEX.reveal(x);
    const row = rowOf(x); if (row) row.classList.remove('found');
    return row;
  }
  async function toBrand(name){ const row = await showBrand(name); if (row) flash(row); }
  // A model line is inside its brand's row, under Main models: show the row, open the list, and go to the line.
  async function toModel(name, i){
    const row = await showBrand(name), box = row && row.querySelector('details.models'), line = box && box.querySelectorAll('li')[i];
    if (!line) { if (row) flash(row); return; }
    box.open = true;
    land(line, null, 'center');
  }

  const find = el('div', 'rail-q');
  const rq = el('input'); rq.type = 'search'; rq.id = 'railQ'; rq.placeholder = 'Search the guide'; rq.setAttribute('aria-label', 'Search the whole guide');
  rq.setAttribute('role', 'combobox'); rq.setAttribute('aria-autocomplete', 'list'); rq.setAttribute('aria-controls', 'railRes'); rq.setAttribute('aria-expanded', 'false');
  rq.autocomplete = 'off'; rq.spellcheck = false; rq.setAttribute('autocapitalize', 'off'); rq.setAttribute('autocorrect', 'off'); rq.enterKeyHint = 'go';
  const key = el('span', 'rail-key', '/'); key.setAttribute('aria-hidden', 'true'); key.title = 'Press / to search';
  const cancel = el('button', 'rail-cancel', 'Cancel'); cancel.type = 'button';
  find.append(rq, key, cancel);
  const res = el('div', 'rail-res'); res.id = 'railRes'; res.hidden = true;
  const hint = el('p', 'rail-hint', 'Search the guide, the picks, the working models, and every brand and its main models. Spelling doesn’t have to be exact. “blk bay” finds the Black Bay.');
  const said = el('p', 'vh'); said.setAttribute('role', 'status');

  // Text from..to with the matched letters marked.
  function paint(into, text, from, to, hits){
    for (let i = from; i < to;) {
      const on = hits.has(i); let j = i + 1;
      while (j < to && hits.has(j) === on) j++;
      into.append(on ? el('mark', '', text.slice(i, j)) : text.slice(i, j)); i = j;
    }
  }
  let rows = [], active = -1, typed = '', full = new Set();   // rows: what the arrow keys move through, {node, run}
  function option(cls, run){
    const n = el('div', cls), i = rows.length; n.id = 'railOpt' + i; n.setAttribute('role', 'option'); n.setAttribute('aria-selected', 'false');
    rows.push({node: n, run}); return n;
  }
  function result(e, qs, kind){
    const [inName, inSub] = FIND.marks(qs, e.name, e.sub);
    const n = option('fr', () => { if (!wide.matches) close(false); e.to(); });
    const name = el('span', 'fr-n'); paint(name, e.name.text, 0, e.name.text.length, inName); n.append(name);
    if (e.sub) {
      const sub = el('span', 'fr-s'), text = e.sub.text; let from = 0;
      for (const [n, piece] of text.split(SEP).entries()) {
        const to = from + piece.length; let show = n < e.keep;
        for (let i = from; !show && i < to; i++) show = inSub.has(i);
        if (show) { if (sub.firstChild) sub.append(SEP); paint(sub, text, from, to, inSub); }
        from = to + SEP.length;
      }
      if (sub.firstChild) n.append(sub);
    }
    n.setAttribute('aria-label', [...n.children].map(c => c.textContent).concat(kind).join(', '));
    n.append(el('span', 'fr-k', kind));
    return n;
  }
  // Score every entry against what is typed and list the matches: grouped by kind, the kind with the best match first,
  // the best few of each kind and a way to see the rest.
  function search(){
    // Anything typed is a search, even if none of it is a letter or a number ("!!!" matches nothing, and says so).
    const text = rq.value.trim(), on = text.length > 0, qs = on ? FIND.words(text) : [], was = rail.classList.contains('finding');
    const same = rq.value === typed, top = res.scrollTop;
    if (!same) { typed = rq.value; full.clear(); active = -1; }
    rail.classList.toggle('finding', on); res.hidden = !on;
    dockQ.textContent = text || 'Search the guide'; dockField.classList.toggle('has', !!text);
    dockFind.setAttribute('aria-label', text ? `Search the guide, now showing “${text}”` : 'Search the guide');
    res.textContent = ''; rows = [];
    // The list is a listbox, and the box says it is open, only while there are results to move through.
    rq.setAttribute('aria-expanded', 'false'); res.removeAttribute('role'); res.removeAttribute('aria-label');
    if (!on) {
      said.textContent = ''; active = -1; rq.removeAttribute('aria-activedescendant');
      if (was) showHere();      // the page lists are back
      return;
    }
    const by = new Map();
    for (const m of FIND.all(qs, index)) { if (!by.has(m.e.kind)) by.set(m.e.kind, []); by.get(m.e.kind).push(m); }
    // Entries are in page order and the sort keeps ties as they were, so equal scores stay in page order.
    const groups = KINDS.filter(k => by.has(k[0])).map(k => ({k, list: by.get(k[0]).sort((a, b) => b.s - a.s)})).sort((a, b) => b.list[0].s - a.list[0].s);
    let total = 0;
    for (const {k, list} of groups) {
      total += list.length;
      const box = el('div', 'fg'), head = el('div', 'fg-h', k[1]); head.id = 'railKind-' + k[0]; head.append(el('span', '', String(list.length)));
      box.setAttribute('role', 'group'); box.setAttribute('aria-labelledby', head.id); box.append(head);
      const all = full.has(k[0]) || list.length <= FEW + 1;
      for (const x of all ? list : list.slice(0, FEW)) box.append(result(x.e, qs, k[2]));
      if (!all) {
        const at = rows.length;
        box.append(option('fr fr-more', () => { full.add(k[0]); active = at; search(); }));
        rows[at].node.textContent = `Show all ${list.length} ${k[1].toLowerCase()}`;
      }
      res.append(box);
    }
    if (!total) res.append(el('p', 'fr-none', `Nothing in the guide matches “${text}”.`));
    else { rq.setAttribute('aria-expanded', 'true'); res.setAttribute('role', 'listbox'); res.setAttribute('aria-label', 'Search results'); }
    said.textContent = total ? `${total} ${total === 1 ? 'match' : 'matches'}` : 'Nothing matches';
    if (active >= rows.length) active = rows.length - 1;
    if (same) res.scrollTop = top;
    point();
  }
  // Show which result the arrow keys are on, and keep it in view inside the list.
  function point(){
    rows.forEach((r, i) => { r.node.classList.toggle('on', i === active); r.node.setAttribute('aria-selected', String(i === active)); });
    if (active < 0) { rq.removeAttribute('aria-activedescendant'); return; }
    const n = rows[active].node, r = n.getBoundingClientRect(), box = res.getBoundingClientRect();
    rq.setAttribute('aria-activedescendant', n.id);
    const head = n.parentNode.firstChild.offsetHeight;      // the kind's heading stays stuck to the top of the list
    if (r.top < box.top + head) res.scrollTop -= box.top + head - r.top;
    else if (r.bottom > box.bottom) res.scrollTop += r.bottom - box.bottom;
  }
  rq.addEventListener('input', () => { need(); search(); });
  rq.addEventListener('focus', need);
  rq.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!rows.length) return;
      e.preventDefault(); active = e.key === 'ArrowDown' ? Math.min(active + 1, rows.length - 1) : Math.max(active - 1, 0); point();
    } else if (e.key === 'Enter') {
      e.preventDefault(); const r = rows[Math.max(active, 0)]; if (r) r.run();
    } else if (e.key === 'Escape') {
      // Escape clears the box, and a second Escape leaves it.
      e.preventDefault(); e.stopPropagation();
      if (rq.value) { rq.value = ''; search(); } else if (wide.matches) rq.blur(); else close();
    }
  });
  // A click on a result must not take the keyboard out of the box first.
  res.addEventListener('mousedown', e => { if (e.target.closest('.fr')) e.preventDefault(); });
  res.addEventListener('click', e => { const n = e.target.closest('.fr'), i = rows.findIndex(r => r.node === n); if (i < 0) return; active = i; point(); rows[i].run(); });
  cancel.addEventListener('click', () => { rq.value = ''; search(); close(); });

  // ---- The bottom bar and the two sheets, for narrow windows.
  const dockSecs = el('button', 'dock-secs'); dockSecs.type = 'button'; dockSecs.setAttribute('aria-controls', 'rail'); dockSecs.setAttribute('aria-haspopup', 'dialog');
  const dockName = el('b', '', 'Pages'), bars = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), lines = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  bars.setAttribute('viewBox', '0 0 24 24'); bars.setAttribute('aria-hidden', 'true'); lines.setAttribute('d', 'M4 6h16M4 12h16M4 18h16'); bars.append(lines);
  dockSecs.title = 'Menu'; dockSecs.append(bars, el('span', 'vh', 'Menu: '), dockName);   // the menu, and beside it where the reader is
  const dockFind = el('button', 'dock-find'); dockFind.type = 'button'; dockFind.setAttribute('aria-controls', 'rail'); dockFind.setAttribute('aria-haspopup', 'dialog'); dockFind.setAttribute('aria-label', 'Search the guide');
  const dockField = el('span', 'dock-field'), dockQ = el('span', 'dock-q', 'Search the guide');
  const glass = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); glass.setAttribute('viewBox', '0 0 20 20'); glass.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of [['circle', {cx: 8.5, cy: 8.5, r: 5.5}], ['path', {d: 'M13 13l5 5'}]]) { const s = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const a in attrs) s.setAttribute(a, attrs[a]); glass.append(s); }
  dockField.append(glass, dockQ); dockFind.append(dockField);
  const head = el('div', 'rail-head'), shut = el('button', 'rail-close', '\u00d7'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close');
  head.append(el('b', '', 'Pages'), shut);
  dock.append(dockSecs, dockFind);
  let opener = null, mode = '', hushed = [];
  // The search sheet ends where the on-screen keyboard begins, so the results are never under it. The Pages sheet does the same
  // while one of its budget fields is typed in, and scrolls that field to its top.
  const vv = window.visualViewport;
  let scrolled = null;   // where the Pages sheet stood before the keyboard moved it
  function fit(){
    const open = vv && rail.classList.contains('open') && vv.scale < 1.01, room = open && keyboard();
    const box = document.activeElement, typed = box.tagName === 'INPUT' && rail.contains(box), typing = !!room && mode === 'secs' && typed;
    const on = (open && mode === 'find') || typing;
    rail.style.height = on ? vv.height + 'px' : ''; rail.style.top = on ? vv.offsetTop + 'px' : '';
    rail.style.bottom = typing ? 'auto' : ''; rail.style.maxHeight = typing ? 'none' : '';
    rail.classList.toggle('kb-low', on && typed && !!room && room.height < 400);
    if (typing) {
      if (scrolled === null) scrolled = rail.scrollTop;
      const under = head.offsetHeight ? head.getBoundingClientRect().bottom : rail.getBoundingClientRect().top;
      rail.scrollTop += box.getBoundingClientRect().top - under - 8;
    } else if (scrolled !== null) { rail.scrollTop = scrolled; scrolled = null; }
  }
  rail.addEventListener('focusin', fit); rail.addEventListener('focusout', () => setTimeout(fit, 80));
  function open(m){
    if (wide.matches) return;
    const was = rail.classList.contains('open');
    if (!was) opener = document.activeElement;
    mode = m;
    rail.classList.toggle('find', m === 'find'); rail.classList.add('open'); rail.inert = false;
    rail.setAttribute('aria-label', m === 'find' ? 'Search the guide' : FILTERS ? 'Pages and filters' : 'Pages');
    shade.hidden = false; document.documentElement.classList.add('rail-open');
    // The page behind can't be scrolled or reached with the keyboard while a sheet is open.
    if (!was) { hushed = [...document.body.children].filter(n => n !== rail && n !== shade && n.tagName !== 'SCRIPT' && !n.inert); hushed.forEach(n => { n.inert = true; }); }
    dockSecs.setAttribute('aria-expanded', String(m !== 'find')); dockFind.setAttribute('aria-expanded', String(m === 'find'));
    fit();
    if (m === 'find') { rq.focus(); rq.select(); }
    else { showHere(); (part ? part.head : shut).focus(); }
  }
  // Closing puts the keyboard back where it was, unless the reader chose somewhere to go.
  function close(back){
    if (!rail.classList.contains('open')) return;
    rail.classList.remove('open'); shade.hidden = true; document.documentElement.classList.remove('rail-open');
    hushed.forEach(n => { n.inert = false; }); hushed = [];
    dockSecs.setAttribute('aria-expanded', 'false'); dockFind.setAttribute('aria-expanded', 'false');
    fit(); layout();
    if (back !== false && opener && opener.focus) opener.focus({preventScroll: true});
    opener = null;
  }
  // On a wide window the rail is part of the page. On a narrow one it is a sheet: a dialog while open, and out of the
  // tab order while closed. The filters sit under the search box in the rail and under the pages in the sheet.
  function layout(){
    const w = wide.matches;
    if (w && rail.classList.contains('open')) close(false);
    if (w) { rail.removeAttribute('role'); rail.removeAttribute('aria-modal'); rail.setAttribute('aria-label', 'Search, pages and filters'); rail.inert = false; }
    else { rail.setAttribute('role', 'dialog'); rail.setAttribute('aria-modal', 'true'); if (!rail.classList.contains('open')) rail.inert = true; }
    const before = w ? res : null;
    if (tools.parentNode !== rail || tools.nextElementSibling !== before) rail.insertBefore(tools, before);
    track();
  }
  dockSecs.setAttribute('aria-expanded', 'false'); dockFind.setAttribute('aria-expanded', 'false');
  dockSecs.addEventListener('click', () => open('secs'));
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nav]'); if (b) open(b.dataset.nav); });
  dockFind.addEventListener('click', () => open('find'));
  shut.addEventListener('click', () => close());
  shade.addEventListener('click', () => close());
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && rail.classList.contains('open')) { e.preventDefault(); close(); return; }
    // "/" goes to the search box from anywhere, unless the reader is typing in a field or has a window open over the page.
    if (e.key !== '/' || document.querySelector('.watch3d-zoom.full,html[data-full="yes"]') || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (wide.matches) { rq.focus(); rq.select(); } else open('find');
  });
  wide.addEventListener('change', layout);
  watchKeyboard(fit);

  rail.append(head, find, res, hint, secs, said);
  document.body.append(rail, shade, dock);
  layout(); syncTools(); build();

  // Redraw the lists and the search index when the page behind them changes: its data drawn, a filter or page changed
  // in the picks or the brand list, the map arriving or giving up.
  let again = 0;
  const rebuild = () => { clearTimeout(again); again = setTimeout(() => { syncTools(); build(); }, 60); };
  for (const ev of ['wbm-index', 'wbm-picks', 'wbm-section']) document.addEventListener(ev, rebuild);
  // A list grew at its end: its places are the same, and some of them are on the page now.
  document.addEventListener('wbm-grown', () => { if (!part) return; part.items.forEach(i => { i.target = i.target || i.node(); }); part.live = part.items.filter(i => i.target); track(); });
  const watch = new MutationObserver(rebuild);
  for (const id of ['map']) if ($(id)) watch.observe($(id), {attributes: true, attributeFilter: ['hidden']});
  addEventListener('scroll', track, {passive: true});
  addEventListener('resize', track);
  addEventListener('load', rebuild);
  // For main.js, when an address names a pick, or a model line under a brand.
  return {toPick, toModel: (slug, i) => { const x = mod.brands.BRAND_INDEX.bySlug(slug); if (x) return toModel(x.r[0], i); }};
}
