// If a hashed stylesheet or the page's module bundle failed to load (e.g. a brief 404 right after an update),
// wait briefly, fetch it once past the browser's HTTP cache (healing any cached 404), and load it; if the
// module still cannot load, replace "Loading" with one short line and a Reload button.
(() => {
  'use strict';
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
  const retrySheet = async (l) => {
    try {
      const r = await fetch(l.href, { cache: 'reload' });
      if (!r.ok || !/css/i.test(r.headers.get('content-type') || '')) return;
      const next = document.createElement('link');
      next.rel = 'stylesheet';
      const u = new URL(l.href, location.href);
      u.searchParams.set('r', '1');
      next.href = u.href;
      next.onload = () => l.remove();
      l.after(next);
    } catch { /* leave as-is */ }
  };
  const check = () => {
    const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(badSheet);
    const mod = !window.__garage && document.querySelector('script[type="module"][src]');
    if (!sheets.length && !mod) return;
    setTimeout(async () => {
      for (const l of sheets) if (badSheet(l)) retrySheet(l);
      if (!mod || window.__garage) return;
      try {
        const r = await fetch(mod.src, { cache: 'reload' });
        if (!r.ok || !/javascript/i.test(r.headers.get('content-type') || '')) throw new Error(r.status);
        if (window.__garage) return;
        const u = new URL(mod.src, location.href);
        u.searchParams.set('r', '1');
        await import(u.href);
      } catch {
        showReload();
      }
    }, 800);
  };
  if (document.readyState === 'complete') check();
  else addEventListener('load', check, { once: true });
})();
