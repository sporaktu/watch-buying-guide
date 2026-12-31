// Checks what a reader does with the guide's pages, in headless Chromium. Exits 1 if anything fails or the console reports
// an error. Its parts don't depend on each other, so they can run at the same time, each in a browser of its own:
//
//   node tools/guide-check.mjs [--profile desktop|phone] [--only PART,PART] [--table FILE] <url>     e.g. http://127.0.0.1:8780/
//
//   pages    every page opens with its own title, one main heading, its place marked in the navigation, nothing wider than the
//            window; and the links between the pages work, from a watch's and a brand's page too, and to a side project and back
//   old      every kind of link from when the guide was one page opens the page and the state it named (--table writes them
//            as a Markdown table)
//   search   how many results of each kind a few searches give, and going from a result to its pick, brand or model line
//   lists    the lists growing by themselves, the link under them, Back and Forward, a reload part-way down, and filters kept in the address
//   rest     the "Try it" links on the picks, the bar's brand filters, the map's links, and What's new
//
// On the phone profile the bar is the dock at the foot of the screen: the search and the filters are used through its sheets.
// The home page is opened on a flat dial (?dial=1&gl=0), so the 3D watch does not slow it. Uses watch3d-browser.mjs, so
// nothing is installed. It waits for what it expects rather than for a time, so a part takes well under a minute.
import { readFileSync, writeFileSync } from 'node:fs';
import { withPage, run, sleep, UsageError } from './watch3d-browser.mjs';
import { PAGES } from '../site/js/pages.js';

// How many brands the data holds, so the list checks follow it.
const BRANDS = JSON.parse(readFileSync(new URL('../site/data/brands.json', import.meta.url))).tiers.reduce((n, t) => n + t.rows.length, 0);
// By the address made with the old name, the name the brand has now.
const WAS = Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../site/data/brands.json', import.meta.url))).was || {})
  .map(([name, was]) => [was.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name]));

const FLAT = '?dial=1&gl=0';
const J = JSON.stringify;
// In view: some of it is on the screen.
const seen = (expr) => `(() => { const n = ${expr}; if (!n) return false; const r = n.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < innerHeight; })()`;
const el = (sel) => `document.querySelector(${J(sel)})`;
const at = (box) => `((${el(box + ' .pg-at')} || {}).textContent || '')`;
const pressed = (box) => `((b) => b ? b.dataset.k || b.dataset.t || b.dataset.id : '')(document.querySelector(${J(box + ' [aria-pressed="true"]')}))`;

// Old address, the address it should open now, and what must be true there. Watches' queries stay with the home page.
const card = (name) => `[...document.querySelectorAll('#picks .card h3')].find(h => h.textContent.startsWith(${J(name)}))`;
const row = (name) => `[...document.querySelectorAll('#rows .row .n')].find(n => n.textContent.startsWith(${J(name)}))`;
// A working model is drawn and in sight, and is the kind the address names.
const model = (key) => { const [id, kind] = key.split('-'); return `${seen(el(`#lab-${id} svg`))}${kind ? ` && ${pressed(`#lab-${id} .lab-mode`)} === ${J(kind)}` : ''} && Math.abs(${el(`#lab-${id}`)}.getBoundingClientRect().top) < 120`; };
const OLD = [
  ['#guide', 'how-to-buy/', seen(el('h1'))],
  ['#picks', 'picks/', `${seen(el('h1'))} && document.querySelectorAll('#picks .card').length > 0`],
  ['#lab', 'common-complications/', `${seen(el('h1'))} && !!${el('#lab-date svg.lab-dial')}`],
  ['#index', 'brands/', `${seen(el('h1'))} && document.querySelectorAll('#rows .row[data-b]').length > 0`],
  ['#map', 'map/', `${seen(el('h1'))} && !!${el('#mapPlot svg')}`],
  ['#brands', 'brands/#rows', seen(el('#rows'))],
  ['#rows', 'brands/#rows', seen(el('#rows'))],
  ['#pfilter', 'picks/#pfilter', seen(el('#pfilter'))],
  ['#pickGrid', 'picks/#pickGrid', seen(el('#pickGrid'))],
  ['#mapPlot', 'map/#mapPlot', seen(el('#mapPlot'))],
  ['#picks?page=2', 'picks/?page=2', `${at('#pickPager')}.startsWith('13–24 of')`],
  ['#picks?page=1-2', 'picks/?page=1-2', `${at('#pickPager')}.startsWith('1–24 of')`],
  ['#picks?f=chrono', 'picks/?f=chrono', `${pressed('#pfilter')} === 'chrono'`],
  ['#picks?f=manual&page=2', 'picks/?f=manual&page=2', `${pressed('#pfilter')} === 'manual' && ${at('#pickPager')}.startsWith('13–')`],
  ['#index?page=3', 'brands/?page=3', `${at('#rowPager')}.startsWith('49–72 of')`],
  ['#index?page=1-2', 'brands/?page=1-2', `${at('#rowPager')}.startsWith('1–48 of')`],
  ['#index?show=all', 'brands/?show=all', `${pressed('#show')} === 'all'`],
  ['#brands?show=all&sort=az&page=2', 'brands/?show=all&sort=az&page=2', `${pressed('#show')} === 'all' && ${el('#sort')}.value === 'az' && ${at('#rowPager')}.startsWith('25–48 of')`],
  ['#index?country=Japan', 'brands/?country=Japan', `${el('#country')}.value === 'Japan'`],
  ['#index?min=500&max=1500', 'brands/?min=500&max=1500', `${el('#pmin')}.value === '500' && ${el('#pmax')}.value === '1500'`],
  ['#index?q=seiko', 'brands/?q=seiko', `${el('#q')}.value === 'seiko' && ${seen(row('Seiko'))}`],
  ['#index?brand=tudor', 'brand/tudor/', seen(row('Tudor'))],
  ['#index?show=all&brand=invicta', 'brand/invicta/?show=all', seen(row('Invicta')), { rest: 'brand/invicta/' }],
  ...['sliderule', 'tachymeter', 'telemeter', 'stopwatch', 'gmt', 'bezel'].map((id) => [`#lab-${id}`, `common-complications/#lab-${id}`, model(id)]),
  ['#lab-bezel-countdown', 'common-complications/#lab-bezel-countdown', model('bezel-countdown')],
  // The page's address before it was called Common complications (MOVED, js/pages.js): each opens the same model on the new page
  ['try-them-out/', 'common-complications/', `${seen(el('h1'))} && !!${el('#lab-date svg.lab-dial')}`],
  ['try-them-out/#lab', 'common-complications/', seen(el('h1'))],
  ...['sliderule', 'tachymeter', 'telemeter', 'stopwatch', 'gmt', 'bezel'].map((id) => [`try-them-out/#lab-${id}`, `common-complications/#lab-${id}`, model(id)]),
  // The same addresses after a share page's, as Copy link and Back could leave them, and from the Benchmarks page
  ['map/#index?show=all', 'brands/?show=all', `${pressed('#show')} === 'all'`],
  ['brand/tudor/#index?page=2', 'brands/?page=2', `${at('#rowPager')}.startsWith('25–48 of')`],
  ['watch/explorer/?gl=0#picks', 'picks/', seen(el('h1'))],
  ['benchmarks/#picks', 'picks/', seen(el('h1'))],
  ['?dial=1&gl=0#picks?f=travel', 'picks/?f=travel', `${pressed('#pfilter')} === 'travel'`],
  // What stays where it is
  // a number has always been turned into the dial's name
  ['?dial=1&gl=0', '?dial=slide-rule-chronograph&gl=0', `!!${el("#dial canvas")} && /Breitling Navitimer/.test(${el("#dialName")}.textContent)`, { exact: true }],
  ['?dial=black-bay-chrono&gl=0', '', `/Black Bay/.test(${el('#dialName')}.textContent)`, { home: true }],
  ['?dial=explorer&view=back&gl=0', '', `/Explorer/.test(${el('#dialName')}.textContent)`, { home: true }],
  ['?dial=explorer&full=1&gl=0', '', `/Explorer/.test(${el('#dialName')}.textContent)`, { home: true }],
  ['watch/explorer/?gl=0&wrist=0', '', `/Explorer/.test(${el('#dialName')}.textContent)`, { home: true }],
  ['map/', 'map/', `!!${el('#mapPlot svg')}`],
  ['brand/tudor/', 'brand/tudor/', `${seen(row('Tudor'))} && !!${el('#mapPlot svg')}`],
  ['benchmarks/', 'benchmarks/', seen(el('h1'))],
];

const QUERIES = ['seiko', 'black bay', 'gmt', 'nomos', 'diver', 'tachymeter', 'otsuka', 'gift'];
// What to go to from the search on the home page, and how to know the reader got there.
const JUMPS = [
  ['Page', 'brand map', 'map/', el('h1')],
  ['Guide', 'buying as a gift', 'how-to-buy/', el('#buying-as-a-gift')],
  ['Pick', 'patria small second', 'picks/', card('Patria Small Second')],
  ['Pick', 'black bay pro opaline', 'picks/', card('Black Bay Pro')],
  ['Working model', 'telemeter', 'common-complications/', `(${model('telemeter')} && ${el('#lab-telemeter svg')})`],
  ['Brand', 'felipe pikullik', 'brand/felipe-pikullik/', row('Felipe Pikullik')],
  ['Brand', 'invicta', 'brand/invicta/', row('Invicta')],
  ['Model line', 'no.8 otsuka', 'brand/', `[...document.querySelectorAll('#rows details.models[open] li .mn')].find(n => n.textContent.startsWith('No.8'))`],
];

async function main() {
  const o = { profile: 'desktop' }, args = process.argv.slice(2);
  while (args[0] && args[0].startsWith('--')) { const k = args.shift().slice(2); if (!['profile', 'only', 'table'].includes(k)) throw new UsageError(`unknown option --${k}`); o[k] = args.shift(); }
  const PROFILES = { desktop: { width: 1440, height: 900, scale: 1 }, phone: { width: 412, height: 823, scale: 2.625 } };
  const only = o.only ? o.only.split(',') : ['pages', 'old', 'search', 'lists', 'rest'];
  if (!args[0] || !PROFILES[o.profile] || only.some((p) => !PARTS[p])) throw new UsageError('usage: node tools/guide-check.mjs [--profile desktop|phone] [--only pages,old,search,lists,rest] [--table FILE] <url>');
  const phone = o.profile === 'phone', base = new URL(args[0].replace(/\/?$/, '/')).href, bad = [];
  await withPage(PROFILES[o.profile], async (page) => {
    if (phone) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const t = {
      page, phone, o, base,
      fail: (s) => { bad.push(s); console.log('  FAIL ' + s); },
      // Wait for an expression to hold. The page may be on its way to another address, so an error is "not yet".
      async until(expr, ms = 10000) {
        for (const end = Date.now() + ms; ;) {
          try { const v = await page.evaluate(expr); if (v) return v; } catch { /* between two pages */ }
          if (Date.now() > end) return false;
          await sleep(60);
        }
      },
      // Open an address as if it were pasted into a new tab.
      async open(rel, ready = 'true') { await page.goto('about:blank'); await page.goto(base + rel); return t.until(`document.readyState === 'complete' && !!(${ready})`); },
      // Reload the current page and wait for the new document to finish loading so later checks never match the pre-reload page.
      async reload() { await page.evaluate('(window.__beforeReload = 1, true)'); await page.send('Page.reload', {}); return t.until(`!window.__beforeReload && document.readyState === 'complete'`); },
      where: async () => { const h = await page.evaluate('location.href'); return h.startsWith(base) ? h.slice(base.length) : h; },
      // Do something that ends at another address, and wait for that.
      async expect(name, js, rel, cond = 'true', ms) {
        if (js) await page.evaluate(`(() => { ${js}; return true; })()`);
        const ok = await t.until(`${rel instanceof RegExp ? `${rel}.test(location.href.slice(${base.length}))` : `location.href === ${J(base + rel)}`} && !!(${cond})`, ms);
        const now = await t.where();
        console.log(`  ${ok ? 'ok  ' : '    '} ${name} -> /${now}`);
        if (!ok) t.fail(`${name}: at /${now}, wanted ${rel}${cond === 'true' ? '' : ` with ${cond.slice(0, 160)}`}`);
        return ok;
      },
      // Let scrolling and the address settle where a scroll position is about to be read.
      still: () => sleep(450),
    };
    for (const p of only) { console.log(p); const from = Date.now(); await PARTS[p](t); console.log(`  ${p}: ${((Date.now() - from) / 1000).toFixed(0)} s`); }
    for (const m of page.messages) if (['error', 'uncaught', 'request'].includes(m.kind) && !/ERR_ABORTED/.test(m.text)) bad.push(`console ${m.kind}: ${m.text}`);
  });
  console.log(bad.length ? 'FAIL\n  ' + bad.join('\n  ') : 'ok');
  if (bad.length) process.exitCode = 1;
}

const PARTS = {
  async pages(t) {
    const titles = new Set();
    const rel = [...PAGES.map((p) => [p.path + (p.id === 'home' ? FLAT : ''), p.label]), ['watch/explorer/?gl=0&wrist=0', '3D watches'], ['brand/tudor/', 'Brands']];
    for (const [path, label] of rel) {
      const ok = await t.open(path, `document.querySelectorAll('#railNav .rs-h, .rail .rs-h').length === ${PAGES.length}`);
      const got = JSON.parse(await t.page.evaluate(`JSON.stringify({ title: document.title, h1: document.querySelectorAll('h1').length, on: [...document.querySelectorAll('.rail .rs-h[aria-current]')].map(a => a.textContent).join(), row: ((document.querySelector('.jump [aria-current]') || {}).textContent) || '', wide: document.documentElement.scrollWidth - innerWidth, links: [...document.querySelectorAll('.jump a')].map(a => a.href), rail: [...document.querySelectorAll('.rail .rs-h')].map(a => a.href) })`));
      console.log(`  /${path}: "${got.title}"`);
      if (!ok) t.fail(`/${path}: the navigation has not all its pages`);
      if (got.h1 !== 1) t.fail(`/${path}: ${got.h1} main headings`);
      if (got.on !== label || got.row !== label) t.fail(`/${path}: marked "${got.on}" and "${got.row}", not "${label}"`);
      if (got.wide > 0) t.fail(`/${path}: ${got.wide} px wider than the window`);
      if (titles.has(got.title)) t.fail(`/${path}: its title is another page's`);
      titles.add(got.title);
      const want = PAGES.map((p) => t.base + p.path).join();
      if (got.links.join() !== want) t.fail(`/${path}: the row of links goes to ${got.links}`);
      if (got.rail.join() !== want) t.fail(`/${path}: the bar goes to ${got.rail}`);
    }
    // Walk through the pages by the navigation itself.
    await t.open(FLAT, `document.querySelector('.rail .rs-h')`);
    for (const p of [...PAGES.slice(1), PAGES[0]]) {
      await t.expect(`the bar's ${p.label}`, `[...document.querySelectorAll('.rail .rs-h')].find(a => a.textContent === ${J(p.label)}).click()`, p.id === 'home' ? /^(?:watch\/[\w-]+\/)?(?:\?.*)?$/ : p.path, `document.documentElement.dataset.page === ${J(p.id)} && document.querySelector('.rail .rs-h')`);
    }
    // A side project opens from its card, and its page has the way back.
    await t.open('side-projects/', `document.querySelector('.project h2 a')`);
    await t.expect('a side project', `document.querySelector('.project h2 a').click()`, 'garage/', `document.querySelector('header .back')`);
    await t.expect('the way back from it', `document.querySelector('header .back').click()`, 'side-projects/', `document.querySelector('.rail .rs-h')`);
  },

  async old(t) {
    const rows = [];
    for (const [old, now, cond, how = {}] of OLD) {
      await t.page.goto('about:blank'); await t.page.goto(t.base + old);
      const want = how.home ? `document.documentElement.dataset.page === 'home'` : `[${[now, how.rest].filter((x) => x != null).map((x) => J(t.base + x))}].includes(location.href)`;
      const ok = await t.until(`${want} && !!(${cond})`);
      const at = await t.where();
      rows.push([old, at, ok]);
      console.log(`  ${ok ? 'ok  ' : '    '} /${old} -> /${at}`);
      if (!ok) t.fail(`/${old}: at /${at}, wanted /${now} with ${cond.slice(0, 160)}`);
    }
    // Typed into a page that is already open, and the step back from it.
    await t.open('how-to-buy/', 'true');
    await t.expect('an old address typed into an open page', `location.hash = '#picks?f=chrono'`, 'picks/?f=chrono', `${pressed('#pfilter')} === 'chrono'`);
    if (t.o.table) writeFileSync(t.o.table, `| Old link | Opens now | Result |\n| --- | --- | --- |\n${rows.map(([a, b, ok]) => `| \`/${a}\` | \`/${b}\` | ${ok ? 'right page and state' : 'WRONG'} |`).join('\n')}\n`);
  },

  async search(t) {
    const type = async (q) => {
      if (t.phone) { await t.page.evaluate(`(() => { const r = document.getElementById('railQ'); if (r && r.offsetParent) return true; const b = document.querySelector('.dock-find'); if (b) b.click(); return true; })()`); await t.until(`document.getElementById('railQ').offsetParent`); }
      await t.page.evaluate(`(() => { const i = document.getElementById('railQ'); i.focus(); i.value = ${J(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      // The results can wait for data to arrive; take them once three looks in a row agree.
      let last = null, same = 0;
      for (let i = 0; i < 80 && same < 2; i++) {
        await sleep(80);
        const now = await t.page.evaluate(`JSON.stringify([...document.querySelectorAll('#railRes .fg-h')].map(h => [h.firstChild.textContent, +h.lastChild.textContent]))`);
        same = now === last && now !== '[]' ? same + 1 : 0; last = now;
      }
      return last;
    };
    // The same results from any page.
    const first = {};
    for (const from of [FLAT, 'picks/', 'benchmarks/']) {
      await t.open(from, `document.getElementById('railQ')`);
      for (const q of QUERIES) {
        const got = await type(q);
        if (first[q] === undefined) { first[q] = got; console.log(`  "${q}": ${got}`); if (got === '[]') t.fail(`search "${q}" found nothing`); }
        else if (got !== first[q]) t.fail(`search "${q}" on /${from}: ${got}, not ${first[q]}`);
      }
    }
    for (const [kind, q, path, find] of JUMPS) {
      await t.open(FLAT, `document.getElementById('railQ')`); await type(q);
      await t.expect(`${kind} "${q}"`, `const r = [...document.querySelectorAll('#railRes .fr')].find(n => { const k = n.querySelector('.fr-k'); return k && k.textContent.toLowerCase() === ${J(kind.toLowerCase())}; }); if (r) r.click()`, new RegExp('^' + path), seen(find));
    }
    // And a result on the page that is open.
    await t.open('picks/', `document.getElementById('railQ') && document.querySelector('#picks .card')`); await type('patria small second');
    await t.expect('Pick on its own page', `[...document.querySelectorAll('#railRes .fr')].find(n => /^pick$/i.test(n.querySelector('.fr-k').textContent)).click()`, /^picks\//, seen(card('Patria Small Second')));
  },

  async lists(t) {
    const P = '#pickPager', R = '#rowPager', first = (s) => `${at(P)}.startsWith(${J(s)})`, rows = (s) => `${at(R)}.startsWith(${J(s)})`;
    const more = (box) => `document.querySelector('${box} [data-more]').click()`, before = (rel) => `document.querySelector('.pg-before a${rel}').click()`;
    const count = (sel) => t.page.evaluate(`document.querySelectorAll(${J(sel)}).length`), ROWS = '#rows .row[data-b]', CARDS = '#picks .card';
    const end = 'scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })';

    // The end of the list comes near: the next page is there, in the address, with nobody pressing anything. One jump to the
    // foot of the page adds what fits under it, not the whole list, and the keyboard stays where it was.
    await t.open('brands/?show=all', rows('1–24')); await t.still();
    if (await count(ROWS) !== 24) t.fail(`brands: ${await count(ROWS)} rows before any scrolling`);
    await t.expect('brands, the end of the list', end, /^brands\/\?show=all&page=1-[23]$/, `!${at(R)}.startsWith('1–24 ')`); await t.still(); await sleep(400);
    const jump = await count(ROWS);
    console.log(`  one jump to the foot of the page: ${jump} rows of ${BRANDS}`);
    if (jump > 96) t.fail(`brands: one jump to the foot of the page added ${jump - 24} rows`);
    const calm = await t.page.evaluate(`({ focus: document.activeElement === document.body, said: document.querySelector('#rowPager + [aria-live]').textContent, up: document.getElementById('rowPager').getBoundingClientRect().top > innerHeight })`);
    if (!calm.focus) t.fail('brands: the keyboard moved when a page was added by itself');
    if (!new RegExp(`^24 more brands\\. \\d+ of ${BRANDS} shown\\.$`).test(calm.said)) t.fail(`brands: a screen reader is told "${calm.said}"`);
    if (!calm.up) t.fail('brands: the end of the list is still on the screen');
    // Read on, a screen at a time, then reload: the same rows and the same place.
    for (let i = 0; i < 12; i++) { await t.page.evaluate(`(scrollBy({ top: innerHeight * .9, behavior: 'instant' }), true)`); await sleep(60); }
    // Let any in-flight auto-load triggered by those scrolls finish before snapshotting, so the pager is outside its 100% look-ahead zone.
    await t.until(`document.getElementById('rowPager').getBoundingClientRect().top > innerHeight * 2`);
    await t.still(); await sleep(400);
    const was = await t.page.evaluate(`({ y: Math.round(scrollY), n: document.querySelectorAll('${ROWS}').length, at: location.search })`);
    await t.reload();
    const same = await t.until(`document.querySelectorAll('${ROWS}').length === ${was.n} && Math.abs(scrollY - ${was.y}) <= 4 && location.search === ${J(was.at)}`);
    console.log(`  reload part-way down ${was.at}: ${was.n} rows at ${was.y}, then ${await count(ROWS)} at ${await t.page.evaluate('Math.round(scrollY)')}`);
    if (!same) t.fail(`brands: reload did not go back to ${J(was)}`);
    const tiers = await t.page.evaluate(`(() => { const n = [...document.querySelectorAll('#rows .tiername')].map(t => t.textContent); return new Set(n).size === n.length ? '' : n.join(); })()`);
    if (tiers) t.fail(`brands: a tier is named twice: ${tiers}`);
    // To the very end, where there is no more to load and the link is gone.
    await t.open('brands/', rows('1–24'));
    const whole = Number(((await t.page.evaluate(at('#rowPager'))).match(/of (\d+)/) || [])[1]);      // how many the page says are recommended: it grows with the picks
    if (!(whole >= 108)) t.fail(`brands: the list says it has ${whole} recommended`);
    for (let i = 0; i < 12; i++) {
      const n = await count(ROWS);
      if (n >= whole) break;
      await t.page.evaluate(`(${end}, true)`);
      await t.until(`document.querySelectorAll('${ROWS}').length > ${n}`, 2000);
    }
    if (!await t.until(`document.querySelectorAll('${ROWS}').length === ${whole} && document.querySelector('${R} [data-more]').hidden`)) t.fail(`brands: ${await count(ROWS)} rows at the end of the ${whole} recommended`);
    // The whole list from an address, built a page at a time.
    await t.open(`brands/?show=all&page=1-${Math.ceil(BRANDS / 24)}`, `document.querySelectorAll('${ROWS}').length === ${BRANDS}`);
    // A brand's own page: the list grows and the address stays the brand's.
    await t.open('brand/tudor/', `document.querySelector('#rows .row.found, #rows .row[data-b]')`); await t.still(); const b0 = await count(ROWS);
    await t.expect("a brand's page, the end of the list", end, 'brand/tudor/', `document.querySelectorAll('${ROWS}').length > ${b0}`);

    // The link: for the keyboard, which moves to the first new card. While it has the focus nothing is added.
    await t.open('picks/', first('1–12')); await t.still();
    await t.page.evaluate(`(document.querySelector('#picks .card details').open = true, document.querySelector('${P} [data-more]').focus({ preventScroll: true }), ${end}, true)`);
    await sleep(500);
    if (await count(CARDS) !== 12) t.fail('picks: a page was added while the keyboard was on the link');
    await t.expect('picks, the link', more(P), /^picks\/\?page=1-[23]$/, `document.activeElement === document.querySelectorAll('${CARDS}')[12]`);
    if (!await t.page.evaluate(`document.querySelector('#picks .card details').open`)) t.fail('a new page closed a card opened above');
    // Without the observer the link is the way on, and scrolling adds nothing.
    const { identifier } = await t.page.send('Page.addScriptToEvaluateOnNewDocument', { source: 'delete window.IntersectionObserver;' });
    await t.open('picks/', first('1–12')); await t.page.evaluate(`(${end}, true)`); await sleep(300);
    if (await count(CARDS) !== 12) t.fail('picks: a page was added without the observer');
    await t.expect('the link alone', more(P), 'picks/?page=1-2', first('1–24'));
    await t.page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

    // An old link part-way in has the way back to what comes before.
    await t.open('picks/?page=5', first('49–60'));
    await t.expect('the ones before', before('[rel="prev"]'), 'picks/?page=4', `${first('37–48')} && ${seen(el('#pickGrid'))}`);
    await t.open('picks/?page=1-2', first('1–24'));
    await t.expect('a new step', `history.pushState({}, '', ${J(t.base + 'picks/?page=4')}); dispatchEvent(new PopStateEvent('popstate', { state: null }))`, 'picks/?page=4', first('37–48'));
    await t.expect('back', 'history.back()', 'picks/?page=1-2', first('1–24'));
    await t.expect('forward', 'history.forward()', 'picks/?page=4', first('37–48'));
    await t.still();
    const y0 = await t.page.evaluate(`(scrollBy(0, 300), Math.round(scrollY))`); await t.still();
    await t.reload();
    const y1 = await t.until(`${first('37–48')} && Math.abs(scrollY - ${y0}) <= 4 && scrollY`);
    console.log(`  reload: ${y0} -> ${y1}`);
    if (!y1) t.fail(`reload: from ${y0} to ${await t.page.evaluate('scrollY')}`);
    await t.expect('start of the list', before(':not([rel])'), 'picks/', `${first('1–12')} && document.activeElement === document.querySelector('#picks .card')`);
    await t.expect('a filter', `document.querySelector('#pfilter [data-k="chrono"]').click()`, 'picks/?f=chrono', first('1–12'));
    // Away to another page and back: the same filter, and the same place.
    await t.still();
    const y2 = await t.page.evaluate(`(scrollTo(0, 900), Math.round(scrollY))`); await t.still();
    await t.expect('to another page', `document.querySelector('.jump a[href$="how-to-buy/"]').click()`, 'how-to-buy/');
    await t.expect('back to the list', 'history.back()', 'picks/?f=chrono', `${pressed('#pfilter')} === 'chrono' && Math.abs(scrollY - ${y2}) <= 4`);
    await t.expect('all again', `document.querySelector('#pfilter [data-k="all"]').click()`, 'picks/', first('1–12'));
    await t.expect('brand filters', `document.querySelector('#show [data-k="all"]') || (location.href = ${J(t.base + 'brands/')})`, 'brands/', rows('1–24'));
    await t.expect('all brands', `document.querySelector('#show [data-k="all"]').click()`, 'brands/?show=all', rows('1–24'));
    await t.expect('the same on the map', `document.getElementById('otherView').click()`, 'map/?show=all', `${pressed('#show')} === 'all' && ${el('#mapPlot svg')}`);
    await t.expect('and back to the list', `document.getElementById('otherView').click()`, 'brands/?show=all', rows('1–24'));
  },

  async rest(t) {
    await t.open('picks/', `document.querySelector('#picks .card a[href*="#lab-"]')`);
    const to = await t.page.evaluate(`document.querySelector('#picks .card a[href*="#lab-"]').hash`);
    await t.expect(`Try it ${to}`, `document.querySelector('#picks .card a[href*="#lab-"]').click()`, 'common-complications/' + to, model(to.slice(5)));
    // The bar's filters drive the list. On a wide window they join the bar once the first screen has scrolled away.
    await t.open('brands/', `document.querySelector('#rows .row[data-b]')`);
    await t.page.evaluate(`(document.getElementById('rows').scrollIntoView(), true)`);
    if (t.phone) await t.page.evaluate(`(document.querySelector('.dock-secs').click(), true)`);
    await t.until(`document.querySelector('.rail-fld option[value="all"]')`);
    const set = (label, value) => `const s = [...document.querySelectorAll('.rail-fld')].find(f => f.firstChild.textContent === ${J(label)}).querySelector('select'); s.value = ${value}; s.dispatchEvent(new Event('change', { bubbles: true }))`;
    await t.expect('the bar: all brands', set('Show', J('all')), 'brands/?show=all', `document.querySelectorAll('#rows .row[data-b]').length === 24`);
    await t.expect('the bar: a price', set('Price', `document.querySelectorAll('#tabs button')[2].dataset.t`), /^brands\/\?(?=.*show=all)(?=.*tier=)/, `document.querySelectorAll('#rows .row[data-b]').length > 0`);
    await t.expect('the bar: reset', `document.querySelector('.rail-reset').click()`, 'brands/');
    // On the map, a dot gets the brand's address, and Back lets it go.
    await t.open('map/', `document.querySelector('#mapPlot svg')`);
    await t.page.evaluate(`(document.getElementById('mapPlot').scrollIntoView({ block: 'center' }), true)`);
    await t.page.evaluate(`(document.getElementById('mapPlot').focus(), true)`);
    const key = async (k) => { for (const type of ['keyDown', 'keyUp']) await t.page.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: { ArrowRight: 39, Enter: 13 }[k], ...(k === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) }); };
    await key('ArrowRight'); await key('Enter');
    await t.expect('a dot on the map', '', /^brand\/[a-z0-9-]+\/$/, `document.getElementById('mapDetail').textContent.trim() && document.title !== "Gray's watch box" && !/^Brand map/.test(document.title)`);
    console.log(`  its tab: "${await t.page.evaluate('document.title')}"`);
    await t.expect('back to the map', 'history.back()', 'map/', `document.documentElement.dataset.page === 'map' && /^Brand map/.test(document.title)`);
    // A filter changed on a brand's own page makes it the list's address, and the tab says so.
    await t.open('brand/tudor/', `document.querySelector('#rows .row[data-b]') && /^Tudor/.test(document.title)`);
    await t.expect("a filter on a brand's page", `document.querySelector('#show [data-k="all"]').click()`, 'brands/?show=all', `/^Brands/.test(document.title)`);
    // A brand that changed its name: the address made with the old one still opens its row, under the new name.
    for (const [was, name] of Object.entries(WAS)) {
      const there = await t.open(`brand/${was}/`, `${seen(row(name))} && document.title.startsWith(${J(name)})`);
      console.log(`  ${there ? 'ok  ' : '    '} the old address brand/${was}/`);
      if (!there) t.fail(`brand/${was}/ doesn't open ${name}`);
    }
    // What's new: the dot shows until the newest entry has been opened, and stays away after.
    await t.open(FLAT); await t.page.evaluate(`(localStorage.removeItem('wbm-news'), true)`);
    await t.open(FLAT);
    const dot = await t.until(`!document.getElementById('newsDot').hidden`);
    await t.page.evaluate(`(document.getElementById('newsBtn').click(), true)`);
    const open = await t.until(`(b => b.open && b.querySelector('h3') && /Earlier releases \\(\\d+\\)/.test((b.querySelector('summary') || {}).textContent) && b.querySelector('h3').textContent)(document.getElementById('news'))`);
    await t.page.evaluate(`(document.querySelector('#news .news-close').click(), true)`);
    await t.open(FLAT); await sleep(1200);
    const after = await t.page.evaluate(`!document.getElementById('newsDot').hidden`);
    console.log(`  news: dot ${dot}, opens on "${open}", dot after ${after}`);
    if (!dot || !open || after) t.fail(`news: dot ${dot}, opens on "${open}", dot after ${after}`);
  },
};

run(main);
