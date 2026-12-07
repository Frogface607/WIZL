"use client";

import { useId, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { moods } from "@/data/strains";
import type { UserCheckin } from "@/lib/store";

export default function JournalStrainLink({ entry, catalogId }: {
  entry: UserCheckin; catalogId?: string;
}) {
  const t = useTranslations("checkin");
  const types = useTranslations("profile.types");
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const buttonClass = "inline-flex min-w-0 items-center gap-1 py-1 text-left font-semibold text-accent-green hover:underline after:absolute after:inset-0 focus-visible:underline";
  const label = <><span className="min-w-0 break-words">{entry.strainName}</span><ChevronRight size={15} className="shrink-0" aria-hidden="true" /></>;
  if (catalogId) return <Link href={"/strains/" + encodeURIComponent(catalogId)} prefetch={false} className={buttonClass}>{label}</Link>;

  const mood = moods.find(item => item.value === entry.mood);
  const type = ["sativa", "indica", "hybrid"].includes(entry.strainType) ? entry.strainType : null;
  return <>
    <button type="button" className={buttonClass} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{label}</button>
    <dialog ref={dialog} aria-labelledby={titleId}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm max-h-[80dvh] overflow-y-auto rounded-lg border border-border bg-bg-card p-5 text-text-primary shadow-xl backdrop:bg-black/70">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-text-muted">{t("savedNote")}</p>
          <h2 id={titleId} className="mt-1 break-words text-xl font-bold">{entry.strainName}</h2>
        </div>
        <button type="button" aria-label={t("closeNote")} title={t("closeNote")} onClick={() => dialog.current?.close()} className="shrink-0 p-2"><X size={20} /></button>
      </div>
      <p className="mt-4 text-sm">{new Date(entry.createdAt).toLocaleDateString(locale, { dateStyle: "long" })} · <b className="text-accent-green">{entry.rating}/5</b></p>
      {type && <p className="mt-2 text-sm">{types(type)}</p>}
      {entry.shopName && <p className="mt-2 break-words text-sm">{entry.shopName}</p>}
      {mood && <p className="mt-2 text-sm">{t("moods." + mood.value)}</p>}
      {entry.review && <p className="mt-4 whitespace-pre-wrap break-words border-t border-border pt-3 text-sm">{entry.review}</p>}
    </dialog>
  </>;
}
