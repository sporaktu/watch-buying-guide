// The watches built in full 3D, in the order the watch lists show them. Loaded before dials.js and watch3d.js, which both
// read it: dials.js shows only these faces in the flat view (its list, Randomize and the face chosen on arrival), and
// watch3d.js opens these watches. face is the face's name in dials.js (its D[].n: the key of the stills, the pins and
// the ?dial= slugs, so it stays as it is); id is the watch's folder under site/watch3d/watches/; name is the real
// watch's, as both lists show it; builtBy names the model that built the watch (set it on every new row). A watch whose
// builtBy is not a Fable or Opus model is a lower-quality render: the loop at the end derives listName (the name with a
// marker, for the lists) and note (the sentence under the viewer) from it, so nothing else names those watches. Such a watch is also left out of every random choice (random: false).
// Captured once before any script calls history.pushState/replaceState, so root-relative fetches work from /watch/, /brand/, /map/.
if (typeof document !== 'undefined' && typeof location !== 'undefined') {
  window.WBM_BASE = new URL((document.documentElement.dataset.root || '') || './', location.href).pathname;
  // Anchor manifest/icon links to WBM_BASE so late fetches still resolve after history.replaceState/pushState.
  for (const el of document.querySelectorAll('link[rel="manifest"],link[rel="icon"],link[rel="apple-touch-icon"]')) {
    const h = el.getAttribute('href');
    if (h && !/^(?:https?:|\/\/|\/)/.test(h)) el.setAttribute('href', new URL(h, location.href).pathname);
  }
}
window.WBMWatches = [
  { face: 'Slide-rule chronograph', id: 'navitimer', name: 'Breitling Navitimer', builtBy: 'Claude Fable 5.2' },
  { face: 'Two-tone GMT', id: 'gmt-master-ii', name: 'Rolex GMT-Master II', builtBy: 'Claude Fable 5.2' },
  { face: 'Expedition 3-6-9', id: 'explorer', name: 'Rolex Explorer', builtBy: 'Claude Fable 5.2' },
  { face: 'Turquoise chronograph', id: 'black-bay-chrono', name: 'Tudor Black Bay Chrono Flamingo Blue', builtBy: 'Claude Fable 5.2' },
  { face: 'Silver Portugieser', id: 'portugieser-chrono', name: 'IWC Portugieser Chronograph', builtBy: 'Claude Fable 5.2' },
  { face: 'Slate dial, platinum bezel', id: 'yacht-master', name: 'Rolex Yacht-Master 40', builtBy: 'Claude Fable 5.2' },
  { face: 'Ivory pointer date', id: 'farer-pembroke-iii', name: 'Farer Pembroke III', builtBy: 'Claude Fable 5.2' },
  { face: 'Stacked lume numerals', id: 'farer-resolute-iii', name: 'Farer Resolute III', builtBy: 'Claude Fable 5.2' },
  { face: 'Left-handed green-black GMT', id: 'gmt-master-ii-126720vtnr', name: 'Rolex GMT-Master II 126720VTNR', builtBy: 'Gemini 4 Neon' },
  { face: 'Blue-grey sunray date', id: 'jlc-master-control-chronometre-date', name: 'Jaeger-LeCoultre Master Control Chronometre Date', builtBy: 'Claude Fable 5.2' },
  { face: 'Champagne diamond dial', id: 'datejust-126233', name: 'Rolex Datejust 36', builtBy: 'Muse Glimmer 1.5' },
  { face: 'Green lacquer baton dial, Sonnet', id: 'oyster-perpetual-41-sonnet', name: 'Rolex Oyster Perpetual 41 (Sonnet build)', builtBy: 'Claude Sonnet 5.5' },
  { face: 'Green lacquer double-baton', id: 'oyster-perpetual-124300', name: 'Rolex Oyster Perpetual 41', builtBy: 'Gemini Helium' },
  { face: 'Green lacquer, paired batons, Opus 5.6', id: 'oyster-perpetual-41-opus56', name: 'Rolex Oyster Perpetual 41 (Claude Opus 5.6 build)', builtBy: 'Claude Opus 5.6' },
];
for (const w of window.WBMWatches) {
  w.lowQuality = !!w.builtBy && !/\b(fable|opus)\b/i.test(w.builtBy);
  w.listName = w.lowQuality ? w.name + ' (lower-quality render)' : w.name;
  w.random = !w.lowQuality;   // may be chosen at random (on arrival, by Randomize); a lower-quality render is only ever picked by name
  w.note = w.lowQuality ? 'Lower-quality render, built by ' + w.builtBy + ' as a model comparison.' : '';
}
