import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Logo from "./Logo";
import { SocialLinks } from "@/components/SocialLinks";

export default function Footer() {
  const t = useTranslations("footer");

  return (
    <footer className="border-t border-white/10 bg-ink text-neutral-400">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <Logo className="h-10 w-10" />
              <span className="font-arabic text-base font-extrabold text-white">
                منطلق
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed">{t("tagline")}</p>
            <p className="mt-5 text-xs font-semibold text-white">
              {t("followUs")} <span dir="ltr">@mountaliq</span>
            </p>
            <SocialLinks className="mt-2" />
          </div>

          <div>
            <p className="font-display text-sm font-bold uppercase tracking-wide text-white">
              {t("platform")}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white">{t("about")}</Link></li>
              <li><Link href="/tracks" className="hover:text-white">{t("tracks")}</Link></li>
              <li><Link href="/trainers" className="hover:text-white">{t("trainers")}</Link></li>
              <li><Link href="/jobs" className="hover:text-white">{t("jobs")}</Link></li>
              <li><Link href="/partners" className="hover:text-white">{t("partners")}</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-display text-sm font-bold uppercase tracking-wide text-white">
              {t("getInvolved")}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link href="/marketplace" className="hover:text-white">{t("registerPlenary")}</Link></li>
              <li><Link href="/start?door=sell" className="hover:text-white">{t("applyTraining")}</Link></li>
              <li><Link href="/guides" className="hover:text-white">{t("guides")}</Link></li>
              <li><Link href="/partners#partner-with-us" className="hover:text-white">{t("partnerWithUs")}</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-display text-sm font-bold uppercase tracking-wide text-white">
              {t("summitHeading")}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link href="/summit" className="hover:text-white">{t("summitRecap")}</Link></li>
              <li><Link href="/summit/news" className="hover:text-white">{t("summitNews")}</Link></li>
              <li className="pt-2">{t("locationValue")}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p>{t("ammanJordan")}</p>
        </div>
      </div>
    </footer>
  );
}
