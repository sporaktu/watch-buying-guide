// Checks the page's photos in headless Chromium: that every photo on the page loads once scrolled to, which copy the
// browser chose for each kind of photo against the width it is shown at, and that the photo windows and the inspector
// open and load the larger copy. Exits 1 on any broken photo or console error.
//
//   node tools/photos-check.mjs [--profile desktop|phone] <url>
//
// Uses watch3d-browser.mjs for the browser, so nothing is installed. Serve the site first (node tools/serve.mjs).

import { withPage, run, sleep, UsageError } from './watch3d-browser.mjs';

const PROFILES = { desktop: { width: 1440, height: 900, scale: 1 }, phone: { width: 412, height: 823, scale: 2.625 } };

async function main() {
  const args = process.argv.slice(2);
  let profile = 'desktop';
  if (args[0] === '--profile') { profile = args[1]; args.splice(0, 2); }
  const url = args[0];
  if (!url || !PROFILES[profile]) throw new UsageError('usage: node tools/photos-check.mjs [--profile desktop|phone] <url>');
  const p = PROFILES[profile], bad = [];
  return withPage(p, async (page) => {
    if (profile === 'phone') await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.goto(url);
    // Open every brand's model lines so their photos are on the page, then scroll the whole page so lazy photos load.
    await page.evaluate("document.querySelectorAll('.models details, details.models').forEach(d => { d.open = true; }), true");
    for (let i = 0; i < 400; i++) {
      const end = await page.evaluate('(() => { scrollBy(0, innerHeight); return scrollY + innerHeight >= document.documentElement.scrollHeight - 2; })()');
      await sleep(60);
      if (end) break;
    }
    // Before anything is forced: which photos ask to wait until they are near (loading="lazy"), and which loaded on arrival.
    const lazy = await page.evaluate(`(() => { const out = {}; for (const i of document.images) { if (!i.dataset.photo) continue; const k = i.closest('.card') ? 'pick' : i.closest('.models') ? 'model' : i.closest('.row') ? 'brand' : i.closest('.md') ? 'map' : 'other'; const o = out[k] || (out[k] = { lazy: 0, eager: 0 }); o[i.getAttribute('loading') === 'lazy' ? 'lazy' : 'eager']++; } return out; })()`);
    const waitImgs = `new Promise(done => { const t0 = Date.now(); const tick = () => { const left = [...document.images].filter(i => i.loading === 'lazy' ? false : !i.complete); if (!left.length || Date.now() - t0 > 20000) done(true); else setTimeout(tick, 100); }; tick(); })`;
    await page.evaluate(waitImgs);
    // Force lazy photos that are still waiting (hidden rows, closed lists) to load, so every file is proved to exist.
    await page.evaluate(`Promise.all([...document.images].map(i => { i.loading = 'eager'; return i.complete ? 0 : new Promise(d => { i.onload = i.onerror = d; setTimeout(d, 20000); }); })).then(() => true)`);
    const report = await page.evaluate(`(() => {
      const kinds = {}, broken = [], notWebp = [];
      for (const i of document.images) {
        if (!i.dataset.photo) continue;
        const k = i.closest('.card') ? 'pick' : i.closest('.models') ? 'model' : i.closest('.row') ? 'brand' : i.closest('.md') ? 'map' : 'other';
        if (!i.naturalWidth) broken.push(i.currentSrc || i.src);
        if (!/\\.webp$/.test(i.currentSrc || i.src)) notWebp.push(i.currentSrc || i.src);
        const r = i.getBoundingClientRect(), o = kinds[k] || (kinds[k] = { n: 0, shown: 0, chosen: {}, missingSize: 0 });
        o.n++; if (r.width) o.shown = Math.max(o.shown, Math.round(r.width));
        const w = (i.currentSrc.match(/-(\\d+)w\\.webp$/) || [])[1] || 'largest '; o.chosen[w] = (o.chosen[w] || 0) + 1;
        if (!i.getAttribute('width') || !i.getAttribute('height')) o.missingSize++;
      }
      return { kinds, broken, notWebp, dpr: devicePixelRatio };
    })()`);
    console.log(`${profile}  ${url}  (device pixels per CSS pixel: ${report.dpr})`);
    for (const [k, o] of Object.entries(report.kinds)) {
      console.log(`  ${k.padEnd(6)} ${String(o.n).padStart(4)} photos, shown up to ${o.shown}px; copies chosen by width: ${Object.entries(o.chosen).map(([w, n]) => `${w}w×${n}`).join(' ')}${o.missingSize ? `; ${o.missingSize} without width/height` : ''}; loading="lazy" on ${(lazy[k] || {}).lazy || 0}, not on ${(lazy[k] || {}).eager || 0}`);
      if (o.missingSize) bad.push(`${o.missingSize} ${k} photos without width and height`);
    }
    if (report.broken.length) bad.push(`${report.broken.length} photos did not load: ${report.broken.slice(0, 5).join(', ')}`);
    if (report.notWebp.length) bad.push(`${report.notWebp.length} photos are not WebP: ${report.notWebp.slice(0, 5).join(', ')}`);

    // The brand map's detail panel, first, so the copy it chooses is not one the inspector already fetched: open the map if it is put away, then choose the cheapest brand with the keyboard.
    const map = await page.evaluate(`(async () => {
      const toggle = document.getElementById('mapToggle'); if (!toggle) return 'no map';
      if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
      await new Promise(r => setTimeout(r, 300));
      const plot = document.getElementById('mapPlot'); if (!plot) return 'no chart';
      plot.scrollIntoView({ block: 'center' }); plot.focus();
      for (const key of ['Home', 'Enter']) plot.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await new Promise(r => setTimeout(r, 300));
      const i = document.querySelector('.md .t img'); if (!i) return 'no photo in the panel';
      if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); });
      return { src: i.currentSrc.replace(location.origin + '/', ''), w: i.naturalWidth, shown: Math.round(i.getBoundingClientRect().width) };
    })()`).catch((e) => 'error ' + e.message);
    console.log(`  map panel        ${JSON.stringify(map)}`);
    if (typeof map !== 'object' || !map.w) bad.push(`map panel photo: ${JSON.stringify(map)}`);
    // The photo windows and the inspector.
    const lensState = `new Promise(done => { const t0 = Date.now(); const tick = () => { const l = document.getElementById('lens'), im = l && l.querySelector('.lens-stage img'); if (im && im.complete && im.naturalWidth && (/img\\/full\\//.test(im.src) || Date.now() - t0 > 6000)) done({ open: l.open, src: im.src.replace(location.origin + '/', ''), w: im.naturalWidth, note: l.querySelector('.lens-file span').textContent, href: l.querySelector('.lens-file').getAttribute('href') }); else if (Date.now() - t0 > 15000) done({ open: l && l.open, src: im && im.src, w: 0 }); else setTimeout(tick, 100); }; tick(); })`;
    const close = "(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); return true; })()";
    const steps = [
      ['pick window', "document.querySelector('.card .zoom').click()", "(() => { const i = document.querySelector('#shot .photo img'); return i && i.complete && i.naturalWidth ? i.currentSrc.replace(location.origin + '/', '') : null; })()"],
      ['pick inspector', "document.querySelector('#shot .look').click()", lensState],
      ['model window', "(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelector('.models .zoom').click(); })()", "(() => { const i = document.querySelector('#shot .photo img'); return i && i.complete && i.naturalWidth ? i.currentSrc.replace(location.origin + '/', '') : null; })()"],
      ['model inspector', "document.querySelector('#shot .look').click()", lensState],
      ['brand inspector', "(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); const i = document.querySelector('.row .t img'); i.scrollIntoView({ block: 'center' }); i.click(); })()", lensState],
    ];
    for (const [name, act, check] of steps) {
      await page.evaluate(`(${JSON.stringify(act)}, ${act}, true)`).catch((e) => bad.push(`${name}: ${e.message}`));
      let got = null;
      for (let i = 0; i < 60 && !got; i++) { await sleep(150); got = await page.evaluate(check).catch(() => null); }
      console.log(`  ${name.padEnd(16)} ${got ? JSON.stringify(got) : 'FAILED'}`);
      if (!got || got.w === 0) bad.push(`${name} did not open or load`);
    }
    await page.evaluate(close);

    // Errors, uncaught exceptions and failed requests; warnings are listed but do not fail the check.
    for (const m of page.messages) if (m.kind === 'warning') console.log(`  warning: ${m.text}`);
    const errs = page.messages.filter((m) => m.kind === 'error' || m.kind === 'uncaught' || m.kind === 'request');
    if (errs.length) bad.push(`console: ${errs.slice(0, 5).map((m) => m.text).join(' | ')}`);
    console.log(bad.length ? 'FAIL\n  ' + bad.join('\n  ') : 'ok');
    if (bad.length) process.exitCode = 1;
  });
}

run(main);
