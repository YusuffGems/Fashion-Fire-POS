"use client";
// PDF + Excel download helpers (libraries load only when a button is pressed).
import { SHOP, prettyDate, todayISO } from "./format";

export type Cell = string | number | null | undefined;
export interface Table {
  title: string;
  subtitle?: string;
  head: string[];
  rows: Cell[][];
  foot?: Cell[];
  /** column indexes that are money/number → right aligned */
  numeric?: number[];
}

const stamp = () => todayISO();

export async function downloadPDF(tables: Table[], fileName: string, landscape = false) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  tables.forEach((t, i) => {
    if (i > 0) doc.addPage();
    // header band
    doc.setFillColor(239, 50, 7);
    doc.rect(0, 0, W, 56, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold"); doc.setFontSize(18);
    doc.text(SHOP.name.toUpperCase(), 32, 26);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10);
    doc.text(`Instagram ${SHOP.instagram}`, 32, 42);
    doc.text(`Generated ${prettyDate(stamp())}`, W - 32, 42, { align: "right" });
    doc.setTextColor(20, 20, 20);
    doc.setFont("helvetica", "bold"); doc.setFontSize(13);
    doc.text(t.title, 32, 82);
    if (t.subtitle) { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(90); doc.text(t.subtitle, 32, 96); }
    const clean = (c: Cell) => (c === null || c === undefined ? "" : String(c).replace(/₹/g, "Rs "));
    const colStyles: Record<number, { halign: "right" }> = {};
    (t.numeric ?? []).forEach((n) => (colStyles[n] = { halign: "right" }));
    autoTable(doc, {
      startY: t.subtitle ? 106 : 92,
      head: [t.head.map(clean)],
      body: t.rows.map((r) => r.map(clean)),
      foot: t.foot ? [t.foot.map(clean)] : undefined,
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [31, 41, 55], textColor: 255 },
      footStyles: { fillColor: [255, 228, 212], textColor: 20, fontStyle: "bold" },
      columnStyles: colStyles,
      margin: { left: 32, right: 32 },
    });
  });
  doc.save(`${fileName}-${stamp()}.pdf`);
}

export async function downloadExcel(tables: Table[], fileName: string) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const used = new Set<string>();
  // "₹1,550" / "1,302" → 1550 / 1302 so Excel can add them up
  const toNum = (c: Cell): Cell => {
    if (typeof c !== "string") return c;
    const s = c.replace(/₹|,/g, "").trim();
    return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : c;
  };
  for (const t of tables) {
    const aoa: Cell[][] = [[`${SHOP.name} — ${t.title}`], t.subtitle ? [t.subtitle] : [], [], t.head, ...t.rows.map((r) => r.map(toNum))];
    if (t.foot) aoa.push(t.foot.map(toNum));
    const ws = XLSX.utils.aoa_to_sheet(aoa.filter((r) => r !== undefined));
    ws["!cols"] = t.head.map((h, i) => ({ wch: Math.max(10, h.length + 2, ...t.rows.slice(0, 200).map((r) => String(r[i] ?? "").length + 2)) }));
    let name = t.title.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet";
    while (used.has(name)) name = name.slice(0, 28) + used.size;
    used.add(name);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  XLSX.writeFile(wb, `${fileName}-${stamp()}.xlsx`);
}
