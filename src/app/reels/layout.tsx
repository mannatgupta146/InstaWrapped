import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Instagram Wrapped Templates & Examples",
  description:
    "Preview Wrapped templates and pick a style for your own Instagram year in review.",
  alternates: { canonical: "/reels" },
};

export default function ReelsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
