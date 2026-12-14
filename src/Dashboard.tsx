import { Decimal } from "decimal.js";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CircleCheck,
  Download,
  Ellipsis,
  FileText,
  Plus,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
import { Welcome } from "./Welcome";
import {
  calculate,
  date,
  fmt,
  money,
  status,
  statuses,
  type Invoice,
} from "./model";
function Client({ r }: { r: Invoice }) {
  const name = r.client.name.trim() || "Unnamed";
  return (
    <span className="client">
      <span className="brand">{name[0].toUpperCase()}</span>
      {name}
    </span>
  );
}
export function Badge({ state }: { state: string }) {
  return <span className={"badge " + state}>{state}</span>;
}
function summarize(invoice: Invoice) {
  const totals = calculate(invoice);
  const { total, paid, balance } = totals;
  return { invoice, total, paid, balance, state: status(invoice, totals) };
}
type Summary = ReturnType<typeof summarize>;
function Spark({ values, color }: { values: number[]; color: string }) {
  const min = Math.min(...values),
    range = Math.max(...values) - min || 1;
  const points = values.map((v, k) => [
    (100 * k) / (values.length - 1),
    34 - (29 * (v - min)) / range,
  ]);
  let d = "M" + points[0];
  points.slice(1).forEach(([x, y], k) => {
    const [a, b] = points[k],
      m = (a + x) / 2;
    d += " C" + m + "," + b + " " + m + "," + y + " " + x + "," + y;
  });
  return (
    <svg className="spark" viewBox="-2 0 104 44" aria-hidden>
      <defs>
        <linearGradient id={color} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={d + " V44 H0 Z"} fill={"url(#" + color + ")"} />
      <path
        d={d}
        pathLength="1"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
const metrics = [
  ["Total invoiced", FileText, "purple", "total"],
  ["Paid", CircleCheck, "green", "paid"],
  ["Outstanding", Clock3, "orange", "balance"],
  ["Overdue", TriangleAlert, "red", "overdue"],
] as const;
function Metrics({
  data,
  days,
  currency,
}: {
  data: Summary[];
  days: number;
  currency: string;
}) {
  const today = date(),
    first = date(1 - days);
  const rows = data.filter(
    ({ invoice, state }) =>
      state !== "Draft" &&
      invoice.currency === currency &&
      invoice.issue <= today &&
      invoice.issue >= first,
  );
  return (
    <div className="metrics">
      {metrics.map(([label, Icon, color, key]) => {
        const values = rows
          .map((row) => ({
            day: row.invoice.issue,
            v:
              key === "overdue"
                ? row.state === "Overdue"
                  ? row.balance
                  : zero
                : row[key],
          }))
          .filter((x) => x.v.gt(0));
        const total = values.reduce((s, x) => s.plus(x.v), zero);
        const series = Array.from({ length: 16 }, (_, j) => {
          const t = Math.floor((days - 1) * (j / 15 - 1)),
            upper = date(t),
            lower = date(t - Math.floor(days / 5));
          return values
            .filter((x) => x.day <= upper && x.day >= lower)
            .reduce((s, x) => s + x.v.toNumber(), 0);
        });
        return (
          <div className={"metric panel " + color} key={label}>
            <div className="row">
              <span className="tile">
                <Icon />
              </span>
              {label}
            </div>
            <strong key={currency + total.toString()}>
              {money(total, currency)}
            </strong>
            <div className="count">
              {values.length} invoice{values.length === 1 ? "" : "s"}
            </div>
            {values.length > 0 && (
              <Spark key={currency + days} values={series} color={color} />
            )}
          </div>
        );
      })}
    </div>
  );
}
const zero = new Decimal(0);
function exportCSV(rows: Summary[]) {
  const csv = [
    [
      "Invoice",
      "Client",
      "Issued",
      "Due",
      "Currency",
      "Total",
      "Paid",
      "Balance",
      "Status",
    ],
    ...rows.map(({ invoice: i, total, paid, balance, state }) => {
      return [
        i.number,
        i.client.name,
        i.issue,
        i.due,
        i.currency,
        total.toFixed(),
        paid.toFixed(),
        balance.toFixed(),
        state,
      ];
    }),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (/^[=+@\-\s]/.test(v) ? "'" : "") +
            v.replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv" }),
  );
  a.download = "invoices.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Dashboard({
  data,
  dashboard,
  newInvoice,
  settings,
  action,
  preferred,
}: {
  data: Invoice[];
  dashboard: boolean;
  newInvoice: () => void;
  settings: () => void;
  action: (action: "View" | "Actions", invoice: Invoice) => void;
  preferred: string;
}) {
  const [search, query] = useState(""),
    [filter, set] = useState(""),
    [from, start] = useState(""),
    [until, end] = useState(""),
    [open, toggle] = useState(false),
    [index, page] = useState(0),
    [days, period] = useState(30),
    [currency, choose] = useState(preferred);
  const [checked, select] = useState<string[]>([]);
  const currencies = Array.from(
    new Set([preferred, ...data.map((x) => x.currency)]),
  );
  const today = date();
  const summaries = useMemo(() => data.map(summarize), [data, today]);
  const term = search.trim().toLowerCase();
  const rows = summaries.filter(
    ({ invoice: i, state }) =>
      (!filter || filter === state) &&
      (!from || i.issue >= from) &&
      (!until || i.issue <= until) &&
      [i.client.name, i.number].some((v) => v.toLowerCase().includes(term)),
  );
  const size = dashboard ? 7 : 12,
    pages = Math.ceil(rows.length / size),
    current = Math.min(index, Math.max(0, pages - 1)),
    offset = current * size;
  const shown = rows.slice(offset, offset + size),
    selected = rows.filter(({ invoice }) => checked.includes(invoice.id));
  const reset = () => {
    page(0);
    select([]);
  };
  const active = filter || from || until;
  return (
    <>
      <div className="heading">
        <div>
          <h1>{dashboard ? "Dashboard" : "Invoices"}</h1>
          <p>
            {dashboard
              ? "An overview of your invoicing activity."
              : "Manage and track all your invoices."}
          </p>
        </div>
        <div className="row">
          {dashboard && currencies.length > 1 && (
            <select
              aria-label="Summary currency"
              value={currency}
              onChange={(e) => choose(e.target.value)}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          {dashboard && (
            <label className="btn period">
              <CalendarDays />
              Last {days} days
              <ChevronDown />
              <select
                aria-label="Summary period"
                value={days}
                onChange={(e) => period(+e.target.value)}
              >
                {[7, 30, 90, 365].map((n) => (
                  <option key={n} value={n}>
                    Last {n} days
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="primary" onClick={newInvoice}>
            <Plus />
            New invoice
          </button>
        </div>
      </div>
      {dashboard && (
        <Metrics data={summaries} days={days} currency={currency} />
      )}
      {!data.length ? (
        <Welcome kind="Invoices" action={newInvoice} settings={settings} />
      ) : (
        <section className="panel table">
          <div className="between tools">
            <h2>{dashboard ? "Recent invoices" : "All invoices"}</h2>
            <div className="row">
              <div className="search">
                <Search />
                <input
                  type="search"
                  placeholder="Search invoices..."
                  value={search}
                  onChange={(e) => {
                    query(e.target.value);
                    reset();
                  }}
                />
              </div>
              <button
                className={active ? "active" : ""}
                onClick={() => toggle(!open)}
              >
                <SlidersHorizontal />
                Filters{active ? " •" : ""}
              </button>
              <button
                disabled={!rows.length}
                onClick={() => exportCSV(selected.length ? selected : rows)}
              >
                <Download />
                Export{selected.length ? " (" + selected.length + ")" : ""}
              </button>
            </div>
          </div>
          {(open || active) && (
            <div className="row filters">
              {open ? (
                <>
                  <label>
                    Status
                    <select
                      value={filter}
                      onChange={(e) => {
                        set(e.target.value);
                        reset();
                      }}
                    >
                      <option value="">All statuses</option>
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Issued from
                    <input
                      type="date"
                      value={from}
                      onChange={(e) => {
                        start(e.target.value);
                        reset();
                      }}
                    />
                  </label>
                  <label>
                    Issued through
                    <input
                      type="date"
                      value={until}
                      onChange={(e) => {
                        end(e.target.value);
                        reset();
                      }}
                    />
                  </label>
                </>
              ) : (
                <span>
                  {filter} {from} {until && "through " + until}
                </span>
              )}
              <button
                onClick={() => {
                  set("");
                  start("");
                  end("");
                  reset();
                  toggle(false);
                }}
              >
                <X />
                Clear
              </button>
            </div>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>
                    <input
                      aria-label="Select page"
                      type="checkbox"
                      checked={
                        !!shown.length &&
                        shown.every((x) => checked.includes(x.invoice.id))
                      }
                      onChange={(e) =>
                        select([
                          ...checked.filter(
                            (id) => !shown.some((x) => x.invoice.id === id),
                          ),
                          ...(e.target.checked
                            ? shown.map((x) => x.invoice.id)
                            : []),
                        ])
                      }
                    />
                  </th>
                  {[
                    "Invoice #",
                    "Client",
                    "Issue date",
                    "Due date",
                    "Amount",
                    "Status",
                    "",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map(({ invoice: r, total, state }) => (
                  <tr key={r.id} onClick={() => action("View", r)}>
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={"Select " + r.number}
                        checked={checked.includes(r.id)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...checked, r.id]
                              : checked.filter((x) => x !== r.id),
                          )
                        }
                      />
                    </td>
                    <td>
                      <button className="link">{r.number}</button>
                    </td>
                    <td>
                      <Client r={r} />
                    </td>
                    <td>{fmt(r.issue)}</td>
                    <td>{fmt(r.due)}</td>
                    <td>
                      <b>{money(total, r.currency)}</b>
                    </td>
                    <td>
                      <Badge state={state} />
                    </td>
                    <td>
                      <button
                        className="plain"
                        aria-label={"Actions for " + r.number}
                        onClick={(e) => {
                          e.stopPropagation();
                          action("Actions", r);
                        }}
                      >
                        <Ellipsis />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!shown.length && (
            <p className="empty">
              No invoices found. Try adjusting your search or filters.
            </p>
          )}
          <footer className="between">
            <span>
              Showing {rows.length ? offset + 1 : 0} to {offset + shown.length} of{" "}
              {rows.length} invoices
            </span>
            <div className="row">
              <button
                disabled={!current}
                onClick={() => page(current - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft />
              </button>
              {Array.from({ length: pages }, (_, k) => k)
                .filter(
                  (k) =>
                    k === 0 ||
                    k === pages - 1 ||
                    Math.abs(k - current) <= 1 ||
                    (k < 3 && current < 2),
                )
                .map((k, j, arr) => (
                  <span key={k}>
                    {k - arr[j - 1] > 1 ? "… " : ""}
                    <button
                      className={current === k ? "active" : ""}
                      onClick={() => page(k)}
                    >
                      {k + 1}
                    </button>
                  </span>
                ))}
              <button
                disabled={current >= pages - 1}
                aria-label="Next page"
                onClick={() => page(current + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </footer>
        </section>
      )}
    </>
  );
}
