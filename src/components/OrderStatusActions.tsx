"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import type { OrderStatus, PaymentStatus } from "@/lib/marketplace-types";

export function OrderStatusActions({
  orderId,
  status,
  paymentStatus,
  isSeller,
  isBuyer,
  hasReview,
}: {
  orderId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  isSeller: boolean;
  isBuyer: boolean;
  hasReview: boolean;
}) {
  const t = useTranslations("orderActions");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  async function updateStatus(newStatus: OrderStatus) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("orders")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", orderId);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    // Right after the buyer accepts the work, ask for a review while it's fresh.
    if (newStatus === "completed" && isBuyer && !hasReview) setShowReview(true);
    fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "order_status", id: orderId }) }).catch(() => {});
    router.refresh();
  }

  async function submitReview() {
    setBusy(true);
    setError(null);
    const supabase = createClient();

    const { data: order } = await supabase
      .from("orders")
      .select("listing_id, buyer_id, seller_id")
      .eq("id", orderId)
      .single();

    if (!order) {
      setBusy(false);
      setError(t("orderNotFound"));
      return;
    }

    const { error: reviewError } = await supabase.from("reviews").insert({
      order_id: orderId,
      listing_id: order.listing_id,
      buyer_id: order.buyer_id,
      seller_id: order.seller_id,
      rating,
      comment: comment.trim(),
    });

    setBusy(false);
    if (reviewError) {
      setError(reviewError.message);
      return;
    }
    setShowReview(false);
    router.refresh();
  }

  const actions: { label: string; next: OrderStatus; primary?: boolean }[] = [];

  const paymentConfirmed = paymentStatus === "confirmed";

  if (isSeller) {
    if (status === "pending" && paymentConfirmed)
      actions.push({ label: t("acceptOrder"), next: "accepted", primary: true });
    if (status === "accepted") actions.push({ label: t("startWork"), next: "in_progress", primary: true });
    if (status === "in_progress" || status === "revision_requested")
      actions.push({ label: t("markDelivered"), next: "delivered", primary: true });
    if (["pending", "accepted"].includes(status))
      actions.push({ label: t("cancelOrder"), next: "cancelled" });
  }

  if (isBuyer) {
    if (status === "delivered") {
      actions.push({ label: t("acceptDelivery"), next: "completed", primary: true });
      actions.push({ label: t("requestRevision"), next: "revision_requested" });
    }
  }

  return (
    <div className="mt-6">
      {error && (
        <div className="mb-4 rounded-sm border border-red-dark/30 bg-red/5 px-4 py-3 text-sm text-red-dark">
          {error}
        </div>
      )}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <button
              key={a.next}
              type="button"
              disabled={busy}
              onClick={() => updateStatus(a.next)}
              className={`rounded-sm px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                a.primary
                  ? "bg-red text-white hover:bg-red-dark"
                  : "border border-line text-neutral-600 hover:border-red-dark hover:text-red-dark"
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}

      {isBuyer && status === "completed" && !hasReview && !showReview && (
        <div className="mt-4 rounded-sm border border-cyan/40 bg-cyan/10 p-5">
          <p className="text-sm font-semibold text-fg">{t("reviewPromptTitle")}</p>
          <p className="mt-1 text-sm text-neutral-600">{t("reviewPromptBody")}</p>
          <button
            type="button"
            onClick={() => setShowReview(true)}
            className="mt-3 rounded-sm bg-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-dark"
          >
            {t("leaveReview")}
          </button>
        </div>
      )}

      {showReview && (
        <div className="mt-4 rounded-sm border border-line bg-surface p-5">
          <label className="block text-sm font-semibold text-fg">{t("rating")}</label>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`text-2xl ${n <= rating ? "text-red" : "text-line"}`}
              >
                ★
              </button>
            ))}
          </div>
          <label className="mt-4 block text-sm font-semibold text-fg">{t("comment")}</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="mt-2 w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-cyan-deep focus:outline-none"
          />
          <button
            type="button"
            disabled={busy}
            onClick={submitReview}
            className="mt-3 rounded-sm bg-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-dark disabled:opacity-60"
          >
            {busy ? t("submitting") : t("submitReview")}
          </button>
        </div>
      )}
    </div>
  );
}
