import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo Instagram Wrapped Report",
  description:
    "Explore a live interactive demo of InstaWrapped with 24 IG Characters, 5 cinematic video themes, detailed creator rankings and Poster Studio.",
  alternates: { canonical: "/demo-report" },
};

export default function DemoReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
