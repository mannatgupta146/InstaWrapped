import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo Poster Studio",
  robots: { index: false, follow: true },
};

export default function DemoPosterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
