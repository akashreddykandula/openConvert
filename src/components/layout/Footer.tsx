import { Link } from 'react-router-dom';

/** Replace with your repository address. */
const REPO_URL = 'https://github.com/your-username/openconvert';

export function Footer() {
  return (
    <footer className="night mt-20 py-12 text-sm text-white [&_.muted]:text-indigo-100/80">
      <div className="container-page grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h2 className="font-semibold">Open source</h2>
          <p className="muted mt-2">OpenConvert is free software. Read it, fork it, host it yourself.</p>
          <a className="mt-2 inline-block py-1 font-medium text-mango underline" href={REPO_URL} rel="noreferrer" target="_blank">GitHub repository (placeholder)</a>
        </div>
        <div>
          <h2 className="font-semibold">Supported formats</h2>
          <p className="muted mt-2">JPG, PNG, WebP, BMP, TIFF, PDF, DOCX, XLSX, XLS, CSV, JSON, TXT, MP3, WAV, OGG, FLAC, M4A, MP4, MOV, WebM, MKV, AVI, GIF. See <Link to="/about" className="underline">what converts to what</Link>.</p>
        </div>
        <div>
          <h2 className="font-semibold">Privacy</h2>
          <p className="muted mt-2">Conversions run in your browser. There are no accounts, uploads or analytics.</p>
        </div>
        <div>
          <h2 className="font-semibold">License</h2>
          <p className="muted mt-2">App code is MIT licensed. The FFmpeg engine used for audio and video is GPL licensed. <Link to="/about" className="underline">Details</Link>.</p>
        </div>
      </div>
    </footer>
  );
}
