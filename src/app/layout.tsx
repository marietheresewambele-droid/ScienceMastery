import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import ProgressSync from "@/components/auth/ProgressSync";
import CookieNotice from "@/components/shared/CookieNotice";
import SiteFooter from "@/components/shared/SiteFooter";

// next/font serves these from our own domain, so students' browsers never contact Google for fonts.
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });

export const metadata: Metadata = {
  title: "BrainSoma",
  description: "Free AQA GCSE Science mastery practice",
  icons: {
    icon: "/brainsoma-logo.png",
    shortcut: "/brainsoma-logo.png",
    apple: "/brainsoma-logo.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${fredoka.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-ink"><ProgressSync />
        {children}
        <SiteFooter />
        <CookieNotice />
      </body>
    </html>
  );
}
