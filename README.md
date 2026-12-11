# GTM Purchase Validator

Your checkout displays **₺1.234,56**. Did the purchase event send the number `1234.56` or the string `"1.234,56"`?

Inspect the purchase payload in Google Tag Manager Preview, or run the same checks against a JSON fixture before merging a checkout change. The variable returns `pass` or the first field that needs attention. It reads the two inputs you select and returns a diagnostic string. It requests no template permissions, makes no network calls, and leaves the order untouched.

**[Download template.tpl](https://raw.githubusercontent.com/burakberber/gtm-purchase-validator/main/template.tpl)** · [Example purchase](./purchase.json) · [Regression tests](./validate.test.mjs)

## Try it locally

With Node.js 22 or later, run these commands from the repository root. No package installation is needed.

```sh
node validate.mjs purchase.json
node --test validate.test.mjs
```

The sample prints `pass`. Change its numeric value to the quoted string `"1.234,56"` and run the first command again. It prints `value must be a finite number` and exits with status 1. A malformed JSON file or an invalid invocation exits with status 2. The runner executes the code section of the repository's template with a local implementation of GTM's type helper.

## Install in a GTM web container

1. Download the raw template linked above and save it as `template.tpl`. In a GTM workspace, open **Templates → Variable Templates → New**. In the editor's **⋮** menu choose **Import**, select the file, then run the included scenarios in **Tests** and save.
2. Under **Variables**, enable the built-in **Event** variable. Create a **Data Layer Variable** named `DLV - ecommerce`, with data layer key `ecommerce`. Use Version 1 to read the most recently pushed top-level object. Push the complete ecommerce object together with each purchase event.
3. Create a user-defined variable of type **GA4 Purchase Validator**. For **Event name**, select `{{Event}}`. For **Ecommerce object**, select `{{DLV - ecommerce}}` as the entire field. Save it as `QA - Purchase status`.
4. Start **Preview** on a test checkout and place a test order. In Tag Assistant select the **purchase** event, open **Variables**, and read **QA - Purchase status**. An unrelated event returns `skip: not a purchase`. The diagnostic is for QA; leave it out of GA4 revenue parameters.

Manual import works from this repository. The template has no Community Template Gallery listing. [Google's template guide](https://developers.google.com/tag-platform/tag-manager/templates)

## International checkouts

Set `ecommerce.currency` from the order's payment currency on every purchase. The same GTM variable works when a shopper switches currencies or checks out in a different language. For example, a French-language checkout can submit `USD`, and a Japanese-language checkout can submit `EUR`. The sample uses `TRY` for one fictional order.

The template includes 178 distinct codes from the [SIX ISO 4217 Current Currency & Funds list](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html), published 2026-09-17. Membership is checked offline. Future ISO changes require a template update. List membership alone does not establish that a code is suitable for commerce or supported in GA4 reporting.

Send `value` and item prices as numbers across all interface languages. Currency symbols, translated currency names, and formatted price strings belong in the storefront. Product names and transaction identifiers may contain Unicode text. Diagnostic messages are in English.

## What a pass covers

This is a checkout QA contract for purchases that report revenue. It requires a nonblank string transaction ID, a finite numeric value (including zero), a current uppercase ISO 4217 currency or fund code, and at least one item. Every item must have a nonblank string ID or name. When present, price and quantity must be finite numbers.

| Input | Result |
| --- | --- |
| Numeric `1234.56`, currency `TRY`, and the other fields in the sample | `pass` |
| `value: "1234.56"` | `value must be a finite number` |
| Empty transaction ID | `transaction_id must be a non-empty string` |
| Second item has a quoted price | `items[1].price must be a finite number` |

Duplicate orders, item totals, consent settings, and receipt by Google Analytics require separate checks. Preview shows the data layer object available to the variable at that event. Check the actual GA4 tag mappings separately. [GA4 purchase event reference](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#purchase)

## Contribute a case

Add a synthetic checkout payload and its expected diagnostic to `validate.test.mjs`. Include the offending field and its original type. Keep customer records and real order identifiers out of fixtures.
