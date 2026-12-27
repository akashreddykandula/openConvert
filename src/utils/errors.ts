/** An error whose message is safe and useful to show to the person using the app. */
export class UserError extends Error {
  override name = 'UserError';
}

export const abortError = () => new DOMException('Cancelled', 'AbortError');

export function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw abortError();
}

export function friendlyMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'UserError') return error.message;
    if (error.name === 'PasswordException' || /encrypted/i.test(error.message)) {
      return 'This PDF is password-protected. Remove the password and try again.';
    }
    if (error.name === 'InvalidPDFException' || /No PDF header|Failed to parse/i.test(error.message)) {
      return 'This PDF is damaged or not a valid PDF.';
    }
    if (error.name === 'RangeError' || /memory|allocation/i.test(error.message)) {
      return 'The browser ran out of memory. Try a smaller file or fewer files at once.';
    }
  }
  return 'This file could not be converted. It may be damaged or use an unsupported feature.';
}
