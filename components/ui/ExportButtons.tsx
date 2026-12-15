"use client";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { Button } from "./Button";
import { downloadExcel, downloadPDF, type Table } from "@/lib/export";

/** "PDF" + "Excel" buttons. `build` is called on click so data is always current. */
export function ExportButtons({ build, fileName, landscape }: { build: () => Table[]; fileName: string; landscape?: boolean }) {
  const [busy, setBusy] = useState<"" | "pdf" | "xls">("");
  const run = async (kind: "pdf" | "xls") => {
    setBusy(kind);
    try { kind === "pdf" ? await downloadPDF(build(), fileName, landscape) : await downloadExcel(build(), fileName); }
    finally { setBusy(""); }
  };
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => run("pdf")} disabled={!!busy}><FileDown size={16} />{busy === "pdf" ? "…" : "PDF"}</Button>
      <Button variant="secondary" size="sm" onClick={() => run("xls")} disabled={!!busy}><FileSpreadsheet size={16} />{busy === "xls" ? "…" : "Excel"}</Button>
    </>
  );
}
