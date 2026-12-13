import { lazy, Suspense, useState } from "react";
import {
  ArrowLeft,
  Download,
  Plus,
  Printer,
  Trash2,
  Upload,
  X,
  Eye,
  Save,
} from "lucide-react";
import {
  calculate,
  contact,
  item,
  money,
  status,
  statuses,
  templates,
  validate,
  validEmail,
  type Invoice,
  type Settings,
} from "./model";
const Preview = lazy(() => import("./Preview"));
const currencies = Intl.supportedValuesOf("currency");
type Change<T> = (v: Partial<T>) => void;
function Field({
  label,
  value,
  on,
  type = "text",
  wide = false,
  list,
}: {
  label: string;
  value: string;
  on: (v: string) => void;
  type?: string;
  wide?: boolean;
  list?: string;
}) {
  const props = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      on(e.target.value),
  };
  return (
    <label className={wide ? "wide" : ""}>
      {label}
      {type === "area" ? (
        <textarea {...props} />
      ) : (
        <input
          {...props}
          list={list}
          type={type === "decimal" ? "text" : type}
          inputMode={type === "decimal" ? "decimal" : undefined}
        />
      )}
    </label>
  );
}
function Select({
  label,
  value,
  on,
  options,
}: {
  label: string;
  value: string;
  on: (v: string) => void;
  options: string[];
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => on(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
async function readLogo(file: File) {
  const bitmap = await createImageBitmap(file);
  const c = document.createElement("canvas"),
    s = Math.min(1, 500 / Math.max(bitmap.width, bitmap.height));
  c.width = Math.max(1, bitmap.width * s);
  c.height = Math.max(1, bitmap.height * s);
  c.getContext("2d")!.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  return c.toDataURL();
}
export function Contact({
  value,
  on,
}: {
  value: Settings["business"] | typeof contact;
  on: Change<Settings["business"]>;
}) {
  const biz = "logo" in value;
  return (
    <div className="grid">
      {biz && (
        <div className="wide row">
          {value.logo && (
            <>
              <img className="logo" src={value.logo} />
              <button aria-label="Remove logo" onClick={() => on({ logo: "" })}>
                <X />
              </button>
            </>
          )}
          <label className="btn">
            <Upload />
            Upload logo
            <input
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f)
                  try {
                    on({ logo: await readLogo(f) });
                  } catch {
                    alert("Choose a PNG, JPEG or WebP image.");
                  }
              }}
            />
          </label>
        </div>
      )}
      <Field
        wide
        label={biz ? "Business name *" : "Client name *"}
        value={value.name}
        on={(name) => on({ name })}
      />
      <Field
        label="Email address"
        value={value.email}
        type="email"
        on={(email) => on({ email })}
      />
      <Field label="Phone" value={value.phone} on={(phone) => on({ phone })} />
      <Field
        wide
        type="area"
        label="Address"
        value={value.address}
        on={(address) => on({ address })}
      />
      {biz && (
        <Field
          label="Website"
          value={value.website}
          on={(website) => on({ website })}
        />
      )}
      <Field
        label={biz ? "Tax registration number" : "Tax ID"}
        value={value.taxId}
        on={(taxId) => on({ taxId })}
      />
    </div>
  );
}
type EditableItem = typeof item & { currency?: string };
export function ItemFields({
  value,
  on,
  products,
}: {
  value: EditableItem;
  on: Change<EditableItem>;
  products?: (typeof item)[];
}) {
  return (
    <div className="grid">
      <Field
        wide
        label="Product or service *"
        list={products ? "products" : undefined}
        value={value.name}
        on={(name) => on(products?.find((x) => x.name === name) ?? { name })}
      />
      <Field
        wide
        label="Description"
        type={products ? "text" : "area"}
        value={value.description}
        on={(description) => on({ description })}
      />
      {value.currency ? (
        <Select
          label="Currency"
          options={currencies}
          value={value.currency}
          on={(currency) => on({ currency })}
        />
      ) : (
        <Field
          label="Quantity *"
          type="decimal"
          value={value.qty}
          on={(qty) => on({ qty })}
        />
      )}
      <Field
        label="Unit price *"
        type="decimal"
        value={value.price}
        on={(price) => on({ price })}
      />
      <Field
        label="Tax %"
        type="decimal"
        value={value.tax}
        on={(tax) => on({ tax })}
      />
      <Field
        label="Discount %"
        type="decimal"
        value={value.discount}
        on={(discount) => on({ discount })}
      />
    </div>
  );
}
function Preferences({ v, on }: { v: Settings; on: Change<Settings> }) {
  return (
    <div className="grid">
      <Select
        label="Currency"
        options={currencies}
        value={v.currency}
        on={(currency) => on({ currency })}
      />
      <Select
        label="Template"
        options={templates}
        value={v.template}
        on={(template) => on({ template })}
      />
    </div>
  );
}
function Terms({ v, on }: { v: Settings; on: Change<Settings> }) {
  return (
    <div className="grid">
      <Field
        label="Payment method"
        list="methods"
        value={v.method}
        on={(method) => on({ method })}
      />
      <datalist id="methods">
        {["Bank transfer", "Cash", "Card", "PayPal", "Check"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </datalist>
      <Field
        label="Signature (typed)"
        value={v.signature}
        on={(signature) => on({ signature })}
      />
      <Field
        label="Payment instructions"
        wide
        type="area"
        value={v.instructions}
        on={(instructions) => on({ instructions })}
      />
      <Field
        label="Notes"
        type="area"
        value={v.notes}
        on={(notes) => on({ notes })}
      />
      <Field
        label="Terms & conditions"
        type="area"
        value={v.terms}
        on={(terms) => on({ terms })}
      />
    </div>
  );
}
export function SettingsForm({
  initial,
  save,
}: {
  initial: Settings;
  save: (v: Settings) => void;
}) {
  const [v, set] = useState(initial);
  const change: Change<Settings> = (p) => set((x) => ({ ...x, ...p }));
  return (
    <div className="panel form">
      <h2>Business information</h2>
      <Contact
        value={v.business}
        on={(p) => change({ business: { ...v.business, ...p } })}
      />
      <h2>Invoice defaults</h2>
      <Preferences v={v} on={change} />
      <Terms v={v} on={change} />
      <button
        className="primary"
        onClick={() =>
          !validEmail(v.business.email)
            ? alert("Check your email address.")
            : save(v)
        }
      >
        <Save />
        Save settings
      </button>
    </div>
  );
}
export function Paper({ v }: { v: Invoice }) {
  return (
    <Suspense fallback="Loading invoice…">
      <Preview invoice={v} />
    </Suspense>
  );
}
export function Editor({
  initial,
  catalog,
  save,
  back,
  output,
  notify,
}: {
  initial: Invoice;
  catalog: import("./catalog").Store;
  save: (i: Invoice, remember: boolean) => void;
  back: () => void;
  output: (i: Invoice, print: boolean) => void;
  notify: (s: string) => void;
}) {
  const [v, set] = useState(initial),
    [remember, check] = useState(false),
    [full, expand] = useState(false);
  const change: Change<Invoice> = (p) => set((x) => ({ ...x, ...p }));
  const calc = calculate(v),
    cash = (n: Parameters<typeof money>[0]) => money(n, v.currency);
  const act = (action: "save" | "draft" | "pdf" | "print") => {
    const data = {
      ...v,
      number: v.number.trim(),
      status: action === "draft" ? "Draft" : v.status,
    };
    const error = validate(data, catalog.records);
    if (error) return notify(error);
    if (action === "save" || action === "draft") save(data, remember);
    else output(data, action === "print");
  };
  const clients = catalog.clients;
  const products = catalog.products
    .filter((x) => x.currency === v.currency)
    .map(({ currency, ...x }) => x);
  return (
    <>
      <div className="heading">
        <div className="row">
          <button
            aria-label="Back"
            onClick={() => {
              if (initial === v || confirm("Discard unsaved invoice changes?"))
                back();
            }}
          >
            <ArrowLeft />
          </button>
          <h1>
            {catalog.records.some((x) => x.id === v.id) ? "Edit" : "New"}{" "}
            invoice
          </h1>
        </div>
        <div className="row">
          <button onClick={() => act("draft")}>Save draft</button>
          <button className="primary" onClick={() => act("save")}>
            <Save />
            Save invoice
          </button>
        </div>
      </div>
      <div className="editor">
        <div className="form panel">
          <h2>Invoice details</h2>
          <div className="grid">
            <Field
              label="Invoice number *"
              value={v.number}
              on={(number) => change({ number })}
            />
            <Select
              label="Status"
              options={statuses}
              value={v.status}
              on={(status) =>
                change({
                  status,
                  paid: status === "Paid" || v.status === "Paid" ? "0" : v.paid,
                })
              }
            />
            <Field
              label="Issue date *"
              type="date"
              value={v.issue}
              on={(issue) => change({ issue })}
            />
            <Field
              label="Due date *"
              type="date"
              value={v.due}
              on={(due) => change({ due })}
            />
            <Field
              label="Purchase order number"
              value={v.po}
              on={(po) => change({ po })}
            />
            <label>
              Effective status<strong>{status(v, calc)}</strong>
            </label>
          </div>
          <Preferences v={v} on={change} />
          <details open={!initial.business.name}>
            <summary>Business information</summary>
            <Contact
              value={v.business}
              on={(p) => change({ business: { ...v.business, ...p } })}
            />
            <label className="row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => check(e.target.checked)}
              />
              Remember business for future invoices
            </label>
          </details>
          <h2>Client information</h2>
          {!!clients.length && (
            <select
              aria-label="Choose client"
              value=""
              onChange={(e) => change({ client: clients[+e.target.value] })}
            >
              <option disabled value="">
                Choose existing client
              </option>
              {clients.map((c, k) => (
                <option value={k} key={k}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <Contact
            value={v.client}
            on={(p) => change({ client: { ...v.client, ...p } })}
          />
          <h2>Products & services</h2>
          {v.items.map((it, k) => {
            const lineTotal = cash(calc.lines[k]);
            const update = (p: Partial<typeof item>) =>
              change({
                items: v.items.map((x, j) => (k === j ? { ...x, ...p } : x)),
              });
            return (
              <div className="line" key={k}>
                <div className="between">
                  <b>Item {k + 1}</b>
                  <button
                    disabled={v.items.length === 1}
                    aria-label="Remove item"
                    onClick={() =>
                      change({ items: v.items.filter((_, j) => j !== k) })
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
                <ItemFields value={it} products={products} on={update} />
                <b className="amount" key={lineTotal}>
                  Line total {lineTotal}
                </b>
              </div>
            );
          })}
          <datalist id="products">
            {products.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </datalist>
          <button onClick={() => change({ items: [...v.items, item] })}>
            <Plus />
            Add item
          </button>
          <h2>Totals</h2>
          <div className="grid">
            <Field
              label="Overall discount %"
              type="decimal"
              value={v.discount}
              on={(discount) => change({ discount })}
            />
            <Field
              label="Shipping / charges"
              type="decimal"
              value={v.shipping}
              on={(shipping) => change({ shipping })}
            />
            {v.status !== "Paid" && (
              <Field
                label="Amount paid"
                type="decimal"
                value={v.paid}
                on={(paid) => change({ paid })}
              />
            )}
          </div>
          {calc.rows.map(([s, n]) => (
            <div key={s} className="between">
              <span>{s}</span>
              <b className="amount" key={n.toString()}>
                {cash(n)}
              </b>
            </div>
          ))}
          <h2>Payment & notes</h2>
          <Terms v={v} on={change} />
          <button className="primary" onClick={() => act("save")}>
            Save invoice
          </button>
        </div>
        <div className={"preview " + (full ? "full" : "")}>
          <div className="between">
            <h2>Live preview</h2>
            <div className="row">
              <button
                aria-label={full ? "Close preview" : "Expand preview"}
                onClick={() => expand(!full)}
              >
                {full ? <X /> : <Eye />}
              </button>
              <button aria-label="Print" onClick={() => act("print")}>
                <Printer />
              </button>
              <button onClick={() => act("pdf")}>
                <Download />
                PDF
              </button>
            </div>
          </div>
          <Paper v={v} />
        </div>
      </div>
    </>
  );
}
