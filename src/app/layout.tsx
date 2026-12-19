import type { Metadata } from "next";
import { Grand_Hotel } from "next/font/google";
import { ThemeProvider, WrappedProvider } from "@/providers";
import "./globals.css";

const grandHotel = Grand_Hotel({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-grand-hotel",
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('instawrapped-theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();",
          }}
        />
      </head>
      <body className={`${grandHotel.variable} antialiased min-h-screen`}>
        <ThemeProvider>
          <WrappedProvider>{children}</WrappedProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
