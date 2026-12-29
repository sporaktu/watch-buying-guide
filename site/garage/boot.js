// If a hashed stylesheet or the page's module bundle failed to load (e.g. a 404 during a deploy rollout window),
// retry across the window past the browser's HTTP cache (healing any cached 404) and load it once; if the
// module still cannot load, replace "Loading" with one short line and a Reload button.
(() => {
  'use strict';
  const RETRY_MS = [1000, 3000, 8000];
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  const badSheet = (l) => {
    if (l.disabled || !l.href || !l.href.startsWith(location.origin + '/')) return false;
    const e = performance.getEntriesByName(l.href, 'resource').pop();
    if (e && (e.responseStatus === 0 || e.responseStatus >= 400)) return true;
    if (!l.sheet) return true;
    try { return l.sheet.cssRules.length === 0; } catch { return true; }
  };
  const showReload = () => {
    const s = document.getElementById('status');
    if (!s || window.__garage) return;
    s.hidden = false;
    s.textContent = 'Could not load this page. ';
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Reload';
    b.addEventListener('click', () => location.reload());
    s.append(b);
  };
  const retrySheet = async (l, attempt) => {
    try {
      const r = await fetch(l.href, { cache: 'reload' });
      if (!r.ok || !/css/i.test(r.headers.get('content-type') || '')) return false;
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
  const healDeps = async (src, text) => {
    const deps = [...text.matchAll(/\b(?:from|import)\s*["'](\.\.?\/[^"']+\.js)["']/g)].map((m) => new URL(m[1], src).href);
    if (deps.length) await Promise.allSettled([...new Set(deps)].map((d) => fetch(d, { cache: 'reload' })));
  };
  const check = () => {
    let sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(badSheet);
    const mod = !window.__garage && document.querySelector('script[type="module"][src]');
    if (!sheets.length && !mod) return;
    (async () => {
      for (let i = 0; i < RETRY_MS.length; i++) {
        sheets = sheets.filter((l) => l.isConnected && badSheet(l));
        const needMod = !!(mod && !window.__garage);
        if (!sheets.length && !needMod) return;
        await sleep(RETRY_MS[i]);
        const attempt = i + 1;
        for (const l of [...sheets]) {
          if (l.isConnected && badSheet(l) && await retrySheet(l, attempt)) sheets = sheets.filter((x) => x !== l);
        }
        if (mod && !window.__garage) {
          try {
            const r = await fetch(mod.src, { cache: 'reload' });
            if (!r.ok || !/javascript/i.test(r.headers.get('content-type') || '')) continue;
            const text = await r.text();
            if (window.__garage) continue;
            const u = new URL(mod.src, location.href);
            u.searchParams.set('r', String(attempt));
            try { await import(u.href); } catch { await healDeps(mod.src, text); }
          } catch { /* retry next pass */ }
        }
      }
      if (mod && !window.__garage) showReload();
    })();
  };
  if (document.readyState === 'complete') check();
  else addEventListener('load', check, { once: true });
})();
