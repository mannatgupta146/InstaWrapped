"use client";

import React from "react";
import { AppShell, Button, Card } from "@/components";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell>
      <Card className="space-y-4 text-center py-10">
        <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
          Something went wrong
        </h1>
        <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
          {error.message || "An unexpected error occurred."}
        </p>
        <div>
          <Button onClick={reset}>Try again</Button>
        </div>
      </Card>
    </AppShell>
  );
}
