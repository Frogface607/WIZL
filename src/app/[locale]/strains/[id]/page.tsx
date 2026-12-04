import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { fetchStrainById, fetchStrains } from "@/lib/strains-db";
import { StrainHistory } from "@/components/CheckinHistory";
import StrainActions from "@/components/StrainActions";
import StrainViewTracker from "@/components/StrainViewTracker";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Star,
  Flame,
  Droplets,
  Clock,
  Gauge,
  Zap,
  Sparkles,
  Lightbulb,
  Dna,
  MapPin,
  Tag,
  TreePine,
  Citrus,
  Flower2,
  Leaf,
  Cherry,
  Wind,
} from "lucide-react";
// The parent supplies locale. Web builds can render less visited pages on first request.
export async function generateStaticParams() {
  const all = await fetchStrains();
  const entries = process.env.BUILD_TARGET === "capacitor" ? all : all.slice(0, 20);
  return entries.map(({ id }) => ({ id }));
}

type StrainPageParams = Promise<{ locale: string; id: string }>;

function cleanMetaText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function truncateMeta(value: string, maxLength = 155) {
  const cleaned = cleanMetaText(value);
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${sliced.slice(0, lastSpace > 80 ? lastSpace : sliced.length).trimEnd()}…`;
}

function buildStrainDescription(strain: Awaited<ReturnType<typeof fetchStrainById>>) {
  if (!strain) return "Open The Book and explore cannabis strain notes with WIZL.";

  const effects = strain.effects.slice(0, 3).join(", ");
  const flavors = strain.flavors.slice(0, 3).join(", ");
  const details = [
    `${strain.name} is a ${strain.type} strain`,
    effects ? `noted for ${effects}` : "",
    flavors ? `and ${flavors} flavors` : "",
  ].filter(Boolean).join(" ");

  return truncateMeta(`${details}. ${strain.description || "Scan it, know it, and track it in your WIZL Book."}`);
}

export async function generateMetadata({
  params,
}: {
  params: StrainPageParams;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const strain = await fetchStrainById(id);

  if (!strain) {
    return {
      title: "Strain Not Found — WIZL",
      description: "This page is not in The Book yet. Explore WIZL or read a clear package label.",
    };
  }

  const canonicalPath = `/${locale}/strains/${encodeURIComponent(strain.id)}`;
  const title = `${strain.name} Strain — Effects & Flavors | WIZL`;
  const description = buildStrainDescription(strain);
  const keywords = [
    strain.name,
    `${strain.name} strain`,
    `${strain.type} strain`,
    "cannabis strain",
    "weed strain",
    "WIZL",
    ...strain.effects.slice(0, 4),
    ...strain.flavors.slice(0, 4),
  ];

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      siteName: "WIZL",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: `${strain.name} strain in The WIZL Book`,
        },
      ],
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
  };
}

const typeGradients: Record<string, string> = {
  sativa: "from-yellow-500/80 to-orange-500/80",
  indica: "from-violet-500/80 to-purple-600/80",
  hybrid: "from-emerald-500/80 to-teal-500/80",
};

const typeBgGradients: Record<string, string> = {
  sativa: "from-yellow-500/10 via-orange-500/5 to-transparent",
  indica: "from-violet-500/10 via-purple-600/5 to-transparent",
  hybrid: "from-emerald-500/10 via-teal-500/5 to-transparent",
};

const difficultyConfig: Record<string, { label: string; color: string; icon: string }> = {
  easy: { label: "Beginner", color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20", icon: "text-emerald-400" },
  moderate: { label: "Intermediate", color: "text-amber-400 bg-amber-400/10 border-amber-400/20", icon: "text-amber-400" },
  hard: { label: "Advanced", color: "text-red-400 bg-red-400/10 border-red-400/20", icon: "text-red-400" },
};

const terpeneData: Record<string, { description: string; color: string }> = {
  Myrcene: { description: "Earthy and herbal", color: "#a78bfa" },
  Limonene: { description: "Citrus peel", color: "#facc15" },
  Caryophyllene: { description: "Spicy black pepper", color: "#f97316" },
  Pinene: { description: "Fresh pine", color: "#34d399" },
  Linalool: { description: "Floral lavender", color: "#c084fc" },
  Humulene: { description: "Earthy hops", color: "#a3e635" },
  Terpinolene: { description: "Fruity and herbal", color: "#fb923c" },
  Ocimene: { description: "Sweet and herbal", color: "#67e8f9" },
};

const TerpeneIcon = ({ terpene, className, style }: { terpene: string; className?: string; style?: React.CSSProperties }) => {
  switch (terpene) {
    case "Myrcene": return <Droplets className={className} style={style} />;
    case "Limonene": return <Citrus className={className} style={style} />;
    case "Caryophyllene": return <Flame className={className} style={style} />;
    case "Pinene": return <TreePine className={className} style={style} />;
    case "Linalool": return <Flower2 className={className} style={style} />;
    case "Humulene": return <Leaf className={className} style={style} />;
    case "Terpinolene": return <Cherry className={className} style={style} />;
    case "Ocimene": return <Wind className={className} style={style} />;
    default: return <Sparkles className={className} style={style} />;
  }
};

export default async function StrainPage({
  params,
}: {
  params: StrainPageParams;
}) {
  const { locale, id } = await params;
  // Required for static export: use URL segment instead of headers() for locale.
  setRequestLocale(locale);
  const strain = await fetchStrainById(id);
  if (!strain) return notFound();

  const t = await getTranslations("strains");
  const diff = strain.difficulty ? difficultyConfig[strain.difficulty] : null;

  return (
    <div className="max-w-lg mx-auto px-4 pb-24">
      <StrainViewTracker strainId={strain.id} strainType={strain.type} />

      {/* Back nav */}
      <Link
        href="/strains"
        className="inline-flex items-center gap-1.5 text-text-muted text-sm mt-4 mb-4 hover:text-text-secondary transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {t("backToStrains")}
      </Link>

      {/* ============================================= */}
      {/* HERO SECTION */}
      {/* ============================================= */}
      <section className="glass-card rounded-3xl overflow-hidden mb-5">
        {/* Type gradient banner */}
        <div className={`h-24 bg-gradient-to-r ${typeGradients[strain.type]} relative overflow-hidden`}>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,rgba(255,255,255,0.15),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(255,255,255,0.1),transparent_50%)]" />
          {/* Large letter watermark */}
          <div className="absolute -right-4 -top-4 text-[120px] font-black text-white/10 leading-none select-none">
            {strain.name.charAt(0)}
          </div>
        </div>

        <div className="p-5 -mt-8 relative">
          {/* Strain initial badge */}
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black mb-3 border-2 border-bg-primary shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${strain.color}, ${strain.color}99)`,
              color: "white",
            }}
          >
            {strain.name.charAt(0)}
          </div>

          {/* Name & Type */}
          <h1 className="text-3xl font-black text-text-primary leading-tight tracking-tight">
            {strain.name}
          </h1>

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`strain-${strain.type} px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white`}>
              {strain.type}
            </span>
            {strain.genetics && strain.genetics !== "Unknown" && (
              <span className="text-text-muted text-xs flex items-center gap-1">
                <Dna className="w-3.5 h-3.5" />
                {strain.genetics}
              </span>
            )}
          </div>

          {/* Rating — only shown when real WIZL check-ins exist */}
          {strain.rating > 0 ? (
            <div className="flex items-center gap-3 mt-4 bg-bg-primary/60 rounded-2xl p-4">
              <div className="text-center">
                <p className="text-4xl font-black text-accent-green leading-none">{strain.rating}</p>
                <div className="flex gap-0.5 mt-1.5 justify-center">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(strain.rating)
                          ? "text-accent-green fill-accent-green"
                          : "text-text-muted/30"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex-1 border-l border-border pl-3">
                <p className="text-text-primary text-sm font-semibold">
                  {strain.reviewCount.toLocaleString()} {t("reviews")}
                </p>
                <p className="text-text-muted text-xs">{t("fromCommunity")}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 mt-4 bg-bg-primary/60 rounded-2xl p-4">
              <div className="w-10 h-10 flex-shrink-0 animate-float">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/wizl-avatar.webp" alt="WIZL" className="w-full h-full object-cover rounded-full border border-accent-purple/40" />
              </div>
              <div>
                <p className="text-accent-neon text-sm font-semibold">{t("notRated")}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============================================= */}
      {/* QUICK STATS */}
      {/* ============================================= */}
      {diff && <section className="grid grid-cols-2 gap-2.5 mb-5">
        <div className="glass-card rounded-xl p-3 text-center">
          <Gauge className={`w-4 h-4 ${diff.icon} mx-auto mb-1`} />
          <p className={`text-sm font-bold ${diff.icon}`}>{diff.label}</p>
          <p className="text-text-muted text-[10px] font-medium">{t("grow")}</p>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <Clock className="w-4 h-4 text-accent-orange mx-auto mb-1" />
          <p className="text-sm font-bold text-accent-orange">{strain.floweringTime}</p>
          <p className="text-text-muted text-[10px] font-medium">{t("flower")}</p>
        </div>
      </section>}

      {/* ============================================= */}
      {/* CHECK-IN BUTTON */}
      {/* ============================================= */}
      <Link
        href={`/checkin?strain=${strain.id}`}
        className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-accent-green text-black font-bold text-sm hover:brightness-110 transition-all mb-5 shadow-lg shadow-accent-green/20"
      >
        <Zap className="w-5 h-5" />
        {t("rateIt")}
      </Link>

      {/* ============================================= */}
      {/* WISHLIST & FAVORITE */}
      {/* ============================================= */}
      <StrainActions strainId={strain.id} />

      {/* ============================================= */}
      {/* DESCRIPTION */}
      {/* ============================================= */}
      <section className="glass-card rounded-2xl p-5 mb-5">
        <h2 className="font-bold mb-3 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          {t("aboutStrain")}
        </h2>
        <p className="text-text-secondary text-sm leading-relaxed">{strain.description}</p>
      </section>

      {/* ============================================= */}
      {/* FUN FACT */}
      {/* ============================================= */}
      {strain.funFact && (
        <section className={`rounded-2xl p-5 mb-5 bg-gradient-to-br ${typeBgGradients[strain.type]} border border-border relative overflow-hidden`}>
          <div className="absolute top-3 right-3 opacity-10">
            <Lightbulb className="w-16 h-16" />
          </div>
          <h2 className="font-bold mb-2 text-sm uppercase tracking-wider text-accent-green flex items-center gap-2">
            <Lightbulb className="w-4 h-4" />
            {t("factTitle")}
          </h2>
          <p className="text-text-secondary text-sm leading-relaxed relative z-10">{strain.funFact}</p>
        </section>
      )}

      {/* ============================================= */}
      {/* EFFECTS — Leafly-style bars */}
      {/* ============================================= */}
      <section className="glass-card rounded-2xl p-5 mb-5">
        <h2 className="font-bold mb-4 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
          <Zap className="w-4 h-4" />
          {t("effects")}
        </h2>
        <div className="flex flex-wrap gap-3">
          {strain.effects.map(effect => <span key={effect} className="text-sm text-text-primary">{effect}</span>)}
        </div>
      </section>

      {/* ============================================= */}
      {/* FLAVORS */}
      {/* ============================================= */}
      <section className="glass-card rounded-2xl p-5 mb-5">
        <h2 className="font-bold mb-3 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
          <Droplets className="w-4 h-4" />
          {t("flavors")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {strain.flavors.map((flavor) => (
            <span
              key={flavor}
              className="px-3 py-1.5 rounded-full bg-accent-purple/10 text-accent-purple text-sm font-medium border border-accent-purple/20"
            >
              {flavor}
            </span>
          ))}
        </div>
      </section>

      {/* ============================================= */}
      {/* BEST FOR */}
      {/* ============================================= */}
      {strain.bestFor && strain.bestFor.length > 0 && (
        <section className="glass-card rounded-2xl p-5 mb-5">
          <h2 className="font-bold mb-3 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
            <Star className="w-4 h-4" />
            {t("bestFor")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {strain.bestFor.map((use) => (
              <span
                key={use}
                className="px-3 py-1.5 rounded-full text-sm font-medium border"
                style={{
                  backgroundColor: `${strain.color}15`,
                  borderColor: `${strain.color}30`,
                  color: strain.color,
                }}
              >
                {use}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ============================================= */}
      {/* TERPENE PROFILE */}
      {/* ============================================= */}
      {strain.terpenes && strain.terpenes.length > 0 && (
        <section className="glass-card rounded-2xl p-5 mb-5">
          <h2 className="font-bold mb-4 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
            <Leaf className="w-4 h-4" />
            {t("aromaReference")}
          </h2>
          <div className="flex flex-col gap-3">
            {strain.terpenes.map((terp) => {
              const data = terpeneData[terp] || { description: "Unique aromatic compound", color: "#9ca3af" };
              return (
                <div
                  key={terp}
                  className="flex items-center gap-3 p-3 rounded-xl bg-bg-primary/40"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${data.color}20` }}
                  >
                    <TerpeneIcon terpene={terp} className="w-5 h-5" style={{ color: data.color } as React.CSSProperties} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-text-primary">{terp}</p>
                    </div>
                    <p className="text-text-muted text-xs mt-0.5">{data.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ============================================= */}
      {/* GENETICS & ORIGIN */}
      {/* ============================================= */}
      <section className="glass-card rounded-2xl p-5 mb-5">
        <h2 className="font-bold mb-4 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
          <Dna className="w-4 h-4" />
          {t("geneticsOrigin")}
        </h2>
        <div className="space-y-3">
          {strain.genetics && strain.genetics !== "Unknown" && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent-green/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Dna className="w-4 h-4 text-accent-green" />
              </div>
              <div>
                <p className="text-text-muted text-xs font-medium">{t("parents")}</p>
                <p className="text-text-primary text-sm font-semibold">{strain.genetics}</p>
              </div>
            </div>
          )}
          {strain.breeder && strain.breeder !== "Unknown" && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent-purple/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-accent-purple" />
              </div>
              <div>
                <p className="text-text-muted text-xs font-medium">{t("breeder")}</p>
                <p className="text-text-primary text-sm font-semibold">{strain.breeder}</p>
              </div>
            </div>
          )}
          {strain.origin && strain.origin !== "Unknown" && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent-orange/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-4 h-4 text-accent-orange" />
              </div>
              <div>
                <p className="text-text-muted text-xs font-medium">{t("origin")}</p>
                <p className="text-text-primary text-sm font-semibold">{strain.origin}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============================================= */}
      {/* ALSO KNOWN AS */}
      {/* ============================================= */}
      {strain.aka && strain.aka.length > 0 && (
        <section className="glass-card rounded-2xl p-5 mb-5">
          <h2 className="font-bold mb-3 text-sm uppercase tracking-wider text-text-muted flex items-center gap-2">
            <Tag className="w-4 h-4" />
            {t("aliases")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {strain.aka.map((name) => (
              <span
                key={name}
                className="px-3 py-1.5 rounded-full bg-bg-primary text-text-secondary text-sm font-medium border border-border"
              >
                {name}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ============================================= */}
      <StrainHistory strainId={strain.id} />
    </div>
  );
}
