import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFile } from "node:fs/promises";
const server = await preview({ preview: { host: "127.0.0.1", port: 4175 } });
const engine = process.argv[2] || "chromium";
const mode = process.argv[3] || "dark";
const opposite = mode === "dark" ? "light" : "dark";
const browser = await { chromium, firefox, webkit }[engine].launch();
try {
  const p = await browser.newPage({
    colorScheme: opposite,
    viewport: { width: 1440, height: 970 },
  });
  console.log("Testing", engine, mode);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(12000);
  await p.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  const button = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const field = (label) => p.getByLabel(label).first();
  const download = async (name) => {
    const pending = p.waitForEvent("download");
    await button(name);
    const bytes = await readFile(await (await pending).path());
    const task = getDocument({ data: new Uint8Array(bytes) });
    const doc = await task.promise;
    const first = await doc.getPage(1);
    assert(
      Math.abs(first.view[2] - 595) < 1 && Math.abs(first.view[3] - 842) < 1,
    );
    const text = (await first.getTextContent()).items
      .map((x) => x.str)
      .join(" ");
    await task.destroy();
    return text;
  };
  assert.equal(await p.locator("tbody tr").count(), 0);
  const art = async () =>
    assert(
      await p.locator(".welcome img").evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth > 1000;
      }),
    );
  await art();
  const palette = async (name) => {
    await p.waitForFunction(
      (expected) =>
        document.documentElement.dataset.theme === expected &&
        !document.documentElement.classList.contains("switching"),
      name,
    );
    const background = await p
      .locator("aside")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(
      background,
      name === "dark" ? "rgb(25, 28, 41)" : "rgb(255, 255, 255)",
    );
  };
  const changeTheme = async (name) => {
    await button(name === "dark" ? "Dark" : "Light");
    await palette(name);
  };
  await palette(opposite);
  await changeTheme(mode);
  await p.reload();
  await art();
  await palette(mode);
  const animation = (selector) =>
    p
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await animation(".welcome img"), "settle");
  assert.equal(await animation(".metric"), "enter");
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await animation(".metric"), "none");
  await button("Clients");
  await art();
  assert.equal(await animation(".welcome img"), "none");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await button("Add client");
  await field("Client name").fill("Buyer");
  await button("Save client");
  await button("Edit Buyer");
  await field("Client name").fill("Buyer updated");
  await button("Save client");
  await button("Products");
  await art();
  await button("Add product");
  await field("Product or service").fill("Work");
  await field("Unit price").fill("-50");
  await button("Save product");
  await p.getByRole("alert").waitFor();
  await field("Unit price").fill("450");
  await button("Save product");
  await button("Edit Work");
  await field("Unit price").fill("500");
  await button("Save product");
  await p.reload();
  await button("Products");
  await button("New invoice");
  assert.equal(await field("Unit price").inputValue(), "500");
  await field("Choose client").selectOption({ label: "Buyer updated" });
  assert.equal(await field("Client name").inputValue(), "Buyer updated");
  p.once("dialog", (d) => d.accept());
  await button("Back");
  p.once("dialog", (d) => d.accept());
  await button("Remove Work");
  await button("Clients");
  p.once("dialog", (d) => d.accept());
  await button("Remove Buyer updated");
  await button("Dashboard");
  await button("Business settings");
  await field("Terms & conditions").fill("Payment within 14 days");
  await button("Save settings");
  await p.reload();
  await button("Create invoice");
  assert.equal(
    await field("Terms & conditions").inputValue(),
    "Payment within 14 days",
  );
  assert.equal(await field("Invoice number").inputValue(), "INV-0001");
  await button("Save invoice");
  await p.getByText("Enter both business and client names.").waitFor();
  await p.locator("input[type=file]").setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: await p.locator(".word").screenshot(),
  });
  await p.waitForSelector("img.logo");
  await field("Remember business").check();
  for (const [label, v] of [
    ["Business name", "Test Ltd"],
    ["Client name", "Testing"],
    ["Product or service", "Design"],
    ["Unit price", "250"],
    ["Quantity", "2"],
    ["Tax %", "10"],
    ["Overall discount", "10"],
    ["Shipping", "10"],
    ["Amount paid", "100"],
  ])
    await field(label).fill(v);
  await changeTheme(opposite);
  assert.equal(await field("Client name").inputValue(), "Testing");
  await changeTheme(mode);
  assert.equal(await field("Amount paid").inputValue(), "100");
  for (const template of [
    "Modern",
    "Elegant",
    "Minimal",
    "Corporate",
    "Creative",
  ]) {
    await field("Template").selectOption(template);
    const text = await download("PDF");
    assert(text.includes("405.00") && text.includes("Testing"), text);
    console.log(template, "OK");
  }
  await button("Save invoice");
  await p.reload();
  await button("INV-0001");
  await p.waitForSelector("canvas");
  assert.equal(
    await p
      .locator("canvas")
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(255, 255, 255)",
  );
  assert((await download("Download PDF")).includes("405.00"));
  if (engine === "chromium") {
    await button("Print");
    await p.locator('iframe[src^="blob:"]').waitFor({ state: "attached" });
  }
  await button("Close");
  await field("Select INV-0001").check();
  const file = p.waitForEvent("download");
  await button("Export (1)");
  const csv = await readFile(await (await file).path(), "utf8");
  assert(csv.includes('"505","100","405","Unpaid"'));
  await button("Filters");
  await field("Issued from").fill("2099-12-31");
  assert.equal(await p.locator("tbody tr").count(), 0);
  await button("Clear");
  await button("Actions for INV-0001");
  await button("Mark paid");
  await p.locator(".Paid").waitFor();
  await button("Actions for INV-0001");
  await button("Edit");
  await button("Add item");
  await p.getByLabel("Remove item").last().click();
  await button("Save draft");
  await button("Actions for INV-0001");
  await button("Duplicate");
  await button("Save invoice");
  await button("Actions for INV-0002");
  p.once("dialog", (d) => d.dismiss());
  await button("Delete");
  p.once("dialog", (d) => d.accept());
  await button("Delete");
  await p.getByPlaceholder("Search invoices...").fill("Testing");
  await button("Filters");
  await field("Status").selectOption("Draft");
  assert.equal(await p.locator("tbody tr").count(), 1);
  await p.reload();
  await p.getByRole("button", { name: "INV-0001", exact: true }).waitFor();
  assert.equal(await p.locator("tbody tr").count(), 1);
  for (const width of [320, 390, 768, 1080]) {
    await p.setViewportSize({ width, height: 844 });
    await p.waitForTimeout(300);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
  }
  await p.setViewportSize({ width: 390, height: 850 });
  await button("Switch to " + opposite + " mode");
  await palette(opposite);
  await button("Switch to " + mode + " mode");
  await palette(mode);
  await button("New invoice");
  assert.equal(await field("Business name").inputValue(), "Test Ltd");
  await p.locator("summary").click();
  await p.waitForSelector(".logo");
  await button("Expand preview");
  await p.waitForSelector("canvas");
  await button("Close preview");
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.evaluate(() => {
    const key = "invoxa-v1",
      db = JSON.parse(localStorage.getItem(key));
    const invoice = db.records[0];
    const items = Array.from({ length: 65 }, (_, i) => ({
      ...invoice.items[0],
      name: "Service " + i,
    }));
    localStorage.setItem(
      key,
      JSON.stringify({
        records: [
          { ...invoice, items, sample: false },
          { ...invoice, sample: true, id: "old", number: "old" },
        ],
        settings: db.settings,
        logos: db.logos,
        samples: true,
        next: db.next,
      }),
    );
  });
  await p.reload();
  await p.getByRole("button", { name: "INV-0001", exact: true }).waitFor();
  const migrated = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("invoxa-v1")),
  );
  assert.equal(migrated.records.length, 1);
  assert.equal(migrated.clients.length, 1);
  assert.equal(migrated.products.length, 65);
  assert(!("samples" in migrated));
  assert.equal(migrated.logos.length, 1);
  await button("INV-0001");
  await p.locator("canvas").nth(2).waitFor({ state: "attached" });
  p.once("dialog", (d) => d.accept());
  await button("Delete");
  await art();
  assert.deepEqual(errors, []);
  console.log("Invoice lifecycle and responsive checks passed.");
} finally {
  await browser.close();
  server.httpServer.close();
}
