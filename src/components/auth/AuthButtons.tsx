"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AvatarButton from "@/components/avatar/AvatarButton";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { flushSync } from "@/lib/sync";

type Variant = "landing" | "compact";

/**
 * Header auth controls: Sign in / Create account when signed out,
 * My Learning / Sign out and the student's avatar when signed in. Renders nothing until the session is
 * known so the wrong buttons never flash.
 */
export function AuthButtons({ variant = "compact", showDashboard = true }: { variant?: Variant; showDashboard?: boolean }) {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => { if (mounted) setSignedIn(Boolean(data.session)); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { if (mounted) setSignedIn(Boolean(session)); });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  async function signOut() {
    setBusy(true);
    // Upload any pending progress first: signing out clears this device's copy.
    try { await flushSync(); } catch { /* sync is best-effort */ }
    await getSupabaseBrowserClient().auth.signOut();
    setBusy(false);
    router.replace("/");
    router.refresh();
  }

  if (signedIn === null) return <div className="h-10 w-24" aria-hidden="true" />;

  const linkClass = "rounded-xl px-3 py-2.5 text-sm font-bold text-ink-soft hover:text-orange-dark";
  if (!signedIn) {
    return <div className="flex items-center gap-2">
      <Link href="/login" className={`${variant === "landing" ? "hidden sm:block " : ""}${linkClass}`}>Sign in</Link>
      {variant === "landing" && <Link href="/signup" className="sm-btn bg-orange px-4 py-2.5 text-sm text-ink">Create account</Link>}
    </div>;
  }
  return <div className="flex items-center gap-2">
    {showDashboard && <Link href="/dashboard" className={`${variant === "landing" ? "sm-btn bg-orange px-4 py-2.5 text-sm text-ink" : linkClass}`}>My Learning</Link>}
    <button type="button" onClick={signOut} disabled={busy} className={`${linkClass} disabled:opacity-60`}>{busy ? "Signing out…" : "Sign out"}</button>
    {/* Phone headers have no room to spare; the dashboard shows the avatar there. */}
    <div className="hidden sm:flex"><AvatarButton className="h-10 w-10" /></div>
  </div>;
}
