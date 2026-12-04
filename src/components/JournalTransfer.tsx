"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useTranslations } from "next-intl";
import { Download, Upload } from "lucide-react";
import { MAX_BACKUP_BYTES, mergeJournal, parseJournal, serializeJournal, type Journal } from "@/lib/journal-backup";
import { readStoredUserData, saveUserData, type UserData } from "@/lib/store";
import { trackEvent } from "@/lib/analytics";

const commandClass = "text-accent-green text-sm font-semibold inline-flex items-center gap-1.5 py-2 hover:underline";

export default function JournalTransfer({ onRestore }: { onRestore: (data: UserData) => void }) {
  const t = useTranslations("transfer");
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ journal: Journal; added: ReturnType<typeof mergeJournal>["added"] } | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function download() {
    setError(""); setMessage("");
    try {
      const data = readStoredUserData();
      const blob = new Blob([serializeJournal(data)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "wizl-field-notes-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackEvent("field_notes_exported", { checkin_count: data.checkins.length });
    } catch { setError(t("storageError")); }
  }

  async function preview(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(null); setMessage(""); setError(""); setReading(true);
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("tooLarge");
      const journal = parseJournal(await file.text());
      try { setPending({ journal, added: mergeJournal(readStoredUserData(), journal).added }); }
      catch { setError(t("storageError")); }
    } catch (err) {
      const reason = err instanceof Error ? err.message : "";
      setError(t(reason === "tooLarge" ? "tooLarge" : reason === "unsupported" ? "unsupported" : "invalid"));
    } finally { setReading(false); }
  }

  function confirm() {
    if (!pending) return;
    try {
      const { data, added } = mergeJournal(readStoredUserData(), pending.journal);
      saveUserData(data);
      onRestore(data);
      setPending(null);
      setError("");
      setMessage(t("success", added));
    } catch { setError(t("storageError")); }
  }

  return <div className="mt-2">
    <div className="flex flex-wrap gap-x-5">
      <button type="button" onClick={download} className={commandClass}><Download size={16} />{t("export")}</button>
      <button type="button" disabled={reading} onClick={() => fileInput.current?.click()} className={commandClass}>
        <Upload size={16} />{t("import")}
      </button>
      <input hidden ref={fileInput} type="file" accept=".json,application/json" aria-label={t("import")} onChange={preview} />
    </div>
    {pending && <div className="mt-2 border-l-2 border-accent-green pl-3">
      <p role="status" className="text-sm">{t("preview", pending.added)}</p>
      <div className="flex gap-4"><button type="button" onClick={confirm} className={commandClass}>{t("confirm")}</button>
        <button type="button" onClick={() => { setPending(null); setError(""); }} className="py-2 text-sm text-text-muted">{t("cancel")}</button></div>
    </div>}
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    {error && <p role="alert" className="mt-2 text-sm text-accent-orange">{error}</p>}
  </div>;
}
