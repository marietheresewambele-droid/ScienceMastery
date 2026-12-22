import type { ReactNode } from "react";

/**
 * The coloured panel at the top of the course pages, matching the dashboard hero.
 * The circles are clipped by their own layer so menus opened inside the hero can overflow it.
 */
export default function Hero({ background, accent, aside, children }: { background: string; accent: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="sm-panel relative p-6 sm:p-8" style={{ background }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden rounded-[1.1rem] sm:block">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-2 border-ink opacity-30" style={{ background: accent }} />
        <div className="absolute -bottom-24 right-48 h-40 w-40 rounded-full border-2 border-ink bg-card opacity-50" />
      </div>
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <div className="min-w-0">{children}</div>
        {aside}
      </div>
    </section>
  );
}
