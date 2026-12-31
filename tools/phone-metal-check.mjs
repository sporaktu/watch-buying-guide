#!/usr/bin/env node
// Phones and tablets let go of a texture's picture once it is on the graphics card (kit/quality.js, forgetPictures). If that takes a picture the
// kit's own steel is painted from, the next watch comes out black. This looks for that.
//
//   node tools/phone-metal-check.mjs --quick       the rule alone, in node: no browser, under a second (CircleCI runs it)
//   node tools/phone-metal-check.mjs <site-url>    the rule, then real comparisons: each watch second at 390 px, and third at 820 px (a phone
//                                                  shows two at most). Fails on a texture with no picture, or a watch that is much darker than
//                                                  it is when it comes first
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
  /** One comparison: the lit dots of each watch's own part of the picture. Watches are added one by one, with the memory collected in between. */
  const compare = async (ids, width, height) => lib.withPage({ width, height, scale: 2 }, async (page) => {
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
    const collect = () => page.send('HeapProfiler.collectGarbage');
    await page.goto(`${base}watch/${ids[0].split('~')[0]}/?compare=${ids.join(',')}&time=10:08:30&date=2026-11-26`);
    for (const t = Date.now(); ;) {
      await collect();
      if (await page.evaluate(`(() => { const c = document.querySelector('.cmp'), r = c && c.report && c.report(); return !!r && r.seats.filter((s) => s.ready).length === ${ids.length}; })()`)) break;
      if (Date.now() - t > 60000) throw new Error(`${ids.join(', ')}: not drawn after 60 seconds`);
      await lib.sleep(60);
    }
    await lib.sleep(1500); await page.frames(4, 200);
    const buf = await page.screenshot(), img = lib.readPng(buf);
    if (dir) writeFileSync(`${dir}/${width}-${ids.map((i) => i.split('~')[0]).join('+')}.png`, buf);
    const boxes = await page.evaluate(`[...document.querySelectorAll('.cmp-tile')].map((e) => { const b = e.getBoundingClientRect(), l = e.querySelector('.cmp-label').getBoundingClientRect(); return [b.left, l.bottom, b.right, b.bottom]; })`);
    const lit = boxes.map(([x0, y0, x1, y1]) => { let n = 0; for (let y = Math.ceil(y0 * 2); y < Math.floor(y1 * 2); y++) for (let x = Math.ceil(x0 * 2); x < Math.floor(x1 * 2); x++) { const i = (y * img.width + x) * img.channels; if (Math.max(img.px[i], img.px[i + 1], img.px[i + 2]) > LIT) n++; } return n; });
    return { lit, empty: page.messages.filter((m) => /no image data/.test(m.text)).length };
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
  for (const r of runs) {
    r.ids.forEach((id, i) => { const whole = first[`${r.width} ${id}`]; if (i && whole && r.lit[i] < LEAST * whole) r.bad.push(`${id.split('~')[0]} has ${Math.round(100 * r.lit[i] / whole)}% of its light`); });
    console.log(r.bad.length ? `FAIL ${r.say}: ${r.bad.join('; ')}` : `ok   ${r.say}`);
    reasons.push(...r.bad);
  }
  return reasons.length ? 1 : 0;
});
