// What's new: the small link at the foot of the 3D section, and the notes it opens in a modal (data/releases.json, one entry per
// merge to main, newest first). The link shows a dot until the reader has opened the newest entry. Only the newest
// entry's id is needed for the dot, and data/index.json carries it; the notes themselves load the first time the link is
// pressed, or as soon as the pointer or the keyboard reaches it.
import { data, versions } from './data.js';
import { usdNodes } from './usd.js';

// Started by js/main.js once the page has loaded; returns a function that opens the notes.
export function start(){
  const btn = document.querySelector('#newsBtn');
  const box = document.querySelector('#news');
  const dot = document.querySelector('#newsDot');
  if (!btn || !box) return null;
  const KEY = 'wbm-news';
  let latest = null;
  const el = (tag, text, attrs) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    return n;
  };
  const day = d => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const entry = (parent, r) => {
    const h = el('h3'); h.append(...usdNodes(r.title));
    parent.append(el('time', day(r.date), {datetime: r.date}), h);
    if (r.notes && r.notes.length) {
      const ul = el('ul');
      for (const n of r.notes) { const li = el('li'); li.append(...usdNodes(n)); ul.append(li); }
      parent.append(ul);
    }
  };
  const close = el('button', '×', {type: 'button', class: 'news-close', 'aria-label': 'Close'});
  let filled = null;
  const fill = () => filled || (filled = data('releases').then(list => {
    if (!list.length) return false;
    latest = list[0].id;
    box.append(close, el('h2', "What's new"));
    entry(box, list[0]);
    if (list.length > 1) {
      const more = el('details');
      more.append(el('summary', `Earlier releases (${list.length - 1})`));
      for (const r of list.slice(1)) entry(more, r);
      box.append(more);
    }
    return true;
  }, e => { filled = null; console.error(e); return false; }));

  const seen = () => { try { return Number(localStorage.getItem(KEY)); } catch { return null; } };
  versions().then(v => { if (v.latest && dot) dot.hidden = seen() === v.latest; }, () => {});
  const set = async open => {
    if (open === box.open) return;
    if (!open) { box.close(); return; }
    if (!await fill() || box.open) return;
    box.showModal();
    btn.setAttribute('aria-expanded', 'true');
    if (dot) dot.hidden = true;
    try { localStorage.setItem(KEY, String(latest)); } catch { /* private mode: the dot simply returns next visit */ }
  };
  for (const ev of ['pointerenter', 'focus']) btn.addEventListener(ev, fill, {once: true});
  btn.addEventListener('click', () => set(true));
  close.addEventListener('click', () => set(false));
  // A click on the dimmed backdrop lands on the dialog element itself; clicks on its content land on children.
  box.addEventListener('click', e => { if (e.target === box) set(false); });
  // Fires for the close button, the backdrop and Escape alike; the browser returns focus to the link.
  box.addEventListener('close', () => btn.setAttribute('aria-expanded', 'false'));
  return () => set(true);
}
