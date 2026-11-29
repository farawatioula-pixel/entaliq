import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pressStories } from "@/lib/press";
import type { Locale } from "@/lib/data";

export async function generateMetadata() {
  const t = await getTranslations("summitNews");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function SummitNewsPage() {
  const t = await getTranslations("summitNews");
  const locale = (await getLocale()) as Locale;

  return (
    <>
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20">
          <Link
            href="/summit"
            className="inline-flex items-center gap-1 text-sm font-semibold text-cyan-deep hover:underline"
          >
            <span aria-hidden className="inline-block ltr:-scale-x-100">→</span>
            {t("backToSummit")}
          </Link>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-deep">{t("eyebrow")}</p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-fg sm:text-5xl">{t("title")}</h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-neutral-600">{t("body")}</p>
        </div>
      </section>

      <section className="bg-surface py-12 sm:py-16">
        <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 sm:px-8">
          {pressStories.map((story) => {
            const [lead, ...rest] = story.outlets;
            return (
              <article key={story.id} className="rounded-2xl border border-line bg-paper p-6 shadow-sm sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-red-dark">
                  <time dateTime={story.dateISO}>{story.date[locale]}</time>
                  <span className="mx-2 text-neutral-300">·</span>
                  {lead.name[locale]}
                </p>
                <h2 dir="rtl" lang="ar" className="mt-3 font-arabic text-2xl font-bold leading-snug text-fg sm:text-3xl">
                  <a href={lead.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {story.headline}
                  </a>
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-neutral-600">{story.summary[locale]}</p>

                <a
                  href={lead.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
                >
                  {t("readOn", { outlet: lead.name[locale] })}
                  <span aria-hidden>↗</span>
                </a>

                {rest.length > 0 && (
                  <div className="mt-6 border-t border-line pt-5">
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted">{t("alsoIn")}</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {rest.map((o) => (
                        <li key={o.url}>
                          <a
                            href={o.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-line px-4 py-1.5 text-sm font-medium text-fg transition-colors hover:border-cyan-deep hover:text-cyan-deep"
                          >
                            {o.name[locale]}
                            <span aria-hidden className="text-neutral-400">↗</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}

          <div className="pt-4">
            <Link
              href="/marketplace"
              className="inline-flex items-center rounded-sm bg-red px-7 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-red-dark"
            >
              {t("marketplaceCta")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
