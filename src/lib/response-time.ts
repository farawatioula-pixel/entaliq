import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Typical time (median, in hours) a seller takes to reply to a buyer's first
 * message. Needs at least 2 answered conversations; otherwise null.
 */
export async function getSellerResponseHours(sellerId: string): Promise<number | null> {
  try {
    const admin = createAdminClient();
    if (!admin) return null;
    const { data: convs } = await admin
      .from("conversations")
      .select("id, buyer_id")
      .eq("seller_id", sellerId)
      .limit(50);
    if (!convs || convs.length === 0) return null;
    const { data: msgs } = await admin
      .from("messages")
      .select("conversation_id, sender_id, created_at")
      .in("conversation_id", convs.map((c) => c.id))
      .order("created_at", { ascending: true });
    const gaps: number[] = [];
    for (const c of convs) {
      const list = (msgs ?? []).filter((m) => m.conversation_id === c.id);
      const firstBuyer = list.find((m) => m.sender_id === c.buyer_id);
      if (!firstBuyer) continue;
      const reply = list.find((m) => m.sender_id === sellerId && m.created_at > firstBuyer.created_at);
      if (!reply) continue;
      gaps.push((new Date(reply.created_at).getTime() - new Date(firstBuyer.created_at).getTime()) / 36e5);
    }
    if (gaps.length < 2) return null;
    gaps.sort((a, b) => a - b);
    return gaps[Math.floor(gaps.length / 2)];
  } catch {
    return null;
  }
}

export function responseLabel(hours: number, locale: string): string {
  if (locale === "en") {
    if (hours <= 1) return "Usually replies within an hour";
    if (hours <= 24) return `Usually replies within ${Math.ceil(hours)} hours`;
    return `Usually replies within ${Math.ceil(hours / 24)} days`;
  }
  if (hours <= 1) return "يردّ عادةً خلال ساعة";
  if (hours <= 24) {
    const h = Math.ceil(hours);
    return h === 2 ? "يردّ عادةً خلال ساعتين" : h <= 10 ? `يردّ عادةً خلال ${h} ساعات` : `يردّ عادةً خلال ${h} ساعة`;
  }
  const d = Math.ceil(hours / 24);
  return d === 1 ? "يردّ عادةً خلال يوم" : d === 2 ? "يردّ عادةً خلال يومين" : `يردّ عادةً خلال ${d} أيام`;
}
