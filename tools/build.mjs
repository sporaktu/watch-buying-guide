#!/usr/bin/env node
// Builds site/ into a deployable dist/ folder for Cloudflare Workers Static Assets:
// bundles, minifies and mangles scripts and styles with esbuild, puts content-hashed CSS and classic JS under assets/
// and ES modules under js/ (all immutable), regenerates data/shell.json and watch3d/files.json for the service worker,
// copies cloudflare/_headers into dist/_headers, and strips source maps and markdown build notes.
//
// Usage:
//   node tools/build.mjs [--out dist] [--version dev|auto|<id>]
//
// site/ is never modified. Locally (no CI commit SHA) --version defaults to 'dev', keeping sw.js VERSION = 'dev' and
// unstamped 3D files. On Cloudflare Workers Builds (WORKERS_CI_COMMIT_SHA / CF_PAGES_COMMIT_SHA) or with any explicit
// version id, sw.js, every page, watch3d/kit/kept.js PRINTS, watch3d/files.json, and all watch3d/ imports are stamped
// with a 'b-' prefix (b-<id>) so bundled deploys never share caches or ?v= URLs with unbundled site/ deploys.

import { createHash } from 'node:crypto';
import {
  cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { fetchRates } from './fetch-rates.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let SITE = path.join(ROOT, 'site');
const HEADERS_SRC = path.join(ROOT, 'cloudflare', '_headers');

function resolveAutoVersion() {
  const ciSha = process.env.WORKERS_CI_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || '';
  if (ciSha) return ciSha.slice(0, 40);
  return 'dev';
}

function parseArgs(argv) {
  let outDir = path.join(ROOT, 'dist');
  let siteDir = SITE;
  let version = null;
  let refreshRates = !!(process.env.WORKERS_CI || process.env.WORKERS_CI_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') outDir = path.resolve(argv[++i] || '');
    else if (a === '--site') siteDir = path.resolve(argv[++i] || '');
    else if (a === '--version') version = argv[++i] || '';
    else if (a === '--fetch-rates') refreshRates = true;
    else if (a === '--no-fetch-rates') refreshRates = false;
    else if (a === '--help' || a === '-h') {
      console.log('usage: node tools/build.mjs [--site site] [--out dist] [--version dev|auto|<id>] [--fetch-rates|--no-fetch-rates]');
      process.exit(0);
    } else {
      console.error(`unknown option: ${a}`);
      process.exit(2);
    }
  }
  if (version === null || version === 'auto') version = resolveAutoVersion();
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(version)) {
    console.error(`invalid --version ${JSON.stringify(version)} (letters, digits, . _ -)`);
    process.exit(2);
  }
  // Distinguish bundled deploys from unbundled tools/stamp.mjs deploys of the same commit so the service worker,
  // watch3d/files.json cache, and ?v= HTTP cache never mix hashed and unhashed builds across a host switch or rollback.
  if (version !== 'dev' && !version.startsWith('b-')) {
    version = `b-${version}`;
    if (version.length > 64) {
      console.error(`invalid --version ${JSON.stringify(version)} (exceeds 64 characters with b- prefix)`);
      process.exit(2);
    }
  }
  if (outDir === siteDir || outDir === ROOT) {
    console.error(`refusing to overwrite ${outDir}`);
    process.exit(2);
  }
  SITE = siteDir;
  return { outDir, version, refreshRates };
}

// At the head of every script and style the build writes. A file may be mostly or wholly someone else's code (a shared chunk
// of three.js), so it claims only what is original and points at the notices.
const NOTICE = "/*! Original parts of this file: Copyright 2026-2027 Karegenix Innovations, LLC. All rights reserved. It may consist largely or wholly of third-party code under its own licenses. Notices: https://grayswatchbox.com/legal/third-party-notices.txt Terms: https://grayswatchbox.com/legal/ */";
const sha = (buf, len = 8) => createHash('sha256').update(buf).digest('hex').slice(0, len);
const posix = (p) => p.split(path.sep).join('/');
const tagUrl = (url, version) => `${url}?v=${encodeURIComponent(version)}`;

function walkFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (e.isFile()) out.push(path.join(e.parentPath, e.name));
  }
  return out;
}

/** Validates Cloudflare Workers Static Assets _headers limits and Cache-Control detach hygiene. */
function validateHeaders(text) {
  const lines = text.split(/\r?\n/);
  let rules = 0;
  let currentPath = '';
  let sawDetachCache = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length > 2000) throw new Error(`_headers:${i + 1}: exceeds 2000-character Cloudflare limit`);
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      rules++;
      currentPath = trimmed;
      sawDetachCache = false;
      const splats = (currentPath.match(/\*/g) || []).length;
      if (splats > 1) throw new Error(`_headers:${i + 1}: pattern "${currentPath}" has more than one "*" splat`);
    } else if (/^!\s*Cache-Control$/i.test(trimmed)) {
      sawDetachCache = true;
    } else if (/^Cache-Control:/i.test(trimmed) && currentPath !== '/*' && !sawDetachCache) {
      throw new Error(`_headers:${i + 1}: rule "${currentPath}" sets Cache-Control without "! Cache-Control" detach`);
    }
  }
  if (rules > 100) throw new Error(`_headers: ${rules} rules exceeds Cloudflare's 100-rule limit`);
  return rules;
}

/** Computes each watch's texture-cache fingerprint from site/ sources, matching tools/stamp.mjs. */
function computePrints() {
  const fontHash = createHash('sha256');
  for (const f of readdirSync(path.join(SITE, 'fonts')).sort()) {
    if (/\.(?:woff2?|ttf|otf)$/.test(f)) {
      fontHash.update(f).update(readFileSync(path.join(SITE, 'fonts', f)));
    }
  }
  const letters = fontHash.digest('hex');
  const plain = new Map();
  for (const f of walkFiles(path.join(SITE, 'watch3d'))) {
    if (f.endsWith('.js')) plain.set(f, readFileSync(f, 'utf8'));
  }
  const prints = {};
  for (const id of readdirSync(path.join(SITE, 'watch3d', 'watches')).sort()) {
    const entry = path.join(SITE, 'watch3d', 'watches', id, 'index.js');
    const files = new Set();
    const add = (f) => {
      if (files.has(f) || !plain.has(f)) return;
      files.add(f);
      for (const [, , url] of plain.get(f).matchAll(/\b(?:from|import)\s*\(?\s*(['"`])(\.\.?\/[^'"`]+\.js)\1/g)) {
        add(path.join(path.dirname(f), url));
      }
    };
    add(entry);
    if (!files.size) continue;
    const h = createHash('sha256').update(letters);
    for (const f of [...files].sort()) {
      h.update(posix(path.relative(SITE, f))).update('\0').update(plain.get(f)).update('\0');
    }
    prints[id] = h.digest('hex').slice(0, 16);
  }
  return prints;
}

/** Collects all relative static imports reachable from an output file in an esbuild metafile. */
function staticPreloads(metafile, outRelFromDist, baseDirFromDist) {
  const seen = new Set();
  const list = [];
  const visit = (relFromRoot) => {
    if (seen.has(relFromRoot)) return;
    seen.add(relFromRoot);
    const info = metafile.outputs[relFromRoot];
    if (!info) return;
    const rel = posix(path.relative(baseDirFromDist, relFromRoot));
    if (!rel.startsWith('..')) list.push(rel);
    for (const imp of info.imports || []) {
      if (imp.kind === 'import-statement') visit(imp.path);
    }
  };
  visit(outRelFromDist);
  return list;
}

async function main() {
  const { outDir, version, refreshRates } = parseArgs(process.argv.slice(2));
  const stamped = version !== 'dev';
  const t0 = performance.now();

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  mkdirSync(path.join(outDir, 'assets'), { recursive: true });

  // 1. Copy static non-code assets verbatim (omitting markdown notes, source maps, and files we rebuild).
  for (const dir of ['data', 'icons', 'img', 'maplibre', 'og', 'world']) {
    cpSync(path.join(SITE, dir), path.join(outDir, dir), { recursive: true });
  }
  // On deploy builds (Cloudflare Workers Builds or --fetch-rates), refresh dist/data/rates.json from ECB fail-safe.
  if (refreshRates) {
    await fetchRates({
      outPath: path.join(outDir, 'data', 'rates.json'),
      fallbackPath: path.join(SITE, 'data', 'rates.json'),
    });
  }
  mkdirSync(path.join(outDir, 'fonts'), { recursive: true });
  for (const f of readdirSync(path.join(SITE, 'fonts'))) {
    if (!f.endsWith('.css')) cpSync(path.join(SITE, 'fonts', f), path.join(outDir, 'fonts', f));
  }
  mkdirSync(path.join(outDir, 'watch3d', 'stills'), { recursive: true });
  for (const f of readdirSync(path.join(SITE, 'watch3d', 'stills'))) {
    if (f.endsWith('.webp')) cpSync(path.join(SITE, 'watch3d', 'stills', f), path.join(outDir, 'watch3d', 'stills', f));
  }
  cpSync(path.join(SITE, 'watch3d', 'baked'), path.join(outDir, 'watch3d', 'baked'), { recursive: true });
  cpSync(path.join(SITE, 'watch3d', 'scenes'), path.join(outDir, 'watch3d', 'scenes'), { recursive: true });   // the rooms' pictures in the Scene menu (js/room.js)
  mkdirSync(path.join(outDir, 'watch3d', 'vendor'), { recursive: true });
  cpSync(
    path.join(SITE, 'watch3d', 'vendor', 'LICENSE-three.txt'),
    path.join(outDir, 'watch3d', 'vendor', 'LICENSE-three.txt'),
  );
  // The notices owed to others (three.js, MapLibre, the fonts, the map data): the built files drop their headers' context,
  // and the Legal page and the banner on every script and style point here.
  mkdirSync(path.join(outDir, 'legal'), { recursive: true });
  cpSync(path.join(SITE, 'legal', 'third-party-notices.txt'), path.join(outDir, 'legal', 'third-party-notices.txt'));
  for (const f of ['favicon.ico', 'favicon.svg', 'manifest.webmanifest']) {
    cpSync(path.join(SITE, f), path.join(outDir, f));
  }

  // 2. Minify and content-hash all CSS files into dist/assets/ so /assets/* is strictly immutable.
  const cssFiles = [
    'fonts/fonts.css', 'style.css', 'room.css', 'hq.css', 'lab.css', 'benchmarks.css', 'side-projects.css', 'watch3d/compare.css', 'watch3d/apart.css', 'garage/garage.css',
  ];
  const cssMap = {};
  for (const rel of cssFiles) {
    let src = readFileSync(path.join(SITE, rel), 'utf8');
    if (rel === 'fonts/fonts.css') {
      // fonts.css moves from fonts/ to assets/, so point its woff2 urls back at ../fonts/.
      src = src.replace(/url\((['"]?)(Jost-[^)'"]+\.woff2)\1\)/g, 'url($1../fonts/$2$1)');
    }
    const res = await esbuild.transform(src, {
      loader: 'css',
      minify: true,
      charset: 'utf8',
      legalComments: 'eof',
      banner: NOTICE,
      sourcefile: rel,
    });
    const hash = sha(res.code);
    const parsed = path.posix.parse(rel);
    const hashed = `assets/${parsed.name}-${hash}${parsed.ext}`;
    writeFileSync(path.join(outDir, hashed), res.code);
    cssMap[rel] = hashed;
  }

  // 3. Minify, mangle and content-hash standalone classic scripts into dist/assets/.
  async function buildClassic(rel, transformSrc = (s) => s, outName = null) {
    const src = transformSrc(readFileSync(path.join(SITE, rel), 'utf8'));
    const res = await esbuild.transform(src, {
      loader: 'js',
      minify: true,
      charset: 'utf8',
      target: 'es2022',
      legalComments: 'eof',
      banner: NOTICE,
      sourcefile: rel,
    });
    const hash = sha(res.code);
    const parsed = path.posix.parse(rel);
    const hashed = `assets/${outName || parsed.name}-${hash}.js`;
    writeFileSync(path.join(outDir, hashed), res.code);
    return hashed;
  }
  const goHashed = await buildClassic('go.js');
  const watchesHashed = await buildClassic('watches.js');
  const garageBootHashed = await buildClassic('garage/boot.js', undefined, 'garage-boot');

  // 4. Bundle, split, minify, mangle and content-hash site/js/ ES modules into dist/js/ (all immutable).
  const jsOutDir = path.join(outDir, 'js');
  const jsResult = await esbuild.build({
    absWorkingDir: SITE,
    entryPoints: {
      main: path.join(SITE, 'js', 'main.js'),
      benchmarks: path.join(SITE, 'js', 'benchmarks.js'),
      'watch-list': path.join(SITE, 'js', 'watch-list.js'),
      room: path.join(SITE, 'js', 'room.js'),
      'loading-dial': path.join(SITE, 'js', 'loading-dial.js'),
    },
    outdir: jsOutDir,
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    charset: 'utf8',
    target: 'es2022',
    sourcemap: false,
    legalComments: 'eof',
    banner: { js: NOTICE },
    metafile: true,
    entryNames: '[name]-[hash]',
    chunkNames: 'c/[name]-[hash]',
    plugins: [{
      name: 'rewrite-js-refs',
      setup(build) {
        // card3d.js injects a classic <script> for watches.js; point it at the hashed file in assets/.
        build.onLoad({ filter: /[/\\]js[/\\]card3d\.js$/ }, (args) => {
          let s = readFileSync(args.path, 'utf8');
          s = s.replace('${SITE_BASE}watches.js${V}', `\${SITE_BASE}${watchesHashed}`);
          return { contents: s, loader: 'js' };
        });
        // benchmarks.js imports watch3d/kit/load.js dynamically; stamp ?v= when deploying.
        build.onLoad({ filter: /[/\\]js[/\\]benchmarks\.js$/ }, (args) => {
          let s = readFileSync(args.path, 'utf8');
          if (stamped) {
            s = s.replace("'watch3d/kit/load.js'", `'${tagUrl('watch3d/kit/load.js', version)}'`);
          }
          return { contents: s, loader: 'js' };
        });
      },
    }],
  });

  // Resolve exact hashed paths of each js/ entry point from esbuild's metafile.
  const jsEntry = {};
  const distRelFromSite = posix(path.relative(SITE, outDir));
  for (const [outKey, info] of Object.entries(jsResult.metafile.outputs)) {
    if (!info.entryPoint) continue;
    const ep = posix(path.relative(SITE, path.resolve(SITE, info.entryPoint)));
    const rel = posix(path.relative(outDir, path.resolve(SITE, outKey)));
    jsEntry[ep] = { rel, outKey };
  }
  const watchListRel = jsEntry['js/watch-list.js'].rel;
  const roomRel = jsEntry['js/room.js'].rel;
  const loadingDialRel = jsEntry['js/loading-dial.js'].rel;
  const mainRel = jsEntry['js/main.js'].rel;
  const benchmarksRel = jsEntry['js/benchmarks.js'].rel;

  // 5. Bundle, minify, mangle and content-hash the home/watch classic scripts into dist/assets/viewer-<hash>.js.
  // Execution order matches site/index.html: dial3d.js, stills/data.js, stills/still.js, dials.js, watch3d.js
  // (assets/watches-<hash>.js is loaded right before it so window.WBMWatches is already set).
  // Dynamic import() in a classic script resolves relative to the script URL (assets/), so ./js/ becomes ../js/.
  const viewerParts = [
    'dial3d.js',
    'watch3d/stills/data.js',
    'watch3d/stills/still.js',
    'dials.js',
    'watch3d.js',
  ].map((rel) => {
    let s = readFileSync(path.join(SITE, rel), 'utf8');
    if (rel === 'watch3d.js') {
      s = s
        .replaceAll('./js/watch-list.js', `../${watchListRel}`)
        .replaceAll('./js/room.js', `../${roomRel}`)
        .replaceAll('./js/loading-dial.js', `../${loadingDialRel}`)
        .replaceAll('link[href*="room.css"]', `link[href*="${cssMap['room.css']}"]`);
      if (stamped) {
        s = s.replace("'watch3d/kit/load.js'", `'${tagUrl('watch3d/kit/load.js', version)}'`);
      }
    }
    if (rel === 'dials.js') {
      s = s.replaceAll('./js/watch-list.js', `../${watchListRel}`);
      if (stamped) {
        s = s.replace("'watch3d/kit/load.js'", `'${tagUrl('watch3d/kit/load.js', version)}'`);
      }
    }
    return s;
  });
  const viewerCompiled = await esbuild.transform(viewerParts.join('\n;\n'), {
    loader: 'js',
    minify: true,
    charset: 'utf8',
    target: 'es2022',
    legalComments: 'eof',
    banner: NOTICE,
    sourcefile: 'viewer.js',
  });
  const assetsDir = path.join(outDir, 'assets');
  for (const [, url] of viewerCompiled.code.matchAll(/\bimport\(\s*["'](\.\.?\/js\/[^"'?]+\.js)["']\s*\)/g)) {
    if (!existsSync(path.join(assetsDir, url))) {
      throw new Error(`viewer bundle imports ${url}, which is missing relative to dist/assets/`);
    }
  }
  const viewerHashed = `assets/viewer-${sha(viewerCompiled.code)}.js`;
  writeFileSync(path.join(outDir, viewerHashed), viewerCompiled.code);

  // 6. Bundle, split, minify and mangle site/watch3d/.
  // Entry points whose paths are constructed dynamically at runtime (template strings, Worker URLs, load.js retries)
  // keep their paths; shared kit/three/family modules are deduplicated into hashed chunks in watch3d/kit/c-<hash>.js.
  // Keeping chunks in watch3d/kit/ preserves relative import.meta.url lookups (./kept-worker.js, ./work-worker.js,
  // ./brush-maps.js, ./wrist-ahead.js, ./wrist-latte.js, ./wrist-woman.js, ../../assets/compare-<hash>.css).
  const watchIds = readdirSync(path.join(SITE, 'watch3d', 'watches')).sort();
  const watch3dEntries = {
    'flat': path.join(SITE, 'watch3d', 'flat.js'),
    'kit/load': path.join(SITE, 'watch3d', 'kit', 'load.js'),
    'kit/stage': path.join(SITE, 'watch3d', 'kit', 'stage.js'),
    'kit/compare': path.join(SITE, 'watch3d', 'kit', 'compare.js'),
    'kit/sharp': path.join(SITE, 'watch3d', 'kit', 'sharp.js'),
    'kit/apart-page': path.join(SITE, 'watch3d', 'kit', 'apart-page.js'),
    'kit/baked': path.join(SITE, 'watch3d', 'kit', 'baked.js'),
    'kit/wrist': path.join(SITE, 'watch3d', 'kit', 'wrist.js'),
    'kit/wrist-shirt': path.join(SITE, 'watch3d', 'kit', 'wrist-shirt.js'),
    'kit/wrist-woman': path.join(SITE, 'watch3d', 'kit', 'wrist-woman.js'),
    'kit/wrist-latte': path.join(SITE, 'watch3d', 'kit', 'wrist-latte.js'),
    'kit/wrist-ahead': path.join(SITE, 'watch3d', 'kit', 'wrist-ahead.js'),
    'kit/brush-maps': path.join(SITE, 'watch3d', 'kit', 'brush-maps.js'),
    'kit/kept-worker': path.join(SITE, 'watch3d', 'kit', 'kept-worker.js'),
    'kit/work-worker': path.join(SITE, 'watch3d', 'kit', 'work-worker.js'),
  };
  // The modules that a watch's or a family's own files name for a worker: moduleAt('./x.js', import.meta.url).
  const OWN_MODULE = /moduleAt\(\s*(['"])\.\/([^'"]+)\.js\1\s*,\s*import\.meta\.url\s*\)/g;
  for (const top of ['watches', 'families']) for (const file of walkFiles(path.join(SITE, 'watch3d', top))) {
    if (!file.endsWith('.js')) continue;
    for (const [, , name] of readFileSync(file, 'utf8').matchAll(OWN_MODULE)) {
      const own = path.join(path.dirname(file), `${name}.js`);
      watch3dEntries[posix(path.relative(path.join(SITE, 'watch3d'), own)).slice(0, -3)] = own;
    }
  }
  // Discover every wrist-drape-*.js dynamically (loaded by template string in wrist-shirt.js).
  for (const file of readdirSync(path.join(SITE, 'watch3d', 'kit')).sort()) {
    if (/^wrist-drape-.+\.js$/.test(file)) {
      watch3dEntries[`kit/${file.slice(0, -3)}`] = path.join(SITE, 'watch3d', 'kit', file);
    }
  }
  for (const id of watchIds) {
    watch3dEntries[`watches/${id}/index`] = path.join(SITE, 'watch3d', 'watches', id, 'index.js');
    // Its parts, where it can be taken apart: brought by kit/load.js's join(), only when they are asked for.
    if (existsSync(path.join(SITE, 'watch3d', 'watches', id, 'apart.js'))) watch3dEntries[`watches/${id}/apart`] = path.join(SITE, 'watch3d', 'watches', id, 'apart.js');
  }

  const prints = stamped ? computePrints() : {};
  const compareCssRel = cssMap['watch3d/compare.css'], apartCssRel = cssMap['watch3d/apart.css'];
  const watch3dOutDir = path.join(outDir, 'watch3d');

  await esbuild.build({
    absWorkingDir: SITE,
    entryPoints: watch3dEntries,
    outdir: watch3dOutDir,
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    charset: 'utf8',
    target: 'es2022',
    sourcemap: false,
    legalComments: 'eof',
    banner: { js: NOTICE },
    metafile: true,
    entryNames: '[dir]/[name]',
    chunkNames: 'kit/c-[hash]',
    plugins: [{
      name: 'watch3d-hooks',
      setup(build) {
        build.onLoad({ filter: /[/\\]watch3d[/\\]kit[/\\]kept\.js$/ }, (args) => {
          const s = readFileSync(args.path, 'utf8');
          const out = stamped ? s.replace('const PRINTS = {};', `const PRINTS = ${JSON.stringify(prints)};`) : s;
          return { contents: out, loader: 'js' };
        });
        build.onLoad({ filter: /[/\\]watch3d[/\\]kit[/\\]compare\.js$/ }, (args) => {
          const s = readFileSync(args.path, 'utf8').replace("'../compare.css'", `'../../${compareCssRel}'`);
          return { contents: s, loader: 'js' };
        });
        build.onLoad({ filter: /[/\\]watch3d[/\\]kit[/\\]apart-page\.js$/ }, (args) => {
          const s = readFileSync(args.path, 'utf8').replace("'../apart.css'", `'../../${apartCssRel}'`);
          return { contents: s, loader: 'js' };
        });
        // Watch parts that are dynamically imported get split into watch3d/kit/c-*.js; resolve their
        // sibling worker modules from watch3d/kit/ so moduleAt(..., import.meta.url) finds them.
        build.onLoad({ filter: /[/\\]watch3d[/\\](?:watches|families)[/\\].+\.js$/ }, (args) => {
          const text = readFileSync(args.path, 'utf8'), at = posix(path.relative(path.join(SITE, 'watch3d'), path.dirname(args.path)));
          const s = text.replace(OWN_MODULE, (_, q, name) => `moduleAt(${q}../${at}/${name}.js${q}, import.meta.url)`);
          return { contents: s, loader: 'js' };
        });
      },
    }],
  });

  // Verify every static/dynamic relative JS import and import.meta.url asset inside dist/watch3d/ resolves on disk,
  // and stamp ?v=<version> + trailing //v=<version> marker when building a stamped deploy.
  const watch3dJsFiles = walkFiles(watch3dOutDir).filter((f) => f.endsWith('.js'));
  let stampedWatchImports = 0;
  for (const file of watch3dJsFiles) {
    let s = readFileSync(file, 'utf8');
    // Check load.js's exact import regexes against every built watch3d script.
    for (const [, , url] of s.matchAll(/\b(?:from|import)\s*\(?\s*(['"])(\.\.?\/[^'"?]+\.js)\1/g)) {
      if (!existsSync(path.join(path.dirname(file), url))) {
        throw new Error(`${posix(path.relative(outDir, file))} imports ${url}, which is missing from dist/`);
      }
    }
    // Check every relative path resolved against import.meta.url (workers, worker modules, compare.css).
    for (const [, , url] of s.matchAll(/(['"`])(\.\.?\/[^'"`$?]+\.(?:js|css))\1\s*,\s*import\.meta\.url/g)) {
      if (!existsSync(path.join(path.dirname(file), url))) {
        throw new Error(`${posix(path.relative(outDir, file))} resolves ${url} via import.meta.url, missing from dist/`);
      }
    }
    for (const [, url] of s.matchAll(/new URL\(`(\.\.?\/[^`$?]+\.js)\$\{/g)) {
      if (!existsSync(path.join(path.dirname(file), url))) {
        throw new Error(`${posix(path.relative(outDir, file))} resolves ${url} via new URL(..., import.meta.url), missing from dist/`);
      }
    }
    if (stamped) {
      s = s.replace(/(\b(?:from|import)\s*\(?\s*)(['"])(\.\.?\/[^'"?]+\.js)\2/g, (m, pre, q, url) => {
        stampedWatchImports++;
        return `${pre}${q}${tagUrl(url, version)}${q}`;
      });
      writeFileSync(file, `${s}\n//v=${version}\n`);
    }
  }

  // Write watch3d/files.json for sw.js cross-deploy caching (same hash rule as tools/stamp.mjs).
  if (stamped) {
    const files = {};
    for (const f of walkFiles(watch3dOutDir)) {
      if (!/\.(?:js|css|webp)$/.test(f)) continue;
      const b = readFileSync(f);
      const rel = posix(path.relative(outDir, f));
      const payload = f.endsWith('.webp') ? b : b.toString('utf8').replaceAll(version, '');
      files[rel] = createHash('sha256').update(payload).digest('hex').slice(0, 12);
    }
    writeFileSync(
      path.join(watch3dOutDir, 'files.json'),
      JSON.stringify({ version, files: Object.fromEntries(Object.entries(files).sort()) }),
    );
  }

  // The garage page is on its own: its code is one bundle of its own under assets/, with its own copy of what it takes from watch3d/, so
  // that no watch's file changes for it and neither shell.json nor watch3d/files.json, which every visitor's browser fetches, names it.
  const garage = await esbuild.build({
    absWorkingDir: SITE,
    entryPoints: { garage: path.join(SITE, 'garage', 'page.js') },
    outdir: path.join(outDir, 'assets'),
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    charset: 'utf8',
    target: 'es2022',
    sourcemap: false,
    legalComments: 'eof',
    banner: { js: NOTICE },
    metafile: true,
    entryNames: '[name]-[hash]',
    chunkNames: 'garage-[hash]',
  });
  const garageJs = posix(path.relative(outDir, path.resolve(SITE, Object.entries(garage.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith('garage/page.js'))[0])));
  const garageLight = {}, garageFolder = path.join(SITE, 'garage', 'bronco-raptor'), keepLight = (key, file) => { const b = readFileSync(file), rel = `assets/garage-${sha(b)}.bin`; writeFileSync(path.join(outDir, rel), b); garageLight[key] = rel; };
  for (const cut of ['full', 'light', 'lightest']) keepLight(cut, path.join(garageFolder, `light-${cut}.bin`));
  for (const f of readdirSync(path.join(garageFolder, 'parts')).filter((f) => f.endsWith('.bin')).sort()) keepLight(f.slice(0, -4), path.join(garageFolder, 'parts', f));   // the parts that can be put on: <part>-<cut>.bin

  // 7. Rewrite every HTML page (main pages, 404.html, moved pages, watch/*, brand/*) to point at built hashed assets.
  const mainPreloads = staticPreloads(jsResult.metafile, jsEntry['js/main.js'].outKey, distRelFromSite);
  const homePreloads = [...new Set([
    ...staticPreloads(jsResult.metafile, jsEntry['js/room.js'].outKey, distRelFromSite),
    ...staticPreloads(jsResult.metafile, jsEntry['js/watch-list.js'].outKey, distRelFromSite),
    ...mainPreloads,
  ])];
  const benchPreloads = staticPreloads(jsResult.metafile, jsEntry['js/benchmarks.js'].outKey, distRelFromSite);

  function rewriteHtml(srcHtml, relPage) {
    const depth = relPage.split('/').length - 1;
    const prefix = '../'.repeat(depth);
    let html = srcHtml;

    if (stamped) {
      html = html.replace(/<meta name="version" content="[^"]*">/, `<meta name="version" content="${version}">`);
    }

    // Rewrite stylesheet hrefs to hashed CSS files in assets/.
    html = html.replace(/(<link\b[^>]*?\brel="stylesheet"[^>]*?\bhref=")([^"]+\.css)"/g, (m, pre, href) => {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(relPage), href));
      if (!cssMap[target]) throw new Error(`${relPage}: unknown stylesheet ${href} (${target})`);
      return `${pre}${prefix}${cssMap[target]}"`;
    });

    // Rewrite go.js to hashed assets/go-<hash>.js.
    html = html.replace(/(<script\b[^>]*?\bsrc=")([^"]*?)go\.js"/g, `$1${prefix}${goHashed}"`);

    // Rewrite the home / watch page classic script stack to assets/watches-<hash>.js + assets/viewer-<hash>.js.
    const stackRe = new RegExp(
      `<script src="${prefix.replace(/\./g, '\\.')}dial3d\\.js" defer></script>\\n`
      + `<script src="${prefix.replace(/\./g, '\\.')}watch3d/stills/data\\.js" defer></script>\\n`
      + `<script src="${prefix.replace(/\./g, '\\.')}watch3d/stills/still\\.js" defer></script>\\n`
      + `<script src="${prefix.replace(/\./g, '\\.')}watches\\.js" defer></script>\\n`
      + `<script src="${prefix.replace(/\./g, '\\.')}dials\\.js" defer></script>\\n`
      + `<script src="${prefix.replace(/\./g, '\\.')}watch3d\\.js" defer></script>`,
    );
    if (stackRe.test(html)) {
      html = html.replace(
        stackRe,
        `<script src="${prefix}${watchesHashed}" defer></script>\n<script src="${prefix}${viewerHashed}" defer></script>`,
      );
    } else {
      // Benchmarks page loads watches.js on its own.
      html = html.replace(/(<script\b[^>]*?\bsrc=")([^"]*?)watches\.js"/g, `$1${prefix}${watchesHashed}"`);
    }

    // Rewrite module entry script tags.
    html = html.replace(/(<script\b[^>]*?\btype="module"[^>]*?\bsrc=")([^"]*?)js\/main\.js"/g, `$1${prefix}${mainRel}"`);
    html = html.replace(/(<script\b[^>]*?\btype="module"[^>]*?\bsrc=")([^"]*?)js\/benchmarks\.js"/g, `$1${prefix}${benchmarksRel}"`);

    if (relPage === 'garage/index.html') {
      html = html
        .replace('src="page.js"', `src="${prefix}${garageJs}"`)
        .replace('src="boot.js"', `src="${prefix}${garageBootHashed}"`)
        .replace('<html lang="en">', `<html lang="en" data-light='${JSON.stringify(Object.fromEntries(Object.entries(garageLight).map(([cut, rel]) => [cut, prefix + rel])))}'>`);
      if (!html.includes(garageJs) || !html.includes(garageBootHashed) || !Object.values(garageLight).every((rel) => html.includes(rel))) throw new Error('garage/index.html: its script or baked light was not found');
    }

    // Replace old unbundled modulepreload lists with the built entry + static chunk preloads.
    const isHomeLike = relPage === 'index.html' || relPage.startsWith('watch/');
    const isBench = relPage === 'benchmarks/index.html';
    const wantPreloads = isBench ? benchPreloads : isHomeLike ? homePreloads : mainPreloads;
    if (/<link rel="modulepreload"/.test(html)) {
      const preloadBlock = wantPreloads.map((p) => `<link rel="modulepreload" href="${prefix}${p}">`).join('\n');
      html = html.replace(/(?:<link rel="modulepreload" href="[^"]+">\n?)+/, `${preloadBlock}\n`);
    }

    return html;
  }

  const htmlFiles = walkFiles(SITE).filter((f) => f.endsWith('.html'));
  for (const srcFile of htmlFiles) {
    const rel = posix(path.relative(SITE, srcFile));
    const dstFile = path.join(outDir, rel);
    mkdirSync(path.dirname(dstFile), { recursive: true });
    writeFileSync(dstFile, rewriteHtml(readFileSync(srcFile, 'utf8'), rel));
  }

  // 8. Regenerate dist/data/shell.json from the built files in dist/.
  // Use canonical directory URLs ('./', 'picks/', …) instead of '*/index.html' so Cloudflare Workers Static Assets
  // (html_handling: auto-trailing-slash) serves every precached page 200 OK without 307 redirects.
  const ownDirs = [
    '', 'how-to-buy/', 'picks/', 'common-complications/',
    'brands/', 'map/', 'headquarters/', 'benchmarks/', 'side-projects/', 'legal/',
  ];
  const underDist = (dir, test = () => true) => walkFiles(path.join(outDir, dir))
    .map((f) => posix(path.relative(outDir, f)))
    .filter(test);
  const shell = [
    ...ownDirs.map((p) => p || './'),
    'manifest.webmanifest',
    'favicon.ico',
    'favicon.svg',
    cssMap['fonts/fonts.css'],
    cssMap['style.css'],
    cssMap['room.css'],
    cssMap['hq.css'],
    cssMap['lab.css'],
    cssMap['benchmarks.css'],
    cssMap['side-projects.css'],
    'world/world.json',
    'watch3d/flat.js',
    goHashed,
    watchesHashed,
    viewerHashed,
    ...underDist('fonts'),
    ...underDist('icons'),
    ...underDist('js', (f) => f.endsWith('.js')),
  ].sort();

  // Verify every script/link referenced by the site's own pages is covered by shell.json (offline guarantee).
  for (const dir of ownDirs) {
    const page = `${dir}index.html`;
    const html = readFileSync(path.join(outDir, page), 'utf8');
    for (const [tag, url] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#?]+)"[^>]*>/g)) {
      if (/^<link\b[^>]*\brel="canonical"/i.test(tag)) continue;
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(page), url));
      if (!shell.includes(resolved)) {
        throw new Error(`shell.json check: ${page} loads ${url} (${resolved}), missing from shell.json`);
      }
    }
  }
  writeFileSync(path.join(outDir, 'data', 'shell.json'), `${JSON.stringify({ shell }, null, 1)}\n`);

  // 9. Minify & mangle sw.js (keeping its fixed path dist/sw.js and stamping VERSION).
  const swSrc = readFileSync(path.join(SITE, 'sw.js'), 'utf8')
    .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`);
  const swCompiled = await esbuild.transform(swSrc, {
    loader: 'js',
    minify: true,
    charset: 'utf8',
    target: 'es2022',
    legalComments: 'eof',
    banner: NOTICE,
    sourcefile: 'sw.js',
  });
  writeFileSync(path.join(outDir, 'sw.js'), swCompiled.code);

  // 10. Copy and validate Cloudflare _headers into dist/_headers.
  if (!existsSync(HEADERS_SRC)) throw new Error(`missing ${HEADERS_SRC}`);
  const headersText = readFileSync(HEADERS_SRC, 'utf8');
  const headerRules = validateHeaders(headersText);
  writeFileSync(path.join(outDir, '_headers'), headersText);

  // 11. Final output checks: 404.html present, no source maps, no markdown notes, no private repo links, no third-party resources.
  if (!existsSync(path.join(outDir, '404.html'))) throw new Error('missing dist/404.html');
  const allDist = walkFiles(outDir);
  const maps = allDist.filter((f) => f.endsWith('.map'));
  if (maps.length) throw new Error(`unexpected source maps in dist/: ${maps.join(', ')}`);
  const md = allDist.filter((f) => f.endsWith('.md'));
  if (md.length) throw new Error(`unexpected markdown files in dist/: ${md.join(', ')}`);
  for (const rel of ['index.html', '404.html', 'how-to-buy/index.html', 'picks/index.html', 'common-complications/index.html', 'brands/index.html', 'map/index.html', 'headquarters/index.html', 'garage/index.html', 'benchmarks/index.html', 'side-projects/index.html', 'legal/index.html', 'watch/explorer/index.html', 'brand/tudor/index.html']) {
    const html = readFileSync(path.join(outDir, rel), 'utf8');
    for (const [tag] of html.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(?:https?:)?\/\/[^"]*"[^>]*>/gi)) {
      if (/^<link\b[^>]*\brel="canonical"/i.test(tag)) continue;
      throw new Error(`dist/${rel}: third-party resource ${tag}`);
    }
    if (!html.includes('http-equiv="Content-Security-Policy"')) {
      throw new Error(`dist/${rel}: CSP meta tag missing`);
    }
    if (html.includes('github.com/sporaktu/')) {
      throw new Error(`dist/${rel}: contains private repository link`);
    }
  }
  for (const f of allDist) {
    if (f.endsWith('.js') && readFileSync(f, 'utf8').includes('github.com/sporaktu/')) {
      throw new Error(`dist/${posix(path.relative(outDir, f))}: contains private repository link`);
    }
  }

  const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
  console.log(
    `built ${outDir} (version=${version}) in ${elapsed}s: `
    + `${htmlFiles.length} html, ${cssFiles.length} css, ${underDist('js', (f) => f.endsWith('.js')).length} js/, `
    + `${watch3dJsFiles.length} watch3d/ js${stamped ? ` (${stampedWatchImports} stamped imports, ${Object.keys(prints).length} prints)` : ''}, `
    + `${shell.length} shell entries, ${headerRules} _headers rules`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
