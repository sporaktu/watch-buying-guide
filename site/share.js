// Forwards a static share page (watch/<id>/, brand/<slug>/, map/) to the right view of the app.
// Kept external so share pages satisfy the strict script-src 'self' CSP without inline scripts.
// Uses location.replace() so pressing Back does not bounce through the share page again.
// Crawlers (Discordbot, Slackbot, etc.) do not run JavaScript, so they read the OG/Twitter meta tags instead.
(() => {
  'use strict';
  const to = document.body && document.body.dataset.to;
  if (!to || !/^(?:\.\.?\/)+(?:\?|#|index\.html|$)/.test(to)) return;
  try {
    const target = new URL(to, location.href);
    if (target.origin !== location.origin) return;
    location.replace(target.href);
  } catch (e) {}
})();
