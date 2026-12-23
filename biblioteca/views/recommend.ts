// «No sé qué leer»: a window with one question at a time and, at the end, one book.
import { escapeHtml } from '../../shared/html';
import { fetchSynopsis, type Found } from '../data/catalog';
import { findBook, getItem, thisYear } from '../data/library';
import { findIdeas, questions, reason, type Answers, type Idea } from '../data/recommend';
import { getLibrary } from '../data/store';
import type { Item, Status } from '../data/types';
import { coverImage } from '../ui/cover';
import { openDialog } from '../ui/dialog';
import { addFound } from '../ui/forms';
import { icon } from '../ui/icons';
import { bookHref, numberText, statusText } from '../ui/parts';

const WAIT_MS = 25_000;
// Already proposed since the app was opened: they go last the next time.
const seen = new Set<string>();

const mine = (book: Found): Item | undefined => {
  const known = findBook(getLibrary(), book);
  const item = known && getItem(getLibrary(), known.id);
  return item && item.entry.status !== 'none' ? item : undefined;
};

const RESTART = '<button type="button" class="link" data-do="restart">Cambiar mis respuestas</button>';

function questionHtml(step: number, answers: Answers): string {
  const all = questions();
  const { id, answers: options } = all[step];
  return `<p class="page-note">Pregunta ${step + 1} de ${all.length}</p>
    <ul class="stack" style="--n:${options.length}">${options.map((option, index) => {
    const chosen = answers[id] === option.id;
    return `<li style="--i:${options.length - 1 - index}"><button type="button" data-do="answer" data-value="${option.id}" ${chosen ? 'aria-current="true"' : ''}><span>${option.label}</span>${option.hint ? `<small>${option.hint}</small>` : chosen ? icon('check') : ''}</button></li>`;
  }).join('')}</ul>
    <div class="quiz-foot">${step ? `<button type="button" class="link" data-do="back">${icon('back')}Volver</button>` : ''}</div>`;
}

function ideaText({ book, pages, missed }: Idea, answers: Answers): string {
  const item = mine(book);
  const facts = [book.year, book.genre, pages && `${pages}\u00a0páginas`, book.stars !== null && `${numberText(book.stars)}\u00a0de\u00a05`].filter(Boolean).map((fact) => escapeHtml(String(fact))).join(' · ');
  return `<h3>${escapeHtml(book.title)}</h3><p class="book-author">${escapeHtml(book.author)}</p>
    <p class="page-note">${facts}</p><p class="idea-why">${reason(answers, missed)}</p>
    ${item ? `<p class="owned" role="status">${icon('check')}${statusText(item)}</p><p class="row"><button type="button" class="btn btn-dark" data-do="other">Otro</button><a class="btn" href="${bookHref(item.book.id)}" data-close>Ver ficha</a></p>`
    : '<p class="row"><button type="button" class="btn btn-dark" data-do="want">Quiero leerlo</button><button type="button" class="btn" data-do="other">Otro</button><button type="button" class="btn" data-do="read">Ya lo he leído</button></p>'}`;
}

const ideaHtml = (idea: Idea, answers: Answers, said: string): string => `${said ? `<p class="owned quiz-said" role="status">${icon('check')}${escapeHtml(said)}</p>` : ''}
  <div class="idea"><div class="niche"><div class="niche-cover">${coverImage(idea.book.coverUrl, idea.book.title, idea.book.author, true)}</div></div>
    <div class="idea-text">${ideaText(idea, answers)}</div></div>
  <div class="quiz-foot"><button type="button" class="link" data-do="about">De qué va</button>${RESTART}</div>`;

const LOADING = '<div class="hunt" aria-hidden="true"><i></i><i></i><i></i></div>';
const TAKE_MS = 240;
const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function openQuiz(): void {
  let step = 0;
  let answers: Answers = { mood: '', length: '', era: '' };
  let ideas: Idea[] = [];
  let at = 0;
  let synopsis = '';
  let abort = new AbortController();
  // What is being looked for stops mattering when moving on or closing.
  const renew = (): AbortSignal => { abort.abort(); abort = new AbortController(); return abort.signal; };

  const dialog = openDialog('', '', { className: 'quiz is-opening', onClose: () => {
    abort.abort();
    // The screen behind may have been drawn again, and its button with it.
    if (!document.querySelector('main')?.contains(document.activeElement)) document.querySelector<HTMLElement>('main [data-action="quiz"]')?.focus({ preventScroll: true });
  } });
  const { element, body } = dialog;
  const heading = element.querySelector<HTMLElement>('#sheet-title')!;
  heading.tabIndex = -1;

  const show = (title: string, html: string): void => {
    heading.textContent = title;
    body.innerHTML = html;
    element.scrollTop = 0;
    heading.focus({ preventScroll: true });
    body.classList.add('is-new');
    void body.offsetWidth;
    body.classList.remove('is-new');
  };
  const ask = (): void => show(questions()[step].title, questionHtml(step, answers));
  const showIdea = (said = ''): void => {
    synopsis = '';
    const idea = ideas[at];
    if (!idea) {
      show('No me quedan más ideas así', '<p class="lead">Cambia alguna respuesta y busco por otro lado.</p><div class="row"><button type="button" class="btn btn-dark" data-do="restart">Cambiar mis respuestas</button></div>');
      return;
    }
    seen.add(idea.book.id);
    show('Prueba con este', ideaHtml(idea, answers, said));
    // The next cover is ready before asking for another.
    if (ideas[at + 1]) new Image().src = ideas[at + 1].book.coverUrl;
  };
  const other = (said = ''): void => {
    renew();
    do at += 1; while (ideas[at] && mine(ideas[at].book));
    showIdea(said);
  };
  const look = async (): Promise<void> => {
    const signal = renew();
    show('Buscando tu libro…', LOADING);
    try {
      const found = await findIdeas(answers, (book) => !!mine(book), AbortSignal.any([signal, AbortSignal.timeout(WAIT_MS)]));
      if (signal.aborted) return;
      ideas = [...found.filter(({ book }) => !seen.has(book.id)), ...found.filter(({ book }) => seen.has(book.id))];
      at = 0;
      showIdea();
    } catch {
      if (signal.aborted) return;
      show('No se ha podido buscar', `<p class="lead">${navigator.onLine === false ? 'Hace falta conexión para mirar en el catálogo.' : 'El catálogo no responde ahora mismo.'}</p><div class="row"><button type="button" class="btn btn-dark" data-do="retry">Probar otra vez</button>${RESTART}</div>`);
    }
  };
  const about = async (button: HTMLElement): Promise<void> => {
    const { signal } = abort;
    const text = document.createElement('p');
    text.className = 'preview-text';
    text.tabIndex = -1;
    text.setAttribute('aria-live', 'polite');
    text.textContent = 'Buscando la sinopsis…';
    body.querySelector('.idea-why')!.after(text);
    button.remove();
    text.focus({ preventScroll: true });
    text.scrollIntoView({ block: 'nearest' });
    const looked = await fetchSynopsis(ideas[at].book, signal);
    if (signal.aborted) return;
    synopsis = looked.text;
    text.textContent = looked.text || (looked.sure ? 'No hay sinopsis en español de este libro.' : 'Ahora no se puede traer la sinopsis.');
  };
  const save = (status: Status): void => addFound(ideas[at].book, status, synopsis, true);

  const actions: Record<string, (button: HTMLElement, byKeyboard: boolean) => void> = {
    answer: (button, byKeyboard) => {
      // One book per question, however many times it is pressed.
      if (body.querySelector('.is-taken')) return;
      const all = questions();
      answers = { ...answers, [all[step].id]: button.dataset.value! };
      const next = (): void => {
        if (!element.open) return;
        element.classList.remove('is-opening');
        step += 1;
        if (step === all.length) void look();
        else ask();
      };
      button.classList.add('is-taken');
      // The book is pulled out of the pile before moving on.
      if (byKeyboard || still()) next();
      else setTimeout(next, TAKE_MS);
    },
    back: () => { if (body.querySelector('.is-taken')) return; step -= 1; ask(); },
    restart: () => { renew(); step = 0; answers = { mood: '', length: '', era: '' }; ask(); },
    retry: () => void look(),
    other: () => other(),
    want: () => {
      save('want');
      const open = body.querySelector('.preview-text');
      const text = body.querySelector<HTMLElement>('.idea-text')!;
      text.innerHTML = ideaText(ideas[at], answers);
      if (open) text.querySelector('.idea-why')!.after(open);
      text.querySelector<HTMLElement>('[data-do="other"]')?.focus({ preventScroll: true });
    },
    read: () => { const { title } = ideas[at].book; save('read'); other(`«${title}», leído en ${thisYear()}`); },
    about: (button) => void about(button),
  };
  body.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-do]');
    if (button) actions[button.dataset.do!]?.(button, (event as MouseEvent).detail === 0);
  });
  ask();
  // The offsets do not count the scale the window is starting from.
  const from = document.querySelector('main [data-action="quiz"]')?.getBoundingClientRect();
  if (from) element.style.transformOrigin = `${from.left + from.width / 2 - element.offsetLeft}px ${from.top + from.height / 2 - element.offsetTop}px`;
}
