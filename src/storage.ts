import { blank, migrate, type Store } from "./catalog";
import type { Invoice } from "./model";
export const key = "invoxa-v1";
export function load(): Store {
  const data = localStorage.getItem(key);
  if (!data) return blank();
  const { logos = [], ...saved } = JSON.parse(data);
  const restore = (b: Store["settings"]["business"]) => {
    if (typeof b.logo === "number") b.logo = logos[b.logo] ?? "";
  };
  restore(saved.settings.business);
  saved.records.forEach((r: Invoice) => restore(r.business));
  if (!saved.clients || "samples" in saved) {
    const clean = migrate(saved);
    try {
      localStorage.setItem(key, serialize(clean));
    } catch {
      /* A later save will retry. */
    }
    return clean;
  }
  return saved;
}
// Keep one copy of each image while preserving historical invoice branding.
export function serialize(store: Store) {
  const logos: string[] = [];
  const pack = (b: Store["settings"]["business"]) => {
    if (!b.logo) return b;
    if (!logos.includes(b.logo)) logos.push(b.logo);
    return { ...b, logo: logos.indexOf(b.logo) };
  };
  return JSON.stringify({
    ...store,
    settings: { ...store.settings, business: pack(store.settings.business) },
    records: store.records.map((r) => ({ ...r, business: pack(r.business) })),
    logos,
  });
}
