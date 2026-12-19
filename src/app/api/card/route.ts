import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";

/** Stores a finished attendee card so LinkedIn can show it as the post's link preview. */
export async function POST(req: NextRequest) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });
  }

  const form = await req.formData();
  const image = form.get("image");
  if (!(image instanceof Blob) || image.type !== "image/png" || image.size > 3 * 1024 * 1024) {
    return NextResponse.json({ error: "invalid_image" }, { status: 400 });
  }

  const id = randomBytes(9).toString("base64url");
  try {
    await put(`attendee-cards/${id}.png`, Buffer.from(await image.arrayBuffer()), {
      access: "public",
      contentType: "image/png",
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
  } catch (err) {
    console.error("[mountaliq:card] upload failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "upload_failed" }, { status: 502 });
  }
  return NextResponse.json({ id });
}
