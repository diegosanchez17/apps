import { describe, expect, it } from 'vitest';
import { migrate, type Session, type SetLog } from './data';
import { hasPast, pastHtml } from './past-sets';

const now = new Date(2026, 11, 30, 18);
const set = (weight: string, reps: string): SetLog => ({ weight, reps, done: true });
const session = (id: string, date: Date, entries: Session['entries']): Session => ({ id, routineId: 'r', dayId: 'd', date: date.toISOString(), entries }) as Session;
const gym = (...sessions: Session[]) => { const data = migrate({ sessions: [] }); data.sessions = sessions; return data; };
const words = (html: string): string => html.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('the last times of an exercise', () => {
  const data = gym(
    session('a', new Date(2025, 10, 3), { remo: [set('80', '10')] }),
    session('b', new Date(2026, 11, 1), { remo: [set('60', '8'), set('60', '7')] }),
    session('c', new Date(2026, 11, 8), { remo: [set('62,5', '8')], curl: [set('10', '12')] }),
    session('d', new Date(2026, 11, 15), { remo: [set('', '')] }),
    session('e', new Date(2026, 11, 22), { remo: [set('65', '8'), set('65', '6'), set('60', '8')] }),
  );

  it('shows the latest three with something written down, newest first, and the record with its date', () => {
    const text = words(pastHtml(data, 'remo', now));
    expect(text).toMatch(/^Tus últimas veces 22 dic 65 kg × 8, 6 · 60 kg × 8 8 dic 62,5 kg × 8 1 dic 60 kg × 8, 7 Récord 80 kg × 10 3 nov 2025$/);
  });

  it('speaks of one time when there is only one, with no record yet', () => {
    expect(words(pastHtml(data, 'curl', now))).toBe('Tu última vez 8 dic 10 kg × 12');
  });

  it('has nothing to show the first time', () => {
    expect(pastHtml(data, 'jalon', now)).toBe('');
    expect(hasPast(data, 'jalon')).toBe(false);
    expect(hasPast(data, 'remo')).toBe(true);
  });
});
