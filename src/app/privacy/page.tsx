import type { Metadata } from "next";
import Link from "next/link";
import { AppShell, Card } from "@/components";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How InstaWrapped handles your Instagram export ZIP, public username search and optional Wrapped Reels publishing.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <AppShell>
      <section className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
          Last updated: December 2026
        </p>
      </section>

      <Card className="space-y-4 text-sm leading-relaxed text-[#525252] dark:text-[#a8a8a8]">
        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            1. Export ZIP Parsing Stays on Your Device
          </h2>
          <p>
            When you upload an Instagram data export ZIP, extracted files or a
            folder on{" "}
            <Link href="/create" className="text-[#0066cc] dark:text-[#4da6ff] hover:underline">
              /create
            </Link>
            , all parsing, ranking calculations, video rendering and PNG poster
            exports happen 100% locally in your browser. Your raw export files,
            messages, likes and search history are never uploaded to our
            servers.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            2. Public Username Search
          </h2>
          <p>
            When you use{" "}
            <Link href="/search" className="text-[#0066cc] dark:text-[#4da6ff] hover:underline">
              /search
            </Link>
            , only the public username you type is sent to our server route to
            fetch publicly visible profile details. We never ask for your
            Instagram password, 2FA code or login cookies.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            3. Optional Wrapped Reels Publishing
          </h2>
          <p>
            If you explicitly choose to publish your summary to{" "}
            <Link href="/reels" className="text-[#0066cc] dark:text-[#4da6ff] hover:underline">
              /reels
            </Link>
            , only the summary card stats you approve (with friend and chat
            names hidden by default) are stored. You receive a private browser
            token so only you can unpublish your Reel at any time or when
            deleting your local data.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            4. Affiliation Disclaimer
          </h2>
          <p>
            InstaWrapped is an independent project and is not affiliated with,
            endorsed by or connected to Instagram or Meta Platforms, Inc.
          </p>
        </div>
      </Card>
    </AppShell>
  );
}
