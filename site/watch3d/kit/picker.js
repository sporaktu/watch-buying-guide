// The picker for a watch's options (kit/options.js, which decides where each choice leads): a small panel with a row for
// each axis (metal, bezel, dial), and under the rows the reference and the full name. The page opens one beside the
// watch, and the stage has one of its own in full screen. Its look is .watch-opts in style.css.
//
// A choice may carry, besides its id and name:
//   swatch: '#rrggbb'   a dot of that colour. An axis with more than DOTS choices that all have one is a grid of dots,
//                       with the name of the one pointed at, or else the chosen one, on the line below.
//   phrase: string      the choice as a sentence says it ("Jubilee bracelet"). Left out, it is made from the name and the
//                       axis's: "Mint green" of "Dial" is "mint green dial", "White, Roman numerals" is "white dial with
//                       Roman numerals". A name that keeps its capital, or that the axis's name does not suit, needs one.

const DOTS = 4;

const and = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const choiceOf = (axis, model) => axis.choices.find((c) => c.id === model[axis.id]);

function phrase(axis, choice) {
  if (choice.phrase) return choice.phrase;
  const [name, ...more] = choice.name.split(', ');
  return `${name.charAt(0).toLowerCase()}${name.slice(1)} ${axis.name.toLowerCase()}${more.length ? ` with ${more.join(', ')}` : ''}`;
}

/** The model in words, axis by axis: "white Rolesor, fluted bezel, Jubilee bracelet, mint green dial". */
export function fullName(options, model) {
  return options.axes.map((a) => phrase(a, choiceOf(a, model))).join(', ');
}

/** What else a choice moved, or '': "This also changed the metal: now white Rolesor." */
export function movedWords(options, from, to, axis) {
  const moved = options.moved(from, to, axis);
  if (!moved.length) return '';
  return `This also changed the ${and(moved.map((a) => a.name.toLowerCase()))}: now ${and(moved.map((a) => phrase(a, choiceOf(a, to))))}.`;
}

/** What a screen reader is told once the watch wears the model: "Fluted bezel shown. This also ... Reference 126334-0009." */
export function shownWords(options, from, to, axis) {
  const a = options.axes.find((x) => x.id === axis);
  return [`${capital(phrase(a, choiceOf(a, to)))} shown.`, movedWords(options, from, to, axis), `Reference ${to.ref}.`].filter(Boolean).join(' ');
}

let made = 0;   // for ids no other picker on the page has

/**
 * @param {{ onPick(ref: string, words: string): Promise<boolean>, worn(): string | null, onClose(): void }} owner
 *        onPick: the reader chose this model; put it on the watch, and resolve as the stage's setModel does. words is what
 *                to tell a screen reader once it is on
 *        worn: the reference the watch wears now, to go back to when a change came to nothing
 *        onClose: the reader pressed the close button or Escape
 * @returns {{ el: HTMLElement, show(options, ref): void, focus(): void }}  show draws the options with ref chosen
 */
export function makePicker({ onPick, worn, onClose }) {
  const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const button = (cls, ...kids) => { const b = make('button', cls, ...kids); b.type = 'button'; return b; };
  const id = `watch-opts-${++made}`;

  const count = make('span');
  const close = button('wo-x', '×');
  close.setAttribute('aria-label', 'Close the options');
  close.addEventListener('click', () => onClose());
  const body = make('div', 'wo-body');
  const ref = make('p', 'wo-ref'), name = make('p', 'wo-name'), moved = make('p', 'wo-moved');
  const el = make('div', 'watch-opts', make('div', 'wo-head', make('p', '', 'Options', count), close), body, make('div', 'wo-foot', ref, name, moved));
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Options of the watch');
  el.hidden = true;

  let options = null, rows = [];
  // The model last asked for, not the one worn: a second press before the first change is done builds on the first.
  let at = null, asks = 0;

  const also = (c) => (c.also.length ? `also changes the ${and(c.also.map((x) => options.axes.find((a) => a.id === x).name.toLowerCase()))}` : '');
  /** The buttons of a row: only one is a tab stop, the chosen one unless the arrow keys have gone to another. */
  const stop = (row, on) => { for (const b of row.buttons) b.tabIndex = b === on ? 0 : -1; };
  const chosen = (row) => row.buttons.find((b) => b.getAttribute('aria-checked') === 'true');

  function build() {
    rows = options.axes.map((axis, n) => {
      const dots = axis.choices.length > DOTS && axis.choices.every((c) => c.swatch);
      const title = make('p', 'wo-axis', axis.name), set = make('div', dots ? 'wo-set wo-dots' : 'wo-set');
      title.id = `${id}-${n}`;
      set.setAttribute('role', 'radiogroup');
      set.setAttribute('aria-labelledby', title.id);
      const row = { axis, el: make('div', 'wo-row', title, set), buttons: null, under: null, key: null };
      if (dots) {
        row.under = make('p', 'wo-under'); row.key = make('p', 'wo-key', 'Paler dots change other parts too.');
        row.el.append(row.under, row.key);
      }
      row.buttons = axis.choices.map((c) => {
        const b = button('');
        b.setAttribute('role', 'radio');
        if (c.swatch) { const dot = make('span', 'wo-dot'); dot.style.backgroundColor = c.swatch; b.append(dot); }
        if (!dots) b.append(make('span', '', c.name, make('small')));
        b.addEventListener('click', () => press(axis.id, c.id));
        return b;
      });
      set.append(...row.buttons);
      const point = (ev) => { const b = ev.target.closest('button'); if (b) under(row, b); };
      set.addEventListener('pointerover', point);
      set.addEventListener('pointerleave', () => under(row));
      set.addEventListener('focusin', (ev) => { stop(row, ev.target); point(ev); });
      set.addEventListener('focusout', (ev) => { if (!set.contains(ev.relatedTarget)) { stop(row, chosen(row)); under(row); } });
      set.addEventListener('keydown', (ev) => arrows(row, ev));
      return row;
    });
    body.replaceChildren(...rows.map((r) => r.el));
    count.textContent = `${options.models.length} versions`;
    body.scrollTop = 0;
  }

  /** The line below a grid of dots: the name of the one pointed at, or of the chosen one. */
  function under(row, b = chosen(row)) {
    if (row.under && b) row.under.textContent = b.title;
  }

  function paint() {
    for (const row of rows) {
      const choices = options.row(at, row.axis.id);
      choices.forEach((c, n) => {
        const b = row.buttons[n], more = also(c);
        b.setAttribute('aria-checked', c.on ? 'true' : 'false');
        b.setAttribute('aria-label', more ? `${c.name}, ${more}` : c.name);
        b.title = more ? `${c.name}: ${more}` : c.name;
        b.classList.toggle('far', !!more);
        const small = b.querySelector('small');
        if (small) small.textContent = more;
      });
      if (row.key) row.key.hidden = !choices.some((c) => c.also.length);
      const here = row.buttons.find((b) => b === document.activeElement);
      stop(row, here || chosen(row));
      under(row, here);
    }
    ref.textContent = `Reference ${at.ref}`;
    name.textContent = capital(fullName(options, at));
  }

  function press(axis, value) {
    const from = at, to = options.choose(from, axis, value);
    if (to === from) return;
    at = to;
    moved.textContent = movedWords(options, from, to, axis);
    paint();
    const mine = ++asks, sold = options;
    el.setAttribute('aria-busy', 'true');
    const settle = (done) => {
      if (mine !== asks) return;   // a later press is on its way
      el.removeAttribute('aria-busy');
      if (!done && sold === options) show(options, worn());
    };
    onPick(to.ref, shownWords(options, from, to, axis)).then(settle, (err) => { settle(false); throw err; });
  }

  // The arrow keys go from choice to choice and Space or Enter picks one: picking on the way past, as radio buttons do in
  // a form, would build every version passed, and a paler one would change the other rows for good.
  function arrows(row, ev) {
    const n = row.buttons.indexOf(ev.target), last = row.buttons.length - 1;
    if (n < 0 || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const to = { ArrowRight: n === last ? 0 : n + 1, ArrowDown: n === last ? 0 : n + 1, ArrowLeft: n ? n - 1 : last, ArrowUp: n ? n - 1 : last, Home: 0, End: last }[ev.key];
    if (to === undefined) return;
    ev.preventDefault();
    row.buttons[to].focus();
  }
  // Nothing typed in the picker reaches the stage or the page: there the arrows change the watch and Escape leaves full screen.
  el.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); onClose(); } else if (/^Arrow/.test(ev.key)) ev.stopPropagation();
  });

  function show(sold, wornRef) {
    const to = sold.model(wornRef) || sold.first;
    if (sold !== options) { options = sold; at = null; build(); }
    if (to === at) return;
    at = to;
    asks++;   // a press still on its way was for another state of the watch
    el.removeAttribute('aria-busy');
    moved.textContent = '';
    paint();
  }

  return { el, show, focus: () => { const b = rows.length && chosen(rows[0]); if (b) b.focus({ preventScroll: true }); } };
}
