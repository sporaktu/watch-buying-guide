# What a watch costs: price plus sales tax

Wherever a watch's price is shown, the site adds the visitor's sales tax and shows an estimated total.

## The parts

- `site/js/pay.js` does the sums and holds the setting. It draws nothing, so node can import it.
- `site/js/pay-view.js` draws a total (`payNode`), the note a list carries (`taxNote`) and the window that sets the rate.
  Its elements keep their price in `data-` attributes and repaint on the `wbm-tax` event.
- `tools/price-check.mjs` checks the sums to the cent, and in headless Chromium that every place follows the setting:
  `node tools/price-check.mjs http://127.0.0.1:8954/` (without an address, only the sums).

## The setting

One rate from 0 to 25 percent and an optional name, kept in the browser under `wbm-tax`; nothing is sent anywhere. Where storage
is blocked it lasts for the visit. The default is Georgia's state rate, 4%, from the Georgia Department of Revenue's general rate
chart ([January to March 2027](https://dor.georgia.gov/document/document/general-rate-chart-effective-january-1-2027-through-march-31-2027/download)).
Counties and cities add to it; the chart gives each combined rate. To change the default, edit `DEFAULT_TAX` in `site/js/pay.js`.

## Which prices get a total

A price in `site/data/watch-prices.json` or `site/data/picks.json` may carry `duty`:

- `"duty": "extra"`: the maker or shop adds US import duty on top (at checkout, or on arrival). No total is given.
- `"duty": "paid"`: the maker says US import duty is in the price, though the price is in another currency.
- left out, price in dollars: a US price, so import duty is already in it. Total = price + sales tax.
- left out, price in another currency: the maker's price abroad. No total is given.

No duty rate is worked out on the site yet. Shipping is not counted. A total is rounded to the cent, on the sales tax line.
Sorting, filters, price groups, share pictures, link previews and anything stored stay on the list price.

## Steady pictures

Put `?tax=off` (or `&tax=off`) on an address and no total, tax note or tax window is drawn, so pictures of the pages do not
depend on the rate kept in a browser. It is read from the address the page was opened with.
