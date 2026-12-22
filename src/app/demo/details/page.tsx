"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DemoDetailsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/demo/report/details");
  }, [router]);

  return null;
}
