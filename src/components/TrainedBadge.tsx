import { useLocale } from "next-intl";

/** "Trained by Mountaliq" mark shown next to every seller. */
export function TrainedBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const locale = useLocale();
  const label = locale === "ar" ? "مدرَّب في منطلق" : "Trained by Mountaliq";
  const cls =
    size === "md"
      ? "gap-1.5 px-2.5 py-1 text-xs"
      : "gap-1 px-2 py-0.5 text-[10px]";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-cyan/40 bg-cyan/10 font-semibold text-cyan-deep ${cls}`}
      title={locale === "ar" ? "أنهى تدريب منطلق العملي" : "Completed Mountaliq's hands-on training"}
    >
      <svg viewBox="0 0 24 24" width={size === "md" ? 13 : 11} height={size === "md" ? 13 : 11} aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm-1.2 15.6-4.1-4.1 1.4-1.4 2.7 2.7 5.7-5.7 1.4 1.4-7.1 7.1z"
        />
      </svg>
      {label}
    </span>
  );
}
