/* Helpers for pasting or dropping images into the admin flashcard editor. */

/** Image types the upload route and storage bucket accept. */
export const UPLOAD_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 2400;

/**
 * Decides whether a paste should become an image. Word, Excel and PowerPoint put a picture of copied
 * text on the clipboard as well as the text itself, so plain text wins unless the copied HTML holds an image.
 */
export function shouldPasteAsImage({ hasImage, text, html }: { hasImage: boolean; text: string; html: string }): boolean {
  if (!hasImage) return false;
  if (!text.trim()) return true;
  return /<img[\s>]/i.test(html);
}

type ClipboardLike = Pick<DataTransfer, "getData"> & { items?: ArrayLike<DataTransferItem> | null; files?: ArrayLike<File> | null };

/** Every image file on a clipboard or drop, read from items first since some browsers leave files empty. */
export function imageFiles(data: ClipboardLike): File[] {
  const fromItems = Array.from(data.items ?? [])
    .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null);
  if (fromItems.length) return fromItems;
  return Array.from(data.files ?? []).filter((file) => file.type.startsWith("image/"));
}

/** The image a paste should upload, or null to let the browser paste text as normal. */
export function pastedImage(data: ClipboardLike): File | null {
  const files = imageFiles(data);
  const paste = shouldPasteAsImage({ hasImage: files.length > 0, text: data.getData("text/plain"), html: data.getData("text/html") });
  return paste ? files[0] : null;
}

async function decode(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(file); } catch { /* fall back to an <img>, which decodes more formats in Safari */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return Object.assign(image, { width: image.naturalWidth, height: image.naturalHeight });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Converts an image the upload route would refuse (a TIFF or BMP from a Mac or Windows clipboard, or a
 * screenshot over 5 MB) into a PNG or JPEG that fits, scaling it down only as far as it has to.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  if (UPLOAD_TYPES.includes(file.type) && file.size <= MAX_UPLOAD_BYTES) return file;
  if (file.type === "image/gif") return file; // Re-encoding would drop the animation; the route explains the size limit.

  let source;
  try { source = await decode(file); } catch { throw new Error("This image format can't be read. Save it as a PNG or JPEG and try again."); }
  let scale = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const context = canvas.getContext("2d");
    if (!context) break;
    context.fillStyle = "#ffffff"; // Cards show images on white, and JPEG has no transparency.
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const png = await toBlob(canvas, "image/png");
    if (png && png.size <= MAX_UPLOAD_BYTES) return new File([png], "pasted-image.png", { type: "image/png" });
    const jpeg = await toBlob(canvas, "image/jpeg", 0.85);
    if (jpeg && jpeg.size <= MAX_UPLOAD_BYTES) return new File([jpeg], "pasted-image.jpg", { type: "image/jpeg" });
    scale *= 0.7;
  }
  throw new Error("This image is too large to upload. Try a smaller screenshot.");
}
