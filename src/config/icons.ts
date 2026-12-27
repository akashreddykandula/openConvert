import { AudioLines, FileSpreadsheet, FileText, Film, Image, ScanText } from 'lucide-react';
import type { Category } from '../types';

export const CATEGORY_ICONS: Record<Category, typeof Image> = {
  image: Image, pdf: FileText, ocr: ScanText, document: FileSpreadsheet, audio: AudioLines, video: Film,
};
