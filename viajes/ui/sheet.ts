// Bottom sheets: the one surface for forms, place cards, pickers and confirmations. They stack.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { TABLE_LABELS, type TableName } from '../data/types';

export interface SheetAction {
  label: string;
  primary?: boolean;
  danger?: boolean;
  /** Danger shown as red text, not a red button: for a delete that sits beside everyday actions. */
  quiet?: boolean;
  /** On its own full-width row under the others (a bigger, separate action). */
  wide?: boolean;
  /** Icon markup shown before the label. */
  icon?: string;
  /** Return false to keep the sheet open (for example, when validation fails). */
  onClick: () => void | boolean | Promise<void | boolean>;
}

export interface SheetOptions {
  title: string;
  body: HTMLElement | string;
  actions?: SheetAction[];
  /** Full-height sheet for long forms and cards. */
  tall?: boolean;
  /** Header image or gradient (CSS background) shown above the title. */
  hero?: string;
  /** Shows a small "change photo" button in the hero's corner; gets the hero to repaint once changed. */
  onHeroPhoto?: (hero: HTMLElement) => void;
  onClose?: () => void;
}

export interface Sheet {
  el: HTMLElement;
  body: HTMLElement;
  close: () => void;
}

const stack: Sheet[] = [];

export function openSheet(options: SheetOptions): Sheet {
  const previousFocus = document.activeElement as HTMLElement | null;
  const root = document.createElement('div');
  root.className = 'sheet-layer';
  root.innerHTML = `
    <div class="sheet-backdrop" data-close></div>
    <section class="sheet ${options.tall ? 'sheet-tall' : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-title-${stack.length}" tabindex="-1">
      ${options.hero ? `<div class="sheet-hero" style='background:${options.hero}'>${options.onHeroPhoto ? `<span class="photo-corner"><button type="button" class="photo-corner-btn" data-hero-photo aria-label="Cambiar foto" title="Cambiar foto">${icon('image')}</button></span>` : ''}</div>` : ''}
      <div class="sheet-grabber" aria-hidden="true"></div>
      <header class="sheet-head">
        <h2 id="sheet-title-${stack.length}">${escapeHtml(options.title)}</h2>
        <button class="icon-btn" data-close aria-label="Cerrar">${icon('close')}</button>
      </header>
      <div class="sheet-body"></div>
      ${options.actions?.length ? '<footer class="sheet-actions"></footer>' : ''}
    </section>`;
  const body = root.querySelector<HTMLElement>('.sheet-body')!;
  const hero = root.querySelector<HTMLElement>('.sheet-hero');
  root.querySelector('[data-hero-photo]')?.addEventListener('click', () => { if (hero) options.onHeroPhoto?.(hero); });
  if (typeof options.body === 'string') body.innerHTML = options.body;
  else body.appendChild(options.body);

  let closed = false;
  const sheet: Sheet = {
    el: root,
    body,
    close: () => {
      if (closed) return;
      closed = true;
      // Blurring first fires 'change' on a field being edited, so its last keystrokes are saved.
      if (root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      stack.splice(stack.indexOf(sheet), 1);
      root.classList.add('leaving');
      const finish = (): void => root.remove();
      root.querySelector('.sheet')!.addEventListener('animationend', finish, { once: true });
      window.setTimeout(finish, 400);
      document.body.classList.toggle('sheet-open', stack.length > 0);
      options.onClose?.();
      previousFocus?.focus?.({ preventScroll: true });
    },
  };

  const footer = root.querySelector('.sheet-actions');
  options.actions?.forEach((action) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn ${action.primary ? 'btn-primary' : ''} ${action.danger ? (action.quiet ? 'btn-quiet-danger' : 'btn-danger') : ''} ${action.wide ? 'btn-wide' : ''}`;
    button.textContent = action.label;
    if (action.icon) button.insertAdjacentHTML('afterbegin', action.icon);
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const result = await action.onClick();
        if (result !== false) sheet.close();
      } finally {
        button.disabled = false;
      }
    });
    footer!.appendChild(button);
  });

  root.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('[data-close]')) sheet.close();
  });
  enableDragToClose(root, sheet);
  document.body.appendChild(root);
  document.body.classList.add('sheet-open');
  stack.push(sheet);
  const first = root.querySelector<HTMLElement>('.sheet-body input:not([type=hidden]), .sheet-body textarea, .sheet-body select');
  // Only autofocus on devices with a keyboard: on phones it would pop the keyboard over the sheet.
  if (first && window.matchMedia('(pointer: fine)').matches) first.focus({ preventScroll: true });
  else root.querySelector<HTMLElement>('.sheet')!.focus({ preventScroll: true });
  return sheet;
}

/** Pull the sheet down to close it: far enough (a quarter of its height) or fast enough (a flick). */
function enableDragToClose(root: HTMLElement, sheet: Sheet): void {
  const panel = root.querySelector<HTMLElement>('.sheet')!;
  const backdrop = root.querySelector<HTMLElement>('.sheet-backdrop')!;
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let dragging = false;

  panel.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    if (!target.closest('.sheet-grabber, .sheet-hero, .sheet-head') || target.closest('button, a, input')) return;
    dragging = true;
    startY = lastY = event.clientY;
    lastT = event.timeStamp;
    velocity = 0;
    panel.setPointerCapture(event.pointerId);
    panel.style.transition = 'none';
    backdrop.style.transition = 'none';
  });
  panel.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dy = event.clientY - startY;
    // Upwards it resists (a fifth of the movement): the sheet is already fully open.
    const offset = dy > 0 ? dy : dy / 5;
    panel.style.transform = `translateY(${offset}px)`;
    backdrop.style.opacity = String(Math.max(0.2, 1 - Math.max(0, dy) / (panel.offsetHeight * 1.2)));
    const dt = event.timeStamp - lastT;
    if (dt > 0) velocity = (event.clientY - lastY) / dt;
    lastY = event.clientY;
    lastT = event.timeStamp;
  });
  const release = (): void => {
    if (!dragging) return;
    dragging = false;
    const dy = lastY - startY;
    if (dy > panel.offsetHeight / 4 || (dy > 20 && velocity > 0.5)) {
      sheet.close();
      return;
    }
    panel.style.transition = 'transform 260ms var(--ease-out)';
    backdrop.style.transition = 'opacity 260ms var(--ease-out)';
    panel.style.transform = '';
    backdrop.style.opacity = '';
  };
  panel.addEventListener('pointerup', release);
  panel.addEventListener('pointercancel', release);
}

export function closeAllSheets(): void {
  [...stack].reverse().forEach((sheet) => sheet.close());
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && stack.length) {
    event.preventDefault();
    stack.at(-1)!.close();
    return;
  }
  if (event.key !== 'Tab' || !stack.length) return;
  // Keep keyboard focus inside the top sheet.
  const top = stack.at(-1)!.el.querySelector<HTMLElement>('.sheet')!;
  const focusable = [...top.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable.at(-1)!;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

export function describeCounts(counts: Partial<Record<TableName, number>> = {}): string {
  const parts = (Object.entries(counts) as [TableName, number][])
    .filter(([, count]) => count > 0)
    .map(([table, count]) => `${count} ${TABLE_LABELS[table][count === 1 ? 0 : 1]}`);
  if (!parts.length) return '';
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts[0];
  return `También se borrarán ${list}.`;
}

/** Asks before deleting; says exactly what goes with it. Resolves true only on explicit confirmation. */
export function confirmDelete(what: string, counts?: Partial<Record<TableName, number>>, verb = 'Borrar', note = ''): Promise<boolean> {
  return new Promise((resolve) => {
    let answered = false;
    const detail = [note, describeCounts(counts)].filter(Boolean).join(' ');
    openSheet({
      title: `¿${verb} ${what}?`,
      body: `<p class="muted">${escapeHtml(detail || 'Esta acción no se puede deshacer.')}${detail ? ' Esta acción no se puede deshacer.' : ''}</p>`,
      actions: [
        { label: 'Cancelar', onClick: () => undefined },
        { label: verb, danger: true, onClick: () => { answered = true; resolve(true); } },
      ],
      onClose: () => { if (!answered) resolve(false); },
    });
  });
}

export function confirmChoice(title: string, message: string, choices: { label: string; value: string; danger?: boolean; primary?: boolean }[]): Promise<string | null> {
  return new Promise((resolve) => {
    let answer: string | null = null;
    openSheet({
      title,
      body: `<p class="muted">${escapeHtml(message)}</p>`,
      actions: choices.map((choice) => ({ ...choice, onClick: () => { answer = choice.value; } })),
      onClose: () => resolve(answer),
    });
  });
}

/** Lists this long or longer get a search box on top. */
const SEARCH_FROM = 4;

const fold = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function pickOption<T>(title: string, options: { value: T; label: string; detail?: string }[]): Promise<T | null> {
  return new Promise((resolve) => {
    let answer: T | null = null;
    const body = document.createElement('div');
    const list = document.createElement('div');
    list.className = 'pick-list';
    let sheet: Sheet | null = null;
    const items = options.map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pick-item';
      button.innerHTML = `<span><strong></strong><small class="muted"></small></span>${icon('chevron')}`;
      button.querySelector('strong')!.textContent = option.label;
      button.querySelector('small')!.textContent = option.detail ?? '';
      button.addEventListener('click', () => {
        answer = option.value;
        sheet?.close();
      });
      list.appendChild(button);
      return { button, text: fold(`${option.label} ${option.detail ?? ''}`) };
    });
    if (options.length >= SEARCH_FROM) {
      const search = document.createElement('div');
      search.className = 'search pick-search';
      search.innerHTML = `${icon('search')}<input class="input" type="search" placeholder="Buscar…" aria-label="Buscar en la lista" enterkeyhint="search">`;
      const empty = document.createElement('p');
      empty.className = 'muted pick-empty';
      empty.hidden = true;
      const input = search.querySelector('input')!;
      input.addEventListener('input', () => {
        // Keep the sheet's height while filtering, so it does not jump under the finger.
        if (!body.style.minHeight) body.style.minHeight = `${body.offsetHeight}px`;
        const words = fold(input.value).split(/\s+/).filter(Boolean);
        let shown = 0;
        for (const item of items) {
          const match = words.every((w) => item.text.includes(w));
          item.button.hidden = !match;
          if (match) shown++;
        }
        empty.hidden = shown > 0;
        empty.textContent = `Nada coincide con «${input.value.trim()}».`;
      });
      // Enter picks the only (or first) match.
      input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        items.find((item) => !item.button.hidden)?.button.click();
      });
      body.append(search, list, empty);
    } else {
      body.appendChild(list);
    }
    sheet = openSheet({ title, body, onClose: () => resolve(answer) });
  });
}
