// The figure doing the exercise, on the technique sheet: a looping video with its still picture underneath, seen from the
// front or from behind. Tapping it pauses. If the picture cannot load, the photos and the map take its place.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { prefersReducedMotion } from '../shared/motion';
import type { BankExercise } from './bank';
import type { Move, Side } from './moves';

const SIDES: [Side, string][] = [['front', 'Delante'], ['back', 'Detrás']];
const PAUSE = 'Pausar la animación';
const PLAY = 'Reproducir la animación';

export function moveHtml(exercise: BankExercise, move: Move): string {
  const sides = SIDES.filter(([side]) => move.views[side]);
  const urls = sides.map(([side]) => ` data-${side}-video="${escapeHtml(move.views[side]!.video)}" data-${side}-poster="${escapeHtml(move.views[side]!.poster)}"`);
  return `
    <figure class="bank-move" data-view="${move.start}"${urls.join('')}>
      <button type="button" class="bank-stage" data-move-toggle aria-pressed="false" aria-label="${PAUSE}">
        <img src="${escapeHtml(move.views[move.start]!.poster)}" alt="${escapeHtml(exercise.name)}: figura haciendo el ejercicio" decoding="async" />
        <span class="bank-play">${icon('play')}</span>
      </button>
      ${sides.length < 2 ? '' : `<div class="bank-phases" role="group" aria-label="Vista">${sides.map(([side, label]) =>
    `<button type="button" class="bank-phase" data-move-side="${side}" aria-pressed="${side === move.start}">${label}</button>`).join('')}</div>`}
    </figure>`;
}

export interface Loader {
  // The whole video as a local URL, or nothing when it could not be downloaded.
  load(url: string): Promise<string | undefined>;
  // Cancels what is still coming and frees the memory of the rest.
  release(): void;
}

// Safari asks for a video in pieces, and the service worker keeps and returns whole files: downloading it whole and
// playing it from memory works in both, and offline once it has been seen.
export function createLoader(
  fetcher: (url: string, init: { signal: AbortSignal }) => Promise<Response>,
  urls: { create(blob: Blob): string; revoke(url: string): void },
): Loader {
  const abort = new AbortController();
  const pending = new Map<string, Promise<string | undefined>>();
  const made: string[] = [];

  async function download(url: string): Promise<string | undefined> {
    try {
      const response = await fetcher(url, { signal: abort.signal });
      if (!response.ok) return undefined;
      const blob = await response.blob();
      if (abort.signal.aborted) return undefined;
      const local = urls.create(blob);
      made.push(local);
      return local;
    } catch {
      return undefined; // Offline or cancelled: the still picture stays.
    }
  }

  return {
    load(url) {
      const known = pending.get(url);
      if (known) return known;
      const local = download(url).then((result) => {
        if (!result) pending.delete(url);
        return result;
      });
      pending.set(url, local);
      return local;
    },
    release() {
      abort.abort();
      made.splice(0).forEach((url) => urls.revoke(url));
    },
  };
}

// A video in the figure, hidden until `reveal`.
export interface Clip {
  time: number;
  ready: Promise<boolean>; // Its first frame is there, or it cannot be played.
  play(): Promise<void>;
  pause(): void;
  seek(time: number): Promise<boolean>;
  reveal(): void;
  remove(): void;
}

export interface Screen {
  mark(side: Side): void;
  // Changes the still picture once the new one is there; false when it cannot be had, and the old one stays.
  picture(side: Side): Promise<boolean>;
  // `idle`: it waits for a tap to move, and says so with a play icon.
  state(state: { paused: boolean; idle: boolean }): void;
  busy(on: boolean): void;
  clip(url: string): Clip;
}

export interface Player { toggle(): void; turn(side: Side): void; seen(visible: boolean): void; destroy(): void }

const PATIENCE_MS = 6000;

export function createPlayer(screen: Screen, load: (side: Side) => Promise<string | undefined>, start: { start: Side; paused: boolean }): Player {
  // The side asked for and the one on screen, which differ while the other one is coming.
  let side = start.start;
  let shown = side;
  let clip: Clip | undefined;
  let next: Clip | undefined;
  let { paused } = start;
  let visible = false;
  let blocked = false; // The phone does not let `next` start on its own (battery saver): it waits for a tap.
  let failed = false;
  let turns = 0;

  const render = (): void => screen.state({ paused, idle: paused && !failed && (!clip || blocked) });
  const isRefusal = (error: unknown): boolean => (error as Error).name === 'NotAllowedError';
  const wait = (): void => { blocked = true; paused = true; render(); };
  const begin = (film: Clip): void => { film.play().catch((error) => { if (isRefusal(error) && (film === clip || film === next)) wait(); }); };

  function run(): void {
    if (!clip) return;
    if (paused || !visible) clip.pause(); else begin(clip);
  }

  // Forgets whatever was coming.
  function drop(): number {
    next?.remove();
    next = undefined;
    blocked = false;
    screen.busy(false);
    return ++turns;
  }

  // The side asked for cannot be had: what was on screen goes on.
  function giveUp(): void {
    drop();
    if (side !== shown) { side = shown; screen.mark(side); }
    if (!clip) { failed = true; paused = true; }
    render();
  }

  async function show(): Promise<void> {
    const turn = drop(), wanted = side;
    const stale = (): boolean => turn !== turns;
    failed = false;
    screen.busy(!!clip);
    const url = await load(wanted);
    if (stale()) return;
    if (!url) { giveUp(); return; }

    // iPhone only brings the first frame of a video that has been asked to play, so it plays even if it will stay paused.
    const film = next = screen.clip(url);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let got = await Promise.race([
      film.ready,
      new Promise<'refused'>((resolve) => { film.play().catch((error) => { if (isRefusal(error)) resolve('refused'); }); }),
      new Promise<false>((resolve) => { timer = setTimeout(() => resolve(false), PATIENCE_MS); }),
    ]);
    clearTimeout(timer);
    if (stale()) return;
    if (got === 'refused') {
      // It is kept, so that the tap itself can start it: later would be too late for the phone.
      clip?.remove();
      clip = undefined;
      shown = wanted;
      screen.busy(false);
      wait();
      void screen.picture(wanted);
      got = await film.ready;
      if (stale()) return;
    }
    if (!got) { giveUp(); return; }
    // At the same point of the movement as the side that was playing.
    if (clip?.time) { await film.seek(clip.time); if (stale()) return; }

    const before = clip;
    clip = film;
    next = undefined;
    shown = wanted;
    film.reveal();
    before?.remove();
    screen.busy(false);
    render();
    run();
    void screen.picture(wanted);
  }

  render();
  if (!paused) void show();

  return {
    toggle() {
      paused = !paused;
      if (!paused && next && blocked) { blocked = false; begin(next); render(); return; }
      if (!paused) { blocked = false; failed = false; }
      render();
      if (clip) run(); else if (!paused && !next) void show();
    },
    turn(to) {
      if (to === side) return;
      side = to;
      screen.mark(to);
      if (to === shown && clip) { drop(); render(); return; }
      if (clip || blocked || !paused) { void show(); return; }
      const turn = drop();
      void screen.picture(to).then((ok) => {
        if (turn !== turns) return;
        if (ok) shown = to; else { side = shown; screen.mark(side); }
      });
    },
    seen(on) { visible = on; run(); },
    destroy() {
      drop();
      clip?.remove();
      clip = undefined;
    },
  };
}

const once = (target: EventTarget, event: string): Promise<boolean> => new Promise((resolve) => {
  target.addEventListener(event, () => resolve(true), { once: true });
  target.addEventListener('error', () => resolve(false), { once: true });
});

function createClip(stage: HTMLElement, url: string): Clip {
  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, src: url });
  video.setAttribute('muted', '');
  video.setAttribute('aria-hidden', 'true');
  video.className = 'is-coming';
  const ready = once(video, 'loadeddata');
  stage.append(video);
  return {
    ready,
    get time() { return video.currentTime; },
    play: () => video.play(),
    pause: () => video.pause(),
    seek(time) { const done = once(video, 'seeked'); video.currentTime = time; return done; },
    reveal: () => video.classList.remove('is-coming'),
    remove() {
      video.pause();
      // One on its way must not ask for a file that is about to be freed; one on screen stays under the next as it appears.
      if (video.classList.contains('is-coming')) { video.removeAttribute('src'); video.remove(); } else window.setTimeout(() => video.remove(), 220);
    },
  };
}

function wire(figure: HTMLElement): Player {
  const stage = figure.querySelector<HTMLElement>('[data-move-toggle]')!;
  const loader = createLoader((url, init) => fetch(url, init), { create: (blob) => URL.createObjectURL(blob), revoke: (url) => URL.revokeObjectURL(url) });
  let pictures = 0;
  const screen: Screen = {
    mark(side) {
      figure.dataset.view = side;
      figure.querySelectorAll<HTMLElement>('[data-move-side]')
        .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.moveSide === side)));
    },
    async picture(side) {
      const turn = ++pictures, old = stage.querySelector('img')!, image = new Image();
      Object.assign(image, { alt: old.alt, decoding: 'async' });
      const loaded = once(image, 'load');
      image.src = figure.dataset[`${side}Poster`]!;
      if (!(await loaded)) return false;
      if (turn === pictures) stage.querySelector('img')?.replaceWith(image);
      return true;
    },
    state({ paused, idle }) {
      stage.setAttribute('aria-pressed', String(paused));
      stage.setAttribute('aria-label', paused ? PLAY : PAUSE);
      figure.toggleAttribute('data-idle', idle);
    },
    busy: (on) => { figure.toggleAttribute('data-busy', on); },
    clip: (url) => createClip(stage, url),
  };
  const player = createPlayer(screen, (side) => loader.load(figure.dataset[`${side}Video`]!), { start: figure.dataset.view as Side, paused: prefersReducedMotion() });
  const watcher = new IntersectionObserver(([entry]) => player.seen(entry.isIntersecting), { threshold: 0.1 });
  watcher.observe(stage);
  return {
    ...player,
    destroy() {
      watcher.disconnect();
      player.destroy();
      loader.release();
    },
  };
}

// Wires the figures of a sheet once, whatever its views draw later. They stop and free their memory when they leave the
// page or the sheet closes.
export function watchMoves(body: HTMLElement): void {
  const players = new Map<HTMLElement, Player>();
  const scan = (): void => {
    for (const [figure, player] of players) if (!body.contains(figure)) { player.destroy(); players.delete(figure); }
    body.querySelectorAll<HTMLElement>('.bank-move').forEach((figure) => { if (!players.has(figure)) players.set(figure, wire(figure)); });
  };
  const drawn = new MutationObserver(scan);
  drawn.observe(body, { childList: true, subtree: true });

  body.addEventListener('error', (event) => {
    const figure = (event.target as HTMLElement).closest?.('.bank-move');
    if (!figure || !(event.target instanceof HTMLImageElement)) return;
    figure.remove();
    body.querySelectorAll('.bank-tone').forEach((dot) => dot.remove());
    body.querySelectorAll<HTMLTemplateElement>('template[data-move-fallback]').forEach((spare) => spare.replaceWith(spare.content));
  }, true);

  body.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const player = players.get(target.closest<HTMLElement>('.bank-move')!);
    if (!player) return;
    const turn = target.closest<HTMLElement>('[data-move-side]');
    if (turn) player.turn(turn.dataset.moveSide as Side);
    else if (target.closest('[data-move-toggle]')) player.toggle();
  });

  body.addEventListener('sheet:closed', () => {
    drawn.disconnect();
    players.forEach((player) => player.destroy());
    players.clear();
  }, { once: true });

  scan();
}
