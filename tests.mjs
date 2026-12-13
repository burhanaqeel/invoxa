import test from "node:test";
import assert from "node:assert/strict";
import {
  calculate,
  fresh,
  item,
  status,
  validate,
  date,
  money,
} from "./src/model.ts";
const base = {
  ...fresh(1),
  business: { name: "Studio" },
  client: { name: "Client" },
  items: [
    {
      ...item,
      price: "100",
      qty: "2",
      name: "Book",
      discount: "10",
      tax: "10",
    },
  ],
  discount: "5",
  shipping: "7",
  paid: "100",
};
test("discounts before tax, shipping afterward, partial payment", () => {
  const t = calculate(base);
  assert.deepEqual(
    t.rows.map(([, v]) => v.toFixed(2)),
    ["200.00", "-20.00", "-9.00", "17.10", "7.00", "195.10", "100.00", "95.10"],
  );
  assert.equal(t.lines[0].toFixed(2), "188.10");
});
test("fractional quantities and currency rounding", () => {
  const invoice = {
    ...fresh(3),
    items: [{ ...item, qty: "0.5", price: "1.01" }],
  };
  assert.equal(calculate(invoice).total.toString(), "0.51");
  assert.equal(
    calculate({ ...invoice, currency: "JPY" }).total.toString(),
    "1",
  );
  assert.equal(
    calculate({ ...invoice, currency: "KWD" }).total.toString(),
    "0.505",
  );
  assert.equal(money("1200.1"), "$1,200.10");
});
test("rounding allocation keeps lines reconciled", () => {
  const t = calculate({
    ...fresh(3),
    items: Array(101).fill({ ...item, price: "0.01" }),
    discount: "50",
  });
  assert.equal(t.total.toString(), "0.5");
  assert(t.lines.reduce((a, b) => a.plus(b)).eq(t.balance));
});
test("drafts, due dates, payments", () => {
  assert.equal(status({ ...base, due: date(-1) }), "Overdue");
  assert.equal(status({ ...base, paid: "195.10" }), "Paid");
  assert.equal(status({ ...base, due: date(-1), status: "Draft" }), "Draft");
  assert(calculate({ ...base, status: "Paid" }).balance.isZero());
});
test("invalid input is blocked", () => {
  assert.equal(validate(base, []), "");
  assert(validate({ ...base, paid: "200" }, []));
  assert(validate({ ...base, shipping: "-1" }, []));
  assert(validate({ ...base, discount: "101" }, []));
  assert(validate({ ...base, due: date(-2) }, []));
  assert(validate({ ...base, id: "duplicate" }, [base]));
  assert(validate(fresh(1), []));
  assert.equal(validate({ ...fresh(1), status: "Draft" }, []), "");
});

test("an old workspace with only demo records becomes empty", async () => {
  const { migrate, blank } = await import("./src/catalog.ts");
  const old = { ...blank(), next: 1061, records: [{ ...base, sample: true }] };
  assert.deepEqual(migrate(old), blank());
});

test("historical invoice edits preserve directory changes and removals", async () => {
  const { remember, blank } = await import("./src/catalog.ts");
  const directory = remember(blank(), base);
  directory.clients = [];
  directory.products[0].price = "85";
  assert.deepEqual(
    remember(directory, { ...base, status: "Paid" }, base),
    directory,
  );
  assert.equal(base.items[0].price, "100");
});
