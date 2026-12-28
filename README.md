# w3tools

રોજના કામના મફત tools, ગુજરાતી અને English માં. Free everyday tools in Gujarati and English: https://w3tools.pages.dev

- Runs entirely in the browser. Files are never uploaded, and `_headers` blocks connections to other sites.
- Installs as an app and works offline (`sw.js`, `manifest.webmanifest`).
- No build step: Cloudflare Pages serves this folder as it is.

## Tools

Gujarati OCR, Excel to contacts, age, dates, timer and stopwatch, event countdown, land area, units, number systems.

## Adding a tool

1. Create `js/tools/<file>.js` that exports `mount(root, tool)`. Use `L('ગુજરાતી', 'English')` for text in both languages.
2. Add it to `TOOLS` in `js/tools.js`.
3. Add its file name to `SHELL` in `sw.js` so that it works offline.

## Libraries in `vendor`

Tesseract.js 7.0.0 with tessdata_fast 4.1.0 (Apache 2.0), PDF.js 3.11.174 (Apache 2.0), SheetJS 0.18.5 (Apache 2.0), Hind Vadodara font (OFL 1.1). After replacing any of these files, raise `VENDOR` in `sw.js`.
