// Checks what a reader does with the guide, in headless Chromium: the bar's search (how many results of each kind for a
// few queries), going from a result to a pick, a brand and a main model line wherever they are in their lists, the
// links into the page (#picks, #index, #map, #lab-<model>), back and forward, the "Try it" links on the picks, and the
// bar's brand filters. Exits 1 if anything fails or the console reports an error.
//
//   node tools/guide-check.mjs [--profile desktop|phone] [--json FILE] <url>          e.g. http://127.0.0.1:8780/
//
// On the phone profile the bar is the dock at the foot of the screen: the search and the filters are used through its sheets.
//
// The page is opened on a flat dial (?dial=1&gl=0), so the 3D watch does not slow it. Run it against two versions and
// compare the "search" lines: they should be the same. Uses watch3d-browser.mjs, so nothing is installed.

import { writeFileSync } from 'node:fs';
import { withPage, run, sleep, UsageError } from './watch3d-browser.mjs';

const QUERIES = ['seiko', 'black bay', 'gmt', 'nomos', 'diver', 'tachymeter', 'otsuka'];
// What to go to from the search, and how to know the page got there.
const JUMPS = [
  { kind: 'Pick', q: 'patria small second', find: `[...document.querySelectorAll('#picks .card h3')].find(h => h.textContent.startsWith('Patria Small Second'))` },
  { kind: 'Pick', q: 'black bay pro opaline', find: `[...document.querySelectorAll('#picks .card h3')].find(h => h.textContent.startsWith('Black Bay Pro'))` },
  { kind: 'Brand', q: 'felipe pikullik', find: `[...document.querySelectorAll('#rows .row .n')].find(n => n.textContent.startsWith('Felipe Pikullik'))` },
  { kind: 'Brand', q: 'invicta', find: `[...document.querySelectorAll('#rows .row .n')].find(n => n.textContent.startsWith('Invicta'))` },
  { kind: 'Model line', q: 'no.8 otsuka', find: `[...document.querySelectorAll('#rows details.models[open] li .mn')].find(n => n.textContent.startsWith('No.8'))` },
];

const inView = (expr) => `(() => { const n = ${expr}; if (!n) return 'missing'; const r = n.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? 'in view' : 'off screen at ' + Math.round(r.top); })()`;

async function main() {
  const args = process.argv.slice(2);
  let json = null, profile = 'desktop';
  for (;;) {
    if (args[0] === '--json') { json = args[1]; args.splice(0, 2); }
    else if (args[0] === '--profile') { profile = args[1]; args.splice(0, 2); }
    else break;
  }
  const PROFILES = { desktop: { width: 1440, height: 900, scale: 1 }, phone: { width: 412, height: 823, scale: 2.625 } };
  const phone = profile === 'phone';
  const base = args[0];
  if (!base || !PROFILES[profile]) throw new UsageError('usage: node tools/guide-check.mjs [--profile desktop|phone] [--json FILE] <url>');
  const url = (hash = '') => new URL('?dial=1&gl=0' + hash, base).href;
  const out = { search: {}, jumps: {}, links: {}, history: null, tryIt: null, filters: null }, bad = [];
  const settle = async (page, ms = 2500) => { await sleep(ms); await page.evaluate('new Promise(r => requestAnimationFrame(() => r(true)))'); };

  await withPage(PROFILES[profile], async (page) => {
    if (phone) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.goto(url()); await settle(page, 1500);
    const type = async (q) => {
      // On a phone the search is in a sheet the dock opens.
      if (phone) { await page.evaluate(`(() => { const r = document.getElementById('railQ'); if (r && r.offsetParent) return true; const b = document.querySelector('.dock-find'); if (b) b.click(); return true; })()`); await sleep(300); }
      await page.evaluate(`(() => { const i = document.getElementById('railQ'); i.focus(); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      // The results can wait for data to arrive; take them once two looks in a row agree.
      let last = null;
      for (let i = 0; i < 40; i++) {
        await sleep(150);
        const now = await page.evaluate(`JSON.stringify([...document.querySelectorAll('#railRes .fg-h')].map(h => [h.firstChild.textContent, +h.lastChild.textContent]))`);
        if (now === last && now !== '[]') break;
        last = now;
      }
      return Object.fromEntries(JSON.parse(last || '[]'));
    };
    for (const q of QUERIES) {
      out.search[q] = await type(q);
      console.log(`search "${q}": ${JSON.stringify(out.search[q])}`);
      if (!Object.keys(out.search[q]).length) bad.push(`search "${q}" found nothing`);
    }
    for (const j of JUMPS) {
      await page.goto(url()); await settle(page, 1200);
      await type(j.q);
      const clicked = await page.evaluate(`(() => { const r = [...document.querySelectorAll('#railRes .fr')].find(n => { const k = n.querySelector('.fr-k'); return k && k.textContent.toLowerCase() === ${JSON.stringify(j.kind.toLowerCase())}; }); if (!r) return false; r.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); r.click(); return r.querySelector('.fr-n').textContent; })()`);
      await settle(page, 3000);
      const where = clicked ? await page.evaluate(inView(j.find)) : 'no result of that kind';
      out.jumps[`${j.kind}: ${j.q}`] = where;
      console.log(`jump ${j.kind.padEnd(5)} "${j.q}" -> ${clicked || '-'}: ${where}`);
      if (where !== 'in view') bad.push(`jump to ${j.kind} "${j.q}": ${where}`);
    }

    const LINKS = [
      ['#picks', `document.querySelector('#picks h2')`],
      ['#index', `document.querySelector('#index h2')`],
      ['#map', `document.getElementById('map')`],
      ['#lab-tachymeter', `document.querySelector('#labTabs button[aria-pressed="true"]')`],
      ['#lab-bezel-countdown', `document.querySelector('#labTabs button[aria-pressed="true"]')`],
    ];
    for (const [hash, expr] of LINKS) {
      await page.goto('about:blank'); await page.goto(url(hash)); await settle(page, 3000);
      const where = await page.evaluate(inView(expr));
      const what = hash.startsWith('#lab-') ? await page.evaluate(`(() => { const b = ${expr}; return b ? b.dataset.id : null; })()`) : null;
      out.links[hash] = what ? `${where}, tab ${what}` : where;
      console.log(`link ${hash.padEnd(21)} ${out.links[hash]}`);
      if (where !== 'in view' || (hash.startsWith('#lab-') && !hash.startsWith('#lab-' + what))) bad.push(`link ${hash}: ${out.links[hash]}`);
    }

    // Back and forward between two sections reached by the page's own links.
    await page.goto(url()); await settle(page, 1200);
    for (const h of ['#picks', '#index']) { await page.evaluate(`document.querySelector('.jump a[href="${h}"]').click(), true`); await settle(page, 2000); }
    await page.evaluate('history.back(), true'); await settle(page, 2500);
    const back = await page.evaluate(`location.hash + ' ' + ${inView(`document.querySelector('#picks h2')`)}`);
    await page.evaluate('history.forward(), true'); await settle(page, 2500);
    const fwd = await page.evaluate(`location.hash + ' ' + ${inView(`document.querySelector('#index h2')`)}`);
    out.history = { back, forward: fwd };
    console.log(`history back: ${back}; forward: ${fwd}`);
    if (!/^#picks\b.* in view$/.test(back)) bad.push(`back: ${back}`);
    if (!/^#index\b.* in view$/.test(fwd)) bad.push(`forward: ${fwd}`);

    // "Try it" links on the first twelve picks, and that one opens its working model.
    await page.goto(url('#picks')); await settle(page, 2500);
    out.tryIt = await page.evaluate(`[...document.querySelectorAll('#picks .card')].slice(0, 12).reduce((s, c) => s + c.querySelectorAll('a[href^="#lab-"]').length, 0)`);
    const tried = await page.evaluate(`(() => { const a = document.querySelector('#picks .card a[href^="#lab-"]'); if (!a) return null; a.click(); return a.getAttribute('href'); })()`);
    await settle(page, 3000);
    const opened = tried ? await page.evaluate(`(() => { const b = document.querySelector('#labTabs button[aria-pressed="true"]'); return (b ? b.dataset.id : 'none') + ', ' + ${inView(`document.getElementById('labStage')`)}; })()`) : 'no link';
    console.log(`try it: ${out.tryIt} links on the first 12 picks; ${tried} -> ${opened}`);
    if (!tried || !opened.startsWith(tried.slice(5).split('-')[0]) || !/in view$/.test(opened)) bad.push(`try it: ${tried} -> ${opened}`);

    // The bar's filters drive the list: show all brands, then one price band, then reset. They join the bar once the
    // first screen has scrolled away, so the page is scrolled to the list first.
    await page.goto(url()); await settle(page, 1500);
    await page.evaluate(`(document.getElementById('index').scrollIntoView(), true)`); await settle(page, 2000);
    const count = () => page.evaluate(`document.getElementById('count').textContent`);
    const setSel = (label, value) => page.evaluate(`(() => { const l = [...document.querySelectorAll('.rail-fld')].find(f => f.firstChild.textContent === ${JSON.stringify(label)}); const s = l && l.querySelector('select'); if (!s) return false; s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const f = {};
    // On a phone the filters are in the Sections sheet.
    if (phone) { await page.evaluate(`(document.querySelector('.dock-secs').click(), true)`); await settle(page, 1200); }
    f.start = await count();
    f.showAll = (await setSel('Show', 'all')) ? (await settle(page, 1200), await count()) : 'no Show field';
    // Where the list has pages, a filter change redraws its first page rather than adding to the rows shown.
    f.rowsShown = await page.evaluate(`document.querySelectorAll('#rows .row[data-b]').length`);
    const tier = await page.evaluate(`(() => { const b = document.querySelectorAll('#tabs button')[2]; return b ? b.dataset.t : null; })()`);
    f.tier = tier && (await setSel('Price', tier)) ? (await settle(page, 1200), await count()) : 'no Price field';
    f.reset = await page.evaluate(`(() => { const b = document.querySelector('.rail-reset'); if (!b) return false; b.click(); return true; })()`) ? (await settle(page, 1200), await count()) : 'no Reset';
    out.filters = f;
    console.log(`filters: ${JSON.stringify(f)}`);
    if (await page.evaluate(`!!document.getElementById('rowPager')`) && f.rowsShown !== 24) bad.push(`filters: ${f.rowsShown} rows after Show all`);
    if (f.start === f.showAll || f.showAll === f.tier || /^no /.test(f.showAll + f.tier + f.reset)) bad.push(`filters: ${JSON.stringify(f)}`);

    // Pages, where the lists have them (an older page shows every pick and brand at once, and skips this): a link to a
    // later page, Show more, the page links with Back and Forward, a reload part-way down, and a filter kept in the address.
    if (await page.evaluate(`!!document.getElementById('rowPager')`)) {
      const st = (sel) => `(() => { const box = document.querySelector('${sel}'); const at = box && box.querySelector('.pg-at'); return location.hash + ' | ' + (at ? at.textContent : 'no pager') + ' | ' + ${inView(`document.querySelector('${sel}').parentNode`)}; })()`;
      const P = {};
      const look = async (name, want, sel) => { const got = await page.evaluate(st(sel)); P[name] = got; if (!want.test(got)) bad.push(`pages ${name}: ${got}`); };
      await page.goto(url('#index?page=3')); await settle(page, 2500);
      await look('deep link #index?page=3', /^#index\?page=3 \| 49–72 of 97 brands \| in view/, '#rowPager');
      await page.goto(url('#brands?show=all&sort=az&page=2')); await settle(page, 2500);
      await look('old name #brands?show=all&sort=az&page=2', /^#index\?show=all&sort=az&page=2 \| 25–48 of 439 brands/, '#rowPager');
      P.firstRow = await page.evaluate(`document.querySelector('#rows .row[data-b] .n').textContent.slice(0, 30)`);
      // Show more on the brand list adds 24 rows, with each price tier named once.
      await page.goto(url('#index')); await settle(page, 2500);
      await page.evaluate(`(document.querySelector('#rowPager [data-more]').click(), true)`); await settle(page, 1200);
      await look('brands show more', /^#index\?page=1-2 \| 1–48 of 97 brands/, '#rowPager');
      P.brandRows = await page.evaluate(`(() => { const n = [...document.querySelectorAll('#rows .tiername')].map(t => t.textContent); return document.querySelectorAll('#rows .row[data-b]').length + ' rows, tiers ' + n.join(', ') + (new Set(n).size === n.length ? '' : ' REPEATED'); })()`);
      if (!/^48 rows/.test(P.brandRows) || /REPEATED/.test(P.brandRows)) bad.push(`pages brands show more: ${P.brandRows}`);
      await page.goto(url('#picks?f=chrono')); await settle(page, 2500);
      await look('filter in the address', /^#picks\?f=chrono \| 1–12 of \d+ picks/, '#pickPager');
      P.chronoPressed = await page.evaluate(`document.querySelector('#pfilter [aria-pressed="true"]').dataset.k`);
      if (P.chronoPressed !== 'chrono') bad.push(`pages: filter button ${P.chronoPressed}`);
      await page.goto(url('#picks')); await settle(page, 2500);
      await page.evaluate(`(document.querySelector('#pfilter [data-k="all"]').click(), true)`); await settle(page, 800);
      await look('picks page 1', /^#picks \| 1–12 of 68 picks/, '#pickPager');
      // Show more adds cards under the ones shown, so a "Where to buy" opened above stays open.
      await page.evaluate(`(document.querySelector('#picks .card details').open = true, true)`);
      await page.evaluate(`(document.querySelector('#pickPager [data-more]').click(), true)`); await settle(page, 800);
      P.keptOpen = await page.evaluate(`document.querySelector('#picks .card details').open`);
      if (!P.keptOpen) bad.push('pages: Show more closed a card opened above');
      await look('show more', /^#picks\?page=1-2 \| 1–24 of 68 picks/, '#pickPager');
      P.cards = await page.evaluate(`document.querySelectorAll('#picks .card').length`);
      if (P.cards !== 24) bad.push(`pages: ${P.cards} cards after Show more`);
      await page.evaluate(`(document.querySelector('#pickPager a[aria-label="Page 4"]').click(), true)`); await settle(page, 1200);
      await look('page link', /^#picks\?page=4 \| 37–48 of 68 picks \| in view/, '#pickPager');
      await page.evaluate(`(document.querySelector('#pickPager a[rel="next"]').click(), true)`); await settle(page, 1200);
      await look('next', /^#picks\?page=5 \| 49–60 of 68 picks/, '#pickPager');
      await page.evaluate('history.back()'); await settle(page, 1500);
      await look('back', /^#picks\?page=4 \| 37–48 of 68 picks \| in view/, '#pickPager');
      await page.evaluate('history.back()'); await settle(page, 1500);
      await look('back again', /^#picks\?page=1-2 \| 1–24 of 68 picks/, '#pickPager');
      await page.evaluate('history.forward()'); await settle(page, 1500);
      await look('forward', /^#picks\?page=4 \| 37–48 of 68 picks \| in view/, '#pickPager');
      const y0 = await page.evaluate(`(scrollBy(0, 300), scrollY)`); await settle(page, 1200);
      await page.send('Page.reload', {}); await settle(page, 3000);
      const y1 = await page.evaluate('scrollY');
      P.reload = `${y0} -> ${y1}`;
      await look('reload', /^#picks\?page=4 \| 37–48 of 68 picks/, '#pickPager');
      if (Math.abs(y1 - y0) > 4) bad.push(`pages reload: scroll ${P.reload}`);
      // The links back to page 1 (the number, and Previous from page 2) show page 1, and the keyboard moves to its first card.
      await page.evaluate(`(document.querySelector('#pickPager a[aria-label="Page 1"]').click(), true)`); await settle(page, 1200);
      await look('page 1 link', /^#picks \| 1–12 of 68 picks \| in view/, '#pickPager');
      P.focus = await page.evaluate(`document.activeElement === document.querySelector('#picks .card') ? 'first card' : document.activeElement.tagName`);
      if (P.focus !== 'first card') bad.push(`pages: focus after a page link is on ${P.focus}`);
      await page.evaluate(`(document.querySelector('#pickPager a[aria-label="Page 2"]').click(), true)`); await settle(page, 1200);
      await page.evaluate(`(document.querySelector('#pickPager a[rel="prev"]').click(), true)`); await settle(page, 1200);
      await look('previous to page 1', /^#picks \| 1–12 of 68 picks \| in view/, '#pickPager');
      // Back to a working model's address returns to where the reader was, not to the top of the section.
      await page.goto(url('#lab-tachymeter')); await settle(page, 2500);
      const ly0 = await page.evaluate(`(scrollBy(0, 500), scrollY)`); await settle(page, 1200);
      await page.evaluate(`(document.querySelector('.jump a[href="#index"]').click(), true)`); await settle(page, 1500);
      await page.evaluate('history.back()'); await settle(page, 2000);
      const lab = await page.evaluate(`location.hash + ' ' + Math.round(scrollY) + ' ' + (document.querySelector('#labTabs button[aria-pressed="true"]') || {}).dataset?.id`);
      P.labBack = `${ly0} -> ${lab}`;
      if (lab !== `#lab-tachymeter ${ly0} tachymeter` && !(lab.startsWith('#lab-tachymeter') && Math.abs(+lab.split(' ')[1] - ly0) <= 4 && lab.endsWith('tachymeter'))) bad.push(`pages lab back: ${P.labBack}`);
      out.pages = P;
      for (const [k, v] of Object.entries(P)) console.log(`pages ${k.padEnd(42)} ${v}`);
    }

    // What's new: the dot shows until the newest entry has been opened, the bell opens the notes, and the dot stays away after.
    {
      await page.goto(url()); await page.evaluate(`(() => { localStorage.removeItem('wbm-news'); return true; })()`);
      await page.goto(url()); await settle(page, 2000);
      const dot = await page.evaluate(`!document.getElementById('newsDot').hidden`);
      await page.evaluate(`(() => { document.getElementById('newsBtn').click(); return true; })()`); await settle(page, 1200);
      const box = await page.evaluate(`(() => { const b = document.getElementById('news'); return {open: b.open, first: (b.querySelector('h3') || {}).textContent || '', earlier: (b.querySelector('summary') || {}).textContent || ''}; })()`);
      await page.evaluate(`(() => { document.querySelector('#news .news-close').click(); return true; })()`); await settle(page, 300);
      await page.goto(url()); await settle(page, 2000);
      const after = await page.evaluate(`!document.getElementById('newsDot').hidden`);
      out.news = { dot, open: box.open, first: box.first, earlier: box.earlier, dotAfter: after };
      console.log(`news: dot ${dot}, opens ${box.open}: "${box.first}", ${box.earlier}; dot after ${after}`);
      if (!dot || !box.open || !box.first || !/Earlier releases \(\d+\)/.test(box.earlier) || after) bad.push(`news: ${JSON.stringify(out.news)}`);
    }

    const errs = page.messages.filter((m) => m.kind === 'error' || m.kind === 'uncaught' || m.kind === 'request');
    for (const m of errs) bad.push(`console ${m.kind}: ${m.text}`);
  });
  if (json) writeFileSync(json, JSON.stringify(out, null, 2));
  console.log(bad.length ? 'FAIL\n  ' + bad.join('\n  ') : 'ok');
  if (bad.length) process.exitCode = 1;
}

run(main);
