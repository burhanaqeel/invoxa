import {
  contact,
  item,
  defaults,
  type Invoice,
  type Settings,
} from "./model.ts";
export type Client = typeof contact;
export type Product = typeof item & { currency: string };
export type Store = {
  records: Invoice[];
  settings: Settings;
  next: number;
  clients: Client[];
  products: Product[];
};
export const blank = (): Store => ({
  records: [],
  settings: defaults,
  next: 1,
  clients: [],
  products: [],
});
export function identity(e: Client | Product) {
  return JSON.stringify([
    e.name.trim().toLowerCase(),
    "currency" in e ? e.currency : "",
  ]);
}
export function remember(
  store: Pick<Store, "clients" | "products">,
  invoice: Invoice,
  previous?: Invoice,
) {
  // Existing directory prices and addresses must survive edits to historical invoices.
  const clients = [...store.clients],
    products = [...store.products];
  const add = <T extends Client | Product>(list: T[], entry: T) => {
    if (entry.name.trim() && !list.some((x) => identity(x) === identity(entry)))
      list.push(entry);
  };
  if (!previous || identity(previous.client) !== identity(invoice.client))
    add(clients, invoice.client);
  const existing = new Set(
    previous?.items
      .filter((x) => x.price)
      .map((x) => identity({ ...x, currency: previous.currency })),
  );
  for (const x of invoice.items) {
    const product = { ...x, qty: "1", currency: invoice.currency };
    if (x.price && !existing.has(identity(product))) add(products, product);
  }
  return { clients, products };
}
export function migrate(
  old: Pick<Store, "records" | "next" | "settings">,
): Store {
  const clean = blank();
  clean.settings = old.settings;
  clean.records = old.records.flatMap(
    (record: Invoice & { sample?: boolean }) => {
      const { sample, ...real } = record;
      return sample === true ? [] : [real];
    },
  );
  // The previous empty workspace reserved numbers through 1060.
  clean.next = clean.records.length || old.next !== 1061 ? old.next : 1;
  for (const record of clean.records)
    Object.assign(clean, remember(clean, record));
  return clean;
}
