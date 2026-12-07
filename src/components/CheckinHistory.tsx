"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getUserData, type UserCheckin } from "@/lib/store";
import { moods } from "@/data/strains";
import JournalStrainLink from "./JournalStrainLink";

export function StrainHistory({ strainId }: { strainId: string }) {
  const [entries, setEntries] = useState<UserCheckin[]>([]);
  useEffect(() => {
    queueMicrotask(() => setEntries(getUserData().checkins.filter((entry) => entry.strainId === strainId)));
  }, [strainId]);
  return <CheckinHistory entries={entries} strainId={strainId} />;
}

export function CheckinHistory({ entries, strainId, catalog }: { entries: UserCheckin[]; strainId?: string; catalog?: ReadonlyMap<string, { id: string }> }) {
  const t = useTranslations("checkin");
  const locale = useLocale();
  const [limit, setLimit] = useState(10);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase(locale);
  const matches = needle ? entries.filter(entry => [entry.strainName, entry.shopName, entry.review]
    .some(value => value?.toLocaleLowerCase(locale).includes(needle))) : entries;
  return (
    <section className="my-5">
      <h2 className="font-bold text-lg mb-2">{t("journal")}</h2>
      {entries.length > 0 && !strainId && <input type="search" value={query}
        aria-label={t("findNote")} placeholder={t("findNote")}
        onChange={event => { setQuery(event.target.value); setLimit(10); }}
        className="w-full my-2 px-3 py-2 rounded-lg bg-bg-card border border-border text-sm" />}
      {!!entries.length && !matches.length && <p role="status" className="py-4 text-sm text-text-muted">{t("noMatches")}</p>}
      {matches.slice(0, limit).map((entry) => {
        const mood = moods.find((item) => item.value === entry.mood);
        return <article key={entry.id} className="relative border-b border-border py-3">
          <div className="flex justify-between items-baseline gap-2">
            {strainId ? <strong className="break-words min-w-0">{entry.strainName}</strong> :
              <JournalStrainLink entry={entry} catalogId={catalog?.get(entry.strainId)?.id} />}
            <span className="text-accent-green shrink-0">{entry.rating}/5</span>
          </div>
          <div className="text-xs text-text-muted mt-1">
            {new Date(entry.createdAt).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" })}
            {mood && " · " + t("moods." + mood.value)}
            {entry.shopName && " · " + entry.shopName}
          </div>
          {entry.review && <p className="whitespace-pre-wrap break-words text-sm mt-2">{entry.review}</p>}
        </article>;
      })}
      {!entries.length && <Link className="inline-block py-2 text-accent-green" href={strainId ? { pathname: "/checkin", query: { strain: strainId } } : "/checkin"}>{t("firstEntry")}</Link>}
      {matches.length > limit && <button className="py-3 text-accent-green" onClick={() => setLimit(limit + 10)}>{t("older")}</button>}
    </section>
  );
}
