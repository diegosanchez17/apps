// Waits that stand still while the plaza is paused (another app in front, a sheet over it) and end when called off.

export interface Clock {
  // Resolves to whether the time went by: false when it was called off.
  wait(ms: number, signal: AbortSignal): Promise<boolean>;
  pause(): void;
  resume(): void;
}

export function createClock(): Clock {
  interface Wait { left: number; since: number; timer?: ReturnType<typeof setTimeout>; end(): void }
  const waits = new Set<Wait>();
  let paused = false;
  const start = (wait: Wait): void => {
    wait.since = Date.now();
    wait.timer = setTimeout(wait.end, wait.left);
  };
  return {
    wait: (ms, signal) => new Promise((resolve) => {
      if (signal.aborted) { resolve(false); return; }
      const finish = (whole: boolean): void => {
        clearTimeout(wait.timer);
        waits.delete(wait);
        signal.removeEventListener('abort', callOff);
        resolve(whole);
      };
      const callOff = (): void => finish(false);
      const wait: Wait = { left: ms, since: 0, end: () => finish(true) };
      waits.add(wait);
      signal.addEventListener('abort', callOff);
      if (!paused) start(wait);
    }),
    pause() {
      if (paused) return;
      paused = true;
      for (const wait of waits) {
        clearTimeout(wait.timer);
        wait.left = Math.max(0, wait.left - (Date.now() - wait.since));
      }
    },
    resume() {
      if (!paused) return;
      paused = false;
      waits.forEach(start);
    },
  };
}
