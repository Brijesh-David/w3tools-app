# w3tools

રોજના કામના મફત tools, ગુજરાતી અને English માં. Free everyday tools in Gujarati and English: https://w3tools.pages.dev

- Runs entirely in the browser. Files are never uploaded, and `_headers` blocks connections to other sites.
- Installs as an app and works offline (`sw.js`, `manifest.webmanifest`).
- No build step: Cloudflare Pages serves this folder as it is.

## Tools

- Text: Gujarati OCR, old Gujarati fonts to Unicode, sort a list, count and tidy text
- PDF: exam paper from a question bank, join, split, arrange pages, crop, make smaller, photos to PDF, PDF to photos, page numbers, watermark, sign or stamp, write on a PDF, 2 or 4 pages on a sheet, hide or erase parts of pages
- Photos: photo or signature in KB, passport photo sheet, ID cards and certificates from Excel
- Phone and internet: Excel to contacts, WhatsApp without saving, QR codes, passwords
- Money: amount in words, EMI, GST, percentages
- Time: age, dates, timer and stopwatch, event countdown
- Units: land area, unit converter, number systems

## Releasing a version

Change the version in `js/version.js` (with a line in `NEWS`) and in `version.json`. Both must be the same: open apps compare them to offer an update.

## Adding a tool

1. Create `js/tools/<file>.js` that exports `mount(root, tool)`. Use `L('ગુજરાતી', 'English')` for text in both languages.
2. Add it to `TOOLS` in `js/tools.js`.
3. Draw its picture in `js/icons.js`, and write its steps in `js/help.js` if it needs any.
4. Add its file name to `SHELL` in `sw.js` so that it works offline.

## Libraries in `vendor`

Tesseract.js 7.0.0 with tessdata_fast 4.1.0 (Apache 2.0), PDF.js 3.11.174 (Apache 2.0), SheetJS 0.18.5 (Apache 2.0), pdf-lib 1.17.1 (MIT), qrcode-generator 2.0.4 (MIT), Hind Vadodara font (OFL 1.1). After replacing any of these files, raise `VENDOR` in `sw.js`.
