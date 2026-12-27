import { Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { downloadBlob } from '../../services/download';
import type { OutputFile } from '../../types';

export function TextModal({ output, onClose }: { output: OutputFile; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'failed'>('idle');
  useEffect(() => { ref.current?.showModal(); }, []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(output.text ?? ''); setCopied('ok'); }
    catch { setCopied('failed'); }
  };
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="text-title" className="card m-auto w-[min(92vw,42rem)] p-4 text-inherit backdrop:bg-slate-950/60">
      <div className="flex items-center gap-2">
        <h2 id="text-title" className="min-w-0 flex-1 truncate font-semibold">{output.name}</h2>
        <button type="button" className="btn-icon" onClick={() => ref.current?.close()} aria-label="Close"><X size={20} /></button>
      </div>
      <textarea readOnly aria-label="Extracted text" className="input mt-2 h-[50vh] py-2 font-mono" value={output.text} />
      {copied === 'failed' && <p role="alert" className="mt-2 text-sm text-red-600">Copying was blocked. Select the text and copy it manually.</p>}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={() => void copy()}>{copied === 'ok' ? <Check size={16} /> : <Copy size={16} />}{copied === 'ok' ? 'Copied' : 'Copy text'}</button>
        <button type="button" className="btn-primary" onClick={() => downloadBlob(output.blob, output.name)}><Download size={16} />Download TXT</button>
      </div>
    </dialog>
  );
}
