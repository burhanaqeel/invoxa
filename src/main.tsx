import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  FileText,
  Users,
  Package,
  Settings,
  Menu,
  Moon,
  Sun,
  X,
  Download,
  Printer,
  Copy,
  Trash2,
  Pencil,
  Eye,
  CircleHelp,
  ChevronRight,
  CheckCheck,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { Dashboard, Badge } from "./Dashboard";
import { Editor, SettingsForm, Paper } from "./Forms";
import { fresh, invoiceNumber, status, type Invoice } from "./model";
import { remember, type Store } from "./catalog";
import { Directory } from "./Directory";
import { key, load, serialize } from "./storage";
const nav = [
  ["Dashboard", LayoutDashboard, "Menu"],
  ["Invoices", FileText],
  ["Clients", Users],
  ["Products", Package],
  ["Settings", Settings, "System"],
  ["Help center", CircleHelp],
] as const;
type Page = (typeof nav)[number][0];
const invoiceActions = [
  ["View", Eye],
  ["Edit", Pencil],
  ["Duplicate", Copy],
  ["Download PDF", Download],
  ["Print", Printer],
  ["Mark paid", CheckCheck],
  ["Delete", Trash2],
] as const;
type InvoiceAction = (typeof invoiceActions)[number][0] | "Actions";
function Modal({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal">{children}</div>
    </dialog>
  );
}
function useTheme() {
  const root = document.documentElement;
  const [theme, setTheme] = useState(root.dataset.theme);
  const timer = useRef(0);
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      const saved = localStorage.getItem("invoxa-theme");
      setTheme(
        saved === "dark" || saved === "light"
          ? saved
          : system.matches
            ? "dark"
            : "light",
      );
    };
    system.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      system.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    if (root.dataset.theme === theme) return;
    root.classList.add("switching");
    root.dataset.theme = theme;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => root.classList.remove("switching"),
      300,
    );
  }, [root, theme]);
  const choose = (mode: "light" | "dark") => {
    setTheme(mode);
    localStorage.setItem("invoxa-theme", mode);
  };
  return { dark: theme === "dark", choose };
}
function App() {
  const { dark, choose } = useTheme();
  const [db, set] = useState(load),
    [page, go] = useState<Page>("Dashboard"),
    [menu, toggle] = useState(false),
    [edit, editor] = useState<Invoice>(),
    [modal, show] = useState<{ action: "View" | "Actions"; r: Invoice }>(),
    [msg, say] = useState("");
  const version = useRef(localStorage.getItem(key)),
    timer = useRef(0);
  const notify = (s: string) => {
    say(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 4000);
  };
  const commit = (next: Store, s: string) => {
    try {
      if (localStorage.getItem(key) !== version.current) {
        notify("Storage changed in another tab. Reload before saving.");
        return false;
      }
      const raw = serialize(next);
      localStorage.setItem(key, raw);
      version.current = raw;
      set(next);
      notify(s);
      return true;
    } catch {
      notify("Could not save. Check browser storage space and permissions.");
      return false;
    }
  };
  const navigate = (p: Page) => {
    if (edit && !confirm("Discard unsaved invoice changes?")) return;
    editor(undefined);
    go(p);
    toggle(false);
    window.scrollTo(0, 0);
  };
  const start = (v: Invoice) => {
    editor(v);
    show(undefined);
    window.scrollTo(0, 0);
  };
  const create = () => {
    let n = db.next;
    const used = new Set(db.records.map((r) => r.number.toUpperCase()));
    while (used.has(invoiceNumber(n))) n++;
    return fresh(n, db.settings);
  };
  const save = (v: Invoice, rememberBusiness = false) => {
    const previous = db.records.find((x) => x.id === v.id);
    const next = {
      ...db,
      ...remember(db, v, previous),
      next: db.next + (previous ? 0 : 1),
      records: [v, ...db.records.filter((x) => x.id !== v.id)],
      settings: rememberBusiness
        ? { ...db.settings, business: v.business }
        : db.settings,
    };
    if (
      commit(
        next,
        previous
          ? "Invoice updated"
          : v.status === "Draft"
            ? "Draft saved"
            : "Invoice created",
      )
    ) {
      show(undefined);
      editor(undefined);
      go("Invoices");
      window.scrollTo(0, 0);
    }
  };
  const output = async (v: Invoice, print: boolean) => {
    try {
      const blob = await (await import("./pdf")).pdf(v);
      const url = URL.createObjectURL(blob);
      if (print) {
        const frame = document.createElement("iframe");
        frame.style.cssText =
          "position:fixed;left:-200vw;top:0;width:900px;height:1100px";
        frame.onload = () => {
          try {
            frame.contentWindow!.print();
          } catch {
            notify("Print unavailable. Download and print the PDF instead.");
          }
        };
        frame.src = url;
        document.body.append(frame);
        setTimeout(() => frame.remove(), 180000);
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = v.number.replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf";
        a.click();
        notify("PDF downloaded");
      }
      setTimeout(() => URL.revokeObjectURL(url), 180000);
    } catch (e) {
      console.error(e);
      notify("Could not generate PDF. Check invoice data.");
    }
  };
  const action = (a: InvoiceAction, r: Invoice) => {
    if (a === "Edit") return start(r);
    if (a === "Duplicate") {
      const next = create();
      return start({
        ...r,
        id: next.id,
        number: next.number,
        issue: next.issue,
        due: next.due,
        status: "Draft",
        paid: "0",
      });
    }
    if (a === "Download PDF" || a === "Print")
      return void output(r, a === "Print");
    if (a === "Mark paid") return save({ ...r, status: "Paid", paid: "0" });
    if (a === "Delete") {
      if (
        confirm("Delete " + r.number + " permanently?") &&
        commit(
          { ...db, records: db.records.filter((x) => x.id !== r.id) },
          "Invoice deleted",
        )
      )
        show(undefined);
      return;
    }
    show({ action: a, r });
  };
  const modalStatus = modal ? status(modal.r) : "";
  const name = db.settings.business.name || "My workspace";
  return (
    <>
      <header>
        <button
          className="plain"
          onClick={() => toggle(true)}
          aria-label="Menu"
        >
          <Menu />
        </button>
        Invoxa
        <button
          className="plain theme-toggle"
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => choose(dark ? "light" : "dark")}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      {menu && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={menu ? "visible" : ""}>
        <div className="word">
          <svg width="34" height="36" viewBox="0 0 34 36">
            <path fill="#947cff" d="M3 8 22 1v24L3 32Z" />
            <path fill="#5f42ed" d="m10 12 21-8v24l-21 8Z" />
            <path fill="white" d="m15 17 11-4v3l-11 4zm0 6 8-3v3l-8 3z" />
          </svg>
          Invoxa
        </div>
        <nav>
          {nav.map(([n, Icon, section]) => {
            return (
              <div key={n}>
                {section && <small>{section}</small>}
                <button
                  onClick={() => navigate(n)}
                  className={page === n ? "active" : ""}
                >
                  <Icon />
                  {n}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="bottom">
          <div className="themes" role="group" aria-label="Color theme">
            <button aria-pressed={!dark} onClick={() => choose("light")}>
              <Sun />
              Light
            </button>
            <button aria-pressed={dark} onClick={() => choose("dark")}>
              <Moon />
              Dark
            </button>
          </div>
          <button className="profile" onClick={() => navigate("Settings")}>
            <span className="avatar">
              {name
                .split(" ")
                .slice(0, 2)
                .map((x) => x[0])
                .join("")
                .toUpperCase()}
            </span>
            <span>
              <b>{name}</b>
              <small>Local workspace</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      <main key={page}>
        {edit ? (
          <Editor
            initial={edit}
            catalog={db}
            save={save}
            back={() => editor(undefined)}
            output={output}
            notify={notify}
          />
        ) : page === "Dashboard" || page === "Invoices" ? (
          <Dashboard
            preferred={db.settings.currency}
            dashboard={page === "Dashboard"}
            data={db.records}
            settings={() => navigate("Settings")}
            newInvoice={() => start(create())}
            action={action}
          />
        ) : (
          <>
            <div className="heading">
              <div>
                <h1>{page}</h1>
                <p>
                  {page === "Settings"
                    ? "Set defaults for new invoices."
                    : page === "Help center"
                      ? "Using Invoxa"
                      : page === "Clients"
                        ? "Manage your billing contacts."
                        : "Manage your products and services."}
                </p>
              </div>
            </div>
            {page === "Settings" ? (
              <SettingsForm
                initial={db.settings}
                save={(settings) =>
                  commit({ ...db, settings }, "Settings saved")
                }
              />
            ) : page === "Help center" ? (
              <div className="panel form">
                <h2>Where are invoices stored?</h2>
                <p>
                  Records live only in this browser profile on this device.
                  Clearing site data removes them. Download important PDFs
                  before clearing storage.
                </p>
                <h2>How are totals calculated?</h2>
                <p>
                  Item and overall percentage discounts apply before item tax.
                  Shipping is added afterward. Paid invoices settle in full.
                  Unpaid invoices with past due dates appear as overdue. Drafts
                  are excluded from summaries.
                </p>
                <h2>How do I read the dashboard?</h2>
                <p>
                  Cards group invoices by issue date and currency. Outstanding
                  includes overdue balances. Charts show rolling totals across
                  the selected period. Search and filters apply to the table.
                  Select invoices for CSV export or export all matching records.
                </p>
                <h2>How do I reuse information?</h2>
                <p>
                  Save business details and default terms in Settings. New
                  clients and priced items are saved to your directories. Edit
                  them there to change future defaults. Saved invoices retain
                  their original details.
                </p>
              </div>
            ) : (
              <Directory
                kind={page}
                db={db}
                commit={commit}
                start={(p) => start({ ...create(), ...p })}
              />
            )}
          </>
        )}
      </main>
      {modal && (
        <Modal close={() => show(undefined)}>
          <div className="between">
            <h2>{modal.r.number}</h2>
            <Badge state={modalStatus} />
            <button aria-label="Close" onClick={() => show(undefined)}>
              <X />
            </button>
          </div>
          <div className={modal.action === "View" ? "row" : "actions"}>
            {invoiceActions.map(([a, Icon]) => {
              return a === modal.action ||
                (a === "Mark paid" &&
                  ["Draft", "Paid"].includes(modalStatus)) ? null : (
                <button key={a} onClick={() => action(a, modal.r)}>
                  <Icon />
                  {a}
                </button>
              );
            })}
          </div>
          {modal.action === "View" && (
            <div className="viewer">
              <Paper v={modal.r} />
            </div>
          )}
        </Modal>
      )}
      {msg && (
        <div
          key={msg}
          className="toast"
          role="status"
          popover="manual"
          ref={(el) => {
            if (el && !el.matches(":popover-open")) el.showPopover();
          }}
        >
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
