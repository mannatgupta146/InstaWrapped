import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo Summary Poster",
  robots: { index: false, follow: true },
};

export default function DemoSummaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
