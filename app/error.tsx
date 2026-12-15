"use client";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto my-16 max-w-md rounded-3xl bg-white p-6 text-center ring-1 ring-zinc-200 shadow-sm dark:bg-zinc-900 dark:ring-zinc-800">
      <AlertCircle className="mx-auto text-red-600" size={40} />
      <h2 className="mt-3 text-lg font-bold">Something went wrong</h2>
      <p className="mt-1 text-sm text-zinc-500">{error.message || "An unexpected error occurred."}</p>
      <Button className="mt-4" onClick={reset}>
        <RotateCcw size={16} /> Try Again
      </Button>
    </div>
  );
}
