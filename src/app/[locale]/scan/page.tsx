"use client";

import { useState, useRef, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getUserData, incrementScans, getScansRemaining } from "@/lib/store";
import { findNameMatches, findStrainByName } from "@/lib/strains-db";
import { ArrowLeft, Search, Camera, Zap, Droplets, Link2, ScanLine, ShieldCheck } from "lucide-react";
import type { WisdomLocale } from "@/lib/wizl-wisdoms";
import AdventureScene from "@/components/AdventureScene";
import { trackEvent } from "@/lib/analytics";

interface ScanResult {
  name: string;
  confidence: "high" | "medium" | "low";
  type: "sativa" | "indica" | "hybrid" | "unknown";
  thc_range: string;
  cbd_range: string;
  effects: string[];
  flavors: string[];
  description: string;
  best_for: string;
  similar_strains: string[];
  _demo?: boolean;
  _provider?: "openai";
  catalogId?: string;
}

const confidenceColors = {
  high: "text-accent-green",
  medium: "text-accent-orange",
  low: "text-text-muted",
};

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This image format could not be read."));
    image.src = url;
  });
}

async function prepareScanImage(file: File): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is too large. Choose one under 15 MB.");
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Your browser could not prepare this image.");
    }

    canvas.width = width;
    canvas.height = height;
    context.fillStyle = "#10181f";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
export default function ScanPage() {
  const t = useTranslations("scan");
  const locale = useLocale() as WisdomLocale;
  const router = useRouter();
  const photoRef = useRef<HTMLDetailsElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"idle" | "loading" | "result">("idle");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [description, setDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lookupName, setLookupName] = useState("");
  const manualCheckin = lookupName ? { pathname: "/checkin", query: { name: lookupName } } as const : "/checkin";
  const [scansLeft, setScansLeft] = useState(5);


  useEffect(() => {
    if (window.location.hash === "#photo" && photoRef.current) photoRef.current.open = true;
    queueMicrotask(() => {
      const initialName = new URLSearchParams(window.location.search).get("name");
      if (initialName) setSearchQuery(initialName.slice(0, 120));
      const userData = getUserData();
      setScansLeft(getScansRemaining(userData));
    });

  }, []);

  const handleScan = async (image?: string, text?: string, source: "photo" | "description" | "name_search_api" | "similar_strain" = image ? "photo" : "description") => {
    if (source !== "name_search_api") setLookupName("");
    if (getScansRemaining(getUserData()) <= 0) {
      trackEvent("scan_limit_reached", { source });
      setError(t("dailyLimit"));
      setMode("idle");
      return;
    }

    trackEvent("scan_started", {
      source,
      locale,
      has_image: Boolean(image),
      text_length: text?.length ?? 0,
    });
    setMode("loading");
    setError(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        signal: AbortSignal.timeout(40_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: image || undefined,
          description: text || undefined,
          locale,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error || data._demo) {
        trackEvent("scan_failed", { source, reason: "api_error" });
        setError(res.status === 429 ? t("networkLimit") : t("readerUnavailable"));
        setMode("idle");
        return;
      }

      trackEvent("scan_completed", {
        source,
        confidence: data.confidence,
        result_type: data.type,
        demo: Boolean(data._demo),
        provider: data._provider || "fallback",
      });
      if (!data._demo) incrementScans();
      setResult(data);
      setMode("result");
      setScansLeft(getScansRemaining(getUserData()));
    } catch {
      trackEvent("scan_failed", { source, reason: "connection_error" });
      setError(t("readerUnavailable"));
      setMode("idle");
    }
  };

  const handleNameSearch = async (name = searchQuery) => {
    const query = name.trim();
    if (!query) return;
    setLookupName(query);
    setSearchQuery(query);
    setPreview(null);
    setError(null);
    setMode("loading");
    trackEvent("strain_search_submitted", { surface: "scan", query_length: query.length });
    let matches;
    try { matches = await findNameMatches(query); }
    catch {
      setError(t("bookUnavailable"));
      setMode("idle");
      return;
    }
    if (matches.length > 1) {
      setMode("idle");
      router.push({ pathname: "/strains", query: { q: query } });
      return;
    }
    const found = matches[0];

    if (found) {
      trackEvent("scan_completed", {
        source: "name_search_local",
        confidence: "high",
        result_type: found.type,
        demo: false,
      });
      // Found locally -- show as result directly
      setResult({
        name: found.name,
        catalogId: found.id,
        confidence: "high",
        type: found.type,
        thc_range: "Unknown",
        cbd_range: "Unknown",
        effects: found.effects,
        flavors: found.flavors,
        description: found.description,
        best_for: "",
        similar_strains: [],
      });
      setMode("result");
    } else {
      // Not found locally -- call API
      await handleScan(undefined, query, "name_search_api");
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLookupName("");
    setError(null);

    try {
      const preparedImage = await prepareScanImage(file);
      setPreview(preparedImage);
      trackEvent("scan_photo_selected", {
        file_type: file.type || "unknown",
        file_size_kb: Math.round(file.size / 1024),
      });
      await handleScan(preparedImage, undefined, "photo");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "This image could not be read.");
    } finally {
      event.target.value = "";
    }
  };

  const handleTextScan = () => {
    if (!description.trim()) return;
    handleScan(undefined, description.trim(), "description");
  };

  const reset = () => {
    setMode("idle");
    setResult(null);
    setPreview(null);
    setDescription("");
    setLookupName("");
    setSearchQuery("");
    setError(null);
  };

  const handleSaveCheckin = async () => {
    if (!result) return;

    const matched = result.catalogId || (await findStrainByName(result.name).catch(() => null))?.id;
    trackEvent("scan_save_checkin_clicked", {
      matched: Boolean(matched),
      confidence: result.confidence,
      result_type: result.type,
      demo: Boolean(result._demo),
    });

    if (matched) {
      router.push(`/checkin?strain=${encodeURIComponent(matched)}`);
      return;
    }

    try {
      sessionStorage.setItem("wizl-scan-pending", JSON.stringify({
        id: `scan-${result.name.trim().toLowerCase()}`,
        name: result.name,
        type: result.type,
      }));
    } catch {
      router.push({ pathname: "/checkin", query: { name: result.name } });
      return;
    }
    router.push("/checkin?scan=1");
  };

  // Loading state
  if (mode === "loading") {
    return (
      <div className="max-w-lg mx-auto px-4 pb-24 pt-8">
        <div>
          <AdventureScene scene="searching" title={preview ? t("analyzing") : undefined} />
          {preview && (
            <div className="mt-6 mx-auto w-32 h-32 rounded-2xl overflow-hidden border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Result state
  if (mode === "result" && result) {
    return (
      <div className="max-w-lg mx-auto px-4 pb-24 pt-6">
        <button
          onClick={reset}
          className="text-text-muted text-sm mb-4 hover:text-text-secondary transition-colors"
        >
          <ArrowLeft className="inline-block w-4 h-4 mr-1" />
          {t("scanAgain")}
        </button>

        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <ScanLine className="w-5 h-5 text-accent-green" />
          {t("scanResult")}
        </h2>

        {/* Main Result Card */}
        <div className="glass-card rounded-3xl p-6 mb-4 glow-green border border-accent-green/20">
          {preview && (
            <div className="w-full h-40 rounded-2xl overflow-hidden mb-4 border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt={result.name} className="w-full h-full object-cover" />
            </div>
          )}

          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h1 className="text-2xl font-black">{result.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className={result.type === "unknown" ? "px-3 py-0.5 rounded-full text-xs font-bold uppercase text-text-muted border border-border" : "strain-" + result.type + " px-3 py-0.5 rounded-full text-xs font-bold uppercase text-white"}>
                  {result.type}
                </span>
                {result.type !== "unknown" && result.thc_range !== "Unknown" && (
                  <span className="text-text-muted text-sm">
                    {t("referenceThc")} {result.thc_range}
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <span className={`text-xs font-medium ${confidenceColors[result.confidence]}`}>
                {t("confidence")}
              </span>
              <p className={`text-sm font-bold ${confidenceColors[result.confidence]}`}>
                {t(
                  result.confidence === "high"
                    ? "confidenceHigh"
                    : result.confidence === "medium"
                      ? "confidenceMedium"
                      : "confidenceLow",
                )}
              </p>
            </div>
          </div>

          <p className="text-text-secondary text-sm leading-relaxed mb-3">
            {result.description}
          </p>

          <div className="bg-accent-green/5 border border-accent-green/15 rounded-xl p-3 mb-3 flex gap-2">
            <ShieldCheck className="w-4 h-4 text-accent-green shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-text-muted">
              {result.type === "unknown"
                ? t("notEnoughEvidence")
                : t("referenceDisclaimer")}
            </p>
          </div>

          {result.best_for && <div className="bg-bg-primary/50 rounded-xl p-3">
            <p className="text-xs text-text-muted mb-1">{t("whatToVerify")}</p>
            <p className="text-sm text-text-primary">{result.best_for}</p>
          </div>}

          {result._demo && (
            <div className="mt-3 bg-accent-orange/10 rounded-xl p-3 border border-accent-orange/20">
              <p className="text-accent-orange text-xs font-medium">
                {t("readerUnavailable")}
              </p>
            </div>
          )}
        </div>

        {result.effects.length > 0 && (
          <div className="glass-card rounded-2xl p-5 mb-4">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent-green" /> {t("effects")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.effects.map((effect) => (
                <span key={effect} className="px-3 py-1.5 rounded-full bg-accent-green/10 text-accent-green text-sm font-medium border border-accent-green/20">
                  {effect}
                </span>
              ))}
            </div>
          </div>
        )}

        {result.flavors.length > 0 && (
          <div className="glass-card rounded-2xl p-5 mb-4">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-accent-purple" /> {t("flavors")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.flavors.map((flavor) => (
                <span key={flavor} className="px-3 py-1.5 rounded-full bg-accent-purple/10 text-accent-purple text-sm font-medium border border-accent-purple/20">
                  {flavor}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Similar Strains */}
        {result.similar_strains.length > 0 && (
          <div className="glass-card rounded-2xl p-5 mb-6">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-text-secondary" /> {t("similarStrains")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.similar_strains.map((strain) => {
                return (
                  <button
                    key={strain}
                    onClick={() => void handleNameSearch(strain)}
                    className="px-3 py-1.5 rounded-full bg-accent-green/10 text-accent-green text-sm font-medium border border-accent-green/20 hover:bg-accent-green/20 transition-colors cursor-pointer"
                  >
                    {strain}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          {result.type !== "unknown" ? (
            <button
              onClick={handleSaveCheckin}
              className="flex-1 py-3 rounded-2xl bg-accent-green text-black font-bold text-center hover:brightness-110 transition-all glow-green"
            >
              {t("saveCheckin")}
            </button>
          ) : (
            <button
              onClick={reset}
              className="flex-1 py-3 rounded-2xl bg-accent-green text-black font-bold text-center hover:brightness-110 transition-all"
            >
              {t("tryClearerLabel")}
            </button>
          )}
          {result.type === "unknown" && <Link href={manualCheckin} className="flex-1 py-3 text-center text-accent-green font-semibold">{t("manualCheckin")}</Link>}
          {result.type !== "unknown" && (
            <button
              onClick={reset}
              className="flex-1 py-3 rounded-2xl bg-bg-card border border-border text-text-secondary font-medium hover:bg-bg-card-hover transition-all flex items-center justify-center gap-2"
            >
              {t("scanAgain")} <ScanLine className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Idle state -- scan input
  return (
    <div className="max-w-lg mx-auto px-4 pb-24 pt-6">
      <div className="text-center mb-6">
        <ScanLine className="w-12 h-12 text-accent-green mx-auto mb-3 animate-float" />
        <h1 className="text-2xl font-black gradient-text mb-1">{t("title")}</h1>
        <p className="text-text-secondary text-sm">{t("subtitle")}</p>

      </div>

      {error && (
        <div className="glass-card rounded-2xl p-4 mb-6 border border-red-500/20 bg-red-500/5">
          <p role="alert" className="text-red-400 text-sm">{error}</p>
          <Link href={manualCheckin} className="inline-flex py-2 text-sm text-accent-green font-semibold">{t("manualCheckin")}</Link>
        </div>
      )}

      {/* Search by strain name -- PRIMARY */}
      <div className="mb-6">
        <label htmlFor="lookup-name" className="text-text-secondary text-sm font-medium mb-2 block">
          {t("searchByName")}
        </label>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            id="lookup-name"
            maxLength={120}
            type="search"
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleNameSearch()}
            className="w-full bg-bg-card border border-border rounded-2xl px-4 py-3.5 pl-10 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-green/50 transition-colors"
          />
        </div>
        <button
          onClick={() => void handleNameSearch()}
          disabled={!searchQuery.trim()}
          className={`w-full mt-3 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
            searchQuery.trim()
              ? "bg-accent-green text-black hover:brightness-110 glow-green"
              : "bg-bg-card text-text-muted border border-border"
          }`}
        >
          <Search className="w-4 h-4" /> {t("searchButton")}
        </button>
      </div>

      <details id="photo" ref={photoRef} className="mb-5">
        <summary className="cursor-pointer text-accent-green py-3">{t("orScan")}</summary>
        <p className="text-xs text-text-muted mb-3">{t("photoCaution")}</p>

      {/* Photo upload area */}
      <div className="mb-6">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          onClick={() => fileRef.current?.click()}
          className="w-full glass-card rounded-2xl p-6 border-2 border-dashed border-accent-green/30 text-center hover:bg-bg-card-hover hover:border-accent-green/50 transition-all group"
        >
          <Camera className="w-10 h-10 text-accent-green mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <p className="text-text-primary font-bold mb-1">{t("takePhoto")}</p>
          <p className="text-text-muted text-xs">{t("uploadPhoto")}</p>
        </button>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1 h-px bg-border" />
        <span className="text-text-muted text-xs">{t("orDescribe")}</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      {/* Text description */}
      <div className="mb-6">
        <textarea
          placeholder={t("describePlaceholder")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full bg-bg-card border border-border rounded-2xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-green/50 transition-colors resize-none"
        />
        <button
          onClick={handleTextScan}
          disabled={!description.trim()}
          className={`w-full mt-3 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
            description.trim()
              ? "bg-accent-green text-black hover:brightness-110 glow-green"
              : "bg-bg-card text-text-muted border border-border"
          }`}
        >
          <ScanLine className="w-4 h-4" /> {t("scanButton")}
        </button>
      </div>

      </details>
      <div className="border-y border-border py-4 text-center">
        <p className="text-text-secondary text-sm font-medium">
          {t("leftToday", { count: scansLeft })}
        </p>

      </div>
    </div>
  );
}
