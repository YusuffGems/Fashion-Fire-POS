// Server-only storage layer powered by Firebase Firestore (with automatic local JSON fallback for dev).
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { promises as fs } from "fs";
import path from "path";
import seed from "./seed-data.json";
import type { Collection } from "./types";
import { COLLECTIONS } from "./types";

type Row = { id: number; data: Record<string, unknown> };

function getFirebaseAdminDb(): Firestore | null {
  try {
    if (getApps().length > 0) {
      return getFirestore();
    }
    const saRaw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (saRaw) {
      const parsed = JSON.parse(saRaw);
      initializeApp({ credential: cert(parsed) });
      return getFirestore();
    }
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
    if (projectId && clientEmail && privateKey) {
      initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
      return getFirestore();
    }
    return null;
  } catch (err) {
    console.error("Firebase Admin init failed:", err);
    return null;
  }
}

export function storageMode(): "firebase" | "local" | "none" {
  if (getFirebaseAdminDb()) return "firebase";
  if (process.env.VERCEL) return "none";
  return "local";
}

/* ------------------------------ Seed Data ------------------------------ */
function seedRows(): [Collection, Record<string, unknown>[]][] {
  const s = seed as unknown as {
    categories: Record<string, unknown>[];
    lists: Record<string, string[]>;
    stock: Record<string, unknown>[];
    sales: Record<string, unknown>[];
  };
  const lists = Object.entries(s.lists).map(([name, items]) => {
    if (name === "payment") {
      const merged = Array.from(new Set(["Cash", "GPay", "Card", "UPI", ...items]));
      return { name, items: merged };
    }
    return { name, items };
  });

  const defaultProfile = [
    {
      shopName: "Fashion Fire",
      tagline: "Men's Fashion & Lifestyle Store",
      address: "Main Bazaar Road, Tamil Nadu",
      phone: "+91 98765 43210",
      instagram: "@ff39.in",
      logoDataUrl: "",
      footerNote: "Thank you for shopping with Fashion Fire! Exchange within 7 days with bill.",
    },
  ];

  return [
    ["categories", s.categories],
    ["lists", lists],
    ["stock", s.stock],
    ["sales", s.sales],
    ["shopProfile", defaultProfile],
  ];
}

/* ------------------------------ Firebase Firestore ------------------------------ */
let fbSeedPromise: Promise<void> | null = null;

async function ensureFirebaseSeeded(db: Firestore) {
  if (fbSeedPromise) return fbSeedPromise;
  fbSeedPromise = (async () => {
    const snap = await db.collection("ff_records").where("collection", "==", "categories").limit(1).get();
    if (snap.empty) {
      let nextId = 1;
      const batch = db.batch();
      for (const [col, rows] of seedRows()) {
        for (const r of rows) {
          const id = nextId++;
          const ref = db.collection("ff_records").doc(String(id));
          batch.set(ref, { id, collection: col, data: r });
        }
      }
      await db.collection("ff_meta").doc("counter").set({ nextId });
      await batch.commit();
    }
  })().catch((e) => {
    fbSeedPromise = null;
    throw e;
  });
  return fbSeedPromise;
}

/* ------------------------------ Local JSON ------------------------------ */
type LocalDb = { nextId: number; rows: { id: number; collection: string; data: Record<string, unknown> }[] };
const LOCAL_PATH = path.join(process.cwd(), ".data", "db.json");

async function readLocal(): Promise<LocalDb> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_PATH, "utf8")) as LocalDb;
  } catch {
    const db: LocalDb = { nextId: 1, rows: [] };
    for (const [col, rows] of seedRows()) {
      for (const r of rows) db.rows.push({ id: db.nextId++, collection: col, data: r });
    }
    await writeLocal(db);
    return db;
  }
}

async function writeLocal(db: LocalDb) {
  await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  await fs.writeFile(LOCAL_PATH, JSON.stringify(db));
}

/* ------------------------------ Public API ------------------------------ */
export function isCollection(c: string): c is Collection {
  return (COLLECTIONS as string[]).includes(c);
}

export async function listAll(): Promise<Record<Collection, Row[]>> {
  const out = Object.fromEntries(COLLECTIONS.map((c) => [c, [] as Row[]])) as Record<Collection, Row[]>;
  const fb = getFirebaseAdminDb();
  if (fb) {
    await ensureFirebaseSeeded(fb);
    const snap = await fb.collection("ff_records").get();
    const docs = snap.docs
      .map((d) => d.data() as { id: number; collection: string; data: Record<string, unknown> })
      .sort((a, b) => Number(a.id) - Number(b.id));
    for (const r of docs) {
      if (isCollection(r.collection)) out[r.collection].push({ id: Number(r.id), data: r.data });
    }
    return out;
  }
  if (process.env.VERCEL) return out;
  const db = await readLocal();
  for (const r of db.rows) {
    if (isCollection(r.collection)) out[r.collection].push({ id: r.id, data: r.data });
  }
  return out;
}

export async function insertMany(collection: Collection, items: Record<string, unknown>[]): Promise<number[]> {
  const fb = getFirebaseAdminDb();
  if (fb) {
    await ensureFirebaseSeeded(fb);
    const metaRef = fb.collection("ff_meta").doc("counter");
    const ids = await fb.runTransaction(async (tx) => {
      const metaSnap = await tx.get(metaRef);
      let nextId = metaSnap.exists ? Number(metaSnap.data()?.nextId || 1) : 1;
      const allocated: number[] = [];
      for (const item of items) {
        const id = nextId++;
        allocated.push(id);
        tx.set(fb.collection("ff_records").doc(String(id)), { id, collection, data: item });
      }
      tx.set(metaRef, { nextId }, { merge: true });
      return allocated;
    });
    return ids;
  }
  if (process.env.VERCEL) throw new Error("Firebase database not configured");
  const db = await readLocal();
  const ids = items.map((it) => {
    const id = db.nextId++;
    db.rows.push({ id, collection, data: it });
    return id;
  });
  await writeLocal(db);
  return ids;
}

export async function updateOne(collection: Collection, id: number, data: Record<string, unknown>) {
  const fb = getFirebaseAdminDb();
  if (fb) {
    await fb.collection("ff_records").doc(String(id)).set({ id, collection, data }, { merge: true });
    return;
  }
  if (process.env.VERCEL) throw new Error("Firebase database not configured");
  const db = await readLocal();
  const row = db.rows.find((r) => r.id === id && r.collection === collection);
  if (row) row.data = data;
  await writeLocal(db);
}

export async function deleteOne(collection: Collection, id: number) {
  const fb = getFirebaseAdminDb();
  if (fb) {
    await fb.collection("ff_records").doc(String(id)).delete();
    return;
  }
  if (process.env.VERCEL) throw new Error("Firebase database not configured");
  const db = await readLocal();
  db.rows = db.rows.filter((r) => !(r.id === id && r.collection === collection));
  await writeLocal(db);
}

export async function clearCollection(collection: Collection): Promise<number> {
  const fb = getFirebaseAdminDb();
  if (fb) {
    const snap = await fb.collection("ff_records").where("collection", "==", collection).get();
    let count = 0;
    let batch = fb.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
      count++;
      if (count % 400 === 0) {
        await batch.commit();
        batch = fb.batch();
      }
    }
    if (count % 400 !== 0) {
      await batch.commit();
    }
    return count;
  }
  if (process.env.VERCEL) throw new Error("Firebase database not configured");
  const db = await readLocal();
  const before = db.rows.length;
  db.rows = db.rows.filter((r) => r.collection !== collection);
  await writeLocal(db);
  return before - db.rows.length;
}
