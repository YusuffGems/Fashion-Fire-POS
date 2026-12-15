"use client";
import type { Bill } from "./calc";
import { money, prettyDate } from "./format";
import type { ShopProfile } from "./types";

export function formatWhatsAppBillText(bill: Bill, shop: ShopProfile): string {
  const lines: string[] = [
    `*${shop.shopName.toUpperCase()}*`,
    shop.tagline ? `_${shop.tagline}_` : "",
    shop.address ? `📍 ${shop.address}` : "",
    shop.phone ? `📞 ${shop.phone}` : "",
    shop.instagram ? `📸 Instagram: ${shop.instagram}` : "",
    `────────────────────`,
    `*INVOICE #${bill.billNo}*`,
    `Date: ${prettyDate(bill.date)}`,
    bill.customer ? `Customer: ${bill.customer}` : "",
    bill.customerPhone ? `Mobile: ${bill.customerPhone}` : "",
    `Payment Mode: *${bill.paymentMode}*`,
    `────────────────────`,
    `*Product Summary:*`,
  ].filter(Boolean);

  let mrpSum = 0;
  let baseSum = 0;
  bill.items.forEach((it, idx) => {
    const sleevePart = it.sleeve ? ` (${it.sleeve})` : "";
    const qty = Number(it.qty) || 0;
    const unitMrp = Number(it.mrpPrice) > 0 ? Number(it.mrpPrice) : Number(it.price) || 0;
    const unitBase = Number(it.basePrice) > 0 ? Number(it.basePrice) : Number(it.price) || 0;
    const itemMrp = qty * unitMrp;
    const itemBase = qty * unitBase;
    mrpSum += itemMrp;
    baseSum += itemBase;
    lines.push(
      `${idx + 1}. ${it.product} [${it.category} - Size ${it.size}${sleevePart}]`,
      `   MRP: ${money(unitMrp)} | Rate: ${money(unitBase)} | Qty: ${qty} | Amount: *${money(itemBase)}*`
    );
  });

  const roundOff = Math.round((baseSum - bill.total) * 100) / 100;
  const totalPcs = bill.items.reduce((a, b) => a + (Number(b.qty) || 0), 0);
  lines.push(
    `────────────────────`,
    `Total Items: ${bill.items.length} (${totalPcs} pcs)`,
    `Total MRP: ${money(mrpSum)}`
  );
  if (roundOff !== 0) {
    lines.push(
      `Items Subtotal: ${money(baseSum)}`,
      `Round-Off / Bargain: ${roundOff > 0 ? `-${money(roundOff)}` : `+${money(Math.abs(roundOff))}`}`
    );
  }
  lines.push(
    `*FINAL BILL TOTAL: ${money(bill.total)}*`,
    `────────────────────`,
    shop.footerNote || "Thank you for your purchase!"
  );

  return lines.join("\n");
}

export function shareBillOnWhatsApp(bill: Bill, shop: ShopProfile) {
  const text = encodeURIComponent(formatWhatsAppBillText(bill, shop));
  const rawPhone = (bill.customerPhone || "").replace(/[^0-9]/g, "");
  const formattedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
  const url = formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function generateClientInvoicePDF(bill: Bill, shop: ShopProfile, mode: "download" | "share" = "download") {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a5" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(239, 50, 7);
  doc.rect(0, 0, W, 86, "F");

  let textStartX = 24;
  if (shop.logoDataUrl && shop.logoDataUrl.startsWith("data:image/")) {
    try {
      const fmt = shop.logoDataUrl.includes("png") ? "PNG" : "JPEG";
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(22, 16, 52, 52, 8, 8, "F");
      doc.addImage(shop.logoDataUrl, fmt, 25, 19, 46, 46);
      textStartX = 84;
    } catch {
      // ignore invalid image format
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text((shop.shopName || "FASHION FIRE").toUpperCase(), textStartX, 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  let subY = 45;
  if (shop.address) {
    doc.text(shop.address, textStartX, subY);
    subY += 12;
  }
  const contactLine = [
    shop.phone ? `Mob: ${shop.phone}` : "",
    shop.instagram ? `Insta: ${shop.instagram}` : "",
  ]
    .filter(Boolean)
    .join("  |  ");
  if (contactLine) {
    doc.text(contactLine, textStartX, subY);
  }

  // Invoice Meta Box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(22, 98, W - 44, 58, 6, 6, "F");
  doc.setTextColor(24, 24, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`INVOICE #${bill.billNo}`, 32, 116);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Date: ${prettyDate(bill.date)}`, W - 32, 116, { align: "right" });

  doc.setTextColor(63, 63, 70);
  doc.text(`Client: ${bill.customer || "Walk-in Customer"}`, 32, 132);
  doc.text(`Payment: ${bill.paymentMode}`, W - 32, 132, { align: "right" });
  if (bill.customerPhone) {
    doc.text(`Client Mobile: ${bill.customerPhone}`, 32, 146);
  }

  const cleanRs = (v: number) => `Rs ${Math.round(v).toLocaleString("en-IN")}`;
  const totalPcs = bill.items.reduce((a, b) => a + (Number(b.qty) || 0), 0);
  const mrpTotal = bill.items.reduce(
    (a, it) => a + (Number(it.qty) || 0) * ((Number(it.mrpPrice) > 0 ? Number(it.mrpPrice) : Number(it.price)) || 0),
    0
  );
  const baseTotal = bill.items.reduce(
    (a, it) => a + (Number(it.qty) || 0) * ((Number(it.basePrice) > 0 ? Number(it.basePrice) : Number(it.price)) || 0),
    0
  );
  const roundOff = Math.round((baseTotal - bill.total) * 100) / 100;

  // Column order: # | Product / Size | MRP | Rate | Qty | Amount
  // Where MRP & Rate are per-piece values so Qty x Rate = Amount is crystal clear!
  const footRows: string[][] = [];
  if (roundOff !== 0) {
    footRows.push(["", "ITEMS SUBTOTAL", cleanRs(mrpTotal), "", `${totalPcs} pcs`, cleanRs(baseTotal)]);
    footRows.push([
      "",
      "ROUND-OFF / BARGAIN",
      "",
      "",
      "",
      roundOff > 0 ? `-${cleanRs(roundOff)}` : `+${cleanRs(Math.abs(roundOff))}`,
    ]);
  }
  footRows.push(["", "FINAL BILL TOTAL", cleanRs(mrpTotal), "", `${totalPcs} pcs`, cleanRs(bill.total)]);

  autoTable(doc, {
    startY: 168,
    head: [["#", "Product / Size", "MRP", "Rate", "Qty", "Amount"]],
    body: bill.items.map((it, idx) => {
      const qty = Number(it.qty) || 0;
      const unitMrp = Number(it.mrpPrice) > 0 ? Number(it.mrpPrice) : Number(it.price) || 0;
      const unitBase = Number(it.basePrice) > 0 ? Number(it.basePrice) : Number(it.price) || 0;
      return [
        String(idx + 1),
        `${it.product}\n(${it.category} · Size ${it.size}${it.sleeve ? ` - ${it.sleeve}` : ""})`,
        cleanRs(unitMrp),
        cleanRs(unitBase),
        String(qty),
        cleanRs(qty * unitBase),
      ];
    }),
    foot: footRows,
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 4.5, textColor: [24, 24, 27] },
    headStyles: { fillColor: [24, 24, 27], textColor: 255, fontStyle: "bold" },
    footStyles: { fillColor: [255, 237, 213], textColor: [154, 52, 18], fontStyle: "bold", fontSize: 8.5 },
    columnStyles: {
      0: { cellWidth: 20, halign: "center" },
      2: { cellWidth: 48, halign: "right" },
      3: { cellWidth: 48, halign: "right" },
      4: { cellWidth: 36, halign: "center" },
      5: { cellWidth: 56, halign: "right" },
    },
    margin: { left: 22, right: 22 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || H - 70;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(113, 113, 122);
  doc.text(
    shop.footerNote || "Thank you for shopping with us!",
    W / 2,
    Math.min(finalY + 26, H - 24),
    { align: "center", maxWidth: W - 48 }
  );

  const fileName = `${(shop.shopName || "Fashion-Fire").replace(/\s+/g, "-")}-Bill-${bill.billNo}.pdf`;

  if (mode === "share" && typeof navigator !== "undefined" && navigator.share) {
    try {
      const blob = doc.output("blob");
      const file = new File([blob], fileName, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${shop.shopName} - Invoice #${bill.billNo}`,
          text: formatWhatsAppBillText(bill, shop),
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback to download
    }
  }

  doc.save(fileName);
}
