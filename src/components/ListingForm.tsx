"use client";

import { useEffect, useState } from "react";
import { ASSISTANT_DRAFT_KEY, type AssistantDraft } from "@/components/ListingAssistant";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { ListingImagesUpload } from "@/components/ListingImagesUpload";
import { jodToUsd, usdToJod } from "@/lib/currency";
import type { Category, Listing, ListingPackage, FaqItem, PackageTier } from "@/lib/marketplace-types";
import { track } from "@/lib/analytics";

const emptyPackage = (tier: PackageTier): Omit<ListingPackage, "id" | "listing_id"> => ({
  tier,
  name: "",
  description: "",
  price: 0,
  delivery_days: 1,
  revisions: 1,
  features: [],
});

export default function ListingForm({
  sellerId,
  categories,
  listing,
  existingPackages,
}: {
  sellerId: string;
  categories: Category[];
  listing?: Listing;
  existingPackages?: ListingPackage[];
}) {
  const t = useTranslations("listingForm");
  const locale = useLocale();
  const categoryName = (c: Category) => (locale === "ar" && c.name_ar ? c.name_ar : c.name);
  const router = useRouter();
  const topLevel = categories.filter((c) => !c.parent_id);

  const [title, setTitle] = useState(listing?.title ?? "");
  const [description, setDescription] = useState(listing?.description ?? "");
  const [categoryId, setCategoryId] = useState(listing?.category_id ?? "");
  const [subcategoryId, setSubcategoryId] = useState(listing?.subcategory_id ?? "");
  const [tags, setTags] = useState((listing?.tags ?? []).join(", "));
  const [images, setImages] = useState<string[]>(listing?.images.length ? listing.images : [""]);
  const [requirements, setRequirements] = useState(listing?.requirements ?? "");
  const [faq, setFaq] = useState<FaqItem[]>(listing?.faq.length ? listing.faq : []);
  const allTiers: PackageTier[] = ["basic", "standard", "premium"];
  const [packages, setPackages] = useState<Omit<ListingPackage, "id" | "listing_id">[]>(
    allTiers.map(
      (tier) => existingPackages?.find((p) => p.tier === tier) ?? emptyPackage(tier)
    )
  );

  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subcategories = categoryId ? categories.filter((c) => c.parent_id === categoryId) : [];

  // Prefill from the onboarding assistant (new listings only).
  const [fromAssistant, setFromAssistant] = useState(false);
  useEffect(() => {
    if (listing) return;
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(ASSISTANT_DRAFT_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const d = JSON.parse(raw) as AssistantDraft["listing"];
      setTitle(d.title ?? "");
      setDescription(d.description ?? "");
      const cat = topLevel.find((c) => c.slug === d.category);
      if (cat) setCategoryId(cat.id);
      setTags((d.tags ?? []).join(", "));
      setRequirements(d.requirements ?? "");
      setFaq((d.faq ?? []).filter((f) => f.question && f.answer));
      setPackages(
        allTiers.map((tier) => {
          const p = d.packages?.find((x) => x.tier === tier);
          return p
            ? {
                tier,
                name: p.name ?? "",
                description: p.description ?? "",
                price: Number(p.price_jod) || 0,
                delivery_days: Math.max(1, Number(p.delivery_days) || 1),
                revisions: Math.max(0, Number(p.revisions) || 0),
                features: p.features ?? [],
              }
            : emptyPackage(tier);
        })
      );
      setFromAssistant(true);
      sessionStorage.removeItem(ASSISTANT_DRAFT_KEY);
    } catch {
      /* ignore a broken draft */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateFaq(i: number, field: keyof FaqItem, value: string) {
    setFaq((prev) => prev.map((f, idx) => (idx === i ? { ...f, [field]: value } : f)));
  }
  function addFaq() {
    setFaq((prev) => [...prev, { question: "", answer: "" }]);
  }
  function removeFaq(i: number) {
    setFaq((prev) => prev.filter((_, idx) => idx !== i));
  }

  function updatePackage(
    i: number,
    field: keyof Omit<ListingPackage, "id" | "listing_id">,
    value: string | number | string[]
  ) {
    setPackages((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)));
  }

  function validate(): string | null {
    if (!title.trim()) return t("titleRequired");
    if (!description.trim()) return t("descriptionRequired");
    if (!categoryId) return t("chooseCategory");
    if (images.map((i) => i.trim()).filter(Boolean).length === 0) return t("imageRequired");
    if (allTiers.some((tier) => !packages.some((p) => p.tier === tier)))
      return t("allThreeTiersRequired");
    if (packages.some((p) => !p.name.trim())) return t("everyPackageNeedsName");
    if (packages.some((p) => !p.price || p.price <= 0)) return t("everyPackageNeedsPrice");
    return null;
  }

  async function save(status: "draft" | "published") {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(status === "draft" ? "draft" : "publish");
    setError(null);

    const supabase = createClient();
    const cleanedImages = images.map((i) => i.trim()).filter(Boolean);
    const cleanedTags = tags.split(",").map((t) => t.trim()).filter(Boolean);
    const cleanedFaq = faq.filter((f) => f.question.trim() && f.answer.trim());
    const startingPrice = Math.min(...packages.map((p) => Number(p.price) || 0));

    const payload = {
      seller_id: sellerId,
      title: title.trim(),
      description: description.trim(),
      category_id: categoryId,
      subcategory_id: subcategoryId || null,
      tags: cleanedTags,
      images: cleanedImages,
      starting_price: startingPrice,
      delivery_days: Math.min(...packages.map((p) => Number(p.delivery_days) || 1)),
      revisions: Math.max(...packages.map((p) => Number(p.revisions) || 0)),
      requirements: requirements.trim(),
      faq: cleanedFaq,
      status,
      updated_at: new Date().toISOString(),
    };

    // Older accounts may have no profile row yet; listings need one (seller_id -> profiles.id).
    await supabase.from("profiles").upsert({ id: sellerId }, { onConflict: "id", ignoreDuplicates: true });

    let listingId = listing?.id;

    if (listingId) {
      const { error: updateError } = await supabase.from("listings").update(payload).eq("id", listingId);
      if (updateError) {
        setError(updateError.message);
        setSaving(null);
        return;
      }
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("listings")
        .insert(payload)
        .select()
        .single();
      if (insertError || !inserted) {
        setError(insertError?.message ?? t("couldNotCreateListing"));
        setSaving(null);
        return;
      }
      listingId = inserted.id;
      track("publish_listing", { source: "form" });
    }

    // Replace packages: delete existing, insert current set.
    await supabase.from("listing_packages").delete().eq("listing_id", listingId);
    const { error: pkgError } = await supabase.from("listing_packages").insert(
      packages.map((p) => ({ ...p, listing_id: listingId }))
    );

    setSaving(null);

    if (pkgError) {
      setError(pkgError.message);
      return;
    }

    router.push("/dashboard/listings");
    router.refresh();
  }

  return (
    <div className="space-y-10">
      {fromAssistant && (
        <div className="rounded-2xl border-2 border-volt bg-volt/10 px-5 py-4 text-sm text-fg">
          <p className="font-semibold">
            {locale === "ar" ? "✦ جهّز المساعد هذه الخدمة لك" : "✦ Your assistant filled this in for you"}
          </p>
          <p className="mt-1 text-neutral-700">
            {locale === "ar"
              ? "أضف صورة واحدة على الأقل من أعمالك، راجع النص والأسعار، ثم اضغط نشر."
              : "Add at least one photo of your work, check the text and prices, then press Publish."}
          </p>
        </div>
      )}
      {error && (
        <div className="rounded-sm border border-red-dark/30 bg-red/5 px-4 py-3 text-sm text-red-dark">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-fg">{t("titleLabel")}</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("titlePlaceholder")}
          className="mt-2 w-full rounded-sm border border-line bg-surface px-4 py-3 text-sm text-fg focus:border-cyan-deep focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-fg">{t("category")}</label>
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setSubcategoryId("");
            }}
            className="mt-2 w-full rounded-sm border border-line bg-surface px-4 py-3 text-sm text-fg focus:border-cyan-deep focus:outline-none"
          >
            <option value="">{t("selectCategory")}</option>
            {topLevel.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-fg">{t("subcategory")}</label>
          <select
            value={subcategoryId}
            onChange={(e) => setSubcategoryId(e.target.value)}
            disabled={!categoryId}
            className="mt-2 w-full rounded-sm border border-line bg-surface px-4 py-3 text-sm text-fg focus:border-cyan-deep focus:outline-none disabled:opacity-50"
          >
            <option value="">{t("none")}</option>
            {subcategories.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-fg">{t("description")}</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={6}
          className="mt-2 w-full rounded-sm border border-line bg-surface px-4 py-3 text-sm text-fg focus:border-cyan-deep focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-fg">{t("tags")}</label>
        <input
          type="text"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder={t("tagsPlaceholder")}
          className="mt-2 w-full rounded-sm border border-line bg-surface px-4 py-3 text-sm text-fg focus:border-cyan-deep focus:outline-none"
        />
      </div>

      <div>
        <ListingImagesUpload sellerId={sellerId} images={images} onChange={setImages} />
      </div>

      <div>
        <label className="block text-sm font-semibold text-fg">
          {t("whatYouNeed")}
        </label>
        <textarea
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          rows={3}
          className="mt-2 w-full rounded-sm border border-line bg-surface px-4 py-3 text-sm text-fg focus:border-cyan-deep focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-fg">{t("packages")}</label>
        <p className="mt-1 text-xs text-neutral-600">{t("allThreeTiersHint")}</p>

        <div className="mt-3 space-y-4">
          {packages.map((pkg, i) => (
            <div key={i} className="rounded-sm border border-line bg-surface p-5">
              <p className="text-sm font-bold uppercase tracking-wide text-fg">{pkg.tier}</p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={pkg.name}
                  onChange={(e) => updatePackage(i, "name", e.target.value)}
                  placeholder={t("packageNamePlaceholder")}
                  className="rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
                />
                <input
                  type="number"
                  value={pkg.price ? jodToUsd(pkg.price).toFixed(2) : ""}
                  onChange={(e) => updatePackage(i, "price", usdToJod(Number(e.target.value)))}
                  placeholder={t("pricePlaceholder")}
                  className="rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
                />
                <input
                  type="number"
                  value={pkg.delivery_days || ""}
                  onChange={(e) => updatePackage(i, "delivery_days", Number(e.target.value))}
                  placeholder={t("deliveryDaysPlaceholder")}
                  className="rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
                />
                <input
                  type="number"
                  value={pkg.revisions || ""}
                  onChange={(e) => updatePackage(i, "revisions", Number(e.target.value))}
                  placeholder={t("revisionsPlaceholder")}
                  className="rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
                />
              </div>

              <textarea
                value={pkg.description}
                onChange={(e) => updatePackage(i, "description", e.target.value)}
                placeholder={t("whatsIncludedPlaceholder")}
                rows={2}
                className="mt-3 w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
              />

              <input
                type="text"
                value={pkg.features.join(", ")}
                onChange={(e) =>
                  updatePackage(
                    i,
                    "features",
                    e.target.value.split(",").map((f) => f.trim()).filter(Boolean)
                  )
                }
                placeholder={t("featuresPlaceholder")}
                className="mt-3 w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="block text-sm font-semibold text-fg">{t("faq")}</label>
          <button
            type="button"
            onClick={addFaq}
            className="text-sm font-semibold text-cyan-deep hover:underline"
          >
            {t("addQuestion")}
          </button>
        </div>
        <div className="mt-3 space-y-3">
          {faq.map((item, i) => (
            <div key={i} className="rounded-sm border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  value={item.question}
                  onChange={(e) => updateFaq(i, "question", e.target.value)}
                  placeholder={t("questionPlaceholder")}
                  className="flex-1 rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeFaq(i)}
                  className="ml-2 text-xs font-semibold text-red-dark hover:underline"
                >
                  {t("remove")}
                </button>
              </div>
              <textarea
                value={item.answer}
                onChange={(e) => updateFaq(i, "answer", e.target.value)}
                placeholder={t("answerPlaceholder")}
                rows={2}
                className="mt-2 w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 border-t border-line pt-6">
        <button
          type="button"
          onClick={() => save("draft")}
          disabled={saving !== null}
          className="rounded-sm border border-line px-6 py-3 text-sm font-semibold text-fg transition-colors hover:border-cyan-deep hover:text-cyan-deep disabled:opacity-60"
        >
          {saving === "draft" ? t("savingDraft") : t("saveDraft")}
        </button>
        <button
          type="button"
          onClick={() => save("published")}
          disabled={saving !== null}
          className="rounded-sm bg-red px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-dark disabled:opacity-60"
        >
          {saving === "publish" ? t("publishing") : t("publish")}
        </button>
      </div>
    </div>
  );
}
