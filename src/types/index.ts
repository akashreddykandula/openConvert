export type Category = 'image' | 'pdf' | 'ocr' | 'document' | 'audio' | 'video';
export type Status = 'waiting' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type Options = Record<string, string | number | boolean>;

export interface OutputFile {
  name: string;
  blob: Blob;
  /** Extracted text, set by text-producing tools so it can be previewed and copied. */
  text?: string;
}

export interface ConvertContext {
  options: Options;
  signal: AbortSignal;
  onProgress: (fraction: number, note?: string) => void;
}

export type Converter = (files: File[], ctx: ConvertContext) => Promise<OutputFile[]>;

export interface Choice { value: string; label: string }

export type Field = {
  key: string;
  label: string;
  help?: string;
  showIf?: (options: Options) => boolean;
} & (
  | { type: 'select'; default: string; choices: Choice[] }
  | { type: 'range'; default: number; min: number; max: number; step: number; unit?: string }
  | { type: 'number'; default: number; min: number; max: number; placeholder?: string }
  | { type: 'text'; default: string; placeholder?: string }
  | { type: 'checkbox'; default: boolean }
  | { type: 'color'; default: string }
);

export interface Tool {
  id: string;
  title: string;
  category: Category;
  description: string;
  /** Lower-case extensions without the dot. */
  accept: string[];
  outputLabel: string;
  fields: Field[];
  /** When true, all queued files are merged into a single job. */
  combine?: boolean;
  minFiles?: number;
  maxSizeMB: number;
  /** Upper limit on simultaneous jobs for this tool. */
  maxConcurrency: number;
  popular?: boolean;
  notice?: string;
  load: () => Promise<Converter>;
}
