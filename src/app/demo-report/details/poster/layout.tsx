import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo Ranking Poster Studio",
  robots: { index: false, follow: true },
};

export default function DemoDetailsPosterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
