"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { CheckinHistory } from "@/components/CheckinHistory";
import JournalStrainLink from "@/components/JournalStrainLink";
import JournalTransfer from "@/components/JournalTransfer";
import { fetchStrains } from "@/lib/strains-db";
import { Link } from "@/i18n/navigation";
import {
  ChevronRight,
  Crown,
  HardDrive,
  Heart,
  MapPin,
  Leaf,
  Shield,
  Star,
  Trophy,
  User,
} from "lucide-react";
import {
  achievements,
  getTasteProfile,
  getFlavorInsight,
  getUniqueStrainCount,
  getUnlockedAchievements,
  getUserData,
  type Achievement,
  type TasteProfile,
  type UserData,
} from "@/lib/store";
import { strains } from "@/data/strains";

const INITIAL_USER_DATA: UserData = {
  checkins: [],
  favorites: [],
  wishlist: [],
  scansToday: 0,
  scansDate: "",
  isPro: false,
  joinedAt: "2026-06-01T00:00:00.000Z",
  totalScans: 0,
};

export default function ProfilePage() {
  const t = useTranslations("profile");
  const locale = useLocale();
  const [catalog, setCatalog] = useState(strains);
  const catalogById = useMemo(() => new Map(catalog.map(s => [s.id, s])), [catalog]);
  const [data, setData] = useState<UserData>(INITIAL_USER_DATA);
  const unlocked: Achievement[] = getUnlockedAchievements(data);
  const insight = getFlavorInsight(data.checkins, catalog);
  const taste: TasteProfile = getTasteProfile(data, catalog);
  const localizedTypes = t.raw("types") as Record<string, string>;
  const achievementNames = t.raw("achievements") as Record<string, string>;

  useEffect(() => {
    const saved = getUserData();
    queueMicrotask(() => setData(saved));
    if (saved.checkins.length || saved.wishlist.length || saved.favorites.length) void fetchStrains().then(setCatalog).catch(() => setCatalog(strains));
  }, []);

  const uniqueStrains = getUniqueStrainCount(data);
  const unlockedIds = new Set(unlocked.map((achievement) => achievement.id));
  const strainFrequency = new Map<string, { entry: UserData["checkins"][number]; count: number }>();

  data.checkins.forEach((checkin) => {
    const group = strainFrequency.get(checkin.strainId);
    if (group) group.count += 1;
    else strainFrequency.set(checkin.strainId, { entry: checkin, count: 1 });
  });

  const topStrains = [...strainFrequency.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const averageRating =
    data.checkins.length > 0
      ? (data.checkins.reduce((sum, checkin) => sum + checkin.rating, 0) / data.checkins.length).toFixed(1)
      : "—";

  const settingsItems = [
    { icon: Crown, label: t("subscription"), href: "/pro" as const },
    { icon: Shield, label: t("privacy"), href: "/privacy" as const },
  ];

  return (
    <div className="max-w-lg mx-auto px-4 pb-24">
      <div className="glass-card rounded-3xl p-6 mt-6 mb-6 text-center">
        <div className="w-20 h-20 rounded-full overflow-hidden border border-accent-purple/30 mx-auto mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mascot.webp" alt={t("traveler")} className="w-full h-full object-cover object-top" />
        </div>
        <h1 className="text-xl font-black">{t("traveler")}</h1>
        <p className="text-text-muted text-xs mt-2">
          {t("started", { date: new Date(data.joinedAt).toLocaleDateString(locale, { month: "short", year: "numeric" }) })}
        </p>
      </div>

      <div className="border-y border-border py-4 mb-6 flex items-start gap-3">
        <HardDrive className="w-5 h-5 text-accent-green shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-bold text-sm">{t("privateTitle")}</p>
          <p className="text-text-muted text-xs leading-relaxed mt-1">
            {t("privateBody")}
          </p>
          <JournalTransfer onRestore={next => {
            setData(next);
            void fetchStrains().then(setCatalog).catch(() => setCatalog(strains));
          }} />
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-6">
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-2xl font-black text-accent-green">{data.checkins.length}</p>
          <p className="text-text-muted text-[10px]">{t("checkins")}</p>
        </div>
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-2xl font-black text-accent-purple">{uniqueStrains}</p>
          <p className="text-text-muted text-[10px]">{t("uniqueStrains")}</p>
        </div>
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-2xl font-black text-accent-orange">{averageRating}</p>
          <p className="text-text-muted text-[10px]">{t("avgRating")}</p>
        </div>
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-2xl font-black text-accent-love">{unlocked.length}</p>
          <p className="text-text-muted text-[10px]">{t("badges")}</p>
        </div>
      </div>

      <Link href="/map" className="my-4 flex items-center gap-2 text-accent-green font-semibold"><MapPin className="size-4" />{t("atlas")}</Link>
      <CheckinHistory entries={data.checkins} catalog={catalogById} />

      {insight && <p className="my-4 border-l-2 border-accent-purple pl-3 text-sm text-text-secondary">{t("flavorInsight", insight)}</p>}

      {taste.favoriteType && (
        <section className="mb-6">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <Leaf className="w-5 h-5 text-accent-green" />
            {t("tasteTrail")}
          </h2>
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={
                  "w-12 h-12 rounded-2xl flex items-center justify-center " +
                  (taste.favoriteType.type === "sativa"
                    ? "bg-yellow-500/20"
                    : taste.favoriteType.type === "indica"
                      ? "bg-purple-500/20"
                      : "bg-emerald-500/20")
                }
              >
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-bold text-sm">{t("typeNotes", { type: localizedTypes[taste.favoriteType.type] || taste.favoriteType.type })}</p>
                <p className="text-text-muted text-xs">{t("fieldNotesShare", { pct: taste.favoriteType.pct })}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-accent-green font-bold text-lg">{taste.avgRating}</p>
                <p className="text-text-muted text-[10px]">{t("avgRatingShort")}</p>
              </div>
            </div>

            {taste.topEffects.length > 0 && (
              <div className="mb-3">
                <p className="text-text-muted text-[10px] font-medium uppercase mb-2">{t("referenceEffects")}</p>
                <div className="flex flex-col gap-1.5">
                  {taste.topEffects.slice(0, 3).map((effect) => (
                    <div key={effect.name} className="flex items-center gap-2">
                      <span className="text-sm text-text-primary w-20 truncate">{effect.name}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-accent-green"
                          style={{ width: String(Math.min(100, (effect.count / (taste.topEffects[0]?.count || 1)) * 100)) + "%" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {taste.topFlavors.length > 0 && (
              <div>
                <p className="text-text-muted text-[10px] font-medium uppercase mb-2">{t("referenceFlavors")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {taste.topFlavors.slice(0, 5).map((flavor) => (
                    <span key={flavor.name} className="px-2 py-1 rounded-lg bg-accent-purple/10 text-accent-purple text-[10px] font-medium border border-accent-purple/20">
                      {flavor.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {[{ title: t("favorites"), ids: data.favorites }, { title: t("wantExplore"), ids: data.wishlist }].map(({ title, ids }) => ids.length > 0 && (
        <section key={title} className="mb-6">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <Heart className="w-5 h-5 text-accent-love" />
            {title}
          </h2>
          <div className="flex flex-col gap-2">
            {ids.map((id) => {
              const strain = catalogById.get(id);
              if (!strain) {
                const note = strainFrequency.get(id)?.entry;
                return <div key={id} className="relative glass-card p-3 text-sm">
                  {note ? <JournalStrainLink entry={note} /> : <span className="break-words">{id.replaceAll("-", " ")}</span>}
                </div>;
              }

              return (
                <Link
                  key={id}
                  href={"/strains/" + encodeURIComponent(id)}
                  className="glass-card rounded-xl p-3 flex items-center gap-3 hover:bg-bg-card-hover transition-all"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black text-white"
                    style={{ background: "linear-gradient(135deg, " + strain.color + ", " + strain.color + "99)" }}
                  >
                    {strain.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{strain.name}</p>
                    <span className={"strain-" + strain.type + " px-2 py-0.5 rounded-full text-[9px] font-bold uppercase text-white"}>
                      {strain.type}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent-orange" />
            {t("badges")}
          </h2>
          <span className="text-text-muted text-xs">{unlocked.length}/{achievements.length}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {achievements.map((achievement) => {
            const earned = unlockedIds.has(achievement.id);
            return (
              <div
                key={achievement.id}
                className={
                  "glass-card rounded-xl p-3 text-center transition-all " +
                  (earned ? "border border-accent-green/20" : "opacity-30 grayscale")
                }
              >
                <span className="text-2xl">{achievement.icon}</span>
                <p className="text-[9px] text-text-muted mt-1 leading-tight">{achievementNames[achievement.id] || achievement.name}</p>
              </div>
            );
          })}
        </div>
      </section>

      {topStrains.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <Star className="w-5 h-5 text-accent-green" />
            {t("mostLogged")}
          </h2>
          <div className="flex flex-col gap-2">
            {topStrains.map(({ entry, count }, index) => (
              <div key={entry.strainId} className="relative glass-card rounded-xl p-3 flex items-center gap-3">
                <span className="text-text-muted text-xs font-bold w-5">#{index + 1}</span>
                <span className="w-8 h-8 rounded-lg bg-accent-green/10 flex items-center justify-center text-sm font-bold text-accent-green">
                  {entry.strainName.charAt(0)}
                </span>
                <div className="min-w-0 flex-1 text-sm"><JournalStrainLink entry={entry} catalogId={catalogById.get(entry.strainId)?.id} /></div>
                <span className="text-accent-green text-xs font-bold">{t("loggedCount", { count })}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <User className="w-5 h-5 text-text-muted" />
          {t("settings")}
        </h2>
        <div className="flex flex-col gap-2">
          {settingsItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="glass-card rounded-xl p-3 flex items-center gap-3 text-left hover:bg-bg-card-hover transition-all"
            >
              <item.icon className="w-4 h-4 text-text-muted" />
              <span className="text-sm text-text-secondary">{item.label}</span>
              <ChevronRight className="ml-auto w-4 h-4 text-text-muted" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
