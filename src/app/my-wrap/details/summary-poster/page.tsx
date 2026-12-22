"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MyWrapSummaryRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/my-wrap/summary");
  }, [router]);
  return null;
}
