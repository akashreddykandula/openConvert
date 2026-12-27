// Draws the original tool illustrations in public/art. Run: node scripts/make-art.mjs
import { mkdir, writeFile } from 'node:fs/promises';

// One hue per file type, used consistently across all artwork.
const C = { JPG: '#ff5d73', PNG: '#6c4dff', WEBP: '#0fb89a', IMG: '#ff8a3d', PDF: '#f0364f', DOCX: '#2472e8', TXT: '#59627a', CSV: '#12a15f', XLSX: '#0b8a4b', XLS: '#5aa83a', JSON: '#d98a00', MP3: '#e0399c', WAV: '#8b3ddb', MP4: '#3656d4', WEBM: '#0891b2', GIF: '#ea6a12', BMP: '#b4539a', TIFF: '#7a62c9' };

const rect = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const line = (d, stroke = '#fff', width = 7) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const content = {
  image: (c) => `<circle cx="34" cy="38" r="10" fill="#ffc43d"/><path d="M12 98 40 62l18 22 14-16 26 30z" fill="${c}" opacity=".85"/>`,
  text: (c) => [28, 42, 56, 70, 84].map((y, i) => rect(16, y, i % 2 ? 62 : 78, 6, 3, c, 'opacity=".4"')).join(''),
  grid: (c) => [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((k) => rect(14 + k * 29, 26 + r * 19, 25, 15, 3, c, `opacity="${r ? 0.28 : 0.85}"`))).join(''),
  wave: (c) => [18, 34, 56, 40, 66, 30, 46, 22].map((h, i) => rect(14 + i * 11, 64 - h / 2, 6, h, 3, c)).join(''),
  video: (c) => `${rect(14, 32, 82, 58, 8, c, 'opacity=".85"')}<path d="M47 49v24l21-12z" fill="#fff"/>`,
  code: (c) => `${line('M36 42 18 62l18 20M74 42l18 20-18 20', c, 8)}${line('M62 36 48 88', c, 6)}`,
};

/** A tilted sheet of paper with a folded corner, sample content and a format label. */
const sheet = (x, y, angle, label, kind) => {
  const c = C[label];
  return `<g transform="translate(${x} ${y}) rotate(${angle} 55 72)">
    <path d="M10 6h72l30 30v106a10 10 0 0 1-10 10H10A10 10 0 0 1 0 142V16A10 10 0 0 1 10 6z" transform="translate(4 8)" fill="#14103a" opacity=".22"/>
    <path d="M10 0h72l28 28v106a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10V10A10 10 0 0 1 10 0z" fill="#fff"/>
    <path d="M82 0l28 28H90a8 8 0 0 1-8-8z" fill="${c}" opacity=".35"/>
    ${content[kind](c)}
    ${rect(12, 108, 86, 24, 12, c)}<text x="55" y="125" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#fff">${label}</text>
  </g>`;
};

const badge = (inner, fill = '#17123a') => `<g transform="translate(200 120)"><circle r="31" fill="${fill}" stroke="#fff" stroke-width="5"/>${inner}</g>`;
const icons = {
  swap: line('M-12-6h23l-8-8M12 7h-23l8 8', '#fff', 4.5),
  shrink: line('M-14-14-4-4M-4-13v9h-9M14 14 4 4M4 13V4h9', '#fff', 4.5),
  resize: line('M-12 12 12-12M-12 0v12H0M12 0v-12H0', '#fff', 4.5),
  plus: line('M-13 0h26M0-13v26', '#fff', 5),
  cut: `<circle cx="-9" cy="9" r="5" fill="none" stroke="#fff" stroke-width="3.5"/><circle cx="9" cy="9" r="5" fill="none" stroke="#fff" stroke-width="3.5"/>${line('M-6 5 9-13M6 5-9-13', '#fff', 3.5)}`,
  scan: line('M-14-7v-7h7M7-14h7v7M14 7v7H7M-7 14h-7V7M-14 0h28', '#fff', 4),
  pick: line('M-12 1-3 10 13-10', '#fff', 5.5),
};

function art(id, [a, b], icon, left, right) {
  const many = (list, x, angle) => list.map(([label, kind], i) => sheet(x + i * 24 - (list.length - 1) * 12, 48 + i * 10 - (list.length - 1) * 5, angle + i * 7, label, kind)).join('');
  return [id, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="400" height="240" fill="url(#g)"/>
  <circle cx="350" cy="20" r="90" fill="#fff" opacity=".14"/><circle cx="30" cy="230" r="80" fill="#fff" opacity=".12"/>
  <circle cx="200" cy="120" r="104" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 11" opacity=".55"/>
  <circle cx="44" cy="44" r="7" fill="#ffe16b"/><path d="M354 186l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#fff"/>
  ${many(left, 58, -9)}${many(right, 232, 6)}${badge(icons[icon])}
</svg>`];
}

const i = (l) => [l, 'image'];
const t = (l) => [l, 'text'];
const g = (l) => [l, 'grid'];
const w = (l) => [l, 'wave'];
const v = (l) => [l, 'video'];

const all = [
  art('jpg-to-png', ['#ff9a5a', '#d93d8c'], 'swap', [i('JPG')], [i('PNG')]),
  art('png-to-jpg', ['#7b5cff', '#ff5d8f'], 'swap', [i('PNG')], [i('JPG')]),
  art('webp-converter', ['#12c2a9', '#3668e8'], 'swap', [i('PNG'), i('JPG')], [i('WEBP')]),
  art('image-converter', ['#ffb22e', '#f0456a'], 'swap', [i('TIFF'), i('BMP')], [i('PNG')]),
  art('image-compressor', ['#2fa8ff', '#6c4dff'], 'shrink', [i('JPG')], [i('WEBP')]),
  art('image-resizer', ['#ff6f91', '#8b3ddb'], 'resize', [i('IMG')], [i('PNG')]),
  art('pdf-to-docx', ['#ff6b6b', '#2f6fe4'], 'swap', [t('PDF')], [t('DOCX')]),
  art('docx-to-pdf', ['#2fa8ff', '#e8356d'], 'swap', [t('DOCX')], [t('PDF')]),
  art('pdf-to-images', ['#f0364f', '#ff9f43'], 'swap', [t('PDF')], [i('JPG'), i('PNG')]),
  art('images-to-pdf', ['#15b89a', '#7b5cff'], 'plus', [i('PNG'), i('JPG')], [i('PDF')]),
  art('pdf-merge', ['#e83a5f', '#7a2fd0'], 'plus', [t('PDF'), t('PDF')], [t('PDF')]),
  art('pdf-split', ['#ff7a45', '#c9257a'], 'cut', [t('PDF')], [t('PDF'), t('PDF')]),
  art('pdf-extract', ['#ff5d73', '#5b46dd'], 'pick', [t('PDF'), t('PDF')], [t('PDF')]),
  art('pdf-compress', ['#c2334d', '#3b2a8c'], 'shrink', [i('PDF')], [t('PDF')]),
  art('pdf-to-text', ['#f0536a', '#4a5578'], 'swap', [t('PDF')], [t('TXT')]),
  art('image-to-text', ['#00b3c7', '#5b46dd'], 'scan', [i('IMG')], [t('TXT')]),
  art('excel-to-csv', ['#0ea768', '#0b7fa8'], 'swap', [g('XLSX')], [t('CSV')]),
  art('csv-to-excel', ['#9ccf2f', '#0b8a6b'], 'swap', [t('CSV')], [g('XLSX')]),
  art('xls-to-xlsx', ['#5fc24a', '#1565a8'], 'swap', [g('XLS')], [g('XLSX')]),
  art('json-to-csv', ['#ffc233', '#0f9d6b'], 'swap', [['JSON', 'code']], [g('CSV')]),
  art('csv-to-json', ['#12a15f', '#f29d0b'], 'swap', [g('CSV')], [['JSON', 'code']]),
  art('txt-to-pdf', ['#7d879f', '#e8356d'], 'swap', [t('TXT')], [t('PDF')]),
  art('audio-converter', ['#ff4fa3', '#6c2fd6'], 'swap', [w('WAV')], [w('MP3')]),
  art('mp4-to-webm', ['#3656d4', '#06a6c4'], 'swap', [v('MP4')], [v('WEBM')]),
  art('video-to-gif', ['#6c4dff', '#ff7a2e'], 'swap', [v('MP4')], [v('GIF')]),
  art('extract-audio', ['#2b4bd0', '#e0399c'], 'pick', [v('MP4')], [w('MP3')]),
  art('video-compressor', ['#0891b2', '#3b2a8c'], 'shrink', [v('MP4')], [v('MP4')]),
];

await mkdir('public/art', { recursive: true });
for (const [id, svg] of all) await writeFile(`public/art/${id}.svg`, svg);
console.log(`${all.length} illustrations written`);
