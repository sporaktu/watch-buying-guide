// Words that go with a 3D picture wherever it is shown, over the picture itself, where no control of the page closes
// them or cuts them off. A made-up version (docs/watch3d-reimagined.md) says whose product it is not.

/** What to say over a picture of this model (an entry of about.models or about.reimagined), or '' for nothing. */
export const markWords = (model) => (model && model.reimagined ? `Not a ${model.brand} product` : '');

/** The mark as an element, to add to a positioned box that holds a picture. say(words) sets it; '' takes it away. */
export function pictureMark() {
  const el = document.createElement('p');
  el.className = 'w3-mark';
  el.hidden = true;
  // Its own looks, so it reads the same over the light ground, the dark rooms and the compare view.
  el.style.cssText = 'position:absolute;z-index:2;left:50%;top:var(--w3-mark-top,auto);bottom:var(--w3-mark-bottom,calc(var(--w3-line-bottom,6px) + 20px));transform:translateX(-50%);margin:0;padding:2px 8px;'
    + 'max-width:calc(100% - 12px);box-sizing:border-box;width:max-content;text-align:center;font:500 12px/1.35 Jost,sans-serif;'
    + 'color:#fff;background:rgba(24,24,26,.82);border-radius:3px;pointer-events:none';
  const say = (words) => {
    if (el.textContent !== words) el.textContent = words;
    el.hidden = !words;
    el.style.display = words ? '' : 'none';
  };
  say('');
  return { el, say };
}

export const UNOFFICIAL = 'Unofficial. Not affiliated with any brand shown';

/** The line that goes with every 3D picture, small, at its foot. As pictureMark, its words already said. */
export function unofficialLine() {
  const { el, say } = pictureMark();
  el.classList.add('w3-unofficial');
  el.style.cssText = 'position:absolute;z-index:2;left:50%;top:var(--w3-line-top,auto);bottom:var(--w3-line-bottom,6px);transform:translateX(-50%);margin:0;padding:1px 6px;'
    + 'max-width:calc(100% - 12px);box-sizing:border-box;width:max-content;text-align:center;font:400 11px/1.35 Jost,sans-serif;'
    + 'color:#fff;background:rgba(24,24,26,.82);border-radius:3px;pointer-events:none';
  const shown = (on) => { say(on ? UNOFFICIAL : ''); };
  return { el, shown };
}
