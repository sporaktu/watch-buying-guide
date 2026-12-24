// Small helpers shared by the page's modules.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Move the keyboard to an element that isn't normally focusable, without scrolling, for as long as it keeps focus.
export function quietFocus(el){
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) { el.tabIndex = -1; el.addEventListener('blur', () => el.removeAttribute('tabindex'), {once: true}); }
  el.focus({preventScroll: true});
}
// Which page this is: an id in pages.js, or 'brand' for a brand's own page. A watch's page is 'home'.
export const PAGE = document.documentElement.dataset.page || 'home';
// Site base path (e.g. "/" locally or on a custom domain, or "/<repo>/" on GitHub Pages), captured by go.js before any history change.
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
  return { kind: 'page' };
}
// Platform-neutral share glyph (box with arrow up), inline SVG with no external asset.
export const SHARE_ICON = '<svg class="share-ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 13v7h14v-7"/></svg>';
// Whether the browser can open the native share sheet for this { title, text, url } payload.
export function canShareData(data){
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare === 'function') {
    try { return !!navigator.canShare(data); } catch (e) { return false; }
  }
  return true;
}
// Label + accessible name for a Share/Copy control based on native share-sheet support.
export function shareMeta(target){
  const native = canShareData({ title: target, text: target, url: location.href });
  const label = native ? 'Share' : 'Copy link';
  const name = native ? `Share ${target}` : `Copy link to ${target}`;
  return { native, label, name };
}
// Close any open manual-copy fallback popover.
let openPop = null;
function closePop(){
  if (!openPop) return;
  const { el, cleanup } = openPop;
  openPop = null;
  cleanup();
  el.remove();
}
// Small fallback field when the browser refuses the clipboard: shows the address pre-selected for manual copy.
export function showCopyFallback(anchor, url, host){
  closePop();
  const el = document.createElement('div');
  el.className = 'share-pop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Copy this link');
  el.innerHTML = '<div class="share-pop-bar"><span class="share-pop-lbl">Copy this link</span><button type="button" class="share-pop-x" aria-label="Close">×</button></div>'
    + '<input type="text" class="share-pop-in" readonly aria-label="Shareable link">';
  const inp = el.querySelector('.share-pop-in');
  inp.value = url;
  const close = el.querySelector('.share-pop-x');
  if (host) {
    el.classList.add('in-stage');
    host.append(el);
  } else {
    document.body.append(el);
    const r = anchor.getBoundingClientRect();
    const w = Math.min(360, innerWidth - 24);
    el.style.width = w + 'px';
    const left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
    const roomBelow = innerHeight - r.bottom - 12;
    const h = el.offsetHeight || 78;
    const top = roomBelow >= h ? r.bottom + 8 : Math.max(12, r.top - h - 8);
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); closePop(); if (anchor && anchor.focus) anchor.focus({ preventScroll: true }); } };
  const onDown = e => { if (!el.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) closePop(); };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onDown, true);
  close.addEventListener('click', () => { closePop(); if (anchor && anchor.focus) anchor.focus({ preventScroll: true }); });
  openPop = { el, cleanup: () => { document.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onDown, true); } };
  inp.focus({ preventScroll: true });
  inp.select();
  try { inp.setSelectionRange(0, url.length); } catch (e) {}
}
// Briefly show "Link copied" on the button (its .share-lbl if present, else textContent).
function flashCopied(btn){
  const slot = btn.querySelector('.share-lbl') || btn;
  if (!btn.dataset.label) btn.dataset.label = slot.textContent;
  slot.textContent = 'Link copied';
  btn.classList.add('copied');
  clearTimeout(btn._copyTimer);
  btn._copyTimer = setTimeout(() => { slot.textContent = btn.dataset.label; btn.classList.remove('copied'); }, 1800);
}
// Copy text to clipboard with execCommand fallback, and show a selectable field if the browser refuses both.
export async function copyLink(btn, url, opts = {}){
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
  if (ok) {
    closePop();
    flashCopied(btn);
    if (opts.onStatus) opts.onStatus('Link copied.');
  } else {
    showCopyFallback(btn, url, opts.host);
    if (opts.onStatus) opts.onStatus('Your browser blocked the copy. The link is selected, so you can copy it yourself.');
  }
  return ok;
}
// Share via the native Web Share sheet when supported (called synchronously to keep the user gesture); otherwise copy.
export function shareLink(btn, data, opts = {}){
  if (canShareData(data)) {
    let p;
    try { p = navigator.share(data); } catch (err) {
      if (err && err.name === 'AbortError') return Promise.resolve('aborted');
      return copyLink(btn, data.url, opts).then(ok => ok ? 'copied' : 'fallback');
    }
    return Promise.resolve(p).then(() => 'shared', err => {
      if (err && err.name === 'AbortError') return 'aborted';
      return copyLink(btn, data.url, opts).then(ok => ok ? 'copied' : 'fallback');
    });
  }
  return copyLink(btn, data.url, opts).then(ok => ok ? 'copied' : 'fallback');
}
