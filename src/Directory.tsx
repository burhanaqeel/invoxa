import { useState } from "react";
import { Pencil, Trash2, Plus } from "lucide-react";
import { type Store, type Product, type Client, identity } from "./catalog";
import { Contact, ItemFields } from "./Forms";
import { Welcome } from "./Welcome";
import {
  item,
  contact,
  money,
  validateAmounts,
  incompleteItem,
  validEmail,
  type Invoice,
} from "./model";
export function Directory({
  kind,
  db,
  commit,
  start,
}: {
  kind: "Clients" | "Products";
  db: Store;
  commit: (d: Store, s: string) => boolean;
  start: (p: Partial<Invoice>) => void;
}) {
  const clients = kind === "Clients";
  const list = clients ? db.clients : db.products;
  const title = clients ? "client" : "product";
  const [edit, set] = useState<{ index: number; value: Product | Client }>();
  const [error, warn] = useState("");
  function open(index = -1) {
    warn("");
    set({
      index,
      value:
        list[index] ??
        (clients ? contact : { ...item, currency: db.settings.currency }),
    });
  }
  function save() {
    if (!edit) return;
    const value = { ...edit.value, name: edit.value.name.trim() };
    if (!value.name) return warn("Enter a name.");
    if (
      list.some(
        (entry, j) => j !== edit.index && identity(entry) === identity(value),
      )
    )
      return warn("This name is already in use.");
    if ("currency" in value) {
      const error = validateAmounts({
        items: [value],
        discount: "",
        shipping: "",
        paid: "",
      });
      if (error) return warn(error);
      if (incompleteItem(value)) return warn("Enter a unit price.");
    } else if (!validEmail(value.email))
      return warn("Check your email address.");
    const next = { ...db };
    if ("currency" in value)
      next.products = [
        value,
        ...db.products.filter((_, j) => j !== edit.index),
      ];
    else
      next.clients = [value, ...db.clients.filter((_, j) => j !== edit.index)];
    if (commit(next, clients ? "Client saved" : "Product saved"))
      set(undefined);
  }
  function remove(index: number) {
    if (
      !confirm(
        "Remove " +
          list[index].name +
          " from the directory? Saved invoices will be kept.",
      )
    )
      return;
    const next = { ...db };
    if (clients) next.clients = db.clients.filter((_, k) => k !== index);
    else next.products = db.products.filter((_, k) => k !== index);
    commit(next, "Removed from directory");
  }
  if (edit) {
    const value = edit.value;
    function update(p: Partial<Client & Product>) {
      set((x) => x && { ...x, value: { ...x.value, ...p } });
      warn("");
    }
    return (
      <div className="panel form">
        <h2>
          {edit.index < 0 ? "Add" : "Edit"} {title}
        </h2>
        {"currency" in value ? (
          <ItemFields value={value} on={update} />
        ) : (
          <Contact value={value} on={update} />
        )}
        {error && <span role="alert">{error}</span>}
        <div className="row">
          <button className="primary" onClick={save}>
            Save {title}
          </button>
          <button onClick={() => set(undefined)}>Cancel</button>
        </div>
      </div>
    );
  }
  if (!list.length) return <Welcome kind={kind} action={() => open()} />;
  return (
    <>
      <button className="primary" onClick={() => open()}>
        <Plus />
        Add {title}
      </button>
      <div className="directory">
        {list.map((x, k) => (
          <div className="panel" key={identity(x)}>
            <b>{x.name}</b>
            <p>
              {"currency" in x
                ? money(x.price, x.currency)
                : x.email || x.phone || x.address}
            </p>
            <div className="row">
              <button
                onClick={() => {
                  if ("currency" in x) {
                    const { currency, ...line } = x;
                    start({ currency, items: [line] });
                  } else start({ client: x });
                }}
              >
                <Plus />
                New invoice
              </button>
              <button aria-label={"Edit " + x.name} onClick={() => open(k)}>
                <Pencil />
              </button>
              <button aria-label={"Remove " + x.name} onClick={() => remove(k)}>
                <Trash2 />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
