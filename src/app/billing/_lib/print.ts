/** Prints a single document (not the whole app screen) through a hidden iframe. */

import { whenSaved } from "@/lib/store";

export interface PrintDoc {
  title: string;
  /** Label / value pairs shown above the table. */
  meta?: [string, string][];
  columns?: string[];
  rows?: (string | number)[][];
  totals?: [string, string][];
  note?: string;
}

const esc = (v: string | number) =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function printDocument({ title, meta = [], columns, rows = [], totals = [], note }: PrintDoc) {
  const pairs = (list: [string, string][]) =>
    list.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("");

  const table = columns
    ? `<table class="grid"><thead><tr>${columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`
    : "";

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font-family:system-ui,Segoe UI,Arial,sans-serif;font-size:12px;color:#111;margin:24px}
    h1{font-size:20px;margin:0;color:#1d4ed8}h2{font-size:14px;margin:16px 0 8px}
    .sub{color:#555;margin:2px 0 0}
    table{border-collapse:collapse;width:100%;margin-top:10px}
    td,th{padding:5px 8px;text-align:left;vertical-align:top}
    .grid td,.grid th{border-bottom:1px solid #ddd}
    .totals{width:auto;margin-left:auto}
    .note{margin-top:24px;color:#555}
  </style></head><body>
    <h1>NuvertOS Healthcare</h1>
    <p class="sub">Apex Super-Speciality Hospital &amp; Research Centre, Bandra West, Mumbai</p>
    <h2>${esc(title)}</h2>
    <table>${pairs(meta)}</table>
    ${table}
    <table class="totals">${pairs(totals)}</table>
    ${note ? `<p class="note">${esc(note)}</p>` : ""}
  </body></html>`;

  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.appendChild(frame);
  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  // The print dialog freezes the page, so open it only after the records are saved.
  // (The short wait covers changes made just after this call.)
  window.setTimeout(() => {
    void whenSaved().then(() => {
      win.focus();
      win.print();
      window.setTimeout(() => frame.remove(), 60_000);
    });
  }, 0);
}
