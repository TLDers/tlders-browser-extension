# TLDers browser extension

Source of the [TLDers](https://www.tlders.com/extension) extension for Edge, Firefox and Opera. This repository is a published mirror; the server side it talks to (`/api/v1/lookup` and `/api/v1/extension/*`) lives in the private TLDers site repo. MIT licensed.

A Manifest V3 Chrome/Edge extension: check the cheapest registrar for any
domain extension without leaving the site you're on.

## What it does

- **Popup** (click the toolbar icon): type a TLD or domain, get the
  cheapest registrar, market average/median, and a top-5 registrar list
  with tracked "Go →" links. This is the reliable, primary feature.
- **On-page badge** (best-effort): on the domain-search page of Namecheap,
  GoDaddy, Porkbun, Dynadot, NameSilo, Name.com, Hover, and Squarespace — the
  full set of registrars TLDers tracks that actually have a `{domain}`
  query/path param in their `deepLinkTemplate` (the `Registrar` table on tlders.com) — a small dismissible badge shows TLDers' cheapest
  price for that TLD, if the searched domain can be read out of the URL.
  Registrars with no deep-link template on file, or one that just points at
  a dashboard (e.g. Cloudflare), aren't included — there'd be nothing real
  to match against, and this extension doesn't guess URL structures or
  scrape page content.

**Optional sign-in:** paste a TLDers API key under Account in the popup (stored in
`chrome.storage.local`). Paid keys lift the lookup limit to the plan's daily
allowance, show all registrars with renewal prices; any key can watch a TLD
(price alerts) and put a typed domain on expiry monitoring, within the
account's MonitorPlan. Server side: `/api/v1/extension/*`.

Both features call the public `GET /api/v1/lookup` endpoint (no API key,
IP-rate-limited to 30 requests/hour).

## Pointing it at a non-production API

`background.js` defaults to `https://www.tlders.com/api/v1/lookup`. To test against
a local or staging server, set the override once from the service worker
console (`chrome://extensions` → the extension's "service worker" link):

```js
chrome.storage.local.set({ apiBase: 'http://localhost:3000/api/v1/lookup' })
```

Clear it with `chrome.storage.local.remove('apiBase')` to go back to production.

## Load it (unpacked, for development/testing)

This hasn't been submitted to the Chrome Web Store — load it as an unpacked
extension:

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable "Developer mode" (top right).
3. Click "Load unpacked" and select this `extension/` folder.
4. Pin the TLDers icon to the toolbar if you want quick access.

To test the on-page badge, visit a search/results page on one of the
supported registrars with a domain in the URL, e.g.
`https://www.namecheap.com/domains/registration/results/?domain=example.com`.

## Known limitations

- The on-page badge's domain detection is derived from each registrar's
  actual search-URL query/path param (taken from the live `Registrar` table's
  `deepLinkTemplate` values, not guessed — note the production table has grown over time, so check the live
  table before adding more) — but registrars
  can change their URL structure at any time, at which point detection for
  that one site silently stops working until updated here.
- It does not read page content, prices, or personal data — only the
  current tab's URL.
- Not yet published to any store — see "Publishing" below.

## Publishing

`node build.mjs` writes store-ready zips to `dist/` (gitignored). Bump
`version` in `manifest.json` first; every store rejects a repeat version.

| Store | Package | Cost | Dashboard |
|---|---|---|---|
| Chrome Web Store (also covers Brave, Vivaldi, Arc via Chrome install) | `tlders-chromium-*.zip` | $5 once | chrome.google.com/webstore/devconsole |
| Microsoft Edge Add-ons | `tlders-chromium-*.zip` | free | partner.microsoft.com/dashboard/microsoftedge |
| Firefox Add-ons (desktop + Android) | `tlders-firefox-*.zip` | free | addons.mozilla.org/developers |
| Opera Add-ons | `tlders-chromium-*.zip` | free | addons.opera.com/developer |
| Safari (Mac + iOS) | `node build.mjs --safari` → Xcode project in `dist/safari` | $99/yr Apple Developer | App Store Connect |

Listing needs, for every store: privacy policy URL (https://tlders.com/privacy),
1280x800 screenshots, a short + long description, and a justification for
each host permission (the registrar sites exist only to show the badge).
Disclose that outbound links are tracked/affiliate links. The only data sent
is the TLD typed or read from the URL — never browsing history.

## Files

```
manifest.json    Extension manifest (MV3, Chromium form; build.mjs derives Firefox)
build.mjs        Builds dist/ packages per browser
popup.html/.js/.css   Toolbar popup — manual lookup
content.js/.css       Best-effort on-page badge on registrar search pages
background.js         Service worker — does the actual fetch for content
                       scripts, since a content script's fetch is subject
                       to the host page's CSP and would otherwise be blocked
icons/                16/32/48/128px icons
```

## More from TLDers

- [WordPress plugin](https://wordpress.org/plugins/tlders-domain-prices/) (free)
- [Codester shop](https://www.codester.com/tlders/shop) (PHP script and mobile apps)
- [All products](https://www.tlders.com/products)
