import type { Metadata } from "next";
import { Cormorant_Garamond, Grand_Hotel, Quicksand } from "next/font/google";
import { DOWNLOAD_STEPS, FAQ_ITEMS } from "@/constants";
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

const SITE_URL = "https://insta-wrapped-eight.vercel.app";
const SITE_TITLE = "Instagram Wrapped 2026: Free, Private Year in Review";
const SITE_DESCRIPTION =
  "See your Instagram year from your data export ZIP. Free, no password needed and your ZIP is read locally in your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | InstaWrapped",
  },
  description: SITE_DESCRIPTION,
  applicationName: "InstaWrapped",
  keywords: [
    "Instagram Wrapped",
    "Instagram Wrapped Generator",
    "InstaWrapped",
    "Instagram data export analyzer",
    "Instagram year in review",
    "Instagram stats",
    "top liked creators Instagram",
    "Instagram DM stats",
    "Instagram wrapped video",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/`,
    siteName: "InstaWrapped",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "InstaWrapped",
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "InstaWrapped",
      url: `${SITE_URL}/`,
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "InstaWrapped - Instagram Wrapped Generator",
      url: `${SITE_URL}/`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Web",
      browserRequirements: "Requires JavaScript and HTML5 Canvas",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
    {
      "@type": "HowTo",
      name: "How to download your Instagram data export ZIP",
      description:
        "Step-by-step instructions to request your Instagram data export in JSON format and generate your private 2026 Instagram Wrapped.",
      totalTime: "PT5M",
      step: DOWNLOAD_STEPS.map((s) => ({
        "@type": "HowToStep",
        position: s.step,
        name: s.title,
        text: s.description,
      })),
    },
  ],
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(STRUCTURED_DATA),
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
