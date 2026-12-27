import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Upload Your Instagram Data Export: Create Your Wrap",
  description:
    "Upload your export ZIP to make your Wrapped report, video reels and Top 10 posters.",
  alternates: { canonical: "/create" },
};

export default function CreateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
