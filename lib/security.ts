/**
 * Returns a safe, same-origin relative path for post-login redirects.
 * Rejects protocol-relative URLs, backslash tricks, control characters and
 * encoded slash prefixes so a crafted `?callbackUrl=` can never redirect off-site.
 */
export function sanitizeCallbackUrl(callbackUrl?: string | null): string | undefined {
  if (!callbackUrl) return undefined;

  const value = callbackUrl.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) return undefined;
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return undefined;
  if (/^\/%2f/i.test(value) || /^\/%5c/i.test(value)) return undefined;

  try {
    const base = typeof window !== "undefined" ? window.location.origin : "http://localhost";
    const resolved = new URL(value, base);
    if (resolved.origin !== base) return undefined;
    if (!resolved.pathname.startsWith("/") || resolved.pathname.startsWith("//")) return undefined;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return undefined;
  }
}

const IMAGE_SIGNATURES: Array<{ type: string; matches: (bytes: Uint8Array) => boolean }> = [
  {
    type: "image/jpeg",
    matches: (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  {
    type: "image/png",
    matches: (bytes) =>
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a,
  },
  {
    type: "image/gif",
    matches: (bytes) => {
      if (bytes.length < 6) return false;
      const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5]);
      return header === "GIF87a" || header === "GIF89a";
    },
  },
  {
    type: "image/webp",
    matches: (bytes) => {
      if (bytes.length < 12) return false;
      const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
      const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      return riff === "RIFF" && webp === "WEBP";
    },
  },
  {
    type: "image/avif",
    matches: (bytes) => {
      if (bytes.length < 12) return false;
      const box = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      return box === "ftyp" && ["avif", "avis", "mif1"].includes(brand);
    },
  },
];

/**
 * Detect an image format from the file's magic bytes so a renamed HTML/script
 * file cannot be uploaded by spoofing its multipart Content-Type.
 */
export function detectImageMime(bytes: Uint8Array): string | null {
  const match = IMAGE_SIGNATURES.find((signature) => signature.matches(bytes));
  return match?.type ?? null;
}
