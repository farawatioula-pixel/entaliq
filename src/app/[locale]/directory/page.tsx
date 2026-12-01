import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "directoryPage" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

const categoryColor: Record<Profile["category"], string> = {
  "graphics-design": "text-violet-deep",
  "programming-tech": "text-cyan-deep",
  "digital-marketing": "text-red-dark",
  "writing-translation": "text-violet-deep",
  "video-animation": "text-red-dark",
  "ai-services": "text-cyan-deep",
  "business-consulting": "text-violet-deep",
  ecommerce: "text-cyan-deep",
};

const categoryBg: Record<Profile["category"], string> = {
  "graphics-design": "bg-violet/10",
  "programming-tech": "bg-cyan/10",
  "digital-marketing": "bg-red/10",
  "writing-translation": "bg-violet/10",
  "video-animation": "bg-red/10",
  "ai-services": "bg-cyan/10",
  "business-consulting": "bg-violet/10",
  ecommerce: "bg-cyan/10",
};

const categories: Profile["category"][] = [
  "graphics-design",
  "programming-tech",
  "digital-marketing",
  "writing-translation",
  "video-animation",
  "ai-services",
  "business-consulting",
  "ecommerce",
];

export const revalidate = 0;

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const activeCategory = categories.includes(category as Profile["category"])
    ? (category as Profile["category"])
    : null;

  const t = await getTranslations("directoryPage");
  const categoryLabels = t.raw("categoryLabels") as Record<
    Profile["category"],
    { label: string; desc: string }
  >;

  const supabase = await createClient();

  let query = supabase.from("profiles").select("*").neq("name", "").order("updated_at", {
    ascending: false,
  });

  if (activeCategory) {
    query = query.eq("category", activeCategory);
  }

  const { data: profiles } = await query;
  const list = (profiles ?? []) as Profile[];

  return (
    <main className="bg-paper">
      <section className="border-t-4 border-cyan px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-deep">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold text-fg sm:text-4xl">
            {t("heroTitle")}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-neutral-600">{t("heroBody")}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center rounded-sm bg-red px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-dark"
            >
              {t("becomeSeller")}
            </Link>
            <Link
              href="#browse"
              className="inline-flex items-center rounded-sm border border-line px-6 py-3 text-sm font-semibold text-fg transition-colors hover:border-cyan hover:text-cyan-deep"
            >
              {t("findWork")}
            </Link>
          </div>
        </div>
      </section>

      <section id="browse" className="border-t border-line px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
            <Link
              href="/directory"
              className={`px-6 py-6 transition-colors ${
                !activeCategory ? "bg-paper" : "bg-surface hover:bg-paper"
              }`}
            >
              <p className="font-display text-lg font-bold text-fg">{t("allSellers")}</p>
              <p className="mt-1 text-sm text-neutral-600">{t("browseEveryone")}</p>
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                href={`/directory?category=${c}`}
                className={`px-6 py-6 transition-colors ${
                  activeCategory === c ? "bg-paper" : "bg-surface hover:bg-paper"
                }`}
              >
                <p className={`font-display text-lg font-bold ${categoryColor[c]}`}>
                  {categoryLabels[c].label}
                </p>
                <p className="mt-1 text-sm text-neutral-600">{categoryLabels[c].desc}</p>
              </Link>
            ))}
          </div>

          {list.length === 0 ? (
            <div className="mt-10 rounded-sm border border-line bg-surface px-8 py-16 text-center">
              <p className="text-[15px] text-neutral-600">
                {t("noSellers")}{" "}
                <Link href="/signup" className="text-cyan-deep hover:underline">
                  {t("beFirst")}
                </Link>
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {list.map((profile) => {
                const initial = profile.name.trim().charAt(0).toUpperCase() || "?";
                return (
                  <Link
                    key={profile.id}
                    href={`/directory/${profile.id}`}
                    className="flex flex-col gap-3 bg-surface px-6 py-7 transition-colors hover:bg-paper"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line ${categoryBg[profile.category]}`}
                      >
                        {profile.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={profile.avatar_url}
                            alt={profile.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span
                            className={`font-display text-base font-bold ${categoryColor[profile.category]}`}
                          >
                            {initial}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs font-semibold uppercase tracking-widest ${categoryColor[profile.category]}`}
                      >
                        {categoryLabels[profile.category].label}
                      </p>
                    </div>
                    <h2 className="font-display text-xl font-bold text-fg">{profile.name}</h2>
                    {profile.headline && (
                      <p className="text-[15px] text-neutral-600">{profile.headline}</p>
                    )}
                    {profile.services.length > 0 && (
                      <p className="text-sm text-neutral-600">
                        {t("servicesListed", { count: profile.services.length })}
                      </p>
                    )}
                    {profile.location && (
                      <p className="mt-auto text-xs text-neutral-600">{profile.location}</p>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
