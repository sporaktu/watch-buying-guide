// The first script of every page: where the site's root is, and old links sent on to their pages.
//
// Until December 2026 the whole guide was one page, and its sections were parts of the address after the #: #picks?f=chrono,
// #index?show=all&page=3, #lab-tachymeter, #map. Those links are in chats and bookmarks, so each still opens what it did, on
// the section's own page with the same filters, sort and page number. It also runs when such an address is typed into an open
// page. The part of an address before the # belongs to the 3D watch (?dial=, ?view=) and is dropped with it, unless the
// address stays on the page. It is deferred, so the page is drawn without waiting for it, and runs before every other script.
// tools/guide-check.mjs opens every kind of old link.
(() => {
  'use strict';
  const BASE = window.WBM_BASE = new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
  // Icons and the manifest can be fetched late, after a script has changed the address to one at another depth.
  for (const el of document.querySelectorAll('link[rel="manifest"],link[rel="icon"],link[rel="apple-touch-icon"]')) {
    const h = el.getAttribute('href');
    if (h && !/^(?:https?:|\/\/|\/)/.test(h)) el.setAttribute('href', new URL(h, location.href).pathname);
  }

  // The tab's title says what a fresh load of the address would: a watch's name at its address, whichever size or watch the
  // reader has gone to since; the title the page came with at its own address; what the page's own script says of the address
  // (WBMTitleOf, brands.js); the site's name elsewhere. Every script that changes the path calls this right after.
  const came = { path: location.pathname, title: document.title }, site = (document.querySelector('meta[property="og:site_name"]') || {}).content || document.title;
  window.WBMTitle = () => {
    const at = location.pathname, rel = at.startsWith(BASE) ? at.slice(BASE.length) : '';
    const [, id, made] = /^watch\/([a-z0-9-]+)(\/reimagined-[a-z0-9-]+)?\/?$/.exec(rel) || [];
    const w = id && (window.WBMWatches || []).find(w => w.id === id);
    const name = w ? (made ? 'Reimagined: ' : '') + w.pageName : window.WBMTitleOf && window.WBMTitleOf(rel);
    const title = at === came.path && !w ? came.title : name ? `${name} — ${site}` : site;
    if (document.title !== title) document.title = title;
  };

  // A page that has moved: its old address opens the new one, with the rest of the address as it was (pages.js has the list, and
  // tools/embeds.mjs writes the page left behind).
  const moved = document.querySelector('meta[name="moved-to"]');
  if (moved) { location.replace(BASE + moved.content + location.search + location.hash); return; }

  // The parts of the old page, by the page they are on now.
  const PARTS = {
    'how-to-buy/': ['guide'],
    'picks/': ['picks', 'pfilter', 'pickNote', 'pickGrid', 'stepHead', 'stepGrid', 'pickEmpty', 'pickPager'],
    'common-complications/': ['lab', 'labTabs', 'labStage', 'labSide'],
    'brands/': ['index', 'brands', 'rows', 'tabs', 'q', 'country', 'show', 'sort', 'pmin', 'pmax', 'reset', 'count', 'rowPager'],
    'map/': ['map', 'mapView', 'mapCopy', 'mapToggle', 'mapBody', 'mapLegend', 'mapPlot', 'mapDesc', 'mapLive', 'mapDetail'],
  };
  function forward(hash) {
    const m = /^#([\w-]+)(?:\?(.*))?$/.exec(hash || '');
    if (!m) return '';
    const [, id, query] = m;
    if (/^lab-/.test(id)) return 'common-complications/' + '#' + id;
    let page = Object.keys(PARTS).find(p => PARTS[p].includes(id));
    if (!page) return '';
    const q = new URLSearchParams(query || ''), brand = q.get('brand');
    // A brand named in the list's address had its row shown and its dot chosen on the map: its own page does both.
    if (page === 'brands/' && brand && /^[a-z0-9-]+$/.test(brand)) page = `brand/${brand}/`;
    q.delete('brand');
    const s = q.toString();
    // A section's own name is the page itself; a part of one keeps its name, and #brands was the list's rows.
    const part = PARTS[page] && PARTS[page][0] === id || !PARTS[page] || s ? '' : '#' + (id === 'brands' ? 'rows' : id);
    return page + (s ? '?' + s : '') + part;
  }
  window.WBMForward = forward;
  function go() {
    const to = forward(location.hash);
    if (!to) return;
    const u = new URL(BASE + to, location.origin);
    // A part of the page already open is an ordinary link into it. The section's old name on its own page is only dropped.
    if (u.pathname === location.pathname && (u.hash || !u.search)) { if (!u.hash) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} return; }
    location.replace(u.href);
  }
  go();
  addEventListener('hashchange', go);

  // The home page keeps the 3D watch's room from the start (.soon, style.css). An address that asks for a flat dial says so
  // already, as watch3d.js reads it, so the room goes now and not when the last script has run: less of the page moves.
  const stage = document.getElementById('dialStage'), q = new URLSearchParams(location.search);
  const flat = q.get('full') !== '1' && !q.has('compare') && !location.pathname.startsWith(BASE + 'watch/') && (q.has('dial') || q.get('gl') === '0');
  if (stage && flat) stage.classList.remove('soon');
})();
