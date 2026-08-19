// ============================================================
// Client-side photograph compression
// ============================================================
// Phone cameras produce 3–5 MB images around 4000×3000. The directory shows
// them a couple of hundred pixels wide, so uploading the original wastes the
// member's mobile data on the way up, the community's storage quota at rest,
// and every other member's data on the way back down.
//
// Resizing here — before the upload — cuts a typical photograph by roughly
// fifty times with no visible difference at the sizes the app actually renders.
//
// Nothing in here may throw. A photograph that cannot be decoded (HEIC on
// Chrome, for instance) falls back to the original file, which is exactly the
// behaviour that existed before this module.

/** Longest-edge and quality targets per use. */
export const PRESETS = {
  // Avatars and ID cards. 800 px still prints sharply on a 35 mm card photo.
  member: { maxEdge: 800, quality: 0.82 },
  // Event gallery — viewed full-width, so it needs the extra resolution.
  gallery: { maxEdge: 1600, quality: 0.82 },
};

/** Files below this are left alone; re-encoding them would gain nothing. */
const SKIP_BELOW_BYTES = 120 * 1024;

let webpSupport = null;

/** Cached one-off probe: Safari only gained WebP encoding in 14. */
const supportsWebp = () => {
  if (webpSupport !== null) return webpSupport;
  try {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    webpSupport = probe.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    webpSupport = false;
  }
  return webpSupport;
};

/**
 * Decodes to something drawable, honouring the EXIF orientation tag.
 *
 * Phones record "camera was rotated" in EXIF rather than rotating the pixels.
 * `imageOrientation: 'from-image'` applies it; without this, portrait photos
 * upload sideways.
 */
const decode = async (file) => {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, release: () => bitmap.close() };
    } catch {
      // Older Safari rejects the options argument; fall through to <img>.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('decode failed'));
      element.src = url;
    });
    return { source: img, release: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
};

const toBlob = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Resizes and re-encodes a photograph.
 *
 * Returns `{ blob, extension, contentType }`, or `null` when the original
 * should be uploaded unchanged — either because compressing it gained nothing
 * or because the browser could not decode it. Callers treat `null` as "carry
 * on with the file the member picked".
 */
export const compressImage = async (file, presetName = 'member') => {
  const { maxEdge, quality } = PRESETS[presetName] ?? PRESETS.member;

  // A small file is already web-sized; re-encoding risks making it worse.
  if (file.size <= SKIP_BELOW_BYTES) return null;

  let handle;
  try {
    handle = await decode(file);
  } catch {
    return null;
  }

  try {
    const { source } = handle;
    const width = source.width;
    const height = source.height;
    if (!width || !height) return null;

    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const context = canvas.getContext('2d');
    if (!context) return null;
    context.imageSmoothingQuality = 'high';

    const webp = supportsWebp();
    // JPEG has no alpha: a transparent PNG would render black without this.
    if (!webp) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, targetWidth, targetHeight);
    }
    context.drawImage(source, 0, 0, targetWidth, targetHeight);

    const contentType = webp ? 'image/webp' : 'image/jpeg';
    const blob = await toBlob(canvas, contentType, quality);

    // Encoding can legitimately produce something bigger — an already-optimised
    // small JPEG, say. Keeping the original is the honest outcome.
    if (!blob || blob.size >= file.size) return null;

    return { blob, extension: webp ? 'webp' : 'jpg', contentType };
  } catch {
    return null;
  } finally {
    try {
      handle.release();
    } catch {
      // Releasing is best-effort; a failure here must not fail the upload.
    }
  }
};
