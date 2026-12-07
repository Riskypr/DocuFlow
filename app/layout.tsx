import "./globals.css";
import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { NavigationProvider } from "@/components/docuflow/NavigationContext";

export const metadata: Metadata = {
  title: "DocuFlow — Utilitas Dokumen Modern",
  description:
    "Gabung, kompres, ekstrak, dan putar halaman PDF serta gambar langsung di browser Anda secara lokal dan privat.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#F4F6FB] text-[#0F172A] antialiased selection:bg-[#FFE4E6] selection:text-[#B91C1C]">
        <NavigationProvider>
          <Navbar />
          {children}
          <Footer />
        </NavigationProvider>
      </body>
    </html>
  );
}
