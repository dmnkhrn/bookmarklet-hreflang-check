# hreflang Cluster Check (Bookmarklet)

hreflang errors rarely show up on the page you are looking at. Usually the problem sits somewhere else in the cluster: one language version doesn't link back, uses a different language code, or canonicalizes to another URL.

This bookmarklet checks the **whole hreflang cluster** of the current page, right in your browser. You don't need a crawler, an account or a server.

**Languages:** The result page is available in German and English. It starts in German if your browser's preferred language is German, and in English for every other language. Switch with the **DE / EN** buttons in the top right corner at any time, even after the check, and all messages, the summary and the CSV export follow. The checks themselves apply to any site and language.

Blog article in German: [hreflang-Check via Bookmarklet](https://www.media-affin.de/blog/bookmarklet-hreflang-check)

## Installation

1. Create a new bookmark in your bookmarks bar.
2. Name it, e.g. "hreflang check".
3. Paste the full content of [`hreflang-bookmarklet.txt`](hreflang-bookmarklet.txt) as the URL. It is a single line starting with `javascript:`. The readable source is in [`src.js`](src.js).

To run a check, open the page you want to test and click the bookmark. The result opens in a new tab. If your browser blocks the pop-up, allow pop-ups for that site.

## How it works

1. The bookmarklet reads all `<link rel="alternate" hreflang="…">` tags of the current page (the **start page**). It handles `rel` values case-insensitively and as a token list, so `rel="Alternate"` and `rel="alternate nofollow"` also work.
2. The **cluster** consists of the start page plus every URL listed in its hreflang tags.
   - If the current URL carries tracking parameters (`utm_*`, `gclid`, `fbclid`, `msclkid`, …), they are stripped.
   - If that doesn't match an entry in the hreflang set, the page's canonical is used instead.
   - If the start URL redirects to a URL in the set, the redirect target becomes the start page.
3. Every URL in the cluster is fetched in the background, including the start page itself. All pages are checked from their **served HTML** plus HTTP headers.
   - At most 4 requests run at a time, each with a 15-second timeout.
   - On HTTP 429 the bookmarklet waits (honoring `Retry-After`, 1–10 s) and retries once.
   - Closing the result tab aborts all pending requests.
4. Once all pages are loaded, every page is checked against every other page.

URLs are compared exactly, including the trailing slash, because `/de` and `/de/` are different URLs for Google. When two URLs differ only by the trailing slash, the message says so. Fragments (`#…`) are removed before comparing and reported as a note.

## What it checks

**Reachability**
- HTTP status: anything other than 2xx, timeouts and blocked requests count as "not checkable".
- Redirecting hreflang targets are flagged.
- Invalid URL syntax (e.g. invalid port, illegal characters in the hostname) is reported on the page that contains it. Such URLs are not fetched.

**Indexability**
- `noindex` / `none` in `<meta name="robots">`, `<meta name="googlebot">` and the `X-Robots-Tag` header. User-agent prefixes in the header are taken into account: `bingbot: noindex` appears as a note, not as an error.
- Canonical pointing to a different URL, or several different canonicals on one page.
- A canonical that is missing `href`, has an empty `href` or points to a non-http(s) target is reported and ignored.

**Placement in `<head>`**
- hreflang, canonical and meta robots only count inside `<head>`. Tags in `<body>` are reported. The most common cause is an element that ends the `<head>` early while parsing, such as an `<img>`, `<iframe>` or `<div>`.
- Tags inside `<noscript>` are reported, because with JavaScript enabled (browsers, rendering Googlebot) their content is plain text.

**hreflang**
- Self-reference and return links on every page.
- Consistent language codes across the cluster (majority vote, see below).
- Valid codes:
  - ISO 639-1 language, optional ISO 15924 script, optional ISO 3166-1 alpha-2 region, or `x-default`.
  - Reported mistakes include `de_DE`, `en-UK`, `jp`, country-only codes like `at`, numeric regions like `es-419`, unknown scripts and empty values.
  - An invalid code that appears on every page is listed once in the summary, not on every row.
- Fully qualified URLs: relative hreflang URLs are reported.
- Missing or empty `href`, and non-http(s) targets (`javascript:`, `mailto:`, `data:`): reported and ignored.
- The same code pointing to multiple URLs; duplicate entries (as a note).
- Links to URLs outside the start page's cluster.
- hreflang and canonical in the HTTP `Link` header. For non-HTML targets such as PDFs, only the `Link` and `X-Robots-Tag` headers are checked.

**x-default**
- A note if no page uses x-default (recommended by Google, not required).
- A page is flagged if it lacks an x-default that most other pages declare.

### How the expected language code is determined

For each URL, the code used by the majority of loaded pages wins.

- Every page has one vote.
- The URL's own self-reference adds 0.5.
- The start page adds 0.25.
- Any remaining tie is resolved alphabetically and flagged in the row.

As a result, a single page with a wrong code is flagged on its own instead of breaking the whole cluster, and the result doesn't depend on load order.

## Reading the result

The summary shows the number of pages and how many are OK, have errors, or could not be checked. The table has one row per URL:

| Column | Content |
|---|---|
| hreflang | Code(s) the cluster majority assigns to the URL |
| URL | Page in the cluster, the start page is marked |
| Loading | OK, redirect or error |
| Status | OK (green), errors (red), not checkable (orange) |
| Details | All issues found on this page, plus notes. Notes don't change the status. |

After the check you get a toolbar above the table:
- **Filter:** hide OK rows.
- **CSV export:** download or copy to the clipboard.
  - Format: semicolon-separated, UTF-8 with BOM.
  - Values starting with `= + - @` are prefixed with `'` to prevent spreadsheet formula injection.
  - The export always contains all rows, even when the filter is active.

## Limitations

**Browser restrictions**
- **Same origin only.** Without CORS headers, the browser only allows fetching the same protocol, domain and port. Clusters across ccTLDs (`example.de`, `example.at`) or subdomains usually show up as "not checkable". For cross-origin pages that *are* fetchable, `X-Robots-Tag` and `Link` are only readable if exposed via `Access-Control-Expose-Headers`.
- **Content Security Policy.** A restrictive `connect-src` blocks all requests.
- **Pop-up blockers** may block the result tab.

**What it sees and what it doesn't**
- **No JavaScript execution.** Tags injected via JavaScript (Google Tag Manager, SPAs) don't count. For the start page, the served HTML is compared with the live DOM, and differences are shown as notes.
- **Parser emulation.** `<noscript>` handling for fetched HTML is emulated with a tokenizer-like regex pass. Very unusual markup may be parsed differently than in a real browser.
- **No XML sitemaps.** hreflang annotations in sitemaps are not read.
- **Bot-specific meta tags** like `<meta name="bingbot">` are ignored.
- **Merged headers.** Multiple `X-Robots-Tag` headers are merged by the browser, so user-agent scoping can be ambiguous. The bookmarklet flags such cases.

**Evaluation**
- **One level deep.** Only URLs listed on the start page are loaded.
- **The majority can be wrong.** If most pages use the same wrong code, it is accepted.
- **Fixed code lists.** ISO lists are hardcoded, and codes are checked for formal validity only. A valid but wrong code, e.g. `de-CH` on an Austrian page, is only caught if other pages disagree.
- **Fixed tracking parameters.** The tracking-parameter list is hardcoded. For other parameters, start from the clean URL.

**Fetching as a user**
- **Your browser, your context.** Requests use your cookies, location and session. Geo or language redirects, consent pages, logins or bot protection (WAF challenge pages, often with status 200) can make results differ from what Googlebot sees.
- **Server load.** Large clusters still mean many requests in a short time.

This bookmarklet is meant for quick checks of individual clusters while you work. For large sites, multi-domain setups and regular monitoring, use a crawler.

## Building from source

| File | Purpose |
|---|---|
| [`src.js`](src.js) | Readable, commented source. Edit this file. |
| [`build.js`](build.js) | Turns `src.js` into the bookmarklet. Requires Node.js, no other dependencies. |
| [`hreflang-bookmarklet.txt`](hreflang-bookmarklet.txt) | Built bookmarklet, ready to paste as a bookmark URL. |

```sh
node build.js
```

The build removes full-line `//` comments, trims indentation and joins all lines with a space. It then runs a syntax check. This only works because of a few rules in `src.js`:

- Comments are full-line `//` comments only, never at the end of a code line.
- Statements end with semicolons. The joined code must not rely on line breaks.
- No multi-line strings or template literals.
- All user-facing texts live in the dictionary `D` as `[German, English]` pairs. Messages are stored as `m(key, ...args)` and only turned into text by `R()` when shown, so the language can be switched after the check.
- Avoid `%` followed by two hex digits. Browsers percent-decode `javascript:` URLs, so a sequence like `%20` in the code would change when run as a bookmark.

Formatting with [Prettier](https://prettier.io/) (`--print-width 100`) keeps these rules intact.

## License

[MIT](LICENSE)
