#!/usr/bin/env node
// Which files of site/watch3d/ are published under their own address. tools/build.mjs bundles the rest into shared chunks, so a file that
// kit/load.js is asked for by its address (a watch's parts, the wrist) has to be in this list, or the published site answers 404 for it
// though everything works in site/ itself.
//
//   node tools/watch3d-entries.mjs      fails when the site's code asks for a file that is not in the list. Plain node, no packages: one of the pull request's checks
//
// The list and the check are two rules on purpose: entriesOf() goes by what the files are called, askedFor() by what the code asks for.
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const posix = (p) => p.split(path.sep).join('/');
const scripts = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.js')).map((e) => path.join(e.parentPath, e.name)).sort();

// The modules that a watch's or a family's own files name for a worker: moduleAt('./x.js', import.meta.url).
export const OWN_MODULE = /moduleAt\(\s*(['"])\.\/([^'"]+)\.js\1\s*,\s*import\.meta\.url\s*\)/g;
const KIT = ['load', 'stage', 'compare', 'sharp', 'apart-page', 'baked', 'wrist', 'wrist-shirt', 'wrist-woman', 'wrist-latte', 'wrist-ahead', 'brush-maps', 'kept-worker', 'work-worker'];

/** { 'kit/stage': the file, ... }: the address under watch3d/ without its .js, as esbuild wants it. */
export function entriesOf(site) {
  const root = path.join(site, 'watch3d'), list = { flat: path.join(root, 'flat.js') };
  const add = (file) => { list[posix(path.relative(root, file)).slice(0, -3)] = file; };
  for (const name of KIT) add(path.join(root, 'kit', `${name}.js`));
  for (const top of ['watches', 'families']) for (const file of scripts(path.join(root, top))) {
    for (const [, , name] of readFileSync(file, 'utf8').matchAll(OWN_MODULE)) add(path.join(path.dirname(file), `${name}.js`));
    // The parts of a watch that can be taken apart, its own or its family's: brought by kit/load.js's join(), only when they are asked for.
    if (path.basename(file) === 'apart.js') add(file);
  }
  for (const file of scripts(path.join(root, 'kit'))) if (/^wrist-drape-.+\.js$/.test(path.basename(file))) add(file);      // named by a template string in wrist-shirt.js
  for (const id of readdirSync(path.join(root, 'watches')).sort()) add(path.join(root, 'watches', id, 'index.js'));
  return list;
}

/** The files the site's code asks kit/load.js for: [{ name: 'families/datejust/apart', by: 'site/watch3d/families/datejust/build.js:101' }]. Their paths are written from
 *  kit/, as plain strings that no import, worker or import.meta.url takes. */
export function askedFor(site) {
  const root = path.join(site, 'watch3d'), kit = path.join(root, 'kit'), found = [];
  const files = [path.join(site, 'watch3d.js'), path.join(site, 'dials.js'), ...scripts(path.join(site, 'js')), ...scripts(root).filter((f) => !f.startsWith(path.join(root, 'vendor')))];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/(['"])(\.\.?\/[^'"\n]+\.js)\1(\s*,\s*import\.meta\.url)?/g)) {
      const before = text.slice(Math.max(0, m.index - 40), m.index), line = text.slice(text.lastIndexOf('\n', m.index) + 1, m.index);
      if (m[3] || /(?:\bfrom|\bimport)\s*\(?\s*$/.test(before) || /^\s*(?:\/\/|\*|\/\*)|\s\/\/\s/.test(line)) continue;
      found.push({ name: posix(path.relative(root, path.resolve(kit, m[2]))).slice(0, -3), by: `${posix(path.relative(path.dirname(site), file))}:${text.slice(0, m.index).split('\n').length}` });
    }
  }
  return found;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {      // real paths: by way of a link it would else pass without looking
  const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../site'), list = entriesOf(site), asked = askedFor(site), lost = asked.filter(({ name }) => !list[name]);
  for (const { name, by } of lost) console.error(`watch3d/${name}.js is asked for in ${by} and is not published: tools/watch3d-entries.mjs, entriesOf()`);
  if (!asked.some(({ name }) => /^watches\/.+\/apart$/.test(name)) || !asked.some(({ name }) => name === 'kit/wrist')) { console.error('the files asked for were not found in the code: askedFor() no longer fits it'); process.exit(1); }
  console.log(`published files: ${lost.length ? `${lost.length} missing` : 'good'} (${Object.keys(list).length} in the list, ${new Set(asked.map((a) => a.name)).size} asked for by name)`);
  process.exit(lost.length ? 1 : 0);
}
