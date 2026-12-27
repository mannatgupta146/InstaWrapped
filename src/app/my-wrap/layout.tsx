import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Instagram Wrapped Report",
  robots: {
    index: false,
    follow: false,
  },
};

export default function MyWrapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
