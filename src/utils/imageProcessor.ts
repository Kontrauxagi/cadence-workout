export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
}

export interface CropRectPct {
  x: number;      // 0..100
  y: number;      // 0..100
  width: number;  // 1..100
  height: number; // 1..100
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode selected image.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Resizes and compresses a captured image client-side via <canvas>
 * (default max 1024px longest edge, JPEG quality 0.75).
 */
export async function compressImageFile(
  file: File,
  options: { maxEdge?: number; quality?: number } = {}
): Promise<CompressedImageResult> {
  const maxEdge = options.maxEdge ?? 1024;
  const quality = options.quality ?? 0.75;
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width: targetW,
    height: targetH,
  };
}

/**
 * Applies a percentage-based rectangular privacy crop (to remove bystanders)
 * and re-compresses via <canvas>.
 */
export async function cropImageDataUrl(
  dataUrl: string,
  rectPct: CropRectPct,
  maxEdge = 1024,
  quality = 0.75
): Promise<CompressedImageResult> {
  const img = await loadImage(dataUrl);
  const sx = Math.max(0, Math.round((rectPct.x / 100) * img.width));
  const sy = Math.max(0, Math.round((rectPct.y / 100) * img.height));
  const sw = Math.max(
    1,
    Math.min(img.width - sx, Math.round((rectPct.width / 100) * img.width))
  );
  const sh = Math.max(
    1,
    Math.min(img.height - sy, Math.round((rectPct.height / 100) * img.height))
  );

  const scale = Math.min(1, maxEdge / Math.max(sw, sh, 1));
  const targetW = Math.max(1, Math.round(sw * scale));
  const targetH = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width: targetW,
    height: targetH,
  };
}

/**
 * Generates a lean local thumbnail (max 320px, JPEG 0.65) for ScannedMachineProfile.
 */
export async function createThumbnailDataUrl(
  dataUrl: string,
  maxEdge = 320,
  quality = 0.65
): Promise<string> {
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}
