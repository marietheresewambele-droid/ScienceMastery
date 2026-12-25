import type { Metadata } from "next";
import { Fredoka, Lexend, Nunito } from "next/font/google";
import "./globals.css";
import ProgressSync from "@/components/auth/ProgressSync";
import CookieNotice from "@/components/shared/CookieNotice";
import SiteFooter from "@/components/shared/SiteFooter";
import { READING_VIEW_SCRIPT } from "@/lib/readingViewScript";

// next/font serves these from our own domain, so students' browsers never contact Google for fonts.
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });
// Only used by the dyslexia-friendly view, so it is not preloaded for everyone else.
const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap", preload: false });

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
    // The script below may add an attribute to <html> before React loads.
    <html lang="en" suppressHydrationWarning className={`${nunito.variable} ${fredoka.variable} ${lexend.variable} h-full antialiased`}>
      <head><script dangerouslySetInnerHTML={{ __html: READING_VIEW_SCRIPT }} /></head>
      <body className="min-h-full flex flex-col bg-cream text-ink"><ProgressSync />
        {children}
        <SiteFooter />
        <CookieNotice />
      </body>
    </html>
  );
}
