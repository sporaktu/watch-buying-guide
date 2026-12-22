#!/usr/bin/env node
// The model benchmark's tool: the same brief, the same reference photos and the same cameras for every model.
// docs/watch3d-benchmark.md says how a run goes; each benchmark's fixed parts are in benchmarks/<name>/.
//
//   node tools/benchmark.mjs brief op41 --model 'Claude Opus 5.6' --slug opus56 --branch <branch> --port 8801 --pictures <folder>
//       writes <folder>/brief.md, the frozen brief with its five blanks filled, ready for Orca's --spec-file
//   node tools/benchmark.mjs refs op41 <folder>
//       puts the reference photos in <folder>, from the local copy (BENCH_REFS, default ~/Pictures/watch3d/benchmark/<name>/ref)
//       or their addresses, and fails if one is not the picture that was frozen
//   node tools/benchmark.mjs shots op41 <site-url> <watch-id> <out-folder> [refs-folder]
//       photographs a build from the fixed cameras (1200 by 900, 10:08:30), writes measures.json (load time, triangles,
//       draw calls, warnings, renderer) and, given the photos, pairs/<view>.jpg: the photo beside the build
//   node tools/benchmark.mjs freeze op41 v2 2027-01-31
//       records a new version after a change to the brief, the photos, the cameras or the playbook
//
// checkFrozen() is what tools/data.mjs runs: it names every frozen file that changed without a new version.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const home = (name, ...rest) => path.join(REPO, 'benchmarks', name, ...rest);
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const FROZEN = (name) => [`benchmarks/${name}/brief.md`, `benchmarks/${name}/set.json`, 'docs/watch3d-playbook.md'];

/** The latest frozen version of a benchmark, and what is wrong with it (an empty list when nothing is). */
export function checkFrozen(name) {
  if (!existsSync(home(name, 'version.json'))) return { version: null, problems: [`benchmarks/${name}/version.json is missing`] };
  const now = json(home(name, 'version.json')).versions[0];
  const problems = FROZEN(name).filter((f) => now.files[f] !== sha(readFileSync(path.join(REPO, f))))
    .map((f) => `${f} changed since ${name} ${now.version} was frozen: runs are only compared within a version, so record a new one (node tools/benchmark.mjs freeze ${name} <version> <date>, then "version" in site/data/benchmarks.json)`);
  return { version: now.version, problems };
}

class Usage extends Error {}
const need = (v, what) => { if (!v) throw new Usage(`${what} is missing; the forms are at the top of tools/benchmark.mjs`); return v; };

function brief(name, args) {
  const o = {};
  for (let i = 0; i < args.length; i += 2) o[args[i].replace(/^--/, '')] = args[i + 1];
  for (const k of ['model', 'slug', 'branch', 'port', 'pictures']) need(o[k], '--' + k);
  if (!/^[a-z0-9]+$/.test(o.slug)) throw new Usage('--slug is lower-case letters and digits, such as opus56');
  if (/['<>{}]/.test(o.model)) throw new Usage('--model is a plain name, such as Claude Opus 5.6');
  const { problems } = checkFrozen(name);
  if (problems.length) throw new Error(problems.join('\n'));
  const dir = path.resolve(o.pictures);
  const blanks = {
    MODEL: o.model, SLUG: o.slug, BRANCH: o.branch, PORT: o.port, PICTURES: dir,
    REFERENCES: json(home(name, 'set.json')).references.map((r) => `| \`${r.file}\` | ${r.shows} |`).join('\n'),
  };
  const text = readFileSync(home(name, 'brief.md'), 'utf8').replace(/\{\{([A-Z]+)\}\}/g, (m, k) => need(blanks[k], m));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'brief.md'), text);
  console.log(path.join(dir, 'brief.md'));
}

async function refs(name, folder) {
  const out = path.resolve(need(folder, 'the folder')), local = process.env.BENCH_REFS || path.join(os.homedir(), 'Pictures', 'watch3d', 'benchmark', name, 'ref');
  mkdirSync(out, { recursive: true });
  const bad = [];
  for (const r of json(home(name, 'set.json')).references) {
    const to = path.join(out, r.file), from = path.join(local, r.file);
    const good = (f) => existsSync(f) && sha(readFileSync(f)) === r.sha256;
    if (good(to)) { console.log(`${r.file}: already there`); continue; }
    if (good(from)) { copyFileSync(from, to); console.log(`${r.file}: from ${local}`); continue; }
    try {
      const res = await fetch(r.url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/png,image/jpeg' }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`answered ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (sha(buf) !== r.sha256) throw new Error('is not the picture that was frozen');
      writeFileSync(to, buf); console.log(`${r.file}: downloaded`);
    } catch (e) { bad.push(`${r.file}: ${r.url} ${e.message}`); }
  }
  if (bad.length) throw new Error(bad.join('\n') + '\nCopy these from an earlier run\'s ref folder. Do not swap in another picture: that is a new version.');
}

// Each view's photo (or photos) beside the build, on a light ground.
const PAIRS = `
import sys, json, os
from PIL import Image, ImageDraw
out, ref, views = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
os.makedirs(os.path.join(out, 'pairs'), exist_ok=True)
for v in views:
    ims = []
    for what, f in [('photo: ', os.path.join(ref, r)) for r in v['references']] + [('build: ', os.path.join(out, v['name'] + '.png'))]:
        im = Image.open(f).convert('RGBA'); g = Image.new('RGBA', im.size, (231, 231, 226, 255)); g.alpha_composite(im); im = g.convert('RGB')
        if what == 'build: ' and v.get('turn'): im = im.rotate(-v['turn'], expand=True)   # clockwise, to lie as its photo does
        im.thumbnail((1200, 900)); ims.append((what + os.path.basename(f), im))
    s = Image.new('RGB', (sum(i.width for _, i in ims) + 12 * (len(ims) - 1), 930), 'white'); d = ImageDraw.Draw(s); x = 0
    for n, i in ims:
        d.text((x + 6, 8), n, fill='black'); s.paste(i, (x, 30)); x += i.width + 12
    s.save(os.path.join(out, 'pairs', v['name'] + '.jpg'), quality=92)
`;

async function shots(name, url, id, folder, refFolder) {
  need(url, 'the site address'); need(id, 'the watch id'); need(folder, 'the out folder');
  const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
  const set = json(home(name, 'set.json')), out = path.resolve(folder), base = url.replace(/[^/]*$/, '');
  mkdirSync(out, { recursive: true });
  const m = await lib.withPage({ width: 1200, height: 900 }, async (page) => {
    // As a reader opens it, for the load time and the counts of the opening view; but in the studio's light (classic), here
    // and below, which every run was judged in, not the display case.
    await page.goto(`${base}?dial=${id}&full=1&light=classic&time=10:08:30&date=2026-11-26`);
    const state = await page.waitForWatch();
    if (!state.ready) throw new Error(`the watch never showed: ${state.why}`);
    const opened = JSON.parse(await page.evaluate(`document.querySelector('[data-watch3d-report]').dataset.watch3dReport`));
    const reasons = await lib.verdict(page, state);
    // Then alone, filling the window, from each fixed camera.
    await page.goto(base + '?gl=0');
    const shown = await page.evaluate(`(async () => {
      document.body.innerHTML = '<div id="bench" style="position:fixed;inset:0;background:#e7e7e2"></div>';
      const st = document.createElement('style'); st.textContent = '#bench button, #bench select { display: none !important }'; document.head.append(st);
      const { mount } = await import(${JSON.stringify(base)} + 'watch3d/kit/stage.js');
      window.bench = await mount(document.getElementById('bench'), { watch: ${JSON.stringify(id)}, light: 'classic', time: '10:08:30', date: '2026-11-26', fullscreen: false, shadowSize: 4096 });
      window.bench.stop();
      return window.bench.about.id;
    })()`);
    if (shown !== id) throw new Error(`asked for ${id}, the stage shows ${shown}`);
    for (const v of set.views) {
      const ok = await page.evaluate(`(async () => {
        window.bench.setNight(${!!v.night}, true);
        const ok = window.bench.setCamera(${JSON.stringify(v.cam)}, true);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150))));
        return ok;
      })()`);
      if (ok === false) throw new Error(`the stage refused the camera of "${v.name}" (${v.cam})`);
      writeFileSync(path.join(out, v.name + '.png'), await page.screenshot());
      console.log(`${v.name}.png`);
    }
    return { watch: id, version: checkFrozen(name).version, loadSeconds: Math.round(state.waited / 100) / 10, triangles: opened.triangles, drawCalls: opened.drawCalls ?? opened.calls, warnings: (opened.warnings || []).length, problems: reasons, renderer: await page.evaluate(`(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); })()`) };
  });
  writeFileSync(path.join(out, 'measures.json'), JSON.stringify(m, null, 1) + '\n');
  console.log(m);
  if (refFolder) { execFileSync('python3', ['-I', '-c', PAIRS, out, path.resolve(refFolder), JSON.stringify(set.views)], { stdio: 'inherit' }); console.log(`pairs in ${path.join(out, 'pairs')}`); }
}

function freeze(name, version, date) {
  if (!/^v\d+$/.test(version || '') || !/^\d{4}-\d\d-\d\d$/.test(date || '')) throw new Usage('freeze takes a version (v2) and a date (2027-01-31)');
  const file = home(name, 'version.json'), all = existsSync(file) ? json(file) : { versions: [] };
  if (all.versions.some((v) => v.version === version)) throw new Usage(`${version} is already frozen; a change needs the next number`);
  all.versions.unshift({ version, date, files: Object.fromEntries(FROZEN(name).map((f) => [f, sha(readFileSync(path.join(REPO, f)))])) });
  writeFileSync(file, JSON.stringify(all, null, 1) + '\n');
  console.log(`${name} ${version} frozen; set "version" for ${name} in site/data/benchmarks.json, then node tools/data.mjs`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [what, name, ...rest] = process.argv.slice(2), jobs = { brief: () => brief(name, rest), refs: () => refs(name, rest[0]), shots: () => shots(name, ...rest), freeze: () => freeze(name, ...rest) };
  try {
    if (!jobs[what] || !name || !existsSync(home(name, 'set.json'))) throw new Usage('usage: node tools/benchmark.mjs brief|refs|shots|freeze <benchmark> ...; the forms are at the top of the file');
    await jobs[what]();
  } catch (e) { console.error(e.message); process.exit(e instanceof Usage ? 2 : 1); }
}
