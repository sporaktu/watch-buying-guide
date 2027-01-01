// The picks page: the cards, their filter, and their pages.
import { $, esc, quietFocus, SITE_BASE } from './util.js';
import { photoAttrs, creditHtml } from './photo.js';
import { openShot, windows } from './windows.js';
import { pager, readPage, pageText, clampPages } from './pager.js';
import { setAddress, urlOf } from './sections.js';
import { pathOf } from './pages.js';
import { data } from './data.js';
import { tagPick } from './tags.js';
import { makeCool } from './cool.js';
import { makeSteel } from './steel.js';
import { parseProsePrices, showRateNote, usdHtml, usdPriceNoteHtml } from './usd.js';
import { priceFromWords } from './pay.js';
import { payNode } from './pay-view.js';

// data/picks.json: the picks, the note under the cards, the filter buttons over them ([id, label]) and the note each
// filter shows, the brand-list row of a pick whose brand is named differently there, why each pick is there and how to
// use it, and what each function those how-tos name does.
const [D, COOL, STEEL] = await Promise.all([
  data('picks'),
  data('movements').then(makeCool, e => { console.warn('No marks for cool movements.', e); return makeCool({}); }),
  data('steel').then(makeSteel, e => { console.warn('No marks for 904L steel.', e); return makeSteel({}); }),
]);
export const PICKS = D.picks, HOW = D.functions, PF = D.filters;
const FOOT = D.foot, PF_NOTE = D.notes, PICK_ROW = D.rows, PICK_WHY = D.why, PICK_HOW = D.how;

const days = h => h >= 110 ? 'About 5 days' : h >= 66 ? 'About 3 days' : h >= 46 ? 'About 2 days' : 'About a day and a half';
const link = (l) => l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a>` : esc(l.name);

// "hard" is only set on the extra tough picks: what the case is hardened with, and how hard the maker says it is.
// "lug", "band", "adjust" and "strap" describe what holds the watch on: the width between the lugs, the bracelet, whether its length changes by hand, and the strap's buckle.
// "battery" is a quartz pick's, which has no reserveH and so no power reserve on its card.
// "adjust" starts with "Yes" exactly when the pick has the "easy" tag, and "strap" starts with "Folding clasp" exactly when it has the "fold" tag.
const SPEC=[["battery","Battery"],["case","Case"],["hard","Hardening"],["water","Water resistance"],["crystal","Crystal"],["lug","Lug width"],["band","Bracelet"],["adjust","Micro-adjust"],["strap","Strap and clasp"]];
// A pick that is also built in 3D names the watch (watch3d) and, for one version of a family, its reference (watch3dRef).
const page3d = p => `${SITE_BASE}watch/${encodeURIComponent(p.watch3d)}/${p.watch3dRef ? `?ref=${encodeURIComponent(p.watch3dRef)}` : ''}`;
// The button on its picture that puts the live 3D watch in the photo's place (card3d.js), and the line that says how that goes.
const mark = (cls, d) => `<svg class="${cls}" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const MARKS = mark('to-photo', 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.500 8.500h.01') + mark('to-3d', 'M12 2.5l8.500 4.750v9.500L12 21.500l-8.500-4.750v-9.500zM3.500 7.250L12 12l8.500-4.750M12 12v9.500');
const view3d = (p, name) => p.watch3d ? `<button type="button" class="btn3d" data-watch3d="${esc(p.watch3d)}"${p.watch3dRef ? ` data-ref="${esc(p.watch3dRef)}"` : ''} data-page="${esc(page3d(p))}" data-name="${name}" aria-label="View in 3D: ${name}">${MARKS}<span>View in 3D</span></button><p class="vh" role="status"></p>` : '';
// The mark of a cool movement (cool.js), on a pick whose own version has one: a button that opens the 3D watch turned to it (card3d.js).
const coolOf = p => { const c = p.watch3d && COOL.of(p.watch3d, p.watch3dRef); return c && c.here ? c : null; };
const steelOf = p => p.watch3d ? STEEL.of(p.watch3d, p.watch3dRef) : null;
const coolMark = (p, name) => { const c = coolOf(p); return c ? `<button type="button" class="cool3d" aria-pressed="false" data-view="${c.view}" data-why="${esc(c.why)}" data-page="${esc(page3d(p) + (p.watch3dRef ? '&' : '?') + 'view=' + c.view)}" aria-label="${c.word}: ${name}. See it in 3D"><i class="jewel"></i>${c.word}</button>` : ''; };
// Everything a card says about a pick. The window a photo opens (below) shows the same thing beside a larger photo.
export function cardBody(p){
  const pct = Math.min(100, (p.reserveH || 0) / 120 * 100), sp = p.specs || {};
  const foreignPrice = parseProsePrices(p.price).length > 0;
  // The how-to text lives in reasons.js.
  const how = (PICK_HOW[p.key] || []).filter(([k]) => HOW[k]);
  const price = priceFromWords(p.price), sum = price && payNode({ ...price, state: p.state, direct: p.direct, offer: p.offer });
  return `<div class="body">
      <p class="maker">${esc(p.brand)}<span>${esc(p.origin)}</span></p>
      <h3>${esc(p.model)}</h3>
      <p class="price">${usdHtml(p.price)}<small>${usdPriceNoteHtml(p.priceNote, foreignPrice)}</small></p>${sum ? sum.outerHTML : ''}
      <dl class="specs">
        ${sp.movement ? `<div class="movement"><dt>Movement</dt><dd>${usdHtml(sp.movement)}<small>${usdHtml(sp.movementNote || '')}</small>${coolOf(p) ? `<small class="cool-why"><i class="jewel"></i>${esc(coolOf(p).why)}</small>` : ''}</dd></div>` : ''}
        ${p.reserveH ? `<div class="reserve"><dt>Power reserve</dt><dd>${p.reserveH} hours<span>${days(p.reserveH).toLowerCase()}</span>
          <div class="gauge" role="img" aria-label="${p.reserveH} of 120 hours. The red mark is three days."><i style="width:${pct}%"></i><b style="left:${72/120*100}%"></b></div></dd></div>` : ''}
        ${SPEC.filter(([k]) => sp[k]).map(([k,l]) => `<div><dt>${l}</dt><dd>${usdHtml(sp[k])}${k === 'case' && steelOf(p) ? `<small class="steel-why"><span class="tag st">${esc(steelOf(p).word)}</span> ${esc(steelOf(p).detail)}</small>` : ''}</dd></div>`).join('')}
      </dl>
      <p class="why">${usdHtml(p.why)}</p>
      ${PICK_WHY[p.key] ? `<p class="picked"><b>Why it’s here</b>${usdHtml(PICK_WHY[p.key])}</p>` : ''}
      <ul class="chips">${p.chips.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
      ${p.watch3d ? `<p class="page3d"><a href="${esc(page3d(p))}" aria-label="Open its 3D page: ${esc(p.brand + ' ' + p.model)}">Open its 3D page</a> for Configure watch, View on wrist and more.</p>` : ''}
      ${how.length ? `<details class="buy how">
        <summary>How to use it</summary>
        <dl>${how.map(([k, note]) => `<div><dt>${esc(HOW[k].n)}</dt><dd><p>${esc(HOW[k].how)}</p><p><b>In real life</b>${esc(HOW[k].eg)}</p>${note ? `<p><b>On this watch</b>${usdHtml(note)}</p>` : ''}${HOW[k].demo ? `<p class="try"><a href="${SITE_BASE}${pathOf('lab')}#lab-${esc(HOW[k].demo)}">Try it on a working model</a></p>` : ''}</dd></div>`).join('')}</dl>
      </details>` : ''}
      <details class="buy">
        <summary>Where to buy</summary>
        <dl>
          <div><dt>Buy new (safest)</dt><dd><ul>${p.buy.map(b=>`<li>${link(b)}${b.note?`, ${usdHtml(b.note)}`:''}</li>`).join('')}</ul></dd></div>
          <div><dt>Grey market</dt><dd><span class="flag ${p.greyOk?'ok':'no'}">${p.greyOk?"Maker's warranty":'Shop warranty only'}</span>${usdHtml(p.grey)}</dd></div>
          <div><dt>Used</dt><dd>${usdHtml(p.used)}</dd></div>
          <div><dt>Brand's website</dt><dd>${link(p.site)}</dd></div>
        </dl>
      </details>
    </div>`;
}
function card(p){
  const alt = esc(p.brand + ' ' + p.model);
  return `<article class="card" data-key="${esc(p.key)}">
    <div class="photo">${p.img ? `<button type="button" class="zoom" data-pick="${esc(p.key)}" aria-label="${alt}: larger photo and full details"><img ${photoAttrs(p.img, 'pick')} alt="${alt}" loading="lazy" decoding="async" width="800" height="600"></button>${creditHtml(p.img, p.brand, p.site && p.site.url)}` : `<span class="nophoto">Photo on the brand's website</span>`}${view3d(p, alt)}${coolMark(p, alt)}</div>
    ${cardBody(p)}
  </article>`;
}
PICKS.forEach(p => tagPick(p, STEEL));

// A pick's brandKey is the name of its row in the index. Two brands are spelled differently in the picks, so they are matched here.
PICKS.forEach(p => { p.row = PICK_ROW[p.brandKey] || p.brandKey; });

const SIZE = 12;          // cards to a page
let pf = 'all', pages = {a: 1, b: 1}, on = false, end = null;   // end: what is under the list (pager.js)
try { pf = localStorage.getItem('wbm-pf') || 'all'; } catch(e) {}
if (!PF.some(([k]) => k === pf)) pf = 'all';
// Money no object ($15,000 and up) has a filter of its own, and those picks are in no other list and not in the count.
const keeps = p => p.tier === 'nolimit' ? pf === 'nolimit' : pf === 'all' || (p.tags || []).includes(pf);
// The picks the filter keeps, in the order they are shown: the core picks, then the ones worth stretching for.
export function list(){
  const l = PICKS.filter(keeps);
  return l.filter(p => p.tier !== 'step-up').concat(l.filter(p => p.tier === 'step-up'));
}
export const params = () => ({f: pf === 'all' ? '' : pf, page: pageText(pages)});
// A link always names its pages, so the one to page 1 shows page 1 rather than keeping the pages shown now.
const href = page => urlOf('picks', {f: pf === 'all' ? '' : pf, page});
// grow: a page was added at the end, so only its cards are added, and the ones above stay as the reader left them
// (a "Where to buy" opened, a photo loaded).
function draw(grow){
  grow = grow === true;
  $('pfilter').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === pf));
  const note = $('pickNote');
  if (note) { note.innerHTML = PF_NOTE[pf] || ''; note.hidden = !PF_NOTE[pf]; }
  const all = list();
  pages = clampPages(pages, Math.ceil(all.length / SIZE));
  const from = grow ? (pages.b - 1) * SIZE : (pages.a - 1) * SIZE;
  const shown = all.slice(from, pages.b * SIZE);
  const core = shown.filter(p => p.tier !== 'step-up'), step = shown.filter(p => p.tier === 'step-up');
  if (grow) {
    $('pickGrid').insertAdjacentHTML('beforeend', core.map(card).join(''));
    $('stepGrid').insertAdjacentHTML('beforeend', step.map(card).join(''));
  } else {
    $('pickGrid').innerHTML = core.map(card).join('');
    $('stepGrid').innerHTML = step.map(card).join('');
  }
  $('stepHead').hidden = !$('stepGrid').children.length;
  $('pickEmpty').hidden = !!all.length;
  end.draw(all.length, grow);
  document.dispatchEvent(new Event(grow ? 'wbm-grown' : 'wbm-picks'));
}
const card$ = key => document.querySelector(`#picks .card[data-key="${CSS.escape(key)}"]`);

export function init(){
  if (on) return;
  on = true;
  document.querySelectorAll('.npicks').forEach(el => { el.textContent = PICKS.filter(p => p.tier !== 'nolimit').length; });
  $('pfilter').innerHTML = PF.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === pf}">${l}</button>`).join('');
  $('pfilter').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pf = b.dataset.k; pages = {a: 1, b: 1};
    try { localStorage.setItem('wbm-pf', pf); } catch(e) {}
    draw(); setAddress('picks', params());
  });
  end = pager($('pickPager'), {above: $('pickGrid'), size: SIZE, noun: 'picks', href, run: () => pages,
    more(filling){ pages = {a: pages.a, b: pages.b + 1}; draw(true); if (!filling) setAddress('picks', params()); },
    focus(){ const p = list()[(pages.b - 1) * SIZE], c = p && card$(p.key); if (c) quietFocus(c); }});
  // If card3d.js does not arrive, the watch's own page opens in its place.
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn3d[data-watch3d],.cool3d'); if (!b) return;
    import('./card3d.js').then(m => (b.matches('.cool3d') ? m.toggleCool : m.toggle)(b), err => { console.warn('card3d.js did not arrive.', err); location.href = b.dataset.page; });
  });
  if (windows) document.addEventListener('click', e => {
    const z = e.target.closest('.zoom[data-pick]'); if (!z) return;
    const p = PICKS.find(q => q.key === z.dataset.pick); if (!p) return;
    const alt = esc(p.brand + ' ' + p.model);
    openShot(`<div class="shot-grid"><div class="photo"><img ${photoAttrs(p.img, 'shot')} alt="${alt}" width="800" height="600">${creditHtml(p.img, p.brand, p.site && p.site.url)}${view3d(p, alt)}${coolMark(p, alt)}</div>${cardBody(p)}</div>`, p.brand + ' ' + p.model);
    document.querySelectorAll('#shot details.buy:not(.how)').forEach(d => { d.open = true; });
  });
  draw();
  $('foot').textContent = FOOT;
  showRateNote(document.querySelector('#picks .key-fold'));
}
// Show what an address says (/picks/?f=chrono&page=1-2). It is done when every page the address names is there. A filter the buttons don't have is All.
export function apply(q){
  const f = q.get('f') || 'all';
  pf = PF.some(([k]) => k === f) ? f : 'all';
  const {a, b} = readPage(q.get('page'));
  pages = {a, b: a};
  draw();
  return end.fill(b);
}
// Show one pick's card: if the filter hides the pick it goes back to All (or to Money no object), and the page with the card is shown. Returns the card.
export function show(p){
  let moved = false;
  if (!keeps(p)) { pf = p.tier === 'nolimit' ? 'nolimit' : 'all'; moved = true; try { localStorage.setItem('wbm-pf', pf); } catch(e) {} }
  const at = Math.floor(list().indexOf(p) / SIZE) + 1;
  if (at < pages.a || at > pages.b) { pages = {a: at, b: at}; moved = true; }
  if (moved) { draw(); setAddress('picks', params()); }
  return card$(p.key);
}
// The card for a pick, if it is on the page now.
export const cardOf = p => card$(p.key);
