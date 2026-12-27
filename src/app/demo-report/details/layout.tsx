import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo Wrapped Detailed Stats & Rankings",
  description:
    "Explore sample Instagram Wrapped monthly activity charts, top liked creators, DM deep dive and follower breakdowns.",
  alternates: { canonical: "/demo-report/details" },
};

export default function DemoDetailsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
