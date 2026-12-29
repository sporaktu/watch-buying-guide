// The service worker (sw.js): the guide offline after one visit, and each page kept on its own deploy's files.
// Registered once the page has loaded, so it doesn't compete with it. The page then tells the worker its version, which
// the worker can't know for a page it didn't load (the first visit). The guide works the same without it.
import { SITE_BASE } from './util.js';

export function keepOffline(){
  if (!('serviceWorker' in navigator)) return;
  const start = () => {
    const version = (document.querySelector('meta[name="version"]') || {}).content || '';
    navigator.serviceWorker.register(SITE_BASE + 'sw.js', {scope: SITE_BASE, updateViaCache: 'none'}).catch(() => {});
    // With what the page loaded without the worker (on the first visit it wasn't there yet), so the worker can keep it for
    // offline: what has loaded so far, then whatever was already on its way and finishes later.
    const mine = e => !e.workerStart && e.name.startsWith(location.origin);
    navigator.serviceWorker.ready.then(r => {
      if (!r.active) return;
      r.active.postMessage({version, seen: performance.getEntriesByType('resource').filter(mine).map(e => e.name)});
      if (!('PerformanceObserver' in window)) return;
      let later = [], timer = 0;
      new PerformanceObserver(list => {
        later.push(...list.getEntries().filter(mine).map(e => e.name));
        if (later.length && !timer) timer = setTimeout(() => {
          const to = navigator.serviceWorker.controller || r.active;
          if (to) to.postMessage({version, seen: later});
          later = []; timer = 0;
        }, 1000);
      }).observe({type: 'resource'});
    }).catch(() => {});
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, {once: true});
}
