import type { Metadata } from "next";
import Link from "next/link";
import { AppShell, Card } from "@/components";

export const metadata: Metadata = {
  title: { absolute: "About InstaWrapped | Private Instagram Recap" },
  description:
    "Learn how InstaWrapped turns your official Instagram export ZIP into a private 2026 year-in-review with 5 video themes and Top 10 posters.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <AppShell>
      <section className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
          About InstaWrapped
        </h1>
        <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
          Private, browser-first Instagram year-in-review reports, 3D video
          exports and ranking posters.
        </p>
      </section>

      <Card className="space-y-4 text-sm leading-relaxed text-[#525252] dark:text-[#a8a8a8]">
        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            Why We Built InstaWrapped
          </h2>
          <p>
            Most third-party social recap tools ask you to sign in with your
            Instagram credentials or upload private data to remote servers.
            InstaWrapped reads your official Instagram export ZIP directly in
            your browser so you stay in complete control of your messages,
            likes, saves and search history.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            What You Can Create
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Interactive 24-persona IG Character scratch card</li>
            <li>
              5 animated `.webm` video themes (Universe, Journey, Mercury, Abyss
              and Velocity) across Story 9:16, Reel 4:5, Square 1:1 and Wide
            </li>
            <li>Customizable Top 10 ranking posters and Summary Posters</li>
            <li>Monthly and hourly activity charts plus DM deep-dive stats</li>
          </ul>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
            Disclaimer &amp; Contact
          </h2>
          <p>
            InstaWrapped is not affiliated with Instagram or Meta. For privacy
            details, see our{" "}
            <Link
              href="/privacy"
              className="text-[#0066cc] dark:text-[#4da6ff] hover:underline"
            >
              Privacy Policy
            </Link>{" "}
            or try the interactive{" "}
            <Link
              href="/demo-report"
              className="text-[#0066cc] dark:text-[#4da6ff] hover:underline"
            >
              Demo Wrap
            </Link>
            .
          </p>
        </div>
      </Card>
    </AppShell>
  );
}
