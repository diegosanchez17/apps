import { describe, expect, it } from 'vitest';
import { typedTick } from './typed-tick';

// The order in which each way of pointing tells what happens. A phone leaves the field only after the finger is up.
function person() {
  const log: string[] = [];
  const timers: { run: () => void; ms: number }[] = [];
  const tick = typedTick((run, ms) => { timers.push({ run, ms }); });
  const wait = (ms = 1000): void => { for (const timer of timers.splice(0)) if (timer.ms <= ms) timer.run(); else timers.push(timer); };
  const leave = (): void => tick.leave((target) => target === 'reps' || target === 'plus', () => log.push('ticked'));
  const click = (target: string): void => { tick.click(); log.push(`click ${target}`); };
  return {
    log, wait, leave,
    writes: (): void => { tick.press('reps'); tick.release(); wait(0); tick.click(); tick.type(); },
    taps: (target: string): void => { tick.press(target); tick.release(); wait(0); leave(); click(target); wait(); },
    scrolls: (target: string): void => { tick.press(target); tick.release(); wait(0); leave(); wait(); },
    clicks: (target: string): void => { tick.press(target); leave(); tick.release(); click(target); wait(); },
  };
}

describe('Leaving the reps just written', () => {
  it('leaves the set as it is when − or + of that set is tapped on a phone', () => {
    const { log, writes, taps } = person();
    writes();
    taps('plus');
    expect(log).toEqual(['click plus']);
  });

  it('leaves it as it is with a mouse too', () => {
    const { log, writes, clicks } = person();
    writes();
    clicks('plus');
    expect(log).toEqual(['click plus']);
  });

  it('ticks the set just before what was touched elsewhere answers, and only once', () => {
    for (const way of ['taps', 'clicks'] as const) {
      const someone = person();
      someone.writes();
      someone[way]('next exercise');
      expect(someone.log, way).toEqual(['ticked', 'click next exercise']);
    }
  });

  it('ticks it when the keyboard is closed', () => {
    const { log, writes, leave, wait } = person();
    writes();
    leave();
    wait(0);
    expect(log).toEqual(['ticked']);
  });

  it('ticks it when the touch that left it ends in no click', () => {
    const { log, writes, scrolls } = person();
    writes();
    scrolls('page');
    expect(log).toEqual(['ticked']);
  });
});
