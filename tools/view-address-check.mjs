#!/usr/bin/env node
// Checks that an address can say which of the two views of a watch it means, whichever one opens by itself: ?wrist=0 is the watch
// alone (the 360° view), ?wrist=1 is on the wrist. In headless Chromium it fails unless
//   1. a watch's page and the home page each open the view their address names;
//   2. a watch's own address goes on naming it after a change of watch, and the home page's address stays as it was;
//   3. a link copied in either view names that view, and opens it;
//   4. an address that names a camera view, a camera or the plain picture for tools has the watch by itself;
//   5. nothing is reported on the console.
//
//   node tools/view-address-check.mjs http://127.0.0.1:8000/      (settings: see tools/watch3d-browser.mjs)

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const WATCH = 'datejust-41-126300', TIME = 'time=10:09:36&date=2026-12-30';

await lib.run(async () => {
  const [url, ...more] = process.argv.slice(2);
  if (!url || more.length) throw new lib.UsageError('usage: node tools/view-address-check.mjs <site-url>');
  const base = url.replace(/\/?$/, '/'), reasons = [];
  const check = (ok, words, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}${ok || !why ? '' : ` (${why})`}`); if (!ok) reasons.push(words); };

  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const ev = (x) => page.evaluate(x);
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__copied = ''; try { delete Navigator.prototype.share; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } } }); } catch {}` });
    const open = async (address) => { await page.goto(base + address); const s = await page.waitForWatch(); if (!s.ready) throw new Error(`${address}: ${s.why}`); };
    const worn = async () => (await ev('document.documentElement.dataset.worn') === 'yes') ? 'on the wrist' : 'by itself';
    const says = () => ev(`new URLSearchParams(location.search).get('wrist')`);
    const until = async (x) => { for (const t = Date.now(); Date.now() - t < 30000; await lib.sleep(80)) if (await ev(`!!(${x})`)) return true; return false; };
    const link = async () => {
      await ev(`document.querySelector('.r-low [data-id="more"]').click()`);
      await ev(`document.querySelector('.r-menu .share-lbl').closest('button').click()`);
      await until('window.__copied'); return ev('window.__copied');
    };
    for (const [wrist, view] of [['0', 'by itself'], ['1', 'on the wrist']]) {
      await open(`watch/${WATCH}/?wrist=${wrist}&${TIME}`);
      check(await worn() === view, `a watch's page with wrist=${wrist} opens it ${view}`, await worn());
      const copied = await link(), said = copied && new URL(copied).searchParams.get('wrist');
      check(wrist === '0' ? said === '0' : Number(said) >= 1, `a link copied there says so`, copied);
      if (copied) { await open(copied.slice(new URL(copied).origin.length + new URL(base).pathname.length)); check(await worn() === view, 'and opens that view', await worn()); }
      await open(`watch/${WATCH}/?wrist=${wrist}&${TIME}`);
      const path = await ev('location.pathname');
      await ev(`[...document.querySelectorAll('button[aria-label="Next watch"]')].find((b) => b.getClientRects().length).click()`);
      check(await until(`location.pathname !== ${JSON.stringify(path)} && document.getElementById('dialStage').classList.contains('full') && !document.getElementById('dialStage').classList.contains('loading')`), 'the next watch comes');
      check(await says() === wrist && await worn() === view, `and its address still says wrist=${wrist}`, `${await says()}, ${await worn()}`);
      await open(`?wrist=${wrist}&${TIME}`);
      check(await worn() === view && await ev('location.pathname') === new URL(base).pathname, `the home page with wrist=${wrist} opens a watch ${view}, at its own address`, await worn());
    }
    for (const ask of ['view=back', 'cam=0,20,120,0,0,0,30', 'shot=1']) {
      await open(`watch/${WATCH}/?${ask}&${TIME}`);
      check(await worn() === 'by itself', `${ask.split('=')[0]}= has the watch by itself`, await worn());
    }
    const bad = page.messages.filter((m) => m.kind !== 'warning');
    check(!bad.length, 'no errors', bad.map((m) => m.text).join('; ').slice(0, 300));
  });
  console.log(reasons.length ? `\nFAILED: ${reasons.length}` : '\nAll passed.');
  return reasons.length ? 1 : 0;
});
