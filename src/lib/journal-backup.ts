import type { UserCheckin, UserData } from "./store";

export type Journal = Pick<UserData, "checkins" | "favorites" | "wishlist" | "joinedAt">;
export const MAX_BACKUP_BYTES = 8 * 1024 * 1024;

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new Error("invalid");
  return value;
}

function identifier(value: unknown): string {
  const id = text(value);
  if (!id.trim()) throw new Error("invalid");
  return id;
}

function timestamp(value: unknown): string {
  const date = text(value);
  if (!/^\d{4}-\d\d-\d\dT/.test(date) || !Number.isFinite(Date.parse(date))) throw new Error("invalid");
  return new Date(date).toISOString();
}

function checkin(value: unknown): UserCheckin {
  if (!object(value) || !Number.isInteger(value.rating) || typeof value.rating !== "number" ||
      value.rating < 1 || value.rating > 5) throw new Error("invalid");
  const type = text(value.strainType);
  if (!["sativa", "indica", "hybrid", "unknown"].includes(type)) throw new Error("invalid");
  return {
    id: identifier(value.id), strainId: identifier(value.strainId), strainName: identifier(value.strainName),
    strainImage: text(value.strainImage), strainType: type, rating: value.rating,
    review: text(value.review), mood: text(value.mood), createdAt: timestamp(value.createdAt),
    ...(value.shopId !== undefined ? { shopId: text(value.shopId) } : {}),
    ...(value.shopName !== undefined ? { shopName: text(value.shopName) } : {}),
  };
}

export function serializeJournal({ checkins, favorites, wishlist, joinedAt }: Journal): string {
  return JSON.stringify({ format: "wizl-journal", version: 1, journal: { checkins, favorites, wishlist, joinedAt } });
}

export function parseJournal(raw: string): Journal {
  if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) throw new Error("tooLarge");
  const input: unknown = JSON.parse(raw.replace(/^\uFEFF/, ""));
  if (!object(input)) throw new Error("invalid");
  // Older WIZL downloads were plain UserData objects. Only import portable fields.
  const wrapped = "format" in input || "version" in input;
  if (wrapped && (input.format !== "wizl-journal" || input.version !== 1)) throw new Error("unsupported");
  const data = wrapped ? input.journal : input;
  if (!object(data) || !Array.isArray(data.checkins) || !Array.isArray(data.favorites) || !Array.isArray(data.wishlist)) {
    throw new Error("invalid");
  }
  return {
    checkins: data.checkins.map(checkin), favorites: data.favorites.map(identifier),
    wishlist: data.wishlist.map(identifier), joinedAt: timestamp(data.joinedAt),
  };
}

export function mergeJournal(current: UserData, backup: Journal) {
  const seen = new Set(current.checkins.map(entry => entry.id));
  const extra = backup.checkins.filter(entry => {
    if (seen.has(entry.id)) return false;
    seen.add(entry.id);
    return true;
  });
  const favorites = [...new Set([...current.favorites, ...backup.favorites])];
  const wishlist = [...new Set([...current.wishlist, ...backup.wishlist])];
  const added = { notes: extra.length, favorites: favorites.length - current.favorites.length,
    wishlist: wishlist.length - current.wishlist.length };
  const data: UserData = {
    ...current, favorites, wishlist,
    joinedAt: current.joinedAt < backup.joinedAt ? current.joinedAt : backup.joinedAt,
    checkins: [...current.checkins, ...extra].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
  return { data, added };
}
