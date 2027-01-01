// The watches built in full 3D, in the order the watch lists show them. Loaded before dials.js and watch3d.js, which both
// read it: dials.js shows only these faces in the flat view (its list, Randomize and the face chosen on arrival), and
// watch3d.js opens these watches. face is the face's name in dials.js (its D[].n: the key of the stills, the pins and
// the ?dial= slugs, so it stays as it is); id is the watch's folder under site/watch3d/watches/; name is the real
// watch's; builtBy names the model that built the watch (set it on every new row).
//
// benchmark, on a watch built to compare models, names its group in data/benchmarks.json. The Benchmarks page shows every
// one of those; the watch lists and the random choice show only the one WBMFeatured names for the group, under the plain
// name, and a group it doesn't name shows none. The others still open from their own addresses (watch/<id>/, ?dial=).
// To change which build the site features, change the id in WBMFeatured: nothing else, and no file to rebuild.
//
// A watch whose builtBy is not a Fable or Opus model is a lower-quality render, labelled so where it appears and never
// chosen at random; the featured build of a benchmark is the exception, whatever built it. The loop at the end works all
// of this out, so no other file names a model or a build.
//
// WBMFamilies: watches that are one model in several sizes. The lists show a family as one line, under its own name, and
// the Configure panel has the size as its first choice (watch3d/kit/family.js). Each size is a watch of its own below, with
// its own folder, address, share page and name. The first size is the one the line opens and the one a random choice may
// land on. To add a size, add its row to WBMWatches and its id here; its about.options must have the same axes as the
// others', and a choice two sizes share must have the same id and name in both.

// The site's root is worked out by go.js, before anything changes the address. The 3D watch changes it to one at another depth
// (/watch/<id>/), so the page's links to the other pages are made whole first.
if (typeof document !== 'undefined' && typeof location !== 'undefined') {
  for (const el of document.querySelectorAll('.jump a')) el.setAttribute('href', new URL(el.getAttribute('href'), location.href).pathname);
}
// The one build of each benchmark that the watch lists show.
window.WBMFeatured = { op41: 'oyster-perpetual-41-opus56', other: 'datejust-36-126233' };
window.WBMFamilies = [
  { id: 'datejust', name: 'Rolex Datejust', sizes: [
    { watch: 'datejust-41-126300', name: '41 mm' },
    { watch: 'datejust-36-126233', name: '36 mm' },
    { watch: 'lady-datejust-28-279174', name: '28 mm' },
  ] },
  { id: 'santos-de-cartier', name: 'Cartier Santos', sizes: [
    { watch: 'cartier-santos', name: '39.8 mm' },
    { watch: 'cartier-santos-medium', name: '35.1 mm' },
  ] },
  { id: 'tudor-royal', name: 'Tudor Royal', sizes: [
    { watch: 'tudor-royal-gold', name: '40 mm' },
    { watch: 'tudor-royal-36', name: '36 mm' },
    { watch: 'tudor-royal-30', name: '30 mm' },
  ] },
  { id: 'rolex-land-dweller', name: 'Rolex Land-Dweller', sizes: [
    { watch: 'land-dweller-40-127334', name: '40 mm' },
    { watch: 'land-dweller-36-127234', name: '36 mm' },
  ] },
  { id: 'oyster-perpetual', name: 'Rolex Oyster Perpetual', sizes: [
    { watch: 'oyster-perpetual-41-opus56', name: '41 mm' },
    { watch: 'oyster-perpetual-36', name: '36 mm' },
  ] },
  { id: 'rolex-explorer', name: 'Rolex Explorer', sizes: [
    { watch: 'explorer', name: '36 mm' },
    { watch: 'explorer-40-224270', name: '40 mm' },
  ] },
  { id: 'rolex-yacht-master', name: 'Rolex Yacht-Master', sizes: [
    { watch: 'yacht-master', name: '40 mm' },
    { watch: 'yacht-master-37-268622', name: '37 mm' },
    { watch: 'yacht-master-42-226627', name: '42 mm' },
  ] },
  { id: 'ranger', name: 'Tudor Ranger', sizes: [
    { watch: 'ranger-79950', name: '39 mm' },
    { watch: 'ranger-36-79930', name: '36 mm' },
  ] },
  { id: 'hermes-heure-h', name: 'Hermès Heure H', sizes: [
    { watch: 'hermes-heure-h-25', name: '25 mm' },
    { watch: 'hermes-heure-h-21', name: '21 mm' },
    { watch: 'hermes-heure-h-30', name: '30 mm' },
    { watch: 'hermes-heure-h-34', name: '34 mm' },
  ] },
  { id: 'constellation', name: 'Omega Constellation', sizes: [
    { watch: 'constellation-28', name: '28 mm' },
    { watch: 'constellation-29', name: '29 mm' },
    { watch: 'constellation-25', name: '25 mm' },
  ] },
  { id: 'cape-cod', name: 'Hermès Cape Cod', sizes: [
    { watch: 'cape-cod-31', name: '31 mm' },
    { watch: 'cape-cod-37', name: '37 mm' },
    { watch: 'cape-cod-41', name: '41 mm' },
    { watch: 'cape-cod-27', name: '27 mm' },
  ] },
  { id: 'cartier-tank', name: 'Cartier Tank', sizes: [
    { watch: 'cartier-tank-25-5', name: '25.5 mm' },
    { watch: 'cartier-tank-22', name: '22 mm' },
    { watch: 'cartier-tank-16-5', name: '16.5 mm' },
    { watch: 'cartier-tank-27-75', name: '27.75 mm' },
    { watch: 'cartier-tank-31', name: '31 mm' },
    { watch: 'cartier-tank-21-2', name: '21.2 mm' },
    { watch: 'cartier-tank-27', name: '27 mm' },
    { watch: 'cartier-tank-30-5', name: '30.5 mm' },
    { watch: 'cartier-tank-15-2', name: '15.2 mm' },
    { watch: 'cartier-tank-19-4', name: '19.4 mm' },
    { watch: 'cartier-tank-24-4', name: '24.4 mm' },
  ] },
  { id: 'hamilton-cushion', name: 'Hamilton American Classic Cushion', sizes: [
    { watch: 'hamilton-cushion-34', name: '34 mm' },
    { watch: 'hamilton-cushion-30', name: '30 mm' },
  ] },
];
// The brands whose name is more than one word; any other watch's brand is the first word of its name. The watch lists put each
// watch under its brand. tools/data.mjs checks every one against data/brands.json, and says so when a name is missing here.
window.WBMBrands = ['Audemars Piguet', 'Glashütte Original', 'Grand Seiko', 'Patek Philippe', 'Studio Underd0g', 'Universal Genève', 'Vacheron Constantin'];
window.WBMWatches = [
  { face: 'Slide-rule chronograph', id: 'navitimer', name: 'Breitling Navitimer', builtBy: 'Claude Fable 5.2' },
  { face: 'Two-tone GMT', id: 'gmt-master-ii', name: 'Rolex GMT-Master II', builtBy: 'Claude Fable 5.2' },
  { face: 'Expedition 3-6-9', id: 'explorer', name: 'Rolex Explorer 36', builtBy: 'Claude Opus 5.6' },
  { face: 'Expedition 3-6-9, broad hour marks', id: 'explorer-40-224270', name: 'Rolex Explorer 40', builtBy: 'Claude Opus 5.6' },
  { face: 'Turquoise chronograph', id: 'black-bay-chrono', name: 'Tudor Black Bay Chrono', builtBy: 'Claude Fable 5.2' },
  { face: 'Silver Portugieser', id: 'portugieser-chrono', name: 'IWC Portugieser Chronograph', builtBy: 'Claude Fable 5.2' },
  { face: 'Slate dial, platinum bezel', id: 'yacht-master', name: 'Rolex Yacht-Master 40', builtBy: 'Claude Fable 5.2' },
  { face: 'Slate dial, platinum bezel, 37 mm', id: 'yacht-master-37-268622', name: 'Rolex Yacht-Master 37', builtBy: 'Claude Opus 5.6' },
  { face: 'Matte black, raised ceramic scale', id: 'yacht-master-42-226627', name: 'Rolex Yacht-Master 42', builtBy: 'Claude Opus 5.6' },
  { face: 'Ivory pointer date', id: 'farer-pembroke-iii', name: 'Farer Pembroke III', builtBy: 'Claude Fable 5.2' },
  { face: 'Stacked lume numerals', id: 'farer-resolute-iii', name: 'Farer Resolute III', builtBy: 'Claude Fable 5.2' },
  { face: 'Left-handed green-black GMT', id: 'gmt-master-ii-126720vtnr', name: 'Rolex GMT-Master II 126720VTNR', builtBy: 'Gemini 4 Neon', benchmark: 'other' },
  { face: 'Blue-grey sunray date', id: 'jlc-master-control-chronometre-date', name: 'Jaeger-LeCoultre Master Control Chronometre Date', builtBy: 'Claude Fable 5.2' },
  { face: 'Champagne diamond dial', id: 'datejust-126233', name: 'Rolex Datejust 36', builtBy: 'Muse Glimmer 1.5', benchmark: 'other' },
  { face: 'Green lacquer baton dial, Sonnet', id: 'oyster-perpetual-41-sonnet', name: 'Rolex Oyster Perpetual 41 (Sonnet build)', builtBy: 'Claude Sonnet 5.5', benchmark: 'op41' },
  { face: 'Green lacquer double-baton', id: 'oyster-perpetual-124300', name: 'Rolex Oyster Perpetual 41', builtBy: 'Gemini Helium', benchmark: 'op41' },
  { face: 'Champagne sunray, ten diamonds', id: 'datejust-36-126233', name: 'Rolex Datejust 36', builtBy: 'Claude Opus 5.6', benchmark: 'other' },
  { face: 'Green lacquer, paired batons, Opus 5.6', id: 'oyster-perpetual-41-opus56', name: 'Rolex Oyster Perpetual 41 (Claude Opus 5.6 build)', builtBy: 'Claude Opus 5.6', benchmark: 'op41' },
  { face: 'Black lacquer, paired batons', id: 'oyster-perpetual-36', name: 'Rolex Oyster Perpetual 36', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunray diver', id: 'glashutte-original-seaq', name: 'Glashütte Original SeaQ', builtBy: 'Claude Opus 5.6' },
  { face: 'Meadow lacquer baton', id: 'oyster-perpetual-41-sonnet56', name: 'Rolex Oyster Perpetual 41 (Claude Sonnet 5.6 build)', builtBy: 'Claude Sonnet 5.6', benchmark: 'op41' },
  { face: 'Titanium snowflake diver', id: 'pelagos-39', name: 'Tudor Pelagos 39', builtBy: 'Claude Opus 5.6' },
  { face: 'Dune white expedition dial', id: 'ranger-79950', name: 'Tudor Ranger 39', builtBy: 'Claude Opus 5.6' },
  { face: 'Black expedition dial', id: 'ranger-36-79930', name: 'Tudor Ranger 36', builtBy: 'Claude Opus 5.6' },
  { face: 'Black and burgundy GMT, gilt', id: 'black-bay-58-gmt', name: 'Tudor Black Bay 58 GMT', builtBy: 'Claude Opus 5.6' },
  { face: 'White lacquer, lumed batons', id: 'datejust-41-126300', name: 'Rolex Datejust 41', builtBy: 'Claude Opus 5.6' },
  { face: 'Polar white, orange 24-hour hand', id: 'explorer-ii-226570', name: 'Rolex Explorer II', builtBy: 'Claude Opus 5.6' },
  { face: 'Square Roman, screwed bezel', id: 'cartier-santos', name: 'Cartier Santos 39.8 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Square Roman, two hands', id: 'cartier-santos-dumont', name: 'Cartier Santos-Dumont', builtBy: 'Claude Opus 5.6' },
  { face: 'Square Roman, no date', id: 'cartier-santos-medium', name: 'Cartier Santos 35.1 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Champagne sunray day and date', id: 'tudor-royal-gold', name: 'Tudor Royal 40 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver sunray, gold Roman numerals', id: 'tudor-royal-36', name: 'Tudor Royal 36 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver sunray, gold batons, no date', id: 'tudor-royal-30', name: 'Tudor Royal 30 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunburst slide rule, silver sub-dials', id: 'sinn-903-jubilaeum', name: 'Sinn 903 Ti II Jubilaeum', builtBy: 'Claude Opus 5.6' },
  { face: 'Pleated slate dial, copper batons', id: 'formex-aria', name: 'Formex Aria', builtBy: 'Claude Opus 5.6' },
  { face: 'Gloss black, plain white batons', id: 'sinn-556-i', name: 'Sinn 556', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue eagle-iris dial, eight-screw bezel', id: 'alpine-eagle-41', name: 'Chopard Alpine Eagle 41', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunburst, notched bezel', id: 'vc-overseas-4520v', name: 'Vacheron Constantin Overseas', builtBy: 'Claude Opus 5.6' },
  { face: 'Octagon and tapisserie', id: 'royal-oak-jumbo', name: 'Audemars Piguet Royal Oak “Jumbo” Extra-Thin', builtBy: 'Claude Opus 5.6' },
  { face: 'Octagon, smoked gold tapisserie', id: 'royal-oak-jumbo-gold', name: 'Audemars Piguet Royal Oak “Jumbo” Extra-Thin, yellow gold', builtBy: 'Claude Opus 5.6' },
  { face: 'Snow-textured dial', id: 'grand-seiko-snowflake', name: 'Grand Seiko Snowflake', builtBy: 'Claude Opus 5.6' },
  { face: 'Turquoise diver, broad minute hand', id: 'doxa-sub-300-aquamarine', name: 'Doxa Sub 300 Aquamarine', builtBy: 'Claude Opus 5.6' },
  { face: 'Brown enamel, sand and brown bezel', id: 'serica-8315', name: 'Serica 8315-2 Travel Chronometer', builtBy: 'Claude Opus 5.6' },
  { face: 'Navy lacquer diver', id: 'hydroconquest-2026', name: 'Longines HydroConquest', builtBy: 'Claude Opus 5.6' },
  { face: 'White pilot, countdown bezel', id: 'sinn-104', name: 'Sinn 104', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver teak dial, orange seconds', id: 'aqua-terra-41', name: 'Omega Seamaster Aqua Terra', builtBy: 'Claude Opus 5.6' },
  { face: 'Tropical brown diver', id: 'seamaster-007', name: 'Omega Seamaster Diver 300M 007 Edition', builtBy: 'Claude Opus 5.6' },
  { face: 'Black wave chronograph, bronze counter', id: 'seamaster-first-light', name: 'Omega Seamaster Diver 300M 007 First Light', builtBy: 'Claude Opus 5.5' },
  { face: 'Blue crosshair, ribbed steel ring', id: 'ug-polerouter', name: 'Universal Genève Polerouter Date', builtBy: 'Claude Opus 5.6' },
  { face: 'White porcelain, cobalt calligraphy numerals', id: 'anordain-model-1-porcelain', name: 'anOrdain Model 1 Porcelain', builtBy: 'Claude Opus 5.6' },
  { face: 'Plum fumé enamel, gold numerals', id: 'anordain-model-1-plum-fume', name: 'anOrdain Model 1 Plum Fumé', builtBy: 'Claude Opus 5.6' },
  { face: 'Gloss black, cream lume numerals', id: 'serica-6190-commando', name: 'Serica 6190 Commando', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver moon chronograph calendar', id: 'jlc-master-control-chronograph-calendar', name: 'Jaeger-LeCoultre Master Control Chronograph Calendar', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunray, snowflake hand', id: 'black-bay-one-41', name: 'Tudor Black Bay One 41', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunray, toothed bezel, big date', id: 'horage-supersede', name: 'Horage Supersede Date', builtBy: 'Claude Opus 5.6' },
  { face: 'Mother-of-pearl digital, cut corners', id: 'casio-a1000d', name: 'Casio Vintage A1000D-7', builtBy: 'Claude Opus 5.6' },
  { face: 'Rippled deep blue, faceted batons', id: 'gs-lake-suwa', name: 'Grand Seiko Lake Suwa', builtBy: 'Claude Opus 5.6' },
  { face: 'White opaline, yellow 24-hour hand', id: 'black-bay-pro-opaline', name: 'Tudor Black Bay Pro', builtBy: 'Claude Opus 5.6' },
  { face: 'Bright green dial, toothed bezel', id: 'oris-propilot-x-kermit', name: 'Oris ProPilot X Kermit Edition', builtBy: 'Claude Opus 5.6' },
  { face: 'Lagoon blue pointer date', id: 'oris-pointer-date-473', name: 'Oris Big Crown Pointer Date Calibre 473', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver Portugieser, seven days', id: 'portugieser-automatic-42', name: 'IWC Portugieser Automatic 42', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue gilt diver', id: 'baltic-aquascaphe-blue-gilt', name: 'Baltic Aquascaphe Classic Blue Gilt', builtBy: 'Claude Opus 5.6' },
  { face: 'Black dial, raised 3-6-9, day and date', id: 'damasko-dk36-2', name: 'Damasko DK36/2', builtBy: 'Claude Opus 5.6' },
  { face: 'Matte black eight-sided dial', id: 'octo-finissimo', name: 'Bulgari Octo Finissimo Automatic', builtBy: 'Claude Opus 5.6' },
  { face: 'White enamel, Roman numerals and lines', id: 'nomos-ludwig-38-enamel', name: 'NOMOS Glashütte Ludwig 38 Enamel White', builtBy: 'Claude Opus 5.6' },
  { face: 'Navy octagon, small digital display', id: 'gshock-gm2110d-navy', name: 'Casio G-Shock GM-2110D', builtBy: 'Claude Opus 5.6' },
  { face: 'Ribbed white dial, blue batons', id: 'formex-essence-39-white', name: 'Formex Essence 39 Alpine White', builtBy: 'Claude Opus 5.6' },
  { face: 'Openworked grey dial, ten-day reserve', id: 'oris-propilot-x-115', name: 'Oris Big Crown ProPilot X Calibre 115', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunray, lightning seconds hand', id: 'horage-decaflux', name: 'Horage DecaFlux', builtBy: 'Claude Opus 5.6' },
  { face: 'White marine dial, small seconds', id: 'stowa-marine-41', name: 'Stowa Marine Original 41', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue grooved dial, four-bolt bezel', id: 'timex-q-marbella-blue', name: 'Timex Q Marbella Blue', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver sunray, tall 1960s numerals', id: 'timex-marlin', name: 'Timex Marlin Hand-Wound', builtBy: 'Claude Opus 5.6' },
  { face: 'Turquoise sunray, date under a lens', id: 'citizen-tsuyosa', name: 'Citizen Tsuyosa Automatic', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue sunray, big round plots', id: 'seiko-5-srpd', name: 'Seiko 5 Sports SRPD', builtBy: 'Claude Opus 5.6' },
  { face: 'Watermelon chronograph', id: 'studio-underd0g-watermel0n', name: 'Studio Underd0g 01Series Watermel0n', builtBy: 'Claude Opus 5.6' },
  { face: 'Black octagon, day pointer and display', id: 'casio-ga2100', name: 'Casio G-Shock GA-2100-1A1', builtBy: 'Claude Opus 5.6' },
  { face: 'All gold, grooved dial, four bolts', id: 'timex-q-marbella-gold', name: 'Timex Q Marbella 34 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Dark blue sunray, slim lit batons', id: 'tissot-prx-40-quartz', name: 'Tissot PRX 40 Quartz', builtBy: 'Claude Opus 5.6' },
  { face: 'Black cushion chronograph, teal ring', id: 'brew-metric', name: 'Brew Metric', builtBy: 'Claude Opus 5.6' },
  { face: 'Blue varnish chronograph, two low sub-dials', id: 'patek-5172g', name: 'Patek Philippe 5172G', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver grained dial, hobnail bezel', id: 'patek-6119', name: 'Patek Philippe Calatrava 6119', builtBy: 'Claude Opus 5.6' },
  { face: 'White square dial in a letter H', id: 'hermes-heure-h-25', name: 'Hermès Heure H Small', builtBy: 'Claude Opus 5.6' },
  { face: 'White square dial in a letter H, 21 mm', id: 'hermes-heure-h-21', name: 'Hermès Heure H Mini', builtBy: 'Claude Opus 5.6' },
  { face: 'White square dial in a letter H, 30 mm', id: 'hermes-heure-h-30', name: 'Hermès Heure H Medium', builtBy: 'Claude Opus 5.6' },
  { face: 'White square dial in a letter H, 34 mm', id: 'hermes-heure-h-34', name: 'Hermès Heure H Large', builtBy: 'Claude Opus 5.6' },
  { face: 'Pink sunray, lumed batons, 28 mm', id: 'lady-datejust-28-279174', name: 'Rolex Lady-Datejust 28', builtBy: 'Claude Opus 5.6' },
  { face: 'Rectangular dial, railway track', id: 'jlc-reverso-small', name: 'Jaeger-LeCoultre Reverso Classic Small', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver drop, fine rays', id: 'serpenti-tubogas', name: 'Bulgari Serpenti Tubogas', builtBy: 'Claude Opus 5.6' },
  { face: 'Sea-textured blue diver, arrow minute hand', id: 'gs-ushio', name: 'Grand Seiko Ushio 300 Diver', builtBy: 'Claude Opus 5.6' },
  { face: 'Mother-of-pearl, claws and a star', id: 'constellation-28', name: 'Omega Constellation 28', builtBy: 'Claude Opus 5.6' },
  { face: 'Frosted silver, gold claws, a star and a round date', id: 'constellation-29', name: 'Omega Constellation 29', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver sunray, rose gold batons and a star', id: 'constellation-25', name: 'Omega Constellation 25', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver guilloché center, loose diamonds', id: 'happy-sport-33', name: 'Chopard Happy Sport 33', builtBy: 'Claude Opus 5.6' },
  { face: 'Black cushion dial, numerals facing out', id: 'hermes-h08', name: 'Hermès H08', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver square dial, outlined numerals', id: 'cape-cod-31', name: 'Hermès Cape Cod 31 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver square dial, outlined numerals and date', id: 'cape-cod-37', name: 'Hermès Cape Cod 37 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver square dial, square minute track', id: 'cape-cod-41', name: 'Hermès Cape Cod 41 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Sunburst silver, four numerals', id: 'cape-cod-27', name: 'Hermès Cape Cod 27 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Birch bark white, faceted batons', id: 'gs-birch', name: 'Grand Seiko White Birch', builtBy: 'Claude Opus 5.6' },
  { face: 'Silvered rectangle, Roman numerals, blue sword hands', id: 'cartier-tank-25-5', name: 'Cartier Tank 25.5 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silvered rectangle, Roman numerals, small', id: 'cartier-tank-22', name: 'Cartier Tank 22 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Tiny gold rectangle, Roman numerals', id: 'cartier-tank-16-5', name: 'Cartier Tank 16.5 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Cream rectangle with rays, Roman numerals', id: 'cartier-tank-27-75', name: 'Cartier Tank 27.75 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver rectangle, Roman numerals, date at 6', id: 'cartier-tank-31', name: 'Cartier Tank 31 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver square, raised Roman numerals, small', id: 'cartier-tank-21-2', name: 'Cartier Tank 21.2 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver square, raised Roman numerals', id: 'cartier-tank-27', name: 'Cartier Tank 27 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver square, raised Roman numerals, date at 3', id: 'cartier-tank-30-5', name: 'Cartier Tank 30.5 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Long silver rectangle, Roman numerals, mini', id: 'cartier-tank-15-2', name: 'Cartier Tank 15.2 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Long silver rectangle, Roman numerals, small', id: 'cartier-tank-19-4', name: 'Cartier Tank 19.4 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Long silver rectangle, Roman numerals', id: 'cartier-tank-24-4', name: 'Cartier Tank 24.4 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Gold digital, cut corners', id: 'casio-abl-100', name: 'Casio Vintage ABL-100', builtBy: 'Claude Opus 5.6' },
  { face: 'White honeycomb, open 6 and 9', id: 'land-dweller-40-127334', name: 'Rolex Land-Dweller 40', builtBy: 'Claude Opus 5.6' },
  { face: 'White honeycomb, open 6 and 9, small', id: 'land-dweller-36-127234', name: 'Rolex Land-Dweller 36', builtBy: 'Claude Opus 5.6' },
  { face: 'Denim blue, second time zone disc at 9', id: 'horage-supersede-dual-time', name: 'Horage Supersede Dual Time', builtBy: 'Claude Opus 5.6' },
  { face: 'Silver cushion dial, outlined numerals', id: 'hamilton-cushion-34', name: 'Hamilton American Classic Cushion 34 mm', builtBy: 'Claude Opus 5.6' },
  { face: 'Beige cushion dial, green numerals', id: 'hamilton-cushion-30', name: 'Hamilton American Classic Cushion 30 mm', builtBy: 'Claude Opus 5.6' },
];
for (const w of window.WBMWatches) {
  w.brand = window.WBMBrands.find(b => w.name.startsWith(b + ' ')) || w.name.split(' ')[0];
  w.written = w.name;   // the name as the row has it, which older links may still use
  const plain = w.name.replace(/ \([^()]* build\)$/, ''), byOwn = !w.builtBy || /\b(fable|opus)\b/i.test(w.builtBy);
  const family = window.WBMFamilies.find(f => f.sizes.some(s => s.watch === w.id)) || null;
  w.family = family && family.id;
  w.featured = !!w.benchmark && window.WBMFeatured[w.benchmark] === w.id;
  const offered = !w.benchmark || w.featured || !!family;         // a watch of the site, not only one of the Benchmarks page
  w.line = family ? family.sizes[0].watch : w.id;                 // the watch whose line in the lists stands for this one
  w.listed = offered && w.line === w.id;                          // has a line in the watch lists
  w.lowQuality = !byOwn && !w.featured;
  w.random = w.listed && !w.lowQuality;                           // may be chosen on arrival and by Randomize
  w.name = offered ? plain : `${plain} (${w.builtBy} build)`;
  w.fullName = !w.lowQuality ? w.name : offered ? `${plain} (lower-quality render)` : `${plain} (${w.builtBy} build, lower-quality render)`;
  w.listName = family ? family.name : w.fullName;                 // what its line says; fullName is the watch's own, with its size
  // The sentence after the name, in both captions and in what the Share button sends.
  w.note = w.lowQuality ? `Lower-quality render, built by ${w.builtBy} as a model comparison.`
    : family ? ''
    : w.featured ? `3D model built by ${w.builtBy}.`
    : w.benchmark ? `Built by ${w.builtBy} as a model comparison.` : '';
  // For the watch's share page (tools/embeds.mjs), which is a file: the same whether or not the build is featured, so
  // changing WBMFeatured leaves it right.
  w.compared = !!w.benchmark && !family;                          // shared as a build of a comparison, not as a watch of the site
  w.shareName = w.compared ? `${plain}, built by ${w.builtBy}` : w.name;
  w.pageName = w.compared ? w.shareName : w.fullName;             // the title of its page, and of the tab while it shows (WBMTitle, go.js)
}
// A watch as an entry of the watch lists (js/watch-list.js): its brand, its name without it, and, once the prices are here
// (js/watch-prices.js), what it costs, what can be changed, whether its movement is a cool one (js/cool.js) and whether its steel
// is 904L (js/steel.js). One entry may stand for several watches: those whose line is its.
window.WBMRow = id => {
  const all = window.WBMWatches, w = all.find(x => x.id === id), P = window.WBMPrices, C = window.WBMCool, S = window.WBMSteel;
  if (!w) return { brand: '', name: id };
  const ids = all.filter(x => (x.line || x.id) === (w.line || w.id)).map(x => x.id);
  const [, name, note] = /^(.*?)(?: \(([^()]*(?:build|render)[^()]*)\))?$/.exec(w.listName);
  return {
    brand: w.brand, name: name.startsWith(w.brand + ' ') ? name.slice(w.brand.length + 1) : name,
    note: note ? note.charAt(0).toUpperCase() + note.slice(1) : '', price: P ? P.price(ids) : '', total: P && P.priceTotal ? P.priceTotal(ids) : '', choices: P ? P.choices(ids) : '', cool: C ? C.row(ids) : null, steel: S ? S.row(ids) : null,
  };
};
