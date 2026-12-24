"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthLayout, errorClass, fieldClass, primaryButtonClass } from "@/components/auth/AuthLayout";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { MINIMUM_AGE } from "@/lib/legal";
import { safeNextPath } from "@/lib/safe-next";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error: loginError } = await getSupabaseBrowserClient().auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) return setError(loginError.message.toLowerCase().includes("invalid login") ? "The email or password is incorrect." : loginError.message);
      const safeNext = safeNextPath(new URLSearchParams(window.location.search).get("next"));
      router.replace(safeNext);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not sign you in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout eyebrow="Welcome back" title="Sign in to BrainSoma" description="Continue from where you left off and keep building your GCSE science mastery.">
    {/* Google sign-in creates an account for anyone who doesn't have one yet. */}
    <p className="mb-5 text-xs leading-5 text-ink-soft">New to BrainSoma? Using Google here creates an account. You must be {MINIMUM_AGE} or over, and if you are under 13, a parent or carer must know. You also agree to our <Link className="font-bold text-orange-dark underline" href="/terms">Terms</Link>. Our <Link className="font-bold text-orange-dark underline" href="/privacy">Privacy notice</Link> explains how we use your information.</p>
    <GoogleSignInButton />
    <form className="space-y-5" onSubmit={submit}>
      <label className="block text-sm font-bold">Email address<input className={fieldClass} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
      <label className="block text-sm font-bold">Password<div className="relative"><input className={`${fieldClass} pr-16`} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" placeholder="Your password" required /><button className="absolute right-4 top-[1.3rem] text-xs font-black text-orange-dark" type="button" onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? "Hide" : "Show"}</button></div></label>
      <div className="text-right"><Link className="text-sm font-extrabold text-orange-dark" href="/forgot-password">Forgot password?</Link></div>
      {error && <p className={errorClass} role="alert">{error}</p>}
      <button className={primaryButtonClass} disabled={busy} type="submit">{busy ? "Signing in…" : "Sign in"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-ink-soft">New to BrainSoma? <Link className="font-extrabold text-orange-dark" href="/signup">Create an account</Link></p>
  </AuthLayout>;
}
