// Small helpers shared by the page's modules.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Move the keyboard to an element that isn't normally focusable, without scrolling, for as long as it keeps focus.
export function quietFocus(el){
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) { el.tabIndex = -1; el.addEventListener('blur', () => el.removeAttribute('tabindex'), {once: true}); }
  el.focus({preventScroll: true});
}
// URL slug for a brand share page (matches tools/embeds.mjs).
export const brandSlug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// Base URL of the site (strips trailing index.html, query string, and hash).
export function shareBase(){
  const p = location.pathname.replace(/index\.html$/, '');
  return location.origin + (p.endsWith('/') ? p : p + '/');
}
// Copy text to clipboard with a textarea fallback, and briefly mark the clicked button as "Copied".
export async function copyLink(btn, url){
  let ok = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(url); ok = true; } } catch (e) {}
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = url; ta.style.cssText = 'position:fixed;top:-9999px;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
  if (!btn) return ok;
  if (!btn.dataset.label) btn.dataset.label = btn.textContent;
  btn.textContent = ok ? 'Copied' : 'Copy failed';
  btn.classList.toggle('copied', ok);
  clearTimeout(btn._copyTimer);
  btn._copyTimer = setTimeout(() => { btn.textContent = btn.dataset.label; btn.classList.remove('copied'); }, 1800);
  return ok;
}
