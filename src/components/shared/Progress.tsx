import type { ReactNode } from "react";

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function Bar({ value, tone = "bg-orange", thin = false, label }: { value: number; tone?: string; thin?: boolean; label?: string }) {
  return (
    <div className={`${thin ? "h-2" : "h-3"} overflow-hidden rounded-full border-2 border-ink bg-cream-soft`} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${tone} transition-all`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Ring({ value, colour, size = 84, children }: { value: number; colour: string; size?: number; children?: ReactNode }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 84 84" width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="12" />
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-cream-soft)" strokeWidth="8" />
        {value > 0 && <circle cx="42" cy="42" r={r} fill="none" stroke={colour} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} className="transition-all" />}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
