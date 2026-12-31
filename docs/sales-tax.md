# What a watch costs

Wherever a watch's price is shown, the site shows an estimated total of what the buyer is charged, read out in whole
dollars ($6,348): the price, the visitor's sales tax where the seller collects it, and import duty and fees on a watch bought
from abroad. A picks card's lines are whole dollars too, rounded so that they add up to its total. The cents are in
"How it adds up".

A watch no longer sold new (`"state": "discontinued"`, in either price file) gets no total anywhere: its last list price is
shown and marked as such, with the grey-market figure where there is one.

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

A price in `site/data/watch-prices.json` or `site/data/picks.json` may carry:

- `"direct"`: the seller abroad it is bought from, a name in `site/data/duties.json`.
- `"offer"`: a lower amount, in the same currency, that the maker showed and may end. Its total is given beside the other.
- `"vat"`: a percentage inside the amount that a US order doesn't pay. It comes off first.

A seller reached this way may sell from the US after all (Brew): its `duty` is `home`.

Without `direct`, a dollar price is a US price (no import duty to add; total = price + sales tax) and a price in another
currency is not what a US buyer pays, so it gets no total. Brand price ranges and prices inside running text get none.

## Bought from abroad

`site/data/duties.json` is the one place to update when a rate or a seller's terms change. Set `asOf` to the day the rates
were read: the page shows that date beside every duty figure. Its `sources` and each seller's `url` say where to read them.
Then run `node tools/data.mjs` and `node tools/price-check.mjs`, whose expected sums change with the rates.

A seller's `duty` is one of:

- `included`: the maker says US duty is in the price. No duty line.
- `added`: charged at its checkout or on arrival. An estimated duty line at `rates[origin]`, then customs and carrier fees.
  Origin is where the movement is from (CBP ruling HQ H306338); none is confirmed by the maker to that standard, so the page
  says "origin not confirmed".
- `flat`: one charge of the seller's (`flat`, in dollars) for shipping and duty.
- `unknown`: no statement found. No duty line, and the page says the duty is not known.
- `home`: the seller sells from the US. No duty line, and the page says so.

## Whose sales tax is in the total

A US price always has it. For a seller in `duties.json` it depends on the seller's own words about its checkout, recorded as
`taxSays`, with `taxUrl` where they were read:

- `"tax": "checkout"`: it says it collects sales tax at checkout. The tax is a line of the sum, as on a US price
  (Baltic, Brew, Christopher Ward, Formex).
- `"tax": "may"`: it says it may add it in some states. Left out of the total, and the line under it says so (Studio Underd0g).
- no `tax`: nothing found saying it collects it. Left out of the total.

Where the tax is left out, the card says "no sales tax added", and "How it adds up" (and a picks card) ends with one line that
is not added: "Not added: Georgia use tax of about $254 (4%). Where the seller collects no sales tax, the state asks buyers to
report it themselves." The amount is at the visitor's rate, on the same base as sales tax. Georgia's words are on its use tax
return, [form ST-3 USE](https://dor.georgia.gov/document/form/st-3-use-consumers-use-tax-return/download): use tax is due
where Georgia sales tax was not collected, and the buyer files it.

How the estimate is worked:

- Dollars are the amount at the rate in `site/data/rates.json`, to the cent, and the rate's date is shown. Rates older than
  14 days give no total.
- Duty is a percentage of the price paid without VAT and shipping. 12.5% for Swiss and Japanese watches and 10% for EU ones
  is what the whole watch pays; the tariff's own rates by parts are lower than that (tariff schedule, chapters 91 and 99).
- Fees: up to $2,500 a courier's $1.38, above it the merchandise processing fee (0.3464%, at least $34.58, at most $670.86);
  plus the carrier's 2.5% of duty and fees, at least $17.50.
- A seller that ships duty paid and says no other import charge follows has `"fees": "included"`: no fee line up to $2,500,
  and the page says so. One that takes duty at its own checkout without saying what it charges in fees has `"feesMay"`, the
  reason: the fee line stays and is marked "may not apply".
- Sales tax, and the use tax named under a total, are on what the seller charges for the watch (and its flat charge). Duty
  and fees billed on their own are left out of it; Georgia's own words on this were not found.
- Shipping and the card's exchange fee are not counted.

Sorting, filters, price groups, share pictures, link previews and anything stored stay on the list price.

## Steady pictures

Put `?tax=off` (or `&tax=off`) on an address and no total, tax note or tax window is drawn, so pictures of the pages do not
depend on the rate kept in a browser. It is read from the address the page was opened with.
