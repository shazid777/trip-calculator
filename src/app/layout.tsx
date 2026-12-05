import type { Metadata, Viewport } from "next";
import { APP_NAME } from "@/lib/constants";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const siteUrl = getSiteUrl();
const description =
  "Track ride-sharing trips, expenses, and profit in Bangladeshi Taka.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description,
  applicationName: APP_NAME,
  keywords: [
    "trip calculator",
    "ride-sharing income",
    "driver expenses",
    "BDT",
    "Bangladesh",
    "profit tracker",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: APP_NAME,
    title: APP_NAME,
    description,
  },
  twitter: {
    card: "summary",
    title: APP_NAME,
    description,
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2563eb",
};

export const manifest = "/manifest.json";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body
        className="min-h-full bg-slate-50 text-slate-900 antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
