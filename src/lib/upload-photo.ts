"use client";

import { upload } from "@vercel/blob/client";

/** Upload a public photo to Vercel Blob from the browser. Returns its public URL. */
export async function uploadPhoto(folder: "avatars" | "listing-images" | "request-images", ownerId: string, file: File) {
  const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const pathname = `${folder}/${ownerId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const blob = await upload(pathname, file, {
    access: "public",
    handleUploadUrl: "/api/blob/upload",
    contentType: file.type,
  });
  return blob.url;
}
