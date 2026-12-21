import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { siteUrl } from "@/lib/summit";
import { createClient } from "@supabase/supabase-js";
import { guides } from "@/lib/guides";

/**
 * Public pages only. Anything behind a login (dashboard, orders, messages,
 * profile) and anything personal (a visitor's own share card) is deliberately
 * left out, along with the admin pages — see robots.ts, which also blocks them.
 *
 * `lastModified` is a fixed date rather than `new Date()`: a sitemap that
 * claims every page changed at the moment of each fetch teaches Google to
 * ignore the field. Bump CONTENT_UPDATED when the summit copy changes.
 */
const CONTENT_UPDATED = new Date("2026-11-29");

const PAGES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }[] = [
  { path: "", priority: 1.0, changeFrequency: "daily" },
  { path: "/marketplace", priority: 1.0, changeFrequency: "daily" },
  { path: "/summit", priority: 0.8, changeFrequency: "monthly" },
  { path: "/summit/news", priority: 0.7, changeFrequency: "weekly" },
  { path: "/tracks", priority: 0.8, changeFrequency: "weekly" },
  { path: "/trainers", priority: 0.8, changeFrequency: "weekly" },
  { path: "/jobs", priority: 0.8, changeFrequency: "weekly" },
  { path: "/partners", priority: 0.7, changeFrequency: "weekly" },
  { path: "/directory", priority: 0.7, changeFrequency: "weekly" },
  { path: "/guides", priority: 0.8, changeFrequency: "weekly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
];

export const revalidate = 3600;

/** Published services and the people selling them, so Google can find each one. */
async function marketplaceEntries(): Promise<{ path: string; lastModified: Date }[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("listings")
      .select("id, seller_id, updated_at, created_at")
      .eq("status", "published")
      .limit(5000);
    const rows = data ?? [];
    const sellers = new Map<string, Date>();
    const out = rows.map((r) => {
      const d = new Date(r.updated_at ?? r.created_at ?? CONTENT_UPDATED);
      if (r.seller_id && (!sellers.has(r.seller_id) || sellers.get(r.seller_id)! < d)) sellers.set(r.seller_id, d);
      return { path: `/marketplace/${r.id}`, lastModified: d };
    });
    for (const [id, d] of sellers) out.push({ path: `/directory/${id}`, lastModified: d });
    return out;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl().replace(/\/$/, "");
  const alt = (path: string) => ({
    languages: Object.fromEntries(routing.locales.map((l) => [l, `${base}/${l}${path}`])),
  });

  const guidePages = guides.flatMap((g) =>
    routing.locales.map((locale) => ({
      url: `${base}/${locale}/guides/${g.slug}`,
      lastModified: CONTENT_UPDATED,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: alt(`/guides/${g.slug}`),
    }))
  );

  const market = (await marketplaceEntries()).flatMap(({ path, lastModified }) =>
    routing.locales.map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: path.startsWith("/marketplace") ? 0.8 : 0.6,
      alternates: alt(path),
    }))
  );

  const main = PAGES.flatMap(({ path, priority, changeFrequency }) =>
    routing.locales.map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified: CONTENT_UPDATED,
      changeFrequency,
      priority,
      // Tells Google the two language versions are the same page, so an Arabic
      // searcher is served /ar and an English one /en instead of them
      // competing with each other.
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((l) => [l, `${base}/${l}${path}`])
        ),
      },
    }))
  );

  return [...main, ...guidePages, ...market];
}
