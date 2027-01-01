import { esc, SITE_BASE } from './util.js';
import { data } from './data.js';
import { OWN, PAGES, FROM } from './photo-credits.js';

const { photos: PHOTOS, full: FULL } = await data('photos');

// Photos are named, not given as files: PHOTOS (data/photos.json, made by tools/photos.mjs) lists each one's WebP copies in
// img/ by width, so the browser fetches the smallest copy that is sharp at the size the photo is shown. The sizes below
// follow style.css: a pick's card (a column of at least 350 pixels, or the screen's width on a phone), a brand's photo in
// the list (--ph), a model line's (--mph), the brand map's 76 pixel box, and the two windows a photo opens.
export const PHOTO_SIZES = {
  pick: '(max-width:760px) calc(100vw - 40px), (max-width:1140px) 50vw, 450px',
  brand: '(min-width:3400px) 490px, (min-width:2900px) 400px, (min-width:1800px) 330px, (max-width:820px) 96px, 120px',
  model: '(min-width:3400px) 490px, (min-width:2900px) 400px, (min-width:1800px) 330px, (max-width:560px) 240px, 200px',
  spot: '76px',
  shot: '(max-width:760px) calc(100vw - 32px), 540px',
  one: '240px',
};
// The largest copy is img/<name>.webp; smaller ones are img/<name>-<width>w.webp.
const photoWidths = name => PHOTOS[name] || [];
export const photoLargest = name => `${SITE_BASE}img/${name}.webp`;
// The attributes of a photo's <img>: its copies, the size it is shown at (a key of PHOTO_SIZES), and its name, which the
// inspector reads to find the largest copy. The caller adds alt, width and height, and loading="lazy" where it is below the fold.
export function photoAttrs(name, size){
  const ws = photoWidths(name);
  const set = ws.length > 1 ? ` srcset="${ws.map((w, i) => esc(i === ws.length - 1 ? photoLargest(name) : `${SITE_BASE}img/${name}-${w}w.webp`) + ' ' + w + 'w').join(', ')}" sizes="${PHOTO_SIZES[size]}"` : '';
  return `src="${esc(photoLargest(name))}"${set} data-photo="${esc(name)}"`;
}
// Who a photo is by, said where the photo shows: "Photo: <brand>", linked to the page it came from where that is known, and
// otherwise to the brand's site. Pictures the site drew itself carry none (photo-credits.js). `said` keeps each for the
// inspector, which is handed only the photo's name.
const said = new Map();
export function creditHtml(name, brand, site){
  if (!name || OWN.has(name)) return '';
  const [who, url] = FROM[name] || [brand, PAGES[name] || site];
  const words = 'Photo: ' + who;
  said.set(name, words);
  return url ? `<a class="credit" href="${esc(url)}" target="_blank" rel="noopener">${esc(words)}</a>` : `<span class="credit">${esc(words)}</span>`;
}
export const creditWords = name => said.get(name) || '';
// The larger copy the inspector loads in place of the page's, img/full/<name>.webp, and its width; or null where there is none.
export const fullCopy = name => FULL[name] ? {src: `${SITE_BASE}img/full/${name}.webp`, w: FULL[name]} : null;
