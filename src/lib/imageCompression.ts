const MAX_TARGET_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;
const MAX_COMPRESSED_BYTES = 3 * 1024 * 1024; // Keeps base64 JSON safely under Vercel's ~4.5 MB body cap

export interface PreparedReceiptImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('BROWSER_DECODE_FAILED'));
    img.src = dataUrl;
  });
}

/**
 * Prepares a receipt image for upload, resizing/compressing large photos on the
 * client so base64 payloads stay safely below serverless request body limits.
 */
export async function prepareReceiptImageForUpload(file: File): Promise<PreparedReceiptImage> {
  const originalDataUrl = await readFileAsDataUrl(file);
  const normalizedType = (file.type || 'image/jpeg').toLowerCase();
  const isHeic = normalizedType === 'image/heic' || normalizedType === 'image/heif';

  try {
    const img = await loadImage(originalDataUrl);
    const maxDim = Math.max(img.naturalWidth, img.naturalHeight);
    const scale = maxDim > MAX_TARGET_DIMENSION ? MAX_TARGET_DIMENSION / maxDim : 1;

    // Skip re-encoding if image is already compact and in a standard web format
    if (!isHeic && scale === 1 && file.size <= MAX_COMPRESSED_BYTES) {
      const base64 = originalDataUrl.split(',')[1] || '';
      if (!base64) throw new Error('Could not read the selected image file.');
      return { dataUrl: originalDataUrl, base64, mimeType: normalizedType };
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('CANVAS_UNAVAILABLE');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let quality = JPEG_QUALITY;
    let compressedUrl = canvas.toDataURL('image/jpeg', quality);
    let base64 = compressedUrl.split(',')[1] || '';
    while (Math.floor((base64.length * 3) / 4) > MAX_COMPRESSED_BYTES && quality > 0.45) {
      quality -= 0.12;
      compressedUrl = canvas.toDataURL('image/jpeg', quality);
      base64 = compressedUrl.split(',')[1] || '';
    }

    if (Math.floor((base64.length * 3) / 4) > MAX_COMPRESSED_BYTES) {
      throw new Error(
        'This image is too large even after compression. Please crop or take a smaller photo.'
      );
    }

    return {
      dataUrl: compressedUrl,
      base64,
      mimeType: 'image/jpeg',
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('too large even after compression')) {
      throw err;
    }
    // Browsers like Chrome/Firefox may not decode native HEIC for canvas compression;
    // allow uploading the original file directly if it fits under the serverless body limit.
    if (file.size <= MAX_COMPRESSED_BYTES) {
      const base64 = originalDataUrl.split(',')[1] || '';
      if (!base64) throw new Error('Could not read the selected image file.');
      return { dataUrl: originalDataUrl, base64, mimeType: normalizedType };
    }
    throw new Error(
      isHeic
        ? 'This HEIC photo is too large to upload directly. Please save it as JPG or PNG and try again.'
        : 'Could not compress this image. Please upload a JPG, PNG, or WebP under 3 MB.'
    );
  }
}
