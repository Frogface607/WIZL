"use client";

import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { ArrowLeft, MapPin, SquareArrowOutUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getUserData, getSavedPlaces } from "@/lib/store";

export default function PrivateAtlas() {
  const t = useTranslations("atlas");
  const locale = useLocale();
  const [places, setPlaces] = useState<ReturnType<typeof getSavedPlaces> | null>(null);
  useEffect(() => { queueMicrotask(() => setPlaces(getSavedPlaces(getUserData().checkins))); }, []);
  return (
    <div className="max-w-lg mx-auto px-4 pb-24 pt-6">
      <Link href="/profile" className="inline-flex items-center gap-2 text-sm text-text-muted"><ArrowLeft size={16} />{t("back")}</Link>
      <h1 className="my-5 flex items-center gap-2 text-2xl font-black"><MapPin className="text-accent-green" />{t("title")}</h1>
      {places?.length === 0 && <p className="mb-4 text-text-muted">{t("empty")}</p>}
      {places?.map(p => <article key={p.name} className="py-4 border-t border-border">
        <p className="text-xs text-text-muted mb-1">{t("count", { count: p.count })} · {new Date(p.lastVisit).toLocaleDateString(locale)}</p>
        <details>
          <summary className="font-bold break-words cursor-pointer">{p.name}</summary>
          {p.entries.map(entry => <div key={entry.id} className="py-2 text-sm">
            <p className="font-semibold break-words">{entry.strainName} · {entry.rating}/5</p>
            {entry.review && <p className="whitespace-pre-wrap break-words text-text-muted">{entry.review}</p>}
          </div>)}
        </details>
        <a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name)}
          target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-2 py-2 text-sm text-accent-green">
          {t("map")} <SquareArrowOutUpRight size={14} />
        </a>
      </article>)}
      <Link href="/checkin" className="inline-flex py-3 font-semibold text-accent-green">{t("log")}</Link>
    </div>
  );
}
