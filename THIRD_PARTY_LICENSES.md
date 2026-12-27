# Third-party licenses

Generated from the installed production dependencies (direct dependencies). Transitive packages keep their own licenses inside `node_modules`.

| Package | Version | License |
|---|---|---|
| @ffmpeg/core | 0.13.0 | GPL-2.0-or-later |
| @ffmpeg/ffmpeg | 0.13.0 | MIT |
| @fontsource-variable/bricolage-grotesque | 6.0.1 | OFL-1.1 |
| @fontsource-variable/figtree | 6.0.0 | OFL-1.1 |
| @pdf-lib/fontkit | 1.1.1 | MIT |
| @tesseract.js-data/eng | 1.0.0 | MIT |
| dejavu-fonts-ttf | 2.37.3 | SEE LICENSE IN README.md AND LICENSE |
| docx | 9.21.0 | MIT |
| docx-preview | 0.4.1 | Apache-2.0 |
| html2canvas-pro | 2.7.0 | MIT |
| jszip | 3.10.2 | (MIT OR GPL-3.0-or-later) |
| lucide-react | 1.96.0 | ISC |
| pdf-lib | 1.17.1 | MIT |
| pdfjs-dist | 6.5.438 | Apache-2.0 |
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |
| react-router-dom | 7.18.8 | MIT |
| tesseract.js | 7.0.0 | Apache-2.0 |
| tesseract.js-core | 7.0.0 | Apache-2.0 |
| utif2 | 4.1.0 | MIT |
| xlsx | 0.18.5 | Apache-2.0 |

## Notes

- **@ffmpeg/core (GPL-2.0-or-later)** bundles FFmpeg with GPL components such as x264, plus other codec libraries with their own licenses. The build copies it to `dist/vendor/ffmpeg`. If you distribute or host the app, you are distributing GPL binaries: keep the license notice and make the corresponding source available (https://github.com/ffmpegwasm/ffmpeg.wasm). To avoid this, remove the audio and video tools and the `@ffmpeg/*` packages.
- **Codec patents:** H.264 and AAC may be covered by patents in some countries. This is separate from copyright licensing.
- **DejaVu fonts** use the permissive Bitstream Vera / DejaVu license.
- **Tesseract** engine and English trained data are Apache-2.0.
- **Fonts:** Figtree and Bricolage Grotesque are under the SIL Open Font License 1.1.
- The illustrations in `public/art` were drawn for this project (`scripts/make-art.mjs`) and are MIT licensed with it.
