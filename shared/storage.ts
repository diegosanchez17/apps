// Per-device storage shared by every app. Each app uses its own namespace so data never collides.
// Data lives in the browser of each phone; exportJson/importJson are the backup path.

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

  return { load, save, exportJson, importJson };
}
