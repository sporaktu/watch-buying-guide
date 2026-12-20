// The watches built in full 3D, in the order the watch lists show them. Loaded before dials.js and watch3d.js, which both
// read it: dials.js shows only these faces in the flat view (its list, Randomize and the face chosen on arrival), and
// watch3d.js opens these watches. face is the face's name in dials.js (its D[].n: the key of the stills, the pins and
// the ?dial= slugs, so it stays as it is); id is the watch's folder under site/watch3d/watches/; name is the real
// watch's, as both lists show it.
window.WBMWatches = [
  { face: 'Slide-rule chronograph', id: 'navitimer', name: 'Breitling Navitimer' },
  { face: 'Two-tone GMT', id: 'gmt-master-ii', name: 'Rolex GMT-Master II' },
  { face: 'Expedition 3-6-9', id: 'explorer', name: 'Rolex Explorer' },
  { face: 'Turquoise chronograph', id: 'black-bay-chrono', name: 'Tudor Black Bay Chrono Flamingo Blue' },
  { face: 'Silver Portugieser', id: 'portugieser-chrono', name: 'IWC Portugieser Chronograph' },
  { face: 'Slate dial, platinum bezel', id: 'yacht-master', name: 'Rolex Yacht-Master 40' },
  { face: 'Ivory pointer date', id: 'farer-pembroke-iii', name: 'Farer Pembroke III' },
  { face: 'Stacked lume numerals', id: 'farer-resolute-iii', name: 'Farer Resolute III' },
  { face: 'Left-handed green-black GMT', id: 'gmt-master-ii-126720vtnr', name: 'Rolex GMT-Master II 126720VTNR' },
  { face: 'Blue-grey sunray date', id: 'jlc-master-control-chronometre-date', name: 'Jaeger-LeCoultre Master Control Chronometre Date' },
  { face: 'Champagne diamond dial', id: 'datejust-126233', name: 'Rolex Datejust 36' },
];
