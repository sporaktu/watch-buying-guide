// The brand list ("Brands"): its filters, its rows and their pages, and the data the brand map (map.js) reads. The data
// is worked out when this file loads. init() draws the list, on its page and on a brand's own page; the Brand map's page has
// the filters without the list, drawn by controls().
import { PICKS } from './picks.js';
import { $, esc, still, brandSlug, shareBase, SHARE_ICON, shareMeta, shareLink, quietFocus, parseSharePath, SITE_BASE } from './util.js';
import { photoAttrs, creditHtml } from './photo.js';
import { openShot, openLens, windows } from './windows.js';
import { pager, readPage, pageText, clampPages } from './pager.js';
import { setAddress, urlOf, listPage } from './sections.js';
import { PAGES } from './pages.js';
import { data } from './data.js';
import { showRateNote, usdHtml } from './usd.js';
import { keyboard, watchKeyboard } from './keyboard.js';

// data/brands.json: the price tiers and their rows ([name, country, what it's known for, typical new price, standout
// watch, note]), each brand's links and photo, its ratings, which brands are microbrands, why each is worth a look, and which
// brands make cases in 904L or a high-grade steel of their own;
// data/models.json: each brand's main model lines.
const [B, MODELS] = await Promise.all([data('brands'), data('models')]);
const TIERS = B.tiers, LINKS = B.links, RATINGS = B.ratings, MICRO = new Set(B.micro), WHY = B.why, STEEL = B.steel || {};
// status: brands that have stopped or are stopping, by name. was: the name a brand went by before, by the name it has now.
const STATUS = B.status || {}, WAS = B.was || {};

TIERS.forEach(t=>t.rows.forEach(r=>{const l=LINKS[r[0]]||{};r[6]=l.site||'';r[7]=l.model_url||'';r[8]=l.img||'';}));
const pickBrands = new Set(PICKS.map(p => p.row));
// "Typical new" as numbers: [low, high]. "$25,000+" has no upper end. Anything else (auction only) has no range.
function range(s){
  const m = /^\$([\d,]+)(?:–([\d,]+)|(\+))$/.exec(s);
  if (!m) return null;
  const lo = +m[1].replace(/,/g,'');
  return [lo, m[3] ? Infinity : +m[2].replace(/,/g,'')];
}
// Each price tier in dollars, [low, high]. "Independents" is a kind of maker, not a price, so it has none.
TIERS.forEach(t => { const m = /^Under \$([\d,]+)$/.exec(t.name); t.band = m ? [0, +m[1].replace(/,/g,'')] : range(t.name); });
const all = TIERS.flatMap(t => t.rows.map(r => {
  const [known,value,cred,cool,lines,unusual] = RATINGS[r[0]] || [0,0,0,0,0,0];
  const sum = value + cred + cool;
  // Worth a look is about the watches, never about fame: strong value plus respect and character. Never for one that has
  // stopped or is stopping.
  const status = STATUS[r[0]] || null;
  return {tier:t, r, known, value, cred, cool, lines, unusual:!!unusual, sum, rng:range(r[3]), status,
    // gone: there is nothing new from the brand to buy. A brand still closing down is not gone yet.
    gone: !!status && status.state !== 'closing', was: WAS[r[0]] || '',
    worth: !status && sum >= 12 && value >= 4, skip: sum > 0 && sum <= 6, picks: PICKS.filter(p => p.row === r[0])};
}));
// Recommended, what the list opens on: Worth a look, plus the brand of every pick.
all.forEach((x, i) => { x.i = i; x.rec = !x.status && (x.worth || x.picks.length > 0); });
// Desirable is about wanting one, never about price or fame: cred plus cool of 8 or more out of ten, the map's top two steps.
all.forEach(x => { x.desirable = x.cred + x.cool >= 8; });
// Three combined scores out of ten, one for each view of the map (map.js), each the sum of two marks out of five.
//   cost          5 for a typical price in the lowest price tier, 1 for the highest; none for a brand with no list price.
//                 The typical price is the middle of the range on a log scale, or the start of an open-ended one, as on the map.
//   desirability  cred and cool averaged.
//   value         the value rating.
const COST_CUTS = TIERS.filter(t => t.band).map(t => t.band[0]).filter(c => c > 0);
all.forEach(x => {
  const cost = !x.rng ? null : x.rng[1] === Infinity ? x.rng[0] : Math.sqrt(x.rng[0] * x.rng[1]);
  x.afford = cost == null ? 0 : 5 - COST_CUTS.filter(c => cost >= c).length;
  const des = (x.cred + x.cool) / 2, rated = x.sum > 0;
  x.cd = rated && x.afford ? x.afford + des : -1;
  x.cv = rated && x.afford ? x.afford + x.value : -1;
  x.vd = rated ? x.value + des : -1;
});
// Microbrands: notable and interesting small brands, the ones in MICRO (ratings.js) with Cred plus Cool of 7 or more.
all.forEach(x => { x.micro = MICRO.has(x.r[0]) && x.cred + x.cool >= 7; });
// Why a recommended brand is recommended, in a sentence or two (reasons.js). Shown on its row and under the map.
all.forEach(x => { x.why = WHY[x.r[0]] || ''; });
// The case steel, for the brands known to use 904L or a high-grade steel of their own: {level: '904L' or 'own', line},
// the line saying which steel and on which models. Shown as a tag on its row and its dot on the map, and under the map.
all.forEach(x => { const s = STEEL[x.r[0]]; x.steel = s ? {level: s[0], line: s[1]} : null; });
const STEEL_TAG = {'904L': '904L steel', own: 'High-grade steel'};
const steelTag = x => x.steel ? `<span class="tag st${x.steel.level === 'own' ? ' own' : ''}">${STEEL_TAG[x.steel.level]}</span>` : '';
// A brand's main model lines (models.js), shown under its row and in the panel under the map.
all.forEach(x => { x.models = MODELS[x.r[0]] || []; });
function modelsHtml(x){
  if (!x.models.length) return '';
  const li = (m, i) => `<li${m.pic ? ' class="pic"' : ''}>${m.pic ? `<button type="button" class="zoom" data-mb="${esc(x.r[0])}" data-mi="${i}" aria-label="${esc(x.r[0] + ' ' + m.name)}: larger photo and details"><img ${photoAttrs(m.pic, 'model')} alt="${esc(x.r[0] + ' ' + m.name)}" loading="lazy" decoding="async" width="600" height="600"></button>${creditHtml(m.pic, x.r[0], x.r[6])}` : ''}<span class="mn">${m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.name)}</a>` : esc(m.name)}</span>`+
    `<span class="mf">${[m.type && m.type[0].toUpperCase() + m.type.slice(1), m.sizes, m.movement, m.price].filter(Boolean).map(usdHtml).join(' · ')}</span>`+
    (m.desc ? `<span class="mdesc">${usdHtml(m.desc)}</span>` : '') + `</li>`;
  return `<details class="models"><summary>Main models<span>${x.models.length}</span></summary><ul>${x.models.map(li).join('')}</ul></details>`;
}
const lo = x => x.rng ? x.rng[0] : Infinity;
const by = k => (a,b) => b[k]-a[k] || b.sum-a.sum || a.r[0].localeCompare(b.r[0]);
const SORTS = [
  ["tier","Price tier",null],
  ["best","Best overall first",(a,b)=>b.worth-a.worth || b.sum-a.sum || b.value-a.value || a.r[0].localeCompare(b.r[0])],
  ["value","Best value first",by('value')],
  ["cred","Most respected first",by('cred')],
  ["cool","Coolest first",by('cool')],
  ["cd","Cost and desirability score",by('cd')],
  ["cv","Cost and value score",by('cv')],
  ["vd","Value and desirability score",by('vd')],
  ["known","Best known first",by('known')],
  ["hidden","Least known first",(a,b)=>!a.sum-!b.sum || a.known-b.known || b.sum-a.sum || a.r[0].localeCompare(b.r[0])],
  ["lines","Most models first",(a,b)=>b.lines-a.lines || a.r[0].localeCompare(b.r[0])],
  ["few","Fewest models first",(a,b)=>(a.lines||1e9)-(b.lines||1e9) || a.r[0].localeCompare(b.r[0])],
  ["price","Lowest price first",(a,b)=>lo(a)-lo(b) || a.r[0].localeCompare(b.r[0])],
  ["az","A to Z",(a,b)=>a.r[0].localeCompare(b.r[0])]
];
const SHOWS = [["rec","Recommended"],["desirable","Desirable"],["micro","Microbrands"],["unusual","Unusual"],["steel","Fine steel"],["all","All brands"]];
const SHOW0 = 'rec';   // the list and the map open on the recommended brands; All brands is one click away
const countries = [...new Set(all.map(x=>x.r[1]))].sort();
const SIZE = 24;       // brands to a page
let tier = 'all', sort = 'tier', show = SHOW0, pages = {a: 1, b: 1};
try { tier = localStorage.getItem('wbm-tier') || 'all'; } catch(e) {}
if (!TIERS.some(t => t.id === tier)) tier = 'all';
const saveTier = () => { try { localStorage.setItem('wbm-tier', tier); } catch(e) {} };
let tabs, showEl, sortEl, minEl, maxEl, qEl, sel, made = false, listed = false, end = null;   // end: what is under the list (pager.js)

// What the list shows, as the address says it (sections.js). Anything as the page opens is left out.
const num = s => /^\d+$/.test(s || '') ? s : '';
export const params = () => ({show: show === SHOW0 ? '' : show, tier: tier === 'all' ? '' : tier, sort: sort === 'tier' ? '' : sort,
  country: sel.value, min: num(minEl.value), max: num(maxEl.value), q: qEl.value.trim(), page: listed ? pageText(pages) : ''});
// A link always names its pages, so the one to page 1 shows page 1 rather than keeping the pages shown now.
const href = page => urlOf('brands', {...params(), page});
// Typing in the search box puts it in the address once the reader pauses.
let writeT = 0;
function write(later){
  clearTimeout(writeT);
  if (later) writeT = setTimeout(() => setAddress(listPage(), params()), 400); else setAddress(listPage(), params());
}
// The tab's title at an address the list, the map and a brand's page change to without a reload (WBMTitle, go.js).
window.WBMTitleOf = rel => {
  const m = /^brand\/([^/]+)\/$/.exec(rel), x = m && BRAND_INDEX.bySlug(decodeURIComponent(m[1]));
  return x ? x.r[0] : (PAGES.find(p => p.path === rel) || {}).title;
};
const brandUrl = slug => `${SITE_BASE}brand/${encodeURIComponent(slug)}/`;
function pushBrandPath(slug, push){
  clearTimeout(writeT);
  const target = slug ? brandUrl(slug) : urlOf('map', {...params(), page: ''});
  if (location.pathname + location.search === target && !location.hash) return;
  try {
    if (push) history.pushState({ wbmBrand: slug || '' }, '', target);
    else history.replaceState(history.state, '', target);
  } catch (e) {}
  window.WBMTitle();
}
addEventListener('popstate', () => clearTimeout(writeT));
// With a phone's keyboard up for the search or the budget, the list they filter is far below, or, on the map's page, there is
// none. So the box goes to the top of what the keyboard leaves and the brands it keeps are listed under it (.kb-hits).
function findsUnder(boxes){
  let panel = null, stop = null;
  const foot = document.createElement('div');   // room to scroll a box near the end of a short page up to the top
  function draw(){
    const more = tail[0], rest = more ? `<button type="button">${more} more in the full list</button>` : '';
    panel.innerHTML = BRAND_INDEX.order.map(x => `<a href="${brandUrl(brandSlug(x.r[0]))}" data-b="${x.i}"><b>${esc(x.r[0])}</b><span>${esc(x.r[1])} · ${usdHtml(x.r[3])}</span></a>`).join('')
      + (BRAND_INDEX.order.length ? '' : '<p>No brands match.</p>') + rest;
    panel.scrollTop = 0;
  }
  function place(){
    const box = document.activeElement, room = boxes.includes(box) && keyboard();
    if (!room) { if (panel) panel.hidden = true; foot.remove(); return; }
    if (!panel) {
      panel = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'kb-hits', hidden: true}));
      panel.addEventListener('mousedown', e => e.preventDefault());   // the keyboard stays while a finger is on the list
      panel.addEventListener('click', e => {
        if (e.target.closest('button')) { showEl.querySelector('[data-k="all"]').click(); draw(); return; }
        const a = e.target.closest('a'); if (!a) return;
        e.preventDefault(); document.activeElement.blur(); panel.hidden = true;
        BRAND_INDEX.reveal(all.find(x => x.i === +a.dataset.b), false);
      });
    }
    if (!foot.isConnected) { foot.style.height = `${document.documentElement.clientHeight}px`; document.body.append(foot); }
    const off = box.getBoundingClientRect().top - room.top - 8;
    if (Math.abs(off) > 4) scrollBy({top: off, behavior: 'instant'});
    if (panel.hidden) { draw(); panel.hidden = false; }
    const top = box.getBoundingClientRect().bottom + 6;
    panel.style.top = `${top}px`; panel.style.height = `${Math.max(0, room.top + room.height - top)}px`;
  }
  boxes.forEach(box => {
    box.addEventListener('focus', () => { stop = stop || watchKeyboard(place); place(); });
    box.addEventListener('blur', () => { if (stop) stop(); stop = null; if (panel) panel.hidden = true; foot.remove(); });
    box.addEventListener('input', () => { if (panel && !panel.hidden) { draw(); place(); } });
  });
}
// A change to the filters starts the list again at its first page.
function changed(later){ pages = {a: 1, b: 1}; render(); write(later); }

// The filters' controls. The floating bar copies them, so they can be drawn before the list itself is.
export function controls(){
  if (made) return;
  made = true;
  sel = $('country'); tabs = $('tabs'); showEl = $('show'); sortEl = $('sort'); minEl = $('pmin'); maxEl = $('pmax'); qEl = $('q');
  sel.innerHTML = `<option value="">All countries</option>` + countries.map(c=>`<option>${esc(c)}</option>`).join('');
  tabs.innerHTML = [`<button data-t="all">All<span>${all.length}</span></button>`]
    .concat(TIERS.map(t=>`<button data-t="${t.id}">${esc(t.name)}<span>${t.rows.length}</span></button>`)).join('');
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; tier = b.dataset.t; if (tier !== 'all') minEl.value = maxEl.value = ''; saveTier(); changed(); });
  showEl.innerHTML = SHOWS.map(([k,l])=>`<button type="button" data-k="${k}">${l}<span>${k==='all'?all.length:all.filter(x=>x[k]).length}</span></button>`).join('');
  showEl.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; show = b.dataset.k; changed(); });
  sortEl.innerHTML = SORTS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
  sortEl.addEventListener('change', () => { sort = sortEl.value; changed(); });
  // A dollar range replaces the price-tier tab, so the two can't contradict each other.
  [minEl,maxEl].forEach(el => el.addEventListener('input', () => { if (minEl.value || maxEl.value) tier = 'all'; changed(true); }));
  qEl.addEventListener('input', () => changed(true));
  sel.addEventListener('change', () => changed());
  findsUnder([qEl, minEl, maxEl]);
  $('reset').addEventListener('click', () => {
    tier = 'all'; show = SHOW0; sort = sortEl.value = 'tier'; minEl.value = maxEl.value = ''; qEl.value = ''; sel.value = '';
    saveTier(); changed();
  });
  render();
  showRateNote(document.querySelector('#index .page-head'));
}

const METERS = [['known','Known'],['value','Value'],['cred','Cred'],['cool','Cool']];
function meters(x){
  if (!x.sum) return '<span class="m">Not rated yet</span>';   // no ratings: say so, not four empty bars
  return `<span class="m" role="img" aria-label="${METERS.map(([k,l])=>`${l} ${x[k]} of 5`).join(', ')}">${METERS.map(([k,l])=>`<span class="mr"><i>${l}</i><b class="pips v${x[k]}"></b></span>`).join('')}</span>`;
}
const SCORES = [['cd','Cost and desirability'],['cv','Cost and value'],['vd','Value and desirability']];
function scores(x){
  if (x.vd < 0) return '';
  return `<span class="cs">${SCORES.map(([k,l]) => `<span>${l}<b>${x[k] < 0 ? '–' : x[k]}</b>${x[k] < 0 ? ' <small>no list price</small>' : ' <small>of 10</small>'}</span>`).join('')}</span>`;
}
function brandShareData(x){
  const r = x.r, sl = brandSlug(r[0]);
  return {
    title: r[0],
    text: `${r[2]} (${[r[1], r[3], x.status && x.status.label].filter(Boolean).join(' · ')}).`,
    url: shareBase() + 'brand/' + encodeURIComponent(sl) + '/',
  };
}
function rowHtml(x){
  const r = x.r, sl = brandSlug(r[0]), sm = shareMeta(r[0]);
  return `<div class="row${x.worth?' worth':''}${x.skip?' skip':''}${x.gone?' gone':''}" data-b="${x.i}"><span class="t">${r[8]?`<img ${photoAttrs(r[8], 'brand')} alt="" loading="lazy" decoding="async" width="176" height="176">${creditHtml(r[8], r[0], r[6])}`:''}</span><span class="n">${r[6]?`<a href="${esc(r[6])}" target="_blank" rel="noopener">${esc(r[0])}</a>`:esc(r[0])}${x.status?`<span class="tag gone">${esc(x.status.label)}</span>`:''}${x.worth?`<span class="tag w">Worth a look</span>`:''}${pickBrands.has(r[0])?`<span class="tag pk">Pick</span>`:''}${x.unusual?`<span class="tag u">Unusual</span>`:''}${steelTag(x)}<button type="button" class="copy-link share-btn row-copy" data-copy-brand="${esc(sl)}" aria-label="${esc(sm.name)}" title="${esc(sm.name)}">${SHARE_ICON}<span class="share-lbl">${sm.label}</span></button>${r[5]?`<span class="note">${usdHtml(r[5])}</span>`:''}</span><span class="c">${esc(r[1])}</span><span class="k">${esc(r[2])}</span>${meters(x)}<span class="p">${usdHtml(r[3])}${x.gone?'<small>when it was sold new</small>':x.lines?`<small>about ${x.lines} model line${x.lines===1?'':'s'}</small>`:''}</span><span class="s">${r[7]?`<a href="${esc(r[7])}" target="_blank" rel="noopener">${esc(r[4])}</a>`:esc(r[4])}</span>${scores(x)}${x.status&&x.status.note?`<span class="y"><b>${esc(x.status.label)}</b>${usdHtml(x.status.note)}</span>`:''}${x.steel?`<span class="y stl"><b>Steel</b>${usdHtml(x.steel.line)}</span>`:''}${x.why?`<span class="y"><b>${x.worth?'Why it’s worth a look':x.rec?'Why it’s here':'My take'}</b>${usdHtml(x.why)}</span>`:''}${modelsHtml(x)}</div>`;
}
// The rows after the last page: what they depend on is as the last drawing left it.
let tail = [0, ''];
function grow(filling){
  pages = {a: pages.a, b: pages.b + 1};
  rows(BRAND_INDEX.order, ...tail, true);
  // A brand's own page keeps its address until the reader changes a filter; main.js keeps the run with the step instead.
  // While fill() is rebuilding a saved run on reload/back, keep the target address intact until follow() finishes.
  if (!filling && parseSharePath().kind !== 'brand') write();
  document.dispatchEvent(new Event('wbm-grown'));
}
function render(){
  const q = qEl.value.trim().toLowerCase();
  // A search looks through every brand: someone typing a name wants that brand, recommended or not. While it lasts the
  // Show buttons read All brands, and the Show choice comes back when the search is cleared.
  const shown = q ? 'all' : show;
  // The tier counts follow the Show choice, so a tier with nothing recommended says 0 before it is chosen.
  tabs.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.t === tier);
    b.querySelector('span').textContent = all.filter(x => (b.dataset.t === 'all' || x.tier.id === b.dataset.t) && (shown === 'all' || x[shown])).length; });
  showEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === shown));
  const c = sel.value;
  const hasMin = minEl.value !== '', hasMax = maxEl.value !== '';
  const mn = hasMin ? Math.max(0, +minEl.value) : 0, mx = hasMax ? Math.max(0, +maxEl.value) : Infinity;
  const wide = all.filter(x =>
    (tier === 'all' || x.tier.id === tier) &&
    (!c || x.r[1] === c) &&
    (!q || (x.r.slice(0,6).join(' ') + ' ' + x.was + ' ' + (x.status ? x.status.label : '') + ' ' + x.models.map(m => m.name).join(' ')).toLowerCase().includes(q)) &&
    (!(hasMin || hasMax) || (x.rng && x.rng[0] <= mx && x.rng[1] >= mn)));
  const list = shown === 'all' ? wide : wide.filter(x => x[shown]);
  const cmp = SORTS.find(s => s[0] === sort)[2];
  // The list's order: sorted, or by price tier with each tier's name over its brands when every tier is shown.
  const order = cmp ? list.slice().sort(cmp) : TIERS.flatMap(t => list.filter(x => x.tier === t));
  pages = clampPages(pages, Math.ceil(order.length / SIZE));
  $('count').textContent = `${list.length} of ${all.length} brands`;
  BRAND_INDEX.shown = new Set(list);
  BRAND_INDEX.band = hasMin || hasMax ? [mn, mx] : tier === 'all' ? null : TIERS.find(t => t.id === tier).band;
  BRAND_INDEX.order = order;
  BRAND_INDEX.named = !cmp && tier === 'all';
  // The way to the same brands on the other page: the list from the map, and the map from the list.
  const other = $('otherView');
  if (other) other.href = urlOf(listPage() === 'map' ? 'brands' : 'map', {...params(), page: ''});
  tail = [wide.length - list.length, SHOWS.find(s => s[0] === shown)[1].toLowerCase()];
  if (listed) rows(order, ...tail);
  document.dispatchEvent(new Event('wbm-index'));
}
// The rows on the pages shown. A page that starts part-way through a price tier repeats the tier's name.
// grow: a page was added at the end, so only its rows are added, and the ones above stay as the reader left them
// (a brand's Main models opened, its photo loaded).
function rows(order, more, label, grow){
  const from = grow ? (pages.b - 1) * SIZE : (pages.a - 1) * SIZE;
  let html = grow ? '' : `<div class="row head"><span></span><span>Brand</span><span>From</span><span>Known for</span><span>Ratings</span><span>Typical new</span><span>Standout watch</span></div>`;
  let at = grow && from > 0 ? order[from - 1].tier : null;
  for (const x of order.slice(from, pages.b * SIZE)) {
    if (BRAND_INDEX.named && x.tier !== at) { at = x.tier; html += `<div class="tiername">${esc(at.name)}</div>`; }
    html += rowHtml(x);
  }
  // more: brands the other filters keep but the Show choice hides. Said after the last page.
  if (more && pages.b * SIZE >= order.length) html += `<div class="more"><p>${order.length ? `These are the ${label} brands only.` : `No ${label} brands match.`} ${more} more ${more === 1 ? 'brand matches' : 'brands match'} in the full list.</p><button type="button" data-show="all">Show all brands</button></div>`;
  else if (!order.length) html += `<div class="empty">No brands match. Widen the dollar range, clear the search, or choose another price tier.</div>`;
  if (grow) $('rows').insertAdjacentHTML('beforeend', html); else $('rows').innerHTML = html;
  end.draw(order.length, grow);
}
const rowOf = x => document.querySelector(`#rows .row[data-b="${x.i}"]`);
// Everything the brand map (map.js) and the floating bar (nav.js) read from this file, in one place. The list never
// calls the map: render() only announces that the filters changed (wbm-index), so the list works without the map.
export const BRAND_INDEX = {
  all,               // every brand: its row, ratings, price range and picks
  tiers: TIERS,      // the price tiers, each with its dollar band
  shown: new Set(),  // the brands the current filters keep; render() replaces it
  order: [],         // the same brands in the list's order, over all its pages
  named: false,      // whether the list puts each price tier's name over its brands
  band: null,        // the active tier or budget in dollars, [low, high], or null
  meters,            // the four rating bars for a brand, as the list draws them
  scores,            // the three combined scores for a brand, as the list draws them
  modelsHtml,        // a brand's main model lines, as the list draws them
  steelTag: STEEL_TAG, // the tag's words for each level of case steel
  photoAttrs,        // a photo's <img> attributes: its WebP copies and the size it is shown at
  creditHtml,        // who a photo is by, as it is said under it
  slugOf: brandSlug,
  // An address made with a brand's old name still finds it.
  bySlug(sl){ return all.find(x => brandSlug(x.r[0]) === sl) || all.find(x => x.was && brandSlug(x.was) === sl) || null; },
  setBrandParam(x, opts = {}){
    const slug = x ? brandSlug(x.r[0]) : '';
    if (opts.url !== false) pushBrandPath(slug, !!opts.push);
  },
  // Show the page of the list that has a brand the filters keep. Returns its row.
  page(x){
    const i = this.order.indexOf(x);
    if (i < 0) return null;
    const at = Math.floor(i / SIZE) + 1;
    if (at < pages.a || at > pages.b) { pages = {a: at, b: at}; render(); }
    return rowOf(x);
  },
  // Show one brand's row: clear the filters if they hide it (the sort stays), show its page, then scroll to it, focus it
  // and mark it for a moment. Keeps the address bar at /brand/<slug>/.
  reveal(x, quiet, opts = {}){
    if (!listed) { location.href = brandUrl(brandSlug(x.r[0])); return; }   // the map's page has no list: the brand's own page has both
    if (!this.shown.has(x)) {
      tier = 'all'; show = 'all'; minEl.value = maxEl.value = ''; qEl.value = ''; sel.value = '';
      saveTier(); pages = {a: 1, b: 1}; render();
    }
    const sl = brandSlug(x.r[0]);
    if (opts.url !== false) pushBrandPath(sl, !!opts.push);
    const row = this.page(x);
    if (!row) return;
    row.tabIndex = -1;      // focusable just for this, so the keyboard carries on from the row
    row.addEventListener('blur', () => row.removeAttribute('tabindex'), {once:true});
    if (!quiet) row.focus({preventScroll:true});
    // opts.now: the page has just been opened at this brand, so it goes straight there; gliding would pass every brand above.
    // A row taller than the screen (a small phone) starts at the top, so that the brand's name is in sight.
    row.scrollIntoView({block: row.offsetHeight > innerHeight - 90 ? 'start' : 'center', behavior: opts.now || still() ? 'auto' : 'smooth'});
    row.classList.add('found');
    setTimeout(() => row.classList.remove('found'), 2600);
  },
  revealBySlug(sl, opts = {}){
    const bx = sl ? this.bySlug(sl) : null;
    if (!bx) return false;
    document.dispatchEvent(new CustomEvent('wbm-brand-select', {detail: bx}));
    this.reveal(bx, opts.quiet, opts);
    return true;
  }
};

export function init(){
  if (listed) return;
  controls();
  listed = true;
  $('rows').addEventListener('click', e => {
    const cb = e.target.closest('button[data-copy-brand]');
    if (cb) {
      const bx = BRAND_INDEX.bySlug(cb.dataset.copyBrand);
      if (bx) shareLink(cb, brandShareData(bx));
      return;
    }
    const b = e.target.closest('button[data-show]'); if (!b) return;
    show = b.dataset.show; changed(); showEl.querySelector(`[data-k="${show}"]`).focus();
  });
  end = pager($('rowPager'), {above: $('rows'), size: SIZE, noun: 'brands', href, run: () => pages, more: grow,
    focus(){ const x = BRAND_INDEX.order[(pages.b - 1) * SIZE], row = x && rowOf(x); if (row) quietFocus(row); }});
  // A brand's photo opens the inspector, and a main model's photo opens its window.
  if (windows) document.addEventListener('click', e => {
    const bt = e.target.closest('.row .t img, .md .t img');
    if (bt) { const row = bt.closest('.row'), x = row ? all[+row.dataset.b] : null, h = bt.closest('.md') && bt.closest('.md').querySelector('h3 a, h3'); openLens(bt.dataset.photo, x ? x.r[0] + ', ' + x.r[4] : h ? h.textContent : 'Brand photo'); return; }
    const z = e.target.closest('.zoom[data-mb]'); if (!z) return;
    const x = all.find(q => q.r[0] === z.dataset.mb), m = x && x.models[+z.dataset.mi]; if (!m) return;
    const rows = [['Type', m.type && m.type[0].toUpperCase() + m.type.slice(1)], ['Sizes', m.sizes], ['Movement', m.movement]].filter(([, v]) => v);
    openShot(`<div class="shot-grid"><div class="photo"><img ${photoAttrs(m.pic, 'one')} alt="${esc(x.r[0] + ' ' + m.name)}" width="240" height="240">${creditHtml(m.pic, x.r[0], x.r[6])}</div><div class="body">
      <p class="maker">${esc(x.r[0])}<span>${esc(x.r[1])}</span></p>
      <h3>${esc(m.name)}</h3>
      ${m.price ? `<p class="price">${usdHtml(m.price)}</p>` : ''}
      ${rows.length ? `<dl class="specs">${rows.map(([l, v]) => `<div><dt>${l}</dt><dd>${usdHtml(v)}</dd></div>`).join('')}</dl>` : ''}
      ${m.desc ? `<p class="why">${usdHtml(m.desc)}</p>` : ''}
      ${m.url ? `<p class="shot-more"><a href="${esc(m.url)}" target="_blank" rel="noopener">More about this model</a></p>` : ''}
    </div></div>`, x.r[0] + ' ' + m.name, true);
  });
  render();
  showRateNote(document.querySelector('#index .page-head'));
}
// Show what an address says (/brands/?show=all&sort=az&page=3). Anything it leaves out is as the page first opens, so a
// link shows the same list to everyone who follows it.
export function apply(q){
  controls();
  const pick = (v, ok, d) => ok(v) ? v : d;
  show = pick(q.get('show'), v => SHOWS.some(s => s[0] === v), SHOW0);
  tier = pick(q.get('tier'), v => TIERS.some(t => t.id === v), 'all');
  sort = sortEl.value = pick(q.get('sort'), v => SORTS.some(s => s[0] === v), 'tier');
  sel.value = pick(q.get('country'), v => countries.includes(v), '');
  minEl.value = num(q.get('min')); maxEl.value = num(q.get('max'));
  qEl.value = q.get('q') || '';
  return run(q.get('page'));
}
// Show a run of pages, as an address writes it. It is done when all of them are there.
export function run(text){
  const {a, b} = readPage(text);
  pages = {a, b: a};
  render();
  return listed ? end.fill(b) : null;
}
