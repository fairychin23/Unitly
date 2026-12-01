import { toBlob } from 'html-to-image';

interface RenderOptions {
  /** Space added around the node in the image. */
  padding?: number;
  backgroundColor?: string;
}

/** Render a DOM node to a PNG blob. Elements with `data-photo-ignore` are left out. */
export async function renderPng(node: HTMLElement, { padding = 0, backgroundColor }: RenderOptions = {}) {
  const blob = await toBlob(node, {
    pixelRatio: Math.min(3, Math.max(2, window.devicePixelRatio)),
    backgroundColor,
    width: node.offsetWidth + padding * 2,
    height: node.offsetHeight + padding * 2,
    // Only override padding when adding a frame; otherwise keep the node's own padding.
    style: padding ? { padding: `${padding}px`, margin: '0' } : { margin: '0' },
    filter: (el) => !(el instanceof HTMLElement && el.dataset.photoIgnore !== undefined),
  });
  if (!blob) throw new Error('Image export returned nothing');
  return blob;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Whether this device can hand an image to the system share sheet. */
export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([new Blob()], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/**
 * Open the share sheet with the image when the device supports it (so iOS can "Save Image"
 * to Photos); otherwise download it. `preferShare: false` always downloads.
 * Throws an AbortError DOMException if the person closes the share sheet.
 */
export async function shareOrDownload(
  blob: Blob,
  filename: string,
  { title, text, preferShare = true }: { title?: string; text?: string; preferShare?: boolean } = {},
) {
  const file = new File([blob], filename, { type: 'image/png' });
  if (preferShare && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      // Share sheet unavailable: fall through to a normal download.
    }
  }
  downloadBlob(blob, filename);
}
