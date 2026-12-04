// Local-only transfer regression suite. Run with Node 22.6+ and --experimental-strip-types.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { getUserData, readStoredUserData, saveUserData, addCheckin, getSavedPlaces, incrementScans, toggleFavorite, toggleWishlist } from "../src/lib/store.ts";
import { MAX_BACKUP_BYTES, mergeJournal, parseJournal, serializeJournal } from "../src/lib/journal-backup.ts";

let storage;
beforeEach(() => {
  storage = new Map();
  globalThis.window = {};
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value),
  } });
});

function sample() {
  const strain = { id: "custom-test", name: "My find", type: "unknown", image: "M" };
  addCheckin(strain, 4, "focused", "My private note", { name: "Corner House" });
  const data = getUserData();
  return { ...data, favorites: ["gelato"], wishlist: ["og-kush"] };
}

test("versioned export and fresh-device restore preserve journal and places", () => {
  const source = sample();
  const file = serializeJournal(source);
  storage.clear();
  const target = getUserData();
  const { data, added } = mergeJournal(target, parseJournal(file));
  assert.deepEqual(added, { notes: 1, favorites: 1, wishlist: 1 });
  saveUserData(data);
  const reopened = readStoredUserData();
  assert.deepEqual(reopened.checkins, source.checkins);
  assert.equal(getSavedPlaces(reopened.checkins)[0].name, "Corner House");
  assert.deepEqual(reopened.favorites, source.favorites);
  assert.deepEqual(reopened.wishlist, source.wishlist);
  for (const key of ["isPro", "scansToday", "totalScans", "scansDate"]) assert.ok(!file.includes('"' + key + '"'));
});

test("legacy backup accepts a BOM and cannot transfer quota or paid access", () => {
  const legacy = { ...sample(), isPro: true, scansToday: 0, totalScans: 900 };
  const current = { ...getUserData(), scansToday: 4, totalScans: 10, isPro: false };
  const restored = mergeJournal(current, parseJournal("\uFEFF" + JSON.stringify(legacy))).data;
  for (const key of ["scansToday", "totalScans", "isPro", "scansDate"]) assert.equal(restored[key], current[key]);
});

test("same IDs keep the device copy; repeated visits with different IDs survive", () => {
  const current = sample();
  const [entry] = current.checkins;
  const older = { ...entry, id: "previous-visit", createdAt: "2025-06-08T00:00:00.000Z" };
  const imported = parseJournal(serializeJournal({ ...current, checkins: [{ ...entry, review: "Conflict" }, older, older] }));
  const merged = mergeJournal(current, imported);
  assert.equal(merged.added.notes, 1);
  assert.deepEqual(merged.data.checkins, [entry, older]);
  assert.deepEqual(mergeJournal(merged.data, imported).added, { notes: 0, favorites: 0, wishlist: 0 });
  assert.equal(current.checkins.length, 1);
});

test("invalid entries, unsupported versions and oversized files are rejected without partial writes", () => {
  const data = sample();
  const before = [...storage];
  const bad = { ...data, checkins: [data.checkins[0], { ...data.checkins[0], rating: 99 }] };
  for (const invalid of [JSON.stringify(bad), '{"version":2}', '{"checkins":[]}', "[", "x".repeat(MAX_BACKUP_BYTES + 1)])
    assert.throws(() => parseJournal(invalid));
  assert.deepEqual([...storage], before);
});

test("unreadable device data is never silently replaced by a restore or check-in", () => {
  storage.set("wizl-user-data", "truncated");
  assert.throws(readStoredUserData);
  assert.throws(() => addCheckin({ id: "x", name: "X", type: "unknown", image: "" }, 3, "", ""));
  assert.throws(incrementScans);
  assert.throws(() => toggleFavorite("gelato"));
  assert.throws(() => toggleWishlist("gelato"));
  assert.equal(storage.get("wizl-user-data"), "truncated");
});

test("preview does not write; confirmation re-reads current data and propagates storage failure", () => {
  const source = sample();
  const backup = parseJournal(serializeJournal(source));
  storage.clear();
  mergeJournal(readStoredUserData(), backup);
  assert.equal(storage.size, 0);
  addCheckin({ id: "local", name: "Local", type: "unknown", image: "" }, 3, "", "Saved after preview");
  const next = mergeJournal(readStoredUserData(), backup).data;
  assert.equal(next.checkins.length, 2);
  const before = [...storage];
  localStorage.setItem = () => { throw new Error("QuotaExceeded"); };
  assert.throws(() => saveUserData(next), /QuotaExceeded/);
  assert.deepEqual([...storage], before);
});
