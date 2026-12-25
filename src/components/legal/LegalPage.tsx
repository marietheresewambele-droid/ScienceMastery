import type { ReactNode } from "react";
import SiteHeader from "@/components/shared/SiteHeader";
import { CONTACT_EMAIL, LEGAL_LAST_UPDATED } from "@/lib/legal";

export const legalLinkClass = "font-bold text-orange-dark underline underline-offset-2 hover:text-ink";

/** Shared frame for the privacy, cookies, terms and contact pages. */
export function LegalPage({ title, intro, dated = true, updated = LEGAL_LAST_UPDATED, children }: { title: string; intro: ReactNode; dated?: boolean; updated?: string; children: ReactNode }) {
  return <>
    <SiteHeader />
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:py-14">
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      {dated && <p className="mt-3 text-sm font-bold text-ink-soft">Last updated: {updated}</p>}
      <p className="mt-6 text-lg leading-8 text-ink-soft">{intro}</p>
      {children}
    </main>
  </>;
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-10 space-y-4 leading-7">
    <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
    {children}
  </section>;
}

export function LegalList({ items }: { items: ReactNode[] }) {
  return <ul className="sm-measure list-disc space-y-2 pl-6 marker:text-orange">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
}

/** A table on wide screens that stacks into labelled cards on phones. */
export function LegalTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  return <table className="sm-panel-sm block w-full overflow-hidden text-left sm:table">
    <caption className="sr-only">{caption}</caption>
    <thead className="hidden bg-cream-soft sm:table-header-group">
      <tr>{columns.map((column) => <th key={column} scope="col" className="px-4 py-3 font-bold">{column}</th>)}</tr>
    </thead>
    <tbody className="block sm:table-row-group">
      {rows.map((row, index) => <tr key={index} className="block border-t border-ink/15 px-4 py-3 first:border-t-0 sm:table-row sm:px-0 sm:py-0 sm:first:border-t">
        {row.map((cell, column) => column === 0
          ? <th key={column} scope="row" className="block align-top font-bold sm:table-cell sm:px-4 sm:py-3">{cell}</th>
          : <td key={column} className="block align-top sm:table-cell sm:px-4 sm:py-3">{columns.length > 2 && <span className="font-bold text-ink-soft sm:hidden">{columns[column]}: </span>}{cell}</td>)}
      </tr>)}
    </tbody>
  </table>;
}

export function ContactEmail() {
  return <a className={`${legalLinkClass} break-words`} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}
