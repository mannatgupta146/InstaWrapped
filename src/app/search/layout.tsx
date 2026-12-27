import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Instagram Wrapped by Username: Public Profile Stats",
  description:
    "Enter a public Instagram username to preview profile stats. No password needed.",
  alternates: { canonical: "/search" },
};

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
