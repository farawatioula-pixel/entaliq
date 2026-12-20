import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/**
 * Gives this page its own title and keeps it out of Google's results.
 *
 * Without this the page inherited the home page's title, so Google listed it
 * as a duplicate of the home page. "noindex, follow" removes it from results
 * but still lets Google follow its links. robots.ts no longer blocks this
 * path, because Google has to be able to read the page to see the noindex.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "authMeta" });

  return {
    title: t("forgotPassword"),
    robots: { index: false, follow: true },
  };
}

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
