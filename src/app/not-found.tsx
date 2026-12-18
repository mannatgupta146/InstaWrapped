import React from "react";
import Link from "next/link";
import { AppShell, Button, Card } from "@/components";

export default function NotFound() {
  return (
    <AppShell>
      <Card className="space-y-4 text-center py-12">
        <h1 className="text-2xl font-bold text-[#262626] dark:text-[#f5f5f5]">
          Page not found
        </h1>
        <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
          The page you are looking for does not exist.
        </p>
        <div>
          <Link href="/">
            <Button>Back to Home</Button>
          </Link>
        </div>
      </Card>
    </AppShell>
  );
}
