import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getListingById, trackListingView } from "@/lib/marketplace";
import { PackageSelector } from "@/components/PackageSelector";
import { ListingCard } from "@/components/ListingCard";
import { ContactSellerButton } from "@/components/ContactSellerButton";
import { FavoriteButton } from "@/components/FavoriteButton";
import { translateListing, translateTitles } from "@/lib/translate";
import Image from "next/image";
import { isOptimizable } from "@/lib/images";
import { getSellerResponseHours, responseLabel } from "@/lib/response-time";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const result = await getListingById(id);
  if (!result) return {};
  const { listing } = result;
  const seller = listing.seller as unknown as { name?: string; location?: string } | null;
  const brand = locale === "ar" ? "منطلق" : "Mountaliq";
  const by = seller?.name ? (locale === "ar" ? ` - ${seller.name}` : ` by ${seller.name}`) : "";
  const tTitle = (await translateTitles([listing.title], locale === "en" ? "en" : "ar")).get(listing.title) ?? listing.title;
  const title = `${tTitle}${by} | ${brand}`;
  // Translate the description too, so an Arabic page doesn't carry an English
  // snippet in Google (and the other way round). The translation is cached by
  // its text, so this costs one call per service, not one per visit.
  const tDesc = (
    await translateListing(
      { title: listing.title, description: String(listing.description ?? ""), faq: [], packages: [] },
      locale === "en" ? "en" : "ar"
    )
  ).description;
  const description = tDesc.replace(/\s+/g, " ").slice(0, 160);
  const image = Array.isArray(listing.images) && listing.images[0] ? [listing.images[0] as string] : undefined;
  return { title, description, openGraph: { title, description, images: image } };
}

export const revalidate = 0;

export default async function ListingPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const result = await getListingById(id);

  if (!result) notFound();

  const t = await getTranslations("marketplaceListingPage");
  const tCard = await getTranslations("listingCard");

  const { reviews } = result;
  const loc = locale === "en" ? "en" : "ar";
  const [tr, relatedTitles] = await Promise.all([
    translateListing(
      {
        title: result.listing.title,
        description: result.listing.description,
        faq: result.listing.faq ?? [],
        packages: result.packages.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          features: p.features ?? [],
        })),
      },
      loc
    ),
    translateTitles(result.related.map((l) => l.title), loc),
  ]);
  const replyHours = result.listing.seller_id ? await getSellerResponseHours(result.listing.seller_id) : null;
  const listing = { ...result.listing, title: tr.title, description: tr.description, faq: tr.faq };
  const packages = result.packages.map((p, i) => ({
    ...p,
    name: tr.packages[i]?.name ?? p.name,
    description: tr.packages[i]?.description ?? p.description,
    features: tr.packages[i]?.features ?? p.features,
  }));
  const related = result.related.map((l) => ({ ...l, title: relatedTitles.get(l.title) ?? l.title }));
  const seller = listing.seller as unknown as {
    id: string;
    name: string;
    avatar_url: string;
    headline?: string;
    bio?: string;
    location?: string;
  } | null;

  // Fire-and-forget view tracking, does not block render.
  trackListingView(listing.id, listing.views);

  return (
    <main className="bg-paper">
      <section className="border-t-4 border-cyan px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_360px]">
          <div>
            <nav className="text-xs text-neutral-600">
              <Link href="/marketplace" className="hover:text-cyan-deep">
                {t("marketplaceBreadcrumb")}
              </Link>{" "}
              /{" "}
              <span className="text-fg">{listing.title}</span>
            </nav>

            <h1 dir="auto" className="mt-3 font-display text-2xl font-bold text-fg sm:text-3xl">
              {listing.title}
            </h1>
            {tr.translated && (
              <p className="mt-1 text-xs text-neutral-500">{t("autoTranslated")}</p>
            )}

            <div className="mt-4 flex items-center justify-between">
              <Link
                href={`/directory/${seller?.id ?? ""}`}
                className="flex items-center gap-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-surface">
                  {seller?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={seller.avatar_url} alt={seller.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-display text-sm font-bold text-neutral-400">
                      {(seller?.name ?? "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-fg">{seller?.name}</p>
                  {replyHours !== null && (
                    <p className="text-xs text-neutral-600">{responseLabel(replyHours, loc)}</p>
                  )}
                  {listing.review_count > 0 && (
                    <p className="text-xs text-neutral-600">
                      ★ {listing.rating.toFixed(1)} ({t("reviewsInline", { count: listing.review_count })})
                    </p>
                  )}
                </div>
              </Link>
              <FavoriteButton listingId={listing.id} />
            </div>

            {listing.images.length > 0 && (
              <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-sm border border-line bg-surface">
                <Image
                  src={listing.images[0]}
                  alt={listing.title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 720px, 100vw"
                  className="object-cover"
                  unoptimized={!isOptimizable(listing.images[0])}
                />
              </div>
            )}

            <div className="mt-8">
              <h2 className="font-display text-lg font-bold text-fg">{t("aboutThisService")}</h2>
              <p dir="auto" className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-neutral-700">
                {listing.description}
              </p>
            </div>

            {listing.faq.length > 0 && (
              <div className="mt-8">
                <h2 className="font-display text-lg font-bold text-fg">{t("faq")}</h2>
                <div className="mt-3 divide-y divide-line rounded-sm border border-line bg-surface">
                  {listing.faq.map((item, i) => (
                    <div key={i} className="px-5 py-4">
                      <p dir="auto" className="text-sm font-semibold text-fg">{item.question}</p>
                      <p dir="auto" className="mt-1 text-sm text-neutral-600">{item.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8">
              <h2 className="font-display text-lg font-bold text-fg">
                {t("reviewsCount", { count: listing.review_count })}
              </h2>
              {reviews.length === 0 ? (
                <p className="mt-3 text-sm text-neutral-600">{t("noReviews")}</p>
              ) : (
                <div className="mt-3 space-y-4">
                  {reviews.map((r) => {
                    const buyer = (r as unknown as { buyer?: { name: string } }).buyer;
                    return (
                      <div key={r.id} className="rounded-sm border border-line bg-surface px-5 py-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-fg">{buyer?.name ?? t("buyerFallback")}</p>
                          <p className="text-sm font-semibold text-fg">★ {r.rating}</p>
                        </div>
                        {r.comment && (
                          <p className="mt-2 text-sm text-neutral-600">{r.comment}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <PackageSelector packages={packages} listingId={listing.id} />
            {seller && (
              <ContactSellerButton sellerId={seller.id} sellerName={seller.name} listingId={listing.id} />
            )}
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line px-5 py-12 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-lg font-bold text-fg">{t("relatedServices")}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((l) => (
                <ListingCard
                  key={l.id}
                  listing={l}
                  fromLabel={tCard("from")}
                  sellerFallbackLabel={tCard("seller")}
                  dayDeliveryLabel={tCard("dayDelivery", { days: l.delivery_days })}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
