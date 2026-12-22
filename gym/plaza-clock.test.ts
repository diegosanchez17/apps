import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createClock } from './plaza-clock';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it('waits, and says whether it got to the end', async () => {
  const clock = createClock();
  const done = vi.fn();
  void clock.wait(1000, new AbortController().signal).then(done);
  await vi.advanceTimersByTimeAsync(999);
  expect(done).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(done).toHaveBeenCalledWith(true);
});

it('stands still while paused and goes on with what was left', async () => {
  const clock = createClock();
  const done = vi.fn();
  void clock.wait(1000, new AbortController().signal).then(done);
  await vi.advanceTimersByTimeAsync(600);
  clock.pause();
  clock.pause();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(vi.getTimerCount()).toBe(0);
  clock.resume();
  await vi.advanceTimersByTimeAsync(399);
  expect(done).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(done).toHaveBeenCalledWith(true);
});

it('a wait that starts while paused begins on resuming', async () => {
  const clock = createClock();
  clock.pause();
  const done = vi.fn();
  void clock.wait(100, new AbortController().signal).then(done);
  await vi.advanceTimersByTimeAsync(5000);
  expect(done).not.toHaveBeenCalled();
  clock.resume();
  await vi.advanceTimersByTimeAsync(100);
  expect(done).toHaveBeenCalledWith(true);
});

it('ends at once when called off, paused or not, leaving no timer', async () => {
  const clock = createClock();
  const off = new AbortController();
  const done = vi.fn();
  void clock.wait(1000, off.signal).then(done);
  clock.pause();
  off.abort();
  await vi.advanceTimersByTimeAsync(0);
  expect(done).toHaveBeenCalledWith(false);
  clock.resume();
  expect(vi.getTimerCount()).toBe(0);
  expect(await clock.wait(1000, off.signal)).toBe(false);
});
