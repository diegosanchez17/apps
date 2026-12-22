// Covers of my own: pictures are shrunk on the device before saving, so hundreds of them still fit.

const MAX_WIDTH = 600;
const MAX_HEIGHT = 900;

export async function shrinkCover(file: Blob): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not-image');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_WIDTH / image.naturalWidth, MAX_HEIGHT / image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';  // Transparent pictures become black in JPEG.
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', 0.86);
    // Safari cannot write WebP and answers with a PNG, far heavier than a JPEG.
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Whether an address really shows a picture, before saving it as a cover.
export function loadsAsImage(url: string, timeoutMs = 12_000): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(false), timeoutMs);
    const finish = (ok: boolean): void => { clearTimeout(timer); resolve(ok); };
    image.referrerPolicy = 'no-referrer';
    image.onload = () => finish(image.naturalWidth > 1);
    image.onerror = () => finish(false);
    image.src = url;
  });
}
