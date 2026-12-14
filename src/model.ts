import { Decimal as D } from "decimal.js";
D.set({ precision: 40 });
export const date = (offset = 0, base = new Date()) => {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export const fmt = (v: string) =>
  v
    ? new Date(v + "T12:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "-";
export const statuses = ["Draft", "Unpaid", "Paid", "Overdue"];
export const templates = [
  "Modern",
  "Minimal",
  "Corporate",
  "Elegant",
  "Creative",
];
export const contact = {
  name: "",
  email: "",
  address: "",
  phone: "",
  taxId: "",
};
export const item = {
  name: "",
  description: "",
  qty: "1",
  price: "",
  tax: "0",
  discount: "0",
};
export const defaults = {
  business: { ...contact, logo: "", website: "" },
  currency: "USD",
  template: "Modern",
  method: "Bank transfer",
  instructions: "",
  notes: "",
  terms: "",
  signature: "",
};
export type Settings = typeof defaults;
export const invoiceNumber = (n: number) => "INV-" + String(n).padStart(4, "0");
export function fresh(number: number, prefs = defaults) {
  return {
    ...prefs,
    id: crypto.randomUUID(),
    client: contact,
    number: invoiceNumber(number),
    issue: date(),
    due: date(14),
    po: "",
    status: "Unpaid",
    items: [item],
    discount: "0",
    shipping: "0",
    paid: "0",
  };
}
export type Invoice = ReturnType<typeof fresh>;
const formats = new Map<string, Intl.NumberFormat>();
function format(c: string) {
  if (!formats.has(c))
    formats.set(
      c,
      new Intl.NumberFormat("en-US", { style: "currency", currency: c }),
    );
  return formats.get(c)!;
}
export function money(n: D.Value, c = "USD") {
  const formatter = format(c);
  // Intl accepts decimal strings without passing large totals through floating point.
  const exact = formatter.format as (value: string | number) => string;
  return exact(
    new D(n).toFixed(formatter.resolvedOptions().maximumFractionDigits),
  );
}
export const amount = (s: string) => new D(/^\d*\.?\d+$/.test(s) ? s : 0);
export function calculate(i: Invoice) {
  const digits =
    format(i.currency).resolvedOptions().maximumFractionDigits ?? 2;
  const round = (value: D) => value.toDecimalPlaces(digits);
  const pct = (s: string) => D.min(100, amount(s)).div(100);
  const discountRate = pct(i.discount);
  let subtotal = new D(0),
    discounts = new D(0),
    overall = new D(0),
    tax = new D(0);
  const lines = i.items.map((it) => {
    const gross = round(amount(it.price).times(amount(it.qty)));
    const cut = round(gross.times(pct(it.discount)));
    subtotal = subtotal.plus(gross);
    discounts = discounts.plus(cut);
    // Allocate the invoice discount cumulatively so lines reconcile to the cent.
    const target = round(subtotal.minus(discounts).times(discountRate));
    const net = gross.minus(cut).minus(target.minus(overall));
    overall = target;
    const vat = round(net.times(pct(it.tax)));
    tax = tax.plus(vat);
    return net.plus(vat);
  });
  const shipping = round(amount(i.shipping));
  const total = subtotal
    .minus(discounts)
    .minus(overall)
    .plus(tax)
    .plus(shipping);
  const paid = i.status === "Paid" ? total : round(amount(i.paid));
  const balance = total.minus(paid);
  return {
    lines,
    total,
    paid,
    balance,
    rows: [
      ["Subtotal", subtotal],
      ["Item discounts", discounts.neg()],
      ["Overall discount (" + (i.discount || 0) + "%)", overall.neg()],
      ["Tax", tax],
      ["Shipping / charges", shipping],
      ["Grand total", total],
      ["Amount paid", paid],
      ["Balance due", balance],
    ] as [string, D][],
  };
}
export function status(i: Invoice, totals?: ReturnType<typeof calculate>) {
  if (i.status === "Draft" || i.status === "Paid") return i.status;
  const t = totals ?? calculate(i);
  if (t.total.gt(0) && t.balance.eq(0)) return "Paid";
  return i.due && i.due < date() ? "Overdue" : i.status;
}
export function validate(i: Invoice, all: Invoice[]) {
  if (!i.number.trim()) return "Enter an invoice number.";
  if (
    all.some(
      (r) =>
        r.id !== i.id &&
        r.number.toLowerCase() === i.number.trim().toLowerCase(),
    )
  )
    return "This invoice number is already in use.";
  if (i.issue && i.due && i.issue > i.due)
    return "Due date must be on or after the issue date.";
  const error = validateAmounts(i);
  if (error) return error;
  if (calculate(i).balance.lt(0)) return "Payment exceeds the total.";
  if (i.status === "Draft") return "";
  if (!i.business.name.trim() || !i.client.name.trim())
    return "Enter both business and client names.";
  if (!i.issue || !i.due) return "Choose issue and due dates.";
  if (i.items.some(incompleteItem))
    return "Each item needs a name, quantity above zero and unit price.";
  if ([i.business, i.client].some((c) => !validEmail(c.email)))
    return "Check the email addresses.";
  return "";
}

export function validateAmounts(
  i: Pick<Invoice, "items" | "discount" | "shipping" | "paid">,
) {
  const valid = (s: string) =>
    !s || /^(?:\d{1,12}(?:\.\d{1,6})?|\.\d{1,6})$/.test(s);
  if (
    ![
      i.discount,
      i.shipping,
      i.paid,
      ...i.items.flatMap((x) => [x.tax, x.discount, x.qty, x.price]),
    ].every(valid)
  )
    return "Use positive numbers or zero, with up to 12 whole and 6 decimal digits.";
  if (
    +i.discount > 100 ||
    i.items.some((x) => +x.discount > 100 || +x.tax > 100)
  )
    return "Percentages must be between 0 and 100.";
  return "";
}
export const incompleteItem = (x: typeof item) =>
  !x.name.trim() || !x.price || +x.qty <= 0;
export const validEmail = (s: string) =>
  !s || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
