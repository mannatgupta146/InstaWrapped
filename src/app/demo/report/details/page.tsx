"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DemoReportDetailsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/demo-report/details");
  }, [router]);

  return null;
}
