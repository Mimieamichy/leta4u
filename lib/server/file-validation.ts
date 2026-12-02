import "server-only";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

interface ValidatedFileResult {
  ok: true;
  kind: "photo" | "voice";
  mime: string;
  extension: string;
}

interface InvalidFileResult {
  ok: false;
  error: string;
}

function matchesPrefix(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

function asciiAt(bytes: Uint8Array, offset: number, text: string): boolean {
  if (bytes.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i++) {
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

export function validateUploadedFileBytes(
  bytes: Uint8Array,
  expectedKind: "photo" | "voice"
): ValidatedFileResult | InvalidFileResult {
  if (bytes.length === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }

  if (expectedKind === "photo") {
    if (bytes.length > MAX_IMAGE_BYTES) {
      return { ok: false, error: "Image exceeds maximum allowed size (10 MB)." };
    }
    if (matchesPrefix(bytes, [0xff, 0xd8, 0xff])) {
      return { ok: true, kind: "photo", mime: "image/jpeg", extension: "jpg" };
    }
    if (matchesPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
      return { ok: true, kind: "photo", mime: "image/png", extension: "png" };
    }
    if (asciiAt(bytes, 0, "GIF87a") || asciiAt(bytes, 0, "GIF89a")) {
      return { ok: true, kind: "photo", mime: "image/gif", extension: "gif" };
    }
    if (asciiAt(bytes, 0, "RIFF") && asciiAt(bytes, 8, "WEBP")) {
      return { ok: true, kind: "photo", mime: "image/webp", extension: "webp" };
    }
    if (asciiAt(bytes, 4, "ftypavif") || asciiAt(bytes, 4, "ftypavis")) {
      return { ok: true, kind: "photo", mime: "image/avif", extension: "avif" };
    }
    return { ok: false, error: "Unsupported or invalid image file format." };
  }

  if (bytes.length > MAX_AUDIO_BYTES) {
    return { ok: false, error: "Audio exceeds maximum allowed size (25 MB)." };
  }
  if (matchesPrefix(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { ok: true, kind: "voice", mime: "audio/webm", extension: "webm" };
  }
  if (asciiAt(bytes, 0, "OggS")) {
    return { ok: true, kind: "voice", mime: "audio/ogg", extension: "ogg" };
  }
  if (asciiAt(bytes, 0, "RIFF") && asciiAt(bytes, 8, "WAVE")) {
    return { ok: true, kind: "voice", mime: "audio/wav", extension: "wav" };
  }
  if (
    asciiAt(bytes, 0, "ID3") ||
    matchesPrefix(bytes, [0xff, 0xfb]) ||
    matchesPrefix(bytes, [0xff, 0xf3]) ||
    matchesPrefix(bytes, [0xff, 0xf2])
  ) {
    return { ok: true, kind: "voice", mime: "audio/mpeg", extension: "mp3" };
  }
  if (asciiAt(bytes, 4, "ftyp")) {
    return { ok: true, kind: "voice", mime: "audio/mp4", extension: "m4a" };
  }

  return { ok: false, error: "Unsupported or invalid audio file format." };
}
