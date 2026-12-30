// A long list (the picks, the brand list), a page at a time. The next page is added by itself when the end of the list comes
// within a screen's height of the window, so a reader only scrolls. The pages shown are a run, first to last, and the run is
// in the list's address (page=1-3), so a reload, or Back from another page, builds the same run again and goes back to the
// same place; it is built a page at a time, so a long one never holds the page up.
//
// Under the list is a link for the next page. It is for a browser that can't tell when the end is near, and for the keyboard:
// while it (or anything beside it) has the focus nothing is added, so it doesn't move away from the reader. A list opened
// part-way through (an old link to page=4) has a line above it with the way to what comes before.
import { esc } from './util.js';

// "3" is page 3; "1-3" is pages 1 to 3. Anything else is page 1.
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

// box     the <nav> under the list
// above   the list: the way to what comes before it goes over this
// size    how many to a page, and noun what they are
// href(p) a page's address, or a run's
// run()   the pages shown now, {a, b}
// more()  add the next page to the end of the list, and draw() here again
// focus() move the keyboard to the first item of the page more() added
// It gives back draw(total, grew), for after each drawing of the list, and fill(b), which adds pages up to page b.
export function pager(box, {above, size, noun, href, run, more, focus}){
  box.innerHTML = '<a class="pg-more" data-more></a><p class="pg-at"></p>';
  const next = box.firstChild, at = box.lastChild, said = document.createElement('p'), before = document.createElement('nav');
  said.className = 'vh'; said.setAttribute('aria-live', 'polite'); box.after(said);
  before.className = 'pager pg-before'; before.setAttribute('aria-label', `Earlier ${noun}`); before.hidden = true; above.before(before);
  let total = 0, filling = 0;
  const left = () => total - run().b * size;

  const near = 'IntersectionObserver' in window ? new IntersectionObserver(all => {
    if (all[all.length - 1].isIntersecting && left() > 0 && !filling && !box.contains(document.activeElement)) more();
  }, {rootMargin: '0px 0px 100% 0px'}) : null;
  // Look again, as if the end of the list had just come near: a page shorter than the distance looked ahead needs another.
  const look = () => { if (near) { near.unobserve(box); if (left() > 0) near.observe(box); } };
  box.addEventListener('focusout', () => setTimeout(look));
  next.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); more(); focus();
  });

  return {
    draw(n, grew){
      total = n;
      if (!grew) { filling = 0; said.textContent = ''; }
      const {a, b} = run(), from = (a - 1) * size + 1, to = Math.min(total, b * size);
      box.hidden = total <= size;
      next.hidden = left() <= 0;
      if (!next.hidden) { next.textContent = `Load ${Math.min(size, left())} more`; next.href = href(`${a}-${b + 1}`); }
      at.textContent = `${from}–${to} of ${total} ${noun}`;
      before.hidden = a <= 1;
      before.innerHTML = a > 1 ? `<p class="pg-at">Starting at number ${from} of ${total} ${esc(noun)}.</p><p><a href="${esc(href(a - 1))}" rel="prev">The ${size} before</a><a href="${esc(href(1))}">Start of the list</a></p>` : '';
      if (grew && !filling) said.textContent = `${to - (b - 1) * size} more ${noun}. ${to - from + 1} of ${total} shown.`;
      look();
    },
    async fill(b){
      const mine = filling = Math.random();
      while (run().b < b && left() > 0) {
        await new Promise(r => setTimeout(r));
        if (filling !== mine) return;       // the list was drawn afresh meanwhile
        more(true);
      }
      filling = 0; look();
    },
  };
}
