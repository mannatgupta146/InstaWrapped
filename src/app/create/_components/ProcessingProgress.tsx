import React from "react";
import { ProgressBar } from "@/components";
import type { ZipParseProgress } from "@/types";

export function ProcessingProgress({ progress }: { progress: ZipParseProgress }) {
  return (
    <div className="mt-5 w-full max-w-md">
      <ProgressBar progress={progress.percent} label={progress.stage} />
    </div>
  );
}
