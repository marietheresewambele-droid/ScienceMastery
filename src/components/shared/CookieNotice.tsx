"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const NOTICE_KEY = "brainsoma_cookie_notice_v1";
const listeners = new Set<() => void>();
// Covers browsers that block storage: the notice still closes, but returns on the next visit.
let dismissed = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function isDismissed() {
  if (dismissed) return true;
  try { return localStorage.getItem(NOTICE_KEY) !== null; } catch { return false; }
}

function dismiss() {
  dismissed = true;
  try { localStorage.setItem(NOTICE_KEY, "seen"); } catch { /* storage unavailable */ }
  listeners.forEach((listener) => listener());
}

/**
 * Tells visitors what the site stores. Everything it stores is essential, so there is nothing to accept
 * or refuse. If analytics or adverts are ever added, this must become a real accept/reject choice that
 * runs before they load.
 */
export default function CookieNotice() {
  const hidden = useSyncExternalStore(subscribe, isDismissed, () => true);
  if (hidden) return null;
  // Sticky and last on the page, so it never covers the footer links.
  return <section aria-label="Cookie notice" className="sticky bottom-0 z-40 border-t-2 border-ink bg-yellow-soft">
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <p className="text-sm leading-6">We only use essential cookies and browser storage, to keep you signed in and save your revision and settings. No adverts or tracking. <Link href="/cookies" className="font-bold underline underline-offset-2">Cookie details</Link></p>
      <button type="button" onClick={dismiss} className="sm-btn shrink-0 bg-ink px-4 py-2.5 text-sm text-cream">OK, got it</button>
    </div>
  </section>;
}
