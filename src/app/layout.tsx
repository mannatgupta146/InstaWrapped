import type { Metadata } from "next";
import { Cormorant_Garamond, Grand_Hotel, Quicksand } from "next/font/google";
import { ThemeProvider, WrappedProvider } from "@/providers";
import "./globals.css";

const grandHotel = Grand_Hotel({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-grand-hotel",
});

const cormorantGaramond = Cormorant_Garamond({
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-abyss-serif",
});

const quicksand = Quicksand({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-abyss-sans",
});

export const metadata: Metadata = {
  title: "Instagram Wrapped Generator",
  description:
    "Create your Instagram Wrapped from your Instagram data export ZIP or a public username lookup, 100% locally in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('instawrapped-theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();",
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${grandHotel.variable} ${cormorantGaramond.variable} ${quicksand.variable} antialiased min-h-screen`}
      >
        <ThemeProvider>
          <WrappedProvider>{children}</WrappedProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
