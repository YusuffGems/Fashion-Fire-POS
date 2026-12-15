"use client";
import { DataGate } from "@/components/ui/DataGate";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function Page() {
  return <DataGate>{(d) => <DashboardView data={d} />}</DataGate>;
}
