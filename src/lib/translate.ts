import { unstable_cache } from "next/cache";

/**
 * Automatic translation of sellers' service text, so Arabic visitors read
 * Arabic and English visitors read English. Translations are made once by
 * Claude and cached (keyed by the text itself), so a service is translated
 * again only when its seller edits it. If anything fails, the original text
 * is shown: translation can never break a page.
 */

type Locale = "ar" | "en";
const MODEL = process.env.ANTHROPIC_TRANSLATE_MODEL || "claude-haiku-5-5";

function arabicShare(text: string): number {
  const letters = text.match(/[A-Za-z؀-ۿ]/g) ?? [];
  if (letters.length === 0) return 0.5;
  const arabic = letters.filter((c) => c >= "؀").length;
  return arabic / letters.length;
}

/** True when the text is mostly in the other language. */
export function needsTranslation(text: string | null | undefined, locale: Locale): boolean {
  if (!text || !text.trim()) return false;
  const share = arabicShare(text);
  return locale === "ar" ? share < 0.3 : share > 0.7;
}

async function callClaude(payload: Record<string, unknown>, locale: Locale): Promise<Record<string, unknown> | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const target = locale === "ar" ? "Modern Standard Arabic as used in Jordan" : "English";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4000,
        system:
          `You translate freelance service listings into ${target}. ` +
          "Keep the meaning, tone and any numbers, prices, brand and tool names (Photoshop, Canva, Excel...). " +
          "Write naturally, as a native marketplace copywriter would, not word for word. " +
          "Text already in the target language stays as it is. " +
          "Reply with only a JSON object with exactly the same keys and structure as the input, values translated.",
        messages: [{ role: "user", content: JSON.stringify(payload) }],
      }),
    });
    if (!res.ok) {
      console.warn("[mountaliq:translate]", res.status, await res.text().catch(() => ""));
      return null;
    }
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((c) => c.type === "text")?.text ?? "";
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    return JSON.parse(json) as Record<string, unknown>;
  } catch (err) {
    console.warn("[mountaliq:translate] failed:", err instanceof Error ? err.message : err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Cached by arguments (the text and the language), kept for 30 days.
const cachedTranslate = unstable_cache(
  async (payloadJson: string, locale: Locale) => {
    const out = await callClaude(JSON.parse(payloadJson), locale);
    if (!out) throw new Error("no translation"); // don't cache failures
    return JSON.stringify(out);
  },
  ["mountaliq-translate-v1"],
  { revalidate: 60 * 60 * 24 * 30 }
);

async function translateObject<T extends Record<string, unknown>>(payload: T, locale: Locale): Promise<T | null> {
  try {
    const out = JSON.parse(await cachedTranslate(JSON.stringify(payload), locale)) as T;
    return out;
  } catch {
    return null;
  }
}

/** Translate a batch of service titles (for cards). Returns a map original -> translated. */
export async function translateTitles(titles: string[], locale: Locale): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const todo = [...new Set(titles.filter((t) => needsTranslation(t, locale)))];
  await Promise.all(
    todo.map(async (title) => {
      const out = await translateObject({ title }, locale);
      if (out?.title && typeof out.title === "string") result.set(title, out.title);
    })
  );
  return result;
}

type Faq = { question: string; answer: string };
type Pkg = { id: string; name: string; description: string; features: string[] };

export type TranslatedListing = {
  title: string;
  description: string;
  faq: Faq[];
  packages: Pkg[];
  translated: boolean;
};

/** Translate the whole service page text when it's in the other language. */
export async function translateListing(
  input: { title: string; description: string; faq: Faq[]; packages: Pkg[] },
  locale: Locale
): Promise<TranslatedListing> {
  const sample = `${input.title} ${input.description}`;
  if (!needsTranslation(sample, locale)) return { ...input, translated: false };

  const payload = {
    title: input.title,
    description: input.description,
    faq: input.faq.map((f) => ({ question: f.question, answer: f.answer })),
    packages: input.packages.map((p) => ({ name: p.name ?? "", description: p.description ?? "", features: p.features ?? [] })),
  };
  const out = await translateObject(payload, locale);
  if (!out) return { ...input, translated: false };

  const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);
  return {
    title: str(out.title, input.title),
    description: str(out.description, input.description),
    faq: input.faq.map((f, i) => ({
      question: str(out.faq?.[i]?.question, f.question),
      answer: str(out.faq?.[i]?.answer, f.answer),
    })),
    packages: input.packages.map((p, i) => ({
      ...p,
      name: str(out.packages?.[i]?.name, p.name),
      description: str(out.packages?.[i]?.description, p.description),
      features: Array.isArray(out.packages?.[i]?.features) && out.packages[i].features.length === (p.features ?? []).length
        ? (out.packages[i].features as string[])
        : p.features,
    })),
    translated: true,
  };
}
