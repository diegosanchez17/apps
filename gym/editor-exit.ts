// How every editor of the app is left: «Listo» keeps the changes; the cross, the system's «back» and the rest drop
// them, asking first when there is something to lose.

import { askChoice } from '../shared/confirm';
import { pushLayerEntry } from './swipe-nav';

export interface EditorExit {
  // Call once the editor is on screen.
  opened(): void;
  // Leaves without asking: after saving, or once discarded.
  leave(): void;
  // The cross: asks first when there are changes.
  close(): void;
  isLeaving(): boolean;
}

// `key` names its history entry, so the system's «back» closes the editor and not the app. Editors can be stacked.
export function editorExit(key: string, editor: {
  isOpen(): boolean;
  isChanged(): boolean;
  // What is lost, under «¿Descartar los cambios?».
  detail(): string;
  hide(): void;
  onStay?(): void;
}): EditorExit {
  let isLeaving = false;
  let isAsking = false;
  const hasEntry = (): boolean => !!(history.state as Record<string, unknown> | null)?.[key];
  const addEntry = (): void => pushLayerEntry(key);

  function leave(): void {
    if (isLeaving) return;
    isLeaving = true;
    const entry = hasEntry();
    editor.hide();
    if (entry) history.back();
  }

  async function ask(): Promise<void> {
    if (isAsking) return;
    isAsking = true;
    const answer = await askChoice({
      title: '¿Descartar los cambios?', detail: editor.detail(),
      choices: [{ label: 'Seguir editando', value: 'stay' }, { label: 'Descartar', value: 'discard', tone: 'danger' }],
    });
    isAsking = false;
    if (answer === 'discard') leave();
    else editor.onStay?.();
  }

  window.addEventListener('popstate', () => {
    // An entry left behind by an editor that is no longer there (the page was reloaded).
    if (!editor.isOpen()) { if (hasEntry()) history.back(); return; }
    // Something on top of it was closed, or it is already on its way out.
    if (hasEntry() || isLeaving) return;
    if (!editor.isChanged()) { leave(); return; }
    // That «back» took the entry with it: the editor is staying for now.
    addEntry();
    void ask();
  });
  if (hasEntry()) history.back();

  return {
    opened() { isLeaving = false; addEntry(); },
    leave,
    close() {
      if (isLeaving) return;
      if (editor.isChanged()) void ask(); else leave();
    },
    isLeaving: () => isLeaving,
  };
}
