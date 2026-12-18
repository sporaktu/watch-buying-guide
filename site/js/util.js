// Small helpers shared by the page's modules.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Move the keyboard to an element that isn't normally focusable, without scrolling, for as long as it keeps focus.
export function quietFocus(el){
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) { el.tabIndex = -1; el.addEventListener('blur', () => el.removeAttribute('tabindex'), {once: true}); }
  el.focus({preventScroll: true});
}
