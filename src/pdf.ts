import pdfMake from "pdfmake/build/pdfmake";
import fonts from "pdfmake/build/vfs_fonts";
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import { amount, calculate, fmt, money, status, type Invoice } from "./model";
pdfMake.addVirtualFileSystem(fonts);
const colors: Record<string, string> = {
  Modern: "#5945d9",
  Minimal: "#27272a",
  Corporate: "#164871",
  Elegant: "#926739",
  Creative: "#087f79",
};
export function pdf(i: Invoice) {
  const accent = colors[i.template],
    minimal = i.template === "Minimal",
    creative = i.template === "Creative",
    corporate = i.template === "Corporate",
    elegant = i.template === "Elegant";
  const calc = calculate(i);
  const cash = (n: Parameters<typeof money>[0]) => money(n, i.currency);
  const label = (text: string) => ({
    text,
    bold: true,
    color: accent,
    fontSize: 9,
    margin: [0, 0, 0, 4] as [number, number, number, number],
  });
  const party = (c: Invoice["client"], heading: string, website = "") => ({
    stack: [
      label(heading),
      { text: c.name || "-", fontSize: 13, bold: true },
      ...[
        c.address,
        c.email,
        c.phone,
        website,
        c.taxId ? "Tax ID " + c.taxId : "",
      ].filter(Boolean),
    ],
  });
  const content: Content[] = [
    {
      columns: [
        i.business.logo
          ? { image: i.business.logo, fit: [120, 58] }
          : {
              text: i.business.name,
              fontSize: 18,
              bold: true,
              color: accent,
              width: "45%",
            },
        {
          stack: [
            {
              text: creative ? "Invoice" : "INVOICE",
              fontSize: elegant ? 34 : 27,
              italics: elegant,
              bold: !elegant,
              color: accent,
              characterSpacing: elegant ? 5 : 1,
            },
            { text: i.number + "   /   " + status(i, calc), bold: true },
          ],
          alignment: "right",
        },
      ],
      margin: [0, 0, 0, 25],
    },
    {
      columns: [
        party(i.business, "FROM", i.business.website),
        party(i.client, "BILL TO"),
        {
          width: 122,
          stack: [
            label("ISSUED"),
            fmt(i.issue),
            { ...label("DUE DATE"), margin: [0, 8, 0, 3] },
            fmt(i.due),
            ...(i.po ? ["PO " + i.po] : []),
          ],
        },
      ],
      columnGap: 18,
      margin: [0, 0, 0, 24],
    },
    {
      table: {
        headerRows: 1,
        widths: ["*", 36, 80, 36, 42, 90],
        body: [
          [
            "Product / service",
            "Qty",
            "Unit price",
            "Tax",
            "Disc.",
            "Total",
          ].map((text, k) => ({
            text,
            bold: true,
            color: minimal || elegant ? accent : "white",
            fillColor: minimal || elegant ? "#f5f5f5" : accent,
            alignment: k ? "right" : "left",
          })),
          ...i.items.map((x, k) => [
            {
              stack: [
                { text: x.name || "-", bold: true },
                { text: x.description, color: "#667085", fontSize: 9 },
              ],
            },
            ...[
              x.qty,
              cash(amount(x.price)),
              (x.tax || 0) + "%",
              (x.discount || 0) + "%",
              cash(calc.lines[k]),
            ].map((text) => ({ text, alignment: "right" as const })),
          ]),
        ],
      },
      layout: {
        hLineWidth: () => 0.5,
        hLineColor: () => "#dde1eb",
        vLineWidth: () => (corporate ? 0.5 : 0),
        vLineColor: () => "#dde1eb",
        paddingTop: () => 8,
        paddingBottom: () => 8,
        fillColor: (r) => (creative && r % 2 ? "#edfaf9" : null),
      },
    },
    {
      unbreakable: true,
      stack: [
        {
          text: i.currency,
          alignment: "right",
          margin: [0, 12, 4, 4],
          bold: true,
        },
        {
          table: {
            widths: ["*", 125],
            body: calc.rows
              .filter(([, v], k) => !v.eq(0) || [0, 5, 6, 7].includes(k))
              .map(([s, v], k, a) =>
                [s, cash(v)].map((text, j) => ({
                  text,
                  alignment: j ? "right" : "left",
                  bold: k === a.length - 1 || s === "Grand total",
                  color: k === a.length - 1 ? accent : "#24273a",
                  fontSize: k === a.length - 1 ? 13 : 10,
                })),
              ),
          },
          layout: "noBorders",
          margin: [220, 0, 0, 20],
        },
      ],
    },
    ...[
      ["Payment method", i.method],
      ["Payment instructions", i.instructions],
      ["Notes", i.notes],
      ["Terms & conditions", i.terms],
      ["Authorized signature", i.signature],
    ]
      .filter(([, v]) => v)
      .map(([key, text]) => ({
        stack: [
          label(key.toUpperCase()),
          {
            text,
            italics: key.includes("signature"),
            fontSize: key.includes("signature") ? 16 : 10,
          },
        ],
        margin: [0, 10, 0, 0] as [number, number, number, number],
      })),
  ];
  const doc: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins: [40, 46, 40, 52],
    content,
    info: { title: i.number },
    defaultStyle: { fontSize: 10, lineHeight: 1.2, color: "#24273a" },
    background: () => ({
      canvas: [
        {
          type: "rect",
          x: 0,
          y: 0,
          w: 596,
          h: minimal ? 0 : corporate ? 20 : creative ? 14 : 6,
          color: accent,
        },
      ],
    }),
    footer: (p, n) => ({
      text: p + " / " + n,
      alignment: "center",
      fontSize: 9,
      color: "#737888",
    }),
  };
  return pdfMake.createPdf(doc).getBlob();
}
