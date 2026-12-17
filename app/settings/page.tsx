"use client";
import { ArrowDown, ArrowUp, ChevronDown, ImagePlus, Plus, Save, Store, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { ChipEditor } from "@/components/settings/ChipEditor";
import { Backup } from "@/components/settings/Backup";
import { StorageUsageCard } from "@/components/settings/StorageUsageCard";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { api, useData } from "@/lib/api";
import { categories } from "@/lib/calc";
import { getShopProfile } from "@/lib/format";
import type { AppData, Category, ListDoc, ShopProfile, WithId } from "@/lib/types";

function Settings({ data }: { data: AppData }) {
  const { refresh } = useData();
  const toast = useToast();
  const [open, setOpen] = useState<number | null>(null);
  const [newCat, setNewCat] = useState("");
  const cats = categories(data);

  // Owner Brand & Invoice Header Profile
  const currentProfile = getShopProfile(data);
  const [profile, setProfile] = useState<ShopProfile>(currentProfile);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfile(getShopProfile(data));
  }, [data]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 220;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setProfile((p) => ({ ...p, logoDataUrl: canvas.toDataURL("image/png", 0.9) }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const saveShopProfile = async () => {
    setSavingProfile(true);
    try {
      const existing = data.shopProfile?.[0];
      if (existing) {
        await api.update("shopProfile", existing.id, profile);
      } else {
        await api.add("shopProfile", profile);
      }
      await refresh();
      toast("Shop Logo, Address & Bill Details saved!");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSavingProfile(false);
    }
  };

  const saveCat = async (c: WithId<Category>, p: Partial<Category>) => {
    try {
      const { id, ...rest } = c;
      await api.update("categories", id, { ...rest, ...p });
      await refresh();
      toast("Saved");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  };

  const move = async (i: number, dir: -1 | 1) => {
    const a = cats[i],
      b = cats[i + dir];
    if (!a || !b) return;
    const { id: ia, ...ra } = a;
    const { id: ib, ...rb } = b;
    await api.update("categories", ia, { ...ra, sort: b.sort });
    await api.update("categories", ib, { ...rb, sort: a.sort === b.sort ? a.sort + dir : a.sort });
    await refresh();
  };

  const addCat = async () => {
    const name = newCat.trim();
    if (!name || cats.some((c) => c.name.toLowerCase() === name.toLowerCase()))
      return toast("Enter a new category name", "err");
    await api.add("categories", {
      name,
      sort: Math.max(0, ...cats.map((c) => c.sort)) + 1,
      sizes: ["S", "M", "L", "XL"],
      products: [name],
      sleeveSplit: false,
    });
    setNewCat("");
    await refresh();
    toast("Category added — now customize its sizes & products");
  };

  const delCat = async (c: WithId<Category>) => {
    const used = data.stock.some((s) => s.category === c.name) || data.sales.some((s) => s.category === c.name);
    if (used) return toast("This category has stock or sales — can't delete", "err");
    if (!confirm(`Delete category “${c.name}”?`)) return;
    await api.remove("categories", c.id);
    await refresh();
    toast("Deleted");
  };

  const saveList = async (name: ListDoc["name"], items: string[]) => {
    const l = data.lists.find((x) => x.name === name);
    if (l) await api.update("lists", l.id, { name, items });
    else await api.add("lists", { name, items });
    await refresh();
    toast("Saved");
  };
  const listOf = (n: ListDoc["name"]) => data.lists.find((l) => l.name === n)?.items ?? [];

  return (
    <>
      <PageHeader
        title="Settings & Shop Profile"
        subtitle="Owner logo, address, mobile, Instagram ID, categories & payment modes"
      />
      <div className="space-y-4">
        {/* Owner Invoice Branding Card */}
        <Card
          title={
            <span className="flex items-center gap-2">
              <Store size={18} className="text-brand-600" /> Owner Bill Header & Branding
            </span>
          }
          action={
            <Button size="sm" onClick={saveShopProfile} disabled={savingProfile}>
              <Save size={15} /> {savingProfile ? "Saving…" : "Save Bill Header"}
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              {profile.logoDataUrl ? (
                <img
                  src={profile.logoDataUrl}
                  alt="Shop Logo"
                  className="h-16 w-16 rounded-2xl object-cover ring-1 ring-zinc-200 dark:ring-zinc-700"
                />
              ) : (
                <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-600 text-xl font-black text-white">
                  {(profile.shopName || "FF").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="space-y-1">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-semibold hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700">
                  <ImagePlus size={15} /> Upload Shop Logo
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                </label>
                {profile.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, logoDataUrl: "" }))}
                    className="ml-2 text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
                <p className="text-xs text-zinc-500">Printed on top of every client PDF & digital bill.</p>
              </div>
            </div>

            <Field label="Shop / Brand Name">
              <Input
                value={profile.shopName}
                onChange={(e) => setProfile((p) => ({ ...p, shopName: e.target.value }))}
                placeholder="Fashion Fire"
              />
            </Field>
            <Field label="Tagline">
              <Input
                value={profile.tagline}
                onChange={(e) => setProfile((p) => ({ ...p, tagline: e.target.value }))}
                placeholder="Men's Fashion Store"
              />
            </Field>
            <Field label="Owner Mobile Number">
              <Input
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98765 43210"
              />
            </Field>
            <Field label="Instagram ID">
              <Input
                value={profile.instagram}
                onChange={(e) => setProfile((p) => ({ ...p, instagram: e.target.value }))}
                placeholder="@ff39.in"
              />
            </Field>
            <Field label="Shop Address" className="sm:col-span-2">
              <Input
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                placeholder="Full shop street address, city"
              />
            </Field>
            <Field label="Bill Footer Note" className="sm:col-span-2">
              <Input
                value={profile.footerNote || ""}
                onChange={(e) => setProfile((p) => ({ ...p, footerNote: e.target.value }))}
                placeholder="Thank you for shopping with us!"
              />
            </Field>
          </div>
        </Card>

        {/* Categories, Sizes & Products */}
        <Card title="Categories, sizes & products">
          <div className="space-y-2">
            {cats.map((c, i) => (
              <div key={c.id} className="rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                <div className="flex items-center gap-1 p-2 pl-3">
                  <button
                    className="flex flex-1 items-center justify-between text-left"
                    onClick={() => setOpen(open === c.id ? null : c.id)}
                  >
                    <span>
                      <span className="font-medium">{c.name}</span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {c.sizes.length} sizes · {c.products.length} products{c.sleeveSplit ? " · sleeve split" : ""}
                      </span>
                    </span>
                    <ChevronDown size={18} className={open === c.id ? "rotate-180" : ""} />
                  </button>
                  <button
                    onClick={() => move(i, -1)}
                    className="rounded-lg p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    aria-label="Move up"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    onClick={() => move(i, 1)}
                    className="rounded-lg p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    aria-label="Move down"
                  >
                    <ArrowDown size={16} />
                  </button>
                </div>
                {open === c.id && (
                  <div className="space-y-4 border-t border-zinc-100 p-3 dark:border-zinc-800">
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-zinc-500">SIZES</div>
                      <ChipEditor
                        items={c.sizes}
                        onChange={(sizes) => saveCat(c, { sizes })}
                        placeholder="Add size, e.g. 46 or XXL"
                      />
                    </div>
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-zinc-500">PRODUCTS / BRANDS</div>
                      <ChipEditor
                        items={c.products}
                        onChange={(products) => saveCat(c, { products })}
                        placeholder="Add product / brand"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-brand-600"
                        checked={c.sleeveSplit}
                        onChange={(e) => saveCat(c, { sleeveSplit: e.target.checked })}
                      />{" "}
                      Track Half / Full sleeve separately
                    </label>
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => delCat(c)}>
                      <Trash2 size={16} />
                      Delete category
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="New category name"
              onKeyDown={(e) => e.key === "Enter" && addCat()}
            />
            <Button onClick={addCat}>
              <Plus size={16} />
              Add
            </Button>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Payment modes (Cash, GPay, Card…)">
            <ChipEditor
              items={listOf("payment")}
              onChange={(i) => saveList("payment", i)}
              placeholder="e.g. GPay, PhonePe, Card"
            />
          </Card>
          <Card title="Expense heads">
            <ChipEditor
              items={listOf("expense")}
              onChange={(i) => saveList("expense", i)}
              placeholder="e.g. Advertising"
            />
          </Card>
          <Card title="Sleeve types">
            <ChipEditor
              items={listOf("sleeve")}
              onChange={(i) => saveList("sleeve", i)}
              placeholder="e.g. 3/4 Sleeve"
            />
          </Card>
        </div>

        <Card title="Backup & export">
          <Backup data={data} />
          <p className="mt-2 text-xs text-zinc-500">Keep a backup every week. Excel opens in WPS / Excel / Google Sheets.</p>
        </Card>

        <StorageUsageCard data={data} />

        {/* Firebase Cloud Connection Status & Setup Guide */}
        <Card
          title="Firebase Firestore Backend Status"
          action={
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                data.storage === "firebase"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  data.storage === "firebase" ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {data.storage === "firebase" ? "Connected to Firebase Cloud" : "Local Dev Mode (.data/db.json)"}
            </span>
          }
        >
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {data.storage === "firebase"
              ? "All stock, sales, customer mobiles, and profit reports are syncing live to your Firebase Firestore database."
              : "You can test all features right now locally! To sync across mobile and desktop via Firebase Cloud, add these keys to .env.local and restart:"}
          </p>
          {data.storage !== "firebase" && (
            <pre className="mt-3 overflow-x-auto rounded-2xl bg-zinc-950 p-3.5 text-xs text-zinc-200">
{`FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`}
            </pre>
          )}
        </Card>

        <Card title="App & Storage">
          <div className="flex items-center justify-between text-sm">
            <span>Theme</span>
            <ThemeToggle />
          </div>
          <div className="mt-3 text-sm text-zinc-500">
            {profile.shopName} · Instagram {profile.instagram} · Backend:{" "}
            {data.storage === "firebase" ? "Firebase Firestore Cloud" : "Local File (Development)"}
          </div>
        </Card>
      </div>
    </>
  );
}

export default function Page() {
  return <DataGate>{(d) => <Settings data={d} />}</DataGate>;
}