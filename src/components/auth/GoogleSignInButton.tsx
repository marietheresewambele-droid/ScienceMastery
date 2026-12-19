"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorClass } from "@/components/auth/AuthLayout";
import { safeNextPath } from "@/lib/safe-next";
import { getSupabaseBrowserClient } from "@/lib/supabase";

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7H1.4a12 12 0 0 0 0 10.8l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.7l4 3.1C6.3 7 8.9 4.8 12 4.8z" />
  </svg>
);

// With a Google client ID set, we use Google's own "Sign in with Google" button. Google then names
// this site's domain (e.g. brainsoma.com) on its sign-in screen instead of the Supabase project URL.
// Without one, we fall back to Supabase's redirect flow.
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();

type GoogleCredentialResponse = { credential: string };
type GoogleAccountsId = {
  initialize(options: { client_id: string; callback: (response: GoogleCredentialResponse) => void; nonce: string; use_fedcm_for_prompt?: boolean }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
};
declare global {
  interface Window { google?: { accounts: { id: GoogleAccountsId } } }
}

async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

function Divider() {
  return <div className="my-6 flex items-center gap-4 text-xs font-black uppercase tracking-[.18em] text-ink-soft"><span className="h-0.5 flex-1 bg-ink/15" />or<span className="h-0.5 flex-1 bg-ink/15" /></div>;
}

function GoogleIdentityButton({ label }: { label: string }) {
  const router = useRouter();
  const container = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Bumped after a failed sign-in so the button gets a fresh nonce.
  const [attempt, setAttempt] = useState(0);

  const render = useCallback(async () => {
    const google = window.google;
    const parent = container.current;
    if (!google || !parent || !GOOGLE_CLIENT_ID) return;
    const nonce = await makeNonce();
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: nonce.hashed,
      use_fedcm_for_prompt: true,
      callback: async ({ credential }) => {
        setBusy(true);
        setError("");
        const { error: idTokenError } = await getSupabaseBrowserClient().auth.signInWithIdToken({ provider: "google", token: credential, nonce: nonce.raw });
        if (idTokenError) {
          setError(idTokenError.message);
          setBusy(false);
          setAttempt((count) => count + 1);
          return;
        }
        router.replace(safeNextPath(new URLSearchParams(window.location.search).get("next")));
        router.refresh();
      },
    });
    parent.replaceChildren();
    google.accounts.id.renderButton(parent, {
      type: "standard",
      theme: "outline",
      size: "large",
      shape: "pill",
      text: label.toLowerCase().startsWith("sign up") ? "signup_with" : "continue_with",
      width: Math.min(400, Math.max(200, Math.floor(parent.clientWidth))),
    });
  }, [label, router]);

  useEffect(() => {
    // The script may already be loaded from a previous page, in which case onLoad won't fire again.
    if (scriptReady || window.google) void render();
  }, [scriptReady, render, attempt]);

  return <div>
    <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={() => setScriptReady(true)} />
    <div ref={container} className={`flex min-h-11 w-full justify-center ${busy ? "pointer-events-none opacity-60" : ""}`} aria-busy={busy} />
    {busy && <p className="mt-3 text-center text-sm font-bold text-ink-soft">Signing you in…</p>}
    {error && <p className={`${errorClass} mt-3`} role="alert">{error}</p>}
    <Divider />
  </div>;
}

export function GoogleSignInButton({ label = "Continue with Google" }: { label?: string }) {
  if (GOOGLE_CLIENT_ID) return <GoogleIdentityButton label={label} />;
  return <GoogleRedirectButton label={label} />;
}

function GoogleRedirectButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setBusy(true);
    setError("");
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    const { error: oauthError } = await getSupabaseBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    // On success the browser navigates to Google, so only failures reach here.
    if (oauthError) {
      setError(oauthError.message);
      setBusy(false);
    }
  }

  return <div>
    <button className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-ink bg-card px-5 py-3.5 font-bold text-ink transition hover:bg-cream-soft disabled:cursor-wait disabled:opacity-60" type="button" disabled={busy} onClick={signIn}>
      <GoogleIcon />{busy ? "Redirecting to Google…" : label}
    </button>
    {error && <p className={`${errorClass} mt-3`} role="alert">{error}</p>}
    <Divider />
  </div>;
}
