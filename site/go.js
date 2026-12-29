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

  // If a hashed stylesheet or entry script failed to load (e.g. a 404 during a deploy rollout window on a first visit with no
  // service worker), retry across the window past the browser's HTTP cache (healing any cached 404) and load it once; if that
  // still fails, show one short line with a Reload button instead of leaving the page blank or stuck on "Loading".
  const RETRY_MS = [1000, 3000, 8000];
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  const badSheet = (l) => {
    if (l.disabled || !l.href || !l.href.startsWith(location.origin + '/')) return false;
    const e = performance.getEntriesByName(l.href, 'resource').pop();
    if (e && (e.responseStatus === 0 || e.responseStatus >= 400)) return true;
    if (!l.sheet) return true;
    try { return l.sheet.cssRules.length === 0; } catch { return true; }
  };
  const showReload = (target, text) => {
    const el = target || document.querySelector('#groups .wait') || document.getElementById('dialWait') || (() => {
      const p = document.createElement('p');
      p.setAttribute('role', 'status');
      p.style.cssText = 'margin:16px 0;padding:12px 14px;border:1px solid currentColor';
      (document.querySelector('main') || document.body).prepend(p);
      return p;
    })();
    el.style.pointerEvents = 'auto';
    el.textContent = text + ' ';
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Reload';
    b.style.marginLeft = '8px';
    b.addEventListener('click', () => location.reload());
    el.append(b);
  };
  const fetchPastCache = async (url, kind) => {
    const r = await fetch(url, { cache: 'reload' });
    if (!r.ok || !kind.test(r.headers.get('content-type') || '')) throw new Error(String(r.status));
    return r;
  };
  const retrySheet = async (l, attempt) => {
    try {
      await fetchPastCache(l.href, /css/i);
      return await new Promise((resolve) => {
        const next = document.createElement('link');
        next.rel = 'stylesheet';
        const u = new URL(l.href, location.href);
        u.searchParams.set('r', String(attempt));
        next.href = u.href;
        next.onload = () => { l.remove(); resolve(true); };
        next.onerror = () => { next.remove(); resolve(false); };
        l.after(next);
      });
    } catch { return false; }
  };
  const loadClassic = async (src, attempt) => {
    await fetchPastCache(src, /javascript/i);
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const u = new URL(src, location.href);
      u.searchParams.set('r', String(attempt));
      s.src = u.href;
      s.onload = resolve;
      s.onerror = reject;
      document.head.append(s);
    });
  };
  const loadModule = async (src, loaded, attempt) => {
    if (loaded()) return;
    const r = await fetchPastCache(src, /javascript/i);
    const text = await r.text();
    if (loaded()) return;
    const u = new URL(src, location.href);
    u.searchParams.set('r', String(attempt));
    try {
      await import(u.href);
    } catch (err) {
      const deps = [...text.matchAll(/\b(?:from|import)\s*["'](\.\.?\/[^"']+\.js)["']/g)].map((m) => new URL(m[1], src).href);
      if (deps.length) await Promise.allSettled([...new Set(deps)].map((d) => fetch(d, { cache: 'reload' })));
      throw err;
    }
    if (!loaded()) throw new Error('module did not run');
  };
  const recover = () => {
    const scripts = [...document.querySelectorAll('script[src]')];
    const find = (re, mod) => scripts.find(s => (mod ? s.type === 'module' : s.type !== 'module') && re.test(s.getAttribute('src') || ''));
    let sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(badSheet);
    const watchesTag = !window.WBMWatches && find(/(?:^|\/)watches(?:-[^/]+)?\.js(?:$|\?)/, false);
    const viewerTag = stage && !window.WBMDials && find(/(?:^|\/)(?:viewer-[^/]+|watch3d)\.js(?:$|\?)/, false);
    const mainTag = !window.__wbmMain && find(/(?:^|\/)main(?:-[^/]+)?\.js(?:$|\?)/, true);
    const benchTag = !window.__wbmBench && find(/(?:^|\/)benchmarks(?:-[^/]+)?\.js(?:$|\?)/, true);
    if (!sheets.length && !watchesTag && !viewerTag && !mainTag && !benchTag) return;
    (async () => {
      for (let i = 0; i < RETRY_MS.length; i++) {
        sheets = sheets.filter((l) => l.isConnected && badSheet(l));
        const needWatches = !!(watchesTag && !window.WBMWatches);
        const needViewer = !!(viewerTag && !window.WBMDials);
        const needMain = !!(mainTag && !window.__wbmMain);
        const needBench = !!(benchTag && !window.__wbmBench);
        if (!sheets.length && !needWatches && !needViewer && !needMain && !needBench) break;
        await sleep(RETRY_MS[i]);
        const attempt = i + 1;
        for (const l of [...sheets]) {
          if (l.isConnected && badSheet(l) && await retrySheet(l, attempt)) sheets = sheets.filter((x) => x !== l);
        }
        if (watchesTag && !window.WBMWatches) {
          try { await loadClassic(watchesTag.src, attempt); } catch { /* retry next pass */ }
        }
        if (viewerTag && !window.WBMDials && (!watchesTag || window.WBMWatches)) {
          try { await loadClassic(viewerTag.src, attempt); } catch { /* retry next pass */ }
        }
        if (mainTag && !window.__wbmMain) {
          try { await loadModule(mainTag.src, () => !!window.__wbmMain, attempt); } catch { /* retry next pass */ }
        }
        if (benchTag && !window.__wbmBench) {
          try { await loadModule(benchTag.src, () => !!window.__wbmBench, attempt); } catch { /* retry next pass */ }
        }
      }
      if ((watchesTag && !window.WBMWatches) || (stage && watchesTag && window.WBMDials && !window.WBMWatchIds) || (viewerTag && !window.WBMDials)) {
        showReload(document.getElementById('dialWait'), 'Could not load the watch.');
      }
      if (mainTag && !window.__wbmMain) showReload(null, 'Could not load this page.');
      if (benchTag && !window.__wbmBench) showReload(document.querySelector('#groups .wait'), 'Could not load the builds.');
    })();
  };
  if (document.readyState === 'complete') recover();
  else addEventListener('load', recover, { once: true });
})();
