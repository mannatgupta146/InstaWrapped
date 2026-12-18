import React from "react";
import { ShieldCheck } from "lucide-react";

export function PrivacyNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <p>
        <strong className="font-semibold">100% Local &amp; Private:</strong>{" "}
        Your Instagram export ZIP is parsed directly in your browser. Nothing is
        uploaded to any server, and we never ask for your Instagram password.
      </p>
    </div>
  );
}
