// Measures what the guide costs a visitor: the bytes sent over the wire on the first load and after scrolling the
// whole page, how soon something is on screen, and what the console said. Optionally takes pictures of the page at
// fixed places, to compare a change against main with --compare. Drives headless Chromium over the DevTools protocol
// (tools/watch3d-browser.mjs), so there is nothing to install. Serve the site first with tools/serve.mjs, which
// gzips text the way GitHub Pages does, or the byte counts will be too high for scripts and styles.
//
//   node tools/page-weight.mjs [--profile desktop|phone] [--shots DIR] [--json FILE] <url>
//   node tools/page-weight.mjs --compare DIR-A DIR-B
//
// Profiles:
//   desktop  1440 by 900, device scale 1, no throttling.
//   phone    a mid-range phone as Lighthouse's mobile run sees it: 412 by 823 at device scale 2.625, a touch screen,
//            the CPU slowed four times and "Slow 4G" (150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up).
// The browser cache is off, so every run is a first visit.
//
// "First load" is everything received until the network has been quiet for 2 seconds after the load event.
// "Scrolled" adds everything received while the page is scrolled to the bottom a screen at a time, waiting for the
// network to settle at each step. Bytes are as sent (gzipped where the server gzips), headers included, split into
// the 3D watch (watch3d/), pictures, scripts, styles, fonts, data (JSON) and the rest.
//
// --shots DIR saves a picture of the window at each section (the top, How to buy, the picks, Try them out, Every
// brand, the map and the brand list) with the masthead's dial frozen (?dial=1&time=10:08:30&date=2026-11-26&gl=0).
// --compare prints how much each pair of pictures differs and exits 1 when any differs in more than 0.5% of its
// pixels by more than 24 grey levels.
// Exit status: 0 done (no console errors), 1 console errors or failed requests, 2 wrong usage.

import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { withPage, run, sleep, UsageError, readPng, diffStats } from './watch3d-browser.mjs';

const PROFILES = {
  desktop: { width: 1440, height: 900, scale: 1, mobile: false, cpu: 1, net: null },
  phone: { width: 412, height: 823, scale: 2.625, mobile: true, cpu: 4, net: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 } },
};
const PLACES = [['top', null], ['guide', '#guide'], ['picks', '#picks'], ['lab', '#lab'], ['index', '#index'], ['map', '#map'], ['rows', '#rows']];

function args(argv) {
  const o = { profile: 'desktop' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--profile') o.profile = argv[++i];
    else if (a === '--shots') o.shots = argv[++i];
    else if (a === '--json') o.json = argv[++i];
    else if (a === '--compare') { o.compare = [argv[++i], argv[++i]]; }
    else if (a.startsWith('--')) throw new UsageError(`unknown option ${a}`);
    else o.url = a;
  }
  if (!o.compare && !o.url) throw new UsageError('usage: node tools/page-weight.mjs [--profile desktop|phone] [--shots DIR] [--json FILE] <url>\n       node tools/page-weight.mjs --compare DIR-A DIR-B');
  if (!PROFILES[o.profile]) throw new UsageError(`--profile is desktop or phone, not "${o.profile}"`);
  return o;
}

function compare([a, b]) {
  let bad = 0;
  const names = [...new Set([...readdirSync(a), ...readdirSync(b)])].filter((n) => n.endsWith('.png')).sort();
  for (const n of names) {
    if (!existsSync(path.join(a, n)) || !existsSync(path.join(b, n))) { console.log(`${n.padEnd(14)} only in one folder`); bad++; continue; }
    const pa = readPng(readFileSync(path.join(a, n))), pb = readPng(readFileSync(path.join(b, n)));
    if (pa.width !== pb.width || pa.height !== pb.height) { console.log(`${n.padEnd(14)} sizes differ`); bad++; continue; }
    const d = diffStats(pa, pb);
    const fail = d.over24 > 0.5;
    if (fail) bad++;
    console.log(`${n.padEnd(14)} differ ${d.any.toFixed(2)}%  >8 ${d.over8.toFixed(2)}%  >24 ${d.over24.toFixed(2)}%  largest ${d.largest}${fail ? '  DIFFERENT' : ''}`);
  }
  console.log(bad ? 'FAIL' : 'PASS');
  return bad ? 1 : 0;
}

const kindOf = (url, type) => {
  if (/\/watch3d\//.test(url)) return 'watch3d';
  if (type === 'Image' || /\.(webp|jpe?g|png|avif|svg|ico)(\?|$)/.test(url)) return 'images';
  if (type === 'Script') return 'scripts';
  if (type === 'Stylesheet') return 'styles';
  if (type === 'Font') return 'fonts';
  if (/\.json(\?|$)/.test(url) || type === 'Fetch' || type === 'XHR') return 'data';
  return 'other';
};

async function measure(o) {
  const p = PROFILES[o.profile];
  return withPage({ width: p.width, height: p.height, scale: p.scale }, async (page) => {
    // Bytes are read from the page's own resource timing (transferSize: as sent, headers included), which Chromium
    // fills for every same-origin response, so no DevTools events need to be tracked.
    await page.send('Network.setCacheDisabled', { cacheDisabled: true });
    // The page as the server sends it, without the service worker (site/sw.js) between them: what a worker answers from
    // its cache, or fetches for itself after load, isn't in the page's resource timing, so it would make the counts wrong.
    await page.send('Network.setBypassServiceWorker', { bypass: true });
    await page.send('Emulation.setDeviceMetricsOverride', { width: p.width, height: p.height, deviceScaleFactor: p.scale, mobile: p.mobile });
    if (p.mobile) {
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await page.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' });
    }
    await page.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
    if (p.net) await page.send('Network.emulateNetworkConditions', { offline: false, ...p.net });

    const url = o.url;
    const t0 = Date.now();
    await page.goto(url);
    const tLoad = Date.now() - t0;
    const quiet = async (ms = 2000, cap = 90000) => {
      // Quiet = no resource entry has finished for `ms`, read from the page's own timeline.
      const start = Date.now(); let n = -1, since = Date.now();
      while (Date.now() - start < cap) {
        const m = await page.evaluate('performance.getEntriesByType("resource").length').catch(() => n);
        if (m !== n) { n = m; since = Date.now(); }
        if (Date.now() - since >= ms) return;
        await sleep(250);
      }
    };
    await page.evaluate('performance.setResourceTimingBufferSize(100000), true');
    await quiet();
    const tally = () => page.evaluate(`(() => {
      const out = {};
      const nav = performance.getEntriesByType('navigation')[0];
      const all = [nav, ...performance.getEntriesByType('resource')];
      for (const e of all) out[e.name] = { size: e.transferSize, type: e.initiatorType, body: e.encodedBodySize };
      return out;
    })()`);
    const first = await tally();
    const timing = await page.evaluate(`(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      return { ttfb: Math.round(nav.responseStart), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd),
               fcp: fcp ? Math.round(fcp.startTime) : null, nodes: document.getElementsByTagName('*').length, height: document.documentElement.scrollHeight };
    })()`);
    timing.lcp = await page.evaluate(`new Promise((done) => { let v = null; new PerformanceObserver((l) => { for (const e of l.getEntries()) v = Math.round(e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => done(v), 300); })`);

    // Scroll to the bottom a screen at a time.
    for (let i = 0; i < 400; i++) {
      const done = await page.evaluate('(() => { const before = scrollY; scrollBy(0, innerHeight * 0.9); return scrollY === before || scrollY + innerHeight >= document.documentElement.scrollHeight - 2; })()');
      await sleep(p.mobile ? 250 : 120);
      if (done) { await quiet(); const again = await page.evaluate('scrollY + innerHeight >= document.documentElement.scrollHeight - 2'); if (again) break; }
    }
    await quiet();
    const scrolled = await tally();
    timing.heightAfter = await page.evaluate('document.documentElement.scrollHeight');
    timing.nodesAfter = await page.evaluate("document.getElementsByTagName('*').length");

    const sum = (t) => {
      const by = {}; let total = 0, count = 0;
      for (const [u, e] of Object.entries(t)) {
        const k = kindOf(u, e.type === 'img' ? 'Image' : e.type === 'script' ? 'Script' : e.type === 'link' && /\.css/.test(u) ? 'Stylesheet' : e.type === 'css' && /\.woff2?/.test(u) ? 'Font' : e.type === 'fetch' ? 'Fetch' : '');
        by[k] = (by[k] || 0) + e.size; total += e.size; count++;
      }
      return { total, count, by };
    };
    const messages = page.messages.filter((m) => !/favicon\.ico$/.test(m.text) && !/GPU stall/.test(m.text));
    const result = { url, profile: o.profile, timing, loadEventAfterMs: tLoad, first: sum(first), scrolled: sum(scrolled), messages };

    if (o.shots) {
      mkdirSync(o.shots, { recursive: true });
      await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await page.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      const shotUrl = url + (url.includes('?') ? '&' : '?') + 'dial=1&time=10:08:30&date=2026-11-26&gl=0';
      // Reduced motion stops the working models' demonstrations, so two pictures show the same frame.
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await page.goto(shotUrl);
      await quiet(1500);
      // Load every lazy picture first, so the pictures show the same thing whatever loads when.
      for (let i = 0; i < 400; i++) {
        const done = await page.evaluate('(() => { const b = scrollY; scrollBy(0, innerHeight); return scrollY === b; })()');
        await sleep(60); if (done) break;
      }
      await quiet(1500);
      for (const [name, sel] of PLACES) {
        // A section can start part-way through a pixel, by a different fraction on two versions of the page whose sections
        // above differ in height, and the browser snaps the text and lines inside it to pixels from there. Move the section
        // (relative positioning, so nothing else moves) to start on a whole device pixel, and scroll it to the top.
        const ok = await page.evaluate(`(() => { const el = ${sel ? `document.querySelector(${JSON.stringify(sel)})` : 'document.body'}; if (!el || el.hidden) return false;
          ${sel ? `const d = devicePixelRatio; el.style.top = ''; const y = el.getBoundingClientRect().top + scrollY, w = Math.ceil(y * d - 1e-3) / d;
          if (w - y > 1e-3) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.style.top = (w - y) + 'px'; }
          window.scrollTo(0, w);` : 'window.scrollTo(0, 0);'} return true; })()`);
        if (!ok) continue;
        await sleep(400); await quiet(800, 15000);
        // The masthead's watch is drawn differently on every machine; hide it (keeping its room) so the pictures compare the page.
        await page.evaluate(`(() => { let s = document.getElementById('pw-hide'); if (!s) { s = document.createElement('style'); s.id = 'pw-hide'; s.textContent = '.dial-wrap{visibility:hidden!important}'; document.head.appendChild(s); } return true; })()`);
        // The scroll lands on a whole device pixel of its own, which on a phone's screen can leave the section a fraction
        // off the top: move it the rest of the way, so it starts exactly where the window does.
        if (sel) await page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}), t = el.getBoundingClientRect().top; if (Math.abs(t) > 1e-3) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.style.top = ((parseFloat(el.style.top) || 0) - t) + 'px'; } return t; })()`);
        // Report where the section landed, so a picture that is off by a pixel says so.
        if (sel) { const t = await page.evaluate(`document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top`); if (Math.abs(t) > 0.01) console.log(`  ${name}: section starts ${t.toFixed(3)} px from the top`); }
        writeFileSync(path.join(o.shots, name + '.png'), await page.screenshot());
      }
    }
    return result;
  });
}

const kb = (n) => (n / 1024).toFixed(0).padStart(7) + ' KB';

run(async () => {
  const o = args(process.argv.slice(2));
  if (o.compare) return compare(o.compare);
  const r = await measure(o);
  console.log(`${r.profile}  ${r.url}`);
  console.log(`  first paint ${r.timing.fcp} ms, largest paint ${r.timing.lcp} ms, DOM ready ${r.timing.dcl} ms, load ${r.timing.load} ms`);
  console.log(`  DOM nodes ${r.timing.nodes} at first, ${r.timing.nodesAfter} after scrolling; page ${r.timing.height} px tall, ${r.timing.heightAfter} px after`);
  for (const k of ['first', 'scrolled']) {
    const s = r[k];
    console.log(`  ${k === 'first' ? 'first load' : 'scrolled  '}  ${kb(s.total)} in ${s.count} requests: ` + Object.entries(s.by).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${(v / 1024).toFixed(0)} KB`).join(', '));
  }
  const errs = r.messages.filter((m) => m.kind !== 'warning');
  console.log(`  console: ${r.messages.length ? r.messages.map((m) => `[${m.kind}] ${m.text}`).join('\n           ') : 'nothing'}`);
  if (o.json) writeFileSync(o.json, JSON.stringify(r, null, 2));
  return errs.length ? 1 : 0;
});
