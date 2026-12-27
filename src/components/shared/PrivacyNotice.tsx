import React from "react";
import { ShieldCheck } from "lucide-react";

export function PrivacyNotice({
  mode = "export",
}: {
  mode?: "export" | "search";
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 dark:border-[#262626] dark:bg-[#0d0d0d] px-4 py-3 text-xs sm:text-sm text-emerald-900 dark:text-[#a8a8a8]">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <p>
        <strong className="font-semibold dark:text-[#e0e0e0]">
          {mode === "search" ? "Privacy & Lookup:" : "100% Local & Private:"}
        </strong>{" "}
        {mode === "search"
          ? "Your export ZIP stays on your device. Username search sends the public username to our server to fetch public profile info and never asks for your password."
          : "Your Instagram export ZIP is parsed directly in your browser. Nothing is uploaded to any server and we never ask for your Instagram password."}
      </p>
    </div>
  );
}
