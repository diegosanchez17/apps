import { describe, expect, it } from 'vitest';
import { baseName, formatSize, guessCategory, kindOf } from './documents';

describe('documents', () => {
  it('guesses the category from the file name', () => {
    expect(guessCategory('Boarding_Pass_IB3166.pdf')).toBe('transporte');
    expect(guessCategory('billete-renfe-AVE.pdf')).toBe('transporte');
    expect(guessCategory('Reserva Booking Koh Tao.pdf')).toBe('alojamiento');
    expect(guessCategory('Póliza seguro IATI.pdf')).toBe('seguros');
    expect(guessCategory('pasaporte_diego.jpg')).toBe('identidad');
    expect(guessCategory('ESTA_approval.pdf')).toBe('identidad');
    expect(guessCategory('entradas-museo.pdf')).toBe('reservas');
    expect(guessCategory('IMG_2041.jpg')).toBe('otros');
  });

  it('formats sizes in Spanish', () => {
    expect(formatSize(800)).toBe('800 B');
    expect(formatSize(2048)).toBe('2 KB');
    expect(formatSize(1572864)).toBe('1,5 MB');
  });

  it('tells PDFs and images apart', () => {
    expect(kindOf('application/pdf')).toBe('pdf');
    expect(kindOf('image/jpeg')).toBe('image');
    expect(kindOf('')).toBe('file');
  });

  it('turns a file name into a readable title', () => {
    expect(baseName('Boarding_Pass_IB3166.pdf')).toBe('Boarding Pass IB3166');
    expect(baseName('.pdf')).toBe('Documento');
  });
});
