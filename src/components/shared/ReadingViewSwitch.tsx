"use client";

import { setReadingView, useReadingView } from "@/lib/readingView";

/** The on/off switch for the dyslexia-friendly view. It takes its text colour from where it is placed. */
export default function ReadingViewSwitch() {
  const on = useReadingView();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setReadingView(!on)}
      className="flex cursor-pointer items-center gap-3 rounded-lg py-1 text-left text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-teal"
    >
      <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-ink p-0.5 ring-1 ring-cream/60 transition-colors ${on ? "justify-end bg-moss" : "justify-start bg-cream-soft"}`}>
        <span className="h-5 w-5 rounded-full border-2 border-ink bg-card" />
      </span>
      <span>Dyslexia-friendly view<span aria-hidden="true">: {on ? "on" : "off"}</span></span>
    </button>
  );
}
