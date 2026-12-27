import type { Category, Field, Tool } from "../types";

export const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "bmp", "tif", "tiff"];
const AUDIO_EXT = ["mp3", "wav", "ogg", "flac", "m4a"];
const VIDEO_EXT = ["mp4", "webm", "mov", "mkv", "avi"];

export const CATEGORIES: Record<Category, { title: string; blurb: string }> = {
  image: {
    title: "Image tools",
    blurb: "Convert, compress and resize JPG, PNG, WebP, BMP and TIFF.",
  },
  pdf: {
    title: "PDF tools",
    blurb: "Merge, split, render, compress and extract.",
  },
  ocr: { title: "OCR tools", blurb: "Read text from images and scanned PDFs." },
  document: {
    title: "Document tools",
    blurb: "Spreadsheets, CSV, JSON and plain text.",
  },
  audio: {
    title: "Audio tools",
    blurb: "Convert between MP3 and WAV in the browser.",
  },
  video: {
    title: "Video tools",
    blurb: "WebM, GIF, audio extraction and compression.",
  },
};

const quality = (value: number): Field => ({
  key: "quality",
  label: "Quality",
  type: "range",
  default: value,
  min: 10,
  max: 100,
  step: 1,
  unit: "%",
  help: "Applies to JPG and WebP output. PNG, BMP and TIFF are lossless.",
});
const background: Field = {
  key: "background",
  label: "Background for transparent areas",
  type: "color",
  default: "#ffffff",
  help: "Used for JPG and BMP, which have no transparency.",
};
const formats = (values: string[]) =>
  values.map((v) => ({ value: v, label: v.toUpperCase() }));
const dimensions: Field[] = [
  {
    key: "width",
    label: "Width (px)",
    type: "number",
    default: 0,
    min: 0,
    max: 16384,
    placeholder: "Auto",
  },
  {
    key: "height",
    label: "Height (px)",
    type: "number",
    default: 0,
    min: 0,
    max: 16384,
    placeholder: "Auto",
  },
  {
    key: "keepAspect",
    label: "Maintain aspect ratio",
    type: "checkbox",
    default: true,
    help: "Fits each image inside the width and height.",
  },
];
const pageSize = (auto: boolean): Field => ({
  key: "pageSize",
  label: "Page size",
  type: "select",
  default: auto ? "fit" : "a4",
  choices: [
    ...(auto ? [{ value: "fit", label: "Match image" }] : []),
    { value: "a4", label: "A4" },
    { value: "letter", label: "US Letter" },
  ],
});
const ranges = (
  label: string,
  help: string,
  showIf?: Field["showIf"],
): Field => ({
  key: "ranges",
  label,
  help,
  type: "text",
  default: "",
  placeholder: "1-3, 5, 8-",
  showIf,
});
const protect: Field = {
  key: "protect",
  label: "Guard against spreadsheet formulas",
  type: "checkbox",
  default: true,
  help: "Prefixes text that looks like a formula with an apostrophe.",
};
const bitrate: Field = {
  key: "bitrate",
  label: "MP3 bitrate",
  type: "select",
  default: "192",
  showIf: (o) => (o.format ?? "mp3") === "mp3",
  choices: ["96", "128", "192", "256", "320"].map((v) => ({
    value: v,
    label: `${v} kbps`,
  })),
};

const image =
  (mode: "convert" | "compress" | "resize", fixed?: "jpg" | "png") => () =>
    import("../converters/image").then((m) =>
      m.createImageConverter(mode, fixed),
    );
const pdf = () => import("../converters/pdf");
const docs = () => import("../converters/documents");
const media =
  (kind: "audio" | "extract" | "mp4-to-webm" | "gif" | "compress-video") =>
  () =>
    import("../converters/media").then((m) => m.createMediaConverter(kind));

const imageBase = {
  category: "image",
  maxSizeMB: 50,
  maxConcurrency: 4,
} as const;
const pdfBase = {
  category: "pdf",
  accept: ["pdf"],
  maxSizeMB: 100,
  maxConcurrency: 2,
} as const;
const docBase = {
  category: "document",
  fields: [] as Field[],
  maxSizeMB: 20,
  maxConcurrency: 3,
} as const;
const audioBase = {
  category: "audio",
  maxSizeMB: 100,
  maxConcurrency: 1,
} as const;
const videoBase = {
  category: "video",
  maxSizeMB: 200,
  maxConcurrency: 1,
  notice:
    "Video runs on your own device with single-threaded FFmpeg, so it is much slower than a desktop app. Short clips work best. The engine is a 30 MB+ download.",
} as const;
const mut = <T extends readonly string[]>(a: T) => [...a];

export const TOOLS: Tool[] = [
  {
    ...imageBase,
    id: "jpg-to-png",
    title: "JPG to PNG",
    description: "Turn JPG photos into lossless PNG files.",
    accept: ["jpg", "jpeg"],
    outputLabel: "PNG",
    fields: [],
    popular: true,
    load: image("convert", "png"),
  },
  {
    ...imageBase,
    id: "png-to-jpg",
    title: "PNG to JPG",
    description: "Make smaller JPGs and choose a background for transparency.",
    accept: ["png"],
    outputLabel: "JPG",
    fields: [quality(92), background],
    popular: true,
    load: image("convert", "jpg"),
  },
  {
    ...imageBase,
    id: "webp-converter",
    title: "WebP Converter",
    description: "Convert to or from WebP.",
    accept: ["jpg", "jpeg", "png", "webp"],
    outputLabel: "WebP, JPG or PNG",
    popular: true,
    fields: [
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "webp",
        choices: formats(["webp", "jpg", "png"]),
      },
      quality(90),
      background,
    ],
    load: image("convert"),
  },
  {
    ...imageBase,
    id: "image-converter",
    title: "Image Converter",
    description: "Convert between JPG, PNG, WebP, BMP and TIFF.",
    accept: IMAGE_EXT,
    outputLabel: "JPG, PNG, WebP, BMP, TIFF",
    fields: [
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "png",
        choices: formats(["jpg", "png", "webp", "bmp", "tiff"]),
        help: "Multi-page TIFF input: only the first page is converted.",
      },
      quality(92),
      background,
    ],
    load: image("convert"),
  },
  {
    ...imageBase,
    id: "image-compressor",
    title: "Image Compressor",
    description: "Reduce JPG and WebP file sizes.",
    accept: ["jpg", "jpeg", "png", "webp"],
    outputLabel: "Smaller image",
    popular: true,
    fields: [
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "keep",
        choices: [
          { value: "keep", label: "Keep original format" },
          ...formats(["jpg", "webp"]),
        ],
        help: "PNG is lossless here, so choose WebP or JPG to shrink PNG files[keep 23% below for 50kb or less].",
      },
      quality(70),
      background,
    ],
    load: image("compress"),
  },
  {
    ...imageBase,
    id: "image-resizer",
    title: "Image Resizer",
    description: "Resize many images to the same bounds.",
    accept: IMAGE_EXT,
    outputLabel: "Resized image",
    popular: true,
    fields: [
      ...dimensions,
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "keep",
        choices: [
          { value: "keep", label: "Keep original (BMP/TIFF become JPG)" },
          ...formats(["jpg", "png", "webp"]),
        ],
      },
      quality(92),
      background,
    ],
    load: image("resize"),
  },

  {
    ...pdfBase,
    id: "pdf-to-images",
    title: "PDF to Images",
    description: "Render every page to PNG or JPG.",
    accept: ["pdf"],
    outputLabel: "PNG or JPG",
    popular: true,
    fields: [
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "png",
        choices: formats(["png", "jpg"]),
      },
      {
        key: "dpi",
        label: "Resolution",
        type: "select",
        default: "150",
        choices: ["72", "150", "300"].map((v) => ({
          value: v,
          label: `${v} DPI`,
        })),
      },
      ranges("Pages", "Leave empty for all pages."),
    ],
    load: () => pdf().then((m) => m.pdfToImages),
  },
  {
    ...pdfBase,
    id: "images-to-pdf",
    title: "Images to PDF",
    description: "Combine images into one PDF, in list order.",
    accept: IMAGE_EXT.filter((e) => !e.startsWith("tif")),
    outputLabel: "PDF",
    combine: true,
    popular: true,
    fields: [
      pageSize(true),
      {
        key: "margin",
        label: "Margin",
        type: "range",
        default: 0,
        min: 0,
        max: 72,
        step: 6,
        unit: " pt",
      },
    ],
    load: () => pdf().then((m) => m.imagesToPdf),
  },
  {
    ...pdfBase,
    id: "pdf-merge",
    title: "PDF Merge",
    description: "Join PDFs in the order you arrange them.",
    accept: ["pdf"],
    outputLabel: "PDF",
    fields: [],
    combine: true,
    minFiles: 2,
    popular: true,
    load: () => pdf().then((m) => m.mergePdf),
  },
  {
    ...pdfBase,
    id: "pdf-split",
    title: "PDF Split",
    description: "Split by page range or into single pages.",
    accept: ["pdf"],
    outputLabel: "PDF files",
    popular: true,
    fields: [
      {
        key: "mode",
        label: "Split mode",
        type: "select",
        default: "pages",
        choices: [
          { value: "pages", label: "One file per page" },
          { value: "ranges", label: "One file per range" },
        ],
      },
      ranges(
        "Ranges",
        "Each comma-separated range becomes a file.",
        (o) => o.mode === "ranges",
      ),
    ],
    load: () => pdf().then((m) => m.splitPdf(false)),
  },
  {
    ...pdfBase,
    id: "pdf-extract",
    title: "Extract PDF Pages",
    description: "Pull chosen pages into one new PDF.",
    accept: ["pdf"],
    outputLabel: "PDF",
    fields: [
      ranges("Pages to keep", "Pages are written in the order you list them."),
    ],
    load: () => pdf().then((m) => m.splitPdf(true)),
  },
  {
    ...pdfBase,
    id: "pdf-compress",
    title: "PDF Compress",
    description: "Basic compression, reported honestly.",
    accept: ["pdf"],
    outputLabel: "PDF",
    fields: [
      {
        key: "mode",
        label: "Method",
        type: "select",
        default: "lossless",
        choices: [
          { value: "lossless", label: "Lossless re-save (small savings)" },
          { value: "rasterize", label: "Image-based (best for scans)" },
        ],
        help: "Image-based mode turns pages into pictures: text can no longer be selected and links are lost.",
      },
      {
        key: "dpi",
        label: "Resolution (DPI)",
        type: "range",
        default: 110,
        min: 72,
        max: 200,
        step: 2,
        showIf: (o) => o.mode === "rasterize",
      },
      {
        ...quality(65),
        help: "JPEG quality of each page.",
        showIf: (o) => o.mode === "rasterize",
      },
    ],
    load: () => pdf().then((m) => m.compressPdf),
  },
  {
    ...pdfBase,
    id: "pdf-to-text",
    title: "PDF to Text",
    description: "Extract selectable text from PDFs.",
    accept: ["pdf"],
    outputLabel: "TXT",
    fields: [],
    load: () => pdf().then((m) => m.pdfToText),
  },

  {
    id: "image-to-text",
    title: "Image to Text",
    category: "ocr",
    description: "OCR for images and scanned PDFs, on your device.",
    accept: ["jpg", "jpeg", "png", "webp", "pdf"],
    outputLabel: "TXT (and DOCX)",
    maxSizeMB: 30,
    maxConcurrency: 2,
    popular: true,
    notice:
      "English is included with the app. Other languages are downloaded the first time you use them and need an internet connection. Your files are never uploaded.",
    fields: [
      {
        key: "language",
        label: "Language",
        type: "select",
        default: "eng",
        choices: [
          ["eng", "English"],
          ["hin", "Hindi"],
          ["tel", "Telugu"],
          ["tam", "Tamil"],
          ["spa", "Spanish"],
          ["fra", "French"],
          ["deu", "German"],
          ["por", "Portuguese"],
          ["ara", "Arabic"],
          ["chi_sim", "Chinese (Simplified)"],
          ["jpn", "Japanese"],
        ].map(([value, label]) => ({ value: value!, label: label! })),
      },
      {
        key: "docx",
        label: "Also create a DOCX file",
        type: "checkbox",
        default: false,
      },
    ],
    load: () => import("../converters/ocr").then((m) => m.recognizeText),
  },

  {
    ...docBase,
    id: "excel-to-csv",
    title: "Excel to CSV",
    description: "One CSV per worksheet.",
    accept: ["xlsx", "xls"],
    outputLabel: "CSV",
    popular: true,
    fields: [
      {
        key: "delimiter",
        label: "Delimiter",
        type: "select",
        default: ",",
        choices: [
          { value: ",", label: "Comma" },
          { value: ";", label: "Semicolon" },
          { value: "tab", label: "Tab" },
        ],
      },
      {
        key: "bom",
        label: "Add UTF-8 BOM (helps Excel)",
        type: "checkbox",
        default: true,
      },
      protect,
    ],
    load: () => docs().then((m) => m.excelToCsv),
  },
  {
    ...docBase,
    id: "csv-to-excel",
    title: "CSV to Excel",
    description: "Create XLSX workbooks from CSV.",
    accept: ["csv"],
    outputLabel: "XLSX",
    popular: true,
    fields: [
      {
        key: "numbers",
        label: "Store numbers as numbers",
        type: "checkbox",
        default: true,
        help: "Values with leading zeros or over 15 characters stay as text.",
      },
    ],
    load: () => docs().then((m) => m.csvToExcel),
  },
  {
    ...docBase,
    id: "xls-to-xlsx",
    title: "XLS to XLSX",
    description:
      "Upgrade old workbooks. Cell data only; styling and macros are not kept.",
    accept: ["xls"],
    outputLabel: "XLSX",
    load: () => docs().then((m) => m.xlsToXlsx),
  },
  {
    ...docBase,
    id: "json-to-csv",
    title: "JSON to CSV",
    description: "Flatten JSON records into columns.",
    accept: ["json"],
    outputLabel: "CSV",
    fields: [protect],
    load: () => docs().then((m) => m.jsonToCsv),
  },
  {
    ...docBase,
    id: "csv-to-json",
    title: "CSV to JSON",
    description: "Turn rows into JSON objects.",
    accept: ["csv"],
    outputLabel: "JSON",
    fields: [
      {
        key: "header",
        label: "First row contains headers",
        type: "checkbox",
        default: true,
      },
    ],
    load: () => docs().then((m) => m.csvToJson),
  },
  {
    ...docBase,
    id: "txt-to-pdf",
    title: "TXT to PDF",
    description: "Paginated PDF from plain text (Latin, Greek, Cyrillic).",
    accept: ["txt"],
    outputLabel: "PDF",
    fields: [
      pageSize(false),
      {
        key: "fontSize",
        label: "Font size",
        type: "range",
        default: 11,
        min: 8,
        max: 18,
        step: 1,
        unit: " pt",
      },
    ],
    load: () => pdf().then((m) => m.textToPdf),
  },

  {
    ...audioBase,
    id: "audio-converter",
    title: "Audio Converter",
    description: "Convert WAV, MP3, OGG, FLAC and M4A to MP3 or WAV.",
    accept: mut(AUDIO_EXT),
    outputLabel: "MP3 or WAV",
    fields: [
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "mp3",
        choices: formats(["mp3", "wav"]),
      },
      bitrate,
    ],
    load: media("audio"),
  },
  {
    ...videoBase,
    id: "mp4-to-webm",
    title: "MP4 to WebM",
    description: "VP8 video with Vorbis audio.",
    accept: ["mp4", "mov"],
    outputLabel: "WebM",
    fields: [
      {
        key: "crf",
        label: "CRF (lower is better quality)",
        type: "range",
        default: 12,
        min: 4,
        max: 40,
        step: 1,
      },
    ],
    load: media("mp4-to-webm"),
  },
  {
    ...videoBase,
    id: "video-to-gif",
    title: "Video to GIF",
    description: "Animated GIF from a short clip.",
    accept: mut(VIDEO_EXT),
    outputLabel: "GIF",
    fields: [
      {
        key: "start",
        label: "Start (seconds)",
        type: "number",
        default: 0,
        min: 0,
        max: 36000,
      },
      {
        key: "duration",
        label: "Length (seconds)",
        type: "number",
        default: 5,
        min: 1,
        max: 30,
      },
      {
        key: "fps",
        label: "Frames per second",
        type: "range",
        default: 10,
        min: 5,
        max: 20,
        step: 1,
      },
      {
        key: "width",
        label: "Max width",
        type: "range",
        default: 480,
        min: 160,
        max: 800,
        step: 20,
        unit: " px",
      },
    ],
    load: media("gif"),
  },
  {
    ...videoBase,
    id: "extract-audio",
    title: "Extract Audio",
    description: "Save the soundtrack of a video.",
    accept: mut(VIDEO_EXT),
    outputLabel: "MP3 or WAV",
    fields: [
      {
        key: "format",
        label: "Output format",
        type: "select",
        default: "mp3",
        choices: formats(["mp3", "wav"]),
      },
      bitrate,
    ],
    load: media("extract"),
  },
  {
    ...videoBase,
    id: "video-compressor",
    title: "Video Compressor",
    description: "Re-encode to a smaller H.264 MP4.",
    accept: mut(VIDEO_EXT),
    outputLabel: "MP4",
    fields: [
      {
        key: "crf",
        label: "CRF (higher is smaller)",
        type: "range",
        default: 30,
        min: 20,
        max: 40,
        step: 1,
      },
    ],
    load: media("compress-video"),
  },
];

export const getTool = (id: string | undefined) =>
  TOOLS.find((t) => t.id === id);
export const defaultOptions = (tool: Tool) =>
  Object.fromEntries(tool.fields.map((f) => [f.key, f.default]));
