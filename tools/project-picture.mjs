// The picture on a project's card on the Side projects page (site/data/projects.json), taken of the project's own page.
//
//   watch3d-render 120 node tools/project-picture.mjs [picture]        e.g. project-bronco-raptor; without a name, every one
//
// Writes site/img/<picture>.webp, 1600 x 1000, and <picture>-800w.webp for small screens. Each project that has a picture to take
// has an entry in SHOTS: its page's address, how to know that it is ready, and what to draw before each frame. The browser is
// tools/watch3d-browser.mjs's, and the picture counts once three frames in a row agree. Run node tools/data.mjs and
// node tools/embeds.mjs after it: the page's share card has the first project's picture in it.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { withPage, run, sleep, steadyShot, UsageError } from './watch3d-browser.mjs';

const ROOT = path.join(import.meta.dirname, '..'), W = 1600, H = 1000, PORT = Number(process.env.PORT || 8941);
const SHOTS = {
  // The truck as its page opens: the first color, the white studio, from the front at three quarters. Only the canvas is in the picture.
  'project-bronco-raptor': {
    page: 'garage/?still', ready: 'window.__garage && window.__garage.ready', failed: 'window.__garage && window.__garage.errors.join("; ")',
    before: `(() => { const s = document.createElement('style'); s.textContent = 'main>:not(#stage){display:none!important}.garage3d{transition:none!important}'; document.head.append(s); window.__garage.setView({ az: 38, el: 7, dist: 8300, x: 1210, y: 620, z: 0 }); return true; })()`,
    draw: `(() => { window.__garage.draw(); window.__garage.three.renderer.getContext().finish(); return true; })()`,
  },
};

run(async () => {
  const { projects } = JSON.parse(readFileSync(path.join(ROOT, 'site', 'data', 'projects.json'), 'utf8')), only = process.argv[2];
  const list = projects.filter((p) => (only ? p.picture === only : SHOTS[p.picture]));
  if (!list.length || !list.every((p) => SHOTS[p.picture])) throw new UsageError(`usage: node tools/project-picture.mjs [${Object.keys(SHOTS).join(' | ')}]`);
  const server = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs'), path.join(ROOT, 'site'), String(PORT)], { stdio: 'ignore' });
  try {
    await sleep(500);
    for (const p of list) await withPage({ width: W, height: H, scale: 1 }, async (page) => {
      const s = SHOTS[p.picture];
      await page.goto(`http://127.0.0.1:${PORT}/${s.page}`);
      for (const end = Date.now() + 60000; !(await page.evaluate(`!!(${s.ready})`)); await sleep(200)) {
        const why = await page.evaluate(s.failed);
        if (why || Date.now() > end) throw new Error(`${p.picture}: its page never drew${why ? `: ${why}` : ''}`);
      }
      await page.evaluate(s.before);
      const png = await steadyShot(page, () => page.evaluate(s.draw), { label: `${p.picture}` });
      const tmp = path.join(os.tmpdir(), `project-${process.pid}.png`), out = path.join(ROOT, 'site', 'img', p.picture);
      writeFileSync(tmp, png);
      try {
        execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; im = Image.open(sys.argv[1]).convert("RGB"); im.save(sys.argv[2] + ".webp", "WEBP", quality=86, method=6); im.resize((800, 500), Image.LANCZOS).save(sys.argv[2] + "-800w.webp", "WEBP", quality=84, method=6)', tmp, out]);
      } finally { rmSync(tmp, { force: true }); }
      for (const m of page.messages) console.log(`  console ${m.kind}: ${m.text}`);
      console.log(`wrote site/img/${p.picture}.webp and ${p.picture}-800w.webp`);
    });
  } finally { server.kill(); }
});
