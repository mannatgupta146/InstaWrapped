"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ReportDetailsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/my-wrap/details");
  }, [router]);

  return null;
}
