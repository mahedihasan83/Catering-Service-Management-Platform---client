import { NextResponse } from "next/server";
import { detectImageMime } from "@/lib/security";
import { getServerSession } from "@/lib/session";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_MULTIPART_BYTES = MAX_FILE_BYTES + 512 * 1024; // file + multipart overhead
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

function appOrigins(requestUrl: string): Set<string> {
  const origins = new Set<string>();
  try {
    origins.add(new URL(requestUrl).origin);
  } catch {
    // ignore malformed request URL
  }
  for (const value of [process.env.NEXT_PUBLIC_APP_URL, process.env.BETTER_AUTH_URL]) {
    if (!value) continue;
    try {
      origins.add(new URL(value).origin);
    } catch {
      // ignore malformed env URL
    }
  }
  return origins;
}

/**
 * Authenticated image upload endpoint.
 * Keeps the ImgBB API key on the server — the browser never sees it.
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && !appOrigins(request.url).has(origin)) {
    return NextResponse.json({ message: "Cross-origin uploads are not allowed." }, { status: 403 });
  }

  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ message: "Please sign in to upload images." }, { status: 401 });
  }

  const apiKey = process.env.IMGBB_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { message: "Image uploads are not configured on this server. Paste an image URL instead." },
      { status: 503 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_MULTIPART_BYTES) {
    return NextResponse.json({ message: "Image must be 5 MB or smaller." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ message: "Invalid upload request." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ message: "No image file was provided." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ message: "Only JPG, PNG, WEBP, GIF or AVIF images are allowed." }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ message: "The uploaded file is empty." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ message: "Image must be 5 MB or smaller." }, { status: 400 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    // Verify magic bytes so a renamed HTML/SVG/script file cannot spoof an image MIME type.
    const detectedType = detectImageMime(bytes);
    if (!detectedType || detectedType !== file.type) {
      return NextResponse.json(
        { message: "The file content does not match a supported image format." },
        { status: 400 },
      );
    }

    const base64 = bytes.toString("base64");
    const uploadBody = new URLSearchParams();
    uploadBody.set("image", base64);
    uploadBody.set("name", `caterpro-${session.user.id}-${Date.now()}`);

    const gateway = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      body: uploadBody,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const result = (await gateway.json()) as {
      success?: boolean;
      data?: { url?: string; display_url?: string };
      error?: { message?: string };
    };

    if (!gateway.ok || !result.success || !result.data?.url) {
      console.error("[upload] ImgBB rejected upload with status", gateway.status);
      return NextResponse.json(
        { message: "The image host rejected this upload. Try another image." },
        { status: 502 },
      );
    }

    let uploadedUrl: URL;
    try {
      uploadedUrl = new URL(result.data.url);
    } catch {
      return NextResponse.json({ message: "The image host returned an invalid URL." }, { status: 502 });
    }
    const trustedHost = uploadedUrl.hostname === "ibb.co" || uploadedUrl.hostname.endsWith(".ibb.co");
    if (uploadedUrl.protocol !== "https:" || !trustedHost) {
      return NextResponse.json({ message: "The image host returned an untrusted URL." }, { status: 502 });
    }

    return NextResponse.json({ url: uploadedUrl.toString() });
  } catch (error) {
    console.error("[upload] ImgBB upload failed:", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ message: "Image upload failed. Please try again or paste a URL." }, { status: 502 });
  }
}
