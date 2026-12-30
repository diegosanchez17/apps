// Hands a file to the person. On a phone, its share sheet («Guardar en Archivos», «Guardar imagen», a chat…), as a plain
// download is easy to lose there; with a mouse, or where files cannot be shared, a download.

export type Handed = 'shared' | 'downloaded' | 'cancelled';

export function downloadFile(file: File): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Some browsers read it a moment after the click.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

// Call it from a tap: browsers only open the sheet right after one. 'cancelled': closed without picking anything.
export async function handFile(file: File, title: string): Promise<Handed> {
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      if ((error as DOMException)?.name === 'AbortError') return 'cancelled';
      // Not allowed here (the tap was too long ago, a policy): the download is left.
    }
  }
  downloadFile(file);
  return 'downloaded';
}
