import { NextRequest, NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  notifyNewMessage,
  notifyOrderStatus,
  notifyPaymentConfirmed,
  notifyPaymentSubmitted,
} from "@/lib/notify";

/**
 * Called by the browser right after it saves something the other person should
 * hear about. Everything is re-read with the caller's own session, so a user can
 * only trigger emails about conversations and orders they are part of.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  let body: { event?: string; id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const { event, id } = body;
  if (!event || !id) return NextResponse.json({ ok: false }, { status: 400 });

  if (event === "message") {
    const { data: msg } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, content, created_at")
      .eq("id", id)
      .single();
    if (!msg || msg.sender_id !== user.id) return NextResponse.json({ ok: false }, { status: 404 });

    const { data: conv } = await supabase
      .from("conversations")
      .select("id, buyer_id, seller_id, listing_id")
      .eq("id", msg.conversation_id)
      .single();
    if (!conv) return NextResponse.json({ ok: false }, { status: 404 });
    const recipientId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;

    // One email per burst: skip if the recipient already has an earlier unread
    // message from this sender in this conversation (they were emailed then).
    const { count } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conv.id)
      .eq("sender_id", user.id)
      .is("read_at", null)
      .lt("created_at", msg.created_at);
    if ((count ?? 0) > 0) return NextResponse.json({ ok: true, skipped: "already-notified" });

    const [{ data: me }, { data: l }] = await Promise.all([
      supabase.from("profiles").select("name").eq("id", user.id).single(),
      conv.listing_id
        ? supabase.from("listings").select("title").eq("id", conv.listing_id).single()
        : Promise.resolve({ data: null }),
    ]);
    after(async () => {
      await notifyNewMessage({
        recipientId,
        senderName: me?.name || "مستخدم في منطلق",
        listingTitle: (l as { title?: string } | null)?.title ?? null,
        conversationId: conv.id,
        preview: msg.content ?? "",
      });
    });
    return NextResponse.json({ ok: true });
  }

  // Order events
  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, status, payment_status, total_amount, buyer_id, seller_id, listing:listings(title), buyer:profiles!orders_buyer_id_fkey(name), seller:profiles!orders_seller_id_fkey(name)"
    )
    .eq("id", id)
    .single();
  if (!order) return NextResponse.json({ ok: false }, { status: 404 });

  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  const listingTitle = one(order.listing as { title: string } | { title: string }[] | null)?.title ?? "";
  const buyerName = one(order.buyer as { name: string } | { name: string }[] | null)?.name || "المشتري";
  const sellerName = one(order.seller as { name: string } | { name: string }[] | null)?.name || "البائع";

  if (event === "order_status") {
    if (user.id !== order.buyer_id && user.id !== order.seller_id) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }
    after(() =>
      notifyOrderStatus({
        status: order.status as string,
        orderId: order.id as string,
        listingTitle,
        buyerId: order.buyer_id as string,
        sellerId: order.seller_id as string,
        buyerName,
        sellerName,
      })
    );
    return NextResponse.json({ ok: true });
  }

  if (event === "payment_submitted") {
    if (user.id !== order.buyer_id || order.payment_status !== "submitted") {
      return NextResponse.json({ ok: false }, { status: 403 });
    }
    after(() =>
      notifyPaymentSubmitted({
        orderId: order.id as string,
        buyerName,
        listingTitle,
        amount: `${Number(order.total_amount)} JOD`,
      })
    );
    return NextResponse.json({ ok: true });
  }

  if (event === "payment_confirmed") {
    const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
    if (!me?.is_admin || order.payment_status !== "confirmed") {
      return NextResponse.json({ ok: false }, { status: 403 });
    }
    after(() =>
      notifyPaymentConfirmed({
        sellerId: order.seller_id as string,
        buyerId: order.buyer_id as string,
        orderId: order.id as string,
        listingTitle,
      })
    );
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false }, { status: 400 });
}
