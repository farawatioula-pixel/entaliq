import { sendMail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/summit";

/**
 * Email notifications for the marketplace. Every email is bilingual (Arabic
 * first, then English) because we don't store each person's language.
 * All functions are best effort: they never throw, so a mail problem can
 * never break an order, a message or a payment.
 */

type Copy = { subject: string; heading: string; body: string; cta: string };
type Bilingual = { ar: Copy; en: Copy };

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function render(copy: Bilingual, path: string) {
  const link = `${siteUrl().replace(/\/$/, "")}/ar${path}`;
  const linkEn = `${siteUrl().replace(/\/$/, "")}/en${path}`;
  const block = (c: Copy, href: string, dir: "rtl" | "ltr") => `
    <div dir="${dir}" style="text-align:${dir === "rtl" ? "right" : "left"};margin:0 0 28px">
      <h2 style="margin:0 0 10px;font-size:20px;color:#05070D">${esc(c.heading)}</h2>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#333">${c.body}</p>
      <a href="${href}" style="display:inline-block;background:#FF3D9A;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:4px">${esc(c.cta)}</a>
    </div>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f5f6f8;font-family:Tahoma,Arial,sans-serif">
    <div style="max-width:560px;margin:0 auto;padding:28px 20px">
      <div style="background:#05070D;color:#fff;padding:16px 22px;border-radius:6px 6px 0 0;font-weight:bold;font-size:18px">منطلق · Mountaliq</div>
      <div style="background:#fff;padding:26px 22px;border-radius:0 0 6px 6px">
        ${block(copy.ar, link, "rtl")}
        <hr style="border:none;border-top:1px solid #eee;margin:0 0 24px">
        ${block(copy.en, linkEn, "ltr")}
      </div>
      <p style="text-align:center;color:#999;font-size:12px;margin-top:16px">mountaliq.com</p>
    </div></body></html>`;
  const strip = (s: string) => s.replace(/<[^>]+>/g, "");
  const text = `${copy.ar.heading}\n${strip(copy.ar.body)}\n${link}\n\n${copy.en.heading}\n${strip(copy.en.body)}\n${linkEn}`;
  return { html, text, subject: `${copy.ar.subject} | ${copy.en.subject}` };
}

async function emailUser(userId: string, copy: Bilingual, path: string) {
  try {
    const admin = createAdminClient();
    if (!admin) {
      console.warn("[mountaliq:notify] SUPABASE_SERVICE_ROLE_KEY not set; skipping notification.");
      return;
    }
    const { data } = await admin.auth.admin.getUserById(userId);
    const to = data.user?.email;
    if (!to) return;
    const { html, text, subject } = render(copy, path);
    const res = await sendMail({ to, subject, html, text });
    if (!res.sent) console.warn("[mountaliq:notify] not sent:", res.error);
  } catch (err) {
    console.error("[mountaliq:notify] failed:", err instanceof Error ? err.message : err);
  }
}

async function adminIds(): Promise<string[]> {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin.from("profiles").select("id").eq("is_admin", true);
  return (data ?? []).map((r) => r.id as string);
}

const q = (s: string | null | undefined) => `<strong>${esc(s || "")}</strong>`;

export async function notifyNewMessage(opts: {
  recipientId: string;
  senderName: string;
  listingTitle?: string | null;
  conversationId: string;
  preview: string;
}) {
  const about = opts.listingTitle ? ` (${esc(opts.listingTitle)})` : "";
  const preview = esc(opts.preview.slice(0, 220));
  await emailUser(
    opts.recipientId,
    {
      ar: {
        subject: `رسالة جديدة من ${opts.senderName}`,
        heading: "لديك رسالة جديدة",
        body: `أرسل لك ${q(opts.senderName)} رسالة${about}:<br><em>«${preview}»</em>`,
        cta: "اقرأ الرسالة وردّ",
      },
      en: {
        subject: `New message from ${opts.senderName}`,
        heading: "You have a new message",
        body: `${q(opts.senderName)} sent you a message${about}:<br><em>"${preview}"</em>`,
        cta: "Read and reply",
      },
    },
    `/messages/${opts.conversationId}`
  );
}

export async function notifyNewOrder(opts: { sellerId: string; buyerName: string; listingTitle: string; orderId: string; amount: string }) {
  await emailUser(
    opts.sellerId,
    {
      ar: {
        subject: `طلب جديد: ${opts.listingTitle}`,
        heading: "وصلك طلب جديد",
        body: `طلب ${q(opts.buyerName)} خدمتك ${q(opts.listingTitle)} بقيمة ${q(opts.amount)}. سيدفع المشتري عبر كليك، وسنخبرك حين يتأكد الدفع. يمكنك التواصل معه الآن.`,
        cta: "افتح الطلب",
      },
      en: {
        subject: `New order: ${opts.listingTitle}`,
        heading: "You have a new order",
        body: `${q(opts.buyerName)} ordered ${q(opts.listingTitle)} for ${q(opts.amount)}. The buyer pays by CliQ and we'll tell you once payment is confirmed. You can message them now.`,
        cta: "Open the order",
      },
    },
    `/orders/${opts.orderId}`
  );
}

export async function notifyPaymentSubmitted(opts: { orderId: string; buyerName: string; listingTitle: string; amount: string }) {
  for (const id of await adminIds()) {
    await emailUser(
      id,
      {
        ar: {
          subject: `إيصال دفع بانتظار التأكيد`,
          heading: "إيصال دفع جديد",
          body: `رفع ${q(opts.buyerName)} إيصال دفع ${q(opts.amount)} لطلب ${q(opts.listingTitle)}. تحقّق من وصول المبلغ إلى حساب كليك ثم أكّد الدفع.`,
          cta: "تأكيد المدفوعات",
        },
        en: {
          subject: `Payment receipt awaiting confirmation`,
          heading: "New payment receipt",
          body: `${q(opts.buyerName)} uploaded a receipt for ${q(opts.amount)} for ${q(opts.listingTitle)}. Check the money reached the CliQ account, then confirm the payment.`,
          cta: "Confirm payments",
        },
      },
      `/admin/payments`
    );
  }
}

export async function notifyPaymentConfirmed(opts: { sellerId: string; buyerId: string; orderId: string; listingTitle: string }) {
  await emailUser(
    opts.sellerId,
    {
      ar: {
        subject: `تم تأكيد الدفع: ابدأ العمل`,
        heading: "تم تأكيد الدفع",
        body: `تأكّد دفع طلب ${q(opts.listingTitle)}. يمكنك البدء بالعمل الآن.`,
        cta: "افتح الطلب",
      },
      en: {
        subject: `Payment confirmed: you can start`,
        heading: "Payment confirmed",
        body: `Payment for ${q(opts.listingTitle)} is confirmed. You can start the work now.`,
        cta: "Open the order",
      },
    },
    `/orders/${opts.orderId}`
  );
  await emailUser(
    opts.buyerId,
    {
      ar: {
        subject: `استلمنا دفعتك`,
        heading: "استلمنا دفعتك",
        body: `تأكّد دفعك لطلب ${q(opts.listingTitle)}، وأُبلغ البائع ليبدأ العمل. المبلغ محفوظ لدى منطلق حتى تستلم العمل.`,
        cta: "تابع طلبك",
      },
      en: {
        subject: `We received your payment`,
        heading: "We received your payment",
        body: `Your payment for ${q(opts.listingTitle)} is confirmed and the seller has been told to start. Mountaliq holds the money until you receive the work.`,
        cta: "Track your order",
      },
    },
    `/orders/${opts.orderId}`
  );
}

export async function notifyOrderStatus(opts: {
  status: string;
  orderId: string;
  listingTitle: string;
  buyerId: string;
  sellerId: string;
  buyerName: string;
  sellerName: string;
}) {
  const t = opts.listingTitle;
  const path = `/orders/${opts.orderId}`;
  switch (opts.status) {
    case "in_progress":
      return emailUser(opts.buyerId, {
        ar: { subject: `بدأ العمل على طلبك`, heading: "بدأ العمل على طلبك", body: `بدأ ${q(opts.sellerName)} العمل على ${q(t)}.`, cta: "تابع طلبك" },
        en: { subject: `Work has started`, heading: "Work has started on your order", body: `${q(opts.sellerName)} has started on ${q(t)}.`, cta: "Track your order" },
      }, path);
    case "delivered":
      return emailUser(opts.buyerId, {
        ar: {
          subject: `تم تسليم طلبك: قيّم التجربة`,
          heading: "تم تسليم طلبك",
          body: `سلّم ${q(opts.sellerName)} طلب ${q(t)}. راجع العمل، ثم اطلب تعديلاً أو أكّد الاستلام. وإن أعجبك، قيّم البائع: تقييمك يساعد الآخرين على الاختيار.`,
          cta: "راجع العمل وقيّمه",
        },
        en: {
          subject: `Your order was delivered: please rate it`,
          heading: "Your order was delivered",
          body: `${q(opts.sellerName)} delivered ${q(t)}. Review the work, then ask for a revision or accept it. If you're happy, leave a rating: it helps other buyers choose.`,
          cta: "Review and rate",
        },
      }, path);
    case "revision_requested":
      return emailUser(opts.sellerId, {
        ar: { subject: `طلب تعديل`, heading: "طلب المشتري تعديلاً", body: `طلب ${q(opts.buyerName)} تعديلاً على ${q(t)}.`, cta: "افتح الطلب" },
        en: { subject: `Revision requested`, heading: "The buyer asked for a revision", body: `${q(opts.buyerName)} asked for a revision on ${q(t)}.`, cta: "Open the order" },
      }, path);
    case "completed":
      return emailUser(opts.sellerId, {
        ar: { subject: `اكتمل الطلب`, heading: "اكتمل طلبك", body: `أكّد ${q(opts.buyerName)} استلام ${q(t)}. أحسنت!`, cta: "افتح الطلب" },
        en: { subject: `Order completed`, heading: "Order completed", body: `${q(opts.buyerName)} accepted ${q(t)}. Well done!`, cta: "Open the order" },
      }, path);
    case "cancelled":
      await emailUser(opts.buyerId, {
        ar: { subject: `أُلغي الطلب`, heading: "أُلغي الطلب", body: `أُلغي طلب ${q(t)}.`, cta: "افتح الطلب" },
        en: { subject: `Order cancelled`, heading: "Order cancelled", body: `The order for ${q(t)} was cancelled.`, cta: "Open the order" },
      }, path);
      return emailUser(opts.sellerId, {
        ar: { subject: `أُلغي الطلب`, heading: "أُلغي الطلب", body: `أُلغي طلب ${q(t)}.`, cta: "افتح الطلب" },
        en: { subject: `Order cancelled`, heading: "Order cancelled", body: `The order for ${q(t)} was cancelled.`, cta: "Open the order" },
      }, path);
  }
}

export async function notifyOffer(opts: { buyerId: string; sellerName: string; title: string; price: string; conversationId: string }) {
  await emailUser(
    opts.buyerId,
    {
      ar: {
        subject: `عرض جديد من ${opts.sellerName}`,
        heading: "وصلك عرض سعر",
        body: `أرسل لك ${q(opts.sellerName)} عرضاً: ${q(opts.title)} بقيمة ${q(opts.price)}. يمكنك قبوله أو رفضه من المحادثة.`,
        cta: "شاهد العرض",
      },
      en: {
        subject: `New offer from ${opts.sellerName}`,
        heading: "You received an offer",
        body: `${q(opts.sellerName)} sent you an offer: ${q(opts.title)} for ${q(opts.price)}. Accept or decline it in the conversation.`,
        cta: "View the offer",
      },
    },
    `/messages/${opts.conversationId}`
  );
}
