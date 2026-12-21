import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "jobsPage" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function JobsPage() {
  const t = await getTranslations("jobsPage");
  const fields = t.raw("fields") as string[];

  return (
    <>
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20">
          <h1 className="font-display text-4xl font-bold tracking-tight text-fg sm:text-5xl">{t("title")}</h1>
        </div>
      </section>

      <section className="bg-surface py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <article className="rounded-2xl border border-line bg-paper p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-2xl font-bold leading-snug text-fg sm:text-3xl">{t("jobTitle")}</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-neutral-600">{t("intro")}</p>
            <p className="mt-6 font-semibold text-fg">{t("fieldsLabel")}</p>
            <ul className="mt-3 list-disc space-y-2 ps-5 text-[17px] leading-relaxed text-neutral-600 marker:text-cyan-deep">
              {fields.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
            <p className="mt-6 text-[17px] leading-relaxed text-neutral-600">{t("note")}</p>
            <Link
              href="/trainers#become-a-trainer"
              className="mt-8 inline-flex w-full items-center justify-center rounded-sm bg-red px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-red-dark sm:w-auto"
            >
              {t("apply")}
            </Link>
          </article>
        </div>
      </section>
    </>
  );
}
