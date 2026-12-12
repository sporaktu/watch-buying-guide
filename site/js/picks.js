// The picks: the cards, their filter, and their pages. Drawn when the section first comes near the screen (sections.js).
import { PICKS, FOOT, PF_NOTE } from './data/picks.js';
import { HOW, PICK_HOW, PICK_WHY } from './data/reasons.js';
import { $, esc } from './util.js';
import { photoAttrs } from './photo.js';
import { openShot, windows } from './windows.js';
import { pager, readPage, pageText, clampPages } from './pager.js';
import { setHash, hashOf } from './sections.js';
export { PICKS, HOW };

const days = h => h >= 110 ? 'About 5 days' : h >= 66 ? 'About 3 days' : h >= 46 ? 'About 2 days' : 'About a day and a half';
const link = (l) => l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a>` : esc(l.name);

// "hard" is only set on the extra tough picks: what the case is hardened with, and how hard the maker says it is.
// "lug", "band", "adjust" and "strap" describe what holds the watch on: the width between the lugs, the bracelet, whether its length changes by hand, and the strap's buckle.
// "adjust" starts with "Yes" exactly when the pick has the "easy" tag, and "strap" starts with "Folding clasp" exactly when it has the "fold" tag.
const SPEC=[["case","Case"],["hard","Hardening"],["water","Water resistance"],["crystal","Crystal"],["lug","Strap width"],["band","Bracelet"],["adjust","Sizing by hand"],["strap","Strap and buckle"]];
// Everything a card says about a pick. The window a photo opens (below) shows the same thing beside a larger photo.
export function cardBody(p){
  const pct = Math.min(100, p.reserveH / 120 * 100), sp = p.specs || {};
  // The how-to text lives in reasons.js.
  const lab = document.documentElement.classList.contains('has-lab');      // set (sections.js) when the working models can show
  const how = (PICK_HOW[p.key] || []).filter(([k]) => HOW[k]);
  return `<div class="body">
      <p class="maker">${esc(p.brand)}<span>${esc(p.origin)}</span></p>
      <h3>${esc(p.model)}</h3>
      <p class="price">${esc(p.price)}<small>${esc((p.priceNote || '').trim())}</small></p>
      <dl class="specs">
        ${sp.movement ? `<div class="movement"><dt>Movement</dt><dd>${esc(sp.movement)}<small>${esc(sp.movementNote || '')}</small></dd></div>` : ''}
        <div class="reserve"><dt>Power reserve</dt><dd>${p.reserveH} hours<span>${days(p.reserveH).toLowerCase()}</span>
          <div class="gauge" role="img" aria-label="${p.reserveH} of 120 hours; the red mark is three days"><i style="width:${pct}%"></i><b style="left:${72/120*100}%"></b></div></dd></div>
        ${SPEC.filter(([k]) => sp[k]).map(([k,l]) => `<div><dt>${l}</dt><dd>${esc(sp[k])}</dd></div>`).join('')}
      </dl>
      <p class="why">${esc(p.why)}</p>
      ${PICK_WHY[p.key] ? `<p class="picked"><b>Why we picked it</b>${esc(PICK_WHY[p.key])}</p>` : ''}
      <ul class="chips">${p.chips.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
      ${how.length ? `<details class="buy how">
        <summary>How to use it</summary>
        <dl>${how.map(([k, note]) => `<div><dt>${esc(HOW[k].n)}</dt><dd><p>${esc(HOW[k].how)}</p><p><b>In real life</b>${esc(HOW[k].eg)}</p>${note ? `<p><b>On this watch</b>${esc(note)}</p>` : ''}${HOW[k].demo && lab ? `<p class="try"><a href="#lab-${esc(HOW[k].demo)}">Try it on a working model</a></p>` : ''}</dd></div>`).join('')}</dl>
      </details>` : ''}
      <details class="buy">
        <summary>Where to buy</summary>
        <dl>
          <div><dt>Buy new (safest)</dt><dd><ul>${p.buy.map(b=>`<li>${link(b)}${b.note?`, ${esc(b.note)}`:''}</li>`).join('')}</ul></dd></div>
          <div><dt>Discount sites (grey market)</dt><dd><span class="flag ${p.greyOk?'ok':'no'}">${p.greyOk?"Maker's warranty":'Shop warranty only'}</span>${esc(p.grey)}</dd></div>
          <div><dt>Second hand</dt><dd>${esc(p.used)}</dd></div>
          <div><dt>Brand's website</dt><dd>${link(p.site)}</dd></div>
        </dl>
      </details>
    </div>`;
}
function card(p){
  const alt = esc(p.brand + ' ' + p.model);
  return `<article class="card" data-key="${esc(p.key)}">
    <div class="photo">${p.img ? `<button type="button" class="zoom" data-pick="${esc(p.key)}" aria-label="${alt}: larger photo and full details"><img ${photoAttrs(p.img, 'pick')} alt="${alt}" loading="lazy" decoding="async" width="800" height="600"></button>` : `<span class="nophoto">Photo on the brand's website</span>`}</div>
    ${cardBody(p)}
  </article>`;
}
// Case width in mm, from the case spec ("41 mm steel" is 41). 41mm and up is for larger wrists. A pick with a Chronograph chip is a chronograph, and one with a GMT chip shows a second time zone.
PICKS.forEach(p => { p.mm = parseFloat((p.specs||{}).case) || 0; if (p.mm >= 41 && !(p.tags||[]).includes('big')) (p.tags = p.tags || []).push('big');
  if ((p.chips||[]).some(c => /chronograph/i.test(c)) && !(p.tags||[]).includes('chrono')) (p.tags = p.tags || []).push('chrono');
  if ((p.chips||[]).some(c => /\bGMT\b/.test(c)) && !(p.tags||[]).includes('travel')) (p.tags = p.tags || []).push('travel');
  // Hand-wound, and a see-through case back, are read from the movement and crystal specs.
  const sp = p.specs || {}, add = t => { if (!(p.tags = p.tags || []).includes(t)) p.tags.push(t); };
  if (/^hand-wound/i.test(sp.movementNote || '')) add('manual');
  if (/see-through|display back|front and back/i.test(sp.crystal || '')) add('caseback'); });

// A pick's brandKey is the name of its row in the index. Two brands are spelled differently in the picks, so they are matched here.
const PICK_ROW = {"NOMOS":"Nomos", "Grand Seiko":"Grand Seiko mechanical"};
PICKS.forEach(p => { p.row = PICK_ROW[p.brandKey] || p.brandKey; });

// The filter buttons over the cards.
export const PF = [["all","All"],["big","41mm and up"],["manual","Hand-wound"],["caseback","See-through back"],["chrono","Chronograph"],["travel","Second time zone"],["tough","Extra tough"],["long","Runs 65+ hours"],["accurate","Chronometer"],["easy","Adjusts by hand"],["fold","Folding-clasp strap"],["light","Light dial"],["budget","Under $1,500"],["bronze","Bronze case"]];
const SIZE = 12;          // cards to a page
let pf = 'all', pages = {a: 1, b: 1}, on = false;
try { pf = localStorage.getItem('wbm-pf') || 'all'; } catch(e) {}
if (!PF.some(([k]) => k === pf)) pf = 'all';
// The picks the filter keeps, in the order they are shown: the core picks, then the ones worth stretching for.
export function list(){
  const l = PICKS.filter(p => pf === 'all' || (p.tags || []).includes(pf));
  return l.filter(p => p.tier !== 'step-up').concat(l.filter(p => p.tier === 'step-up'));
}
export const params = () => ({f: pf === 'all' ? '' : pf, page: pageText(pages)});
// A page link always names its page, so the link to page 1 shows page 1 rather than keeping the pages shown now.
const href = page => hashOf('picks', {f: pf === 'all' ? '' : pf, page});
// grow: "Show more" added a page at the end, so only its cards are added, and the ones above stay as the reader left them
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
  const box = $('pickPager');
  if (box) pager(box, {total: all.length, size: SIZE, pages, href, noun: 'picks'});
  document.dispatchEvent(new Event('wbm-picks'));
}
const card$ = key => document.querySelector(`#picks .card[data-key="${CSS.escape(key)}"]`);

export function init(){
  if (on) return;
  on = true;
  document.querySelectorAll('.npicks').forEach(el => { el.textContent = PICKS.length; });
  $('pfilter').innerHTML = PF.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === pf}">${l}</button>`).join('');
  $('pfilter').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pf = b.dataset.k; pages = {a: 1, b: 1};
    try { localStorage.setItem('wbm-pf', pf); } catch(e) {}
    draw(); setHash('picks', params());
  });
  // "Show more" adds the next page under the cards shown, and the keyboard moves to the first new card.
  const box = $('pickPager');
  if (box) box.addEventListener('click', e => {
    if (!e.target.closest('[data-more]')) return;
    const first = pages.b * SIZE;
    pages = {a: pages.a, b: pages.b + 1};
    draw(true); setHash('picks', params());
    const c = card$(list()[first].key);
    if (c) { c.tabIndex = -1; c.addEventListener('blur', () => c.removeAttribute('tabindex'), {once: true}); c.focus({preventScroll: true}); }
  });
  if (windows) document.addEventListener('click', e => {
    const z = e.target.closest('.zoom[data-pick]'); if (!z) return;
    const p = PICKS.find(q => q.key === z.dataset.pick); if (!p) return;
    const alt = esc(p.brand + ' ' + p.model);
    openShot(`<div class="shot-grid"><div class="photo"><img ${photoAttrs(p.img, 'shot')} alt="${alt}" width="800" height="600"></div>${cardBody(p)}</div>`, p.brand + ' ' + p.model);
    document.querySelectorAll('#shot details.buy:not(.how)').forEach(d => { d.open = true; });
  });
  draw();
  $('foot').textContent = FOOT;
}
// Show what an address says (#picks?f=chrono&page=2). A filter the buttons don't have is All.
export function apply(q){
  const f = q.get('f') || 'all';
  pf = PF.some(([k]) => k === f) ? f : 'all';
  pages = readPage(q.get('page'));
  draw();
}
// Show one pick's card: the filter goes back to All if it hides the pick, and the page with the card is shown. Returns the card.
export function show(p){
  let moved = false;
  if (pf !== 'all' && !(p.tags || []).includes(pf)) { pf = 'all'; moved = true; try { localStorage.setItem('wbm-pf', pf); } catch(e) {} }
  const at = Math.floor(list().indexOf(p) / SIZE) + 1;
  if (at < pages.a || at > pages.b) { pages = {a: at, b: at}; moved = true; }
  if (moved) { draw(); setHash('picks', params()); }
  return card$(p.key);
}
// The card for a pick, if it is on the page now.
export const cardOf = p => card$(p.key);
