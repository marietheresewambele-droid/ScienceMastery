"use client";

import Image from "next/image";
import Link from "next/link";
import { AuthButtons } from "@/components/auth/AuthButtons";
import { useHomeHref } from "@/hooks/useHomeHref";

/** The header shared by the dashboard and every course page. */
export default function SiteHeader({ active, showDashboard = true }: { active?: "courses" | "revision"; showDashboard?: boolean }) {
  const homeHref = useHomeHref();
  const linkClass = (current: boolean) => (current ? "text-orange-dark" : "hover:text-orange-dark");
  return (
    <header className="border-b-2 border-ink bg-cream/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-4">
        <Link href={homeHref} className="flex items-center gap-2 font-display text-lg font-bold sm:text-xl">
          <Image src="/brainsoma-logo.png" alt="" width={32} height={32} className="hidden sm:block" />
          <span>Brain<span className="text-orange">Soma</span></span>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-4 text-sm font-bold text-ink-soft sm:gap-x-5">
          <Link href="/courses" className={linkClass(active === "courses")}>Courses</Link>
          <Link href="/practice" className={linkClass(active === "revision")}>Revision centre</Link>
          <AuthButtons showDashboard={showDashboard} />
        </nav>
      </div>
    </header>
  );
}
