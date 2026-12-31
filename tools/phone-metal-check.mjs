#!/usr/bin/env node
// Phones and tablets let go of a texture's picture once it is on the graphics card (kit/quality.js, forgetPictures). If that takes a picture the
// kit's own steel is painted from, the next watch comes out black. This looks for that.
//
//   node tools/phone-metal-check.mjs --quick       the rule alone, in node: no browser, under a second (CircleCI runs it)
//   node tools/phone-metal-check.mjs <site-url>    the rule, then real comparisons: each watch second at 390 px, and third at 820 px (a phone
//                                                  shows two at most). Fails on a texture with no picture, or a watch that is much darker than
//                                                  it is when it comes first. Then the same after the light is changed to the real room, at 390 px:
//                                                  the next watch in the single view, and a watch added to a comparison
//   SHOTS=/some/folder ...                         also saves the pictures
import { mkdirSync, writeFileSync } from 'node:fs';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const { forgetPictures } = await import(new URL('../site/watch3d/kit/quality.js', import.meta.url).href);

const WATCHES = { royal: 'tudor-royal-gold~M2840D1A0-0001', datejust: 'datejust-41-126300~126334-0001', supersede: 'horage-supersede' };
const PLAIN = 'ranger-79950';     // wears the kit's steel as it comes, so it shows what the watch before it did to that
const LIT = 60, LEAST = 0.8;      // a dot is lit above LIT of 255; a watch must keep this share of the lit dots it has when it comes first

/** The rule on made-up textures: a watch's copy of a kit texture leaves the kit's picture alone, and the watch's own picture is let go. */
function rule() {
  const wrong = [], RealRef = globalThis.WeakRef;
  globalThis.WeakRef = class { deref() { return undefined; } };      // as if the memory had been collected at once
  try {
    const texture = (source) => ({ isTexture: true, version: 1, source }), kit = texture({ data: { of: 'kit' } }), copy = texture(kit.source), own = texture({ data: { of: 'watch' } });
    const mesh = { material: [{ map: copy }, { map: own }] }, group = { children: [], traverse: (f) => f(mesh) };
    forgetPictures({ properties: { get: () => ({ __version: 1 }) } }, group, new Set([kit]), (m) => [m.map]);
    if (!kit.source.data) wrong.push('a copy of a kit texture took the kit\'s picture with it');
    if (own.source.data) wrong.push('a watch\'s own picture is no longer let go');
  } finally { globalThis.WeakRef = RealRef; }
  return wrong;
}

await lib.run(async () => {
  const [arg, ...more] = process.argv.slice(2), reasons = rule();
  if (!arg || more.length) throw new lib.UsageError('usage: node tools/phone-metal-check.mjs --quick | <site-url>');
  console.log(reasons.length ? `FAIL ${reasons.join('; ')}` : 'ok   the kit\'s pictures are kept, a watch\'s own are let go');
  if (arg === '--quick') return reasons.length ? 1 : 0;

  const base = arg.replace(/\/?$/, '/'), dir = process.env.SHOTS || '', first = {};
  if (dir) mkdirSync(dir, { recursive: true });
  const phone = (width, height, body) => lib.withPage({ width, height, scale: 2 }, async (page) => {
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
    return body(page);
  });
  /** Waits for `test` in the page, with the memory collected all the while. */
  const until = async (page, test, what) => {
    for (const t = Date.now(); ;) {
      await page.send('HeapProfiler.collectGarbage');
      if (await page.evaluate(test)) return;
      if (Date.now() - t > 60000) throw new Error(`${what}: not drawn after 60 seconds`);
      await lib.sleep(60);
    }
  };
  const seats = (n) => `(() => { const c = document.querySelector('.cmp'), r = c && c.report && c.report(); return !!r && r.seats.filter((s) => s.ready).length === ${n}; })()`;
  /** The lit dots in each box of the picture ([left, top, right, bottom], in the page's dots). */
  const lit = async (page, boxes, name) => {
    await lib.sleep(1500); await page.frames(4, 200);
    const buf = await page.screenshot(), img = lib.readPng(buf);
    if (dir) writeFileSync(`${dir}/${name}.png`, buf);
    return (await page.evaluate(boxes)).map(([x0, y0, x1, y1]) => { let n = 0; for (let y = Math.ceil(y0 * 2); y < Math.floor(y1 * 2); y++) for (let x = Math.ceil(x0 * 2); x < Math.floor(x1 * 2); x++) { const i = (y * img.width + x) * img.channels; if (Math.max(img.px[i], img.px[i + 1], img.px[i + 2]) > LIT) n++; } return n; });
  };
  const TILES = `[...document.querySelectorAll('.cmp-tile')].map((e) => { const b = e.getBoundingClientRect(), l = e.querySelector('.cmp-label').getBoundingClientRect(); return [b.left, l.bottom, b.right, b.bottom]; })`;
  const empties = (page) => page.messages.filter((m) => /no image data/.test(m.text)).length, short = (id) => id.split('~')[0], TIME = 'time=10:08:30&date=2026-11-26';
  /** One comparison: the lit dots of each watch's own part of the picture. Watches are added one by one, with the memory collected in between. */
  const compare = (ids, width, height) => phone(width, height, async (page) => {
    await page.goto(`${base}watch/${short(ids[0])}/?compare=${ids.join(',')}&${TIME}`); await until(page, seats(ids.length), ids.join(', '));
    return { lit: await lit(page, TILES, `${width}-${ids.map(short).join('+')}`), empty: empties(page) };
  });
  const look = async (ids, width, height) => {
    const { lit, empty } = await compare(ids, width, height), names = ids.map((i) => i.split('~')[0]), bad = empty ? [`${empty} textures with no picture`] : [];
    first[`${width} ${ids[0]}`] ??= lit[0];
    return { say: `${width} px: ${names.join(', then ')}`, ids, lit, bad, width };
  };
  const ids = Object.values(WATCHES), runs = [];
  for (const a of ids) for (const b of [...ids, PLAIN]) if (a !== b) runs.push(await look([a, b], 390, 844));
  runs.push(await look([PLAIN, ids[0]], 390, 844));
  for (let i = 0; i < 3; i++) runs.push(await look([0, 1, 2].map((k) => ids[(i + k) % 3]), 820, 1180));

  // The light changed to the real room by its button, and then another watch. Each is held against itself opened in that light.
  const press = (page, menu) => page.evaluate(`[...document.querySelectorAll('${menu} .sm-tile')].find((b) => b.textContent.trim() === 'Real room').click()`), all = [...ids, PLAIN];
  const alone = `[(() => { const b = document.querySelector('.dial-stage canvas:not([hidden]), canvas.w3-canvas')?.getBoundingClientRect() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; return [Math.max(0, b.left), Math.max(0, b.top), Math.min(innerWidth, b.right), Math.min(innerHeight, b.bottom)]; })()]`;
  const address = (id, light) => `${base}watch/${short(id)}/?${id.includes('~') ? `ref=${id.split('~')[1]}&` : ''}${light ? 'light=real&' : ''}${TIME}&wrist=0`;
  const step = (a, b) => phone(390, 844, async (page) => {      // no a: b as it opens
    await page.goto(address(a || b, !a)); await page.waitForWatch();
    if (a) { await press(page, '#roomScene'); await lib.sleep(600); await page.evaluate(`history.pushState({}, '', ${JSON.stringify(address(b, true))}); dispatchEvent(new PopStateEvent('popstate'))`); await lib.sleep(300); await page.waitForWatch(); }
    return { lit: (await lit(page, alone, `real-single-${a ? short(a) + '+' : ''}${short(b)}`))[0], empty: empties(page) };
  });
  // `word`: how the list to add from names the next watch. It adds the first of a family, so what came is told back as `is`.
  const added = (a, word) => phone(390, 844, async (page) => {
    await page.goto(`${base}watch/${short(a)}/?compare=${a}${word ? '' : `,${short(a) === PLAIN ? ids[0] : PLAIN}&light=real`}&${TIME}`); await until(page, seats(word ? 1 : 2), a);
    if (word) {
      await press(page, '#cmpScene'); await lib.sleep(600); await page.evaluate(`document.querySelector('.wl-row') || document.querySelector('.cmp-add').click()`); await lib.sleep(500);      // with one watch the list is open already
      await page.evaluate(`[...document.querySelectorAll('.cmp .wl-row, .wl-row')].find((e) => e.offsetWidth && e.textContent.includes(${JSON.stringify(word)})).click()`); await until(page, seats(2), `${a}, then ${word}`);
    }
    const s = await page.evaluate(`(() => { const q = new URL(location.href).searchParams.get('compare').split(','); return q[q.length - 1]; })()`);
    return { is: s, lit: (await lit(page, TILES, `real-compare-${short(a)}${word ? '+' + word.replace(/\W+/g, '-') : ''}`))[word ? 1 : 0], empty: empties(page) };
  });
  const told = (a, b, how, whole, after) => {
    const share = Math.round(100 * after.lit / (whole.lit || 1)), bad = [];
    if (after.empty) bad.push(`${after.empty} textures with no picture`);
    if (after.lit < LEAST * whole.lit || !whole.lit) bad.push(`${short(b)} has ${share}% of its light`);
    console.log(`${bad.length ? 'FAIL' : 'ok  '} the light changed to the real room on ${short(a)}, then ${short(b)} ${how}: ${share}% of its light${bad.length ? `: ${bad.join('; ')}` : ''}`); reasons.push(...bad);
  };
  for (const [i, a] of all.entries()) { const b = all[(i + 1) % all.length]; told(a, b, 'as the next watch', await step(null, b), await step(a, b)); }
  for (const [a, word] of [[ids[0], 'Datejust'], [ids[1], 'Supersede'], [ids[2], 'Ranger'], [PLAIN, 'Royal']]) { const after = await added(a, word); told(a, after.is, 'added to a comparison', await added(after.is), after); }
  for (const r of runs) {
    r.ids.forEach((id, i) => { const whole = first[`${r.width} ${id}`]; if (i && whole && r.lit[i] < LEAST * whole) r.bad.push(`${id.split('~')[0]} has ${Math.round(100 * r.lit[i] / whole)}% of its light`); });
    console.log(r.bad.length ? `FAIL ${r.say}: ${r.bad.join('; ')}` : `ok   ${r.say}`);
    reasons.push(...r.bad);
  }
  return reasons.length ? 1 : 0;
});
