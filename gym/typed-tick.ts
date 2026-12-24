// Writing the reps ticks the set: once they are left, it counts as done and the rest starts, as if its button had been
// touched. Not when what is touched next is still in that set (its other figure, − or +): it is not finished yet.
// What is being pressed must still be there when it is let go, so the tick waits for that click and goes just before it.
// A mouse leaves the field while it is down; a finger, only once it is up again, so what it landed on is kept until
// something else is typed.

export interface TypedTick {
  press(target: unknown): void;
  release(): void;
  // Before anything answers to the click.
  click(): void;
  type(): void;
  // The reps, just written, have been left. `stays`: whether a target is still in their set.
  leave(stays: (target: unknown) => boolean, tick: () => void): void;
}

// A tap that leaves the field is followed at once by its click; with this wait over, there is none coming.
const NO_CLICK_MS = 100;

export function typedTick(later: (run: () => void, ms: number) => void): TypedTick {
  let pressed: unknown;
  let isDown = false;
  let pending: (() => void) | undefined;
  const flush = (): void => {
    const tick = pending;
    pending = undefined;
    tick?.();
  };
  return {
    press(target) {
      pressed = target;
      isDown = true;
    },
    release() {
      isDown = false;
      later(flush, 0);
    },
    click: flush,
    type() { pressed = undefined; },
    leave(stays, tick) {
      if (pressed && stays(pressed)) return;
      pending = tick;
      if (!isDown) later(flush, pressed ? NO_CLICK_MS : 0);
    },
  };
}
