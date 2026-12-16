"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { ListingPackage } from "@/lib/marketplace-types";
import { formatPrice, type DisplayCurrency } from "@/lib/currency";
import { track } from "@/lib/analytics";
import { useLocale } from "next-intl";

export function PackageSelector({
  packages,
  listingId,
  currency = "JOD",
}: {
  packages: ListingPackage[];
  listingId: string;
  currency?: DisplayCurrency;
}) {
  const t = useTranslations("packageSelector");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const tierLabel: Record<ListingPackage["tier"], string> = {
    basic: t("tierBasic"),
    standard: t("tierStandard"),
    premium: t("tierPremium"),
  };
  const [active, setActive] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (packages.length === 0) return null;
  const current = packages[active];

  async function handleOrder() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_id: listingId, package_id: current.id }),
      });
      if (res.status === 401) {
        // Not signed in: go to sign-in and come straight back to this service.
        router.push(`/login?next=${encodeURIComponent(pathname)}&reason=order`);
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? t("couldNotPlaceOrder"));
      }
      const { order } = await res.json();
      track("place_order", { listing_id: listingId });
      router.push(`/orders/${order.id}/pay`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("somethingWentWrong"));
      setSubmitting(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-sm border border-line bg-surface">
      {packages.length > 1 && (
        <div className="flex border-b border-line" role="tablist">
          {packages.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`flex-1 px-3 py-3 text-center text-sm font-semibold transition-colors ${
                i === active ? "border-b-2 border-red text-fg" : "text-neutral-600 hover:text-fg"
              }`}
            >
              {tierLabel[p.tier]}
            </button>
          ))}
        </div>
      )}

      <div className="px-6 py-6">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-base font-bold text-fg">
            {current.name || tierLabel[current.tier]}
          </h3>
          <p className="font-display text-2xl font-bold text-red-dark">
            {formatPrice(current.price, currency, locale)}
          </p>
        </div>

        {current.description && (
          <p dir="auto" className="mt-3 text-sm leading-relaxed text-neutral-600">{current.description}</p>
        )}

        <div className="mt-4 flex gap-4 text-xs text-neutral-600">
          <span>{t("dayDelivery", { days: current.delivery_days })}</span>
          <span>{t("revision", { count: current.revisions })}</span>
        </div>

        {current.features.length > 0 && (
          <ul className="mt-4 space-y-2">
            {current.features.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-fg">
                <span className="mt-0.5 text-cyan-deep">✓</span>
                {f}
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={handleOrder}
          disabled={submitting}
          className="mt-6 w-full rounded-sm bg-red px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-dark disabled:opacity-60"
        >
          {submitting ? t("placingOrder") : t("continueCta")}
        </button>

        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-neutral-600">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-deep">
            <path fill="currentColor" d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm0 6a3 3 0 0 1 3 3v1h1v6H8v-6h1v-1a3 3 0 0 1 3-3zm0 2a1 1 0 0 0-1 1v1h2v-1a1 1 0 0 0-1-1z" />
          </svg>
          <span>{t("moneyHeld")}</span>
        </p>

        {error && <p className="mt-2 text-xs text-red-dark">{error}</p>}
      </div>
    </div>
  );
}
