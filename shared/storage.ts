// Per-device storage shared by every app. Each app uses its own namespace so data never collides.
// Data lives in the browser of each phone; exportJson/importJson are the backup path.

// Asks the browser to keep this site's data under storage pressure and, in Safari, past its 7-day limit for
// sites not opened lately. Most browsers decide on their own, without asking; a refusal changes nothing.
export async function keepStorage(): Promise<void> {
  try {
    if (!navigator.storage?.persist || await navigator.storage.persisted()) return;
    await navigator.storage.persist();
  } catch {
    // Not supported here: the backup is the safety net.
  }
}

export function createStore<T>(namespace: string, fallback: T) {
  const key = `apps:${namespace}`;

  function load(): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function save(value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or storage blocked: the app keeps working for this session only.
    }
  }

  function exportJson(value: T): void {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${namespace}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // The phone's share sheet where it can take files (iPhone: «Guardar en Archivos», iCloud Drive, AirDrop,
  // mail), else a plain download. 'cancelled' when the sheet was closed without picking anything.
  async function shareJson(value: T, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
    const name = `${namespace}-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(value, null, 2)], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        return 'shared';
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return 'cancelled';
        // Not allowed here (no user gesture, a policy): fall back to the download.
      }
    }
    exportJson(value);
    return 'downloaded';
  }

  function importJson(): Promise<T> {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return reject(new Error('No file selected'));
        try {
          resolve(JSON.parse(await file.text()) as T);
        } catch (error) {
          reject(error);
        }
      };
      input.click();
    });
  }

  return { load, save, exportJson, shareJson, importJson };
}
