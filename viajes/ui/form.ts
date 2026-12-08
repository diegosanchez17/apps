// Declarative form fields. Forms collect the values; create forms save on «Crear», edit forms on «Guardar».
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { COUNTRIES, countryInfo, fold, searchCountries } from '../data/countries';
import { parseMapsCoords, type Coords } from '../data/links';
import * as repo from '../data/repo';
import { locationField } from './locationfield';
import { choosePhotos } from './photos';
import { openSheet, type Sheet, type SheetAction } from './sheet';

export type FieldType = 'text' | 'textarea' | 'date' | 'time' | 'number' | 'select' | 'segmented' | 'stars' | 'url'
  | 'country' | 'countries' | 'photo' | 'coords' | 'location' | 'toggle';

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  /** Restricts the country picker to these codes (for example, a trip's countries). */
  countries?: string[];
  /** Where the map picker opens when there is no location yet. */
  center?: Coords;
  /** Two fields side by side on wide enough screens. */
  half?: boolean;
  /**
   * Date fields: the days that make sense (for example, the trip's) and the day to open on. An empty date takes
   * that day when tapped, so the picker opens on the right month instead of today.
   */
  dates?: (values: Values) => DateHint;
}

/** Edit forms of things whose picture has its own corner button: the photo field is left out. */
export function withoutPhoto(fields: Field[]): Field[] {
  return fields.filter((f) => f.type !== 'photo');
}

export interface DateHint { min?: string; max?: string; open?: string }

/** Value of a coords field. */
export interface CoordsValue {
  url: string;
  lat?: number;
  lng?: number;
}

export type Values = Record<string, unknown>;
/** Return false (or a promise of false) when the change could not be applied, so the field can undo it. */
type OnChange = (key: string, value: unknown) => unknown;

function fieldId(key: string): string {
  return `f-${key}-${Math.random().toString(36).slice(2, 7)}`;
}

function photoPreview(value: unknown): string | undefined {
  if (typeof value === 'string') return repo.photoUrl(value);
  if (value instanceof Blob) return URL.createObjectURL(value);
  return undefined;
}

function starsHtml(value: number): string {
  return [1, 2, 3, 4, 5].map((n) => `
    <button type="button" class="star ${n <= value ? 'on' : ''}" data-star="${n}" aria-label="${n} estrella${n > 1 ? 's' : ''}" aria-pressed="${n <= value}">${icon('star')}</button>`).join('');
}

export function formFields(fields: Field[], values: Values, onChange: OnChange): HTMLElement {
  const form = document.createElement('div');
  form.className = 'form';
  // The picture goes first, as the form's cover.
  const ordered = [...fields.filter((f) => f.type === 'photo'), ...fields.filter((f) => f.type !== 'photo')];
  for (const field of ordered) form.appendChild(renderField(field, values, onChange));
  return form;
}

function renderField(field: Field, values: Values, onChange: OnChange): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = `field field-${field.type} ${field.half ? 'half' : ''}`;
  const id = fieldId(field.key);
  const value = values[field.key];
  const label = `<label class="field-label" for="${id}">${escapeHtml(field.label)}${field.required ? ' <span aria-hidden="true">*</span>' : ''}</label>`;
  const hint = field.hint ? `<p class="field-hint">${escapeHtml(field.hint)}</p>` : '';
  // Every form only collects values until «Crear» or «Guardar», so typing can report each keystroke.
  const later = (fn: () => void): void => fn();

  switch (field.type) {
    case 'text':
    case 'url':
    case 'number':
    case 'date':
    case 'time': {
      const type = field.type === 'url' ? 'url' : field.type;
      wrap.innerHTML = `${label}<input id="${id}" class="input" type="${type}" ${field.type === 'number' ? 'inputmode="decimal" step="any"' : ''}
        ${field.type === 'url' ? 'inputmode="url" autocapitalize="off"' : ''} placeholder="${escapeHtml(field.placeholder ?? '')}" ${field.required ? 'required' : ''}>${hint}`;
      const input = wrap.querySelector('input')!;
      input.value = value === undefined || value === null ? '' : String(value);
      const read = (): unknown => (field.type === 'number' ? (input.value === '' ? undefined : Number(input.value)) : input.value);
      const typed = field.type === 'text' || field.type === 'url' || field.type === 'number';
      // Dates and times report once, on change: their input event fires mid-edit on some browsers.
      if (typed) input.addEventListener('input', () => later(() => onChange(field.key, read())));
      input.addEventListener('change', () => {
        onChange(field.key, read());
      });
      if (field.dates) {
        const hint = (fill: boolean): void => {
          const { min, max, open } = field.dates!(values);
          input.min = min ?? '';
          input.max = max ?? '';
          if (fill && !input.value && open) {
            input.value = open;
            onChange(field.key, open);
          }
        };
        hint(false);
        input.addEventListener('focus', () => hint(false));
        // Before the picker opens (a tap, not a Tab key going past).
        input.addEventListener('pointerdown', () => hint(true));
      }
      break;
    }
    case 'textarea': {
      wrap.innerHTML = `${label}<textarea id="${id}" class="input" rows="3" placeholder="${escapeHtml(field.placeholder ?? '')}"></textarea>${hint}`;
      const area = wrap.querySelector('textarea')!;
      area.value = String(value ?? '');
      const grow = (): void => {
        area.style.height = 'auto';
        area.style.height = `${Math.min(area.scrollHeight + 2, 420)}px`;
      };
      requestAnimationFrame(grow);
      area.addEventListener('input', () => {
        grow();
        later(() => onChange(field.key, area.value));
      });
      area.addEventListener('change', () => {
        onChange(field.key, area.value);
      });
      break;
    }
    case 'select': {
      wrap.innerHTML = `${label}<select id="${id}" class="input">${(field.options ?? []).map((o) =>
        `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join('')}</select>${hint}`;
      const select = wrap.querySelector('select')!;
      select.value = String(value ?? '');
      select.addEventListener('change', () => onChange(field.key, select.value));
      break;
    }
    case 'segmented': {
      wrap.innerHTML = `<span class="field-label" id="${id}">${escapeHtml(field.label)}</span>
        <div class="segmented" role="radiogroup" aria-labelledby="${id}">${(field.options ?? []).map((o) =>
          `<button type="button" role="radio" data-value="${escapeHtml(o.value)}" aria-checked="${o.value === value}">${escapeHtml(o.label)}</button>`).join('')}</div>${hint}`;
      wrap.querySelectorAll<HTMLButtonElement>('[data-value]').forEach((button) => button.addEventListener('click', () => {
        wrap.querySelectorAll('[data-value]').forEach((other) => other.setAttribute('aria-checked', String(other === button)));
        onChange(field.key, button.dataset.value);
      }));
      break;
    }
    case 'toggle': {
      wrap.innerHTML = `<label class="toggle"><input id="${id}" type="checkbox"><span class="toggle-track"></span><span>${escapeHtml(field.label)}</span></label>`;
      const box = wrap.querySelector('input')!;
      box.checked = !!value;
      box.addEventListener('change', () => onChange(field.key, box.checked));
      break;
    }
    case 'stars': {
      wrap.innerHTML = `<span class="field-label">${escapeHtml(field.label)}</span><div class="stars stars-input">${starsHtml(Number(value) || 0)}</div>`;
      const box = wrap.querySelector<HTMLElement>('.stars')!;
      let current = Number(value) || 0;
      box.addEventListener('click', (event) => {
        const star = (event.target as HTMLElement).closest<HTMLElement>('[data-star]');
        if (!star) return;
        const n = Number(star.dataset.star);
        current = n === current ? 0 : n; // Tapping the current rating clears it.
        box.innerHTML = starsHtml(current);
        onChange(field.key, current);
      });
      break;
    }
    case 'country':
    case 'countries':
      wrap.appendChild(countryField(field, value, onChange, id));
      break;
    case 'photo': {
      // A cover box: the picture (or a soft placeholder) with small buttons in its corner.
      const paint = (current: unknown): void => {
        const url = photoPreview(current);
        wrap.innerHTML = `<div class="photo-box ${url ? 'has-photo' : ''}" style="${url ? `background-image:url('${url}')` : ''}" role="group" aria-label="${escapeHtml(field.label)}">
            ${url ? '' : `<span class="photo-box-empty">${icon('image')}<span>${escapeHtml(field.label)}</span></span>`}
            <span class="photo-corner">
              ${url ? `<button type="button" class="photo-corner-btn" data-clear aria-label="Quitar foto">${icon('close')}</button>` : ''}
              <button type="button" class="photo-corner-btn" data-pick aria-label="${url ? 'Cambiar foto' : 'Añadir foto'}">${icon('image')}</button>
            </span>
          </div>`;
        const pick = async (): Promise<void> => {
          const [file] = await choosePhotos();
          if (!file) return;
          paint(file);
          // Not stored (storage full): show again the photo that is still saved.
          if ((await onChange(field.key, file)) === false) paint(current);
        };
        wrap.querySelector('[data-pick]')!.addEventListener('click', (event) => { event.stopPropagation(); void pick(); });
        // An empty box is one big button too.
        if (!url) wrap.querySelector('.photo-box')!.addEventListener('click', () => void pick());
        wrap.querySelector('[data-clear]')?.addEventListener('click', async (event) => {
          event.stopPropagation();
          paint(undefined);
          if ((await onChange(field.key, null)) === false) paint(current);
        });
      };
      paint(value);
      break;
    }
    case 'location':
      wrap.appendChild(locationField(field.label, value, field.center, (next) => void onChange(field.key, next), field.placeholder));
      break;
    case 'coords': {
      const current = (value ?? { url: '' }) as CoordsValue;
      wrap.innerHTML = `${label}
        <input id="${id}" class="input" type="url" inputmode="url" autocapitalize="off" placeholder="${escapeHtml(field.placeholder ?? 'Pega un enlace de Google Maps')}">
        <div class="coords-row"><span class="coords-status field-hint"></span><button type="button" class="btn btn-small" data-map>${icon('map')} Elegir en el mapa</button></div>`;
      const input = wrap.querySelector('input')!;
      const status = wrap.querySelector<HTMLElement>('.coords-status')!;
      let coords: Coords | null = current.lat !== undefined && current.lng !== undefined ? { lat: current.lat, lng: current.lng } : null;
      input.value = current.url ?? '';
      const show = (): void => {
        if (coords) status.textContent = `📍 ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
        else if (input.value.trim()) status.textContent = 'No encuentro coordenadas en ese enlace. Usa «Elegir en el mapa».';
        else status.textContent = 'Sin ubicación';
      };
      const emit = (): void => void onChange(field.key, { url: input.value.trim(), lat: coords?.lat, lng: coords?.lng } satisfies CoordsValue);
      show();
      input.addEventListener('input', () => later(() => {
        const parsed = parseMapsCoords(input.value);
        if (parsed || !input.value.trim()) coords = parsed;
        show();
        emit();
      }));
      wrap.querySelector('[data-map]')!.addEventListener('click', async () => {
        const { pickOnMap } = await import('./mappicker');
        const picked = await pickOnMap(coords, field.center);
        if (!picked) return;
        coords = picked;
        show();
        emit();
      });
      break;
    }
  }
  return wrap;
}

function countryField(field: Field, value: unknown, onChange: OnChange, id: string): HTMLElement {
  const multi = field.type === 'countries';
  const box = document.createElement('div');
  let selected: string[] = multi ? [...((value as string[]) ?? [])] : value ? [String(value)] : [];
  const pool = field.countries?.length ? COUNTRIES.filter((c) => field.countries!.includes(c.code)) : COUNTRIES;
  box.innerHTML = `<label class="field-label" for="${id}">${escapeHtml(field.label)}</label>
    <div class="chips country-chips"></div>
    <input id="${id}" class="input" type="search" placeholder="Buscar país…" autocomplete="off">
    <div class="country-results" role="listbox"></div>`;
  const chips = box.querySelector<HTMLElement>('.country-chips')!;
  const input = box.querySelector('input')!;
  const results = box.querySelector<HTMLElement>('.country-results')!;
  const paintChips = (): void => {
    chips.innerHTML = selected.map((code) => {
      const info = countryInfo(code);
      return `<span class="chip chip-on">${info.flag} ${escapeHtml(info.name)}<button type="button" data-remove="${code}" aria-label="Quitar ${escapeHtml(info.name)}">${icon('close')}</button></span>`;
    }).join('');
  };
  const paintResults = (): void => {
    const q = input.value;
    if (!q.trim() && pool.length > 8) {
      results.innerHTML = '';
      return;
    }
    const matches = (q.trim() ? searchCountries(q).filter((c) => pool.includes(c)) : pool).filter((c) => !selected.includes(c.code)).slice(0, 8);
    results.innerHTML = matches.map((c) => `<button type="button" role="option" class="pick-item" data-code="${c.code}"><span>${c.flag} ${escapeHtml(c.name)}</span></button>`).join('')
      || (q.trim() ? `<p class="field-hint">Ningún país coincide con «${escapeHtml(q)}».</p>` : '');
  };
  paintChips();
  paintResults();
  input.addEventListener('input', paintResults);
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    results.querySelector<HTMLElement>('[data-code]')?.click();
  });
  results.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-code]');
    if (!button) return;
    const code = button.dataset.code!;
    selected = multi ? [...selected, code] : [code];
    input.value = '';
    paintChips();
    paintResults();
    onChange(field.key, multi ? selected : code);
  });
  chips.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-remove]');
    if (!button) return;
    selected = selected.filter((code) => code !== button.dataset.remove);
    paintChips();
    paintResults();
    onChange(field.key, multi ? selected : '');
  });
  return box;
}

// ——— Form sheets ———

export interface FormSheetOptions {
  title: string;
  fields: Field[];
  values: Values;
  /** Create mode: called with all values on «Crear»; return false to keep the sheet open. */
  onCreate?: (values: Values) => Promise<void | boolean> | void | boolean;
  /**
   * Edit mode: called on «Guardar» once for each field that changed, in the order they were changed. Closing the
   * sheet any other way keeps nothing. Return false, or leave a message with formError, to keep the sheet open.
   */
  onChange?: OnChange;
  /** Edit mode, instead of onChange: gets every changed field at once (for fields that depend on each other). */
  onSave?: (changes: Values) => unknown;
  extra?: HTMLElement;
  createLabel?: string;
  /** Edit mode: more buttons before «Cancelar» and «Guardar» (for example, move to another day). */
  actions?: SheetAction[];
}

export function openFormSheet(options: FormSheetOptions): Sheet {
  const values: Values = { ...options.values };
  const body = document.createElement('div');
  const error = document.createElement('p');
  error.className = 'form-error';
  error.setAttribute('role', 'alert');
  // Edits wait here until «Guardar».
  const changes = new Map<string, unknown>();
  body.appendChild(formFields(options.fields, values, (key, value) => {
    values[key] = value;
    error.textContent = '';
    changes.delete(key); // Keeps the order of the latest change.
    changes.set(key, value);
  }));
  if (options.extra) body.appendChild(options.extra);
  body.appendChild(error);
  const creating = !!options.onCreate;
  return openSheet({
    title: options.title,
    body,
    tall: options.fields.length > 4,
    actions: creating
      ? [
        { label: 'Cancelar', onClick: () => undefined },
        {
          label: options.createLabel ?? 'Crear', primary: true, onClick: async () => {
            const missing = options.fields.find((f) => f.required && !String(values[f.key] ?? '').trim()
              && !(Array.isArray(values[f.key]) && (values[f.key] as unknown[]).length));
            if (missing) {
              error.textContent = `Falta «${missing.label}».`;
              return false;
            }
            const result = await options.onCreate!(values);
            return result;
          },
        },
      ]
      : [
        ...(options.actions ?? []),
        { label: 'Cancelar', onClick: () => undefined },
        {
          label: 'Guardar', primary: true, onClick: async () => {
            // A text field still focused reports its last keystrokes on blur.
            if (document.activeElement instanceof HTMLElement && body.contains(document.activeElement)) document.activeElement.blur();
            const missing = options.fields.find((f) => f.required && changes.has(f.key) && !String(values[f.key] ?? '').trim()
              && !(Array.isArray(values[f.key]) && (values[f.key] as unknown[]).length));
            if (missing) {
              error.textContent = `Falta «${missing.label}».`;
              return false;
            }
            if (options.onSave) {
              const all = Object.fromEntries(changes);
              if (!changes.size) return true;
              const result = await options.onSave(all);
              if (result === false || error.textContent) return false;
              changes.clear();
              return true;
            }
            for (const [key, value] of [...changes]) {
              const result = await options.onChange?.(key, value);
              if (result === false || error.textContent) return false;
              changes.delete(key);
            }
            return true;
          },
        },
      ],
  });
}

/** Sets a validation message in an open form sheet. */
export function formError(sheet: Sheet, message: string): void {
  const error = sheet.body.querySelector('.form-error');
  if (error) error.textContent = message;
}

export { fold };
