#!/usr/bin/env node
// Console capture: loads a watch page, or a comparison (?compare=...), in headless Chromium and prints the WebGL renderer in use, whether the context
// was lost, and every console error and warning, uncaught error and failed request. Exits 0 only when the watch
// showed and nothing was reported; run it before judging any picture.
//
//   node tools/watch3d-console.mjs <page-url> [seconds-to-listen]
//   WATCH3D_RENDERER=software node tools/watch3d-console.mjs 'http://127.0.0.1:8000/site/?dial=<slug>&full=1&time=10:08:30&wrist=0'
//
// The watch is lit by the studio (light=classic is added to the address), so load times compare with earlier ones, unless
// the address has a light= or display= of its own: light=case is the display case, which readers see.
// Listens for 3 seconds after the watch shows unless told otherwise. REPORT=1 also prints the page handle's own
// report (the lab page's window.__nav.report), when there is one. A failed bracelet check on the site page is a
// console warning, so it fails this tool. Other settings: see tools/watch3d-browser.mjs.
//
// An address that asks for the watch taken apart (parts=exploded, movement or table, with wrist=0) has to show it so within PARTS seconds (default 30):
// the watch stands there all the while, so without this a page whose parts never come would pass.

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

await lib.run(async () => {
  const [given, seconds = '3'] = process.argv.slice(2);
  if (!given || !Number.isFinite(Number(seconds))) throw new lib.UsageError('usage: node tools/watch3d-console.mjs <page-url> [seconds-to-listen]');
  const url = lib.classicLight(given);
  return lib.withPage({ width: lib.envNumber('W', 1400), height: lib.envNumber('H', 900), scale: lib.envNumber('SCALE', 1) }, async (page) => {
    console.log(`page: ${url}`);
    await page.goto(url);
    const state = await page.waitForWatch();
    const asked = new URL(url).searchParams, way = asked.get('wrist') === '0' && ['exploded', 'movement', 'table'].includes(asked.get('parts')) ? asked.get('parts') : null;
    let apart = null;
    if (state.ready && way) for (const from = Date.now(); Date.now() - from < lib.envNumber('PARTS', 30) * 1000 && apart !== way; await lib.sleep(100)) {
      apart = await page.evaluate(`document.querySelector('#dialStage .apart')?.dataset.way || null`);
    }
    if (state.ready) await page.frames(3, Number(seconds) * 1000);
    const reasons = await lib.verdict(page, state);
    if (way) { console.log(`taken apart (${way}): ${apart === way ? 'yes' : 'no'}`); if (apart !== way) reasons.push(`the address asks for parts=${way}, and the watch is not shown so`); }
    if (process.env.REPORT === '1') {
      const report = await page.evaluate(`(() => { const h = window[${JSON.stringify(lib.HANDLE)}]; return h && h.report ? JSON.stringify(h.report, null, 1) : null; })()`).catch(() => null);
      console.log(report ? `report from window.${lib.HANDLE}.report:\n${report}` : `report: this page has no window.${lib.HANDLE}.report`);
    }
    return lib.finish(reasons);
  });
});
