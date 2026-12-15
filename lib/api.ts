"use client";
// Client-side data hook + save helpers used by every page.
import useSWR from "swr";
import type { AppData, Collection } from "./types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { cache: "no-store" });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Failed to load");
  return j as AppData;
};

export function useData() {
  const { data, error, isLoading, mutate } = useSWR<AppData>("/api/bootstrap", fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
  });
  return { data, error, isLoading, refresh: mutate };
}

async function mutateViaBootstrap(payload: Record<string, unknown>) {
  const r = await fetch("/api/bootstrap", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Save failed (HTTP ${r.status})`);
  return j;
}

async function call(
  url: string,
  method: string,
  body?: unknown,
  fallbackPayload?: Record<string, unknown>
) {
  const r = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (r.status === 404 || r.status === 405) {
    if (fallbackPayload) return mutateViaBootstrap(fallbackPayload);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Save failed (HTTP ${r.status})`);
  return j;
}

export const api = {
  add: (c: Collection, item: object | object[]) =>
    call(`/api/records/${c}`, "POST", item, { action: "add", collection: c, item }) as Promise<{ ids: number[] }>,
  update: (c: Collection, id: number, item: object) =>
    call(`/api/records/${c}/${id}`, "PUT", item, { action: "update", collection: c, id, item }),
  remove: (c: Collection, id: number) =>
    call(`/api/records/${c}/${id}`, "DELETE", undefined, { action: "delete", collection: c, id }),
  clear: (c: Collection) =>
    call(`/api/records/${c}`, "DELETE", undefined, { action: "clear", collection: c }) as Promise<{ ok: boolean; deleted: number }>,
};
