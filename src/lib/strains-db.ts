import { strains as originals } from "@/data/strains";
import type { Strain, StrainType } from "@/types";

const colors = { sativa: "#eab308", indica: "#8b5cf6", hybrid: "#34d399" };
const normalize = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

async function loadBook() {
  const rows = (await import("@/data/published-book.json")).default;
  const byId = new Map(originals.map(s => [s.id, s]));
  for (const r of rows) {
    if (byId.has(r.id)) continue;
    const type = r.type as StrainType;
    byId.set(r.id, {
      ...r, type, thc: 0, cbd: 0, rating: 0, reviewCount: 0,
      image: r.name.charAt(0), color: colors[type], breeder: "", floweringTime: "",
      bestFor: [], terpenes: [], origin: "", aka: [], funFact: "",
    });
  }
  const all = Array.from(byId.values());
  const byName = new Map<string, Strain[]>();
  for (const strain of all) {
    const name = normalize(strain.name);
    const group = byName.get(name);
    if (group) group.push(strain); else byName.set(name, [strain]);
  }
  return { all, byId, byName };
}

let book: ReturnType<typeof loadBook> | undefined;
const getBook = () => book ??= loadBook().catch(error => { book = undefined; throw error; });

export async function fetchStrains() { return (await getBook()).all; }

export async function fetchStrainById(id: string) {
  const { byId } = await getBook();
  if (byId.has(id)) return byId.get(id)!;
  try { return byId.get(decodeURIComponent(id)) ?? null; } catch { return null; }
}

export async function findNameMatches(name: string) {
  return (await getBook()).byName.get(normalize(name)) ?? [];
}

export async function findStrainByName(name: string) {
  const matches = await findNameMatches(name);
  return matches.length === 1 ? matches[0] : null;
}

export async function searchStrains(query: string) {
  const q = normalize(query);
  return (await fetchStrains()).filter(s => normalize(s.name).includes(q) ||
    s.flavors.some(f => normalize(f).includes(q)));
}
