export type WorkerReply<T> =
  | { type: 'progress'; value: number }
  | { type: 'done'; result: T }
  | { type: 'error'; name: string; message: string; userFacing: boolean };

export function serve<Req, Res>(handler: (request: Req, progress: (value: number) => void) => Promise<Res>) {
  const post = (reply: WorkerReply<Res>) => self.postMessage(reply);
  self.onmessage = async (event: MessageEvent<Req>) => {
    try {
      post({ type: 'done', result: await handler(event.data, (value) => post({ type: 'progress', value })) });
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      post({ type: 'error', name: error.name, message: error.message, userFacing: error.name === 'UserError' });
    }
  };
}
