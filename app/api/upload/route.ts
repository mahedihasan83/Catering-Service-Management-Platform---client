import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

/**
 * Authenticated image upload endpoint.
 * Keeps the ImgBB API key on the server — the browser never sees it.
 */
export async function POST(request: Request) {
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
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ message: "Image must be 5 MB or smaller." }, { status: 400 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const base64 = bytes.toString("base64");
    const uploadBody = new URLSearchParams();
    uploadBody.set("image", base64);
    uploadBody.set("name", `caterpro-${session.user.id}-${Date.now()}`);

    const gateway = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      body: uploadBody,
      cache: "no-store",
    });
    const result = (await gateway.json()) as {
      success?: boolean;
      data?: { url?: string; display_url?: string };
      error?: { message?: string };
    };

    if (!gateway.ok || !result.success || !result.data?.url) {
      return NextResponse.json(
        { message: result.error?.message ?? "The image host rejected this upload. Try another image." },
        { status: 502 },
      );
    }

    return NextResponse.json({ url: result.data.url });
  } catch (error) {
    console.error("[upload] ImgBB upload failed:", error);
    return NextResponse.json({ message: "Image upload failed. Please try again or paste a URL." }, { status: 502 });
  }
}
