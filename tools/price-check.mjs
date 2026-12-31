#!/usr/bin/env node
// Checks the totals with sales tax (site/js/pay.js and pay-view.js, docs/sales-tax.md), first the sums in node, then in
// headless Chromium on a served copy of the site:
//   1. a browser with nothing kept gets Georgia's state rate, and a US price gets one tax line and no duty line;
//   2. a changed rate survives a reload and is in the card, the bar, the list of watches, the comparison and a picks card;
//   3. with storage blocked nothing throws and a changed rate lasts for the visit;
//   4. 0% works;
//   5. a price with duty still to be added has no total;
//   6. the list of watches and the picks come in the same order with totals on and off (?tax=off).
//
//   node tools/price-check.mjs [site-url]        without an address only the sums      (settings: tools/watch3d-browser.mjs)

import { readFileSync } from 'node:fs';
import { payFor, cleanTax, priceFromWords, DEFAULT_TAX, money } from '../site/js/pay.js';

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

await lib.run(async () => {
  const [url, ...more] = process.argv.slice(2);
  if (more.length) throw new lib.UsageError('usage: node tools/price-check.mjs [site-url]');
  const reasons = [];
  const check = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) reasons.push(words); };
  const data = JSON.parse(readFileSync(new URL('../site/data/watch-prices.json', import.meta.url), 'utf8'));
  const priceOf = (id, ref) => (ref ? data[id].versions[ref] : data[id]);

  // ---- The sums, to the cent. Written out here, not worked by pay.js, so that a slip in it shows.
  check(DEFAULT_TAX.rate === 4 && DEFAULT_TAX.name === 'Georgia', 'the default is Georgia’s state rate, 4%');
  const sum = (p, rate) => payFor(p, { rate, name: 'Test' });
  const same = (s, base, tax, total, what) => check(!!s && s.base === base && s.lines.length === 1 && s.lines[0].id === 'tax' && s.lines[0].amount === tax && s.total === total,
    `${what}: ${money(base)} + ${money(tax)} = ${money(total)}${s && s.total != null ? '' : ' (no total)'}`);
  const royal = priceOf('tudor-royal-gold', 'M2840D1A0-0001');
  same(sum(royal, 4), 3675, 147, 3822, 'Tudor Royal 40 at 4%');
  same(sum(royal, 8.9), 3675, 327.08, 4002.08, 'Tudor Royal 40 at 8.9% (half a cent goes up)');
  same(sum(royal, 0), 3675, 0, 3675, 'Tudor Royal 40 at 0%');
  same(sum({ amount: 1980 }, 7.5), 1980, 148.5, 2128.5, 'a $1,980 price at 7.5%');
  for (const id of ['horage-supersede', 'horage-decaflux', 'horage-supersede-dual-time']) {
    const s = sum(priceOf(id), 4);
    check(!!s && s.total === null && s.why === 'paid', `${id}: the maker says duty is included, and no total is made from a franc price yet`);
  }
  check(sum(priceOf('anordain-model-1-porcelain', Object.keys(data['anordain-model-1-porcelain'].versions)[0]), 4).total === null, 'a price in pounds gets no total');
  check(sum({ amount: 1290, duty: 'extra' }, 4).total === null, 'a dollar price with duty on top gets no total');
  check(sum({ state: 'unknown' }, 4) === null && sum(null, 4) === null, 'no price, no total');
  check(cleanTax({ rate: 0 }) !== null && cleanTax({ rate: -1 }) === null && cleanTax({ rate: 26 }) === null && cleanTax({ rate: '4' }) === null, 'a kept rate is a number from 0 to 25');
  check(priceFromWords('CHF 5,490').currency === 'CHF' && priceFromWords('about $1,700').about === true && priceFromWords('No US list price') === null, 'prices written in words are read');
  if (!url) return lib.finish(reasons);

  const base = url.replace(/\/?$/, '/'), watch = 'watch/tudor-royal-gold/?seed=usual';
  const kept = (rate, name) => `localStorage.setItem('wbm-tax', ${JSON.stringify(JSON.stringify({ rate, name }))})`;
  const text = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => e.textContent).join(' | ').replace(/\\s+/g, ' ')`;

  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const ev = (x) => page.evaluate(x);
    const until = async (x, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { if (await ev(`!!(${x})`)) return true; } catch { /* loading */ } await lib.sleep(150); } return false; };
    const open = async (path) => {
      await page.goto(base + path);
      if (path.startsWith('watch/')) await until(`document.querySelector('.r-figures .r-pay dd') && window.WBMPrices`);
    };
    const card = () => ev(text('.r-figures')), bar = () => ev(text('.r-bar-cost'));
    const total = (rate) => money(Math.round(6325 * 100 + 6325 * rate) / 100);   // $6,325, the Royal the page opens in (M2840D1A3, steel and gold)
    const list = async () => {
      await ev(`(document.querySelector('.r-pick-b') || document.querySelector('.wl-btn')).click()`);
      await until(`document.querySelector('.wl-total')`, 10000);
      return ev(`JSON.stringify({ note: ${text('.wl-pay')}, rows: ${text('.wl-row .wl-price')}, order: ${text('.wl-row .wl-name')} })`).then(JSON.parse);
    };

    await page.goto(base + 'data/rates.json');
    await ev('localStorage.clear()');
    await open(watch);
    let c = await card();
    check(c.includes('$6,325') && c.includes(total(4)) && c.includes('Georgia tax, 4%'), `nothing kept: the card has ${total(4)} with Georgia’s 4% (${c.slice(0, 120)})`);
    check(!/duty/i.test(c), 'a US price has no duty line');
    check((await bar()).includes(total(4)), 'the bar has the same total');

    await ev(`document.querySelector('.r-figures .pay-edit').click()`);
    check(await until(`document.querySelector('.pay-dlg[open]')`, 5000), 'Change opens the setting');
    await ev(`(() => { const d = document.querySelector('.pay-dlg'), [rate] = d.querySelectorAll('input[type=number]'), name = d.querySelector('input[type=text]');
      rate.value = '7.5'; name.value = 'Fulton County'; d.querySelector('form').requestSubmit(); })()`);
    await until(`(${text('.r-figures')}).includes('7.5%')`, 5000);
    check((await card()).includes(total(7.5)) && (await bar()).includes(total(7.5)), `the change shows at once: ${total(7.5)}`);
    await open(watch);
    c = await card();
    check(c.includes(total(7.5)) && c.includes('Fulton County tax, 7.5%'), 'the rate and its name survive a reload');
    let l = await list();
    check(l.note.includes('Fulton County') && l.note.includes('7.5%'), `the list of watches names the rate (${l.note})`);
    check(l.rows.includes('with tax') && l.rows.includes('plus import duty and tax'), 'the list has totals, and none where duty is still to be added');
    const on = l.order;
    await open(watch + '&tax=off');
    await until(`document.querySelector('.r-figures dd')`);
    check(!(await card()).includes('Total'), '?tax=off draws no total');
    await ev(`(document.querySelector('.r-pick-b') || document.querySelector('.wl-btn')).click()`);
    await until(`document.querySelector('.wl-row')`, 10000);
    check((await ev(text('.wl-row .wl-name'))) === on, 'the list of watches is in the same order with and without totals');

    await open('watch/tudor-royal-gold/?seed=usual&compare=tudor-royal-gold,horage-supersede');
    await until(`(${text('.cmp-price')}).includes('tax')`);
    let p = await ev(text('.cmp-price'));
    check(p.includes(total(7.5)) && p.includes('Fulton County'), `the comparison has ${total(7.5)} with the kept rate (${p.slice(0, 160)})`);
    await ev(kept(0, 'None'));
    await ev(`window.dispatchEvent(new StorageEvent('storage', { key: 'wbm-tax' }))`);
    await until(`(${text('.cmp-price')}).includes('0%')`, 5000);
    p = await ev(text('.cmp-price'));
    check(p.includes('$6,325 with 0%'), `0%: the total is the price (${p.slice(0, 120)})`);

    await ev(kept(7.5, 'Fulton County'));
    await open('picks/?seed=usual');
    await until(`document.querySelector('.card .pay-total')`);
    const picks = await ev(`JSON.stringify([...document.querySelectorAll('.card')].map((e) => e.textContent.replace(/\\s+/g, ' ')))`).then(JSON.parse);
    const formex = picks.find((t) => t.includes('Essence 39') && t.includes('$1,980'));
    check(!!formex && formex.includes('$2,128.50') && formex.includes('Fulton County'), 'a picks card has the total with the kept rate');
    const farer = picks.find((t) => t.includes('Resolute III'));   // Farer adds duty at its checkout
    check(!!farer && farer.includes('No total yet. Import duty comes on top') && !farer.includes('estimated total'), 'a pick with duty on top has no total');
    const names = `[...document.querySelectorAll('.card h3, .card h2')].map((e) => e.textContent).join('|')`, order = await ev(names);
    await open('picks/?seed=usual&tax=off');
    await until(`document.querySelector('.card')`);
    check((await ev(names)) === order && !(await ev(`document.querySelector('.pay-total')`)), 'the picks are the same, in the same order, without totals');
    check(!page.messages.some((m) => m.kind === 'exception' || m.kind === 'error'), `no errors on the way (${JSON.stringify(page.messages.filter((m) => m.kind === 'exception' || m.kind === 'error').slice(0, 3))})`);
  });

  // ---- Storage blocked: every read and write throws, as in a browser that refuses it.
  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const f of ['getItem', 'setItem', 'removeItem']) Storage.prototype[f] = () => { throw new DOMException('blocked', 'SecurityError'); };` });
    await page.goto(base + 'watch/tudor-royal-gold/?seed=usual');
    const until = async (x) => { for (const t = Date.now(); Date.now() - t < 60000;) { try { if (await page.evaluate(`!!(${x})`)) return true; } catch { /* loading */ } await lib.sleep(150); } return false; };
    check(await until(`document.querySelector('.r-figures .r-pay dd')`), 'storage blocked: the total is there');
    await page.evaluate(`window.WBMPay.openTax(); (() => { const d = document.querySelector('.pay-dlg'); d.querySelector('input[type=number]').value = '6'; d.querySelector('form').requestSubmit(); })()`);
    await until(`document.querySelector('.r-figures').textContent.includes('6%')`);
    check((await page.evaluate(text('.r-figures'))).includes('$6,704.50'), 'storage blocked: a changed rate lasts for the visit');
    const threw = page.messages.filter((m) => m.kind === 'exception');
    check(!threw.length, `storage blocked: nothing throws (${JSON.stringify(threw.slice(0, 3))})`);
  });
  return lib.finish(reasons);
});
