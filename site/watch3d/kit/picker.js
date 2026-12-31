// The picker for a watch's options (kit/options.js, which decides where each choice leads): a small panel with a row for
// each axis (metal, bezel, dial), and under the rows the reference and the full name. The page opens one beside the
// watch, and the stage has one of its own in full screen. Its look is .watch-opts in style.css.
//
// A choice may carry, besides its id and name:
//   swatch: '#rrggbb'   a dot of that colour. An axis with more than DOTS choices that all have one is a grid of dots,
//                       with the name of the one pointed at, or else the chosen one, above them.
//   group: string       in such a grid, a line of its own under this label for the choices next to each other that share
//                       it ("Roman numerals"): dots of one colour that differ in something else. The name still says it.
//   phrase: string      the choice as a sentence says it ("Jubilee bracelet"). Left out, it is made from the name and the
//                       axis's: "Mint green" of "Dial" is "mint green dial", "White, Roman numerals" is "white dial with
//                       Roman numerals". A name that keeps its capital, or that the axis's name does not suit, needs one.
//
// A choice the options mark hidden (kit/family.js: the size showing is not sold with it) is not shown, nor a group of dots
// that has no other.
import { SIZE } from './family.js';

const DOTS = 4;
const SHORT = 20;   // letters: names no longer than this stand two to a line in a list

const and = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const choiceOf = (axis, model) => axis.choices.find((c) => c.id === model[axis.id]);

function phrase(axis, choice) {
  if (choice.phrase) return choice.phrase;
  const [name, ...more] = choice.name.split(', ');
  return `${name.charAt(0).toLowerCase()}${name.slice(1)} ${axis.name.toLowerCase()}${more.length ? ` with ${more.join(', ')}` : ''}`;
}

/** The model in words, axis by axis: "white Rolesor, fluted bezel, Jubilee bracelet, mint green dial". without: an axis to
 *  leave out, for a sentence that has already said it (the watch's name says its size). A made-up version is told by its idea. */
export function fullName(options, model, without) {
  if (model.reimagined) return model.idea;
  return options.axes.filter((a) => a.id !== without).map((a) => phrase(a, choiceOf(a, model))).join(', ');
}

/** What a version goes by: "Reference 126334-0009", words that say the maker has none for one made up here, or '' when
 *  the watch declares no published references (options.refs: false) so its internal id is never printed as one. */
export const refName = (model) => (model.reimagined
  ? `Reimagined: not ${/^[AEIOU]/.test(model.brand) ? 'an' : 'a'} ${model.brand} reference`
  : model.noRef ? '' : `Reference ${model.ref}`);

/** A version in one line: "Reference 126334-0009: white Rolesor, ...", or only "Polished center links" when the watch
 *  publishes no references (refName is ''). */
export function modelLine(options, model, without) {
  const ref = refName(model), desc = fullName(options, model, without);
  return ref ? `${ref}${model.reimagined ? '.' : ':'} ${desc}` : capital(desc);
}

/** What else a choice moved, or '': "This also changed the metal: now white Rolesor." */
export function movedWords(options, from, to, axis) {
  const moved = options.moved(from, to, axis);
  if (!moved.length) return '';
  return `This also changed the ${and(moved.map((a) => a.name.toLowerCase()))}: now ${and(moved.map((a) => phrase(a, choiceOf(a, to))))}.`;
}

/** The same in short, for the panel, where the full name stands above it: "Also changed the metal." After a change of size
 *  it says why as well: "Not sold that way in 36 mm. Nearest: silver dial." */
function movedShort(options, from, to, axis) {
  const moved = options.moved(from, to, axis);
  if (axis === SIZE && moved.length) {
    return `Not sold that way in ${choiceOf(options.axes.find((a) => a.id === SIZE), to).name}. Nearest: ${moved.map((a) => phrase(a, choiceOf(a, to))).join(', ')}.`;
  }
  return moved.length ? `Also changed the ${and(moved.map((a) => a.name.toLowerCase()))}.` : '';
}

/** What a screen reader is told once the watch wears the model: "Fluted bezel shown. This also ... Reference 126334-0009." */
export function shownWords(options, from, to, axis) {
  const r = refName(to);
  if (to.reimagined) return `${r}. ${to.idea} shown.`;
  const a = options.axes.find((x) => x.id === axis);
  return [`${capital(phrase(a, choiceOf(a, to)))} shown.`, movedWords(options, from, to, axis), r && `${r}.`].filter(Boolean).join(' ');
}

let made = 0;   // for ids no other picker on the page has

/**
 * @param {{ onPick(ref: string, words: string): Promise<boolean>, worn(): string | null, onClose(): void, priceOf?(ref: string): string }} owner
 *        onPick: the reader chose this model; put it on the watch, and resolve as the stage's setModel does. words is what
 *                to tell a screen reader once it is on
 *        worn: the reference the watch wears now, to go back to when a change came to nothing
 *        onClose: the reader pressed the close button or Escape
 *        priceOf: what a reference costs, in a few words ('' while that is not known), to stand after it
 * @returns {{ el: HTMLElement, foot: HTMLElement, show(options, ref): void, focus(): void, priced(): void }}  show draws the options with ref
 *        chosen; priced asks for the price again, once prices are there;
 *        foot is the reference, its price and description, which the owner may put elsewhere
 */
export function makePicker({ onPick, worn, onClose, priceOf }) {
  const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const button = (cls, ...kids) => { const b = make('button', cls, ...kids); b.type = 'button'; return b; };
  const id = `watch-opts-${++made}`;

  const count = make('span');
  const close = button('wo-x', '×');
  close.setAttribute('aria-label', 'Close Configure watch');
  close.addEventListener('click', () => onClose());
  const body = make('div', 'wo-body');
  const ref = make('p', 'wo-ref'), name = make('p', 'wo-name'), moved = make('p', 'wo-moved');
  const foot = make('div', 'wo-foot', ref, name, moved);
  const el = make('div', 'watch-opts', make('div', 'wo-head', make('p', '', 'Configure watch', count), close), body, foot);
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Configure the watch');
  el.hidden = true;

  let options = null, rows = [], ours = null;   // ours: the made-up versions, under a heading of their own; null for a watch that has none
  // The model last asked for, not the one worn: a second press before the first change is done builds on the first.
  let at = null, asks = 0;

  /** The other axes a choice would move, by name, and the same as a note. */
  const others = (c) => and(c.also.map((x) => options.axes.find((a) => a.id === x).name.toLowerCase()));
  const also = (c) => (c.also.length ? `also changes the ${others(c)}` : '');
  /** The buttons that can be pressed now. */
  const open = (row) => row.buttons.filter((b) => !b.hidden);
  /** The buttons of a row: only one is a tab stop, the chosen one unless the arrow keys have gone to another. */
  const stop = (row, on) => { for (const b of row.buttons) b.tabIndex = b === on ? 0 : -1; };
  const chosen = (row) => row.buttons.find((b) => b.getAttribute('aria-checked') === 'true');
  const first = (row) => chosen(row) || open(row)[0];   // on a made-up version none of a row's choices is on

  function build() {
    rows = options.axes.map((axis, n) => {
      const dots = axis.choices.length > DOTS && axis.choices.every((c) => c.swatch);
      // Three names or more stand in columns, one or two: as wide as their words they would wrap differently each time a
      // note comes or goes, and move everything below them from under the pointer.
      const list = !dots && axis.choices.length > 2, two = list && axis.choices.every((c) => c.name.length <= SHORT);
      const title = make('p', 'wo-axis', axis.name), set = make('div', `wo-set${dots ? ' wo-lines' : ''}${list ? ' wo-list' : ''}${two ? ' wo-two' : ''}`);
      title.id = `${id}-${n}`;
      set.setAttribute('role', 'radiogroup');
      set.setAttribute('aria-labelledby', title.id);
      const row = { axis, el: make('div', 'wo-row', title, set), buttons: null, choices: [], named: null, key: null };
      if (dots) {
        row.named = make('p', 'wo-named'); row.key = make('p', 'wo-key');
        set.before(make('div', 'wo-top', title, row.named), row.key);
      }
      row.buttons = axis.choices.map((c) => {
        const b = button('');
        b.setAttribute('role', 'radio');
        if (c.swatch) { const dot = make('span', 'wo-dot'); dot.style.backgroundColor = c.swatch; b.append(dot); }
        if (!dots) b.append(make('span', '', c.name, make('small')));
        b.addEventListener('click', () => press(axis.id, c.id));
        return b;
      });
      if (!dots) set.append(...row.buttons);
      else axis.choices.forEach((c, i) => {
        if (!i || c.group !== axis.choices[i - 1].group) {
          if (c.group) set.append(make('p', 'wo-group', c.group));
          set.append(make('div', 'wo-dots'));
        }
        set.lastChild.append(row.buttons[i]);
      });
      const point = (ev) => { const b = ev.target.closest('button'); if (b) tell(row, b); };
      set.addEventListener('pointerover', point);
      set.addEventListener('pointerleave', () => tell(row));
      set.addEventListener('focusin', (ev) => { stop(row, ev.target); point(ev); });
      set.addEventListener('focusout', (ev) => { if (!set.contains(ev.relatedTarget)) { stop(row, first(row)); tell(row); } });
      set.addEventListener('keydown', (ev) => arrows(row, ev));
      return row;
    });
    ours = null;
    if (options.reimagined.length) {
      const title = make('p', 'wo-axis', 'Reimagined'), note = make('p', 'wo-note'), set = make('div', 'wo-set');
      title.id = `${id}-ours`; note.id = `${id}-note`;
      set.setAttribute('role', 'radiogroup'); set.setAttribute('aria-labelledby', title.id); set.setAttribute('aria-describedby', note.id);
      ours = { axis: { name: 'Reimagined' }, el: make('div', 'wo-row wo-ours', make('div', 'wo-ours-head', title, note), set), models: options.reimagined, note };
      ours.buttons = ours.models.map((m) => {
        const b = button('', make('span', '', m.idea, make('small', 'wo-mark', 'Reimagined')));
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-label', `${m.idea}. ${refName(m)}`);
        b.addEventListener('click', () => { if (m !== at) wear(m, '', shownWords(options, at, m)); });
        return b;
      });
      set.append(...ours.buttons);
      set.addEventListener('keydown', (ev) => arrows(ours, ev));
      set.addEventListener('focusin', (ev) => stop(ours, ev.target));
      set.addEventListener('focusout', (ev) => { if (!set.contains(ev.relatedTarget)) stop(ours, first(ours)); });
    }
    body.replaceChildren(...rows.map((r) => r.el), ...(ours ? [ours.el] : []));
    body.scrollTop = 0;
    below();
  }

  /** Above a grid of dots: the name of the one pointed at, or of the chosen one, and what else it would change. */
  function tell(row, b = chosen(row)) {
    if (!row.named) return;
    const c = b && row.choices[row.buttons.indexOf(b)], more = c ? also(c) : '';   // none is chosen on a made-up version
    row.named.textContent = c ? c.name : '';
    row.key.textContent = more ? `${capital(more)}.` : row.choices.some((x) => x.also.length) ? 'Small dots change other parts too.' : '';
  }

  /** Beside the title: how many versions there are, or, where the panel is too low for all the rows, which are further down. */
  function below() {
    if (!options) return;
    const made = ours && !ours.el.hidden ? open(ours).length : 0;   // those listed below: another size may have none
    const end = body.getBoundingClientRect().bottom - 30, out = body.clientHeight ? [...rows, ...(ours && !ours.el.hidden ? [ours] : [])].filter((r) => r.el.getBoundingClientRect().top > end) : [];
    count.textContent = out.length ? `Scroll for ${and(out.map((r) => r.axis.name.toLowerCase()))}` : `${options.models.length} versions${made ? `, ${made} reimagined` : ''}`;
  }
  body.addEventListener('scroll', below, { passive: true });
  new ResizeObserver(below).observe(body);

  function paint() {
    for (const row of rows) {
      const choices = row.choices = options.row(at, row.axis.id);
      choices.forEach((c, n) => {
        const b = row.buttons[n], more = also(c);
        b.hidden = !!c.hidden;
        b.setAttribute('aria-checked', c.on ? 'true' : 'false');
        b.setAttribute('aria-label', more ? `${c.name}, ${more}` : c.name);
        b.title = more ? `${c.name}: ${more}` : c.name;
        b.classList.toggle('far', !!more);
        const small = b.querySelector('small');
        // short, for half a line; a longer list would reach out of a phone's window, and stands in the label and the title
        if (small) small.textContent = c.also.length > 3 ? `changes ${c.also.length} other parts` : c.also.length > 1 ? `changes ${others(c)}` : more;
      });
      if (row.named) for (const set of row.el.querySelectorAll('.wo-dots')) {
        set.hidden = ![...set.children].some((b) => !b.hidden);
        const label = set.previousElementSibling;
        if (label && label.className === 'wo-group') label.hidden = set.hidden;
      }
      const here = open(row).find((b) => b === document.activeElement);
      stop(row, here || first(row));
      tell(row, here);
    }
    if (ours) {   // those of the size showing
      ours.models.forEach((m, n) => {
        ours.buttons[n].hidden = !!m.watch && m.watch !== at.watch;
        ours.buttons[n].setAttribute('aria-checked', m === at ? 'true' : 'false');
      });
      const shown = ours.models.find((m, n) => !ours.buttons[n].hidden);
      ours.el.hidden = !shown;
      if (shown) { ours.note.textContent = `Not made by ${shown.brand}. Our own take on this watch.`; stop(ours, open(ours).find((b) => b === document.activeElement) || first(ours)); }
    }
    priced();
    foot.title = name.textContent = capital(fullName(options, at));
    below();
  }

  function priced() {
    if (!at) return;
    const r = refName(at), cost = priceOf ? priceOf(at.ref) : '';
    foot.classList.toggle('wo-plain', !r);
    ref.hidden = !r && !cost;
    ref.textContent = r;
    if (cost) {
      const sp = make('span', 'wo-price');
      if (window.WBMUsd) window.WBMUsd.decorate(sp, cost); else sp.textContent = cost;
      ref.append(sp);
    }
  }

  const busy = (on) => { for (const e of [el, foot]) if (on) e.setAttribute('aria-busy', 'true'); else e.removeAttribute('aria-busy'); };

  function press(axis, value) {
    const from = at, to = options.choose(from, axis, value);
    if (to !== from) wear(to, movedShort(options, from, to, axis), shownWords(options, from, to, axis));
  }

  /** Puts a version on the watch. note: what else it changed, for the panel; words: what a screen reader is told once it is on. */
  function wear(to, note, words) {
    at = to;
    moved.textContent = note;
    paint();
    const mine = ++asks, sold = options;
    busy(true);
    const settle = (done) => {
      if (mine !== asks) return;   // a later press is on its way
      busy(false);
      if (!done && sold === options) show(options, worn());
    };
    onPick(to.ref, words).then(settle, (err) => { settle(false); throw err; });
  }

  // The arrow keys go from choice to choice and Space or Enter picks one: picking on the way past, as radio buttons do in
  // a form, would build every version passed, and a paler one would change the other rows for good.
  function arrows(row, ev) {
    const shown = open(row), n = shown.indexOf(ev.target), last = shown.length - 1;
    if (n < 0 || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const to = { ArrowRight: n === last ? 0 : n + 1, ArrowDown: n === last ? 0 : n + 1, ArrowLeft: n ? n - 1 : last, ArrowUp: n ? n - 1 : last, Home: 0, End: last }[ev.key];
    if (to === undefined) return;
    ev.preventDefault();
    shown[to].focus();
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
    busy(false);
    moved.textContent = '';
    paint();
  }

  return { el, foot, show, priced, focus: () => { const b = rows.length && first(rows[0]); if (b) b.focus({ preventScroll: true }); } };
}
