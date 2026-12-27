import { getExtension } from './files';

const ascii = (b: Uint8Array, start: number, text: string) =>
  [...text].every((c, i) => b[start + i] === c.charCodeAt(0));
const bytes = (b: Uint8Array, start: number, values: number[]) => values.every((v, i) => b[start + i] === v);

const zip = (b: Uint8Array) => bytes(b, 0, [0x50, 0x4b, 0x03, 0x04]);
const isoMedia = (b: Uint8Array) => ascii(b, 4, 'ftyp') || ascii(b, 4, 'moov') || ascii(b, 4, 'mdat') || ascii(b, 4, 'wide');
const ebml = (b: Uint8Array) => bytes(b, 0, [0x1a, 0x45, 0xdf, 0xa3]);
const isText = (b: Uint8Array) => !b.includes(0) || bytes(b, 0, [0xff, 0xfe]) || bytes(b, 0, [0xfe, 0xff]);

const checks: Record<string, (b: Uint8Array) => boolean> = {
  jpg: (b) => bytes(b, 0, [0xff, 0xd8, 0xff]),
  jpeg: (b) => bytes(b, 0, [0xff, 0xd8, 0xff]),
  png: (b) => bytes(b, 0, [0x89, 0x50, 0x4e, 0x47]),
  webp: (b) => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP'),
  bmp: (b) => ascii(b, 0, 'BM'),
  tif: (b) => bytes(b, 0, [0x49, 0x49, 0x2a, 0x00]) || bytes(b, 0, [0x4d, 0x4d, 0x00, 0x2a]),
  tiff: (b) => bytes(b, 0, [0x49, 0x49, 0x2a, 0x00]) || bytes(b, 0, [0x4d, 0x4d, 0x00, 0x2a]),
  pdf: (b) => new TextDecoder('latin1').decode(b.subarray(0, 1024)).includes('%PDF-'),
  xlsx: zip,
  docx: zip,
  xls: (b) => bytes(b, 0, [0xd0, 0xcf, 0x11, 0xe0]),
  csv: isText,
  json: isText,
  txt: isText,
  wav: (b) => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WAVE'),
  mp3: (b) => ascii(b, 0, 'ID3') || (b[0] === 0xff && ((b[1] ?? 0) & 0xe0) === 0xe0),
  ogg: (b) => ascii(b, 0, 'OggS'),
  flac: (b) => ascii(b, 0, 'fLaC'),
  m4a: isoMedia,
  mp4: isoMedia,
  mov: isoMedia,
  webm: ebml,
  mkv: ebml,
  avi: (b) => ascii(b, 0, 'RIFF') && ascii(b, 8, 'AVI '),
};

export const matchesSignature = (ext: string, head: Uint8Array) => checks[ext]?.(head) ?? false;

/** Returns a reason string when the file must be rejected, otherwise null. */
export async function validateFile(file: File, accept: string[], maxSizeMB: number): Promise<string | null> {
  const ext = getExtension(file.name);
  if (!accept.includes(ext)) return `Unsupported type. This tool accepts ${accept.map((e) => e.toUpperCase()).join(', ')}.`;
  if (file.size === 0) return 'The file is empty.';
  if (file.size > maxSizeMB * 1024 * 1024) return `The file is larger than the ${maxSizeMB} MB limit for this tool.`;
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  if (!matchesSignature(ext, head)) return `The contents do not match a .${ext} file.`;
  return null;
}
