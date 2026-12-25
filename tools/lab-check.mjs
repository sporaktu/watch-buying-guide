#!/usr/bin/env node
// Checks the Common complications page. First what its models know about time (site/js/lab/logic.js), in Node: month lengths,
// moon gearing, the hours when a date mustn't be set. Then, given a served site, each model in headless Chromium: its code loads
// only when its section comes near, its buttons, crown and rings do what the real mechanism does, the links from the picks and
// their filters open the kind they name, the old address forwards, and nothing moves under a reader who has jumped to a model.
//
//   node tools/lab-check.mjs                               the logic only
//   node tools/lab-check.mjs http://127.0.0.1:8000/        the page too, at desktop and phone size

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const here = (p) => new URL(p, import.meta.url);
const L = await import(here('../site/js/lab/logic.js').href);
const { LAB } = await import(here('../site/js/data/labs.js').href);
const { MOVED } = await import(here('../site/js/pages.js').href);
const { withPage, run, finish, sleep, UsageError } = await import(here('watch3d-browser.mjs').href);

function logic() {
  const fixes = (kind, y0, years) => {   // correct the watch on the first of the month, and count how often
    let real = { y: y0, m: 0, d: 1 }, shown = real, n = 0; const steps = [];
    while (real.y < y0 + years) { real = L.realNext(real); shown = L.watchNext(kind, shown); if (!L.same(real, shown)) { n++; steps.push(L.behind(kind, shown, real)); shown = real; } }
    return [n, steps];
  };
  assert.deepEqual(fixes('complete', 2027, 1)[0], 5, 'a complete calendar is corrected five times a year');
  assert.deepEqual(fixes('annual', 2027, 1), [1, [3]], 'an annual calendar once, by 3 days');
  assert.deepEqual(fixes('annual', 2028, 1), [1, [2]], 'by 2 in a leap year');
  assert.equal(fixes('perpetual', 2027, 73)[0], 0, 'a perpetual calendar never before 2100');
  assert.deepEqual(fixes('perpetual', 2100, 1), [1, [1]], 'and once in 2100, by a day');
  assert.ok(!L.leap(2100) && L.leap(2000) && L.leap(2028));
  assert.equal(L.nextDate(31), 1); assert.equal(L.nextDate(1, -1), 31);
  for (const [h, date, day, ring] of [[20.9, 0, 0, 0], [21, 1, 1, 0], [23.5, 1, 1, 1], [0.5, 1, 1, 1], [1, 1, 1, 0], [3, 0, 1, 0], [4, 0, 0, 0], [12, 0, 0, 0]])
    for (const [k, want] of Object.entries({ date, day, ring })) assert.equal(L.inDanger(h * 60, L.DANGER[k]), !!want, `${h} h, ${k}`);
  // FHH: 59 teeth are a day out in 2 years, 7 months and about 20 days; 135 teeth in about 122 years
  assert.ok(Math.abs(L.daysToDrift(59) / 365.25 - 2.64) < .01); assert.ok(Math.abs(L.daysToDrift(135) / 365.25 - 122.3) < .5);
  // full moons of 28 August 2026 and 22 January 2027 (UTC dates), new moon of 12 August 2026
  for (const [when, want] of [['2026-08-28T04:18Z', 14.77], ['2027-01-22T12:17Z', 14.77], ['2026-08-12T17:37Z', 0]]) { const d = L.mod(L.moonAge(Date.parse(when)) - want + 5, L.LUNATION) - 5; assert.ok(Math.abs(d) < .8, `${when}: ${d}`); }
  assert.equal(L.phaseName(14.8), 'full moon'); assert.equal(L.phaseName(3), 'waxing crescent');
  assert.equal(L.untilRing(860, 420), 280); assert.equal(L.untilRing(420, 420), 720, 'never more than 12 hours ahead');
  assert.equal(new Set(L.CITIES.map((c) => c[1])).size, 24, 'one city for each of the 24 zones');
  console.log('ok   what the models know about time');
}

const J = JSON.stringify;
await run(async () => {
  logic();
  const url = process.argv[2];
  if (!url) return;
  if (!/^https?:/.test(url)) throw new UsageError('usage: node tools/lab-check.mjs [site-url]');
  const base = url.replace(/\/?$/, '/'), PAGE = base + 'common-complications/', bad = [];
  const picks = JSON.parse(readFileSync(here('../site/data/picks.json'), 'utf8'));
  for (const phone of [false, true]) await withPage(phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, async (page) => {
    if (phone) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const size = phone ? 'phone' : 'desktop', ev = (x) => page.evaluate(x);
    const check = (what, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${size}: ${what}${ok || got === undefined ? '' : ` (${J(got)})`}`); if (!ok) bad.push(`${size}: ${what}`); };
    const until = async (x, ms = 8000) => { for (const end = Date.now() + ms; ;) { try { const v = await ev(x); if (v) return v; } catch { /* between two pages */ } if (Date.now() > end) return false; await sleep(50); } };
    const open = async (rel) => { await page.goto('about:blank'); await page.goto(rel.startsWith('http') ? rel : PAGE + rel); };
    const sec = (id) => `document.getElementById(${J('lab-' + id)})`;
    const drawn = (id) => `!!(${sec(id)} && ${sec(id)}.querySelector('svg'))`;
    const text = (id) => ev(`${sec(id)}.querySelector('.lab-side').textContent`);
    const show = (id) => `const s = ${sec(id)}, r = s.getBoundingClientRect(); if (r.top > innerHeight / 2 || r.bottom < innerHeight / 2) s.scrollIntoView({ behavior: 'instant' });`;   // a model only moves while it is on the screen
    const press = (id, name, n = 1) => ev(`(() => { ${show(id)} const b = [...${sec(id)}.querySelectorAll('button')].find(b => b.textContent.trim() === ${J(name)}); if (!b) throw new Error(${J(`${id}: no button ${name}`)}); for (let i = 0; i < ${n}; i++) b.click(); return true; })()`);
    const says = async (id, re, what, ms = 8000) => { const x = `${re}.test(${sec(id)}.querySelector('.lab-out').textContent)`; const ok = await until(x, ms); check(`${id}: ${what}`, ok, ok ? undefined : await ev(`${sec(id)}.querySelector('.lab-out').textContent`)); };
    const kind = (id, k) => ev(`(() => { ${show(id)} s.querySelector('.lab-mode [data-k=${J(String(k))}]').click(); return true; })()`);
    // Presses are ignored while a movement plays, so wait until the dial has stood still for a moment.
    const rest = async (id) => { for (let was = null, n = 0, i = 0; i < 100 && n < 4; i++) { const now = await ev(`${sec(id)}.querySelector('.lab-plate').innerHTML`); n = now === was ? n + 1 : 0; was = now; await sleep(80); } };
    const loaded = () => ev(`performance.getEntriesByType('resource').map(r => { const m = /(?:js\\/lab\\/([a-z]+)\\.js|js\\/c\\/([a-z]+)-[A-Z0-9]+\\.js)/.exec(r.name); return m && (m[1] || m[2]); }).filter(Boolean)`);
    // A real press and drag, by touch on the phone.
    const pointer = async (from, to, steps = 12) => {
      const at = (i) => [from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps];
      if (phone) {
        await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
        for (let i = 1; i <= steps && to !== from; i++) { const [x, y] = at(i); await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); }
        await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: from[0], y: from[1], button: 'left', clickCount: 1 });
        for (let i = 1; i <= steps && to !== from; i++) { const [x, y] = at(i); await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 }); }
        await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: to[0], y: to[1], button: 'left', clickCount: 1 });
      }
      await sleep(80);
    };
    // Where a point of a dial is on the screen, given in the dial's own units.
    const spot = (id, x, y) => ev(`(() => { const s = ${sec(id)}.querySelector('svg.lab-dial'); s.scrollIntoView({ block: 'center', behavior: 'instant' }); const p = new DOMPoint(${x}, ${y}).matrixTransform(s.getScreenCTM()); return [p.x, p.y]; })()`);

    /* Loading */
    await open(''); await until(drawn('date')); await sleep(400);
    const first = await loaded();
    check('only what is near the window has loaded', first.includes('date') && !first.includes('alarm') && !first.includes('gmt'), first);
    check('the jump list has every model in order', (await ev(`[...document.querySelectorAll('.lab-jump a')].map(a => a.hash).join()`)) === LAB.map(([id]) => '#lab-' + id).join());
    check('one heading for the page and one for each model', await ev(`document.querySelectorAll('h1').length === 1 && document.querySelectorAll('.lab-one > .sub-head h2').length === ${LAB.length}`));
    // Every section is found and drawn, and the page is no wider than the window.
    for (const [id] of LAB) {
      await ev(`document.querySelector('.lab-jump a[href="#lab-${id}"]').click()`);
      const ok = await until(`${drawn(id)} && Math.abs(${sec(id)}.getBoundingClientRect().top) < 130`);
      if (!ok) check(`the jump to ${id}`, false, await ev(`${sec(id)}.getBoundingClientRect().top`));
      await sleep(60);
      const t = await ev(`${sec(id)}.getBoundingClientRect().top`); await sleep(250);
      const moved = (await ev(`${sec(id)}.getBoundingClientRect().top`)) - t;
      if (Math.abs(moved) > 2) check(`${id} stays put after the jump`, false, moved);
    }
    check('every jump lands and stays', true);
    // A model is drawn once: loading the ones after it leaves it as the reader set it.
    await open('#lab-sliderule'); await until(drawn('sliderule')); await ev(`(${sec('sliderule')}.querySelector('svg').mine = true)`);
    await ev(`(document.querySelector('.lab-jump a[href="#lab-alarm"]').click(), true)`); await until(drawn('alarm')); await sleep(200);
    check('no model is drawn twice', await ev(`${sec('sliderule')}.querySelector('svg').mine === true`));
    check('nothing is wider than the window', await ev('document.documentElement.scrollWidth <= innerWidth'));

    /* Links that name a kind */
    const kinds = new Set([...Object.values(picks.functions).map((f) => f.demo).filter(Boolean), ...LAB.map(([id]) => id), ...Object.values(picks.notes).flatMap((n) => [...n.matchAll(/#lab-([\w-]+)/g)].map((m) => m[1]))]);
    check('every function on the cards has a model', Object.values(picks.functions).every((f) => f.demo), Object.entries(picks.functions).filter(([, f]) => !f.demo).map(([k]) => k));
    for (const k of kinds) {
      const [id, m] = k.split('-');
      await open('#lab-' + k);
      const ok = await until(`${drawn(id)} && Math.abs(${sec(id)}.getBoundingClientRect().top) < 130 && ${m ? `(${sec(id)}.querySelector('.lab-mode [aria-pressed="true"]') || { dataset: {} }).dataset.k === ${J(m)}` : 'true'}`);
      check(`#lab-${k} opens`, ok);
    }
    /* The old address */
    for (const old of Object.keys(MOVED)) for (const rest of ['', '?x=1', ...LAB.map(([id]) => '#lab-' + id), '#lab-stopwatch-flyback', '#lab-bezel-countdown']) {
      await open(base + old + rest);
      const id = (/#lab-([a-z]+)/.exec(rest) || [])[1];
      const ok = await until(`location.href === ${J(PAGE + rest)} && ${drawn(id || 'date')} && (${!id} || Math.abs(${sec(id)}.getBoundingClientRect().top) < 130)`);
      if (!ok) check(`/${old}${rest} forwards`, false, await ev('location.href'));
    }
    check('the old address forwards, with every model', true);

    /* What each model does */
    await open('#lab-alarm'); await until(drawn('alarm'));   // draws them all

    await says('date', /the watch thinks|12 hours off|the date says/i, 'starts out wrong');
    await press('date', 'Middle'); await press('date', 'Date forward 1');
    await says('date', /can damage it/, 'will not set the date in the danger zone');
    await press('date', 'All the way out'); await press('date', 'Hands forward 1 hour', 12);
    await says('date', /red|agrees|date says/, 'the hands go through midnight');
    await press('date', 'Middle'); await until(`/\\d/.test(${sec('date')}.textContent)`);
    const before = await ev(`${sec('date')}.querySelector('.lab-out').textContent`); await press('date', 'Date forward 1');
    check('date: out of the red, the date sets', before !== await ev(`${sec('date')}.querySelector('.lab-out').textContent`) && !/damage/.test(await text('date')), before);
    await press('date', 'Start over'); await press('date', 'Do it for me'); await says('date', /The watch agrees/, 'the right way to set it', 9000);
    for (let i = 0; i < 3; i++) { await press('date', 'Let a day pass'); await sleep(1300); }
    await says('date', /says 31.*April.*five times a year/, 'shows 31 on May 1');
    await kind('date', 'ring'); await press('date', 'Middle'); await press('date', 'Date back 1');
    check('date: a ring date sets both ways, at ten at night too', !/damage/.test(await text('date')));

    await press('daydate', 'Do it for me'); await says('daydate', /The watch agrees/, 'the right way to set it', 12000);

    await kind('stopwatch', 'plain'); await press('stopwatch', 'Top pusher: start / stop'); await sleep(700); await press('stopwatch', 'Bottom pusher: reset');
    const running = `[...${sec('stopwatch')}.querySelectorAll('.l-sec, [class*="l-sec"]')].map(e => (e.closest('[transform]') || e).getAttribute('transform')).join()`;
    let a = await ev(running); await sleep(500); check('stopwatch: the bottom pusher does nothing while it runs', a !== await ev(running));
    await press('stopwatch', 'Top pusher: start / stop'); await sleep(100); a = await ev(running); await sleep(400); check('stopwatch: stops', a === await ev(running));
    await press('stopwatch', 'Bottom pusher: reset');

    await press('seconds', 'Pull the crown'); await says('seconds', /stopped at/, 'the crown stops the hand');
    a = await ev(`${sec('seconds')}.querySelector('.l-sec').getAttribute('transform')`); await sleep(500);
    check('seconds: and it stays stopped', a === await ev(`${sec('seconds')}.querySelector('.l-sec').getAttribute('transform')`));
    await press('seconds', 'Push the crown in'); await says('seconds', /right to the second|slow|fast/, 'and starts it again');

    await kind('reserve', 'hand'); await press('reserve', 'Turn the crown', 30); await says('reserve', /3 days|full/i, '30 turns fill it');
    await press('reserve', 'Turn the crown'); await says('reserve', /Don't force it/, 'a hand-wound crown stops');
    await kind('reserve', 'auto'); await press('reserve', 'Turn the crown', 30); await says('reserve', /can't overwind/, 'an automatic slips');

    await kind('moon', 59); await press('moon', 'Set it for me'); await rest('moon'); await says('moon', /real moon agree/, 'sets by the last full moon');
    await press('moon', '10 years'); await says('moon', /After 10 years the gearing has drifted by 3\.8 days/, '59 teeth drift');
    await kind('moon', 135); await press('moon', 'Set it for me'); await rest('moon'); await press('moon', '10 years'); await says('moon', /After 10 years the gearing has drifted by 0\.08 days/, '135 teeth barely do');

    for (const [k, n, re] of [['complete', 2, /says February 30.*2 presses|says February 29.*3 presses/], ['annual', 2, /says February 29.*3 presses/], ['perpetual', 2, /the watch agrees/]]) { await kind('calendar', k); await press('calendar', 'Next day', n); await says('calendar', re, `${k}, on March 1`); }
    for (const [k, re] of [['complete', /5 times, after February, April, June, September and November/], ['annual', /once, after February/], ['perpetual', /zero times/]]) { await kind('calendar', k); await press('calendar', 'Run a year'); await says('calendar', re, `${k}, over a year`); }
    await press('calendar', 'Skip to February 2100'); await press('calendar', 'Next day', 2); await says('calendar', /says February 29, so it needs 1 press/, 'a perpetual calendar in 2100');

    a = await ev(`${sec('worldtime')}.querySelector('.lab-out').textContent`); await press('worldtime', 'Press the pusher'); await sleep(600);
    const b = await ev(`${sec('worldtime')}.querySelector('.lab-out').textContent`);
    const mins = (s) => { const m = /(\d+):(\d+) (am|pm)/.exec(s); return (+m[1] % 12 + (m[3] === 'pm' ? 12 : 0)) * 60 + +m[2]; }, far = (s) => /so it's (\d+:\d+ [ap]m)/.exec(s)[1];
    check('worldtime: a press moves home an hour on and the other city stays right', [60, 61].includes(L.mod(mins(b) - mins(a), 1440)) && L.mod(mins(far(b)) - mins(far(a)), 1440) < 2, [a, b]);

    await press('alarm', 'Let time pass'); await rest('alarm'); await says('alarm', /nothing happened.*isn't wound/, 'needs winding');
    await press('alarm', 'Wind the alarm', 8); await press('alarm', 'Let time pass'); await says('alarm', /ringing/, 'rings when the hour hand gets there');
    await press('alarm', 'Pulled out (off)'); await says('alarm', /Quiet/, 'pulling the crown stops it');
    await press('alarm', 'Let time pass'); await says('alarm', /crown is out/, 'and keeps it off');

    /* Odd orders: what the words say has to match the dial */
    const words = (id) => ev(`${sec(id)}.querySelector('.lab-out').textContent`);
    const time = (id) => ev(`['.l-hour', '.l-min'].map(c => ${sec(id)}.querySelector(c).getAttribute('transform')).join()`);
    await kind('date', 'window'); await press('date', 'Let 6 hours pass'); await rest('date'); await press('date', 'Let 6 hours pass'); await rest('date');
    await ev(`(() => { const d = ${sec('date')}, seen = window.redSets = []; window.redWatch = new MutationObserver(() => { const p = [...d.querySelectorAll('button')].find(b => b.textContent === 'Middle').getAttribute('aria-pressed') === 'true', at = /thinks it.s (\\d+):\\d+ (am|pm)/.exec(d.textContent); if (p && at && ((+at[1] % 12) + (at[2] === 'pm' ? 12 : 0) >= 21 || (+at[1] % 12) + (at[2] === 'pm' ? 12 : 0) < 3)) seen.push(at[0]); }); window.redWatch.observe(d, { subtree: true, childList: true, characterData: true, attributes: true }); return true; })()`);
    await press('date', 'Do it for me'); await says('date', /The watch agrees/, 'sets itself when it is ten at night', 12000);
    check('date: and never sets the date in the red', await ev('(window.redWatch.disconnect(), window.redSets.length === 0)'), await ev('window.redSets.slice(0, 3)'));
    await press('date', 'Start over'); await press('date', 'Do it for me'); await rest('date'); for (let i = 0; i < 34; i++) { await press('date', 'Let a day pass'); await until(`!/^$/.test(${sec('date')}.querySelector('.lab-out').textContent)`); await sleep(1150); }
    check('date: only a short month gets the blame', !/because May/.test(await words('date')), await words('date'));
    await kind('date', 'window'); await rest('date'); const fresh = await time('date'); await press('date', 'Do it for me'); await sleep(500); await kind('date', 'ring'); await sleep(3000);
    check('date: another kind starts over, even halfway through', fresh === await time('date'), [fresh, await time('date')]);
    await kind('calendar', 'complete'); await press('calendar', 'Run a year'); await sleep(700); await kind('calendar', 'annual'); await sleep(3200);
    check('calendar: so does this one', /February 27, 2027/.test(await words('calendar')), await words('calendar'));
    await kind('calendar', 'complete'); await press('calendar', 'Next day', 33);
    check('calendar: a month of 31 days gets no dot', (await ev(`[...${sec('calendar')}.querySelectorAll('.lab-scene circle')].filter(c => c.getAttribute('visibility') !== 'hidden').length`)) === 1);

    await kind('moon', 59); await press('moon', 'Set it for me'); await rest('moon'); await press('moon', '10 years'); await rest('moon'); await press('moon', 'Set it for me'); await rest('moon');
    await says('moon', /real moon agree/, 'setting it again clears the drift');
    await kind('moon', 135); await kind('moon', 59); await press('moon', '10 years'); await rest('moon'); await says('moon', /moon is about \d+ days (behind|ahead)/, 'never set, it is just wrong');

    await kind('gmt', 'caller'); await press('gmt', 'Set every hand forward 1 hour', 3); await says('gmt', /needs putting back/, 'a caller GMT takes the yellow hand along');
    await press('gmt', 'Yellow hand forward 1 hour', 21); await says('gmt', /and put the yellow one back/, 'and knows when it is back');
    await kind('gmt', 'hours'); await ev(`(() => { const s = window.odd = [], o = ${sec('gmt')}.querySelector('.lab-out'); window.oddWatch = new MutationObserver(() => { if (/\\d\\.\\d/.test(o.textContent)) s.push(o.textContent); }); window.oddWatch.observe(o, { subtree: true, childList: true, characterData: true }); return true; })()`);
    await pointer(await spot('gmt', 0, -184), await spot('gmt', -130, -130)); check('gmt: whole hours while the bezel turns', await ev('(window.oddWatch.disconnect(), window.odd.length === 0)'), await ev('window.odd[0]'));

    await kind('reserve', 'hand'); await press('reserve', 'Turn the crown', 20); await says('reserve', /About 48 hours left, which is 2 days\./, '48 hours is two days');
    const wind = await spot('reserve', 219, 0); await pointer(wind, [wind[0], wind[1] + 60]); await says('reserve', /winds nothing/, 'the crown winds one way only');
    await kind('bezel', 'compass'); check('bezel: north is not always behind you', !/behind you/.test(await text('bezel')));
    await kind('bezel', 'dive'); await press('bezel', 'Counterclockwise 5 min'); for (let i = 0; i < 12; i++) { await press('bezel', 'Let 5 minutes pass'); await sleep(1050); } await says('bezel', /more than an hour ago/, 'a dive bezel only counts to 60');
    await press('alarm', 'Pulled out (off)'); await press('alarm', 'Pushed in (on)');
    for (let i = 0; i < 12; i++) { const w = await words('alarm'); if (/\b(1 hours|1 minutes|0 hours|0 minutes)\b/.test(w)) { check('alarm: one hour, not one hours', false, w); break; } await press('alarm', 'Pulled out (off)'); await press('alarm', 'Marker 10 minutes later'); await press('alarm', 'Pushed in (on)'); }
    await ev(`(() => { const b = [...${sec('seconds')}.querySelectorAll('button')].find(b => b.textContent === 'Pull it at 60'); b.focus(); b.click(); return true; })()`); await sleep(200);
    check('seconds: the keyboard keeps its place', await ev(`${sec('seconds')}.contains(document.activeElement)`)); await press('seconds', 'Pull the crown'); await press('seconds', 'Push the crown in');

    /* By hand on the dial, and from the keyboard */
    await kind('date', 'window'); await press('date', 'Start over');
    const crown = await spot('date', 219, 0); await pointer(crown, crown, 1);
    check('date: pressing the crown pulls it out', await ev(`[...${sec('date')}.querySelectorAll('button')].find(b => b.textContent === 'Middle').getAttribute('aria-pressed') === 'true'`));
    await press('date', 'All the way out');
    a = await ev(`${sec('date')}.querySelector('.l-hour').getAttribute('transform')`); const c2 = await spot('date', 226, 0); await pointer(c2, [c2[0], c2[1] - 60]);
    check('date: dragging the crown turns the hands', a !== await ev(`${sec('date')}.querySelector('.l-hour').getAttribute('transform')`));
    await kind('bezel', 'dive');
    a = await ev(`${sec('bezel')}.querySelector('.l-turn').getAttribute('transform')`);
    const p1 = await spot('bezel', 0, -190), p2 = await spot('bezel', -134, -134), y0 = await ev('scrollY'); await pointer(p1, p2);
    const m1 = await ev(`${sec('bezel')}.querySelector('.l-turn').getAttribute('transform')`);
    check('bezel: dragging turns it', a !== m1); check('bezel: and the page stays where it is', y0 === await ev('scrollY'));
    await pointer(await spot('bezel', 0, -190), await spot('bezel', 134, -134));
    check('bezel: a dive bezel does not turn clockwise', m1 === await ev(`${sec('bezel')}.querySelector('.l-turn').getAttribute('transform')`), m1);
    await ev(`(() => { const b = [...${sec('calendar')}.querySelectorAll('button')].find(b => b.textContent === 'Start over'); b.scrollIntoView({ block: 'center' }); b.focus(); return true; })()`);
    for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
    await says('calendar', /February 27, 2027/, 'Enter works a button');
    check('every control has a name', await ev(`[...document.querySelectorAll('#lab button, #lab select, #lab input, #lab svg[role]')].every(e => (e.getAttribute('aria-label') || e.textContent || (e.labels && e.labels[0] && e.labels[0].textContent) || '').trim())`));

    /* Back to where the reader was */
    const y = await ev(`(${sec('moon')}.scrollIntoView({ behavior: 'instant' }), scrollTo({ top: scrollY + 150, behavior: 'instant' }), Math.round(scrollY))`); await sleep(500);
    await ev(`(document.querySelector('#lab-moon .lab-has a').click(), true)`); await until(`!location.pathname.includes('common-complications')`); await sleep(800);
    await ev('(history.back(), true)'); const back = await until(`location.pathname.includes('common-complications') && Math.abs(scrollY - ${y}) <= 4`, 15000);
    check('Back returns to the same place', back, [y, await ev('Math.round(scrollY)')]);
    for (const m of page.messages) if (['error', 'uncaught', 'request'].includes(m.kind) && !/ERR_ABORTED/.test(m.text)) { console.log(`FAIL ${size}: console ${m.kind}: ${m.text}`); bad.push(`console ${m.kind}: ${m.text}`); }
  });
  return finish(bad);
});
