import { afterEach, expect, test } from "vitest";
import { addCheckin, getFlavorInsight, getSavedPlaces, getUniqueStrainCount, getUserData } from "@/lib/store";

import { strains } from "@/data/strains";

afterEach(() => localStorage.clear());

test("a private journal preserves repeat entries and unlisted names", () => {
  const gelato = { id: "gelato", name: "Gelato", image: "", type: "hybrid" } as const;
  for (let i = 0; i < 11; i++) {
    addCheckin(gelato, 4, "relaxed", "Visit " + i);
  }
  addCheckin({ id: "custom-midnight", name: "Midnight", image: "", type: "unknown" }, 3, "curious", "My first note");

  const data = getUserData();
  expect(data.checkins).toHaveLength(12);
  expect(getUniqueStrainCount(data)).toBe(2);
  expect(data.checkins[0]).toMatchObject({ strainName: "Midnight", strainType: "unknown", mood: "curious", rating: 3, review: "My first note" });
  expect(data.checkins[1].review).toBe("Visit 10");
  expect(data.checkins[11].review).toBe("Visit 0");
});

test("place history merges repeat visits and skips entries without a place", () => {
  const strain = { id: "gelato", name: "Gelato", image: "", type: "hybrid" } as const;
  addCheckin(strain, 4, "", "", { name: "  Corner  House " });
  addCheckin(strain, 4, "", "", { id: "legacy", name: "corner house" });
  addCheckin(strain, 3, "", "");
  const { checkins } = getUserData();
  expect(getSavedPlaces(checkins)).toHaveLength(1);
  expect(getSavedPlaces(checkins)[0].count).toBe(2);
  expect(checkins[0]).not.toHaveProperty("shopName");
  expect(checkins[2].shopName).toBe("Corner House");
});

test("personal flavor insight needs distinct records and respects the latest score", () => {
  const catalog = strains.slice(0, 3).map(s => ({ ...s, flavors: ["Citrus", "citrus"] }));
  const rate = (i: number, score: number) => addCheckin(catalog[i], score, "", "");
  rate(0, 4); rate(0, 5); rate(1, 5);
  expect(getFlavorInsight(getUserData().checkins, catalog)).toBeNull();
  rate(2, 3);
  expect(getFlavorInsight(getUserData().checkins, catalog)).toEqual({ flavor: "citrus", count: 2, total: 2 });
  rate(0, 2);
  expect(getFlavorInsight(getUserData().checkins, catalog)).toBeNull();
});
