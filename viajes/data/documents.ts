// Helpers for trip documents that need no browser APIs: category guess, sizes, kinds and titles.
import { fold } from './countries';
import type { DocumentCategory } from './types';

// First match wins, so the specific kinds go before the generic «reservas».
const RULES: [DocumentCategory, RegExp][] = [
  ['identidad', /pasaporte|passport|visado|\bvisa\b|\bdni\b|\besta\b|\beta\b|evisa/],
  ['seguros', /seguro|insurance|poliza|iati|mapfre|intermundial|chapka|heymondo/],
  ['transporte', /billete|boarding|embarque|vuelo|flight|\btren\b|train|renfe|\bave\b|ryanair|iberia|vueling|easyjet|ferry|ferri|autobus|\bbus\b|alsa|flixbus|eticket|e ticket|alquiler de coche|car rental/],
  ['alojamiento', /hotel|booking|airbnb|hostal|hostel|apartamento|resort|alojamiento/],
  ['reservas', /entrada|ticket|reserva|\btour\b|excursion|museo|voucher|\bbono\b/],
];

/** Picks the most likely category from the file name; «otros» when nothing matches. */
export function guessCategory(fileName: string): DocumentCategory {
  const text = fold(fileName).replace(/[_\-.]+/g, ' ');
  return RULES.find(([, pattern]) => pattern.test(text))?.[0] ?? 'otros';
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export type DocumentKind = 'pdf' | 'image' | 'file';

export function kindOf(mimeType: string): DocumentKind {
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.startsWith('image/')) return 'image';
  return 'file';
}

/** File name without extension or underscores, as a title. */
export function baseName(fileName: string): string {
  return fileName.replace(/\.[^.]*$/, '').replace(/[_]+/g, ' ').trim() || 'Documento';
}
