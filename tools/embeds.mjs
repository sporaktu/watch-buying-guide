#!/usr/bin/env node
// Generates static share pages and Open Graph / Discord preview images, and verifies them in CI.
//
// Outputs (all committed under site/):
//   site/index.html, site/<page>/index.html   the pages written by hand (js/pages.js lists them): only their share tags
//                                  and canonical link, between <!-- og:start --> and <!-- og:end -->, and their links to
//                                  each other, between <!-- nav:start --> and <!-- nav:end -->
//   site/404.html                  plain 404 page whose links use the base path from site/js/site.js
//   site/map/index.html            the Brand map: brands/index.html with its own words, share tags and order (the map first)
//   site/watch/<id>/index.html     a page for each 3D watch: a copy of site/index.html, which opens on that watch
//   site/watch/<id>/<ref>/index.html   a page for each made-up version of one (docs/watch3d-reimagined.md), which says so
//   site/brand/<slug>/index.html   a page for every brand: a copy of brands/index.html with the map over the list
//   site/og/<page>.webp            1200x630 card for each page (map.webp is the Brand map itself, headquarters.webp the world map)
//   site/og/watch/<id>.webp        1200x630 3D watch render at PREVIEW_CAM (from tools/watch3d-shots.sh)
//   site/og/watch/<id>--<ref>.webp   the same of a made-up version, with a band over it that says it is not the maker's
//   site/og/brand/<slug>.webp      1200x630 brand card (only for brands without a 3D watch; 3D-watch brands reuse watch image)
//   site/og/manifest.json          input hashes and SHA-256 checksums so --check runs fast in CI without Chromium
//
// Usage:
//   node tools/embeds.mjs                    regenerate HTML pages, map image, brand images, and manifest (keeps watch renders)
//   node tools/embeds.mjs --watches [id...]  also re-bake 3D watch preview renders (all watches, or the named ids;
//                                            a made-up version is named <id>--<ref>)
//   node tools/embeds.mjs --pages            regenerate HTML pages and update index.html only (no Chromium)
//   node tools/embeds.mjs --check            verify pages, images, and manifest against current data (CI; no Chromium)
//
// Needs headless Chromium + python3 with Pillow only when baking images (not for --check or --pages).
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { withPage, run, sleep, UsageError, readPng, diffStats } from './watch3d-browser.mjs';
import { PAGES, MOVED, pathOf } from '../site/js/pages.js';   // the site's own list
import { flat, readMap, pinsOf, clusterer } from '../site/js/hq-geo.js';   // the Headquarters page's own map
import { LAB } from '../site/js/data/labs.js';
import { markWords, UNOFFICIAL } from '../site/watch3d/kit/mark.js';   // what a made-up version's picture says
import { SITE_URL, SITE_NAME } from '../site/js/site.js';   // the one setting for the site's address
import { OWN, FROM } from '../site/js/photo-credits.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');
const OG_DIR = path.join(SITE, 'og');
const MANIFEST_PATH = path.join(OG_DIR, 'manifest.json');
if (!/^https?:\/\/[^?#]+\/$/.test(SITE_URL)) throw new Error(`site/js/site.js: SITE_URL must be an http(s) URL ending in "/", got ${JSON.stringify(SITE_URL)}`);
const FOOT = 40;   // the watch cards' strip for the line that says the site is unofficial
const CARD_W = 1200, CARD_H = 630;
const CARD_VERSION = 'v1';

// Read PREVIEW_CAM from tools/watch3d-shots.sh (single source of truth).
const shotsSh = readFileSync(path.join(ROOT, 'tools', 'watch3d-shots.sh'), 'utf8');
const camMatch = shotsSh.match(/^PREVIEW_CAM="([^"]+)"/m);
if (!camMatch) throw new Error('Could not find PREVIEW_CAM in tools/watch3d-shots.sh');
const PREVIEW_CAM = camMatch[1];

const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugify = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const dialSlug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function parseRange(s) {
  const m = /^\$([\d,]+)(?:–([\d,]+)|(\+))$/.exec(s);
  if (!m) return null;
  const lo = +m[1].replace(/,/g, '');
  return [lo, m[3] ? Infinity : +m[2].replace(/,/g, '')];
}

function loadData() {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(path.join(SITE, 'watches.js'), 'utf8'), ctx);
  const watches = ctx.window.WBMWatches;
  if (!Array.isArray(watches) || !watches.length) throw new Error('site/watches.js defined no WBMWatches');

  const brandsData = JSON.parse(readFileSync(path.join(SITE, 'data', 'brands.json'), 'utf8'));
  const picksData = JSON.parse(readFileSync(path.join(SITE, 'data', 'picks.json'), 'utf8'));
  const photosData = JSON.parse(readFileSync(path.join(SITE, 'data', 'photos.json'), 'utf8')).photos;

  const tierBands = [];
  const brands = [];
  for (const t of brandsData.tiers) {
    const m = /^Under \$([\d,]+)$/.exec(t.name);
    const band = m ? [0, +m[1].replace(/,/g, '')] : parseRange(t.name);
    if (band) tierBands.push({ id: t.id, name: t.name, band });
    for (const r of t.rows) {
      const name = r[0];
      const [known, value, cred, cool, lines, unusual] = brandsData.ratings[name] || [0, 0, 0, 0, 0, 0];
      const sum = value + cred + cool;
      const rng = parseRange(r[3]);
      const open = !!rng && rng[1] === Infinity;
      const cost = !rng ? null : open ? rng[0] : Math.sqrt(rng[0] * rng[1]);
      const des = cred + cool;
      const status = (brandsData.status && brandsData.status[name]) || null;
      const worth = !status && sum >= 12 && value >= 4;
      const skip = sum > 0 && sum <= 6;
      const rated = sum > 0;
      const link = brandsData.links[name] || {};
      const steel = brandsData.steel && brandsData.steel[name] ? brandsData.steel[name] : null;
      brands.push({
        name,
        slug: slugify(name),
        tierId: t.id,
        tierName: t.name,
        country: r[1],
        knownFor: r[2],
        priceText: r[3],
        standout: r[4],
        note: r[5] || '',
        known, value, cred, cool, lines, unusual: !!unusual,
        sum, rng, open, cost, des, worth, skip, rated,
        steel: steel ? { level: steel[0], line: steel[1] } : null,
        status,
        was: (brandsData.was && brandsData.was[name]) || '',
        why: (brandsData.why && brandsData.why[name]) || '',
        micro: (brandsData.micro || []).includes(name) && des >= 7,
        img: link.img || '',
        picks: [],
        watches: [],
      });
    }
  }
  const byName = new Map(brands.map((b) => [b.name, b]));
  const seenSlugs = new Set();
  for (const b of brands) {
    if (seenSlugs.has(b.slug)) throw new Error(`Duplicate brand slug "${b.slug}" for "${b.name}"`);
    seenSlugs.add(b.slug);
  }
  for (const p of picksData.picks) {
    const rk = picksData.rows[p.brandKey] || p.brandKey;
    const b = byName.get(rk);
    if (b) b.picks.push(p);
  }
  // Map every 3D watch to its brand row (prefer longest matching brand prefix).
  const sortedNames = brands.map((b) => b.name).sort((a, b) => b.length - a.length);
  for (const w of watches) {
    const wn = w.name.toLowerCase();
    const starts = (bn) => wn === bn.toLowerCase() || wn.startsWith(bn.toLowerCase() + ' ');
    const matchedName = sortedNames.find(starts) || picksData.rows[Object.keys(picksData.rows).find(starts)];   // "Grand Seiko": as the picks do
    if (!matchedName) throw new Error(`3D watch "${w.id}" (${w.name}) did not match any brand in brands.json`);
    byName.get(matchedName).watches.push(w);
    w.brandName = matchedName;
    w.brandSlug = byName.get(matchedName).slug;
    w.faceSlug = dialSlug(w.face);
  }
  // Classify brands into the 3 preview cases:
  //   watch: has a 3D watch on the site (prefers non-lowQuality watch)
  //   pick:  no 3D watch, has a featured pick photo
  //   card:  neither (clean card with brand name, ratings, and mini map)
  for (const b of brands) {
    if (b.watches.length) {
      // A build made to compare models is not used while there is another. (Not "listed" or "featured": which build the
      // site features may change without this page being made again.)
      const preferred = b.watches.find((w) => !w.benchmark && !w.lowQuality) || b.watches.find((w) => !w.benchmark) || b.watches[0];
      b.previewKind = 'watch';
      b.previewWatch = preferred;
      b.imageRel = `og/watch/${preferred.id}.webp`;
    } else {
      const pickWithImg = b.picks.find((p) => p.img && photosData[p.img] && existsSync(path.join(SITE, 'img', `${p.img}.webp`)));
      if (pickWithImg) {
        b.previewKind = 'pick';
        b.previewPick = pickWithImg;
        b.imageRel = `og/brand/${b.slug}.webp`;
      } else {
        b.previewKind = 'card';
        b.imageRel = `og/brand/${b.slug}.webp`;
      }
    }
  }
  return { watches, brands, picks: picksData.picks, picksData, photosData, tierBands, pins: pinsOf(brandsData), projects: JSON.parse(readFileSync(path.join(SITE, 'data', 'projects.json'), 'utf8')).projects };
}

/** The made-up versions (about.options.reimagined, site/watch3d/kit/options.js), each with its watch: { w, ref, idea, brand, key }. key names its picture. */
async function madeUp(watches) {
  const out = [];
  for (const w of watches) {
    const { about } = await import(pathToFileURL(path.join(SITE, 'watch3d', 'watches', w.id, 'index.js')).href);
    for (const { ref, idea, brand } of (about.options && about.options.reimagined) || []) out.push({ w, ref, idea, brand, key: `${w.id}--${ref}` });
  }
  return out;
}
const SKIP_WORDS = 'Low marks from me';   // what the map (js/map.js) and a brand's picture say of a brand with low ratings
const notReal = (m) => `Reimagined: not ${/^[AEIOU]/.test(m.brand) ? 'an' : 'a'} ${m.brand} reference`;

function ogTags({ title, description, url, imageRel, imageAlt, themeColor, type = 'website' }) {
  const imageUrl = SITE_URL + imageRel;
  return [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="${esc(type)}">`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(imageUrl)}">`,
    `<meta property="og:image:type" content="image/webp">`,
    `<meta property="og:image:width" content="${CARD_W}">`,
    `<meta property="og:image:height" content="${CARD_H}">`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(imageUrl)}">`,
    `<meta name="twitter:image:alt" content="${esc(imageAlt)}">`,
    `<meta name="theme-color" content="${esc(themeColor)}">`,
  ].join('\n');
}

// The row of links between the pages, the same on every page. The floating bar (js/nav.js) takes its place on a wide window
// and, with scripts, on a phone; this is what a page has before that, and without scripts.
const navBlock = (current, up) => '<!-- nav:start -->\n<nav class="jump" aria-label="Pages">'
  + PAGES.map((p) => `<a href="${up + p.path || './'}"${p.id === current ? ' aria-current="page"' : ''}>${esc(p.label)}</a>`).join('')
  + '</nav>\n<!-- nav:end -->';
// The small link to the Legal page at the foot of every page; on the home and watch pages room.css sets it under the line
// of buttons. tools/data.mjs checks that no page is without it (the garage's is written into its page by hand).
const legalFoot = (html, file) => {
  const up = file === '404.html' ? new URL(SITE_URL).pathname : '../'.repeat(file.split('/').length - 1);
  const block = `<!-- legal:start -->\n<p class="legal-foot"><a href="${esc(up + pathOf('legal'))}">Legal</a></p>\n<!-- legal:end -->`;
  return html.includes('<!-- legal:start -->') ? between(html, 'legal', block, file) : html.replace('</body>', () => `${block}\n</body>`);
};
function between(html, name, block, where) {
  const re = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
  if (!re.test(html)) throw new Error(`${where} has no <!-- ${name}:start --> ... <!-- ${name}:end -->`);
  return html.replace(re, () => block);
}
const titled = (html, title, description) => html
  .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)} — ${esc(SITE_NAME)}</title>`)
  .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(description)}">`);

// Builds each share page as the full app shell (copied from site/index.html) with its own <title>, description,
// OG/Twitter/theme-color tags, data-root prefix, and root-anchored local script/stylesheet/icon URLs. No forwarding.
function sharePageHtml(shellHtml, { pageTitle, description, url, imageRel, imageAlt, themeColor, backUp }) {
  const tags = ogTags({ title: pageTitle, description, url, imageRel, imageAlt, themeColor });
  const block = `<!-- og:start -->\n${tags}\n<!-- og:end -->`;
  let out = shellHtml
    .replace(/data-root="[^"]*"/, `data-root="${backUp}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(pageTitle)} — ${esc(SITE_NAME)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
    .replace(/<!-- og:start -->[\s\S]*?<!-- og:end -->/, block)
    .replace(/(<(?:script|link|img|a)\b[^>]*?\b(?:src|href)=")(?!https?:|\/\/|data:|mailto:|#|\/|\.\.\/)([^"]+)"/g, `$1${backUp}$2"`);
  return out;
}

// A page one level down as one two levels down: brands/ as brand/<slug>/.
const deeper = (html) => html.replace(/data-root="\.\.\/"/, 'data-root="../../"').replace(/(\b(?:src|href)=")\.\.\//g, '$1../../');

// What each page says about itself in a link's preview, and its card. No counts that a new watch or run would change: the
// words are part of the card's fingerprint, and a card out of date fails every pull request.
const CARD_LINES = {
  home: { title: SITE_NAME, big: 'watches to turn over', alt: 'A 3D model of a Tudor Black Bay Chrono with a turquoise dial',
    line: 'Real watches in 3D, and a plain-English guide to buying a good one without getting burned.' },
  guide: { title: 'How to buy a watch', big: 'how to buy a watch', alt: 'The safest places to buy a watch, in order: the brand or its dealers, discount sites, then used',
    line: "What makes a good one, where to buy it, safest first, and the words you'll see." },
  picks: { title: 'Standout picks', big: 'standout picks', alt: 'Photos of four of the picks: a Formex, a Farer, a Tissot and a Stowa',
    line: "Well-made mechanical watches: what's inside, what they cost, and where to buy each one." },
  lab: { title: 'Common complications', big: 'common complications', alt: 'A working model of a watch with a moonphase',
    line: 'Working models of the date, the GMT, the chronograph, the moonphase and more. Turn the crowns and press the buttons.' },
  brands: { title: 'Brands', big: 'brands', alt: 'Watches from nine of the brands in the list',
    line: 'More than 750 watch brands, with ratings for fame, value, credibility and character on the ones I know.' },
  hq: { title: 'Brand headquarters on a world map', big: 'headquarters', alt: 'A world map with a pin on each watch brand\'s head office',
    line: "A world map with a pin on each watch brand's head office. Zoom in on a town, or find a brand by name." },
  side: { title: 'Side projects', big: 'side projects', alt: 'A 3D model of a blue Ford Bronco Raptor',
    line: "Other things I've built alongside the watches, each on a page of its own." },
  legal: { title: 'Legal', big: 'legal', alt: "The word legal beside the notice: unofficial, and not affiliated with any brand shown",
    line: "Who runs Gray's watch box, what you may do with it, and what it keeps about you." },
};
const pageCard = (id) => `og/${(PAGES.find((p) => p.id === id).path || 'home/').slice(0, -1)}.webp`;
const HOME_WATCH = 'black-bay-chrono', PICK_PHOTOS = ['formex', 'farer', 'tissot', 'stowa'];
/** Who a photo in a share picture is by, or '' for a picture the site drew itself. */
const photoBy = (img, brand) => (OWN.has(img) ? '' : FROM[img] ? FROM[img][0] : brand);
const pickCredits = (picks) => [...new Set(PICK_PHOTOS.map((n) => photoBy(n, (picks.find((p) => p.img === n) || {}).brand)).filter(Boolean))].join(', ');
const BRAND_NAMES = ['Seiko', 'Tudor', 'Sinn', 'Nomos', 'Oris', 'Hamilton', 'Omega', 'Baltic', 'Longines'];

// The Benchmarks page's preview: the same whichever runs are recorded, so adding one leaves it current.
const BENCH_LINE = 'AI models each build the same Rolex in 3D from the same brief. Spin the results around and compare them.';
const BENCH_WATCH = 'oyster-perpetual-124300';

function notFoundPageHtml() {
  const basePath = new URL(SITE_URL).pathname;
  const links = PAGES.map((p) => `<a href="${esc(basePath + p.path)}">${esc(p.label)}</a>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Page not found — ${esc(SITE_NAME)}</title>
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; upgrade-insecure-requests">
<link rel="icon" href="${esc(basePath)}favicon.ico" sizes="48x48">
<link rel="icon" href="${esc(basePath)}favicon.svg" type="image/svg+xml">
<style>body{margin:0;padding:2rem 1.25rem;background:#e7e7e2;color:#18181a;font:16px/1.55 system-ui,-apple-system,sans-serif}main{max-width:36rem;margin:10vh auto;padding:1.75rem 2rem;background:#fbfbf8;border:1.5px solid #18181a}p.kicker{margin:0 0 .5rem;font-size:.82rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#24408e}h1{margin:0 0 .75rem;font-size:1.75rem;font-weight:500;letter-spacing:-.02em}p{margin:0 0 1.25rem;color:#5d5d59}nav{display:flex;flex-wrap:wrap;gap:.5rem .9rem;padding-top:1rem;border-top:1px solid #d5d5cd}a{color:#24408e;text-decoration:none;font-weight:500}a:hover{text-decoration:underline}</style>
</head>
<body>
<main>
  <p class="kicker">${esc(SITE_NAME)}</p>
  <h1>Page not found</h1>
  <p>There's nothing at this address. Pick a page below to get back to the guide.</p>
  <nav aria-label="Pages">${links}</nav>
</main>
</body>
</html>
`;
}

// The page left at an address a page has moved from (MOVED, site/js/pages.js). go.js sends the reader on with the query and the
// part after the #, which a plain refresh would drop; the refresh is for a browser without scripts.
function movedPageHtml(id) {
  const { path: to, title } = PAGES.find((p) => p.id === id), c = CARD_LINES[id];
  return `<!doctype html>
<html lang="en" data-root="../">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} — ${esc(SITE_NAME)}</title>
<meta name="description" content="${esc(c.line)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="version" content="dev">
<meta name="robots" content="noindex">
<meta name="moved-to" content="${esc(to)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; upgrade-insecure-requests">
<!-- og:start -->
${ogTags({ title: c.title, description: c.line, url: SITE_URL + to, imageRel: pageCard(id), imageAlt: c.alt, themeColor: '#24408e' })}
<!-- og:end -->
<link rel="icon" href="../favicon.ico" sizes="48x48">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<script src="../go.js"></script>
<noscript><meta http-equiv="refresh" content="0; url=../${esc(to)}"></noscript>
<link rel="stylesheet" href="../fonts/fonts.css">
<link rel="stylesheet" href="../style.css">
</head>
<body>
<div class="wrap">
<main><div class="sec-head page-head"><h1>${esc(title)}</h1><p>This page has a new address: <a href="../${esc(to)}">${esc(title)}</a>.</p></div></main>
</div>
</body>
</html>
`;
}

// The Common complications page: its list of models to jump to, and under each model the picks and 3D watches that have the
// complication. The picks come from their How to use it entries (picks.json: how, and the demo of each function), the 3D
// watches from tools/complications.json.
const LAB_SHOWN = 6;   // links shown under a model before "and 12 more"
function labLinks(html, { watches, picksData }, file) {
  const { kinds, watches: has } = JSON.parse(readFileSync(path.join(ROOT, 'tools', 'complications.json'), 'utf8'));
  const of = (key) => key.split('-')[0];
  const byId = new Map(watches.map((w) => [w.id, w]));
  for (const key of [...Object.keys(has), ...Object.keys(kinds)]) if (!LAB.some(([id]) => id === of(key))) throw new Error(`tools/complications.json: ${key} is not a working model`);
  // [{ href, name, kinds }] for one model, the plain kind first, each watch once
  const list = (id, rows) => {
    const seen = new Map();
    for (const [key, href, name] of rows.filter(([key]) => of(key) === id).sort((a, b) => (a[0] === id ? 0 : 1) - (b[0] === id ? 0 : 1))) {
      const o = seen.get(href) || seen.set(href, { href, name, kinds: [] }).get(href);
      if (kinds[key] && !o.kinds.includes(kinds[key])) o.kinds.push(kinds[key]);
    }
    return [...seen.values()];
  };
  const picks = picksData.picks.flatMap((p) => (picksData.how[p.key] || []).filter(([fn]) => picksData.functions[fn].demo)
    .map(([fn]) => [picksData.functions[fn].demo, `../picks/?pick=${encodeURIComponent(p.key)}`, `${p.brand} ${p.model}`]));
  const models = Object.entries(has).flatMap(([key, ids]) => ids.map((id) => {
    if (!byId.has(id)) throw new Error(`tools/complications.json: ${key} names ${id}, which is not in site/watches.js`);
    return [key, `../watch/${id}/`, byId.get(id).name];
  }));
  const link = (o) => `<li><a href="${esc(o.href)}">${esc(o.name)}</a>${o.kinds.length ? ` <span>${esc(o.kinds.join(', '))}</span>` : ''}</li>`;
  const block = (title, all) => {
    if (!all.length) return '';
    const over = all.length > LAB_SHOWN + 1 ? all.slice(LAB_SHOWN) : [], first = over.length ? all.slice(0, LAB_SHOWN) : all;
    return `<div><h3>${title}</h3><ul>${first.map(link).join('')}</ul>${over.length ? `<details><summary>${over.length} more</summary><ul>${over.map(link).join('')}</ul></details>` : ''}</div>`;
  };
  for (const [id] of LAB) {
    const on = [block('Picks that have it', list(id, picks)), block('See it on a 3D watch', list(id, models))].filter(Boolean);
    html = between(html, `has-${id}`, `<!-- has-${id}:start -->${on.length ? `<div class="lab-has">${on.join('')}</div>` : ''}<!-- has-${id}:end -->`, file);
  }
  return between(html, 'models', `<!-- models:start --><nav class="lab-jump" aria-label="Choose a complication"><ol>${LAB.map(([id, name]) => `<li><a href="#lab-${id}">${esc(name)}</a></li>`).join('')}</ol></nav><!-- models:end -->`, file);
}

// The Side projects page's cards, one for each entry of site/data/projects.json (docs/side-projects.md).
function projectCards(html, projects, file) {
  const card = (p, i) => {
    // side-projects.css: with an odd number the first is as wide as the page, and beside its words
    const wide = !i && projects.length % 2, sizes = wide ? '(max-width:820px) 100vw, 800px' : '(max-width:820px) 100vw, 50vw', src = `../img/${p.picture}`;
    return `<article class="card project"><div class="photo"><img src="${esc(src)}.webp" srcset="${esc(src)}-800w.webp 800w, ${esc(src)}.webp 1600w" sizes="${sizes}" width="1600" height="1000" alt="${esc(p.alt)}"${i > 1 ? ' loading="lazy"' : ''} decoding="async"></div>`
      + `<div class="body"><h2><a href="../${esc(p.address)}">${esc(p.title)}</a></h2><p>${esc(p.line)}</p><span class="project-open" aria-hidden="true">Take a look</span></div></article>`;
  };
  return between(html, 'projects', `<!-- projects:start -->\n  <div class="projects">\n${projects.map(card).join('\n')}\n  </div>\n  <!-- projects:end -->`, file);
}

function buildPages(data) {
  const { watches, brands } = data;
  const files = new Map(); // relative to SITE -> html string


  // The pages written by hand: their share tags and their links to each other
  const own = (id) => {
    const { path: rel } = PAGES.find((p) => p.id === id), file = `${rel}index.html`, up = rel ? '../' : '', c = CARD_LINES[id];
    const tags = id === 'benchmarks' ? {
      title: 'Watch-building benchmark for AI models',
      description: BENCH_LINE,
      imageAlt: 'A 3D model of the green Rolex Oyster Perpetual 41 that every AI model in the benchmark builds',
    } : { title: c.title, description: c.line, imageAlt: c.alt };
    let html = readFileSync(path.join(SITE, file), 'utf8');
    html = between(html, 'og', `<!-- og:start -->\n${ogTags({ ...tags, url: SITE_URL + rel, imageRel: `og/${rel ? rel.slice(0, -1) : 'home'}.webp`, themeColor: '#24408e' })}\n<!-- og:end -->`, file);
    html = between(html, 'nav', navBlock(id, up), file);
    if (id === 'lab') html = labLinks(html, data, file);
    if (id === 'side') html = projectCards(html, data.projects, file);
    files.set(file, html);
    return html;
  };
  const indexNext = own('home'), brandsPage = own('brands');
  for (const id of ['guide', 'picks', 'lab', 'hq', 'benchmarks', 'side', 'legal']) own(id);
  files.set('404.html', notFoundPageHtml());
  for (const [from, id] of Object.entries(MOVED)) files.set(from + 'index.html', movedPageHtml(id));

  // The Brand map and each brand's page are brands/index.html again, with the notes on the ratings after the list, so the map
  // comes first. js/sections.js draws the map alone, the list alone or both, by data-page.
  const [notes] = /  <!-- key:start -->[\s\S]*?<!-- key:end -->\n/.exec(brandsPage) || [];
  if (!notes || !brandsPage.includes('</section>')) throw new Error('site/brands/index.html has no <!-- key:start --> ... <!-- key:end --> in its section');
  const mapFirst = brandsPage.replace(notes, '').replace('</section>', () => notes + '</section>');
  const mapTitle = 'Brand map: cost vs. desirability';
  const mapDesc = `${brands.filter((b) => b.rated).length} watch brands plotted by typical new price against enthusiast desirability, colored by value for money.`;
  const [, mapWords] = /<div class="sub-head"><h2>Brand map<\/h2><p>([\s\S]*?)<\/p><\/div>/.exec(brandsPage) || [];
  if (!mapWords) throw new Error('site/brands/index.html has no heading over the map');
  // On its own page the map's heading is the page's, and its filters have no list to speak of.
  const MAP_DESC = 'The brands the list is showing are in full color, and the list under the map holds the same information as a table.';
  if (!brandsPage.includes(MAP_DESC)) throw new Error('site/brands/index.html: the map\'s description has changed; change MAP_DESC in tools/embeds.mjs');
  const words = mapWords.replace('the ones the list is showing', 'the ones the filters keep').replace(' The filters above work on the map as well as the list.', '');
  let mapPage = titled(mapFirst, mapTitle, mapDesc)
    .replace('data-page="brands"', 'data-page="map"')
    .replace(/<div class="sec-head page-head">[\s\S]*?<\/div>/, () => `<div class="sec-head page-head"><h1>Brand map</h1><p>${words}</p></div>`)
    .replace(/ *<div class="sub-head"><h2>Brand map<\/h2>[\s\S]*?<\/div>\n/, '')
    .replace(MAP_DESC, 'The brands the filters keep are in full color, and the Brands page holds the same information as a list.')
    .replace(/ *<div class="rows" id="rows"><\/div>\n *<nav class="pager" id="rowPager"[^>]*><\/nav>\n/, '')
    .replace(/<a class="other-view"[^>]*>[^<]*<\/a>/, '<a class="other-view" id="otherView" href="../brands/">See these as a list</a>');
  mapPage = between(mapPage, 'nav', navBlock('map', '../'), 'the map page');
  files.set('map/index.html', between(mapPage, 'og', `<!-- og:start -->\n${ogTags({
    title: mapTitle,
    description: mapDesc,
    url: `${SITE_URL}map/`,
    imageRel: 'og/map.webp',
    imageAlt: `Brand map plotting ${brands.filter((b) => b.rated).length} watch brands by cost, desirability, and value`,
    themeColor: '#24408e',
  })}\n<!-- og:end -->`, 'the map page'));
  const brandShell = deeper(mapFirst).replace('data-page="brands"', 'data-page="brand"');

  // 3D watch share pages (full app shell with watch OG tags)
  for (const w of watches) {
    // A build made to compare models names its builder, in words that hold whether or not the site features it.
    const desc = w.compared
      ? `Interactive 3D ${w.shareName}, part of a comparison of AI models. Turn it over, look at the dial, case, crown and bracelet, or switch to night.`
      : w.lowQuality ? `The ${w.name} in 3D. ${w.note}`
      : `The ${w.name} in 3D. Turn it over, get close to the dial, case, crown, bezel and bracelet, or see the lume at night.`;
    files.set(`watch/${w.id}/index.html`, sharePageHtml(indexNext, {
      pageTitle: w.pageName,
      description: desc,
      url: `${SITE_URL}watch/${w.id}/`,
      imageRel: `og/watch/${w.id}.webp`,
      imageAlt: `3D render of the ${w.shareName}${w.compared ? ',' : ''} at a slight three-quarter angle showing the dial, bezel, crown, and case profile`,
      themeColor: '#24408e',
      backUp: '../../',
    }));
  }

  // The made-up versions: the watch's page again, one folder further down, which opens on that version and says what it is
  for (const m of data.madeUp) files.set(`watch/${m.w.id}/${m.ref}/index.html`, sharePageHtml(indexNext, {
    pageTitle: `Reimagined: ${m.w.pageName}`,
    description: `${m.idea}. Not made by ${m.brand}. Our own take on this watch, in 3D.`,
    url: `${SITE_URL}watch/${m.w.id}/${m.ref}/`,
    imageRel: `og/watch/${m.key}.webp`,
    imageAlt: `3D render of a made-up ${m.w.shareName}: ${m.idea}. ${notReal(m)}`,
    themeColor: '#24408e',
    backUp: '../../../',
  }));

  // Brand pages (the map and the list, with the brand's share tags)
  for (const b of brands) {
    const ratingStr = b.rated ? `Known ${b.known}/5 · Value ${b.value}/5 · Cred ${b.cred}/5 · Cool ${b.cool}/5` : 'Not rated yet';
    const parts = [b.country, b.priceText, ratingStr];
    if (b.status) parts.unshift(b.status.label);
    if (b.worth) parts.push('Worth a look');
    if (b.picks.length) parts.push(`${b.picks.length} ${b.picks.length === 1 ? 'pick' : 'picks'}`);
    let desc = `${b.knownFor} (${parts.join(' · ')}).`;
    if (b.previewKind === 'watch' && !b.previewWatch.benchmark && b.previewWatch.lowQuality) {
      desc += ` Preview shows a ${b.previewWatch.note}`;
    }
    const imageAlt = b.previewKind === 'watch'
      ? `${b.name} — 3D render of the ${b.previewWatch.shareName}`
      : b.previewKind === 'pick'
        ? `${b.name} — featured pick ${b.previewPick.model}`
        : b.rated ? `${b.name} — ratings and position on the brand map` : `${b.name} — price and country`;
    const page = between(titled(brandShell, b.name, desc), 'og', `<!-- og:start -->\n${ogTags({
      title: b.name,
      description: desc,
      url: `${SITE_URL}brand/${b.slug}/`,
      imageRel: b.imageRel,
      imageAlt,
      themeColor: b.picks.length || b.worth ? '#f0b90b' : '#24408e',
    })}\n<!-- og:end -->`, `brand/${b.slug}`);
    files.set(`brand/${b.slug}/index.html`, page);
    // A brand that changed its name keeps its old address: the same page, with the new address as the one it names.
    if (b.was) files.set(`brand/${slugify(b.was)}/index.html`, page);
  }

  for (const [file, html] of files) files.set(file, legalFoot(html, file));

  // A field that has gone missing would be written into every page, and --check would agree with it, as it makes the pages the same way.
  for (const [file, html] of files) {
    const bad = html.slice(0, html.indexOf('</head>')).split('\n').find((l) => /\b(?:undefined|NaN|null)\b/.test(l));
    if (bad) throw new Error(`site/${file} would say: ${bad}`);
  }
  return files;
}

// Every folder under site/brand/: a brand's own, and the old address of one that changed its name.
const brandDirs = (brands) => new Set(brands.flatMap((b) => (b.was ? [b.slug, slugify(b.was)] : [b.slug])));

function inputHashes(data) {
  const { watches, brands, tierBands } = data;
  const mapPayload = {
    v: CARD_VERSION,
    site: SITE_NAME,
    brands: brands.filter((b) => b.rated).map((b) => [b.name, b.cost && Math.round(b.cost), b.open, b.des, b.value, b.skip, b.worth, b.picks.length > 0, b.steel ? b.steel.level : '']),
    tiers: tierBands.map((t) => [t.name, t.band]),
  };
  const out = {
    map: sha(JSON.stringify(mapPayload)),
    benchmarks: sha(JSON.stringify({ v: CARD_VERSION, site: SITE_NAME, line: BENCH_LINE, watch: BENCH_WATCH, foot: UNOFFICIAL })),
    pages: Object.fromEntries(Object.entries(CARD_LINES).map(([id, c]) => [id, sha(JSON.stringify({ v: CARD_VERSION, site: SITE_NAME, big: c.big, line: c.line,
      ...({ home: { watch: HOME_WATCH, foot: UNOFFICIAL }, picks: { photos: PICK_PHOTOS, by: pickCredits(data.picks) }, brands: { names: BRAND_NAMES },
        side: { foot: UNOFFICIAL, picture: sha(readFileSync(path.join(SITE, 'img', `${data.projects[0].picture}.webp`))) },
        hq: { drawing: 4, pins: data.pins.map((p) => [p.lat, p.lon]).sort((a, b) => a[0] - b[0] || a[1] - b[1]) } }[id] || {}) }))])),
    watches: {},
    brands: {},
  };
  for (const w of watches) {
    out.watches[w.id] = sha(JSON.stringify({ v: CARD_VERSION, id: w.id, name: w.written, cam: PREVIEW_CAM, foot: UNOFFICIAL }));
  }
  for (const m of data.madeUp) out.watches[m.key] = sha(JSON.stringify({ v: CARD_VERSION, id: m.w.id, ref: m.ref, words: [notReal(m), m.idea], mark: markWords({ ...m, reimagined: true }), cam: PREVIEW_CAM, foot: UNOFFICIAL }));
  for (const b of brands) {
    if (b.previewKind === 'watch') continue; // reuses watch image
    const pickInfo = b.previewKind === 'pick'
      ? { img: b.previewPick.img, model: b.previewPick.model, price: b.previewPick.price, by: photoBy(b.previewPick.img, b.name), file: sha(readFileSync(path.join(SITE, 'img', `${b.previewPick.img}.webp`))) }
      : null;
    out.brands[b.slug] = sha(JSON.stringify({
      v: CARD_VERSION, site: SITE_NAME, ...(b.open ? { label: 'from' } : {}), kind: b.previewKind, name: b.name, country: b.country, knownFor: b.knownFor,
      priceText: b.priceText, known: b.known, value: b.value, cred: b.cred, cool: b.cool,
      des: b.des, cost: b.cost && Math.round(b.cost), open: b.open, worth: b.worth, skip: b.skip && SKIP_WORDS,
      unusual: b.unusual, micro: b.micro, steel: b.steel ? b.steel.level : '', pickCount: b.picks.length,
      standout: b.standout, pickInfo, ...(b.status ? { status: b.status.label } : {}),
    }));
  }
  return out;
}

function pngToWebp(pngBuf, outPath, quality = 82) {
  const tmpPng = outPath + '.tmp.png';
  writeFileSync(tmpPng, pngBuf);
  try {
    execFileSync('python3', ['-I', '-c',
      'import sys; from PIL import Image; im = Image.open(sys.argv[1]).convert("RGB"); im.save(sys.argv[2], "WEBP", quality=int(sys.argv[3]), method=6)',
      tmpPng, outPath, String(quality)]);
  } finally {
    try { rmSync(tmpPng); } catch {}
  }
}

function startStaticServer() {
  const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
  };
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (urlPath === '/__blank__') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end('<!doctype html><html><body></body></html>'); return; }
      let filePath = path.join(SITE, urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath);
      if (!filePath.startsWith(SITE)) { res.writeHead(403); res.end(); return; }
      try {
        if (existsSync(filePath)) {
          const data = readFileSync(filePath);
          const ext = path.extname(filePath);
          res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
          res.end(data);
        } else {
          res.writeHead(404); res.end('not found');
        }
      } catch {
        res.writeHead(404); res.end('not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

// ---------- SVG / HTML renderers for Map & Brand Cards ----------

function mapSvgMarkup(data, { W = CARD_W, H = CARD_H } = {}) {
  const { brands, picks, tierBands } = data;
  const priced = brands.filter((b) => b.rated && b.cost != null);
  const LO = Math.min(...priced.map((b) => b.rng[0]));
  const HI = Math.max(...priced.map((b) => (b.open ? b.cost : b.rng[1])), ...priced.map((b) => b.cost));
  const cuts = tierBands.map((t) => t.band[0]).filter((c) => c > 0);
  const valCol = ['', '#9ab4eb', '#819ee2', '#6587d5', '#4365ba', '#24408e'];

  const padL = 78, padR = 96, padT = 86, padB = 72;
  const slotGap = 18, slotW = 34;
  const x0 = padL, x1 = W - padR - slotGap - slotW;
  const yTop = padT, yBot = H - padB;
  const lg = Math.log10;
  const cx = (c) => x0 + ((lg(Math.max(c, LO)) - lg(LO)) / (lg(HI) - lg(LO))) * (x1 - x0);
  const slotX = W - padR + 4;
  const cy = (des) => yBot - ((des - 1.5) / 9.0) * (yBot - yTop);

  // Deterministic jitter inside each desirability row so overlapping dots fan cleanly like a beeswarm.
  const sorted = brands.filter((b) => b.rated).sort((a, b) => (a.cost || 1e9) - (b.cost || 1e9) || a.name.localeCompare(b.name));
  const placed = [];
  const r = 5.4;
  const pts = [];
  for (const b of sorted) {
    const px = b.cost == null ? slotX : cx(b.cost);
    const baseY = cy(b.des);
    const bandH = ((yBot - yTop) / 9.0) * 0.42;
    let oy = 0;
    const collides = (cand) => placed.some((p) => {
      const dx = px - p.x, dy = cand - p.y;
      return dx * dx + dy * dy < (r * 2 + 1.5) ** 2;
    });
    if (collides(baseY)) {
      for (let k = 1; k <= 14; k++) {
        const d = k * 4.5;
        if (d > bandH * 1.45) break;
        if (!collides(baseY - d)) { oy = -d; break; }
        if (!collides(baseY + d)) { oy = d; break; }
      }
    }
    const y = baseY + oy;
    placed.push({ x: px, y, b });
    pts.push({ x: px, y, b });
  }

  // Labels: pick a readable, iconic subset placed strictly with collision avoidance.
  const iconic = [
    'Casio and G-Shock', 'Seiko', 'Tissot', 'Hamilton', 'Mido', 'Formex', 'Farer', 'Christopher Ward',
    'Longines', 'Sinn', 'Damasko', 'Oris', 'NOMOS', 'Tudor', 'Omega', 'Grand Seiko mechanical',
    'Rolex', 'Breitling', 'IWC', 'Jaeger-LeCoultre', 'Patek Philippe', 'Audemars Piguet',
    'F.P. Journe', 'A. Lange & Söhne', 'Cartier', 'Vacheron Constantin', 'Rexhep Rexhepi', 'Scurfa',
    'Citizen', 'Baltic', 'Lorier', 'Traska', 'Zenith', 'Blancpain', 'MB&F', 'Invicta', 'Daniel Wellington',
  ];
  const labelBoxes = [];
  const labelNodes = [];
  const approxW = (s) => s.length * 7.6 + 10;
  const wantPts = iconic
    .map((n) => pts.find((p) => p.b.name === n))
    .filter(Boolean);
  for (const p of wantPts) {
    const label = p.b.name
      .replace('Casio and G-Shock', 'Casio / G-Shock')
      .replace('Grand Seiko mechanical', 'Grand Seiko');
    const w = approxW(label), h = 18;
    const dirs = [[9, -9], [-w - 9, -9], [9, 6], [-w - 9, 6], [-w / 2, -23], [-w / 2, 10]];
    let placedBox = null;
    for (const [dx, dy] of dirs) {
      const bx = p.x + dx, by = p.y + dy;
      if (bx < x0 + 2 || bx + w > W - 18 || by < yTop + 4 || by + h > yBot - 4) continue;
      const hitLabel = labelBoxes.some((q) => bx < q[2] + 4 && bx + w > q[0] - 4 && by < q[3] + 2 && by + h > q[1] - 2);
      if (hitLabel) continue;
      placedBox = [bx, by, bx + w, by + h];
      break;
    }
    if (!placedBox) continue;
    labelBoxes.push(placedBox);
    const tx = placedBox[0] + 2;
    const ty = placedBox[1] + 13;
    const cls = p.b.skip ? 'fill="#6f6f6a"' : 'fill="#18181a"';
    const wt = p.b.worth || p.b.picks.length ? '600' : '500';
    labelNodes.push(`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="13.5" font-weight="${wt}" ${cls} stroke="#fbfbf8" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${esc(label)}</text>`);
  }

  const gridLines = [];
  for (let des = 2; des <= 10; des++) {
    const y = cy(des);
    gridLines.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - 24}" y2="${y.toFixed(1)}" stroke="#e0e0d9" stroke-width="1"/>`);
    gridLines.push(`<text x="${padL - 12}" y="${(y + 4.5).toFixed(1)}" text-anchor="end" font-size="13.5" font-weight="${des >= 8 || des <= 3 ? 600 : 400}" fill="#18181a">${des}</text>`);
  }
  for (const c of cuts) {
    const x = cx(c);
    gridLines.push(`<line x1="${x.toFixed(1)}" y1="${yTop}" x2="${x.toFixed(1)}" y2="${yBot}" stroke="#d5d5cd" stroke-width="1" stroke-dasharray="3 3"/>`);
  }
  const ticks = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
  const fmtMoney = (n) => (n >= 1000 ? `$${n / 1000}K` : `$${n}`);
  for (const t of ticks) {
    if (t < LO || t > HI) continue;
    const x = cx(t);
    gridLines.push(`<line x1="${x.toFixed(1)}" y1="${yBot}" x2="${x.toFixed(1)}" y2="${yBot + 7}" stroke="#18181a" stroke-width="1.2"/>`);
    gridLines.push(`<text x="${x.toFixed(1)}" y="${yBot + 26}" text-anchor="middle" font-size="13.5" fill="#18181a">${fmtMoney(t)}</text>`);
  }
  const brkX = x1 + slotGap / 2 + 8;
  gridLines.push(`<line x1="${brkX.toFixed(1)}" y1="${yTop}" x2="${brkX.toFixed(1)}" y2="${yBot}" stroke="#d5d5cd" stroke-width="1"/>`);
  gridLines.push(`<text x="${slotX}" y="${yBot + 26}" text-anchor="middle" font-size="11.5" fill="#5d5d59">n/a</text>`);

  const dotNodes = pts.map(({ x, y, b }) => {
    const isPick = b.picks.length > 0;
    const ring = isPick ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r + 2.1).toFixed(1)}" fill="none" stroke="#f0b90b" stroke-width="2.2"/>` : '';
    const fill = b.skip ? 'none' : valCol[b.value] || '#6587d5';
    const stroke = b.skip ? '#8a8a85' : '#fbfbf8';
    const sw = b.skip ? 1.5 : 0.7;
    const rr = b.skip ? r - 0.6 : r;
    const dot = b.open
      ? `<path d="M${(x + rr * 0.6).toFixed(1)} ${(y - rr * 0.8).toFixed(1)}A${rr} ${rr} 0 1 0 ${(x + rr * 0.6).toFixed(1)} ${(y + rr * 0.8).toFixed(1)}L${(x + rr * 1.55).toFixed(1)} ${y.toFixed(1)}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const steelPip = b.steel
      ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" fill="${b.steel.level === 'own' ? '#18181a' : '#fbfbf8'}" stroke="${b.steel.level === 'own' ? '#fbfbf8' : '#18181a'}" stroke-width="0.8"/>`
      : '';
    return ring + dot + steelPip;
  });

  const swatches = [1, 2, 3, 4, 5].map((v, i) =>
    `<circle cx="${860 + i * 24}" cy="50" r="6" fill="${valCol[v]}"/><text x="${860 + i * 24}" y="68" text-anchor="middle" font-size="11" fill="#5d5d59">${v}</text>`
  ).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-family:'Jost','Futura','Avenir Next',system-ui,sans-serif;background:#e7e7e2">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#e7e7e2"/>
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="#fbfbf8" stroke="#18181a" stroke-width="1.5"/>
  <text x="42" y="54" font-size="28" font-weight="500" fill="#18181a" letter-spacing="-0.02em">Brand map</text>
  <text x="194" y="54" font-size="15.5" fill="#5d5d59">${brands.filter((b) => b.rated).length} brands · ${picks.length} picks · cost vs. desirability · ${esc(SITE_NAME)}</text>
  <text x="844" y="54" text-anchor="end" font-size="12.5" fill="#5d5d59">Value:</text>
  ${swatches}
  <circle cx="1018" cy="50" r="6.5" fill="#4365ba" stroke="#f0b90b" stroke-width="2.6"/>
  <text x="1032" y="54.5" font-size="12.5" fill="#5d5d59">pick</text>
  <circle cx="1086" cy="50" r="5" fill="none" stroke="#8a8a85" stroke-width="1.6"/>
  <text x="1098" y="54.5" font-size="12.5" fill="#5d5d59">logo-first</text>
  <line x1="18" y1="74" x2="${W - 18}" y2="74" stroke="#c6c6bf" stroke-width="1"/>
  ${gridLines.join('\n  ')}
  <line x1="${padL}" y1="${yBot}" x2="${W - 24}" y2="${yBot}" stroke="#18181a" stroke-width="1.4"/>
  <line x1="${padL}" y1="${yTop}" x2="${padL}" y2="${yBot}" stroke="#18181a" stroke-width="1.4"/>
  <text x="${padL + 10}" y="${yTop + 20}" font-size="13.5" font-weight="600" fill="#18181a">loved &amp; affordable: start here</text>
  <text x="${W - 32}" y="${yTop + 20}" text-anchor="end" font-size="13.5" fill="#5d5d59">loved, at a price</text>
  <text x="${padL + 10}" y="${yBot - 10}" font-size="13.5" fill="#5d5d59">cheap, and it shows</text>
  <text x="${W - 32}" y="${yBot - 10}" text-anchor="end" font-size="13.5" fill="#5d5d59">costly &amp; ordinary</text>
  <text x="${((x0 + x1) / 2).toFixed(1)}" y="${H - 28}" text-anchor="middle" font-size="14" font-weight="500" fill="#18181a" letter-spacing="0.02em">Typical new price (log scale)</text>
  <text transform="translate(40 ${((yTop + yBot) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="14" font-weight="500" fill="#18181a" letter-spacing="0.02em">Desirability (Cred + Cool, of 10)</text>
  ${dotNodes.join('\n  ')}
  ${labelNodes.join('\n  ')}
</svg>`;
}

// The Headquarters page's card: the world as the page draws it, from edge to edge under the words.
function worldSvgMarkup(pins, W = CARD_W, H = 440) {
  const map = readMap(JSON.parse(readFileSync(path.join(SITE, 'world', 'world.json'), 'utf8')));
  const s = 191, [x0, y0] = flat(11, 17);
  const at = (x, y) => [(W / 2 + s * (x - x0)).toFixed(1), (H / 2 + s * (y - y0)).toFixed(1)].join(' ');
  const line = (l) => { let t = ''; for (let i = 0; i < l.length; i += 2) t += (i ? 'L' : 'M') + at(l[i], l[i + 1]); return t; };
  const all = (list, end = '') => list.map((o) => o.rings.map((r) => line(r) + end).join('')).join('');
  const marks = clusterer(pins)(s);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Jost" font-weight="500" font-size="14" text-anchor="middle" stroke-linejoin="round">
  <path d="${all(map.land, 'Z')}" fill="#fbfbf8" fill-rule="evenodd"/><path d="${all(map.border)}" fill="none" stroke="#c6c6bf"/>
  <path d="${all(map.lakes, 'Z')}" fill="#e7e7e2"/><path d="${all(map.coast)}" fill="none" stroke="#5d5d59" stroke-width=".9"/>
  ${marks.flatMap((m) => (m.spots.length > 1 ? m.spots : [])).map((o) => `<path d="M${at(o.x, o.y)}h0" stroke="#24408e" stroke-width="4" stroke-linecap="round"/>`).join('')}
  ${marks.reverse().map((m) => { const [x, y] = at(m.x, m.y).split(' '), n = m.list.length; return `<circle cx="${x}" cy="${y}" r="${m.r}" fill="#24408e" stroke="#fbfbf8" stroke-width="1.5"/>${n > 1 ? `<text x="${x}" y="${+y + 5}" fill="#fff">${n}</text>` : ''}`; }).join('')}
</svg>`;
}

function ratingRowsHtml(b) {
  if (!b.rated) return '<div class="mr"><span class="ml" style="grid-column:1/-1">Not rated yet</span></div>';
  const rows = [['Known', b.known], ['Value', b.value], ['Cred', b.cred], ['Cool', b.cool]];
  return rows.map(([label, val]) => {
    const pips = [1, 2, 3, 4, 5].map((i) => `<span class="pip${i <= val ? ' on' : ''}"></span>`).join('');
    return `<div class="mr"><span class="ml">${label}</span><span class="pips">${pips}</span><span class="mv">${val}/5</span></div>`;
  }).join('');
}

function tagsHtml(b) {
  const tags = [];
  if (b.status) tags.push(`<span class="tag gone">${esc(b.status.label)}</span>`);
  if (b.worth) tags.push('<span class="tag w">Worth a look</span>');
  if (b.picks.length) tags.push('<span class="tag pk">Pick</span>');
  if (b.unusual) tags.push('<span class="tag u">Unusual</span>');
  if (b.micro) tags.push('<span class="tag">Microbrand</span>');
  if (b.steel) tags.push(`<span class="tag st">${b.steel.level === 'own' ? 'High-grade steel' : '904L steel'}</span>`);
  if (b.skip) tags.push(`<span class="tag sk">${SKIP_WORDS}</span>`);
  return tags.join('');
}

function miniMapSvg(data, b, W = 500, H = 370) {
  const { brands } = data;
  const priced = brands.filter((x) => x.rated && x.cost != null);
  const LO = Math.min(...priced.map((x) => x.rng[0]));
  const HI = Math.max(...priced.map((x) => (x.open ? x.cost : x.rng[1])), ...priced.map((x) => x.cost));
  const padL = 44, padR = 34, padT = 26, padB = 46;
  const x0 = padL, x1 = W - padR - 22;
  const slotX = W - padR;
  const yTop = padT, yBot = H - padB;
  const lg = Math.log10;
  const cx = (c) => x0 + ((lg(Math.max(c, LO)) - lg(LO)) / (lg(HI) - lg(LO))) * (x1 - x0);
  const cy = (des) => yBot - ((des - 1.5) / 9.0) * (yBot - yTop);
  const valCol = ['', '#9ab4eb', '#819ee2', '#6587d5', '#4365ba', '#24408e'];

  const dots = brands.map((x) => {
    if (x.name === b.name || !x.rated) return '';
    const px = x.cost == null ? slotX : cx(x.cost);
    const py = cy(x.des);
    return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.7" fill="${x.skip ? 'none' : '#c6c6bf'}" stroke="${x.skip ? '#b2b2aa' : 'none'}" stroke-width="0.9" opacity="0.8"/>`;
  }).join('');

  const bx = b.cost == null ? slotX : cx(b.cost);
  const by = cy(b.des);
  const ticks = [100, 1000, 10000, 100000].map((t) => {
    const x = cx(t);
    return `<line x1="${x.toFixed(1)}" y1="${yBot}" x2="${x.toFixed(1)}" y2="${yBot + 5}" stroke="#18181a" stroke-width="1"/>
      <text x="${x.toFixed(1)}" y="${yBot + 19}" text-anchor="middle" font-size="12" fill="#5d5d59">${t >= 1000 ? '$' + t / 1000 + 'K' : '$' + t}</text>`;
  }).join('');
  const yTicks = [2, 4, 6, 8, 10].map((d) => {
    const y = cy(d);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - 14}" y2="${y.toFixed(1)}" stroke="#ebebdf" stroke-width="1"/>
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#5d5d59">${d}</text>`;
  }).join('');

  const hlColor = b.worth || b.picks.length ? '#d3311f' : (valCol[b.value] || '#24408e');
  const marker = !b.rated ? '' : `
    <line x1="${bx.toFixed(1)}" y1="${yTop}" x2="${bx.toFixed(1)}" y2="${yBot}" stroke="${hlColor}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.65"/>
    <line x1="${padL}" y1="${by.toFixed(1)}" x2="${W - 14}" y2="${by.toFixed(1)}" stroke="${hlColor}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.65"/>
    <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="15" fill="${hlColor}" opacity="0.16"/>
    <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="9" fill="${hlColor}" stroke="#fbfbf8" stroke-width="2.5"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-family:'Jost','Futura',sans-serif">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#fbfbf8"/>
    <text x="${padL}" y="15" font-size="12" font-weight="500" fill="#5d5d59" letter-spacing="0.06em">${b.rated ? 'POSITION ON THE BRAND MAP' : 'THE BRAND MAP'}</text>
    ${yTicks}
    <line x1="${padL}" y1="${yBot}" x2="${W - 14}" y2="${yBot}" stroke="#18181a" stroke-width="1.2"/>
    <line x1="${padL}" y1="${yTop}" x2="${padL}" y2="${yBot}" stroke="#18181a" stroke-width="1.2"/>
    ${ticks}
    <text x="${((x0 + x1) / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="#5d5d59">Typical new price</text>
    <text transform="translate(15 ${((yTop + yBot) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="12" fill="#5d5d59">Desirability</text>
    ${dots}
    ${marker}
  </svg>`;
}

function brandCardHtml(data, b, fontBaseUrl) {
  const nameSize = b.name.length > 28 ? 38 : b.name.length > 20 ? 46 : b.name.length > 14 ? 54 : 62;
  const css = `
    @font-face{font-family:'Jost';font-style:normal;font-weight:300 700;src:url('${fontBaseUrl}fonts/Jost-latin-ext.woff2') format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
    @font-face{font-family:'Jost';font-style:normal;font-weight:300 700;src:url('${fontBaseUrl}fonts/Jost-latin.woff2') format('woff2')}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0;width:1200px;height:630px;overflow:hidden;background:#e7e7e2;font-family:'Jost','Futura','Avenir Next',system-ui,sans-serif;color:#18181a}
    .frame{position:absolute;inset:20px;background:#fbfbf8;border:1.5px solid #18181a;display:grid;overflow:hidden}
    .card-pick{grid-template-columns:510px minmax(0,1fr)}
    .card-pick .photo{position:relative} .by{position:absolute;left:14px;bottom:10px;font-size:16px;color:#5d5d59}
    .card-plain{grid-template-columns:minmax(0,1fr) 530px}
    .photo{background:#fff;border-right:1.5px solid #18181a;display:flex;align-items:center;justify-content:center;padding:34px;overflow:hidden}
    .photo img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block}
    .body{padding:42px 46px;display:flex;flex-direction:column;justify-content:space-between;min-width:0}
    .eyebrow{font-size:14px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#24408e;margin:0 0 10px}
    .tags{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
    .tag{font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;padding:4px 10px;border:1.5px solid #18181a;color:#18181a}
    .tag.w{background:#18181a;color:#fbfbf8}
    .tag.gone{background:#d3311f;border-color:#d3311f;color:#fbfbf8}
    .tag.pk{background:#f0b90b;border-color:#18181a;color:#18181a}
    .tag.u{border-color:#d3311f;color:#d3311f}
    .tag.st{background:#e7e7e2}
    .tag.sk{color:#5d5d59;border-color:#8a8a85}
    h1{margin:0;font-weight:500;line-height:1.05;letter-spacing:-0.025em;font-size:${nameSize}px}
    .meta{margin:14px 0 0;font-size:21px;color:#5d5d59;line-height:1.3}
    .meta b{color:#18181a;font-weight:500}
    .known{margin:10px 0 0;font-size:18.5px;color:#18181a;line-height:1.38;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .pick-model{margin:10px 0 0;font-size:19px;color:#18181a;line-height:1.3}
    .pick-model span{display:block;font-size:15.5px;color:#5d5d59;margin-top:3px}
    .meters{display:grid;gap:9px;border-top:1.5px solid #18181a;padding-top:20px}
    .mr{display:grid;grid-template-columns:72px auto 42px;align-items:center;gap:14px}
    .ml{font-size:15px;font-weight:500;color:#5d5d59;text-transform:uppercase;letter-spacing:0.06em}
    .pips{display:flex;gap:6px}
    .pip{width:34px;height:11px;border:1.5px solid #18181a;background:transparent}
    .pip.on{background:#18181a}
    .mv{font-size:15px;font-weight:600;color:#18181a;text-align:right;font-variant-numeric:tabular-nums}
    .map-col{border-left:1.5px solid #18181a;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:24px 16px;background:#fbfbf8}
    .map-sub{font-size:13.5px;color:#5d5d59;margin-top:10px;text-align:center}
    .map-sub b{color:#18181a;font-weight:600}
  `;
  if (b.previewKind === 'pick') {
    const p = b.previewPick;
    return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
      <div class="frame card-pick">
        <div class="photo"><img src="${fontBaseUrl}img/${p.img}.webp" alt="">${photoBy(p.img, b.name) ? `<span class="by">Photo: ${esc(photoBy(p.img, b.name))}</span>` : ''}</div>
        <div class="body">
          <div>
            <p class="eyebrow">${esc(SITE_NAME)}</p>
            <div class="tags">${tagsHtml(b)}</div>
            <h1>${esc(b.name)}</h1>
            <p class="meta"><b>${esc(b.country)}</b> · ${esc(b.priceText)}${b.status && b.status.state !== 'closing' ? ' when sold new' : ''}</p>
            <p class="pick-model">Featured pick: ${esc(p.model)}<span>${esc(p.price)}</span></p>
          </div>
          <div class="meters">${ratingRowsHtml(b)}</div>
        </div>
      </div>
    </body></html>`;
  }
  const mapSub = !b.rated
    ? 'Not rated yet, so it has no dot'
    : b.cost == null
    ? `No list price · Desirability <b>${b.des}/10</b> · Value <b>${b.value}/5</b>`
    : b.open
      ? `From <b>$${Math.round(b.cost).toLocaleString('en-US')}+</b> · Desirability <b>${b.des}/10</b> · Value <b>${b.value}/5</b>`
      : `Midpoint <b>$${Math.round(b.cost).toLocaleString('en-US')}</b> · Desirability <b>${b.des}/10</b> · Value <b>${b.value}/5</b>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
    <div class="frame card-plain">
      <div class="body">
        <div>
          <p class="eyebrow">${esc(SITE_NAME)}</p>
          <div class="tags">${tagsHtml(b)}</div>
          <h1>${esc(b.name)}</h1>
          <p class="meta"><b>${esc(b.country)}</b> · ${esc(b.priceText)}${b.status && b.status.state !== 'closing' ? ' when sold new' : ''}</p>
          <p class="known">${esc(b.knownFor)}</p>
        </div>
        <div class="meters">${ratingRowsHtml(b)}</div>
      </div>
      <div class="map-col">
        ${miniMapSvg(data, b, 498, 410)}
        <p class="map-sub">${mapSub}</p>
      </div>
    </div>
  </body></html>`;
}

// ---------- Main CLI ----------

/**
 * Photographs the watch on the stage with every part of it drawn. On a graphics card the browser can show a frame the
 * card has not finished, and then a part is missing from it at random (a date, the hands' gold): waiting longer does not
 * bring it back, only a new frame does. So each frame waits for the card (gl.finish) before the browser may show it, and
 * the picture counts once ALIKE frames in a row, each drawn afresh, come out the same.
 */
async function wholePicture(page, id) {
  const ALIKE = 3, TRIES = 15, SAME = 0.001;   // SAME: per cent of the picture, about 8 pixels; the smallest part seen missing was 246
  let last = null, alike = 0;
  for (let n = 0; n < TRIES; n++) {
    await page.evaluate(`(async () => {
      window.__stageHandle.setCamera(${JSON.stringify(PREVIEW_CAM)}, true);
      document.querySelector('#renderStage canvas').getContext('webgl2').finish();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))));
    })()`);
    const png = Buffer.from((await page.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'), img = readPng(png);
    alike = last && diffStats(last, img).over24 <= SAME ? alike + 1 : 1;
    if (alike === ALIKE) return png;
    last = img;
  }
  throw new Error(`the picture of "${id}" never came out the same ${ALIKE} times in a row (${TRIES} tries)`);
}

run(async () => {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const pagesOnly = args.includes('--pages');
  const watchesFlag = args.indexOf('--watches');
  const watchIdsFilter = watchesFlag >= 0 ? args.slice(watchesFlag + 1).filter((a) => !a.startsWith('--')) : null;
  const doWatches = watchesFlag >= 0;

  const data = loadData();
  const { watches, brands } = data;
  data.madeUp = await madeUp(watches);
  // The pictures of watches: one of each, and one of each made-up version
  const cards = [...watches.map((w) => ({ key: w.id, id: w.id })), ...data.madeUp.map((m) => ({ key: m.key, id: m.w.id, ref: m.ref, words: [notReal(m), m.idea], mark: markWords({ ...m, reimagined: true }) }))];
  const own = (id) => new Set(['index.html', ...data.madeUp.filter((m) => m.w.id === id).map((m) => m.ref)]);   // what a watch's folder holds
  const counts = {
    watches: watches.length,
    brands: brands.length,
    brandWatch: brands.filter((b) => b.previewKind === 'watch').length,
    brandPick: brands.filter((b) => b.previewKind === 'pick').length,
    brandCard: brands.filter((b) => b.previewKind === 'card').length,
  };
  const pages = buildPages(data);
  const wantInputs = inputHashes(data);

  if (check) {
    const problems = [];
    // 1. HTML pages match byte-for-byte
    for (const [rel, expected] of pages) {
      const p = path.join(SITE, rel);
      if (!existsSync(p)) { problems.push(`missing page: site/${rel}`); continue; }
      if (readFileSync(p, 'utf8') !== expected) problems.push(`stale page: site/${rel}`);
    }
    // Check no stale extra share page dirs
    for (const [sub, expectedSet] of [
      ['watch', new Set(watches.map((w) => w.id))],
      ['brand', brandDirs(brands)],
    ]) {
      const dir = path.join(SITE, sub);
      if (existsSync(dir)) {
        for (const e of readdirSync(dir)) if (!expectedSet.has(e)) problems.push(`extra share dir: site/${sub}/${e}`);
      }
    }
    for (const w of watches) if (existsSync(path.join(SITE, 'watch', w.id))) for (const e of readdirSync(path.join(SITE, 'watch', w.id))) if (!own(w.id).has(e)) problems.push(`extra share dir: site/watch/${w.id}/${e}`);
    // 2. share.js should no longer exist (share pages are full app shells)
    if (existsSync(path.join(SITE, 'share.js'))) problems.push('stale site/share.js should be removed');
    // 3. Manifest & images
    if (!existsSync(MANIFEST_PATH)) {
      problems.push('missing site/og/manifest.json (run node tools/embeds.mjs && node tools/embeds.mjs --watches)');
    } else {
      const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
      const checkImg = (rel, expectedInput, entry) => {
        const p = path.join(SITE, rel);
        if (!existsSync(p)) { problems.push(`missing image: site/${rel}`); return; }
        if (!entry || entry.input !== expectedInput) { problems.push(`stale image inputs: site/${rel}`); return; }
        const actualSha = sha(readFileSync(p));
        if (entry.sha !== actualSha) problems.push(`image checksum mismatch: site/${rel}`);
      };
      checkImg('og/map.webp', wantInputs.map, manifest.map);
      checkImg('og/benchmarks.webp', wantInputs.benchmarks, manifest.benchmarks);
      for (const id of Object.keys(CARD_LINES)) checkImg(pageCard(id), wantInputs.pages[id], (manifest.pages || {})[id]);
      for (const c of cards) checkImg(`og/watch/${c.key}.webp`, wantInputs.watches[c.key], manifest.watches && manifest.watches[c.key]);
      for (const b of brands) {
        if (b.previewKind === 'watch') continue;
        checkImg(`og/brand/${b.slug}.webp`, wantInputs.brands[b.slug], manifest.brands && manifest.brands[b.slug]);
      }
      // Extra image files check
      const checkExtras = (sub, expectedFiles) => {
        const dir = path.join(OG_DIR, sub);
        if (!existsSync(dir)) return;
        for (const f of readdirSync(dir)) if (!expectedFiles.has(f)) problems.push(`extra image: site/og/${sub}/${f}`);
      };
      checkExtras('watch', new Set(cards.map((c) => `${c.key}.webp`)));
      checkExtras('brand', new Set(brands.filter((b) => b.previewKind !== 'watch').map((b) => `${b.slug}.webp`)));
    }
    if (problems.length) {
      for (const p of problems.slice(0, 40)) console.error('  ' + p);
      if (problems.length > 40) console.error(`  ...and ${problems.length - 40} more`);
      console.error(`embeds check failed (${problems.length} problem${problems.length === 1 ? '' : 's'}). Run: node tools/embeds.mjs (or --watches for 3D watch renders)`);
      return 1;
    }
    console.log(`embeds check ok: ${counts.watches} watches, ${counts.brands} brands (${counts.brandWatch} 3D watch, ${counts.brandPick} pick photo, ${counts.brandCard} card), map, benchmarks, 404, and home page (${SITE_URL})`);
    return 0;
  }

  // Write HTML pages
  for (const [rel, html] of pages) {
    const p = path.join(SITE, rel);
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, html);
  }
  console.log(`wrote ${pages.size} HTML pages (${counts.watches} watch, ${counts.brands} brand, and the site's own pages)`);
  if (pagesOnly) return 0;

  // Ensure OG directories
  mkdirSync(path.join(OG_DIR, 'watch'), { recursive: true });
  mkdirSync(path.join(OG_DIR, 'brand'), { recursive: true });

  const manifest = existsSync(MANIFEST_PATH)
    ? JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
    : { map: null, watches: {}, brands: {} };
  manifest.watches = manifest.watches || {};
  manifest.brands = manifest.brands || {};

  // Clean up orphaned share dirs & images
  const cleanDir = (dir, keepSet) => {
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) if (!keepSet.has(f)) rmSync(path.join(dir, f), { recursive: true, force: true });
  };
  cleanDir(path.join(SITE, 'watch'), new Set(watches.map((w) => w.id)));
  for (const w of watches) cleanDir(path.join(SITE, 'watch', w.id), own(w.id));
  cleanDir(path.join(SITE, 'brand'), brandDirs(brands));
  cleanDir(path.join(OG_DIR, 'watch'), new Set(cards.map((c) => `${c.key}.webp`)));
  cleanDir(path.join(OG_DIR, 'brand'), new Set(brands.filter((b) => b.previewKind !== 'watch').map((b) => `${b.slug}.webp`)));

  const { srv, url: baseUrl } = await startStaticServer();
  try {
    process.env.TZ = 'Asia/Tokyo';   // the browser inherits it: a 24-hour hand shows UTC, so it must not follow this machine's zone
    await withPage({ width: CARD_W, height: CARD_H, scale: 1 }, async (page) => {
      // 1. 3D watch renders (when --watches passed, or any watch missing/stale)
      const targetWatches = doWatches
        ? (watchIdsFilter && watchIdsFilter.length ? cards.filter((c) => watchIdsFilter.includes(c.key)) : cards)
        : cards.filter((c) => !existsSync(path.join(OG_DIR, 'watch', `${c.key}.webp`)));
      if (doWatches && watchIdsFilter && watchIdsFilter.length && targetWatches.length !== watchIdsFilter.length) {
        const missing = watchIdsFilter.filter((id) => !cards.some((c) => c.key === id));
        throw new UsageError(`unknown watch id(s): ${missing.join(', ')}`);
      }
      if (targetWatches.length) {
        console.log(`Rendering ${targetWatches.length} 3D watch preview(s) at cam=${PREVIEW_CAM} (day view, 10:08:30, Asia/Tokyo)...`);
        await page.goto(baseUrl + '?gl=0');
        await page.evaluate(`(() => {
          document.body.innerHTML = '<div id="renderStage" style="position:fixed;left:0;top:0;width:${CARD_W}px;height:${CARD_H - FOOT}px;background:#e7e7e2"></div>';
          document.body.style.margin = '0';
          document.body.style.background = '#e7e7e2';
          document.body.style.overflow = 'hidden';
          const st = document.createElement('style');
          st.textContent = '#renderStage button, #renderStage select, #renderStage > div, #renderStage > .w3-mark { display: none !important; } #renderStage canvas { display: block !important; width: ${CARD_W}px !important; height: ${CARD_H - FOOT}px !important; }'
            + '#foot { position: fixed; left: 0; right: 0; bottom: 10px; margin: 0; text-align: center; font: 400 20px/1.3 Jost, sans-serif; color: #55554f; }'
            + '#madeUp #foot { position: absolute; left: auto; right: 40px; top: 30px; bottom: auto; color: #c9c9c4; }'
            + '#madeUp strong { font-weight: 500; }'
            + '#madeUp { position: fixed; left: 0; right: 0; bottom: 0; padding: 18px 40px 20px; background: #18181a; color: #fff; font: 400 26px/1.3 Jost, sans-serif; } #madeUp b { display: block; font-weight: 500; font-size: 38px; } #madeUp[hidden] { display: none; }';
          document.head.appendChild(st);
          const band = document.createElement('div'); band.id = 'madeUp'; band.hidden = true; document.body.append(band);
          const foot = document.createElement('p'); foot.id = 'foot'; foot.textContent = ${JSON.stringify(UNOFFICIAL)}; document.body.append(foot); window.__foot = foot;
        })()`);
        for (const w of targetWatches) {
          const gotId = await page.evaluate(`(async () => {
            if (!window.__stageHandle) {
              const { mount } = await import('/watch3d/kit/stage.js');
              window.__stageHandle = await mount(document.getElementById('renderStage'), {
                watch: ${JSON.stringify(w.id)}, model: ${JSON.stringify(w.ref || null)} || undefined,
                light: 'classic',
                time: '10:08:30',
                date: '2026-11-26',
                fullscreen: false,
                shadowSize: 4096,
              });
            } else {
              await window.__stageHandle.show(${JSON.stringify(w.id)}, { model: ${JSON.stringify(w.ref || null)} || undefined });
            }
            const words = ${JSON.stringify(w.words || null)}, band = document.getElementById('madeUp');
            band.hidden = !words;
            if (words) { const b = document.createElement('b'); b.textContent = words[0]; const n = document.createElement('strong'); n.textContent = ${JSON.stringify(w.mark || '')} + '. '; band.replaceChildren(b, n, words[1]); await Promise.all([document.fonts.load('500 38px Jost'), document.fonts.load('400 26px Jost')]); }
            (words ? band : document.body).append(window.__foot);   // on a made-up version, in its band
            await document.fonts.load('400 20px Jost');
            window.__stageHandle.stop();
            return window.__stageHandle.about.id + (words ? '--' + window.__stageHandle.model : '');
          })()`);
          if (gotId !== w.key) throw new Error(`Expected watch "${w.key}", stage rendered "${gotId}"`);
          const shot = await wholePicture(page, w.key);
          const outPath = path.join(OG_DIR, 'watch', `${w.key}.webp`);
          pngToWebp(shot, outPath, 88);
          manifest.watches[w.key] = { input: wantInputs.watches[w.key], sha: sha(readFileSync(outPath)) };
          console.log(`  watch/${w.key}.webp (${Math.round(readFileSync(outPath).length / 1024)} KB)`);
        }
      }

      // 2. Map image
      await page.goto(baseUrl + '__blank__');
      const mapOut = path.join(OG_DIR, 'map.webp');
      const mapHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
        @font-face{font-family:'Jost';font-style:normal;font-weight:300 700;src:url('${baseUrl}fonts/Jost-latin-ext.woff2') format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
        @font-face{font-family:'Jost';font-style:normal;font-weight:300 700;src:url('${baseUrl}fonts/Jost-latin.woff2') format('woff2')}
        html,body{margin:0;padding:0;width:${CARD_W}px;height:${CARD_H}px;overflow:hidden;background:#e7e7e2}
      </style></head><body>${mapSvgMarkup(data)}</body></html>`;
      await page.send('Page.setDocumentContent', { frameId: (await page.send('Page.getFrameTree')).frameTree.frame.id, html: mapHtml });
      await page.evaluate('document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))');
      const mapShot = await page.send('Page.captureScreenshot', { format: 'png' });
      pngToWebp(Buffer.from(mapShot.data, 'base64'), mapOut, 90);
      manifest.map = { input: wantInputs.map, sha: sha(readFileSync(mapOut)) };
      console.log(`wrote og/map.webp (${Math.round(readFileSync(mapOut).length / 1024)} KB)`);

      // The Benchmarks page's card, when it is missing or its words change
      const benchOut = path.join(OG_DIR, 'benchmarks.webp');
      if (!existsSync(benchOut) || (manifest.benchmarks || {}).input !== wantInputs.benchmarks) {
        const benchHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
          @font-face{font-family:'Jost';font-style:normal;font-weight:300 700;src:url('${baseUrl}fonts/Jost-latin.woff2') format('woff2')}
          html,body{margin:0;width:${CARD_W}px;height:${CARD_H}px;overflow:hidden;background:#e7e7e2;font-family:Jost;color:#18181a}
          img{position:absolute;right:-190px;top:0;height:${CARD_H}px}
          div{position:absolute;left:64px;top:64px;bottom:64px;width:540px;display:flex;flex-direction:column;border-top:6px solid #18181a;padding-top:22px;box-sizing:border-box}
          b{font-weight:500;font-size:26px;color:#24408e} h1{font-weight:300;font-size:104px;line-height:.9;letter-spacing:-.045em;margin:auto 0 24px -5px}
          p{font-size:30px;line-height:1.3;margin:0}
        </style></head><body><img src="${baseUrl}og/watch/${BENCH_WATCH}.webp"><div><b>${esc(SITE_NAME)}</b><h1>one watch, many models</h1><p>${esc(BENCH_LINE)}</p></div></body></html>`;
        await page.send('Page.setDocumentContent', { frameId: (await page.send('Page.getFrameTree')).frameTree.frame.id, html: benchHtml });
        await page.evaluate(`Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))`);
        const benchShot = await page.send('Page.captureScreenshot', { format: 'png' });
        pngToWebp(Buffer.from(benchShot.data, 'base64'), benchOut, 88);
        manifest.benchmarks = { input: wantInputs.benchmarks, sha: sha(readFileSync(benchOut)) };
        console.log(`wrote og/benchmarks.webp (${Math.round(readFileSync(benchOut).length / 1024)} KB)`);
      }

      // The other pages' cards, each when it is missing or its words change: the words on the left, a picture on the right
      manifest.pages = manifest.pages || {};
      // A list that has lost a name (tools/takedown.mjs) leaves an empty cell.
      const photosOf = (names, cells) => names.map((n) => `<i style="background-image:url('${baseUrl}img/${n}.webp')"></i>`).join('') + '<i></i>'.repeat(Math.max(0, cells - names.length));
      const links = JSON.parse(readFileSync(path.join(SITE, 'data', 'brands.json'), 'utf8')).links;
      const PICTURE = {
        home: () => `<img src="${baseUrl}og/watch/${HOME_WATCH}.webp">`,
        guide: () => `<ol>${['The brand, or its dealers', 'Discount sites', 'Used'].map((t, i) => `<li><b>${i + 1}</b>${t}</li>`).join('')}</ol>`,
        picks: () => `<section style="grid-template-columns:1fr 1fr">${photosOf(PICK_PHOTOS, 4)}</section><span class="foot on-photos">Photos: ${esc(pickCredits(data.picks))}</span>`,
        brands: () => `<section style="grid-template-columns:1fr 1fr 1fr">${photosOf(BRAND_NAMES.map((n) => links[n].img), 9)}</section>`,
        hq: () => worldSvgMarkup(data.pins),
        side: () => `<section><img src="${baseUrl}img/${data.projects[0].picture}.webp"></section><span class="foot">${esc(UNOFFICIAL)}</span>`,
        legal: () => `<ol><li><b>1</b>Unofficial</li><li><b>2</b>Not affiliated with any brand shown</li><li><b>3</b>Credit links and screenshots</li></ol>`,
        // The working model as its page draws it
        lab: async () => {
          await page.goto(`${baseUrl}common-complications/#lab-moon`);
          const box = await page.evaluate(`(async () => { for (let i = 0; i < 100 && !document.querySelector('#lab-moon svg.lab-dial'); i++) await new Promise(r => setTimeout(r, 50));
            await document.fonts.ready; await new Promise(r => setTimeout(r, 300));
            const s = document.querySelector('#lab-moon svg.lab-dial'); s.scrollIntoView(); const r = s.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
          const shot = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...box, scale: 1 } });
          await page.goto(baseUrl + '__blank__');
          return `<img class="lab" src="data:image/png;base64,${shot.data}">`;
        },
      };
      for (const [id, c] of Object.entries(CARD_LINES)) {
        const out = path.join(SITE, pageCard(id));
        if (existsSync(out) && (manifest.pages[id] || {}).input === wantInputs.pages[id]) continue;
        const html = `<!doctype html><html><head><meta charset="utf-8"><style>
          @font-face{font-family:'Jost';font-style:normal;font-weight:300 700;src:url('${baseUrl}fonts/Jost-latin.woff2') format('woff2')}
          html,body{margin:0;width:${CARD_W}px;height:${CARD_H}px;overflow:hidden;background:#e7e7e2;font-family:Jost;color:#18181a}
          img{position:absolute;right:-190px;top:0;height:${CARD_H}px} img.lab{right:40px;top:45px;height:540px}
          section{position:absolute;right:0;top:0;width:${CARD_H}px;height:${CARD_H}px;display:grid;gap:2px;background:#18181a;border-left:2px solid #18181a;box-sizing:border-box}
          section i{background:#fff center/contain no-repeat}
          ol{position:absolute;right:0;top:0;width:560px;height:${CARD_H}px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;background:#fcfdf9;border-left:2px solid #18181a;box-sizing:border-box}
          li{flex:1;display:flex;align-items:center;gap:30px;padding:0 40px;font-size:38px;line-height:1.15} li+li{border-top:2px solid #18181a} li b{font-weight:300;font-size:150px;line-height:1;color:#24408e;width:90px}
          div{position:absolute;left:64px;top:64px;bottom:64px;width:470px;display:flex;flex-direction:column;border-top:6px solid #18181a;padding-top:22px;box-sizing:border-box}
          div b{font-weight:500;font-size:26px;color:#24408e} h1{font-weight:300;font-size:100px;line-height:.9;letter-spacing:-.045em;margin:auto 0 24px -5px}
          p{font-size:29px;line-height:1.3;margin:0}
          .foot{position:absolute;right:0;bottom:14px;width:${CARD_H}px;text-align:center;font-size:20px;color:#55554f}
          .on-photos{bottom:0;padding:3px 0 4px;font-size:16px;background:#fff}
          .long h1{font-size:78px}
          .side section{width:640px;overflow:hidden;background:#dfe2e5} .side section img{width:760px;height:475px;right:-60px;top:78px;-webkit-mask-image:linear-gradient(transparent,#000 20%,#000 95%,transparent)}
          .hq svg{position:absolute;left:0;bottom:0;border-top:2px solid #18181a} .hq div{top:0;right:64px;bottom:auto;width:auto;height:188px;display:grid;grid-template-columns:auto 1fr;gap:0 48px;align-items:end;border:0;padding:0 0 22px}
          .hq small{position:absolute;left:16px;bottom:10px;font-size:19px;color:#5d5d59}
          .hq div b{grid-column:1/-1;align-self:center} .hq h1{margin:0 0 0 -5px;font-size:92px} .hq p{font-size:24px;padding-bottom:2px}
        </style></head><body class="${id}">${await PICTURE[id]()}<div${/\w{11}/.test(c.big) ? ' class="long"' : ''}><b>${esc(SITE_NAME)}</b><h1>${esc(c.big)}</h1><p>${esc(c.line)}</p></div>${id === 'hq' ? '<small>© OpenStreetMap contributors</small>' : ''}</body></html>`;
        await page.send('Page.setDocumentContent', { frameId: (await page.send('Page.getFrameTree')).frameTree.frame.id, html });
        await page.evaluate(`Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode()), ...[...document.querySelectorAll('section i[style]')].map(n => { const i = new Image(); i.src = n.style.backgroundImage.slice(5, -2); return i.decode(); })]).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))`);
        const shot = await page.send('Page.captureScreenshot', { format: 'png' });
        pngToWebp(Buffer.from(shot.data, 'base64'), out, 86);
        manifest.pages[id] = { input: wantInputs.pages[id], sha: sha(readFileSync(out)) };
        console.log(`wrote ${pageCard(id)} (${Math.round(readFileSync(out).length / 1024)} KB)`);
      }

      // 3. Brand cards (only cases 2 & 3; case 1 reuses og/watch/<id>.webp)
      const brandTargets = brands.filter((b) => b.previewKind !== 'watch');
      const frameId = (await page.send('Page.getFrameTree')).frameTree.frame.id;
      let built = 0;
      console.log(`Rendering ${brandTargets.length} brand cards (${counts.brandPick} pick photo, ${counts.brandCard} card)...`);
      for (const b of brandTargets) {
        const outPath = path.join(OG_DIR, 'brand', `${b.slug}.webp`);
        const need = !existsSync(outPath) || !manifest.brands[b.slug] || manifest.brands[b.slug].input !== wantInputs.brands[b.slug]
          || manifest.brands[b.slug].sha !== sha(readFileSync(outPath));
        if (!need && !args.includes('--force')) continue;
        const html = brandCardHtml(data, b, baseUrl);
        await page.send('Page.setDocumentContent', { frameId, html });
        await page.evaluate(`Promise.all([
          document.fonts.ready,
          ...Array.from(document.images).map(im => im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }))
        ]).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))`);
        const shot = await page.send('Page.captureScreenshot', { format: 'png' });
        pngToWebp(Buffer.from(shot.data, 'base64'), outPath, b.previewKind === 'pick' ? 84 : 80);
        manifest.brands[b.slug] = { input: wantInputs.brands[b.slug], sha: sha(readFileSync(outPath)) };
        built++;
        if (built % 50 === 0) console.log(`  ...${built} brand cards written`);
      }
      console.log(`wrote ${built} brand card(s) (skipped ${brandTargets.length - built} already current)`);
    });
  } finally {
    srv.close();
  }

  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 1) + '\n');
  console.log(`updated site/og/manifest.json — counts: ${counts.watches} watches, ${counts.brands} brands (${counts.brandWatch} 3D watch, ${counts.brandPick} pick photo, ${counts.brandCard} card)`);
  return 0;
});
