import { describe, expect, it } from 'vitest';
import css from './plaza.css?raw';
import { MAX_FRAME_MS, poseOf, setOff, stepOn, type Pace } from './plaza-steps';

const pace: Pace = { speed: 46, step: 300, swing: 15 };

// Every frame of a whole walk; `gap` says how long each one took.
function walkOf(length: number, gap: (i: number) => number, isHeld: (i: number) => boolean = () => false) {
  const frames = [{ ...setOff(), ...poseOf(setOff(), pace) }];
  let stride = setOff();
  for (let i = 0; stride.gone < length && i < 5000; i++) {
    stride = stepOn(stride, length, pace, gap(i), isHeld(i));
    frames.push({ ...stride, ...poseOf(stride, pace) });
  }
  return frames;
}

describe('the steps of the plaza', () => {
  it('never appears further on, however late a frame comes', () => {
    const frames = walkOf(200, (i) => (i % 40 === 20 ? 900 : 16.7));
    const most = (pace.speed * MAX_FRAME_MS) / 1000;
    for (let i = 1; i < frames.length; i++) {
      expect(frames[i].gone - frames[i - 1].gone).toBeGreaterThanOrEqual(0);
      expect(frames[i].gone - frames[i - 1].gone).toBeLessThanOrEqual(most + 1e-9);
    }
    expect(frames.at(-1)!.gone).toBe(200);
  });

  it('opens and closes the legs little by little, from standing to standing', () => {
    for (const length of [3, 30, 200]) {
      const frames = walkOf(length, () => 16.7);
      expect(frames[0]).toMatchObject({ leg: 0, up: 0 });
      for (let i = 1; i < frames.length; i++) {
        expect(Math.abs(frames[i].leg - frames[i - 1].leg)).toBeLessThan(4);
        expect(Math.abs(frames[i].leg)).toBeLessThanOrEqual(pace.swing);
      }
      expect(Math.abs(frames.at(-1)!.leg)).toBeLessThanOrEqual(pace.swing * 0.3);
    }
    expect(Math.max(...walkOf(200, () => 16.7).map(({ leg }) => leg))).toBeGreaterThan(pace.swing * 0.95);
  });

  it('stops dead where it is when touched, legs together, and goes on from there', () => {
    const frames = walkOf(100, () => 16.7, (i) => i >= 40 && i < 100);
    expect(frames[100].gone).toBe(frames[41].gone);
    expect(frames[100]).toMatchObject({ vigor: 0, leg: 0, up: 0 });
    expect(frames.at(-1)!.gone).toBe(100);
  });

  it('takes about as long as its pace says, and always gets there', () => {
    const seconds = (length: number): number => ((walkOf(length, () => 16.7).length - 1) * 16.7) / 1000;
    expect(seconds(200)).toBeGreaterThan(200 / pace.speed);
    expect(seconds(200)).toBeLessThan(200 / pace.speed + 1);
    expect(walkOf(0, () => 16.7)).toHaveLength(1);
    expect(stepOn(setOff(), 0, pace, 16.7).gone).toBe(0);
  });

  it('is not dragged behind by the transition of every button', () => {
    expect(css).toMatch(/\.pz-guy \{\s+transition: none;/);
  });
});
