#!/usr/bin/env node
// Checks the watch lists and the random choice against site/watches.js: only listed watches are offered (of the builds
// made to compare AI models, just the one WBMFeatured names; of a family's sizes, one line for them all), and no random choice lands on any other watch, or on a
// lower-quality render (one whose builtBy is not a Fable or Opus model and which isn't featured). In headless Chromium it
//   1. reads both watch lists on the page,
//   2. clicks Randomize COUNT times (default 300), reading the face each time,
//   3. calls the 3D arrival's random choice (window.WBMRandomFace) COUNT times,
//      also with each watch in turn as the one showing, which must not come again, nor another size of it, and presses the
//      page's own Random button PRESSES times (default 40) with the 3D watches on, reading the face and the address,
//   4. loads the page afresh LOADS times (default 25) with empty storage, reading the face it opens on,
//   5. opens every watch that isn't listed by name: it must still show, and be in the list only while it does,
//      or under its family's line, which is always there.
//   6. goes home after each of those: the home page must not have kept it as the reader's choice.
// It also fails when every watch may be picked, so the test cannot pass by having nothing to catch.
//
//   node tools/random-pick-check.mjs http://127.0.0.1:8000/site/
//   COUNT=300 LOADS=25 node tools/random-pick-check.mjs <site-url>      (settings: see tools/watch3d-browser.mjs)

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

await lib.run(async () => {
  const [url] = process.argv.slice(2);
  if (!url) throw new lib.UsageError('usage: node tools/random-pick-check.mjs <site-url>');
  const COUNT = lib.envNumber('COUNT', 300), LOADS = lib.envNumber('LOADS', 25), PRESSES = lib.envNumber('PRESSES', 40);
  return lib.withPage({ width: 1400, height: 900 }, async (page) => {
    const reasons = [];
    const base = url + (url.includes('?') ? '&' : '?') + 'gl=0';   // flat page: arrival and Randomize are the flat list's
    await page.goto(base);
    await lib.sleep(1500);
    const info = JSON.parse(await page.evaluate(`JSON.stringify({
      all: window.WBMWatches.map(w => w.face),
      ids: window.WBMWatches.map(w => w.id),
      listed: window.WBMWatches.filter(w => w.listed).map(w => w.face),
      random: window.WBMWatches.filter(w => w.random).map(w => w.face),
      benchmarks: window.WBMWatches.filter(w => w.benchmark && !w.family).map(w => [w.benchmark, w.id, w.listed]),
      families: window.WBMFamilies.map(f => [f.id, f.name, f.sizes.map(s => window.WBMWatches.find(w => w.id === s.watch)).map(w => [w.id, w.listed, w.listName])]),
      featured: window.WBMFeatured
    })`));
    const unlisted = info.all.filter((f) => !info.listed.includes(f));
    console.log(`watches: ${info.all.length}; listed: ${info.listed.length}; not listed: ${unlisted.join(', ') || '(none)'}`);
    if (info.random.length >= info.all.length) reasons.push('every watch may be picked at random, so this check proves nothing');
    for (const [group, id, listed] of info.benchmarks) {
      if (listed !== (info.featured[group] === id)) reasons.push(`${id} is ${listed ? '' : 'not '}listed, against WBMFeatured`);
    }

    for (const [id, name, sizes] of info.families) {
      if (sizes.map(([, listed]) => listed).join() !== sizes.map((_, i) => i === 0).join()) reasons.push(`family ${id}: only its first size may have a line`);
      if (sizes.some(([, , line]) => line !== name)) reasons.push(`family ${id}: its line should say ${name}`);
    }

    // The lists: exactly the listed watches, each once. With the flat view open both hold the same faces.
    // A list's entry is the watch's name with, once they are in, its price and what can be changed (js/watch-prices.js).
    // A family's line speaks for all its sizes.
    const sizes = (w) => `(${w}.family ? window.WBMFamilies.find(f => f.id === ${w}.family).sizes.map(s => s.watch) : ${w}.id)`;
    const worded = (w) => `(window.WBMPrices ? window.WBMPrices.listName(${sizes(w)}, ${w}.listName) : ${w}.listName)`;
    for (let i = 0; i < 50 && !(await page.evaluate(`!!window.WBMPrices`)); i++) await lib.sleep(100);
    const lists = async () => JSON.parse(await page.evaluate(`JSON.stringify(['dialPick', 'dialWatch'].map(id =>
      [id, Array.from((document.getElementById(id) || { options: [] }).options, o => o.textContent.trim())]))`));
    const names = JSON.parse(await page.evaluate(`JSON.stringify(window.WBMWatches.filter(w => w.listed).map(w => ${worded('w')}))`));
    await page.evaluate(`window.WBMDials.choose(${JSON.stringify(info.random[0])})`);
    for (const [id, shown] of await lists()) {
      console.log(`${id}: ${shown.length} watches`);
      if ([...shown].sort().join('|') !== [...names].sort().join('|')) reasons.push(`${id} doesn't show exactly the listed watches: ${shown.join(', ')}`);
    }
    // The line of how many there are (#dialCount) against the list itself: its entries, and the versions their marks give.
    const said = await page.evaluate(`(document.getElementById('dialCount') || {}).textContent || ''`);
    const marks = names.map((n) => (n.match(/ · (\d+ (?:versions|straps)(?:, \d+ straps)?)$/) || [, '1'])[1].match(/\d+/g).reduce((a, b) => a * b, 1));
    const should = `${names.length} watches · ${marks.reduce((a, b) => a + b, 0)} versions`;
    console.log(`count: ${said}`);
    if (said !== should) reasons.push(`the page says "${said}", but its list makes it "${should}"`);

    const clicks = JSON.parse(await page.evaluate(`(() => {
      const out = [], b = document.getElementById('dialRandom');
      for (let i = 0; i < ${COUNT}; i++) { b.click(); out.push(window.WBMDials.current()); }
      return JSON.stringify(out);
    })()`));
    const arrival3d = JSON.parse(await page.evaluate(`JSON.stringify(Array.from({ length: ${COUNT} }, () => window.WBMRandomFace && window.WBMRandomFace()))`));
    const line = `(f => (w => w.line || w.id)(window.WBMWatches.find(w => w.face === f)))`;
    const again = JSON.parse(await page.evaluate(`JSON.stringify(window.WBMWatches.flatMap(w => Array.from({ length: 20 }, () => window.WBMRandomFace(w.face)).filter(f => ${line}(f) === ${line}(w.face)).map(f => [w.face, f])))`));
    console.log(`with each watch showing: it came again ${again.length} times`);
    if (again.length) reasons.push(`the random choice gave the watch already showing (${again[0].join(' -> ')})`);
    // The button itself, in the 3D page. The face and the address change at once; the watch is built after.
    const pressed = [];
    await page.goto(url + (url.includes('?') ? '&' : '?') + 'wrist=0');
    const B = `[...document.querySelectorAll('.r-any')].find(b => b.offsetWidth)`;
    for (let i = 0; i < 100 && !(await page.evaluate(`!!document.querySelector('#dialStage.full') && !!${B}`)); i++) await lib.sleep(200);
    if (!(await page.evaluate(`!!${B}`))) reasons.push('the page shows no Random button');
    else for (let i = 0; i < PRESSES; i++) {
      const [was, is, sameLine, at] = JSON.parse(await page.evaluate(`(() => { const was = window.WBMDials.current(); ${B}.click(); const is = window.WBMDials.current(); return JSON.stringify([was, is, ${line}(was) === ${line}(is), location.pathname]); })()`));
      pressed.push(is);
      if (sameLine) reasons.push(`the Random button gave the watch already showing (${was} -> ${is})`);
      const id = info.ids[info.all.indexOf(is)];
      if (!at.endsWith(`/watch/${id}/`)) reasons.push(`the Random button opened ${id}, but the address is ${at}`);
      await lib.sleep(60);
    }
    const loads = [];
    for (let i = 0; i < LOADS; i++) {
      await page.evaluate('localStorage.clear(); sessionStorage.clear()');
      await page.goto(base);
      await lib.sleep(400);
      loads.push(await page.evaluate('window.WBMDials.current()'));
    }
    const report = (what, picks) => {
      const bad = picks.filter((f) => !info.random.includes(f));
      const seen = new Set(picks);
      console.log(`${what}: ${picks.length} picks, ${seen.size} different watches, ${bad.length} not allowed`);
      if (bad.length) reasons.push(`${what} picked a watch it may not ${bad.length} times (${[...new Set(bad)].join(', ')})`);
    };
    report('Randomize', clicks);
    report('3D arrival (WBMRandomFace)', arrival3d);
    if (pressed.length) report('the Random button', pressed);
    report('fresh page loads', loads);

    // A watch that isn't listed still opens by name, and is in the lists while it shows.
    for (const face of unlisted) {
      const opened = await page.evaluate(`(window.WBMDials.choose(${JSON.stringify(face)}), window.WBMDials.current())`);
      const label = await page.evaluate(`(s => s.selectedIndex < 0 ? '' : s.options[s.selectedIndex].textContent.trim())(document.getElementById('dialPick'))`);
      console.log(`by name: ${face} -> ${opened} ("${label}")`);
      if (opened !== face) reasons.push(`${face} no longer opens by name`);
      const want = await page.evaluate(`window.WBMWatches.find(w => w.face === ${JSON.stringify(face)})`.replace(/^(.*)$/, `(w => ${worded('w')})($1)`));
      if (label !== want) reasons.push(`${face} is open but the list shows "${label}"`);
    }
    await page.evaluate(`window.WBMDials.choose(${JSON.stringify(info.random[0])})`);
    for (const [id, shown] of await lists()) if (shown.length !== info.listed.length) reasons.push(`${id} kept a watch that isn't listed`);
    // A build that isn't listed, opened by its own address, is not kept for the visit: the home page, flat, must not show it.
    for (const id of info.all.map((f, i) => [f, info.ids[i]]).filter(([f]) => unlisted.includes(f)).map(([, i]) => i)) {
      await page.evaluate('localStorage.clear(); sessionStorage.clear()');
      await page.goto(`${url}?gl=0&dial=${id}`);
      await lib.sleep(300);
      const there = await page.evaluate('window.WBMDials.current()');
      await page.evaluate(`window.WBMDials.choose(${JSON.stringify(there)})`);   // as watch3d.js does when it opens one
      await page.goto(base);
      await lib.sleep(300);
      const home = await page.evaluate('window.WBMDials.current()');
      console.log(`home after ${id}: ${home}`);
      if (!unlisted.includes(there)) reasons.push(`${id} did not open by its address`);
      if (unlisted.includes(home)) reasons.push(`the home page shows ${home}, a build that isn't listed, after a visit to it`);
    }
    return lib.finish(reasons);
  });
});
