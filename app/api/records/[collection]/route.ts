import { NextResponse } from "next/server";
import { clearCollection, insertMany, isCollection } from "@/lib/db";
import { validateRecord } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: { collection: string } }
) {
  try {
    const { collection } = params;
    if (!isCollection(collection)) {
      return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 400 });
    }
    const body = await req.json();
    const rawItems = Array.isArray(body) ? body : [body];
    if (rawItems.length === 0) {
      return NextResponse.json({ error: "No items provided" }, { status: 400 });
    }
    const cleanItems = rawItems.map((item) => validateRecord(collection, item));
    const ids = await insertMany(collection, cleanItems);
    return NextResponse.json({ ids });
  } catch (e) {
    console.error("POST /api/records error:", e);
    return NextResponse.json({ error: (e as Error).message || "Save failed" }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { collection: string } }
) {
  try {
    const { collection } = params;
    if (!isCollection(collection)) {
      return NextResponse.json({ error: `Unknown collection: ${collection}` }, { status: 400 });
    }
    const deleted = await clearCollection(collection);
    return NextResponse.json({ ok: true, deleted });
  } catch (e) {
    console.error("DELETE /api/records collection error:", e);
    return NextResponse.json({ error: (e as Error).message || "Reset failed" }, { status: 400 });
  }
}
