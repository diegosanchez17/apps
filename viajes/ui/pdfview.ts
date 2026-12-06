// PDF preview drawn with pdf.js: every page fitted to the sheet's width and stacked to scroll.
// An <iframe> is no good on iPhone: Safari shows the first page only, at its printed size, zoomed in.
// pdf.js is loaded the first time a PDF is opened.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

/** Renders `blob` into `host`; returns a function that stops and frees it. */
export function mountPdf(host: HTMLElement, blob: Blob): () => void {
  let stopped = false;
  let destroy = (): void => undefined;
  host.innerHTML = '<p class="muted pdf-status">Abriendo el PDF…</p>';

  void (async () => {
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
      destroy = () => void task.destroy();
      const pdf = await task.promise;
      if (stopped) return;
      host.innerHTML = '';
      // Sharp on high-density screens without huge canvases.
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      for (let n = 1; n <= pdf.numPages && !stopped; n++) {
        const page = await pdf.getPage(n);
        const width = host.clientWidth || 340;
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width / base.width) * ratio });
        const canvas = document.createElement('canvas');
        canvas.className = 'pdf-page';
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.aspectRatio = `${viewport.width} / ${viewport.height}`;
        canvas.setAttribute('aria-label', `Página ${n} de ${pdf.numPages}`);
        canvas.setAttribute('role', 'img');
        host.appendChild(canvas);
        await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
        page.cleanup();
      }
    } catch {
      if (!stopped) host.innerHTML = '<p class="muted pdf-status">No se puede mostrar este PDF aquí. Compártelo o descárgalo para abrirlo.</p>';
    }
  })();

  return () => {
    stopped = true;
    destroy();
  };
}
