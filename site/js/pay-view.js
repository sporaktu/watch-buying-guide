// Draws what a watch costs (the sums are js/pay.js's) and the small window that sets the sales tax. An element made here
// keeps its price in its own data attributes, so every one on the page, copies included, is drawn again the moment the rate
// changes. Importing this file is enough to make that happen.

import { MAX_RATE, OFF, STATE_TAX, cleanTax, getTax, money, openWords, payFor, setTax, withTax } from './pay.js';

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null && k !== '')); return e; };
const FIELDS = ['amount', 'currency', 'state', 'by', 'duty', 'about'];
const priceIn = (el) => {
  const d = el.dataset;
  return { amount: Number(d.amount), currency: d.currency, state: d.state, by: d.by, duty: d.duty, about: d.about === 'true' };
};

/** The button that opens the sales tax window. */
export function taxButton(words = 'Change tax') {
  const b = make('button', 'pay-edit', words);
  b.type = 'button'; b.dataset.taxEdit = '';
  return b;
}

/** Draws the element again from its price and the rate in use. */
export function paint(el) {
  const sum = payFor(priceIn(el)), as = el.dataset.pay, tax = getTax();
  el.hidden = !sum;
  if (!sum) return el.replaceChildren();
  const abroad = sum.total == null;
  el.classList.toggle('pay-open', abroad);
  const why = !abroad ? '' : sum.why === 'paid' ? 'The maker says import duty is in this price. Its pages disagree on sales tax, so there is no total yet.'
    : sum.why === 'duty' ? 'No total yet. Import duty comes on top of this price, as does sales tax.'
    : `No total yet. This is the maker’s price in ${sum.currency}: import duty and sales tax come on top.`;
  if (as === 'row') return el.replaceChildren(abroad ? openWords(sum) : `${money(sum.total)} ${withTax(tax)}`);
  if (as === 'line') {
    return el.replaceChildren(...(abroad ? [openWords(sum)] : [make('b', '', money(sum.total)), ` ${withTax(tax)} `, taxButton('Change')]));
  }
  if (abroad) return el.replaceChildren(make('span', 'pay-fine', why));
  const [t] = sum.lines;
  return el.replaceChildren(
    make('span', 'pay-fine', `+ ${money(t.amount)} ${t.label} `, taxButton('Change')),
    make('span', 'pay-total', make('b', '', money(sum.total)), ' estimated total'),
    make('span', 'pay-fine', sum.notes.join(' ')),
  );
}

/** An element that says what a price comes to: as 'block' (the sum in lines), 'line' or 'row'. null where there is nothing to say. */
export function payNode(price, as = 'block') {
  if (OFF || !payFor(price)) return null;
  const el = make(as === 'block' ? 'div' : 'span', `pay pay-${as}`);
  el.dataset.pay = as;
  for (const k of FIELDS) if (price[k]) el.dataset[k] = String(price[k]);
  paint(el);
  return el;
}

/** For the dark room, which lays its own figures out: { total: '$3,822' | '', added: '+$147 Georgia tax, 4%' | what is
 *  still to be added }, or null where there is nothing to say. */
export function payParts(price) {
  const sum = !OFF && payFor(price);
  if (!sum) return null;
  if (sum.total == null) return { total: '', added: openWords(sum) };
  const tax = getTax();
  return { total: money(sum.total), rate: tax.rate, added: `+${money(sum.lines[0].amount)} ${tax.name && tax.rate ? `${tax.name} ` : ''}tax, ${tax.rate}%` };
}

/** The note a list of totals carries: whose tax they include, and the way to change it. */
export function taxNote() {
  if (OFF) return null;
  const el = make('p', 'pay-note');
  el.dataset.taxNote = '';
  paintNote(el);
  return el;
}
function paintNote(el) {
  const tax = getTax();
  el.replaceChildren(`Totals are estimates with ${tax.name ? `${tax.name} ` : ''}sales tax at ${tax.rate}%. `, taxButton('Change'));
}

export function repaint(root = document) {
  for (const el of root.querySelectorAll('[data-pay]')) paint(el);
  for (const el of root.querySelectorAll('[data-tax-note]')) paintNote(el);
}

// ---- The window: a rate, a name for it, and nothing sent anywhere.
let box = null;
function makeBox() {
  const rate = make('input'); Object.assign(rate, { type: 'number', min: '0', max: String(MAX_RATE), step: '0.001', inputMode: 'decimal', required: true, name: 'rate' });
  const name = make('input'); Object.assign(name, { type: 'text', maxLength: 32, name: 'name', autocomplete: 'off', placeholder: 'Your county, for example' });
  const button = (cls, words, type = 'button') => { const b = make('button', cls, words); b.type = type; return b; };
  const usual = button('', `${STATE_TAX.name} state only, ${STATE_TAX.rate}%`), none = button('', 'No tax'), shut = button('', 'Close'), save = button('pay-save', 'Save', 'submit');
  const form = make('form', '',
    make('h2', '', 'Your sales tax'),
    make('label', '', 'Your county’s rate, percent', rate),
    make('label', '', 'Name (optional)', name),
    make('p', '', 'Kept in this browser only.'),
    make('div', 'pay-acts', save, usual, none, shut));
  const el = make('dialog', 'pay-dlg', form);
  el.setAttribute('aria-label', 'Your sales tax');
  const fill = (t) => { rate.value = String(t.rate); name.value = t.name; };
  usual.addEventListener('click', () => { setTax(STATE_TAX); el.close(); });
  none.addEventListener('click', () => { setTax({ rate: 0, name: '' }); el.close(); });
  shut.addEventListener('click', () => el.close());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const next = cleanTax({ rate: rate.value.trim() === '' ? NaN : Number(rate.value), name: name.value });
    if (next) { setTax(next); el.close(); } else rate.focus();
  });
  // The page's own keys (arrows step through watches) must not hear what is typed here.
  for (const type of ['keydown', 'keyup', 'pointerdown', 'wheel']) el.addEventListener(type, (e) => e.stopPropagation());
  el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === el) el.close(); });   // a press on the shade
  return { el, fill };
}
export function openTax() {
  if (!box) box = makeBox();
  (document.fullscreenElement || document.body).append(box.el);
  box.fill(getTax());
  if (!box.el.open) box.el.showModal();
}

if (!OFF) {
  // On the way down, so that a list or a panel that keeps its presses to itself still lets this one through.
  addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-tax-edit]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    openTax();
  }, true);
  document.addEventListener('wbm-tax', () => repaint());
}
