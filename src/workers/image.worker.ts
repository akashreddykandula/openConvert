import { encodeBmp, targetSize } from '../utils/bmp';
import { UserError } from '../utils/errors';
import { serve } from './reply';

export interface ImageRequest {
  file: File;
  format: 'jpg' | 'png' | 'webp' | 'bmp' | 'tiff';
  quality: number;
  background: string;
  width: number;
  height: number;
  keepAspect: boolean;
}

const MAX_PIXELS = 50_000_000;
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;

function checkSize(w: number, h: number) {
  if (!w || !h || w * h > MAX_PIXELS || w > 16384 || h > 16384) {
    throw new UserError('The image dimensions are too large (limit is 50 megapixels, 16384 px per side).');
  }
}

async function decode(file: File): Promise<ImageBitmap> {
  if (/\.tiff?$/i.test(file.name)) {
    const UTIF = (await import('utif2')).default;
    const buffer = await file.arrayBuffer();
    const [page] = UTIF.decode(buffer);
    if (!page) throw new UserError('This TIFF contains no readable image.');
    const tag = (name: 't256' | 't257') => Number((page[name] as number[] | undefined)?.[0]);
    checkSize(tag('t256'), tag('t257'));
    UTIF.decodeImage(buffer, page);
    const rgba = UTIF.toRGBA8(page);
    if (rgba.length !== page.width * page.height * 4) throw new UserError('This TIFF variant is not supported.');
    return createImageBitmap(new ImageData(new Uint8ClampedArray(rgba), page.width, page.height));
  }
  try {
    return await createImageBitmap(file);
  } catch {
    throw new UserError('This image is damaged or your browser cannot decode it.');
  }
}

serve<ImageRequest, Blob>(async (req, progress) => {
  const bitmap = await decode(req.file);
  checkSize(bitmap.width, bitmap.height);
  progress(0.4);
  const { width, height } = targetSize(bitmap.width, bitmap.height, req.width, req.height, req.keepAspect);
  checkSize(width, height);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new UserError('Your browser could not create a drawing surface.');
  if (req.format === 'jpg' || req.format === 'bmp') {
    ctx.fillStyle = req.background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  progress(0.7);
  if (req.format === 'bmp') {
    return new Blob([encodeBmp(ctx.getImageData(0, 0, width, height).data, width, height)], { type: 'image/bmp' });
  }
  if (req.format === 'tiff') {
    const UTIF = (await import('utif2')).default;
    const data = ctx.getImageData(0, 0, width, height).data;
    return new Blob([UTIF.encodeImage(new Uint8Array(data.buffer), width, height)], { type: 'image/tiff' });
  }
  const type = MIME[req.format];
  const blob = await canvas.convertToBlob({ type, quality: req.quality / 100 });
  if (blob.type !== type) throw new UserError(`Your browser cannot create ${req.format.toUpperCase()} files.`);
  return blob;
});
