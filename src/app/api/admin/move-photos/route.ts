import { NextResponse } from "next/server";
import { head, put } from "@vercel/blob";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { blobBaseUrl, SUPABASE_PUBLIC_PREFIX } from "@/lib/blob";

export const maxDuration = 300;

const BUCKETS = ["avatars", "listing-images", "request-images", "attendee-cards"] as const;
const OWNER_EMAILS = ["farawati.oula@gmail.com", "mountaliqorders@gmail.com"];
const BATCH = 25;

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

async function listAll(admin: Admin, bucket: string, prefix = ""): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const item of data ?? []) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) out.push(...(await listAll(admin, bucket, path)));
      else out.push(path);
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

const swap = (url: string, base: string) =>
  url.startsWith(SUPABASE_PUBLIC_PREFIX) ? `${base}/${url.slice(SUPABASE_PUBLIC_PREFIX.length)}` : url;

/**
 * One-off move of public photos from Supabase Storage to Vercel Blob, then the
 * stored links are updated. Safe to run repeatedly: files already copied are
 * skipped. Each call copies up to BATCH files; the admin page calls it until done.
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!me?.is_admin && !OWNER_EMAILS.includes(user.email ?? "")) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const admin = createAdminClient();
  const base = blobBaseUrl();
  if (!admin || !base) {
    return NextResponse.json({ error: "Missing SUPABASE service key or BLOB_READ_WRITE_TOKEN" }, { status: 500 });
  }

  // 1. Copy files that aren't in Blob yet.
  let copied = 0;
  let remaining = 0;
  let total = 0;
  const failures: string[] = [];
  for (const bucket of BUCKETS) {
    let paths: string[] = [];
    try {
      paths = await listAll(admin, bucket);
    } catch {
      continue; // bucket may not exist
    }
    total += paths.length;
    for (const path of paths) {
      const pathname = `${bucket}/${path}`;
      const exists = await head(`${base}/${pathname}`).then(() => true).catch(() => false);
      if (exists) continue;
      if (copied >= BATCH) {
        remaining++;
        continue;
      }
      const { data, error } = await admin.storage.from(bucket).download(path);
      if (error || !data) {
        failures.push(pathname);
        continue;
      }
      await put(pathname, Buffer.from(await data.arrayBuffer()), {
        access: "public",
        contentType: data.type || undefined,
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60 * 60 * 24 * 365,
      });
      copied++;
    }
  }

  if (remaining > 0) {
    return NextResponse.json({ done: false, copied, remaining, total, failures });
  }

  // 2. All files are in Blob: point the stored links at Blob.
  let updated = 0;
  const { data: profiles } = await admin.from("profiles").select("id, avatar_url, portfolio_images");
  for (const p of profiles ?? []) {
    const avatar = p.avatar_url ? swap(p.avatar_url, base) : p.avatar_url;
    const portfolio = Array.isArray(p.portfolio_images) ? p.portfolio_images.map((u: string) => swap(u, base)) : p.portfolio_images;
    if (avatar !== p.avatar_url || JSON.stringify(portfolio) !== JSON.stringify(p.portfolio_images)) {
      await admin.from("profiles").update({ avatar_url: avatar, portfolio_images: portfolio }).eq("id", p.id);
      updated++;
    }
  }
  const { data: listings } = await admin.from("listings").select("id, images");
  for (const l of listings ?? []) {
    const images = Array.isArray(l.images) ? l.images.map((u: string) => swap(u, base)) : l.images;
    if (JSON.stringify(images) !== JSON.stringify(l.images)) {
      await admin.from("listings").update({ images }).eq("id", l.id);
      updated++;
    }
  }
  const { data: requests } = await admin.from("requests").select("id, images");
  for (const r of requests ?? []) {
    const images = Array.isArray(r.images) ? r.images.map((u: string) => swap(u, base)) : r.images;
    if (JSON.stringify(images) !== JSON.stringify(r.images)) {
      await admin.from("requests").update({ images }).eq("id", r.id);
      updated++;
    }
  }

  return NextResponse.json({ done: true, copied, total, updatedRows: updated, failures });
}
