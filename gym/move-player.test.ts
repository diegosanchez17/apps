// Downloads of the figure's videos: whole, once, and nothing left behind when the sheet closes.
import { describe, expect, it, vi } from 'vitest';
import { createLoader, createPlayer, type Clip, type Screen } from './move-player';

function setup(respond: (url: string, signal: AbortSignal) => Promise<Response>) {
  const calls: { url: string; signal: AbortSignal }[] = [];
  const live = new Set<string>();
  let made = 0;
  const loader = createLoader((url, { signal }) => { calls.push({ url, signal }); return respond(url, signal); }, {
    create: () => { const url = `blob:${++made}`; live.add(url); return url; },
    revoke: (url) => { live.delete(url); },
  });
  return { loader, calls, live };
}
const ok = async (): Promise<Response> => new Response('video');

describe('video downloads', () => {
  it('shares the download of the same video', async () => {
    const { loader, calls } = setup(ok);
    expect(await Promise.all([loader.load('/a.mp4'), loader.load('/a.mp4')])).toEqual(['blob:1', 'blob:1']);
    expect(calls).toHaveLength(1);
  });

  it('gives nothing when the video is missing, and tries again the next time', async () => {
    const respond = vi.fn(ok).mockResolvedValueOnce(new Response('', { status: 404 }));
    const { loader } = setup(respond);
    expect(await loader.load('/a.mp4')).toBeUndefined();
    expect(await loader.load('/a.mp4')).toBe('blob:1');
  });

  it('gives nothing when there is no connection', async () => {
    const { loader } = setup(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await loader.load('/a.mp4')).toBeUndefined();
  });

  it('cancels what is still coming when released', async () => {
    let answer = (_: Response): void => {};
    const { loader, calls, live } = setup(() => new Promise((resolve) => { answer = resolve; }));
    const pending = loader.load('/a.mp4');
    loader.release();
    answer(new Response('late'));
    expect(await pending).toBeUndefined();
    expect(calls[0].signal.aborted).toBe(true);
    expect(live.size).toBe(0);
  });

  it('frees every video when released', async () => {
    const { loader, live } = setup(ok);
    await loader.load('/a.mp4');
    await loader.load('/b.mp4');
    expect(live.size).toBe(2);
    loader.release();
    expect(live.size).toBe(0);
  });
});

// What the person sees, without a browser: which view and clip are on screen and what each tap does.
type Side = 'front' | 'back';
class FakeClip implements Clip {
  time = 0; playing = false; shown = false; removed = false; plays = 0;
  finish!: (ok: boolean) => void;
  ready = new Promise<boolean>((resolve) => { this.finish = resolve; });
  constructor(readonly url: string, private readonly refuses: () => boolean) {}
  play(): Promise<void> {
    this.plays++;
    if (this.refuses()) return Promise.reject(Object.assign(new Error('no gesture'), { name: 'NotAllowedError' }));
    this.playing = true;
    return Promise.resolve();
  }
  pause(): void { this.playing = false; }
  seek(time: number): Promise<boolean> { this.time = time; return Promise.resolve(true); }
  reveal(): void { this.shown = true; }
  remove(): void { this.removed = true; this.playing = false; }
}
const settle = async (): Promise<void> => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

function open({ paused = false, offline = [] as string[], refuses = false } = {}) {
  const world = { offline: new Set(offline), refuses, clips: [] as FakeClip[], marked: 'front' as Side, picture: 'front' as Side, paused: false, idle: false, loads: 0 };
  const screen: Screen = {
    mark: (side) => { world.marked = side; },
    picture: async (side) => { if (world.offline.has(`${side}.webp`)) return false; world.picture = side; return true; },
    state: (state) => { Object.assign(world, state); },
    busy: () => {},
    clip: (url) => { const clip = new FakeClip(url, () => world.refuses); world.clips.push(clip); return clip; },
  };
  const player = createPlayer(screen, async (side) => { world.loads++; return world.offline.has(`${side}.mp4`) ? undefined : `${side}.mp4`; }, { start: 'front', paused });
  player.seen(true);
  const onTop = (): string | undefined => world.clips.filter((clip) => clip.shown && !clip.removed).at(-1)?.url;
  return { world, player, onTop };
}

describe('player', () => {
  it('asks to play before the first frame is there: an iPhone does not bring it otherwise', async () => {
    const { world, onTop } = open();
    await settle();
    expect(world.clips[0]).toMatchObject({ plays: 1, shown: false });
    world.clips[0].finish(true);
    await settle();
    expect(onTop()).toBe('front.mp4');
    expect(world).toMatchObject({ paused: false, idle: false });
  });

  it('with the battery saver it waits for a tap, and the tap itself starts the video', async () => {
    const { world, player, onTop } = open({ refuses: true });
    await settle();
    expect(world).toMatchObject({ paused: true, idle: true });
    world.refuses = false;
    player.toggle();
    expect(world.clips).toHaveLength(1);
    expect(world.clips[0].playing).toBe(true); // Already, without waiting for anything.
    world.clips[0].finish(true);
    await settle();
    expect(onTop()).toBe('front.mp4');
    expect(world).toMatchObject({ paused: false, idle: false });
  });

  it('with the battery saver it still says it waits for a tap once its first frame is there', async () => {
    const { world, player } = open({ refuses: true });
    await settle(); world.clips[0].finish(true); await settle();
    expect(world).toMatchObject({ paused: true, idle: true });
    world.refuses = false;
    player.toggle();
    expect(world.clips[0].playing).toBe(true);
    expect(world.idle).toBe(false);
  });

  it('with the battery saver, the other side also starts with a single tap', async () => {
    const { world, player } = open({ refuses: true });
    await settle();
    player.turn('back');
    await settle();
    expect(world).toMatchObject({ marked: 'back', picture: 'back', idle: true });
    world.refuses = false;
    player.toggle();
    expect(world.clips.at(-1)).toMatchObject({ url: 'back.mp4', playing: true });
  });

  it('a video that never gets ready leaves the picture and a tap that tries again', async () => {
    vi.useFakeTimers();
    const { world, player } = open();
    await settle();
    await vi.advanceTimersByTimeAsync(8000);
    vi.useRealTimers();
    expect(world.clips[0].removed).toBe(true);
    expect(world.paused).toBe(true);
    player.toggle();
    await settle();
    expect(world.clips).toHaveLength(2);
  });

  it('with reduced motion nothing is downloaded or moves until a tap', async () => {
    const { world, player } = open({ paused: true });
    await settle();
    expect(world).toMatchObject({ loads: 0, idle: true });
    player.toggle();
    await settle();
    expect(world.clips[0].playing).toBe(true);
  });

  it('without network the other side is not marked: the one playing goes on, and another tap tries again', async () => {
    const { world, player, onTop } = open({ offline: ['back.mp4', 'back.webp'] });
    await settle(); world.clips[0].finish(true); await settle();
    player.turn('back');
    await settle();
    expect(world).toMatchObject({ marked: 'front', picture: 'front', paused: false });
    expect(onTop()).toBe('front.mp4');
    expect(world.clips[0].playing).toBe(true);
    world.offline.clear();
    player.turn('back');
    await settle(); world.clips[1].finish(true); await settle();
    expect(world.marked).toBe('back');
    expect(onTop()).toBe('back.mp4');
  });

  it('without network and without moving, the picture that was there stays', async () => {
    const { world, player } = open({ paused: true, offline: ['back.webp'] });
    player.turn('back');
    await settle();
    expect(world).toMatchObject({ marked: 'front', picture: 'front' });
  });

  it('the last tap wins, and the other side follows at the same point of the movement', async () => {
    const { world, player, onTop } = open();
    await settle(); world.clips[0].finish(true); await settle();
    world.clips[0].time = 1.5;
    player.turn('back'); player.turn('front'); player.turn('back');
    await settle();
    expect(world.clips).toHaveLength(2);
    world.clips[1].finish(true);
    await settle();
    expect(onTop()).toBe('back.mp4');
    expect(world.clips[1].time).toBe(1.5);
    expect(world.clips[0].playing).toBe(false);
  });

  it('coming back before the other side arrives keeps the one playing', async () => {
    const { world, player, onTop } = open();
    await settle(); world.clips[0].finish(true); await settle();
    player.turn('back');
    await settle();
    player.turn('front');
    world.clips[1].finish(true);
    await settle();
    expect(onTop()).toBe('front.mp4');
    expect(world.clips[1].removed).toBe(true);
    expect(world.clips[0].playing).toBe(true);
  });

  it('turned while paused, it stays paused', async () => {
    const { world, player } = open();
    await settle(); world.clips[0].finish(true); await settle();
    player.toggle();
    player.turn('back');
    await settle(); world.clips[1].finish(true); await settle();
    expect(world.clips[1]).toMatchObject({ shown: true, playing: false });
    expect(world.paused).toBe(true);
  });

  it('closed while a video is coming, nothing is left', async () => {
    const { world, player } = open();
    await settle();
    player.destroy();
    world.clips[0].finish(true);
    await settle();
    expect(world.clips[0]).toMatchObject({ removed: true, shown: false });
  });
});
