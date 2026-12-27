import { FFmpeg } from '@ffmpeg/ffmpeg';
import type { Converter } from '../../types';
import { abortError, throwIfAborted, UserError } from '../../utils/errors';
import { formatBytes, getExtension, outputName } from '../../utils/files';
import { buildArgs, type MediaKind } from './args';

const vendor = () => new URL(`${import.meta.env.BASE_URL}vendor/ffmpeg/`, location.origin).href;

/** Downloads the engine with real byte progress and returns a same-origin blob URL. */
async function fetchAsBlobUrl(url: string, type: string, signal: AbortSignal, onBytes: (n: number) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new UserError('The media engine could not be downloaded.');
  const chunks: BlobPart[] = [];
  let received = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onBytes((received += value.byteLength));
  }
  return URL.createObjectURL(new Blob(chunks, { type }));
}

export const createMediaConverter = (kind: MediaKind): Converter => async ([file], { options, signal, onProgress }) => {
  throwIfAborted(signal);
  // A fresh instance per job releases all WebAssembly memory afterwards and makes cancel reliable.
  const ffmpeg = new FFmpeg();
  const onAbort = () => ffmpeg.terminate();
  signal.addEventListener('abort', onAbort);
  const urls: string[] = [];
  const logs: string[] = [];
  try {
    const note = (n: number) => onProgress(0, `Loading media engine (${formatBytes(n)})`);
    urls.push(await fetchAsBlobUrl(`${vendor()}ffmpeg-core.js`, 'text/javascript', signal, () => {}));
    urls.push(await fetchAsBlobUrl(`${vendor()}ffmpeg-core.wasm`, 'application/wasm', signal, note));
    await ffmpeg.load({ coreURL: urls[0], wasmURL: urls[1] });
    ffmpeg.on('log', ({ message }) => { logs.push(message); if (logs.length > 60) logs.shift(); });
    ffmpeg.on('progress', ({ progress }) => { if (progress >= 0 && progress <= 1) onProgress(progress, 'Converting'); });

    const input = `input.${getExtension(file!.name)}`;
    await ffmpeg.writeFile(input, new Uint8Array(await file!.arrayBuffer()));
    const { args, ext, mime } = buildArgs(kind, input, options);
    onProgress(0, 'Converting');
    const code = await ffmpeg.exec(args);
    if (code !== 0) {
      const log = logs.join('\n');
      console.warn('FFmpeg failed', log);
      if (/does not contain any stream|matches no streams/i.test(log)) throw new UserError('This file has no track of the kind needed (for example, a video without audio).');
      if (/memory|abort\(\)/i.test(log)) throw new UserError('The browser ran out of memory. Try a shorter or smaller file.');
      throw new UserError('The file could not be processed. Its codec may be unsupported or the file damaged.');
    }
    const data = await ffmpeg.readFile(`out.${ext}`);
    if (typeof data === 'string' || !data.byteLength) throw new UserError('The conversion produced an empty file.');
    const blob = new Blob([data as BlobPart], { type: mime });
    const suffix = kind === 'compress-video' ? '-compressed' : '';
    if (kind === 'compress-video' && blob.size >= file!.size) throw new UserError('No saving was possible at this quality. Try a higher CRF value.');
    return [{ name: outputName(file!.name, ext, suffix), blob }];
  } catch (error) {
    if (signal.aborted) throw abortError();
    throw error;
  } finally {
    signal.removeEventListener('abort', onAbort);
    ffmpeg.terminate();
    urls.forEach((u) => URL.revokeObjectURL(u));
  }
};
