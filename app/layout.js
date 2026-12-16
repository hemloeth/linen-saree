import { site } from "@/lib/site";
import { Cinzel, Inter } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import StoreProvider from "@/components/StoreProvider";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import JsonLd from "@/components/JsonLd";
import TopProgressBar from "@/components/TopProgressBar";
import ScrollRestorer from "@/components/ScrollRestorer";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.brand,
  url: site.origin,
  logo: site.origin + site.logo,
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+91-92641-51111",
    contactType: "customer service",
    areaServed: "IN",
    availableLanguage: ["English", "Hindi"],
  },
  sameAs: [
    "https://www.instagram.com/_linensaree/",
    "https://www.facebook.com/people/Linensareecom/100063776541814/",
    "https://www.youtube.com/@linensaree",
  ],
};

const cinzel = Cinzel({
  variable: "--font-cinzel",
  preload: false,
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--face-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(site.origin),
  alternates: { canonical: "./" },
  openGraph: { url: "./", siteName: site.brand, type: "website", locale: "en_IN", images: [site.logo] },
  twitter: { card: "summary", images: [site.logo] },
  title: {
    default: "House of Qalakari | Handcrafted Pure Linen Sarees",
    template: "%s | House of Qalakari",
  },
  description:
    "Authentic handwoven pure linen sarees crafted by master artisans directly on traditional pit looms, delivered PAN India.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cinzel.variable} ${inter.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if('scrollRestoration' in history){history.scrollRestoration='manual';}}catch(e){}`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-white overflow-x-clip w-full max-w-full"
      >
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        <Suspense fallback={null}>
          <ScrollRestorer />
        </Suspense>
        <StoreProvider>
          {children}
          <WhatsAppFloat />
        </StoreProvider>
        <JsonLd id="organization-schema-jsonld" data={organizationSchema} />
      </body>
    </html>
  );
}
