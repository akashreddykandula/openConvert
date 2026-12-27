import { UploadCloud } from 'lucide-react';
import { useId, useRef, useState } from 'react';

interface Props { accept: string[]; hint: string; onFiles: (files: File[]) => void }

export function Dropzone({ accept, hint, onFiles }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const id = useId();
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }}
      className={`flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors ${over ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
    >
      <UploadCloud size={36} aria-hidden className="text-brand-500" />
      <p className="mt-3 font-semibold">Drag and drop files here</p>
      <p id={id} className="muted mt-1 max-w-md text-sm">{hint}</p>
      <button type="button" className="btn-primary mt-4 w-full sm:w-auto" onClick={() => input.current?.click()} aria-describedby={id}>Browse Files</button>
      <input
        ref={input} type="file" multiple className="sr-only" tabIndex={-1} aria-label="Choose files"
        accept={accept.map((e) => `.${e}`).join(',')}
        onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }}
      />
    </div>
  );
}
