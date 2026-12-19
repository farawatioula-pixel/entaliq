/** Only images from hosts listed in next.config images.remotePatterns can be optimized. */
export function isOptimizable(src: string | null | undefined): boolean {
  if (!src) return false;
  if (src.startsWith("/")) return true;
  return (
    src.startsWith("https://cwsrhnfjehxsczctynpb.supabase.co/storage/v1/object/public/") ||
    src.startsWith("https://images.pexels.com/") ||
    /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(src)
  );
}
