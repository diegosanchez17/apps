// How a walk goes on from one frame to the next. The page itself moves everyone (plaza-stage.ts), with one clock for the
// place, the legs and the pauses: an animation left to the browser runs ahead whenever the page is busy, and whoever was
// stopped then jumped back to where the page thought they were.

export interface Pace { speed: number; step: number; swing: number }

// `gone`: units walked. `vigor`: from standing, 0, to walking at full pace, 1. `phase`: where the legs are in their swing.
export interface Stride { gone: number; vigor: number; phase: number }

// After a hitch everyone goes on from where they were seen, instead of appearing further on.
export const MAX_FRAME_MS = 50;
const WARM_UP_MS = 240;

export const setOff = (): Stride => ({ gone: 0, vigor: 0, phase: 0 });

// They set off and arrive little by little, and the legs open and close with that.
export function stepOn(stride: Stride, length: number, { speed, step }: Pace, ms: number, isHeld = false): Stride {
  const time = Math.min(ms, MAX_FRAME_MS);
  const change = time / WARM_UP_MS;
  const left = length - stride.gone;
  // The last bit is walked slower and slower, but never so slow that it does not get there.
  const wanted = isHeld ? 0 : Math.min(1, Math.max(0.2, left / (speed * (WARM_UP_MS / 1000))));
  const vigor = Math.max(stride.vigor - change, Math.min(stride.vigor + change, wanted));
  return {
    gone: isHeld ? stride.gone : Math.min(length, stride.gone + (speed * vigor * time) / 1000),
    vigor,
    phase: vigor ? (stride.phase + (Math.PI * time) / step) % (2 * Math.PI) : 0,
  };
}

// The swing of the left leg, in degrees (the right one, the opposite), and how far up the body is: highest as the legs pass.
export function poseOf({ vigor, phase }: Stride, { swing }: Pace): { leg: number; up: number } {
  return { leg: swing * vigor * Math.sin(phase), up: vigor * Math.cos(phase) ** 2 };
}
