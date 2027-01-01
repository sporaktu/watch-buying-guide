#!/usr/bin/env node
// Checks the totals: sales tax, and import duty and fees on a watch bought from abroad (site/js/pay.js and pay-view.js,
// data/duties.json, docs/sales-tax.md), first the sums in node, then in
// headless Chromium on a served copy of the site:
//   1. a browser with nothing kept gets Georgia's state rate, and a US price gets one tax line and no duty line;
//   2. a changed rate survives a reload and is in the card, the bar, the list of watches, the comparison and a picks card;
//   3. with storage blocked nothing throws and a changed rate lasts for the visit;
//   4. 0% works;
//   5. a price bought from abroad shows its duty and fees, with the date the rates were read; sales tax is in the total only
//      where the seller says it collects it, and elsewhere is named under it, not added; Horage's shows the offer;
//   6. the list of watches and the picks come in the same order with totals on and off (?tax=off);
//   7. totals and a picks card's lines are in whole dollars that add up, with cents only in "How it adds up", and a watch
//      no longer sold new has no total.
//
//   node tools/price-check.mjs [site-url]        without an address only the sums      (settings: tools/watch3d-browser.mjs)
//
// The sums read the checkout's data/ files, with exchange rates fixed here. What the pages show is compared with the files
// the site at site-url serves, so the check passes against a deploy, whose exchange rates are refreshed daily.

import { readFileSync } from 'node:fs';
import { payFor, cleanTax, priceFromWords, DEFAULT_TAX, money, whole, totalWords, dayWords, wholeLines, useWords, setBooks } from '../site/js/pay.js';
import { isFreshRates } from '../site/js/usd.js';

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

await lib.run(async () => {
  const [url, ...more] = process.argv.slice(2);
  if (more.length) throw new lib.UsageError('usage: node tools/price-check.mjs [site-url]');
  const reasons = [];
  const check = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) reasons.push(words); };
  let data = JSON.parse(readFileSync(new URL('../site/data/watch-prices.json', import.meta.url), 'utf8'));
  const priceOf = (id, ref) => (ref ? data[id].versions[ref] : data[id]);

  // ---- The sums, to the cent. Written out here, not worked by pay.js, so that a slip in it shows.
  check(DEFAULT_TAX.rate === 4 && DEFAULT_TAX.name === 'Georgia', 'the default is Georgia’s state rate, 4%');
  const duties = JSON.parse(readFileSync(new URL('../site/data/duties.json', import.meta.url), 'utf8'));
  // Fixed exchange rates, so that the sums below don't move with the day's.
  const book = { duties, rates: { date: '2026-12-24', to: 'USD', rates: { CHF: 1.156341, EUR: 1.0695, GBP: 1.277503 } } };
  const sum = (p, rate, b = book) => payFor(p, { rate, name: 'Test' }, b);
  // The lines as "id amount", in order, and the total: base and lines add up to it, to the cent.
  const same = (s, base, lines, total, what) => {
    const got = s && s.total != null ? [s.base, s.lines.map((l) => `${l.id} ${l.amount}`).join(', '), s.total] : null;
    const adds = !!got && Math.round(s.base * 100) + s.lines.reduce((n, l) => n + Math.round(l.amount * 100), 0) === Math.round(s.total * 100);
    check(adds && JSON.stringify(got) === JSON.stringify([base, lines, total]), `${what}: ${money(base)}, ${lines} = ${money(total)}${adds ? '' : ` (got ${JSON.stringify(got)})`}`);
  };
  const first = (id) => (data[id].versions ? Object.values(data[id].versions)[0] : data[id]);
  const royal = priceOf('tudor-royal-gold', 'M2840D1A0-0001');
  same(sum(royal, 4), 3675, 'tax 147', 3822, 'Tudor Royal 40 at 4%');
  same(sum(royal, 8.9), 3675, 'tax 327.08', 4002.08, 'Tudor Royal 40 at 8.9% (half a cent goes up)');
  same(sum(royal, 0), 3675, 'tax 0', 3675, 'Tudor Royal 40 at 0%');
  same(sum({ amount: 1980 }, 7.5), 1980, 'tax 148.5', 2128.5, 'a $1,980 price at 7.5%');
  check(!sum(royal, 4).estimate && sum(royal, 4).notes.join(' ') === 'US price. No import duty to add.', 'a US price has no duty line');
  const horage = sum(priceOf('horage-supersede'), 4);
  // The tax left out of a total, and whether the seller may add it at its checkout.
  const left = (s, amount, what, may = false) => check(!!s.use && s.use.amount === amount && s.use.may === may && !s.lines.some((l) => l.id === 'tax'), `${what}: ${money(amount)} of use tax, not added`);
  same(horage, 6348.31, '', 6348.31, 'Horage Supersede Date, CHF 5,490 list, duty included');
  left(horage, 253.93, 'on the list price');
  same(horage.offer, 4613.8, '', 4613.8, 'its offer, CHF 3,990');
  left(horage.offer, 184.55, 'on the offer');
  check(horage.notes.join(' ').includes('Duty included, says Horage.') && !horage.notes.join(' ').includes('state tax'), 'and says duty is included');
  same(sum(priceOf('horage-supersede-dual-time'), 4), 6926.48, '', 6926.48, 'Horage Supersede Dual Time');
  same(sum(priceOf('horage-decaflux'), 4), 3688.73, '', 3688.73, 'Horage DecaFlux');
  same(sum(first('hamilton-cushion-34'), 4), 995, 'tax 39.8', 1034.8, 'Hamilton Cushion 34 mm, Hamilton’s US price');
  same(sum(first('hamilton-cushion-30'), 4), 995, 'tax 39.8', 1034.8, 'Hamilton Cushion 30 mm, Hamilton’s US price');
  same(sum(first('anordain-model-1-porcelain'), 4), 2810.51, 'duty 351.31, fees 52.08', 3213.9, 'anOrdain Model 1 porcelain, £2,200');
  same(sum(first('anordain-model-1-plum-fume'), 4), 3826.12, 'duty 478.27, fees 52.08', 4356.47, 'anOrdain Model 1 plum fumé, £2,995');
  same(sum(first('baltic-aquascaphe-blue-gilt'), 4), 711.22, 'duty 88.9, fees 18.88, tax 28.45', 847.45, 'Baltic Aquascaphe, €665');
  same(sum(first('stowa-marine-41'), 4), 2128.31, 'vat -339.81, duty 223.56, fees 18.88', 2030.94, 'Stowa Marine, €1,990 with German VAT');
  same(sum({ amount: 1290, direct: 'circula' }, 4), 1290, 'charge 99', 1389, 'Circula, with its flat $99');
  same(sum({ amount: 1980, direct: 'formex' }, 4), 1980, 'tax 79.2', 2059.2, 'Formex, duty included, sales tax at its checkout');
  same(sum({ amount: 1620, direct: 'christopher-ward' }, 4), 1620, 'tax 64.8', 1684.8, 'Christopher Ward, the same');
  const brew = sum(first('brew-metric'), 4);
  same(brew, 475, 'tax 19', 494, 'Brew, a US shop’s own price');
  check(brew.notes.includes('US price. No import duty to add.') && !brew.use, 'and says it is a US price');
  const under = sum({ amount: 850, direct: 'studio-underd0g' }, 4);
  same(under, 850, '', 850, 'Studio Underd0g, duty not known');
  left(under, 34, 'the seller may add it', true);
  const collects = Object.keys(duties.sellers).filter((id) => duties.sellers[id].tax === 'checkout').sort().join(' ');
  check(collects === 'baltic christopher-ward formex', `sales tax is in the total for the sellers that say they collect it (${collects})`);
  check(Object.values(duties.sellers).every((s) => s.taxSays && [undefined, 'checkout', 'may'].includes(s.tax) && (!s.tax || s.taxUrl)), 'and each seller’s words on it are recorded, with where they were read');
  const abroad = ['horage-supersede', 'anordain-model-1-porcelain', 'stowa-marine-41', 'farer-resolute-iii', 'studio-underd0g-watermel0n'];
  check(abroad.every((id) => { const p = data[id].versions ? Object.values(data[id].versions)[0] : data[id], a = sum(p, 4), b = sum(p, 7.5); return a.total === b.total && b.use.amount > a.use.amount && a.total < b.total + a.use.amount; }), 'from such a seller elsewhere the total is the same at 4% and at 7.5%');
  setBooks(book);
  const ga = { rate: 4, name: 'Georgia' }, says = (p) => useWords(payFor(p, ga, book), ga);
  check(says(priceOf('horage-supersede')) === 'Not added: Georgia use tax of about $254 (4%). Where the seller collects no sales tax, the state asks buyers to report it themselves.', `the line not added (${says(priceOf('horage-supersede'))})`);
  check(says({ amount: 850, direct: 'studio-underd0g' }) === 'Not added: Georgia use tax of about $34 (4%). Studio Underd0g may add sales tax at checkout; if not, the state asks buyers to report it themselves.', 'and where the seller may add it');
  check(useWords(payFor(priceOf('horage-supersede'), { rate: 0, name: '' }, book), { rate: 0, name: '' }) === 'Not added: use tax (your rate is 0%).', 'and at 0%');
  check(totalWords(priceOf('horage-supersede'), ga) === '$6,348 duty included, no sales tax added', `in a few words (${totalWords(priceOf('horage-supersede'), ga)})`);
  check(totalWords({ amount: 665, currency: 'EUR', direct: 'baltic' }, ga) === '$847 with duty and tax, estimate' && totalWords({ amount: 2200, currency: 'GBP', direct: 'anordain' }, ga) === '$3,214 with duty, estimate, no sales tax added', 'and with duty, tax collected or not');
  setBooks(null);
  check(sum({ amount: 4000, currency: 'AUD' }, 4).total === null && sum({ amount: 4000, currency: 'EUR', by: 'dealer', direct: 'stowa' }, 4).total === null, 'a price in a third country, or a dealer’s abroad, gets no total');
  check(sum(priceOf('horage-supersede'), 4, { duties, rates: null }).why === 'norate', 'with no fresh exchange rate a franc price gets no total');
  check(sum({ state: 'unknown' }, 4) === null && sum(null, 4) === null, 'no price, no total');
  const gone = priceOf('gmt-master-ii', '126710BLRO-0001');
  check(gone.state === 'discontinued' && gone.amount > 0 && sum(gone, 4) === null && totalWords(gone) === '', 'a watch no longer sold new has no total on its last list price');
  check(whole(6602.24) === '$6,602' && whole(4798.35) === '$4,798' && whole(2128.5) === '$2,129', 'a total is read out in whole dollars');
  const paid = sum({ amount: 1245, direct: 'farer' }, 4);
  const card = (s) => { const w = wholeLines(s); return [w.base, ...w.lines.map((l) => l.amount)].join(' '); };
  check(card(sum({ amount: 1980 }, 7.5)) === '1980 149' && card(paid) === '1245 156' && card(sum(first('baltic-aquascaphe-blue-gilt'), 4)) === '711 89 19 28', `a card's lines add up in whole dollars: $1,980 + $149 = $2,129, and Baltic's $711 + $89 + $19 + $28 = $847 (${card(paid)})`);
  const picks = JSON.parse(readFileSync(new URL('../site/data/picks.json', import.meta.url), 'utf8')).picks;
  const off = [], counted = [];
  for (const p of picks) for (const rate of [0, 4, 7.5, 8.9]) {
    const price = priceFromWords(p.price), s = price && sum({ ...price, state: p.state, direct: p.direct, offer: p.offer }, rate);
    if (!s || s.total == null) continue;
    for (const one of [s, s.offer].filter(Boolean)) {
      const w = wholeLines(one), parts = [w.base, ...w.lines.map((l) => l.amount)], exact = [one.base, ...one.lines.map((l) => l.amount)];
      counted.push(p.model);
      if (parts.reduce((a, b) => a + b, 0) !== Math.round(one.total + 1e-6) || parts.some((n, i) => !Number.isInteger(n) || Math.abs(n - exact[i]) >= 1)) off.push(`${p.model} at ${rate}%`);
    }
  }
  check(counted.length > 100 && !off.length, `every pick's lines add up to its total (${counted.length} sums; ${off.slice(0, 3).join(', ') || 'none off'})`);
  same(paid, 1245, 'duty 155.63', 1400.63, 'Farer, duty paid with no other import charge');
  left(paid, 49.8, 'and no sales tax');
  check(paid.notes.includes('Customs fees included, says Farer.'), 'and says Farer says so');
  check(sum({ amount: 2600, direct: 'farer' }, 4).lines.some((l) => l.id === 'fees'), 'over $2,500, where Farer says more may follow, the fee line is back');
  for (const id of ['baltic', 'serica']) check(sum({ amount: 1000, direct: id }, 4).lines.some((l) => l.id === 'fees' && l.label.includes('may not apply')), `${id}: the fee line stays, marked “may not apply”`);
  check(cleanTax({ rate: 0 }) !== null && cleanTax({ rate: -1 }) === null && cleanTax({ rate: 26 }) === null && cleanTax({ rate: '4' }) === null, 'a kept rate is a number from 0 to 25');
  check(priceFromWords('CHF 5,490').currency === 'CHF' && priceFromWords('about $1,700').about === true && priceFromWords('No US list price') === null, 'prices written in words are read');
  if (!url) return lib.finish(reasons);

  const base = url.replace(/\/?$/, '/'), watch = 'watch/tudor-royal-gold/?seed=usual&wrist=0';
  // What a page reads today: the files the site serves. Rates older than two weeks and a price from abroad shows no total.
  const served = async (name) => {
    const r = await fetch(`${base}data/${name}.json`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`${r.status}`);
    return r.json();
  };
  let theirs;
  try { theirs = await Promise.all(['watch-prices', 'duties', 'rates'].map(served)); } catch (e) {
    check(false, `${base} serves data/watch-prices.json, duties.json and rates.json (${e.message})`);
    return lib.finish(reasons);
  }
  const [, theirDuties, theirRates] = theirs;
  data = theirs[0];
  const today = { duties: theirDuties, rates: isFreshRates(theirRates) ? theirRates : null };
  const read = `read ${dayWords(theirDuties.asOf)}`;
  console.log(`     ${base}: exchange rates of ${theirRates.date}${today.rates ? '' : ' (stale)'}, duties ${read}`);
  const comes = (p, rate) => { const s = payFor(p, { rate, name: 'Test' }, today); return s.total == null ? 'no total' : whole(s.total); };
  const exact = (p, rate) => money(payFor(p, { rate, name: 'Test' }, today).total);   // as “How it adds up” has it
  const cents = /\$[\d,]+\.\d\d/;   // no total outside “How it adds up” has any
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
    const total = (rate) => whole(Math.round(6325 * 100 + 6325 * rate) / 100);   // $6,325, the Royal the page opens in (M2840D1A3, steel and gold)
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
    check(!cents.test(await card()) && !cents.test(await bar()), 'and neither the card nor the bar has cents');
    await open(watch);
    c = await card();
    check(c.includes(total(7.5)) && c.includes('Fulton County tax, 7.5%'), 'the rate and its name survive a reload');
    let l = await list();
    check(l.note.includes('Fulton County') && l.note.includes('7.5%'), `the list of watches names the rate (${l.note})`);
    check(['with tax', 'with duty and tax, estimate', 'with duty, no tax', 'no tax added', 'no US total'].every((w) => l.rows.includes(w)), 'the list has totals, with tax or without, estimates with duty, and none for a price not for a US buyer');
    const totals = await ev(text('.wl-row .wl-total'));   // a list price may have its own cents ($79.95); a total has none
    check(totals.includes('with tax') && !cents.test(totals), 'nor has a total in the list');
    const on = l.order;
    await open(watch + '&tax=off');
    await until(`document.querySelector('.r-figures dd')`);
    check(!(await card()).includes('Total'), '?tax=off draws no total');
    await ev(`(document.querySelector('.r-pick-b') || document.querySelector('.wl-btn')).click()`);
    await until(`document.querySelector('.wl-row')`, 10000);
    check((await ev(text('.wl-row .wl-name'))) === on, 'the list of watches is in the same order with and without totals');

    await open('watch/tudor-royal-gold/?seed=usual&compare=tudor-royal-gold,horage-supersede');
    await until(`(${text('.cmp-price')}).includes('${today.rates ? 'no sales tax added' : 'tax'}')`);   // the Horage’s total comes with the rates
    let p = await ev(text('.cmp-price'));
    check(p.includes(total(7.5)) && p.includes('Fulton County') && !cents.test(p), `the comparison has ${total(7.5)} with the kept rate, no cents (${p.slice(0, 160)})`);
    const franc = priceOf('horage-supersede');
    check(p.includes(comes(franc, 7.5)) && (!today.rates || p.includes(comes({ ...franc, amount: franc.offer }, 7.5))), `and the Horage’s ${comes(franc, 7.5)}, with its offer`);
    const sides75 = await ev(`JSON.stringify([...document.querySelectorAll('.cmp-price')].map((e) => e.textContent))`).then(JSON.parse);
    const theirsAbroad = sides75.filter((t) => t.includes('Horage') || t.includes('CHF'));
    check(!today.rates || (theirsAbroad.length > 0 && theirsAbroad.every((t) => t.includes('no sales tax added') && !t.includes('Change'))), `beside the US watch, the one from abroad says no sales tax is added, with no Change (${theirsAbroad[0]})`);
    await ev(kept(0, 'None'));
    await ev(`window.dispatchEvent(new StorageEvent('storage', { key: 'wbm-tax' }))`);
    await until(`(${text('.cmp-price')}).includes('0%')`, 5000);
    p = await ev(text('.cmp-price'));
    check(p.includes('$6,325 with 0%'), `0%: the total is the price (${p.slice(0, 120)})`);

    await ev(kept(7.5, 'Fulton County'));
    await open('picks/?seed=usual');
    // A US price has its total at once; a seller abroad's card stays hidden until the duty and exchange rates are in.
    await until(`document.querySelector('.card .pay-total') && !document.querySelector('.card [data-pay][hidden]')`);
    const picks = await ev(`JSON.stringify([...document.querySelectorAll('.card')].map((e) => e.textContent.replace(/\\s+/g, ' ')))`).then(JSON.parse);
    const formex = picks.find((t) => t.includes('Essence 39') && t.includes('$1,980'));
    check(!!formex && formex.includes('$2,129') && !formex.includes('$2,129.') && formex.includes('Fulton County'), 'a picks card has the total with the kept rate');
    const centsLines = await ev(text('.card .pay-block'));
    check(centsLines.includes('estimated total') && !cents.test(centsLines), `no picks card has a line in cents (${(centsLines.match(cents) || [''])[0]})`);
    const farer = picks.find((t) => t.includes('Resolute III'));   // Farer adds duty at its checkout
    const farerTotal = comes({ amount: 1245, direct: 'farer' }, 7.5), percent = theirDuties.rates[theirDuties.sellers.farer.origin];
    check(!!farer && [farerTotal, `import duty, estimate at ${percent}%`, read, 'Customs fees included, says Farer.', 'Not added: Fulton County use tax of about'].every((w) => farer.includes(w)), 'a pick with duty on top has the duty, its date and a total');
    const names = `[...document.querySelectorAll('.card h3, .card h2')].map((e) => e.textContent).join('|')`, order = await ev(names);
    await open('picks/?seed=usual&tax=off');
    await until(`document.querySelector('.card')`);
    check((await ev(names)) === order && !(await ev(`document.querySelector('.pay-total')`)), 'the picks are the same, in the same order, without totals');
    await open('picks/?seed=usual&page=1-20');   // every page: the discontinued picks are far down
    await until(`/126710BLRO/.test(document.body.textContent) && /before the 134300/.test(document.body.textContent)`);   // built a page at a time
    const all = await ev(`JSON.stringify([...document.querySelectorAll('.card')].map((e) => e.textContent.replace(/\\s+/g, ' ')))`).then(JSON.parse);
    const gone2 = all.filter((t) => t.includes('126710BLRO') || (t.includes('Oyster Perpetual 41') && t.includes('before the 134300')));
    check(gone2.length === 2 && gone2.every((t) => t.includes('last list price') && !t.includes('estimated total')), `picks no longer sold new have their old list price and no total (${gone2.length} of 2 found in ${all.length})`);
    // Bought from abroad: the card says what is in the total, and the lines are one press away.
    await ev('localStorage.clear()');
    // One watch of each case: not added (with duty included, or estimated), collected at checkout, and “may be applied”.
    for (const [id, words] of [['horage-supersede', ['duty included, says Horage; no sales tax added', 'offer of CHF 3,990, which may end']], ['anordain-model-1-porcelain', ['incl. duty estimate and fees; no sales tax added']], ['farer-resolute-iii', ['incl. duty estimate; no sales tax added']], ['baltic-aquascaphe-blue-gilt', ['incl. duty estimate and fees; 4% Georgia sales tax collected at checkout, says Baltic']], ['studio-underd0g-watermel0n', ['no sales tax added; duty not known']]]) {
      await open(`watch/${id}/?seed=usual&wrist=0`);
      const price = first(id);
      c = await card();
      if (!today.rates) { check(c.includes('no fresh exchange rate'), `${id}: stale rates, no total`); continue; }
      check(!/\$[\d,]+\.\d\d/.test(c), `${id}: no cents in the card`);
      check(c.includes(comes(price, 4)) && words.every((w) => c.includes(w)), `${id}: the card has ${comes(price, 4)} (${c.slice(0, 200)})`);
      await ev(`document.querySelector('.r-figures [data-pay-sum]').click()`);
      await until(`document.querySelector('.pay-sheet[open]')`, 5000);
      const lines = await ev(text('.pay-sheet[open] .pay-block > *'));
      if (!price.currency && price.direct) check(lines.includes(`${money(price.amount)}, `), `${id}: it starts from the seller’s price`);
      check(lines.includes(exact(price, 4)) && (!price.currency || lines.includes('European Central Bank')) && (/^(horage|studio)/.test(id) || lines.includes(read)) && !lines.includes('ask before buying'), `${id}: How it adds up has the lines (${lines.slice(0, 220)})`);
      const collected = theirDuties.sellers[price.direct].tax === 'checkout';
      const tail = await ev(`(() => { const e = document.querySelector('.pay-sheet[open] .pay-block').lastElementChild; return e.textContent + (e.querySelector('[data-tax-edit]') ? ' [button]' : ''); })()`);
      check(collected ? lines.includes('Georgia sales tax, 4%') && !lines.includes('Not added') : /^Not added: Georgia use tax of about \$[\d,]+ \(4%\)\..*Change \[button\]$/.test(tail) && !lines.includes('sales tax, 4%'), `${id}: ${collected ? 'the tax is a line of the sum' : 'the tax is named last, not added, with Change'} (${tail})`);
      await ev(`document.querySelector('.pay-sheet[open]').close()`);
    }
    // No longer sold new: the old list price and the used market, and no total anywhere.
    await open('picks/?seed=usual');
    await ev(`localStorage.clear()`);
    await page.goto(base + 'watch/gmt-master-ii/?seed=usual&wrist=0');
    await until(`(${text('.r-figures')}).includes('Discontinued')`);
    c = await card();
    check(c.includes('Discontinued, was $') && !c.includes('Total') && !(await bar()).includes('with tax'), `discontinued: the card and the bar have no total (${c.slice(0, 160)})`);
    const gl = await list();
    // No row of today's list is of a watch with no version on sale, so the function the list asks is asked for one.
    const gone = await ev(`JSON.stringify([WBMPrices.price(['oyster-perpetual-124300']), WBMPrices.priceTotal(['oyster-perpetual-124300']), WBMPrices.total('oyster-perpetual-124300')])`).then(JSON.parse);
    check(gl.rows.includes('with tax') && gone[0].startsWith('Discontinued, was $') && gone[1] === '' && gone[2] === '', `discontinued: the list has the old price and no total for one (${JSON.stringify(gone)})`);
    await page.goto(base + 'watch/tudor-royal-gold/?seed=usual&compare=gmt-master-ii,tudor-royal-gold');
    await until(`(${text('.cmp-price')}).includes('with tax')`);
    const sides = await ev(`JSON.stringify([...document.querySelectorAll('.cmp-price')].map((e) => e.textContent))`).then(JSON.parse);
    check(/Discontinued|Was \$/.test(sides[0]) && !sides[0].includes('tax'), `discontinued: nor has the comparison (${sides[0]})`);
    check(!page.messages.some((m) => m.kind === 'exception' || m.kind === 'error'), `no errors on the way (${JSON.stringify(page.messages.filter((m) => m.kind === 'exception' || m.kind === 'error').slice(0, 3))})`);
  });

  // ---- Storage blocked: every read and write throws, as in a browser that refuses it.
  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const f of ['getItem', 'setItem', 'removeItem']) Storage.prototype[f] = () => { throw new DOMException('blocked', 'SecurityError'); };` });
    await page.goto(base + 'watch/tudor-royal-gold/?seed=usual&wrist=0');
    const until = async (x) => { for (const t = Date.now(); Date.now() - t < 60000;) { try { if (await page.evaluate(`!!(${x})`)) return true; } catch { /* loading */ } await lib.sleep(150); } return false; };
    check(await until(`document.querySelector('.r-figures .r-pay dd')`), 'storage blocked: the total is there');
    await page.evaluate(`window.WBMPay.openTax(); (() => { const d = document.querySelector('.pay-dlg'); d.querySelector('input[type=number]').value = '6'; d.querySelector('form').requestSubmit(); })()`);
    await until(`document.querySelector('.r-figures').textContent.includes('6%')`);
    check((await page.evaluate(text('.r-figures'))).includes('$6,705'), 'storage blocked: a changed rate lasts for the visit');
    const threw = page.messages.filter((m) => m.kind === 'exception');
    check(!threw.length, `storage blocked: nothing throws (${JSON.stringify(threw.slice(0, 3))})`);
  });
  return lib.finish(reasons);
});
