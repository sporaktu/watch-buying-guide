#!/usr/bin/env node
// Writes a version into the site, for the service worker: node tools/stamp.mjs <version> [site folder]
//
// The deploy runs it with the commit it is deploying (see .github/workflows/pages.yml), on the copy it uploads; the
// repository keeps 'dev' in both places. It sets `const VERSION` in sw.js, which names the worker's cache and makes
// the browser install the new worker, and <meta name="version"> in index.html, which tells the worker which version a
// page is. Each must be there exactly once.
//
// It also adds ?v=<version> to the address of every script and style sheet index.html loads, and to every import in
// js/ and of the 3D watches (watch3d/, all of it: a file asked for at two addresses would be loaded twice), so each deploy's files have addresses of their own. Without that, a browser can pair a new index.html with an
// old script it still holds (Chrome reuses one it fetched for the page before without asking the worker or the
// server). Pages ignores the ?v=.
import { readFileSync, writeFileSync, readdirSync, existsSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [version, folder] = process.argv.slice(2);
if (!version || !/^[A-Za-z0-9._-]{1,64}$/.test(version)) {
  console.error('usage: node tools/stamp.mjs <version> [site folder]   (letters, digits, . _ -)');
  process.exit(2);
}
const SITE = folder ? path.resolve(folder) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
// Stamped once, on a fresh copy: a second run would leave the first version's ?v= on every address.
if (/\.(?:js|css)\?v=/.test(readFileSync(path.join(SITE, 'index.html'), 'utf8'))) {
  console.error(`${SITE} is already stamped; stamp a fresh copy`);
  process.exit(1);
}

function stamp(file, pattern, text) {
  const p = path.join(SITE, file), s = readFileSync(p, 'utf8');
  const found = s.match(new RegExp(pattern.source, 'g')) || [];
  if (found.length !== 1) {
    console.error(`${file}: expected one ${pattern}, found ${found.length}`);
    process.exit(1);
  }
  writeFileSync(p, s.replace(pattern, text));
  console.log(`${file}: ${text}`);
}

stamp('sw.js', /const VERSION = '[^']*';/, `const VERSION = '${version}';`);
stamp('index.html', /<meta name="version" content="[^"]*">/, `<meta name="version" content="${version}">`);

// ---- ?v= on the page's scripts and style sheets, and on the imports between the modules in js/.
const tag = (url) => `${url}?v=${encodeURIComponent(version)}`;
const html = path.join(SITE, 'index.html');
let page = readFileSync(html, 'utf8'), n = 0;
const tagged = new Set();
page = page.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^":?#]+\.(?:js|css))"/g, (m, pre, url) => (n++, tagged.add(url), `${pre}${tag(url)}"`));
writeFileSync(html, page);

// Stamp the same version meta tag and ?v= query onto every static share page (map/, benchmarks/, watch/*/, brand/*/).
const sharePages = ['map', 'benchmarks'].map((d) => path.join(SITE, d, 'index.html')).filter((f) => existsSync(f));
for (const sub of ['watch', 'brand']) {
  const dir = path.join(SITE, sub);
  if (!existsSync(dir)) continue;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name, 'index.html');
    if (e.isDirectory() && existsSync(f)) sharePages.push(f);
  }
}
for (const f of sharePages) {
  let s = readFileSync(f, 'utf8');
  s = s.replace(/<meta name="version" content="[^"]*">/, `<meta name="version" content="${version}">`);
  s = s.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^":?#]+\.(?:js|css))"/g, (m, pre, url) => `${pre}${tag(url)}"`);
  writeFileSync(f, s);
}

let m = 0;
for (const e of readdirSync(path.join(SITE, 'js'), { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !e.name.endsWith('.js')) continue;
  const p = path.join(e.parentPath, e.name), s = readFileSync(p, 'utf8');
  tagged.add(path.relative(SITE, p).split(path.sep).join('/'));
  const t = s.replace(/(\b(?:from|import)\s*\(?\s*)(['"])(\.\.?\/[^'"?]+\.js)\2/g, (x, pre, q, url) => (m++, `${pre}${q}${tag(url)}${q}`));
  if (t !== s) writeFileSync(p, t);
}
// The 3D watches: the imports between their files, also those with a watch's id in them, compare.css, and the three
// ways in from the page. Browsers with no worker (many in-app ones) could else pair two deploys' files for ten minutes.
let w = 0;
const inside = (s) => s
  .replace(/(\b(?:from|import)\s*\(?\s*)(['"`])(\.\.?\/[^'"`?]+\.js)\2/g, (x, pre, q, url) => (w++, `${pre}${q}${tag(url)}${q}`))
  .replace(/(new URL\(')(\.\.?\/[^'?]+\.css)'/g, (x, pre, url) => (w++, `${pre}${tag(url)}'`));
if (lstatSync(path.join(SITE, 'watch3d')).isSymbolicLink()) { console.error('watch3d/ is a link: stamp a copy, not the source'); process.exit(1); }
for (const e of readdirSync(path.join(SITE, 'watch3d'), { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !e.name.endsWith('.js')) continue;
  const p = path.join(e.parentPath, e.name), s = readFileSync(p, 'utf8'), t = inside(s);
  if (t !== s) writeFileSync(p, t);
}
let ways = 0;
for (const f of ['watch3d.js', 'dials.js', 'js/benchmarks.js']) {
  const p = path.join(SITE, f), s = readFileSync(p, 'utf8');
  const t = s.replace(/(\bimport\(\w+ \+ ')(watch3d\/[^'?]+\.js)'/g, (x, pre, url) => (ways++, `${pre}${tag(url)}'`));
  if (t !== s) writeFileSync(p, t);
}
// One way in left without its version would load three.js twice: say so rather than deploy it.
const left = ['watch3d.js', 'dials.js', 'js/benchmarks.js'].filter((f) => /\bimport\([^)]*watch3d\/[^?)]*\.js['"`]/.test(readFileSync(path.join(SITE, f), 'utf8')));
if (!ways || left.length) { console.error(`the 3D watches' imports: ${ways} ways in stamped, not in ${left.join(', ') || 'any file'}`); process.exit(1); }
console.log(`watch3d/: ?v= on ${w} imports, and on ${ways} ways in from the page`);
// The worker fetches the shell at the same addresses, so what the page has just loaded is only checked, not sent again.
const list = path.join(SITE, 'data', 'shell.json');
const shell = JSON.parse(readFileSync(list, 'utf8'));
shell.shell = shell.shell.map((f) => (tagged.has(f) ? tag(f) : f));
writeFileSync(list, JSON.stringify(shell, null, 1) + '\n');
console.log(`index.html: ?v= on ${n} scripts and style sheets; ${sharePages.length} share pages stamped; js/: ?v= on ${m} imports; data/shell.json: ?v= on ${shell.shell.filter((f) => f.includes('?v=')).length} files`);
