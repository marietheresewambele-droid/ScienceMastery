import Link from "next/link";
import ReadingViewSwitch from "@/components/shared/ReadingViewSwitch";

const LINKS = [["Privacy", "/privacy"], ["Cookies", "/cookies"], ["Terms", "/terms"], ["Contact", "/contact"]] as const;

/** The footer on every page, with the dyslexia-friendly view switch, the legal links and the AQA disclaimer. */
export default function SiteFooter() {
  return <footer className="mt-auto bg-ink py-8 text-cream/75">
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-center sm:flex-row sm:text-left">
      <div>
        <span className="font-display text-xl font-bold text-cream">Brain<span className="text-yellow">Soma</span></span>
        <p className="mt-1 max-w-xl text-sm">BrainSoma is independent and is not affiliated with or endorsed by AQA.</p>
      </div>
      <div className="flex flex-col items-center gap-4 sm:items-end">
        <ReadingViewSwitch />
        <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-bold">
          {LINKS.map(([label, href]) => <Link key={href} href={href} className="hover:text-cream hover:underline">{label}</Link>)}
        </nav>
      </div>
    </div>
  </footer>;
}
