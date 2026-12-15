"use client";
import type { Table } from "./export";
import type { ShopProfile } from "./types";
import { prettyDate, todayISO } from "./format";

export function formatReportShareText(table: Table, shop: ShopProfile): string {
  const lines: string[] = [
    `*${(shop.shopName || "FASHION FIRE").toUpperCase()}*`,
    shop.instagram ? `Instagram: ${shop.instagram}` : "",
    `────────────────────`,
    `*${table.title}*`,
    table.subtitle ? `_${table.subtitle}_` : "",
    `Generated: ${prettyDate(todayISO())}`,
    `────────────────────`,
  ].filter(Boolean);

  const activeRows = table.rows.filter((r) =>
    r.slice(2).some((c) => c !== "₹0" && c !== "0" && c !== "–" && c !== "" && c !== "0%")
  );

  const shown = activeRows.slice(0, 35);
  shown.forEach((r) => {
    const rowSummary = table.head
      .map((h, idx) => (r[idx] !== undefined && r[idx] !== "" ? `${h}: ${r[idx]}` : ""))
      .filter(Boolean)
      .join(" | ");
    lines.push(`• ${rowSummary}`);
  });

  if (activeRows.length > 35) {
    lines.push(`...and ${activeRows.length - 35} more rows`);
  }

  if (table.foot && table.foot.length > 0) {
    lines.push(`────────────────────`);
    const footSummary = table.head
      .map((h, idx) => (table.foot?.[idx] !== undefined && table.foot?.[idx] !== "" ? `${h}: *${table.foot[idx]}*` : ""))
      .filter(Boolean)
      .join(" | ");
    lines.push(`*SUMMARY:* ${footSummary}`);
  }

  return lines.join("\n");
}

export function shareReportOnWhatsApp(table: Table, shop: ShopProfile) {
  const text = encodeURIComponent(formatReportShareText(table, shop));
  window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
}

export async function shareReportPDF(table: Table, shop: ShopProfile, fileName: string, landscape = true) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();

  doc.setFillColor(239, 50, 7);
  doc.rect(0, 0, W, 56, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text((shop.shopName || "FASHION FIRE").toUpperCase(), 32, 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Instagram ${shop.instagram || "@ff39.in"}`, 32, 42);
  doc.text(`Generated ${prettyDate(todayISO())}`, W - 32, 42, { align: "right" });

  doc.setTextColor(20, 20, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(table.title, 32, 82);
  if (table.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(table.subtitle, 32, 96);
  }

  const clean = (c: string | number | null | undefined) =>
    c === null || c === undefined ? "" : String(c).replace(/₹/g, "Rs ");
  const colStyles: Record<number, { halign: "right" }> = {};
  (table.numeric ?? []).forEach((n) => (colStyles[n] = { halign: "right" }));

  autoTable(doc, {
    startY: table.subtitle ? 106 : 92,
    head: [table.head.map(clean)],
    body: table.rows.map((r) => r.map(clean)),
    foot: table.foot ? [table.foot.map(clean)] : undefined,
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [31, 41, 55], textColor: 255 },
    footStyles: { fillColor: [255, 228, 212], textColor: 20, fontStyle: "bold" },
    columnStyles: colStyles,
    margin: { left: 32, right: 32 },
  });

  const fullFile = `${fileName}-${todayISO()}.pdf`;
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      const blob = doc.output("blob");
      const file = new File([blob], fullFile, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: table.title,
          text: formatReportShareText(table, shop),
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback to download
    }
  }
  doc.save(fullFile);
}
