import { Plus } from "lucide-react";
export function Welcome({
  kind,
  action,
  settings,
}: {
  kind: "Clients" | "Products" | "Invoices";
  action: () => void;
  settings?: () => void;
}) {
  const invoices = kind === "Invoices",
    clients = kind === "Clients";
  return (
    <section className="panel welcome">
      <div>
        <h2>
          {invoices
            ? "Create your first invoice"
            : clients
              ? "Add your first client"
              : "Add a product or service"}
        </h2>
        <p>
          {invoices
            ? "Add your business details, choose a template and download a polished PDF. Your saved invoices will appear here."
            : clients
              ? "Save contact and billing details once, then select the client when you create an invoice."
              : "Save your prices, tax rates and descriptions to reuse on future invoices."}
        </p>
        <div className="row">
          <button className="primary" onClick={action}>
            <Plus />
            {invoices
              ? "Create invoice"
              : clients
                ? "Add client"
                : "Add product"}
          </button>
          {settings && <button onClick={settings}>Business settings</button>}
        </div>
      </div>
      <img
        src={`${import.meta.env.BASE_URL}${kind.toLowerCase()}.webp`}
        alt=""
        width="1200"
        height="800"
      />
    </section>
  );
}
