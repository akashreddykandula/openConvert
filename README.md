# OpenConvert

**Convert Anything. In Bulk.** A free, open-source bulk file converter that runs entirely in your browser. No accounts, payments, uploads, analytics or AI services.

## Main features

- Drag and drop or browse, up to 200 files and 1 GB per queue
- Queue with limited concurrency, per-file and overall progress, cancel, retry and remove
- Individual downloads or one ZIP with a `conversion-summary.txt`
- Content checks (file signatures), size limits, duplicate detection, safe and collision-free filenames
- Light and dark themes, responsive from 320px

## Supported conversion formats

| Area | Conversions |
|---|---|
| Images | JPG, PNG, WebP, BMP, TIFF → JPG, PNG, WebP, BMP, TIFF; compress; resize |
| PDF | to PNG/JPG, images → PDF, merge, split, extract pages, compress (basic), to text |
| OCR | JPG, PNG, WebP, PDF → TXT, optional DOCX |
| Word | DOCX → PDF, PDF → DOCX |
| Documents | XLSX/XLS → CSV, CSV → XLSX, XLS → XLSX, JSON → CSV, CSV → JSON, TXT → PDF |
| Audio | MP3, WAV, OGG, FLAC, M4A → MP3 or WAV |
| Video | MP4/MOV → WebM; MP4/WebM/MOV/MKV/AVI → GIF, MP3/WAV, compressed MP4 |

The automated tests cover every tool, but not every input extension. BMP, TIFF, WebP, WAV, MP3 and MP4 inputs are tested. OGG, FLAC, M4A, MOV, MKV, AVI and WebM inputs are accepted and depend on the FFmpeg build, but are **not tested**. OCR is tested in English only.

## Feature limitations

- PPTX, legacy `.doc` and HTML → PDF are not implemented.
- **DOCX → PDF** is laid out by the browser (docx-preview), not by Microsoft Word, so line breaks, page breaks and fonts can differ. Pages are saved as images with a hidden searchable text layer. Very complex documents (floating shapes, charts, SmartArt, footnote placement, multiple columns) may not render correctly. Text in scripts outside the DejaVu font is visible but not searchable.
- **PDF → DOCX** "Editable text" rebuilds paragraphs, headings, bold and italic only. Tables, pictures, columns, colours and vector graphics are not rebuilt, and right-to-left text may be misordered. "Exact look" places a picture of each page in Word and is not editable.
- TIFF: only the first page is read; output is uncompressed.
- XLS → XLSX and CSV/XLSX conversions keep cell data, not styling, charts or macros.
- PDF compression is basic. "Image-based" mode removes selectable text and links. A file that would not shrink is reported instead of returned.
- PDF merge/split does not preserve document-level features such as bookmarks or some form behaviour.
- TXT → PDF covers Latin, Greek and Cyrillic. Other scripts are rejected with a message.
- Animated images are converted as a single frame.

## Screenshots

| Home | Tool page | Mobile |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Tool](docs/screenshots/tool.png) | ![Mobile](docs/screenshots/mobile-dark.png) |

## Technology stack

React 19, Vite, TypeScript (strict), Tailwind CSS 4, React Router, Lucide, docx-preview, html2canvas-pro, PDF.js, pdf-lib, Tesseract.js, FFmpeg.wasm, SheetJS, JSZip, utif2, docx, Vitest, Playwright, ESLint.

## Prerequisites

Node.js 22.12 or newer and npm. Check with `node -v`.

## Installation and development

macOS and Linux (Terminal):

```bash
unzip OpenConvert-Complete-Source.zip
cd openconvert
npm ci
npm run dev
```

Windows (PowerShell):

```powershell
Expand-Archive OpenConvert-Complete-Source.zip -DestinationPath .
cd openconvert
npm ci
npm run dev
```

Open http://localhost:5173. `npm run dev` and `npm run build` first copy the engine files from `node_modules` into `public/vendor`.

## Production build

```bash
npm run build      # output in dist/
npm run preview    # serve it locally
```

`dist/` is a static site. Serve it from the domain root with all unknown paths rewritten to `index.html` (`public/_redirects` does this on Netlify). For a sub-folder, set `base` in `vite.config.ts` and adjust the `/theme.js` and `/favicon.svg` paths in `index.html`. The FFmpeg WebAssembly file is over 30 MB, which exceeds the per-file limit of some hosts (Cloudflare Pages: 25 MB).

## Tests

```bash
npm run lint
npm run typecheck
npm test                          # unit tests
npx playwright install chromium   # once
npm run test:e2e                  # builds, then drives Chromium
```

To use an existing Chromium, set `CHROMIUM_PATH` to its executable.

## How to use

1. Pick a tool (or drop files on the home page to see matching tools).
2. Add files and adjust settings.
3. Press **Convert**.
4. Download files individually or press **Download ZIP**.

## Bulk conversion

Add many files at once and set **Files at a time** (audio and video run one at a time). A failed file does not stop the others; use **Retry failed**. **Cancel all** stops the batch. Changing a setting resets finished results so they always match the settings. Merge and Images to PDF create one output from the list, in the order shown.

## Privacy architecture

Files are read in the page and processed in Web Workers or WebAssembly. Nothing is uploaded and there is no server component. The app stores only your theme choice. Engine files, English OCR data and the PDF font are served by the app itself. **One exception:** choosing a non-English OCR language makes Tesseract.js download that language data from its default CDN (jsDelivr). Your files are still not sent.

## Browser compatibility

Tested automatically in desktop Chromium only, including mobile-sized viewports. Current Chrome, Edge, Firefox and Safari 16.4+ have the required APIs (`OffscreenCanvas`, module workers), but **Firefox, Safari and real phones have not been tested**. Some browsers cannot encode WebP; the app reports this.

## Known limitations

- Large files are bound by browser memory, especially on phones. Limits: images 50 MB, PDF 100 MB, OCR 30 MB, documents 20 MB, audio 100 MB, video 200 MB. These are caps, not guarantees.
- Video conversion is single-threaded and slow.
- No offline installation (no service worker).
- `xlsx` 0.18.5, the latest release on npm, has published advisories ([prototype pollution](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6), [ReDoS](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9)). Workbooks are parsed in a disposable Web Worker to contain the effect. SheetJS publishes fixed versions on its own CDN; upgrade with `npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` and re-run the tests (check their site for the newest version).

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm ci` fails | Use Node 22.12+; delete `node_modules` and retry |
| Engine "could not be downloaded/loaded" | Run `npm run vendor`, then reload |
| 404 after refreshing a page | Configure the SPA fallback on your host |
| Out of memory | Fewer files at a time, smaller files, desktop browser |

## Project structure

```
src/
  components/   common, layout, upload, conversion
  config/       tool registry
  converters/   image, pdf, ocr, documents, media
  workers/      image, pdf, spreadsheet workers
  services/     queue (bulk engine), zip, download
  hooks/ pages/ types/ utils/
scripts/        copy-vendor.mjs, make-art.mjs (tool illustrations)
public/art/     original SVG illustration per tool
tests/          unit, e2e, fixtures
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT for this project's code ([LICENSE](LICENSE)). Dependencies keep their own licenses; FFmpeg.wasm's core is GPL. See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

## Future improvements

PWA offline support, Firefox and Safari test runs, multi-page TIFF, ICO/AVIF output, more bundled OCR languages, multi-threaded FFmpeg.
