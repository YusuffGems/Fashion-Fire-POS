// GET /api/bootstrap -> every collection in one response
// POST /api/bootstrap -> unified mutation fallback ({ action: "add" | "update" | "delete" | "clear", collection, id?, item? })
import { NextResponse } from "next/server";
import { clearCollection, deleteOne, insertMany, isCollection, listAll, storageMode, updateOne } from "@/lib/db";
import { validateRecord } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const all = await listAll();
    const body: Record<string, unknown> = { storage: storageMode() };
    for (const [k, rows] of Object.entries(all)) body[k] = rows.map((r) => ({ ...r.data, id: r.id }));
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, collection, id, item } = body as {
      action: "add" | "update" | "delete" | "clear";
      collection: string;
      id?: number;
      item?: unknown;
    };
    if (!isCollection(collection)) {
      return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 400 });
    }
    if (action === "add") {
      const rawItems = Array.isArray(item) ? item : [item];
      const cleanItems = rawItems.map((it) => validateRecord(collection, it));
      const ids = await insertMany(collection, cleanItems);
      return NextResponse.json({ ids });
    }
    if (action === "update") {
      const numId = Number(id);
      if (!Number.isFinite(numId) || numId <= 0) {
        return NextResponse.json({ error: "Invalid record id" }, { status: 400 });
      }
      const clean = validateRecord(collection, item);
      await updateOne(collection, numId, clean);
      return NextResponse.json({ ok: true });
    }
    if (action === "delete") {
      const numId = Number(id);
      if (!Number.isFinite(numId) || numId <= 0) {
        return NextResponse.json({ error: "Invalid record id" }, { status: 400 });
      }
      await deleteOne(collection, numId);
      return NextResponse.json({ ok: true });
    }
    if (action === "clear") {
      const deleted = await clearCollection(collection);
      return NextResponse.json({ ok: true, deleted });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "Save failed" }, { status: 400 });
  }
}
