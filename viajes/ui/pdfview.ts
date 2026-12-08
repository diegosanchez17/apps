// PDF preview drawn with pdf.js: every page fitted to the sheet's width and stacked to scroll.
// An <iframe> is no good on iPhone: Safari shows the first page only, at its printed size, zoomed in.
// pdf.js is loaded the first time a PDF is opened.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';

/** iOS refuses canvases much over 16 million pixels; stay well under, per page. */
const MAX_PIXELS = 12_000_000;

export interface PdfView {
  stop: () => void;
  /** Draws the pages again sharp enough for this zoom (1 = fitted to the width). */
  sharpen: (zoom: number) => void;
}

/** Renders `blob` into `host`. */
export function mountPdf(host: HTMLElement, blob: Blob): PdfView {
  let stopped = false;
  let destroy = (): void => undefined;
  let pdf: PDFDocumentProxy | null = null;
  let fitted = 0; // Host width when the pages were first laid out.
  let drawn = 1; // Zoom the canvases are drawn for.
  let pass = 0; // Newer sharpen calls cancel older ones.
  host.innerHTML = '<p class="muted pdf-status">Abriendo el PDF…</p>';

  /** Draws page n for `zoom` into a new canvas, or null if the view moved on. */
  const draw = async (n: number, zoom: number, run: number): Promise<HTMLCanvasElement | null> => {
    const page = await pdf!.getPage(n);
    // Sharp on high-density screens without huge canvases.
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const base = page.getViewport({ scale: 1 });
    let scale = (fitted / base.width) * ratio * zoom;
    const pixels = base.width * base.height * scale * scale;
    if (pixels > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / pixels);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.className = 'pdf-page';
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.aspectRatio = `${viewport.width} / ${viewport.height}`;
    canvas.setAttribute('aria-label', `Página ${n} de ${pdf!.numPages}`);
    canvas.setAttribute('role', 'img');
    await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
    page.cleanup();
    // The first pass (run -1) is never superseded: a sharpen only redraws the pages already shown.
    return stopped || (run !== -1 && run !== pass) ? null : canvas;
  };

  void (async () => {
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
      destroy = () => void task.destroy();
      pdf = await task.promise;
      if (stopped) return;
      host.innerHTML = '';
      fitted = host.clientWidth || 340;
      for (let n = 1; n <= pdf.numPages && !stopped; n++) {
        const canvas = await draw(n, drawn, -1);
        if (canvas) host.appendChild(canvas);
        else break;
      }
    } catch {
      if (!stopped) host.innerHTML = '<p class="muted pdf-status">No se puede mostrar este PDF aquí. Compártelo o descárgalo para abrirlo.</p>';
    }
  })();

  const sharpen = (zoom: number): void => {
    // Redraw only when the zoom is clearly sharper (or clearly less) than what is drawn.
    const target = Math.max(1, Math.round(zoom * 2) / 2);
    if (!pdf || target === drawn) return;
    drawn = target;
    const run = ++pass;
    void (async () => {
      const pages = [...host.querySelectorAll<HTMLCanvasElement>('canvas.pdf-page')];
      for (let i = 0; i < pages.length; i++) {
        const canvas = await draw(i + 1, target, run).catch(() => null);
        if (!canvas) return;
        pages[i].replaceWith(canvas);
      }
    })();
  };

  return {
    stop: () => {
      stopped = true;
      pass++;
      destroy();
    },
    sharpen,
  };
}

/** First page of a PDF as a small picture (`width` px wide), for lists. Null when it cannot be drawn. */
export async function pdfThumbnail(blob: Blob, width: number): Promise<Blob | null> {
  try {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
    try {
      const pdf = await task.promise;
      const page = await pdf.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: width / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff'; // PDFs without a background are drawn on white, as on paper.
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    } finally {
      void task.destroy();
    }
  } catch {
    return null;
  }
}
