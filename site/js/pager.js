// Page controls under a long list (the picks, the brand list): a button that adds the next page under the ones shown,
// links to the pages, and where the reader is ("13–24 of 68 picks"). The pages shown are a run, first to last, so
// "Show more" can grow it. A page link is an ordinary link to the section's address with page=N, so the browser keeps
// each page in its history and Back goes to the page before.
import { esc } from './util.js';

// "3" is page 3; "1-3" is pages 1 to 3, after "Show more" twice. Anything else is page 1.
export function readPage(s){
  const m = /^(\d+)(?:-(\d+))?$/.exec(s || '');
  if (!m) return {a: 1, b: 1};
  const a = Math.max(1, +m[1]);
  return {a, b: Math.max(a, +(m[2] || m[1]))};
}
export const pageText = ({a, b}) => a === 1 && b === 1 ? '' : a === b ? String(a) : `${a}-${b}`;
// Keep a run of pages inside a list of n pages.
export function clampPages({a, b}, n){
  n = Math.max(1, n);
  b = Math.min(b, n); a = Math.min(a, b);
  return {a, b};
}
// The pages a link is offered for: the first, the last, and the two either side of the pages shown, with a gap
// marked where pages are left out.
function nums(n, a, b){
  const want = new Set([1, n]);
  for (let i = a - 2; i <= b + 2; i++) if (i >= 1 && i <= n) want.add(i);
  const out = [];
  [...want].sort((x, y) => x - y).forEach((i, k, all) => { if (k && i - all[k - 1] > 1) out.push(0); out.push(i); });
  return out;
}
// total items, size per page, the run of pages shown {a, b}, href(page) for a page's address, noun for the count.
export function pager(box, {total, size, pages, href, noun}){
  const n = Math.ceil(total / size);
  box.hidden = n <= 1;
  if (box.hidden) { box.textContent = ''; return; }
  const {a, b} = pages, from = (a - 1) * size + 1, to = Math.min(total, b * size), left = total - to;
  const link = (i, text, rel) => `<a href="${esc(href(i))}"${rel ? ` rel="${rel}"` : ''}${text ? ` aria-label="${rel === 'prev' ? 'Previous' : 'Next'} page"` : ` aria-label="Page ${i}"`}>${text || i}</a>`;
  box.innerHTML =
    (left ? `<button type="button" class="pg-more" data-more>Show ${Math.min(size, left)} more</button>` : '') +
    `<div class="pg-n">` +
      (a > 1 ? link(a - 1, 'Previous', 'prev') : '') +
      nums(n, a, b).map(i => !i ? `<span class="pg-gap" aria-hidden="true">…</span>` : i >= a && i <= b ? `<a href="${esc(href(i))}" aria-current="page" aria-label="Page ${i}, shown">${i}</a>` : link(i)).join('') +
      (b < n ? link(b + 1, 'Next', 'next') : '') +
    `</div>` +
    `<p class="pg-at">${from}–${to} of ${total} ${esc(noun)}</p>`;
}
