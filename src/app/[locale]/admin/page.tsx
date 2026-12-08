import { notFound } from "next/navigation";
import { Link, redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/currency";

export const revalidate = 0;

type Conv = {
  conversation_id: string;
  created_at: string;
  listing_title: string | null;
  buyer_name: string | null;
  seller_name: string | null;
  messages_total: number;
  buyer_messages: number;
  seller_messages: number;
  unread_by_seller: number;
  unread_by_buyer: number;
  last_message_at: string | null;
};

type NewUser = {
  user_id: string;
  name: string | null;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  published_services: number;
};

const L = {
  ar: {
    eyebrow: "لوحة الإدارة",
    title: "نظرة عامة على النشاط",
    orders: "الطلبات",
    realOrders: "طلبات حقيقية",
    testOrders: "طلبات تجريبية",
    awaitingPayment: "بانتظار الدفع",
    conversations: "المحادثات",
    noReply: "بدون رد من البائع",
    newUsers: "مستخدمون جدد (آخر 60 يوماً)",
    date: "التاريخ",
    service: "الخدمة",
    buyer: "المشتري",
    seller: "البائع",
    amount: "المبلغ",
    status: "الحالة",
    payment: "الدفع",
    test: "تجريبي",
    real: "حقيقي",
    messages: "الرسائل",
    lastMessage: "آخر رسالة",
    sellerReplied: "ردّ البائع؟",
    yes: "نعم",
    no: "لا",
    unread: "غير مقروءة",
    name: "الاسم",
    email: "البريد",
    joined: "انضم",
    lastLogin: "آخر دخول",
    services: "خدمات منشورة",
    none: "لا شيء بعد.",
    paymentsLink: "تأكيد المدفوعات",
    registrationsLink: "تسجيلات القمة",
    testNote: "الطلبات التي أنشأها حساب إدارة (مثل Mountaliq Orders) تُعلَّم كتجريبية.",
    msgNote: "لا تظهر نصوص الرسائل هنا، فقط من راسل من ومتى، وهل ردّ البائع.",
    setupNeeded: "لم يكتمل إعداد قاعدة البيانات لهذه الصفحة بعد. شغّل ملف supabase/schema_admin_overview.sql في Supabase.",
  },
  en: {
    eyebrow: "Admin",
    title: "Activity overview",
    orders: "Orders",
    realOrders: "Real orders",
    testOrders: "Test orders",
    awaitingPayment: "Awaiting payment",
    conversations: "Conversations",
    noReply: "No seller reply",
    newUsers: "New users (last 60 days)",
    date: "Date",
    service: "Service",
    buyer: "Buyer",
    seller: "Seller",
    amount: "Amount",
    status: "Status",
    payment: "Payment",
    test: "Test",
    real: "Real",
    messages: "Messages",
    lastMessage: "Last message",
    sellerReplied: "Seller replied?",
    yes: "Yes",
    no: "No",
    unread: "unread",
    name: "Name",
    email: "Email",
    joined: "Joined",
    lastLogin: "Last sign-in",
    services: "Published services",
    none: "Nothing yet.",
    paymentsLink: "Confirm payments",
    registrationsLink: "Summit registrations",
    testNote: "Orders placed by an admin account (such as Mountaliq Orders) are marked as tests.",
    msgNote: "Message text is not shown here, only who wrote to whom, when, and whether the seller replied.",
    setupNeeded: "The database setup for this page is not finished. Run supabase/schema_admin_overview.sql in Supabase.",
  },
};

function fmtDate(d: string | null, locale: string) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString(locale === "ar" ? "ar-JO" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminOverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = L[locale === "en" ? "en" : "ar"];
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect({ href: "/login?next=/admin", locale });
    return;
  }
  const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!me?.is_admin) notFound();

  const [{ data: admins }, { data: ordersData }, convRes, usersRes] = await Promise.all([
    supabase.from("profiles").select("id").eq("is_admin", true),
    supabase
      .from("orders")
      .select(
        "id, created_at, price, total_amount, status, payment_status, buyer_id, listing:listings(title), buyer:profiles!orders_buyer_id_fkey(name), seller:profiles!orders_seller_id_fkey(name)"
      )
      .order("created_at", { ascending: false }),
    supabase.rpc("admin_conversation_activity"),
    supabase.rpc("admin_recent_users", { days: 60 }),
  ]);

  const adminIds = new Set((admins ?? []).map((a) => a.id as string));
  const orders = (ordersData ?? []).map((o) => {
    const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
    return {
      ...o,
      listing: one(o.listing as { title: string } | { title: string }[] | null),
      buyer: one(o.buyer as { name: string } | { name: string }[] | null),
      seller: one(o.seller as { name: string } | { name: string }[] | null),
      isTest: adminIds.has(o.buyer_id as string),
    };
  });
  const convs = (convRes.data ?? []) as Conv[];
  const newUsers = (usersRes.data ?? []) as NewUser[];
  const setupMissing = Boolean(convRes.error || usersRes.error);

  const realOrders = orders.filter((o) => !o.isTest);
  const awaiting = realOrders.filter((o) => o.payment_status !== "confirmed" && o.status === "pending").length;
  const noReply = convs.filter((c) => Number(c.buyer_messages) > 0 && Number(c.seller_messages) === 0).length;

  const stats = [
    { label: t.realOrders, value: realOrders.length },
    { label: t.testOrders, value: orders.length - realOrders.length },
    { label: t.awaitingPayment, value: awaiting },
    { label: t.conversations, value: convs.length },
    { label: t.noReply, value: noReply },
    { label: t.newUsers, value: newUsers.length },
  ];

  const th = "px-3 py-2 text-start text-xs font-semibold uppercase tracking-wide text-neutral-500";
  const td = "px-3 py-2 text-sm text-fg align-top";

  return (
    <main className="border-t-4 border-cyan bg-paper px-5 py-12 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-deep">{t.eyebrow}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h1>
          <div className="flex gap-2 text-sm">
            <Link href="/admin/payments" className="rounded-sm border border-line bg-surface px-3 py-2 font-semibold hover:border-cyan-deep">
              {t.paymentsLink}
            </Link>
            <Link href="/admin/registrations" className="rounded-sm border border-line bg-surface px-3 py-2 font-semibold hover:border-cyan-deep">
              {t.registrationsLink}
            </Link>
          </div>
        </div>

        {setupMissing && (
          <p className="mt-6 rounded-sm border border-red/40 bg-red/10 p-4 text-sm">{t.setupNeeded}</p>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map((s) => (
            <div key={s.label} className="rounded-sm border border-line bg-surface p-4">
              <p className="font-display text-3xl font-bold text-fg">{s.value}</p>
              <p className="mt-1 text-xs leading-snug text-neutral-600">{s.label}</p>
            </div>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">{t.orders}</h2>
          <p className="mt-1 text-xs text-neutral-500">{t.testNote}</p>
          <div className="mt-4 overflow-x-auto rounded-sm border border-line bg-surface">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-line bg-paper">
                <tr>
                  <th className={th}>{t.date}</th>
                  <th className={th}>{t.service}</th>
                  <th className={th}>{t.buyer}</th>
                  <th className={th}>{t.seller}</th>
                  <th className={th}>{t.amount}</th>
                  <th className={th}>{t.status}</th>
                  <th className={th}>{t.payment}</th>
                  <th className={th}></th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 && (
                  <tr>
                    <td className={td} colSpan={8}>{t.none}</td>
                  </tr>
                )}
                {orders.map((o) => (
                  <tr key={o.id as string} className={`border-b border-line last:border-0 ${o.isTest ? "opacity-60" : ""}`}>
                    <td className={td}>{fmtDate(o.created_at as string, locale)}</td>
                    <td className={td}>
                      <Link href={`/orders/${o.id}`} className="hover:text-cyan-deep hover:underline">
                        {o.listing?.title ?? "-"}
                      </Link>
                    </td>
                    <td className={td}>{o.buyer?.name || "-"}</td>
                    <td className={td}>{o.seller?.name || "-"}</td>
                    <td className={td}>{formatPrice(Number(o.total_amount || o.price), "JOD", locale)}</td>
                    <td className={td}>{o.status as string}</td>
                    <td className={td}>{(o.payment_status as string) ?? "-"}</td>
                    <td className={td}>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          o.isTest ? "bg-neutral-200 text-neutral-600" : "bg-cyan/15 text-cyan-deep"
                        }`}
                      >
                        {o.isTest ? t.test : t.real}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">{t.conversations}</h2>
          <p className="mt-1 text-xs text-neutral-500">{t.msgNote}</p>
          <div className="mt-4 overflow-x-auto rounded-sm border border-line bg-surface">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-line bg-paper">
                <tr>
                  <th className={th}>{t.lastMessage}</th>
                  <th className={th}>{t.service}</th>
                  <th className={th}>{t.buyer}</th>
                  <th className={th}>{t.seller}</th>
                  <th className={th}>{t.messages}</th>
                  <th className={th}>{t.sellerReplied}</th>
                </tr>
              </thead>
              <tbody>
                {convs.length === 0 && (
                  <tr>
                    <td className={td} colSpan={6}>{t.none}</td>
                  </tr>
                )}
                {convs.map((c) => {
                  const replied = Number(c.seller_messages) > 0;
                  return (
                    <tr key={c.conversation_id} className="border-b border-line last:border-0">
                      <td className={td}>{fmtDate(c.last_message_at ?? c.created_at, locale)}</td>
                      <td className={td}>{c.listing_title ?? "-"}</td>
                      <td className={td}>{c.buyer_name || "-"}</td>
                      <td className={td}>{c.seller_name || "-"}</td>
                      <td className={td}>
                        {Number(c.messages_total)}
                        {Number(c.unread_by_seller) > 0 && (
                          <span className="ms-2 text-xs text-red-dark">
                            ({Number(c.unread_by_seller)} {t.unread})
                          </span>
                        )}
                      </td>
                      <td className={td}>
                        <span className={replied ? "text-cyan-deep" : "font-semibold text-red-dark"}>
                          {replied ? t.yes : t.no}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">{t.newUsers}</h2>
          <div className="mt-4 overflow-x-auto rounded-sm border border-line bg-surface">
            <table className="w-full min-w-[700px]">
              <thead className="border-b border-line bg-paper">
                <tr>
                  <th className={th}>{t.joined}</th>
                  <th className={th}>{t.name}</th>
                  <th className={th}>{t.email}</th>
                  <th className={th}>{t.lastLogin}</th>
                  <th className={th}>{t.services}</th>
                </tr>
              </thead>
              <tbody>
                {newUsers.length === 0 && (
                  <tr>
                    <td className={td} colSpan={5}>{t.none}</td>
                  </tr>
                )}
                {newUsers.map((u) => (
                  <tr key={u.user_id} className="border-b border-line last:border-0">
                    <td className={td}>{fmtDate(u.created_at, locale)}</td>
                    <td className={td}>{u.name || "-"}</td>
                    <td className={td}>{u.email}</td>
                    <td className={td}>{fmtDate(u.last_sign_in_at, locale)}</td>
                    <td className={td}>{Number(u.published_services)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
