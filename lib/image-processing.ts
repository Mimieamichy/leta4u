export const MAX_IMAGES_PER_ENTRY = 10;
export const MAX_IMAGE_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_IMAGE_LONG_EDGE = 2000;

const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const SUPPORTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"];

export interface ProcessedImageResult {
  dataUrl: string;
  mime: "image/jpeg";
  width: number;
  height: number;
  originalName: string;
}

export function isHeicFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    lowerName.endsWith(".heic") ||
    lowerName.endsWith(".heif")
  );
}

export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasSupportedExt = SUPPORTED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasSupportedMime = SUPPORTED_IMAGE_MIME_TYPES.has(
    file.type.toLowerCase()
  );

  if (!hasSupportedMime && !hasSupportedExt) {
    return `"${file.name}" is not a supported image format. Use JPEG, PNG, WebP, or HEIC.`;
  }

  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return `"${file.name}" exceeds the 25 MB file size limit.`;
  }

  if (file.size === 0) {
    return `"${file.name}" is empty.`;
  }

  return null;
}

async function decodeImageSource(
  file: File
): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement fallback
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("Could not decode image in browser."));
      element.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Resizes an image to a max long edge of 2000px and re-encodes it through
 * an HTML canvas as JPEG, stripping EXIF/location metadata.
 */
export async function processImageForUpload(
  file: File
): Promise<ProcessedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  let decoded: Awaited<ReturnType<typeof decodeImageSource>>;
  try {
    decoded = await decodeImageSource(file);
  } catch {
    if (isHeicFile(file)) {
      throw new Error(
        `This browser cannot decode HEIC/HEIF file "${file.name}". Please convert it to JPEG and try again.`
      );
    }
    throw new Error(
      `Could not process "${file.name}". Please try a JPEG, PNG, or WebP image.`
    );
  }

  try {
    const { width, height, source } = decoded;
    if (width <= 0 || height <= 0) {
      throw new Error(`"${file.name}" has invalid dimensions.`);
    }

    const longEdge = Math.max(width, height);
    const scale =
      longEdge > MAX_IMAGE_LONG_EDGE ? MAX_IMAGE_LONG_EDGE / longEdge : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable in this browser.");
    }

    // Fill warm white background in case source PNG/WebP has transparency
    ctx.fillStyle = "#F0E5DB";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.86)
    );

    if (!blob || blob.size === 0) {
      throw new Error(`Failed to re-encode "${file.name}".`);
    }

    // Convert re-encoded JPEG blob (stripped of EXIF/location metadata) to data URL for local demo persistence
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Failed to read processed image."));
        }
      };
      reader.onerror = () => reject(new Error("Failed to read processed image."));
      reader.readAsDataURL(blob);
    });

    return {
      dataUrl,
      mime: "image/jpeg",
      width: targetWidth,
      height: targetHeight,
      originalName: file.name,
    };
  } finally {
    decoded.cleanup();
  }
}
