# Store listing copy (all stores)

Support email: advertise@tlders.com · Website: https://www.tlders.com · Privacy policy: https://www.tlders.com/privacy
Category: Shopping (Chrome/Edge/Opera) · Productivity is the fallback. Firefox: "Shopping". Safari: Shopping.
Images: `screenshots/1..4` (1280x800), `promo-small-440x280.png`, `promo-marquee-1400x560.png`. Regenerate with `node make-images.mjs`.

## Name (≤45 chars)
TLDers — Domain Price Checker

## Short description (≤132 chars; Chrome summary)
Find the cheapest registrar for any domain extension. Live prices for 1,100+ TLDs, right in your toolbar and on registrar pages.

## Long description
Stop overpaying for domains. TLDers compares what registrars charge to register, renew and transfer 1,100+ domain extensions, updated daily. This extension puts that data where you shop.

WHAT IT DOES
• Toolbar lookup — click the icon, type an extension (com, .io, example.dev) and see the top registrars ranked cheapest first, plus the market average and median so you know if a price is a deal.
• On-page price badge — on the domain-search pages of Namecheap, GoDaddy, Porkbun, Dynadot, NameSilo, Name.com, Hover and Squarespace, a small badge shows the cheapest registrar for the extension you are searching. Dismiss it any time.
• One-click full comparison — jump to tlders.com for every registrar, renewal prices, price history and promo codes.

WHY RENEWAL MATTERS
A cheap first year can hide an expensive renewal. TLDers shows both so you can pick the registrar that is cheapest to keep, not just to buy.

OPTIONAL: SIGN IN WITH YOUR TLDERS API KEY
Paste your API key in the popup (Account) to get higher lookup limits, renewal prices for every registrar, one-click price alerts for the extension you are viewing, and expiry monitoring for any domain you type. Without a key everything above still works.

PRIVACY
• Sends only the extension or domain you look up to tlders.com — plus your API key if you choose to sign in. The key stays in your browser.
• Does not read page content, prices, form fields or your browsing history.
• No account, no sign-up, no ads, no analytics inside the extension.

AFFILIATE DISCLOSURE
"Go →" links open a tracked TLDers link and TLDers may earn a commission if you buy. It never changes the price you pay, and results are ranked by price, not by commission.

Free. Made by TLDers (https://www.tlders.com).

## Single-purpose statement (Chrome)
Show the cheapest registrar price for a domain extension, from the toolbar popup or a badge on registrar domain-search pages.

## Permission justifications
- `storage` — remembers your last toolbar lookup so the popup reopens where you left it.
- Host `https://www.tlders.com/*` — the TLDers price API the extension calls to fetch prices.
- Content-script hosts (Namecheap, GoDaddy, Porkbun, Dynadot, NameSilo, Name.com, Hover, Squarespace domain-search pages) — only to read the searched domain from the page URL and show the price badge. No page content is read or sent.
- Remote code: none. All JavaScript ships in the package.

## Data-use disclosures (Chrome "Privacy practices" tab)
- Collects: website content? NO. Web history? NO. Personally identifiable info? NO. Only the user-typed TLD / domain from the URL is sent to the TLDers API (not stored against a user).
- Authentication information: ONLY if the user opts in by pasting an API key (stored locally, sent to tlders.com to apply their plan). Tick "Authentication information" if the form offers it.
- Certify: not sold, not used for unrelated purposes, not used for creditworthiness.

## Firefox notes
- Data collection (manifest `data_collection_permissions`): required = `searchTerms` (the TLD/domain looked up is sent to tlders.com). Answer the AMO privacy questions consistently with that.
- Source code submission is NOT required (no minified/bundled code).
- "Notes to reviewer": "Plain JS, no build step beyond zipping. `node build.mjs` in /extension only copies files and edits manifest.json for Firefox."
- Firefox Android: supported (gecko_android set).

## What's new
- v1.0.0: First release.
- v1.1.0: Optional sign-in with your TLDers API key: higher limits, renewal prices, price alerts and domain expiry monitoring from the popup.
