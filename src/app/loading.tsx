import React from "react";
import { AppShell } from "@/components";

export default function Loading() {
  return (
    <AppShell>
      <div className="space-y-4 animate-pulse">
        <div className="h-20 rounded-xl bg-[#efefef] dark:bg-[#262626]" />
        <div className="h-64 rounded-xl bg-[#efefef] dark:bg-[#262626]" />
      </div>
    </AppShell>
  );
}
