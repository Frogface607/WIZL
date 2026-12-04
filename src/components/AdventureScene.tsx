import { useTranslations } from "next-intl";
import { BookOpen, Compass, Feather, MapPin } from "lucide-react";
import styles from "./AdventureScene.module.css";

const scenes = {
  thinking: { frame: "teahouse", place: "tea", icon: Feather },
  searching: { frame: "canal", place: "market", icon: Compass },
  opening: { frame: "teahouse", place: "tea", icon: BookOpen },
  saved: { frame: "moonrise", place: "city", icon: BookOpen },
} as const;

export default function AdventureScene({ scene, title }: {
  scene: keyof typeof scenes;
  title?: string;
}) {
  const t = useTranslations("adventure");
  const { frame, place, icon: Icon } = scenes[scene];
  const compact = scene === "thinking" || scene === "opening";
  return (
    <div className={styles.scene} data-compact={compact} data-frame={frame}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.art} src={`/adventure-${frame}.webp`} alt="" />
      <div className={styles.ink} />
      <div className={styles.copy}>
        <span className={styles.place}><MapPin size={12} aria-hidden="true" />{t(place)}</span>
        {scene === "saved" ? <h2 className={styles.title}>{title}</h2> :
          <p className={styles.title} role="status">{title ?? t(scene)}</p>}
      </div>
      <span aria-hidden="true" className={styles.seal}><Icon size={16} /></span>
      {scene !== "saved" && <span className={styles.trail} aria-hidden="true" />}
    </div>
  );
}
