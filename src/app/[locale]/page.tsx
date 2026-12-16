import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { stats, type Locale } from "@/lib/data";
import { guides } from "@/lib/guides";
import { GuideCard } from "@/components/GuideCard";
import PartnerLogos from "@/components/PartnerLogos";
import LaunchCTA from "@/components/LaunchCTA";
import HeroVideo from "@/components/HeroVideo";
import HeroSearch from "@/components/HeroSearch";
import { categoryOrder } from "@/components/CategoryIcon";
import { chipStockPhotos, lookFor, pexels, photo, photoFocus } from "@/lib/photos";
import type { ProfileCategory } from "@/lib/types";
import { getListings } from "@/lib/marketplace";
import { ListingCard } from "@/components/ListingCard";
import { translateTitles } from "@/lib/translate";

export const revalidate = 0;

const heroPillCategories: ProfileCategory[] = [
  "programming-tech",
  "graphics-design",
  "digital-marketing",
  "video-animation",
  "ai-services",
];

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  const t = await getTranslations("home");
  const tCat = await getTranslations("categories");
  const tCard = await getTranslations("listingCard");

  const rawListings = (await getListings({ sort: "newest" })).slice(0, 6);
  const titleMap = await translateTitles(rawListings.map((l) => l.title), locale === "en" ? "en" : "ar");
  const listings = rawListings.map((l) => ({ ...l, title: titleMap.get(l.title) ?? l.title }));
  const featuredGuides = guides.slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b-4 border-red bg-ink">
        <HeroVideo />
        <div className="absolute inset-0 bg-ink/60" />

        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-32">
          {/* The H1 carries the brand name (منطلق / Mountaliq) so search engines
              tie the page to it; the marketplace line stays as the big visual headline. */}
          <h1 className="mb-4 text-xs font-semibold uppercase tracking-widest text-white/80 sm:text-sm">
            {t("heroBrand")}
          </h1>
          <p className="max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl sm:leading-[0.98] lg:text-6xl">
            {t("heroHeadline")}
          </p>

          <HeroSearch placeholder={t("heroSearchPlaceholder")} ctaLabel={t("heroSearchCta")} />

          <div className="mt-6 hidden flex-wrap gap-3 sm:flex">
            {heroPillCategories.map((category) => (
              <Link
                key={category}
                href={`/marketplace?category=${category}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                {tCat(category)}
                <span aria-hidden>→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Two doors: sell (assistant) or buy (marketplace) */}
      <section className="border-b border-line bg-surface px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-stretch gap-4 sm:flex-row sm:items-center">
          <p className="font-display text-xl font-bold text-fg sm:flex-1 sm:text-2xl">
            {locale === "ar" ? "ما الذي جاء بك إلى منطلق؟" : "What brings you to Mountaliq?"}
          </p>
          <Link
            href="/start?door=sell"
            className="flex items-center justify-center gap-2 rounded-full bg-violet px-6 py-3.5 text-[15px] font-bold text-white shadow-lg transition-transform hover:-translate-y-0.5"
          >
            <span className="text-volt">✦</span>
            {locale === "ar" ? "أريد أن أبيع مهاراتي" : "I want to sell my skills"}
          </Link>
          <Link
            href="/marketplace"
            className="flex items-center justify-center rounded-full bg-ink px-6 py-3.5 text-[15px] font-bold text-white shadow-lg transition-transform hover:-translate-y-0.5"
          >
            {locale === "ar" ? "أحتاج خدمة" : "I need a service"}
          </Link>
        </div>
      </section>

      {/* Browse by category */}
      <section className="border-b border-line bg-paper py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            {t("browseEyebrow")}
          </p>
          <h2 className="mt-3 max-w-lg font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            {t("browseTitle")}
          </h2>
          <p className="mt-3 max-w-md text-[15px] text-neutral-600">{t("browseBody")}</p>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {categoryOrder.map((category) => {
              const look = lookFor(category);
              return (
                <Link
                  key={category}
                  href={`/marketplace?category=${category}`}
                  style={{ borderTopColor: look.color }}
                  className="group flex flex-col rounded-2xl border border-t-4 border-line bg-white p-3 pt-4 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-4 sm:pt-5"
                >
                  <span className="flex items-center gap-2 px-1 font-display text-[17px] font-bold leading-snug text-fg sm:text-xl">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: look.color }}
                    />
                    {tCat(category)}
                  </span>
                  <div className="mt-4 aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={chipStockPhotos[category] ? pexels(chipStockPhotos[category], 800) : photo(look.photo)}
                      style={chipStockPhotos[category] ? undefined : { objectPosition: photoFocus(look.photo) }}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular services */}
      {listings.length > 0 && (
        <section className="border-b border-line bg-paper py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                  {t("popularEyebrow")}
                </p>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">
                  {t("popularTitle")}
                </h2>
              </div>
              <Link
                href="/marketplace"
                className="text-sm font-semibold text-cyan-deep hover:underline"
              >
                {t("popularCta")}
              </Link>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  fromLabel={tCard("from")}
                  sellerFallbackLabel={tCard("seller")}
                  dayDeliveryLabel={tCard("dayDelivery", { days: listing.delivery_days })}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Guides */}
      <section className="border-b border-line bg-paper py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                {t("guidesEyebrow")}
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">
                {t("guidesTitle")}
              </h2>
            </div>
            <Link
              href="/guides"
              className="text-sm font-semibold text-cyan-deep hover:underline"
            >
              {t("guidesCta")}
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredGuides.map((guide) => (
              <GuideCard
                key={guide.slug}
                guide={guide}
                locale={locale}
                categoryLabel={tCat(guide.category)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-line bg-surface py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label.en} className="flex items-baseline gap-3">
                <p className="font-display text-3xl font-bold text-red-dark">
                  {typeof stat.value === "string" ? stat.value : stat.value[locale]}
                </p>
                <p className="text-sm leading-snug text-neutral-600">{stat.label[locale]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Summit 2026 recap: a quiet pointer, the marketplace leads */}
      <section className="border-b border-line bg-paper py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-deep">{t("summitRecapEyebrow")}</p>
            <p className="mt-2 font-display text-xl font-bold text-fg sm:text-2xl">{t("summitRecapHeading")}</p>
            <p className="mt-1 max-w-2xl text-[15px] text-neutral-600">{t("summitRecapBody")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/summit"
              className="inline-flex items-center rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-cyan-deep hover:text-cyan-deep"
            >
              {t("summitRecapCta")}
            </Link>
            <Link
              href="/summit/news"
              className="inline-flex items-center rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-cyan-deep hover:text-cyan-deep"
            >
              {t("summitNewsCta")}
            </Link>
          </div>
        </div>
      </section>

      {/* Trust logos */}
      <section className="border-t border-line bg-surface py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <PartnerLogos />
        </div>
      </section>

      <LaunchCTA />
    </>
  );
}
