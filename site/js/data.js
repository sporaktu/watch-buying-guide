// The guide's data: the JSON files in data/ (see tools/data.mjs), each fetched the first time something needs it.
//
// data/index.json names the current version of every other file, and the page asks for data/<name>.json?v=<version>.
// The index is checked with the server the first time the page needs data (it is a few hundred bytes), so a page loaded
// after an update gets every file from that update; the files themselves can come from the browser's cache.
import { SITE_BASE } from './util.js';
const got = {};
let index = null;
async function json(url, cache){
  const r = await fetch(url, cache ? {cache} : undefined);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
// The index, once. A failure (offline, or mid-deploy) is forgotten so the next request tries again.
export function versions(){
  return index || (index = json(`${SITE_BASE}data/index.json`, 'no-cache').catch(e => { index = null; throw e; }));
}
// A data file by name ('picks', 'brands', 'models', 'photos', 'releases', 'search'), once.
export function data(name){
  return got[name] || (got[name] = versions()
    .then(v => json(`${SITE_BASE}data/${name}.json?v=${encodeURIComponent(v.files[name] || '')}`))
    .catch(e => { delete got[name]; throw e; }));
}
