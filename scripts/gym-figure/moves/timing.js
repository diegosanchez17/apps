// How the movements are timed.
export const DEG = Math.PI / 180;
export const mix = (a, b, t) => a + (b - a) * t;

// Starts and stops without a jerk; `lean` above 1 starts slower, below 1 starts faster.
const glide = (t, lean = 1) => {
  t = Math.min(1, Math.max(0, t)) ** lean;
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// A lap made of stretches [seconds, value at the end, lean]. Reading it a little earlier or later makes one joint lead
// or trail another.
export function track(steps) {
  const total = steps.reduce((sum, [seconds]) => sum + seconds, 0);
  return {
    total,
    at(t) {
      t = ((t % total) + total) % total;
      let from = steps.at(-1)[1];
      for (const [seconds, to, lean] of steps) {
        if (t < seconds) return mix(from, to, glide(t / seconds, lean));
        t -= seconds;
        from = to;
      }
      return from;
    },
  };
}

// Small leftover swing when the weight stops: dies out in about half a second.
export const settle = (t, total, start) => {
  const since = (((t - start) % total) + total) % total;
  return since > 1.2 ? 0 : Math.exp(-since * 7) * Math.sin(since * 15);
};
