export const getExtension = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
};

export const baseName = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};

export function sanitizeFilename(name: string): string {
  const clean = name
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/g, '_')
    .replace(/^[.\s]+/, '')
    .replace(/[.\s]+$/, '');
  if (!clean) return 'file';
  if (clean.length <= 150) return clean;
  const ext = getExtension(clean);
  return ext ? `${clean.slice(0, 140)}.${ext.slice(0, 8)}` : clean.slice(0, 150);
}

export const outputName = (source: string, ext: string, suffix = '') =>
  sanitizeFilename(`${baseName(source)}${suffix}.${ext}`);

/** Returns `name`, or `name (2)`, `name (3)`... so it does not collide with anything in `used`. */
export function uniqueName(name: string, used: Set<string>): string {
  const ext = getExtension(name);
  const stem = ext ? name.slice(0, -(ext.length + 1)) : name;
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = ext ? `${stem} (${n}).${ext}` : `${stem} (${n})`;
  used.add(candidate.toLowerCase());
  return candidate;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) { value /= 1024; i++; }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[i]}`;
}

export const fileKey = (f: File) => `${f.name}:${f.size}:${f.lastModified}`;
