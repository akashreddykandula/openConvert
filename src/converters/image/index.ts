import { runWorker } from '../../services/runWorker';
import type { Converter, Options } from '../../types';
import { getExtension, outputName } from '../../utils/files';
import type { ImageRequest } from '../../workers/image.worker';

const worker = () => new Worker(new URL('../../workers/image.worker.ts', import.meta.url), { type: 'module' });

type Mode = 'convert' | 'compress' | 'resize';

export function createImageConverter(mode: Mode, fixed?: ImageRequest['format']): Converter {
  return async ([file], { options, signal, onProgress }) => {
    const source = file!;
    const ext = getExtension(source.name);
    // "keep" retains the input format when the browser can write it.
    const keep = ext === 'jpeg' || ext === 'jpg' ? 'jpg' : ext === 'png' || ext === 'webp' ? ext : 'jpg';
    const chosen = fixed ?? String((options as Options).format ?? 'keep');
    const format = (chosen === 'keep' ? keep : chosen) as ImageRequest['format'];
    const request: ImageRequest = {
      file: source,
      format,
      quality: Number(options.quality ?? 92),
      background: String(options.background ?? '#ffffff'),
      width: Number(options.width ?? 0),
      height: Number(options.height ?? 0),
      keepAspect: options.keepAspect !== false,
    };
    const blob = await runWorker<Blob>(worker, request, signal, onProgress);
    if (mode === 'compress' && blob.size >= source.size && format === keep && ext === (keep === 'jpg' ? ext : keep)) {
      // Never hand back a "compressed" file that is bigger than the original.
      return [{ name: outputName(source.name, ext, '-already-optimal'), blob: source }];
    }
    const suffix = mode === 'compress' ? '-compressed' : mode === 'resize' ? '-resized' : '';
    return [{ name: outputName(source.name, format, suffix), blob }];
  };
}
