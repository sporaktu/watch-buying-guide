#!/usr/bin/env node
// Checks that a phone's on-screen keyboard leaves every text box, and what typing in it finds, in sight. In headless
// Chromium with a touch screen it taps each box, then fakes the keyboard the way iOS Safari and Chrome on Android open it:
// window.visualViewport gets shorter (and may be panned down) while the page itself keeps its size. Then it types, and
//   1. the box lies inside what is left, and nothing lies over it;
//   2. at least three results do too, where the box has results (one case also shrinks the page itself, as some installed
//      apps are said to);
//   3. closing the keyboard puts the sheet or the page's parts back as they were, with the box still focused, or left while
//      the window is still reported short;
//   4. the box's text is 16 px or more, so that iOS doesn't zoom in.
// What this doesn't show: that a real phone reports those figures. No headless browser has a keyboard.
//
//   node tools/keyboard-check.mjs <site-url> [device ...] [--box name,name]      (settings: see tools/watch3d-browser.mjs)

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

// The window with no keyboard, then how much of it the keyboard takes (kb) and how far iOS has panned down (pan).
const DEVICES = {
  iphone: { w: 390, h: 750, kb: 340, pan: 0 },
  'iphone-panned': { w: 390, h: 750, kb: 340, pan: 250 },
  'iphone-small': { w: 375, h: 553, kb: 260, pan: 0 },
  'iphone-wide': { w: 402, h: 750, kb: 380, pan: 0 },   // an upright phone with little left: the short layouts, upright
  'home-screen': { w: 390, h: 844, kb: 390, pan: 0 },
  lying: { w: 844, h: 390, kb: 210, pan: 0 },
  'lying-small': { w: 667, h: 325, kb: 170, pan: 60 },
  android: { w: 412, h: 800, kb: 300, pan: 0 },
  'page-shrinks': { w: 390, h: 750, kb: 340, pan: 0, shrinks: true },
};

const WATCH = 'watch/datejust-41-126300/?time=10:09:36&date=2026-12-30';
// A list that opens by itself (the comparison's, with one watch in it) must not be pressed shut.
const shown = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.offsetWidth||e.offsetHeight)`;   // full screen has buttons of its own
const click = (sel) => `(()=>{const e=${shown(sel)}||document.querySelector(${JSON.stringify(sel)}); if(e.getAttribute('aria-expanded')!=='true') e.click()})()`;
const ROWS = '.wl .wl-row:not([hidden])';
const HITS = '.kb-hits a, #rows .row:not(.head)';
// open: the clicks that bring the box up; box: the box; results: what typing finds (none: a field with nothing to list);
// with: one more thing that has to stay in sight; first: a press that waits for the page to be ready;
// hold: what must come back as it was.
const BOXES = {
  'choose a watch': { url: WATCH, open: ['.r-pick-b'], box: '.wl .wl-find', text: 's', results: ROWS, hold: '.wl' },
  'choose a watch in full screen': { url: WATCH, first: { when: '#dialStage.full:not(.loading)', press: '.r-t[data-id="full"]' }, open: ['html[data-full="yes"] .r-pick-b'], box: '.wl .wl-find', text: 's', results: ROWS, hold: '.wl' },
  'compare: add a watch': { url: `${WATCH}&compare=datejust-41-126300`, open: ['.cmp-add'], box: '.cmp .wl-find', text: 's', results: ROWS, hold: '.wl' },
  'sales tax: rate': { url: WATCH, open: ['.r-pick-b', '.wl [data-tax-edit]'], box: '.pay-dlg input[name=rate]', text: '7', hold: '.pay-dlg' },
  'sales tax: name': { url: WATCH, open: ['.r-pick-b', '.wl [data-tax-edit]'], box: '.pay-dlg input[name=name]', text: 'Fulton', hold: '.pay-dlg' },
  'brands: search': { url: 'brands/', box: '#q', text: 'se', results: HITS },
  'brands: budget from': { url: 'brands/', box: '#pmin', text: '500', results: HITS },
  'brands: budget to': { url: 'brands/', box: '#pmax', text: '900', results: HITS },
  'one brand: search': { url: 'brand/tudor/', box: '#q', text: 'se', results: HITS },
  'map: search': { url: 'map/', box: '#q', text: 'se', results: HITS },
  'map: budget from': { url: 'map/', box: '#pmin', text: '500', results: HITS },
  'map: budget to': { url: 'map/', box: '#pmax', text: '900', results: HITS },
  'search the guide': { url: 'brands/', open: ['.dock-find'], box: '#railQ', text: 'sei', results: '#railRes [role=option]', hold: '.rail', follows: true },
  'pages: budget from': { url: 'brands/', open: ['.dock button', '.rail-fbtn'], box: '.rail-money input:nth-of-type(1)', text: '500', with: '.rail-count', hold: '.rail' },
  'pages: budget to': { url: 'brands/', open: ['.dock button', '.rail-fbtn'], box: '.rail-money input:nth-of-type(2)', text: '900', with: '.rail-count', hold: '.rail' },
  'headquarters: find': { url: 'headquarters/', box: '#hqQ', text: 'sa', results: '.hq-hit', hold: '.hq-top', enabled: true },
};

await lib.run(async () => {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--box');
  const only = at < 0 ? null : argv.splice(at, 2)[1].split(',');
  const [url, ...asked] = argv;
  if (!url || asked.some((a) => !DEVICES[a]) || only?.some((b) => !BOXES[b])) {
    throw new lib.UsageError(`usage: node tools/keyboard-check.mjs <site-url> [${Object.keys(DEVICES).join('|')} ...] [--box name,name]`);
  }
  const base = url.replace(/\/?$/, '/'), reasons = [];

  for (const [device, d] of Object.entries(DEVICES)) {
    if (asked.length && !asked.includes(device)) continue;
    await lib.withPage({ width: d.w, height: d.h }, async (page) => {
      const ev = (x) => page.evaluate(x), settle = (more = 450) => page.frames(3, more);
      const until = async (x, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { if (await ev(x)) return true; } catch { /* loading */ } await lib.sleep(100); } return false; };
      const size = (h) => page.send('Emulation.setDeviceMetricsOverride', { width: d.w, height: h, deviceScaleFactor: 1, mobile: true });
      await size(d.h);
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      const tap = async (x, y) => {
        await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };

      for (const [name, c] of Object.entries(BOXES)) {
        if (only && !only.includes(name)) continue;
        const words = `${device}, ${name}`, faults = [];
        let spare = null;
        const q = JSON.stringify(c.box);
        try {
          await size(d.h);
          await page.goto(base + c.url);
          // A button that may have gone into More: pressed where it is.
          if (c.first) {
            if (!(await until(`!!document.querySelector(${JSON.stringify(c.first.when)})`))) throw new Error(`no ${c.first.when}`);
            await settle(900); await ev(click(c.first.press));
          }
          for (const sel of c.open || []) {
            if (!(await until(`!!${shown(sel)}`))) throw new Error(`no ${sel} to press`);
            await settle(250); await ev(click(sel));
          }
          if (!(await until(`(()=>{const e=document.querySelector(${q});return !!e&&e.offsetWidth>0&&!e.disabled})()`))) throw new Error('no such box');
          await settle(600);
          // A box in the page is tapped low on the screen, where the keyboard will cover it; one in a sheet is scrolled to.
          await ev(`(()=>{const e=document.querySelector(${q}); if(e.closest('.rail')) return e.scrollIntoView({block:'nearest'}); if(e.closest('.wl,dialog,.hq-top')) return;
            document.documentElement.style.scrollBehavior='auto'; scrollBy(0, e.getBoundingClientRect().top - innerHeight*.72)})()`);
          await settle(250);
          const snapshot = () => ev(`(()=>{const h=${c.hold ? `document.querySelector(${JSON.stringify(c.hold)})` : 'null'};
            const parts=[h,...(h?h.querySelectorAll('.wl-head,.wl-pay,.wl-top,.wl-find,.wl-filters,.wl-body,.wl-rail,.rail-tools,.hq-top h1,.hq-top>p'):[])].filter(Boolean);
            return JSON.stringify([parts.map(e=>{const r=e.getBoundingClientRect();return [e.getAttribute("style")||null,e.className,getComputedStyle(e).display,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}),
              document.querySelectorAll('.kb-hits:not([hidden])').length])})()`);
          const was = await snapshot();
          const font = await ev(`parseFloat(getComputedStyle(document.querySelector(${q})).fontSize)`);
          if (font < 16) faults.push(`text is ${font} px, so iOS zooms in`);
          const spot = await ev(`(()=>{const r=document.querySelector(${q}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
          await tap(...spot);
          await settle(250);
          if (!(await ev(`document.activeElement===document.querySelector(${q})`))) faults.push('a tap did not reach the box');

          // The keyboard comes up.
          const top = d.shrinks ? 0 : d.pan, height = d.h - d.kb;
          const raise = () => (d.shrinks ? size(height) : ev(`(()=>{const v=visualViewport;
              Object.defineProperty(v,'height',{configurable:true,get:()=>${height}});
              Object.defineProperty(v,'offsetTop',{configurable:true,get:()=>${top}});
              v.dispatchEvent(new Event('resize')); v.dispatchEvent(new Event('scroll'))})()`));
          const lower = () => (d.shrinks ? size(d.h) : ev(`(()=>{const v=visualViewport; delete v.height; delete v.offsetTop; v.dispatchEvent(new Event('resize')); v.dispatchEvent(new Event('scroll'))})()`));
          await raise();
          await settle(500);
          await ev(`document.querySelector(${q}).value=''`);
          await page.send('Input.insertText', { text: c.text });
          await settle(600);

          const seen = await ev(`(()=>{const top=${top}, bottom=${top + height};
            const inSight=(e)=>{const r=e.getBoundingClientRect(); if(!r.height||r.top<top-1||r.bottom>bottom+1||r.left<-1||r.right>innerWidth+1) return false;
              const hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!hit&&(e===hit||e.contains(hit))};
            const box=document.querySelector(${q}), r=box.getBoundingClientRect();
            const all=${c.results ? `[...document.querySelectorAll(${JSON.stringify(c.results)})].filter(e=>e.offsetHeight)` : '[]'};
            return {box:inSight(box), with:${c.with ? `inSight(document.querySelector(${JSON.stringify(c.with)}))` : 'true'}, at:[Math.round(r.top),Math.round(r.bottom)], typed:box.value, results:all.filter(inSight).length, of:all.length,
              crushed:all.filter(e=>e.clientHeight&&e.scrollHeight>e.clientHeight+1).length,
              spare:Math.round(bottom-Math.max(r.bottom,...all.filter(inSight).map(e=>e.getBoundingClientRect().bottom).sort((a,b)=>a-b).slice(0,3)))}})()`);
          spare = seen.spare;
          if (!seen.box) faults.push(`the box (${seen.at.join('–')}) is not all in sight (${top}–${top + height})`);
          if (!seen.with) faults.push(`${c.with} is not in sight`);
          if (seen.typed !== c.text) faults.push(`the box reads ${JSON.stringify(seen.typed)}, not ${JSON.stringify(c.text)}`);
          if (c.results && seen.results < 3) faults.push(`${seen.results} of ${seen.of} results in sight`);
          if (seen.crushed) faults.push(`${seen.crushed} results are squeezed into their neighbours`);

          // The keyboard goes away: the field is emptied first, so that only the keyboard differs from before.
          await ev(`(()=>{const e=document.querySelector(${q}); if(!e.closest('dialog')){e.value=''; e.dispatchEvent(new Event('input',{bubbles:true}))}})()`);
          const leave = () => ev(`document.querySelector(${q}).blur()`);
          const same = async (when, compare = true) => {
            await settle(700);
            const now = await snapshot();
            if (compare && c.hold && now !== was) { let i = 0; while (was[i] === now[i]) i++; faults.push(`not as before ${when}: …${was.slice(Math.max(0, i - 60), i + 60)}… became …${now.slice(Math.max(0, i - 60), i + 60)}…`); }
            if (await ev(`!!document.querySelector('.kb,.kb-low,.kb-hits:not([hidden])')`)) faults.push(`something for the keyboard is left on the page ${when}`);
          };
          if (!d.shrinks) {
            // Android's back button closes the keyboard and leaves the box focused.
            await lower(); await same('with the keyboard gone and the box still focused');
            // iOS can go on reporting the short window after the keyboard has gone (WebKit bugs 218983, 297779). The search
            // sheet has always followed that figure, so only what this added is looked for there.
            await raise(); await settle(500); await leave(); await same('with the box left and the window still short', c.follows !== true);
          }
          await leave(); await lower(); await same('once the keyboard is gone');
        } catch (e) { faults.push(e.message); }
        console.log(`${faults.length ? 'FAIL' : 'ok  '} ${words}${faults.length ? `: ${faults.join('; ')}` : ` (${spare} px to spare)`}`);
        if (faults.length) reasons.push(words);
      }
    });
  }
  if (reasons.length) throw new Error(`${reasons.length} failed`);
  console.log('every box stays in sight');
});
