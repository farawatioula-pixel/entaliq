"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { uploadPhoto } from "@/lib/upload-photo";

export function AvatarUpload({
  userId,
  value,
  onChange,
}: {
  userId: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const t = useTranslations("avatarUpload");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError(t("imageOnly"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(t("sizeLimit"));
      return;
    }

    setUploading(true);
    setError(null);

    try {
      onChange(await uploadPhoto("avatars", userId, file));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setUploading(false);
  }

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-neutral-600">
        {t("profilePhoto")}
      </label>

      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-surface">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-2xl text-neutral-300">?</span>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="rounded-sm border border-line px-4 py-2 text-sm font-semibold text-fg transition-colors hover:border-cyan hover:text-cyan-deep disabled:opacity-60"
          >
            {uploading ? t("uploading") : value ? t("changePhoto") : t("uploadPhoto")}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="hidden"
          />
          {error && <p className="mt-1.5 text-xs text-red-dark">{error}</p>}
        </div>
      </div>
    </div>
  );
}
