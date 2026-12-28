// The guided session, over the whole screen, to stretch after a workout or to warm up before it (warmups.ts): one
// posture at a time with its figure and its countdown. It goes
// on by itself, so the phone can stay on the floor. When each thing happens is decided in stretch-run.ts.
import './stretch.css';
import { paintStyle } from '../shared/color';
import { icon } from '../shared/icons';
import { prefersReducedMotion } from '../shared/motion';
import { createLoader, type Loader } from './move-player';
import { restFinished } from './settings';
import { goBack, isStretched, setPaused, skip, startRun, tick, type Run, type RunEvent } from './stretch-run';
import { barOf, clockText, phaseText, sideText, spokenTurn, stretchText } from './stretch-view';
import type { Stretch } from './stretches';
import { pushLayerEntry } from './swipe-nav';

const FILES = import.meta.glob<string>('./{stretches,warmups}/*.{mp4,webp}', { eager: true, query: '?url', import: 'default' });
const fileOf = (id: string, type: 'mp4' | 'webp'): string | undefined => FILES[`./stretches/${id}.${type}`] ?? FILES[`./warmups/${id}.${type}`];

const TICK_MS = 200;

export interface StretchOptions {
  title?: string;
  list: readonly Stretch[];
  color: string;
  // Held to the end, not left halfway nor all skipped.
  onDone?: () => void;
  // What comes after it: with this, the session ends on a screen with its button instead of closing.
  next?: { text: string; label: string; run: () => void };
  onClose?: () => void;
}

interface Session { layer: HTMLElement; run: Run; options: StretchOptions; loader: Loader; timer: number; opener: HTMLElement | null; shown?: string; closing?: boolean; goesOn?: boolean }
let session: Session | undefined;

export const isStretching = (): boolean => !!session;

const part = <T extends HTMLElement = HTMLElement>(name: string): T => session!.layer.querySelector<T>(`[data-st="${name}"]`)!;

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

// The picture at once, and the video over it as soon as it is there. Without connection the picture stays.
function showFigure(stretch: Stretch): void {
  const { loader, run } = session!;
  const stage = part('stage');
  const picture = document.createElement('img');
  picture.alt = '';
  picture.src = fileOf(stretch.id, 'webp') ?? '';
  picture.addEventListener('error', () => { picture.remove(); });
  stage.replaceChildren(picture);
  if (prefersReducedMotion()) return;
  const url = fileOf(stretch.id, 'mp4');
  if (!url) return;
  void loader.load(url).then((local) => {
    if (!local || session?.run !== run || session.shown !== stretch.id) return;
    const video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, src: local });
    video.setAttribute('muted', '');
    video.className = 'is-coming';
    video.addEventListener('playing', () => video.classList.remove('is-coming'), { once: true });
    stage.append(video);
    if (!run.paused) void video.play().catch(() => { /* Battery saver: the picture stays. */ });
  });
  // The next one, so that it is ready when its turn comes.
  const next = run.turns.find((turn) => turn.index === run.turns[run.at].index + 1);
  const nextUrl = next && fileOf(next.stretch.id, 'mp4');
  if (nextUrl) void loader.load(nextUrl);
}

function draw(): void {
  const { run, layer } = session!;
  const turn = run.turns[run.at];
  if (session!.shown !== turn.stretch.id) {
    session!.shown = turn.stretch.id;
    part('text').innerHTML = stretchText(turn.stretch);
    showFigure(turn.stretch);
    layer.querySelector('.st-body')!.scrollTop = 0;
  }
  // The figure is recorded with the left side.
  part('stage').classList.toggle('is-right', turn.side === 'right');
  layer.classList.toggle('is-hold', run.phase === 'hold' && !run.paused);
  setText(part('count'), `${turn.index + 1} de ${run.turns.at(-1)!.index + 1}`);
  setText(part('side'), sideText(turn));
  setText(part('phase'), phaseText(run));
  setText(part('time'), clockText(run.left));
  setText(part('spoken'), spokenTurn(turn));
  const filled = barOf(run);
  layer.querySelectorAll<HTMLElement>('.st-bar i').forEach((step, index) => { step.style.transform = `scaleX(${filled[index]})`; });
  part<HTMLButtonElement>('back').disabled = run.at === 0;
  const pause = part('pause');
  if (pause.dataset.paused !== String(run.paused)) {
    pause.dataset.paused = String(run.paused);
    pause.setAttribute('aria-label', run.paused ? 'Seguir' : 'Pausa');
    const video = part('stage').querySelector('video');
    if (run.paused) video?.pause(); else void video?.play().catch(() => {});
  }
}

function after(event: RunEvent | undefined): void {
  if (!session) return;
  if (event !== 'done') { draw(); return; }
  if (isStretched(session.run)) session.options.onDone?.();
  if (session.options.next) showEnd(session.options.next); else closeStretches();
}

function showEnd({ text, label }: NonNullable<StretchOptions['next']>): void {
  const { layer, timer, loader } = session!;
  window.clearInterval(timer);
  layer.classList.add('is-end');
  setText(part('count'), '');
  layer.querySelectorAll<HTMLElement>('.st-bar i').forEach((step) => { step.style.transform = 'none'; });
  layer.querySelector('video')?.pause();
  loader.release();
  layer.querySelector('.st-body')!.innerHTML = `<div class="st-end"><i>${icon('check')}</i><h2 class="x">Listo</h2><p>${text}</p></div>`;
  layer.querySelector('.st-foot')!.innerHTML = `<div class="st-acts"><button type="button" class="go" data-st="next">${icon('play')}${label}</button></div>`;
  layer.querySelector<HTMLElement>('[data-st="next"]')!.focus({ preventScroll: true });
}

function onClick(event: MouseEvent): void {
  // Going back in history takes a moment, and a second tap may land in it.
  if (!session || session.closing) return;
  const { run } = session;
  const action = (event.target as Element).closest<HTMLElement>('button[data-st]')?.dataset.st;
  if (action === 'close') closeStretches();
  else if (action === 'next') { session.goesOn = true; closeStretches(); }
  else if (action === 'pause') { setPaused(run, !run.paused, Date.now()); draw(); }
  else if (action === 'back' || action === 'skip') {
    run.now = Date.now();
    after(action === 'back' ? goBack(run) : skip(run));
  }
}

export function openStretches(options: StretchOptions): void {
  if (session || !options.list.length) return;
  const focused = document.activeElement;
  const layer = document.createElement('div');
  layer.className = 'st';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  const title = options.title ?? 'Estirar';
  layer.setAttribute('aria-label', title);
  layer.tabIndex = -1;
  layer.style.cssText = paintStyle(options.color);
  layer.innerHTML = `
    <header class="st-head">
      <div class="st-row">
        <button type="button" class="g-icon" data-st="close" aria-label="Cerrar">${icon('close')}</button>
        <b>${title}</b><span data-st="count"></span>
      </div>
      <div class="st-bar" aria-hidden="true">${options.list.map(() => '<span><i></i></span>').join('')}</div>
    </header>
    <div class="st-body">
      <div class="st-stage" data-st="stage" aria-hidden="true"></div>
      <div class="st-text" data-st="text"></div>
    </div>
    <footer class="st-foot">
      <p class="sr-only" data-st="spoken" aria-live="polite"></p>
      <div class="st-clock"><span><b data-st="side"></b><small data-st="phase"></small></span><strong class="x" data-st="time" role="timer"></strong></div>
      <div class="st-acts">
        <button type="button" class="st-turn" data-st="back" aria-label="Anterior">${icon('skip')}</button>
        <button type="button" class="st-play" data-st="pause">${icon('pause')}${icon('play')}</button>
        <button type="button" class="st-turn" data-st="skip" aria-label="Saltar">${icon('skip')}</button>
      </div>
    </footer>`;
  layer.addEventListener('click', onClick);
  document.body.append(layer);
  session = {
    layer, options, run: startRun(options.list, Date.now()), opener: focused instanceof HTMLElement && focused !== document.body ? focused : null,
    loader: createLoader((url, init) => fetch(url, init), { create: (blob) => URL.createObjectURL(blob), revoke: (url) => URL.revokeObjectURL(url) }),
    timer: window.setInterval(() => {
      const event = tick(session!.run, Date.now());
      if (event) restFinished();
      after(event);
    }, TICK_MS),
  };
  draw();
  document.getElementById('app')!.inert = true;
  document.documentElement.classList.add('games-open');
  pushLayerEntry('stretch');
  layer.focus({ preventScroll: true });
}

function hide(): void {
  if (!session) return;
  const { layer, loader, timer, opener, options, goesOn } = session;
  session = undefined;
  window.clearInterval(timer);
  document.getElementById('app')!.inert = false;
  document.documentElement.classList.remove('games-open');
  layer.inert = true;
  layer.querySelector('video')?.pause();
  const remove = (): void => { layer.remove(); loader.release(); };
  if (prefersReducedMotion()) remove();
  else {
    layer.classList.add('is-leaving');
    layer.addEventListener('animationend', (event) => { if (event.target === layer) remove(); });
  }
  options.onClose?.();
  // Once everyone else has heard of the step back in history: what comes next may add its own.
  if (goesOn) { window.setTimeout(() => options.next?.run(), 0); return; }
  const target = opener?.isConnected ? opener : document.querySelector<HTMLElement>('[data-action="stretch"], .hm-block .go');
  target?.focus({ preventScroll: true });
}

// Through history where there is an entry, so that Android's «back» and the ✕ end in the same place (as the games do).
export function closeStretches(): void {
  if (!session || session.closing) return;
  session.closing = true;
  window.clearInterval(session.timer);
  if ((history.state as { stretch?: boolean } | null)?.stretch) history.back(); else hide();
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', hide);
  // Reloaded with it open: drop the entry it left.
  if ((history.state as { stretch?: boolean } | null)?.stretch) history.back();
}
