"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DemoReportRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/demo-report");
  }, [router]);

  return null;
}
