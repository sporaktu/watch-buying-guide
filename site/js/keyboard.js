// What a phone's on-screen keyboard leaves of the window. iOS Safari, and Chrome on Android, lay the keyboard over the
// page: nothing in CSS moves for it (not vh, not dvh, not a fixed bottom edge). Only window.visualViewport gets shorter,
// and iOS may pan it down. Checked by tools/keyboard-check.mjs.

const vv = window.visualViewport;
const finger = matchMedia('(pointer:coarse)');
const rest = {};   // the window's height with no keyboard, by its width: some installed apps shrink the page itself
const note = () => { const e = document.documentElement; return (rest[e.clientWidth] = Math.max(rest[e.clientWidth] || 0, e.clientHeight)); };
note();

/** The part of the window above the keyboard, { top, height } as CSS pixels for something fixed, or null with no keyboard
 *  up. A mouse never brings one, and a pinched-in page is left alone. A browser's own bars take well under 150 px. */
export function keyboard() {
  if (!vv || !finger.matches) return null;
  const full = note();
  return vv.scale < 1.01 && full - vv.height > 150 ? { top: vv.offsetTop, height: vv.height } : null;
}

/** Calls fn whenever what the keyboard leaves changes, and once more a moment later: iOS can report a figure late.
 *  Returns the way to stop. */
export function watchKeyboard(fn) {
  if (!vv) return () => {};
  let later = 0;
  const on = () => { fn(); clearTimeout(later); later = setTimeout(fn, 250); };
  vv.addEventListener('resize', on); vv.addEventListener('scroll', on); addEventListener('resize', on);
  return () => { clearTimeout(later); vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); removeEventListener('resize', on); };
}
