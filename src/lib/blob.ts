/**
 * Public photos (profile photos, service photos, summit cards) live in Vercel Blob.
 * The store's public address is derived from its token:
 * vercel_blob_rw_<storeId>_<secret>  ->  https://<storeid>.public.blob.vercel-storage.com
 */
export function blobBaseUrl(): string | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const m = token?.match(/^vercel_blob_rw_([A-Za-z0-9]+)_/);
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com` : null;
}

export const SUPABASE_PUBLIC_PREFIX = "https://cwsrhnfjehxsczctynpb.supabase.co/storage/v1/object/public/";
