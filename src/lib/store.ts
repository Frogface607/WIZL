import type { Strain } from "@/types";

// ── Types ──
export interface UserCheckin {
  id: string;
  strainId: string;
  strainName: string;
  strainImage: string;
  strainType: string;
  rating: number;
  mood: string;
  review: string;
  createdAt: string;
  shopId?: string;
  shopName?: string;
}

export interface UserData {
  checkins: UserCheckin[];
  favorites: string[]; // strain IDs
  wishlist: string[]; // strain IDs — "want to try"
  scansToday: number;
  scansDate: string; // YYYY-MM-DD
  isPro: boolean; // Legacy migration field; no paid access is active.
  joinedAt: string;
  totalScans: number;
}

export interface Achievement {
  id: string;
  name: string;
  icon: string;
  description: string;
  condition: (data: UserData) => boolean;
  category: "checkins" | "strains" | "social" | "special";
}

// ── Achievements ──
export const achievements: Achievement[] = [
  {
    id: "first-scan",
    name: "First Scan",
    icon: "🔍",
    description: "Made your first check-in",
    condition: (d) => d.checkins.length >= 1,
    category: "checkins",
  },
  {
    id: "five-alive",
    name: "Five Alive",
    icon: "🖐",
    description: "5 check-ins total",
    condition: (d) => d.checkins.length >= 5,
    category: "checkins",
  },
  {
    id: "double-digits",
    name: "Double Digits",
    icon: "🔟",
    description: "10 check-ins",
    condition: (d) => d.checkins.length >= 10,
    category: "checkins",
  },
  {
    id: "quarter-century",
    name: "Quarter Century",
    icon: "🎯",
    description: "25 check-ins",
    condition: (d) => d.checkins.length >= 25,
    category: "checkins",
  },
  {
    id: "centurion",
    name: "Centurion",
    icon: "💯",
    description: "100 check-ins — legend status",
    condition: (d) => d.checkins.length >= 100,
    category: "checkins",
  },
  {
    id: "strain-hunter",
    name: "Strain Hunter",
    icon: "🏹",
    description: "Tried 5 unique strains",
    condition: (d) => new Set(d.checkins.map((c) => c.strainId)).size >= 5,
    category: "strains",
  },
  {
    id: "connoisseur",
    name: "Connoisseur",
    icon: "🎩",
    description: "Tried 15 unique strains",
    condition: (d) => new Set(d.checkins.map((c) => c.strainId)).size >= 15,
    category: "strains",
  },
  {
    id: "encyclopedia",
    name: "Encyclopedia",
    icon: "📚",
    description: "Tried 30 unique strains",
    condition: (d) => new Set(d.checkins.map((c) => c.strainId)).size >= 30,
    category: "strains",
  },
  {
    id: "sativa-lover",
    name: "Sativa Lover",
    icon: "☀️",
    description: "5 sativa check-ins",
    condition: (d) => d.checkins.filter((c) => c.strainType === "sativa").length >= 5,
    category: "strains",
  },
  {
    id: "indica-lover",
    name: "Indica Lover",
    icon: "🌙",
    description: "5 indica check-ins",
    condition: (d) => d.checkins.filter((c) => c.strainType === "indica").length >= 5,
    category: "strains",
  },
  {
    id: "hybrid-master",
    name: "Hybrid Master",
    icon: "⚡",
    description: "5 hybrid check-ins",
    condition: (d) => d.checkins.filter((c) => c.strainType === "hybrid").length >= 5,
    category: "strains",
  },
  {
    id: "night-owl",
    name: "Night Owl",
    icon: "🦉",
    description: "Check-in after midnight",
    condition: (d) => d.checkins.some((c) => new Date(c.createdAt).getHours() >= 0 && new Date(c.createdAt).getHours() < 5),
    category: "special",
  },
  {
    id: "early-bird",
    name: "Early Bird",
    icon: "🐦",
    description: "Check-in before 8am",
    condition: (d) => d.checkins.some((c) => new Date(c.createdAt).getHours() >= 5 && new Date(c.createdAt).getHours() < 8),
    category: "special",
  },
  {
    id: "reviewer",
    name: "Top Reviewer",
    icon: "✍️",
    description: "Wrote 10 reviews with text",
    condition: (d) => d.checkins.filter((c) => c.review.length > 10).length >= 10,
    category: "social",
  },
  {
    id: "critic",
    name: "Tough Critic",
    icon: "🧐",
    description: "Gave a 1-star rating",
    condition: (d) => d.checkins.some((c) => c.rating === 1),
    category: "special",
  },
  {
    id: "perfect-score",
    name: "Perfect Score",
    icon: "⭐",
    description: "Gave a 5-star rating",
    condition: (d) => d.checkins.some((c) => c.rating === 5),
    category: "special",
  },
  {
    id: "collector",
    name: "Collector",
    icon: "💎",
    description: "Added 5 favorites",
    condition: (d) => d.favorites.length >= 5,
    category: "social",
  },
  {
    id: "scanner-pro",
    name: "Scanner Pro",
    icon: "📸",
    description: "Used AI scan 10 times",
    condition: (d) => d.totalScans >= 10,
    category: "special",
  },
  {
    id: "field-scholar",
    name: "Field Scholar",
    icon: "📓",
    description: "Logged 20 field notes",
    condition: (d) => d.checkins.length >= 20,
    category: "special",
  },
];

// ── Storage helpers ──
const STORAGE_KEY = "wizl-user-data";

function getDefaultData(): UserData {
  return {
    checkins: [],
    favorites: [],
    wishlist: [],
    scansToday: 0,
    scansDate: new Date().toISOString().split("T")[0],
    isPro: false,
    joinedAt: new Date().toISOString(),
    totalScans: 0,
  };
}

export function getUserData(): UserData {
  try {
    return readStoredUserData();
  } catch {
    return getDefaultData();
  }
}

// Transfers must fail closed instead of replacing an unreadable journal with defaults.
export function readStoredUserData(): UserData {
  if (typeof window === "undefined") return getDefaultData();
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return getDefaultData();
  const saved = JSON.parse(raw);
  if (!saved || !Array.isArray(saved.checkins)) throw new Error("invalidStorage");
  const data = { ...getDefaultData(), ...saved };
  if (!Array.isArray(data.favorites) || !Array.isArray(data.wishlist)) throw new Error("invalidStorage");
  return data;
}

export function saveUserData(data: UserData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ── Actions ──
export type CheckinStrain = Pick<Strain, "id" | "name" | "image"> & { type: Strain["type"] | "unknown" };

export function getSavedPlaces(entries: UserCheckin[]) {
  const places = new Map<string, { name: string; count: number; lastVisit: string; entries: UserCheckin[] }>();
  for (const entry of entries) {
    const name = entry.shopName?.trim().replace(/\s+/g, " ");
    if (!name) continue;
    const key = name.toLowerCase();
    const place = places.get(key);
    if (!place) places.set(key, { name, count: 1, lastVisit: entry.createdAt, entries: [entry] });
    else {
      place.count++;
      place.entries.push(entry);
      if (entry.createdAt > place.lastVisit) { place.lastVisit = entry.createdAt; place.name = name; }
    }
  }
  return Array.from(places.values()).sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
}

export function addCheckin(
  strain: CheckinStrain,
  rating: number,
  mood: string,
  review: string,
  shop?: { id?: string; name: string }
): { data: UserData; newAchievements: Achievement[] } {
  const data = readStoredUserData();
  const oldUnlocked = getUnlockedAchievements(data);

  const checkin: UserCheckin = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    strainId: strain.id,
    strainName: strain.name,
    strainImage: strain.image,
    strainType: strain.type,
    rating,
    mood,
    review,
    createdAt: new Date().toISOString(),
    ...(shop?.name.trim() ? { shopName: shop.name.trim().replace(/\s+/g, " ").slice(0, 100), ...(shop.id ? { shopId: shop.id } : {}) } : {}),
  };

  data.checkins.unshift(checkin);
  saveUserData(data);

  const newUnlocked = getUnlockedAchievements(data);
  const newAchievements = newUnlocked.filter(
    (a) => !oldUnlocked.find((o) => o.id === a.id)
  );

  return { data, newAchievements };
}

export function toggleFavorite(strainId: string): UserData {
  const data = readStoredUserData();
  const idx = data.favorites.indexOf(strainId);
  if (idx === -1) {
    data.favorites.push(strainId);
  } else {
    data.favorites.splice(idx, 1);
  }
  saveUserData(data);
  return data;
}

export function incrementScans(): { allowed: boolean; data: UserData } {
  const data = readStoredUserData();
  const today = new Date().toISOString().split("T")[0];

  if (data.scansDate !== today) {
    data.scansToday = 0;
    data.scansDate = today;
  }

  const limit = 5;
  if (data.scansToday >= limit) {
    return { allowed: false, data };
  }

  data.scansToday++;
  data.totalScans++;
  saveUserData(data);
  return { allowed: true, data };
}

export function getUnlockedAchievements(data: UserData): Achievement[] {
  return achievements.filter((a) => a.condition(data));
}

export function getUniqueStrainCount(data: UserData): number {
  return new Set(data.checkins.map((c) => c.strainId)).size;
}

export function toggleWishlist(strainId: string): UserData {
  const data = readStoredUserData();
  const idx = data.wishlist.indexOf(strainId);
  if (idx === -1) {
    data.wishlist.push(strainId);
  } else {
    data.wishlist.splice(idx, 1);
  }
  saveUserData(data);
  return data;
}

export interface TasteProfile {
  favoriteType: { type: string; pct: number } | null;
  topEffects: { name: string; count: number }[];
  topFlavors: { name: string; count: number }[];
  avgThc: number;
  avgRating: number;
  totalUnique: number;
}

export function getFlavorInsight(checkins: UserCheckin[], catalog: Strain[]) {
  const byId = new Map(catalog.map(s => [s.id, s]));
  const seen = new Set<string>();
  const flavors = new Map<string, number>();
  let highRated = 0;
  for (const entry of checkins) {
    const strain = byId.get(entry.strainId);
    if (!strain || seen.has(strain.id)) continue;
    seen.add(strain.id); // Journal entries are newest first; the latest rating wins.
    if (entry.rating < 4 || !strain.flavors.length) continue;
    highRated++;
    for (const f of new Set(strain.flavors.map(f => f.trim().toLowerCase()).filter(Boolean))) {
      flavors.set(f, (flavors.get(f) ?? 0) + 1);
    }
  }
  const top = [...flavors].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return seen.size >= 3 && top && top[1] >= 2 ? { flavor: top[0], count: top[1], total: highRated } : null;
}

export function getTasteProfile(data: UserData, allStrains: Strain[]): TasteProfile {
  const checkins = data.checkins;
  if (checkins.length === 0) {
    return { favoriteType: null, topEffects: [], topFlavors: [], avgThc: 0, avgRating: 0, totalUnique: 0 };
  }

  // Favorite type
  const typeCounts: Record<string, number> = {};
  checkins.filter((c) => c.strainType !== "unknown").forEach((c) => { typeCounts[c.strainType] = (typeCounts[c.strainType] || 0) + 1; });
  const topType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0];
  const favoriteType = topType ? { type: topType[0], pct: Math.round((topType[1] / checkins.length) * 100) } : null;

  // Top effects & flavors from checked-in strains
  const effectCounts: Record<string, number> = {};
  const flavorCounts: Record<string, number> = {};
  let thcSum = 0;
  let thcCount = 0;

  checkins.forEach((c) => {
    const strain = allStrains.find((s) => s.id === c.strainId);
    if (strain) {
      strain.effects.forEach((e) => { effectCounts[e] = (effectCounts[e] || 0) + 1; });
      strain.flavors.forEach((f) => { flavorCounts[f] = (flavorCounts[f] || 0) + 1; });
      thcSum += strain.thc;
      thcCount++;
    }
  });

  const topEffects = Object.entries(effectCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count }));
  const topFlavors = Object.entries(flavorCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count }));
  const avgThc = thcCount > 0 ? Math.round(thcSum / thcCount) : 0;
  const avgRating = checkins.length > 0 ? +(checkins.reduce((s, c) => s + c.rating, 0) / checkins.length).toFixed(1) : 0;
  const totalUnique = new Set(checkins.map((c) => c.strainId)).size;

  return { favoriteType, topEffects, topFlavors, avgThc, avgRating, totalUnique };
}

export function getScansRemaining(data: UserData): number {
  const today = new Date().toISOString().split("T")[0];
  if (data.scansDate !== today) return 5;
  return Math.max(0, 5 - data.scansToday);
}
