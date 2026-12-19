"use client";

import { useState } from "react";

type Step = { done?: boolean; copied?: number; remaining?: number; total?: number; updatedRows?: number; failures?: string[]; error?: string };

export default function MovePhotosPage() {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);

  async function run() {
    setBusy(true);
    setLog([]);
    for (let round = 1; round <= 20; round++) {
      const res = await fetch("/api/admin/move-photos", { method: "POST" });
      const data = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as Step;
      if (!res.ok || data.error) {
        setLog((l) => [...l, `Error: ${data.error ?? res.status}`]);
        break;
      }
      setLog((l) => [
        ...l,
        data.done
          ? `Done. ${data.total} photos are on Vercel Blob; ${data.updatedRows} records now point to them.${data.failures?.length ? ` Could not copy: ${data.failures.join(", ")}` : ""}`
          : `Copied ${data.copied} photos, ${data.remaining} to go…`,
      ]);
      if (data.done) {
        setFinished(true);
        break;
      }
    }
    setBusy(false);
  }

  return (
    <main className="border-t-4 border-cyan bg-paper px-5 py-16 sm:px-8">
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-3xl font-bold">نقل الصور إلى Vercel Blob</h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
          ينقل صور الملفات الشخصية وصور الخدمات وبطاقات القمة من Supabase إلى Vercel Blob، ثم يحدّث الروابط. آمن للتشغيل أكثر من مرة.
          <br />
          Moves profile photos, service photos and summit cards from Supabase to Vercel Blob, then updates the links. Safe to run more than once.
        </p>
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="mt-6 rounded-sm bg-red px-6 py-3 text-sm font-semibold text-white hover:bg-red-dark disabled:opacity-60"
        >
          {busy ? "جارٍ النقل… / Moving…" : finished ? "تم / Done" : "ابدأ النقل / Start"}
        </button>
        <ul className="mt-6 space-y-2 text-sm">
          {log.map((line, i) => (
            <li key={i} className="rounded-sm border border-line bg-surface px-3 py-2">{line}</li>
          ))}
        </ul>
      </div>
    </main>
  );
}
