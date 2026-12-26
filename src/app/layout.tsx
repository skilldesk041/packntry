import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { CustomerCartProvider } from "@/components/customer/CustomerCartContext";
import { PwaInstallProvider } from "@/components/pwa/PwaInstallProvider";
import { APP_IDENTITY, getPublicAppUrl } from "@/config/app";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0E5A36",
};

export const metadata: Metadata = {
  metadataBase: new URL(getPublicAppUrl()),
  title: {
    default: `${APP_IDENTITY.name} — ${APP_IDENTITY.tagline}`,
    template: `%s | ${APP_IDENTITY.name}`,
  },
  description: APP_IDENTITY.description,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_IDENTITY.name,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  verification: {
    google: "ZIZF8DHa6f8B7MdWnHlDuqt87KaKwymg3zP2ibvG7DU",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <PwaInstallProvider>
          <CustomerCartProvider>{children}</CustomerCartProvider>
        </PwaInstallProvider>
      </body>
    </html>
  );
}
