// The working models on the Common complications page, in the page's order, the most common first: [id, name]. Each has a
// section there, #lab-<id>, and its code in ../lab/<id>.js. A card links to one, or to one of its kinds, as #lab-<id>-<kind>.
// The floating bar's search and section list read the names here, so they know the models before lab.js has loaded.
export const LAB = [['date', 'Date'], ['bezel', 'Timing bezel'], ['stopwatch', 'Chronograph'], ['seconds', 'Small seconds'],
  ['gmt', 'GMT'], ['daydate', 'Day and date'], ['tachymeter', 'Tachymeter'], ['reserve', 'Power reserve'],
  ['moon', 'Moonphase'], ['calendar', 'Annual and perpetual calendars'], ['sliderule', 'Slide rule'],
  ['telemeter', 'Telemeter'], ['worldtime', 'World time'], ['alarm', 'Alarm']];
