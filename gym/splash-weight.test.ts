// The opening screen drops the kettlebell or the plate, never the one from last time, so they take turns (index.html).
import { describe, expect, it } from 'vitest';
import html from './index.html?raw';
import { pieces } from './character-art';
import { DEFAULT_CHARACTER } from './character';
import boot from './boot.ts?raw';
import main from './main.ts?raw';

const KEY = 'apps:gym-splash-weight';
const IDS = ['kb', 'plate'];

function pickScript(): string {
  const match = html.match(/<script id="splash-pick">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('no splash-pick script');
  return match[1];
}

function run(options: { saved?: string | null; random: number; broken?: boolean; width?: number; noStyle?: boolean }): { weight?: string; stored: Map<string, string>; props: Map<string, string> } {
  const stored = new Map<string, string>();
  const props = new Map<string, string>();
  if (options.saved != null) stored.set(KEY, options.saved);
  const splash = {
    dataset: {} as Record<string, string>,
    ...(options.noStyle ? {} : { style: { setProperty: (name: string, value: string) => { props.set(name, value); } } }),
  };
  const document = { getElementById: (id: string) => (id === 'splash' ? splash : null) };
  const localStorage = options.broken
    ? { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } }
    : { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => { stored.set(key, value); } };
  const math = Object.assign(Object.create(Math), { random: () => options.random });
  new Function('document', 'localStorage', 'Math', 'innerWidth', pickScript())(document, localStorage, math, options.width ?? 375);
  return { weight: splash.dataset.weight, stored, props };
}

function delayFor(id: string): number {
  return Number(html.match(new RegExp(`#splash\\[data-weight="${id}"\\]:not\\(\\.is-skip\\) \\{ animation-delay: (\\d+)ms; \\}`))?.[1]);
}

describe('splash weight', () => {
  it('never repeats the last weight', () => {
    for (const random of [0, 0.49, 0.99]) {
      expect(run({ saved: 'kb', random }).weight).toBe('plate');
      expect(run({ saved: 'plate', random }).weight).toBe('kb');
    }
  });

  it('uses both with no history, and remembers the pick', () => {
    expect(run({ random: 0 }).weight).toBe('kb');
    const last = run({ random: 0.99 });
    expect(last.weight).toBe('plate');
    expect(last.stored.get(KEY)).toBe('plate');
  });

  it('no longer has the dumbbell', () => {
    expect(html).not.toMatch(/data-w="db"|data-weight="db"|db-tip|dust2|'db'/);
    // Someone whose last opening was the dumbbell still gets one of the two.
    expect(IDS).toContain(run({ saved: 'db', random: 0.5 }).weight);
  });

  it('ignores an unknown saved value', () => {
    expect(run({ saved: 'x', random: 0 }).weight).toBe('kb');
  });

  it('still picks when storage throws', () => {
    expect(IDS).toContain(run({ random: 0.7, broken: true }).weight);
  });

  it('measures the screen edge in scene units', () => {
    // 375px wide: the scene is 337.5px for 200 units, so half the screen is 187.5 / 1.6875 ≈ 111 units.
    expect(parseFloat(run({ random: 0, width: 375 }).props.get('--edge') ?? '')).toBeCloseTo(111.1, 0);
    // Wide screen: the scene stops at 380px (1.9px a unit), so 960px is about 505 units.
    expect(parseFloat(run({ random: 0, width: 1920 }).props.get('--edge') ?? '')).toBeCloseTo(505.3, 0);
    expect(IDS).toContain(run({ random: 0, noStyle: true }).weight);
  });

  it('gives each weight its own length', () => {
    expect(delayFor('plate')).toBe(4550);
  });

  it('waits long enough before forcing it away', () => {
    for (const [name, source] of [['boot.ts', boot], ['main.ts', main]]) {
      const forced = Number(source.match(/setTimeout\(\(\) => splash\.remove\(\), (\d+)\)/)?.[1]);
      expect(forced, name).toBeGreaterThanOrEqual(delayFor('plate') + 525 + 500);
    }
  });

  it('only the kettlebell waits for slow items', () => {
    expect(html).toContain('#splash[data-weight="kb"]:has(.ld-slow):not(.is-skip)');
  });

  it('rolls the plate across from edge to edge', () => {
    expect(html).toMatch(/#splash\[data-weight="plate"\] \.weight \{[^}]*pl-roll/);
    expect(html).toMatch(/@keyframes pl-roll \{[^@]*var\(--edge/);
  });

  it('runs away from the plate and peeks back in', () => {
    expect(html).toMatch(/#splash\[data-weight="plate"\] \.hop \{[^}]*pl-run[^}]*pl-peek/);
    for (const name of ['pl-run', 'pl-peek']) expect(html, name).toMatch(new RegExp(`@keyframes ${name} \\{[^@]*var\\(--edge`));
  });

  // Older browsers drop a whole rule when one selector in its list uses :has().
  it('keeps :has() out of selector lists', () => {
    const rules = [...html.matchAll(/([^{}]+)\{/g)].map((match) => match[1].replace(/\/\*[\s\S]*?\*\//g, '').trim());
    for (const selector of rules.filter((rule) => rule.includes(':has('))) expect(selector, selector).not.toContain(',');
  });

  it('starts running once the startle hop is over', () => {
    expect(Number(html.match(/pl-run 450ms (\d+)ms/)?.[1])).toBeGreaterThanOrEqual(1812 + 400);
  });

  it('lets the thumb wave before the screen fades', () => {
    for (const id of ['plate']) {
      const wave = Number(html.match(new RegExp(`#splash\\[data-weight="${id}"\\] \\.thumb-up \\{ animation-delay: (\\d+)ms; \\}`))?.[1]);
      expect(delayFor(id), id).toBeGreaterThanOrEqual(wave + 450);
    }
  });

  it('peeks back with empty hands and the thumb on their own arm', () => {
    // The shake and the arm holding it go as they peek in; the hanging arm goes when the thumb arm comes.
    expect(html).toContain('#splash[data-weight="plate"] .off:has(> .sip) { animation: sp-off 1ms 3400ms both; }');
    expect(html).toContain('#splash[data-weight="plate"] [data-cp=armCalm] { animation: sp-off 1ms 3800ms both; }');
    // The thumb moves with the body: same pivot and the same lean as the peek.
    expect(html).toMatch(/#splash\[data-weight="plate"\] \.hop \{[^}]*transform-origin: 100px 250px/);
    expect(html).toMatch(/@keyframes pl-thumb \{[^@]*rotate\(-12deg\)/);
  });

  it('looks left at the plate coming in', () => {
    // The face slides to the left on the head (eyes and mouth) and the head turns that way.
    expect(html).toMatch(/#splash\[data-weight="plate"\] \[data-cp=faceLook\],\s*#splash\[data-weight="plate"\] \[data-cp=faceScared\] \{ translate: -\d(\.\d)?px 0; \}/);
    expect(html).toMatch(/@keyframes pl-look \{ to \{ transform: translateX\(-\d(\.\d)?px\) rotate\(-\d+deg\); \} \}/);
  });

  it('turns the eyes to the left, level, not up, while the plate comes in', () => {
    // The pupils sit high in both faces (looking up at a falling weight); for the plate they move to the left, level.
    expect(html.match(/<circle class="pupil"/g)).toHaveLength(4);
    // The person's own character, kept for the opening screen, marks them too.
    const own = pieces(DEFAULT_CHARACTER);
    expect(own.faceLook.match(/class="pupil"/g)).toHaveLength(2);
    expect(own.faceScared.match(/class="pupil"/g)).toHaveLength(2);
    expect(html).toMatch(/#splash\[data-weight="plate"\] \[data-cp=faceLook\] \.pupil \{ translate: -1\.3px 2\.3px; \}/);
    expect(html).toMatch(/#splash\[data-weight="plate"\] \[data-cp=faceScared\] \.pupil \{ translate: -2\.6px 2\.5px; \}/);
  });

  it('defaults to the kettlebell in the markup', () => {
    expect(html).toContain('id="splash" data-weight="kb"');
  });

  it('draws one weight per id', () => {
    for (const id of IDS) expect(html.match(new RegExp(`class="weight" data-w="${id}"`, 'g'))?.length, id).toBe(1);
  });

  it('carries the logo on every weight, in outlines', () => {
    expect(html.match(/<use href="#splash-logo"/g)).toHaveLength(IDS.length);
    // Text would show in another typeface: this screen paints before the logo's one loads.
    expect(html).not.toContain('<text');
  });

  it('shows only the chosen weight', () => {
    // One rule hides the other weights: its selectors run straight into display: none, never into another rule.
    const rule = html.match(/((?:#splash\[data-weight="\w+"\] \.weight:not\(\[data-w="\w+"\]\),?\s*)+)\{([^}]*)\}/);
    expect(rule?.[2].trim()).toBe('display: none;');
    for (const id of IDS) expect(rule?.[1], id).toContain(`#splash[data-weight="${id}"] .weight:not([data-w="${id}"])`);
  });

  // Items that drop bits or topple (character-items.ts) were drawn for the kettlebell's handle: every weight's top
  // stays close to it, so bits still fade above the floor and toppled items rest on the weight.
  it('keeps every landing close to the kettlebell handle', () => {
    for (const match of html.matchAll(/#splash\[data-weight="\w+"\] \{ --land: (\d+)px; \}/g)) expect(Number(match[1])).toBeLessThanOrEqual(40);
  });

  it('leaves the kettlebell thumb where it is', () => {
    expect(html).not.toMatch(/data-weight="kb"\] \.thumb/);
  });

  it('lands on each weight', () => {
    expect(html).toMatch(/#splash\[data-weight="plate"\][^{]*\{[^}]*--land:/);
    for (const name of ['sp-fly', 'sp-fly-stick']) {
      const frames = html.match(new RegExp(`@keyframes ${name} \\{[\\s\\S]*?\\n      \\}`))?.[0] ?? '';
      expect(frames, name).toContain('var(--land');
    }
  });
});
