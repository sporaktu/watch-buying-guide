// Small helpers shared by the page's modules.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Move the keyboard to an element that isn't normally focusable, without scrolling, for as long as it keeps focus.
export function quietFocus(el){
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) { el.tabIndex = -1; el.addEventListener('blur', () => el.removeAttribute('tabindex'), {once: true}); }
  el.focus({preventScroll: true});
}
// Site base path (e.g. "/" locally or "/watch-buying-guide/" on GitHub Pages), captured before any history change.
export const SITE_BASE = window.WBM_BASE || new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
// URL slug for a brand share page (matches tools/embeds.mjs).
export const brandSlug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// Base URL of the site (always ends with '/').
export const shareBase = () => location.origin + SITE_BASE;
// Path relative to SITE_BASE (e.g. "watch/navitimer/", "brand/formex/", "map/", or "").
export const relPath = (pathname = location.pathname) => pathname.startsWith(SITE_BASE) ? pathname.slice(SITE_BASE.length) : '';
// Parse the current (or given) pathname into a share route.
export function parseSharePath(pathname = location.pathname){
  const r = relPath(pathname);
  let m;
  if ((m = /^watch\/([a-z0-9-]+)\/?$/.exec(r))) return { kind: 'watch', id: m[1] };
  if ((m = /^brand\/([a-z0-9-]+)\/?$/.exec(r))) return { kind: 'brand', slug: m[1] };
  if (/^map\/?$/.test(r)) return { kind: 'map' };
  return { kind: 'home' };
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
