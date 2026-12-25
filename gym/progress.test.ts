import { describe, expect, it } from 'vitest';
import { migrate, removeDay, activeRoutine, type GymData, type Session } from './data';
import { dayAverageSeconds, estimatedMax, findRecords, formatRestLabel, formatSet, progressMode, historyItems, dayTimeLabel, historyWeeks, lastTrainedLabel, sessionDay, thisWeek, volumeSeries, weekSeries } from './progress';

const sets = (...weights: string[]) => weights.map((weight) => ({ weight, reps: '8', done: true }));

describe('Resumen numbers', () => {
  // Local times; 10 Dec 2026 is a Thursday.
  const at = (m: number, d: number, h = 10) => new Date(2026, m - 1, d, h).toISOString();
  const now = new Date(2026, 11, 10, 18).getTime();
  const s = (id: string, date: string, dayId: string, durationSeconds?: number): Session =>
    ({ id, date, routineId: 'rutina-03', dayId, entries: {}, ...(durationSeconds !== undefined && { durationSeconds }) });
  const withSessions = (...list: Session[]) => { const data = migrate({ sessions: [] }); data.sessions = list; return data; };

  it('thisWeek marks trained days with their colour, today and the days to come', () => {
    const data = withSessions(s('old', at(12, 6), 'push', 999), s('a', at(12, 7), 'push', 3600), s('b', at(12, 10), 'quads', 2400), s('c', at(12, 10, 19), 'glutes'));
    const week = thisWeek(data, now);
    // With two workouts in a day, the last one gives the colour.
    expect(week.days.map((day) => day.color)).toEqual(['#84cc16', undefined, undefined, sessionDay(data, data.sessions[3]).color, undefined, undefined, undefined]);
    expect(week.days.map((day) => day.isToday)).toEqual([false, false, false, true, false, false, false]);
    expect(week.days.map((day) => day.isFuture)).toEqual([false, false, false, false, true, true, true]);
    expect(week.count).toBe(3);
    expect(week.seconds).toBe(6000);
    expect(week.averageSeconds).toBe(3000);
  });

  it('thisWeek has no time when no session saved one', () => {
    const week = thisWeek(withSessions(s('a', at(12, 8), 'push')), now);
    expect(week.count).toBe(1);
    expect(week.seconds).toBeUndefined();
    expect(week.averageSeconds).toBeUndefined();
  });

  it('weekSeries counts workouts or adds up time for the last weeks, oldest first', () => {
    const list = [s('a', at(11, 24), 'push', 1800), s('b', at(11, 26), 'quads'), s('c', at(12, 8), 'push', 3000)];
    expect(weekSeries(list, now, 'count', 3).map((w) => w.value)).toEqual([2, 0, 1]);
    expect(weekSeries(list, now, 'seconds', 3).map((w) => w.value)).toEqual([1800, 0, 3000]);
  });

  it('weekSeries says which weeks had a timed workout, so averages skip weeks from before timing', () => {
    const list = [s('a', at(11, 24), 'push', 1800), s('b', at(12, 1), 'quads'), s('c', at(12, 8), 'push', 3000)];
    expect(weekSeries(list, now, 'seconds', 3).map((w) => w.timed)).toEqual([true, false, true]);
  });

  it('dayAverageSeconds averages one day of one routine, ignoring sessions without time', () => {
    const data = withSessions(s('a', at(12, 1), 'push', 3000), s('b', at(12, 3), 'push', 3600), s('c', at(12, 5), 'push'), s('d', at(12, 6), 'quads', 100));
    expect(dayAverageSeconds(data, 'rutina-03', 'push')).toBe(3300);
    expect(dayAverageSeconds(data, 'rutina-03', 'glutes')).toBeUndefined();
  });
});

describe('historyWeeks', () => {
  // Local times, so the week split does not depend on the machine's time zone. 10 Dec 2026 is a Thursday.
  const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
  const s = (id: string, date: string, durationSeconds?: number): Session =>
    ({ id, date, routineId: 'r', dayId: 'd', entries: {}, ...(durationSeconds !== undefined && { durationSeconds }) });
  const now = new Date(2026, 11, 10, 18).getTime();
  const sessions = [
    s('f', at(2025, 12, 3)),
    s('e', at(2026, 11, 24), 2000),
    s('d', at(2026, 11, 30)),
    s('c', at(2026, 12, 6, 23, 30)),
    s('b', at(2026, 12, 8), 1200),
    s('a', at(2026, 12, 10, 9), 3000),
  ];

  it('groups Monday to Sunday, newest week and session first', () => {
    const weeks = historyWeeks(sessions, now);
    expect(weeks.map((w) => w.sessions.map((x) => x.id))).toEqual([['a', 'b'], ['c', 'd'], ['e'], ['f']]);
  });

  it('labels this week, last week, older weeks and other years', () => {
    expect(historyWeeks(sessions, now).map((w) => w.label))
      .toEqual(['Esta semana', 'Semana pasada', 'Semana del 23 nov', 'Semana del 1 dic 2025']);
  });

  it('adds up only the sessions with a length', () => {
    const weeks = historyWeeks(sessions, now);
    expect(weeks[0].seconds).toBe(4200);
    expect(weeks[1].seconds).toBeUndefined();
    expect(weeks[2].seconds).toBe(2000);
  });

  it('orders by real time, also for dates written with an offset', () => {
    // 12:00+05:00 is 07:00 UTC, so it is earlier than 09:00Z even though it sorts later as text.
    const list = [s('x', '2026-12-08T12:00:00+05:00'), s('y', '2026-12-08T09:00:00.000Z')];
    expect(historyWeeks(list, now)[0].sessions.map((x) => x.id)).toEqual(['y', 'x']);
  });

  it('has no weeks without sessions', () => {
    expect(historyWeeks([], now)).toEqual([]);
  });
});

function session(id: string, date: string, routineId: string, dayId: string, entries: Session['entries']): Session {
  return { id, date, routineId, dayId, entries };
}

function base(): GymData {
  return migrate({ sessions: [] });
}

describe('historyItems', () => {
  it('lists entries not in the day', () => {
    const data = base();
    const s = session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', {
      extra: sets('20'),
      ohp: sets('40'),
      bench: sets('60'),
      'pec-deck': [{ weight: '', reps: '', done: false }],
    });
    data.sessions.push(s);
    const items = historyItems(data, s);
    expect(items.map((i) => i.id)).toEqual(['bench', 'ohp', 'extra']);
    expect(items[0].name).toBe('Press banca plano con barra');
    expect(items[2].name).toBe('extra');
  });

  it('uses snapshot when day removed', () => {
    const data = base();
    const s = session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60') });
    s.day = { name: 'Empuje', color: '#84cc16' };
    data.sessions.push(s);
    removeDay(data, 'rutina-03', 'push');
    expect(sessionDay(data, s)).toEqual({ name: 'Empuje', color: '#84cc16' });
    expect(historyItems(data, s).map((i) => i.id)).toEqual(['bench']);
    const orphan = session('b', '2026-12-02T10:00:00.000Z', 'rutina-03', 'push', {});
    expect(sessionDay(data, orphan).name).toBe('Día eliminado');
  });
});

describe('findRecords', () => {
  it('spans routines', () => {
    const data = base();
    data.routines.push({ id: 'r2', name: 'Otra', createdAt: '', days: [{ id: 'd1', name: 'Pecho', focus: '', color: '#3b82f6', exercises: [] }] });
    data.sessions.push(
      session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60') }),
      session('b', '2026-12-08T10:00:00.000Z', 'r2', 'd1', { bench: sets('62.5') }),
    );
    const records = findRecords(data);
    expect(records).toHaveLength(1);
    expect(records[0].sessionId).toBe('b');
    expect(records[0].exercise).toEqual({ id: 'bench', name: 'Press banca plano con barra' });
    expect(records[0].day).toEqual({ name: 'Pecho', color: '#3b82f6' });
  });
});

describe('records by kind of exercise', () => {
  const log = (weight: string, reps: string) => ({ weight, reps, done: true });
  const withLogs = (id: string, ...logs: { weight: string; reps: string; done: boolean }[][]) => {
    const data = base();
    data.exercises[id] ??= { id, name: id };
    logs.forEach((entry, i) => data.sessions.push(session(`s${i}`, `2026-12-0${i + 1}T10:00:00.000Z`, 'rutina-03', 'pull', { [id]: entry })));
    return data;
  };

  it('in assisted exercises less help is the record, and no help beats any', () => {
    const data = withLogs('assisted-pullup', [log('30', '8')], [log('35', '10')], [log('25', '6')], [log('0', '3')]);
    expect(progressMode(data, 'assisted-pullup')).toBe('assisted');
    const records = findRecords(data);
    expect(records.map((r) => r.sessionId)).toEqual(['s2', 's3']);
    expect(formatSet(records[0].point, records[0].mode)).toBe('25 kg de ayuda × 6');
    expect(formatSet(records[1].point, records[1].mode)).toBe('Sin ayuda × 3');
  });

  it('with the body\'s own weight, more reps is the record', () => {
    const data = withLogs('pullup', [log('', '6'), log('', '5')], [log('', '8')], [log('', '7')]);
    expect(progressMode(data, 'pullup')).toBe('reps');
    const records = findRecords(data);
    expect(records.map((r) => r.sessionId)).toEqual(['s1']);
    expect(formatSet(records[0].point, 'reps')).toBe('8 reps');
  });

  it('once a set has weight, kilos lead again', () => {
    const data = withLogs('dip', [log('', '12')], [log('10', '6')]);
    expect(progressMode(data, 'dip')).toBe('weight');
    expect(findRecords(data)).toHaveLength(0);
  });
});

describe('records by estimated max', () => {
  it('estimates the one-rep max with Epley, capped at 12 reps', () => {
    expect(estimatedMax(100, 1)).toBe(100);
    expect(estimatedMax(80, 10)).toBe(106.5);
    expect(estimatedMax(80, 20)).toBe(estimatedMax(80, 12));
  });

  it('counts more reps at a lower weight as a record when it estimates higher', () => {
    const data = base();
    const at = (weight: string, reps: string) => [{ weight, reps, done: true }];
    data.sessions.push(
      session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: at('85', '3') }),
      session('b', '2026-12-08T10:00:00.000Z', 'rutina-03', 'push', { bench: at('80', '10') }),
      session('c', '2026-12-15T10:00:00.000Z', 'rutina-03', 'push', { bench: at('90', '1') }),
    );
    expect(findRecords(data).map((r) => r.sessionId)).toEqual(['b']);
  });
});

describe('volume', () => {
  it('is per routine and day', () => {
    const data = base();
    const day = activeRoutine(data).days.find((d) => d.id === 'push')!;
    data.sessions.push(
      session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60') }),
      session('b', '2026-12-02T10:00:00.000Z', 'other', 'push', { bench: sets('100') }),
      session('c', '2026-12-03T10:00:00.000Z', 'rutina-03', 'quads', { bench: sets('100') }),
      session('d', '2026-12-04T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('70'), stray: sets('500') }),
    );
    expect(volumeSeries(data, 'rutina-03', day)).toEqual([
      { date: '2026-12-01T10:00:00.000Z', value: 480 },
      // Everything lifted that day counts, also what is not in the routine.
      { date: '2026-12-04T10:00:00.000Z', value: 4560 },
    ]);
  });

  it('leaves the help of assisted exercises out', () => {
    const data = base();
    const day = activeRoutine(data).days.find((d) => d.id === 'push')!;
    data.exercises.help = { id: 'help', name: 'Dominadas asistidas' };
    data.sessions.push(session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60'), help: sets('30') }));
    expect(volumeSeries(data, 'rutina-03', day)).toEqual([{ date: '2026-12-01T10:00:00.000Z', value: 480 }]);
  });
});

describe('formatRestLabel', () => {
  it('formats m:ss', () => {
    expect(formatRestLabel(150)).toBe('2:30');
    expect(formatRestLabel(60)).toBe('1:00');
    expect(formatRestLabel(75)).toBe('1:15');
  });
});

describe('lastTrainedLabel', () => {
  const now = new Date(2026, 11, 10, 20).getTime();
  const at = (d: number, h = 9) => new Date(2026, 11, d, h).toISOString();

  it('counts calendar days, not hours', () => {
    expect(lastTrainedLabel(at(10, 8), now)).toBe('Hoy');
    expect(lastTrainedLabel(at(9, 23), now)).toBe('Ayer');
    expect(lastTrainedLabel(at(6), now)).toBe('Hace 4 días');
  });

  it('says so when the day was never trained', () => {
    expect(lastTrainedLabel(undefined, now)).toBe('Aún sin entrenar');
  });
});

describe('dayTimeLabel', () => {
  const timed = (id: string, d: number, seconds?: number): Session => ({
    id, routineId: 'rutina-03', dayId: 'push', date: new Date(2026, 11, d, 18).toISOString(),
    day: { name: 'Empuje', color: '#000' }, entries: {}, ...(seconds !== undefined && { durationSeconds: seconds }),
  }) as Session;
  const setup = (...list: Session[]) => {
    const data = migrate({ sessions: [] }); data.sessions = list;
    return { data, day: activeRoutine(data).days.find((d) => d.id === 'push')! };
  };

  it('shows nothing until a workout of that day has a time: no estimates', () => {
    const { data, day } = setup(timed('a', 1), timed('b', 3));
    expect(dayTimeLabel(data, 'rutina-03', day)).toBeUndefined();
  });

  it('shows the time of the only timed workout', () => {
    const { data, day } = setup(timed('a', 1, 3120), timed('b', 3));
    expect(dayTimeLabel(data, 'rutina-03', day)).toBe('52 min');
  });

  it('then shows the average of the last five timed workouts of that day', () => {
    const { data, day } = setup(timed('old', 1, 9000), ...[2, 3, 4, 5, 6].map((d) => timed(`t${d}`, d, 3000 + d * 60)));
    expect(dayTimeLabel(data, 'rutina-03', day)).toBe('54 min de media');
  });
});
