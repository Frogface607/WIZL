"use client";

import { useState, useEffect } from "react";
import { getUserData, toggleFavorite, toggleWishlist } from "@/lib/store";
import { useTranslations } from "next-intl";
import { Heart, BookmarkPlus, Check } from "lucide-react";

export default function StrainActions({ strainId }: { strainId: string }) {
  const t = useTranslations("profile");
  const storage = useTranslations("transfer");
  const [failed, setFailed] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [isWish, setIsWish] = useState(false);

  useEffect(() => {
    const data = getUserData();
    queueMicrotask(() => {
      setIsFav(data.favorites.includes(strainId));
      setIsWish(data.wishlist.includes(strainId));
    });
  }, [strainId]);

  const handleFav = () => {
    try { setIsFav(toggleFavorite(strainId).favorites.includes(strainId)); setFailed(false); }
    catch { setFailed(true); }
  };

  const handleWish = () => {
    try { setIsWish(toggleWishlist(strainId).wishlist.includes(strainId)); setFailed(false); }
    catch { setFailed(true); }
  };

  return (
    <div className="flex flex-wrap gap-2 mb-5">
      <button
        aria-pressed={isFav}
        onClick={handleFav}
        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm transition-all ${
          isFav
            ? "bg-accent-love/20 text-accent-love border border-accent-love/30"
            : "glass-card border border-border hover:bg-bg-card-hover text-text-secondary"
        }`}
      >
        <Heart className={`w-4 h-4 ${isFav ? "fill-accent-love" : ""}`} />
        {t("favorite")}
      </button>
      <button
        aria-pressed={isWish}
        onClick={handleWish}
        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm transition-all ${
          isWish
            ? "bg-accent-purple/20 text-accent-purple border border-accent-purple/30"
            : "glass-card border border-border hover:bg-bg-card-hover text-text-secondary"
        }`}
      >
        {isWish ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
        {isWish ? t("onList") : t("wantExplore")}
      </button>
      {failed && <p role="alert" className="w-full text-sm text-accent-orange">{storage("storageError")}</p>}
    </div>
  );
}
