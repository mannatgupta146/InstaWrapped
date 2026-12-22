"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DemoReportSummaryRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/demo-report/summary");
  }, [router]);
  return null;
}
