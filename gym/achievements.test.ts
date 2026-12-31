import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER } from './character';
import { migrate, type Session } from './data';
import { lifetimeStats, medalsFor } from './achievements';
import { GAME_IDS } from './games/state';

// Local dates, so «before 8» and the weeks read as the person lives them.
const at = (y: number, m: number, d: number, h = 18, min = 0): string => new Date(y, m - 1, d, h, min).toISOString();
const session = (date: string, extra: Partial<Session> = {}): Session => ({ id: date, date, routineId: 'rutina-03', dayId: 'push', entries: {}, ...extra });
const byId = (medals: ReturnType<typeof medalsFor>, id: string) => medals.find((medal) => medal.id === id)!;

describe('Achievements', () => {
  it('has 26 medals, all locked and at zero without workouts', () => {
    const data = migrate({ sessions: [] });
    const medals = medalsFor(data);
    expect(medals).toHaveLength(26);
    expect(medals.filter((medal) => medal.unlocked)).toHaveLength(0);
    expect(lifetimeStats(data)).toEqual({ workouts: 0, hours: 0, bestStreak: 0, tonnes: 0 });
    expect(byId(medals, 'entrenos-50')).toMatchObject({ have: 0, need: 50 });
  });

  it('dates a count medal on the workout that reached it', () => {
    const data = migrate({ sessions: [] });
    data.sessions = Array.from({ length: 12 }, (_, i) => session(at(2026, 3, 1 + i * 2)));
    const ten = byId(medalsFor(data), 'entrenos-10');
    expect(ten.unlocked).toBe(true);
    expect(ten.at).toBe(data.sessions[9].date);
    expect(byId(medalsFor(data), 'entrenos-25')).toMatchObject({ unlocked: false, have: 12, need: 25 });
  });

  it('adds up tonnes from done sets only, with decimal commas', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [session(at(2026, 3, 2), { entries: { squat: [
      { weight: '62,5', reps: '8', done: true },
      { weight: '', reps: '10', done: true },
      { weight: '100', reps: '5', done: false },
    ] } })];
    expect(lifetimeStats(data).tonnes).toBeCloseTo(0.5);
  });

  it('keeps the best run of weeks in a row, even an old one', () => {
    const data = migrate({ sessions: [] });
    // Three weeks in a row in March, a gap, then one lone week in May.
    data.sessions = [at(2026, 3, 2), at(2026, 3, 10), at(2026, 3, 18), at(2026, 5, 4)].map((date) => session(date));
    expect(lifetimeStats(data).bestStreak).toBe(3);
    expect(byId(medalsFor(data), 'racha-2').unlocked).toBe(true);
    expect(byId(medalsFor(data), 'racha-4')).toMatchObject({ unlocked: false, have: 3, need: 4 });
  });

  it('knows the early birds, the owls and the hours', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [
      session(at(2026, 3, 2, 9), { startedAt: at(2026, 3, 2, 7, 30), durationSeconds: 3600 }),
      session(at(2026, 3, 4, 23)),
    ];
    const medals = medalsFor(data);
    expect(byId(medals, 'madrugador').unlocked).toBe(true);
    expect(byId(medals, 'buho').unlocked).toBe(true);
    expect(lifetimeStats(data).hours).toBe(1);
  });

  it('keeps the games medal won before new games came, and asks for them from then on', () => {
    const older = GAME_IDS.filter((id) => id !== 'crowns' && id !== 'munch' && id !== 'fit');
    const medal = (sessions: Session[]) => byId(medalsFor(migrate({ sessions } as never)), 'juegos');
    expect(medal([session(at(2026, 12, 1), { games: older })]).unlocked).toBe(true);
    expect(medal([session(at(2026, 12, 1), { games: older.slice(1) })]).unlocked).toBe(false);
    expect(medal([session(at(2027, 1, 10), { games: older })])).toMatchObject({ unlocked: false, have: older.length, need: GAME_IDS.length });
    expect(medal([session(at(2027, 1, 10), { games: [...older] }), session(at(2027, 1, 12), { games: ['crowns', 'munch', 'fit'] })]).unlocked).toBe(true);
  });

  it('counts the Minimi and the shop', () => {
    const data = migrate({ sessions: [] });
    data.character = { ...DEFAULT_CHARACTER };
    data.characterName = 'Kiko';
    data.shop.owned = ['midnight'];
    const medals = medalsFor(data);
    expect(byId(medals, 'minimi').unlocked).toBe(true);
    expect(byId(medals, 'nombre').unlocked).toBe(true);
    expect(byId(medals, 'compra').unlocked).toBe(true);
  });
});
