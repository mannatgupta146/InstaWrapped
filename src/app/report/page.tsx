"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ReportRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/my-wrap");
  }, [router]);

  return null;
}
