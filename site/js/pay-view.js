// Draws what a watch costs (the sums are js/pay.js's) and the small window that sets the sales tax. An element made here
// keeps its price in its own data attributes, so every one on the page, copies included, is drawn again the moment the rate
// changes. Importing this file is enough to make that happen.

import { data } from './data.js';
import { MAX_RATE, OFF, STATE_TAX, cleanTax, coins, dayWords, getTax, money, openWords, payFor, setBooks, setTax, sumWords, useWords, whole, wholeLines, withTax } from './pay.js';
import { startRates } from './usd.js';
import { keyboard, watchKeyboard } from './keyboard.js';

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null && k !== '')); return e; };
const FIELDS = ['amount', 'currency', 'state', 'by', 'about', 'direct', 'offer', 'vat'];
const NUMBERS = ['amount', 'offer', 'vat'];
const priceIn = (el) => Object.fromEntries(FIELDS.filter((k) => el.dataset[k]).map((k) => [k, NUMBERS.includes(k) ? Number(el.dataset[k]) : k === 'about' ? el.dataset[k] === 'true' : el.dataset[k]]));
const keep = (el, price) => { for (const k of FIELDS) if (price[k]) el.dataset[k] = String(price[k]); };

// The duty rates and the exchange rates, which only a price bought from abroad needs. Without them such a price says nothing.
export const ready = typeof document === 'undefined' || OFF ? Promise.resolve()
  : Promise.all([data('duties'), startRates()]).then(([duties, rates]) => setBooks({ duties, rates }), (e) => { console.warn('No duty rates.', e); });

/** The button that opens the sales tax window. */
export function taxButton(words = 'Change tax') {
  const b = make('button', 'pay-edit', words);
  b.type = 'button'; b.dataset.taxEdit = '';
  return b;
}

/** The button that shows a total's lines. */
export function sumButton(price, words = 'How it adds up') {
  const b = make('button', 'pay-edit', words);
  b.type = 'button'; b.dataset.paySum = '';
  keep(b, price);
  return b;
}

const signed = (n) => `${n < 0 ? '−' : '+'} ${money(Math.abs(n))}`;

/** Draws the element again from its price and the rate in use. */
export function paint(el) {
  const sum = payFor(priceIn(el)), as = el.dataset.pay, tax = getTax();
  el.hidden = !sum || sum.why === 'loading';
  if (el.hidden) return el.replaceChildren();
  const open = sum.total == null;
  el.classList.toggle('pay-open', open);
  // Cents only in "How it adds up" (data-exact): every other total, and a card's lines, are in whole dollars.
  const head = el.dataset.exact ? money : whole;
  if (as === 'row') return el.replaceChildren(sumWords(sum, tax));
  if (as === 'line') {
    return el.replaceChildren(...(open ? [openWords(sum)] : [make('b', '', whole(sum.total)), ` ${sumWords(sum, tax).replace(`${whole(sum.total)} `, '')} `, sum.use ? null : taxButton('Change')].filter(Boolean)));
  }
  if (open) return el.replaceChildren(make('span', 'pay-fine', sum.why === 'norate' ? 'No total: there is no exchange rate fresh enough to work one out.' : 'No total: this price is not what a buyer in the US pays.'));
  const f = sum.from, shown = el.dataset.exact ? sum : wholeLines(sum);
  return el.replaceChildren(
    // The sum starts from the price: converted, or, in "How it adds up", a seller's dollar price (a card has it above).
    ...(f ? [make('span', 'pay-fine', `${coins(f.amount, f.currency)} is ${money(shown.base)} at the European Central Bank’s rate of ${dayWords(f.date)}`)]
      : el.dataset.exact && sum.seller ? [make('span', 'pay-fine', `${money(sum.base)}, ${sum.seller.name}’s price`)] : []),
    ...shown.lines.map((l) => make('span', 'pay-fine', `${signed(l.amount)} ${l.label}`, l.id === 'tax' ? ' ' : null, l.id === 'tax' ? taxButton('Change') : null)),
    make('span', 'pay-total', make('b', '', head(sum.total)), ' estimated total'),
    ...(sum.offer ? [make('span', 'pay-offer', make('b', '', head(sum.offer.total)), ` ${sum.offer.words}`)] : []),
    make('span', 'pay-fine', sum.notes.join(' ')),
    // Last, under everything that is added: the tax nobody takes at the till.
    ...(sum.use ? [make('span', 'pay-fine pay-use', useWords(sum, tax), ' ', taxButton('Change'))] : []),
  );
}

/** An element that says what a price comes to: as 'block' (the sum in lines), 'line' or 'row'. null where there is nothing to say. */
export function payNode(price, as = 'block') {
  if (OFF || !payFor(price)) return null;
  const el = make(as === 'block' ? 'div' : 'span', `pay pay-${as}`);
  el.dataset.pay = as;
  keep(el, price);
  paint(el);
  return el;
}

/** For the dark room, which lays its own figures out: { total: '$3,822' | '', added, rate, bar, offer, sum, change }, or null
 *  where there is nothing to say. added says what is in the total, or why there is none; sum that there are lines to show;
 *  change that the rate is in the total, so the way to change it stands beside it. */
export function payParts(price) {
  const sum = !OFF && payFor(price);
  if (!sum || sum.why === 'loading') return null;
  if (sum.total == null) return { total: '', added: openWords(sum) };
  const tax = getTax(), whose = tax.name && tax.rate ? `${tax.name} ` : '', s = sum.seller, unknown = !!s && s.duty === 'unknown';
  const t = sum.lines.find((l) => l.id === 'tax'), fees = sum.lines.some((l) => l.id === 'fees');
  const duty = !s ? '' : sum.estimate ? `incl. duty estimate${fees ? ' and fees' : ''}; `
    : s.duty === 'included' ? `duty included, says ${s.name}; ` : '';
  const said = sum.use ? `no sales tax added${unknown ? '; duty not known' : ''}`
    : s ? `${tax.rate}% ${whose}sales tax collected at checkout${s.duty === 'included' ? '' : `, says ${s.name}`}${unknown ? '; duty not known' : ''}`
      : `+${whole(t.amount)} ${whose}tax, ${tax.rate}%`;
  return {
    total: whole(sum.total), rate: tax.rate, added: duty + said, sum: !!s, change: !sum.use,
    bar: sum.estimate ? 'est. with duty' : unknown ? `${sum.use ? 'before' : 'with'} tax, duty not known` : sum.use ? 'duty included' : 'with tax',
    offer: sum.offer ? `or ${whole(sum.offer.total)} ${sum.offer.words}` : '',
  };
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
  el.replaceChildren(`Totals are estimates, with ${tax.name ? `${tax.name} ` : ''}sales tax at ${tax.rate}% where the seller collects it. `, taxButton('Change'));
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
// With a phone's keyboard up for one of its fields, the window stands at the top of what is left, no taller than it, and
// scrolls to the field.
function fitTax() {
  const el = box.el, field = document.activeElement, typing = field.tagName === 'INPUT' && el.contains(field);
  const room = el.open && typing && keyboard();
  el.classList.toggle('kb', !!room);
  if (!room) { el.style.top = el.style.bottom = el.style.maxHeight = ''; return; }
  Object.assign(el.style, { top: `${room.top}px`, bottom: 'auto', maxHeight: `${room.height}px` });
  const r = field.closest('label').getBoundingClientRect(), over = r.bottom + 8 - (room.top + room.height);
  if (over > 0) el.scrollTop += over;
}
export function openTax() {
  if (!box) {
    box = makeBox();
    let stop = null;
    box.el.addEventListener('focusin', () => { stop = stop || watchKeyboard(fitTax); fitTax(); });
    box.el.addEventListener('focusout', () => setTimeout(fitTax, 250));
    box.el.addEventListener('close', () => { if (stop) stop(); stop = null; box.el.scrollTop = 0; fitTax(); });
  }
  (document.fullscreenElement || document.body).append(box.el);
  box.fill(getTax());
  if (!box.el.open) box.el.showModal();
}

let sheet = null;
export function openSum(price) {
  if (!sheet) {
    const shut = make('button', '', 'Close'); shut.type = 'button'; shut.autofocus = true;
    const body = make('div'), el = make('dialog', 'pay-dlg pay-sheet', make('h2', '', 'How it adds up'), body, make('div', 'pay-acts', shut));
    el.setAttribute('aria-label', 'How it adds up');
    shut.addEventListener('click', () => el.close());
    for (const type of ['keydown', 'keyup', 'pointerdown', 'wheel']) el.addEventListener(type, (e) => e.stopPropagation());
    el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === el) el.close(); });
    sheet = { el, body };
  }
  (document.fullscreenElement || document.body).append(sheet.el);
  const lines = payNode(price);
  if (lines) { lines.dataset.exact = '1'; paint(lines); }
  sheet.body.replaceChildren(...[lines].filter(Boolean));
  if (!sheet.el.open) sheet.el.showModal();
}

if (!OFF) {
  // On the way down, so that a list or a panel that keeps its presses to itself still lets this one through.
  addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-tax-edit], [data-pay-sum]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.paySum === undefined) openTax(); else openSum(priceIn(b));
  }, true);
  document.addEventListener('wbm-tax', () => repaint());
}
