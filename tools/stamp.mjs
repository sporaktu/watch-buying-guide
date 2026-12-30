#!/usr/bin/env node
// Writes a version into the site, for the service worker: node tools/stamp.mjs <version> [site folder]
//
// Stamps an unbundled copy of site/ with a deploy version (production deploys bundle and stamp dist/ via tools/build.mjs,
// run from .circleci/config.yml; local checks such as tools/app-check.mjs still stamp copies of site/ with this script).
// The repository keeps 'dev' in both places. It sets `const VERSION` in sw.js, which names the worker's cache and makes
// the browser install the new worker, and <meta name="version"> in every page, which tells the worker which version a
// page is. Each must be there exactly once.
//
// It also adds ?v=<version> to the address of every script and style sheet a page loads, and to every import in
// js/ and of the 3D watches (watch3d/, all of it: a file asked for at two addresses would be loaded twice), so each deploy's files have addresses of their own. Without that, a browser can pair a new index.html with an
// old script it still holds (Chrome reuses one it fetched for the page before without asking the worker or the
// server). Static hosts ignore the ?v=.
import { readFileSync, writeFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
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

function stamp(file, pattern, text, quiet) {
  const p = path.join(SITE, file), s = readFileSync(p, 'utf8');
  const found = s.match(new RegExp(pattern.source, 'g')) || [];
  if (found.length !== 1) {
    console.error(`${file}: expected one ${pattern}, found ${found.length}`);
    process.exit(1);
  }
  writeFileSync(p, s.replace(pattern, text));
  if (!quiet) console.log(`${file}: ${text}`);
}

stamp('sw.js', /const VERSION = '[^']*';/, `const VERSION = '${version}';`);

// ---- The version in every page, ?v= on its scripts and style sheets, and on the imports between the modules in js/.
const tag = (url) => `${url}?v=${encodeURIComponent(version)}`;
const tagged = new Set();
// Every page of the site: the ones written by hand and the ones tools/embeds.mjs makes. All of them, so that none is left
// saying 'dev', which the worker would take for a page of another version.
const pages = readdirSync(SITE, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name === 'index.html').map((e) => path.relative(SITE, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
  .filter((f) => !f.startsWith('watch3d/') && !f.startsWith('img/'));
let n = 0;
for (const f of pages) {
  stamp(f, /<meta name="version" content="[^"]*">/, `<meta name="version" content="${version}">`, true);
  const p = path.join(SITE, f), s = readFileSync(p, 'utf8');
  writeFileSync(p, s.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^":?#]+\.(?:js|css))"/g, (m, pre, url) => (n++, tagged.add(path.posix.join(path.posix.dirname(f), url)), `${pre}${tag(url)}"`)));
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
const plain = new Map();
const inside = (s) => s
  .replace(/(\b(?:from|import)\s*\(?\s*)(['"`])(\.\.?\/[^'"`?]+\.js)\2/g, (x, pre, q, url) => (w++, `${pre}${q}${tag(url)}${q}`))
  .replace(/(new URL\(')(\.\.?\/[^'?]+\.css)'/g, (x, pre, url) => (w++, `${pre}${tag(url)}'`));
if (lstatSync(path.join(SITE, 'watch3d')).isSymbolicLink()) { console.error('watch3d/ is a link: stamp a copy, not the source'); process.exit(1); }
for (const e of readdirSync(path.join(SITE, 'watch3d'), { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !e.name.endsWith('.js')) continue;
  const p = path.join(e.parentPath, e.name), s = readFileSync(p, 'utf8'), t = inside(s);
  plain.set(p, s);
  // kit/load.js reads these addresses out of the text, comments and all, and will not show a watch until each has arrived.
  for (const [, , url] of s.matchAll(/\b(?:from|import)\s*\(?\s*(['"])(\.\.?\/[^'"]+\.js)\1/g)) {
    if (!existsSync(path.join(e.parentPath, url))) { console.error(`${path.relative(SITE, p)} names ${url}, which is not there`); process.exit(1); }
  }
  writeFileSync(p, `${t}\n//v=${version}\n`);   // its last line says which deploy it is of, for kit/load.js to check
}
// The garage page's own modules, which share files with the watches: the same addresses, so that none is loaded twice.
for (const e of existsSync(path.join(SITE, 'garage')) ? readdirSync(path.join(SITE, 'garage'), { recursive: true, withFileTypes: true }) : []) {
  if (!e.isFile() || !e.name.endsWith('.js')) continue;
  const p = path.join(e.parentPath, e.name); writeFileSync(p, inside(readFileSync(p, 'utf8')));
}
// Each watch's print, for the pictures kept between visits (watch3d/kit/kept.js): a hash of every file it is built from, taken from
// `plain`, their text before this script touched it, so that it stays the same from deploy to deploy until one of them changes.
const type = createHash('sha256');
for (const f of readdirSync(path.join(SITE, 'fonts')).sort()) if (/\.(?:woff2?|ttf|otf)$/.test(f)) type.update(f).update(readFileSync(path.join(SITE, 'fonts', f)));
const letters = type.digest('hex'), prints = {};
for (const id of readdirSync(path.join(SITE, 'watch3d', 'watches')).sort()) {
  const files = new Set(), add = (f) => {
    if (files.has(f) || !plain.has(f)) return;
    files.add(f);
    for (const [, , url] of plain.get(f).matchAll(/\b(?:from|import)\s*\(?\s*(['"`])(\.\.?\/[^'"`]+\.js)\1/g)) add(path.join(path.dirname(f), url));
  };
  add(path.join(SITE, 'watch3d', 'watches', id, 'index.js'));
  if (!files.size) continue;
  const h = createHash('sha256').update(letters);
  for (const f of [...files].sort()) h.update(path.relative(SITE, f)).update('\0').update(plain.get(f)).update('\0');
  prints[id] = h.digest('hex').slice(0, 16);
}
stamp('watch3d/kit/kept.js', /const PRINTS = \{\};/, `const PRINTS = ${JSON.stringify(prints)};`, true);
console.log(`watch3d/kit/kept.js: the prints of ${Object.keys(prints).length} watches`);
let ways = 0;
for (const f of ['watch3d.js', 'dials.js', 'js/benchmarks.js']) {
  const p = path.join(SITE, f), s = readFileSync(p, 'utf8');
  const t = s.replace(/(\bimport\(\w+ \+ ')(watch3d\/[^'?]+\.js)'/g, (x, pre, url) => (ways++, `${pre}${tag(url)}'`))
    .replace(/(\bimport\(')(\.\/js\/[^'?]+\.js)'/g, (x, pre, url) => `${pre}${tag(url)}'`);   // the page's own parts, as js/ and the preloads name them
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
// What is in each file of the 3D watch apart from the version, as a hash, for sw.js: a file whose hash is the same in the next deploy
// is not downloaded again. Last, when nothing more is written into them.
const files = {};
for (const e of readdirSync(path.join(SITE, 'watch3d'), { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !/\.(?:js|css|webp)$/.test(e.name)) continue;
  const p = path.join(e.parentPath, e.name), b = readFileSync(p);
  files[path.relative(SITE, p).split(path.sep).join('/')] = createHash('sha256').update(/\.webp$/.test(p) ? b : b.toString('utf8').replaceAll(version, '')).digest('hex').slice(0, 12);
}
writeFileSync(path.join(SITE, 'watch3d', 'files.json'), JSON.stringify({ version, files: Object.fromEntries(Object.entries(files).sort()) }));
console.log(`watch3d/files.json: ${Object.keys(files).length} files`);
console.log(`${pages.length} pages stamped, ?v= on their ${n} scripts and style sheets; js/: ?v= on ${m} imports; data/shell.json: ?v= on ${shell.shell.filter((f) => f.includes('?v=')).length} files`);
