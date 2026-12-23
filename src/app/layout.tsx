import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/nav/app-shell";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { PinGate } from "@/components/security/pin-gate";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KartaHisob",
  description: "UZS kartalar va naqd pul hisobi.",
  applicationName: "KartaHisob",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "KartaHisob",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uz"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-stone-100 font-sans text-stone-900">
        <RegisterServiceWorker />
        <PinGate>
          <AppShell>{children}</AppShell>
        </PinGate>
      </body>
    </html>
  );
}
