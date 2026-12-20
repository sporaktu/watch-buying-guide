#!/usr/bin/env node
// Checks that no random choice on the page ever lands on a lower-quality render (a watch in site/watches.js whose
// builtBy is not a Fable or Opus model). It loads the page in headless Chromium and
//   1. clicks Randomize COUNT times (default 300), reading the face each time,
//   2. calls the 3D arrival's random choice (window.WBMRandomFace) COUNT times,
//   3. loads the page afresh LOADS times (default 25) with empty storage, reading the face it opens on,
// and fails if any of them is a lower-quality watch. It also fails when no watch is marked, or every one is, so the
// test cannot pass by having nothing to catch. Lower-quality watches still open by name (checked last).
//
//   node tools/random-pick-check.mjs http://127.0.0.1:8000/site/
//   COUNT=300 LOADS=25 node tools/random-pick-check.mjs <site-url>      (settings: see tools/watch3d-browser.mjs)

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

await lib.run(async () => {
  const [url] = process.argv.slice(2);
  if (!url) throw new lib.UsageError('usage: node tools/random-pick-check.mjs <site-url>');
  const COUNT = lib.envNumber('COUNT', 300), LOADS = lib.envNumber('LOADS', 25);
  return lib.withPage({ width: 1400, height: 900 }, async (page) => {
    const reasons = [];
    const base = url + (url.includes('?') ? '&' : '?') + 'gl=0';   // flat page: arrival and Randomize are the flat list's
    await page.goto(base);
    await lib.sleep(1500);
    const info = JSON.parse(await page.evaluate(`JSON.stringify({
      low: window.WBMWatches.filter(w => w.lowQuality).map(w => w.face),
      all: window.WBMWatches.map(w => w.face)
    })`));
    console.log(`watches: ${info.all.length}; lower quality: ${info.low.join(', ') || '(none)'}`);
    if (!info.low.length) reasons.push('no watch is marked lower quality, so this check proves nothing');
    if (info.low.length >= info.all.length) reasons.push('every watch is marked lower quality');

    const clicks = JSON.parse(await page.evaluate(`(() => {
      const out = [], b = document.getElementById('dialRandom');
      for (let i = 0; i < ${COUNT}; i++) { b.click(); out.push(window.WBMDials.current()); }
      return JSON.stringify(out);
    })()`));
    const arrival3d = JSON.parse(await page.evaluate(`JSON.stringify(Array.from({ length: ${COUNT} }, () => window.WBMRandomFace && window.WBMRandomFace()))`));
    const loads = [];
    for (let i = 0; i < LOADS; i++) {
      await page.evaluate('localStorage.clear(); sessionStorage.clear()');
      await page.goto(base);
      await lib.sleep(400);
      loads.push(await page.evaluate('window.WBMDials.current()'));
    }
    const report = (what, picks) => {
      const bad = picks.filter((f) => info.low.includes(f));
      const seen = new Set(picks);
      console.log(`${what}: ${picks.length} picks, ${seen.size} different watches, ${bad.length} lower-quality`);
      if (bad.length) reasons.push(`${what} picked a lower-quality watch ${bad.length} times (${[...new Set(bad)].join(', ')})`);
      if (picks.some((f) => !info.all.includes(f))) reasons.push(`${what} returned something that is not a listed watch`);
    };
    report('Randomize', clicks);
    report('3D arrival (WBMRandomFace)', arrival3d);
    report('fresh page loads', loads);

    // A lower-quality watch still opens by name.
    for (const face of info.low) {
      const opened = await page.evaluate(`(window.WBMDials.choose(${JSON.stringify(face)}), window.WBMDials.current())`);
      console.log(`by name: ${face} -> ${opened}`);
      if (opened !== face) reasons.push(`${face} no longer opens by name`);
    }
    return lib.finish(reasons);
  });
});
