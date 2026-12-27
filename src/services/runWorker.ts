import { abortError, UserError } from '../utils/errors';
import type { WorkerReply } from '../workers/reply';

/** Runs one task in a fresh worker. The worker is always terminated, which frees its memory. */
export function runWorker<T>(
  create: () => Worker,
  request: unknown,
  signal: AbortSignal,
  onProgress?: (fraction: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(abortError());
    const worker = create();
    const finish = () => {
      worker.terminate();
      signal.removeEventListener('abort', onAbort);
    };
    const onAbort = () => { finish(); reject(abortError()); };
    signal.addEventListener('abort', onAbort);
    worker.onmessage = (event: MessageEvent<WorkerReply<T>>) => {
      const reply = event.data;
      if (reply.type === 'progress') return onProgress?.(reply.value);
      finish();
      if (reply.type === 'done') return resolve(reply.result);
      const error = reply.userFacing ? new UserError(reply.message) : new Error(reply.message);
      if (!reply.userFacing) error.name = reply.name;
      reject(error);
    };
    worker.onerror = () => {
      finish();
      reject(new UserError('The conversion engine stopped unexpectedly. The file may be too large for this device.'));
    };
    worker.postMessage(request);
  });
}
