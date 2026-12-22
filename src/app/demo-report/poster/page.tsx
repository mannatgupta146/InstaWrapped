"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function RedirectInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const qs = searchParams.toString();
    router.replace(
      qs ? `/demo-report/details/poster?${qs}` : "/demo-report/details/poster"
    );
  }, [router, searchParams]);

  return null;
}

export default function DemoReportPosterRedirectPage() {
  return (
    <Suspense fallback={null}>
      <RedirectInner />
    </Suspense>
  );
}
