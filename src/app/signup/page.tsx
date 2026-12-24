"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthLayout, errorClass, fieldClass, primaryButtonClass } from "@/components/auth/AuthLayout";
import { readableAuthEmailError } from "@/lib/auth-error";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { MINIMUM_AGE } from "@/lib/legal";
import { passwordError } from "@/lib/password";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function SignUpPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!agreed) return setError("Please tick the box about your age and our terms first.");
    const problem = passwordError(password);
    if (problem) return setError(problem);
    if (password !== confirmPassword) return setError("The passwords do not match.");

    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { first_name: firstName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/verified`,
        },
      });

      // Never say whether the email already has an account: that would tell a stranger who uses the site.
      // Supabase returns an ordinary-looking result for a registered email when confirmation is on.
      const alreadyRegistered = signUpError?.code === "user_already_exists" || signUpError?.code === "email_exists"
        || /already (been )?registered/i.test(signUpError?.message ?? "");
      if (signUpError && !alreadyRegistered) return setError(readableAuthEmailError(signUpError.message));
      if (data?.session) router.replace("/dashboard");
      else setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError("");
    try {
      const { error: resendError } = await getSupabaseBrowserClient().auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/verified` },
      });
      if (resendError) setError(readableAuthEmailError(resendError.message));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not resend the verification email.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return <AuthLayout eyebrow="One last step" title="Check your email" description={`If ${email} is new to BrainSoma, Supabase has sent it a verification email. Open the link to activate your account.`}>
      <div className="rounded-2xl border-2 border-ink bg-moss-soft p-5 text-sm leading-6 text-moss-dark">The email may take a minute to arrive. Check your spam or junk folder if you cannot see it.<p className="mt-3">Already have an account? You won’t get an email. <Link className="font-extrabold underline" href="/login">Sign in</Link> or <Link className="font-extrabold underline" href="/forgot-password">reset your password</Link> instead.</p></div>
      {error && <p className={`${errorClass} mt-4`}>{error}</p>}
      <button className={`${primaryButtonClass} mt-5`} disabled={busy} onClick={resend}>{busy ? "Sending…" : "Resend verification email"}</button>
      <p className="mt-6 text-center text-sm text-ink-soft"><Link className="font-bold text-orange-dark" href="/login">Back to sign in</Link></p>
    </AuthLayout>;
  }

  return <AuthLayout eyebrow="Create your account" title="Start mastering science" description="Create a free account to keep your progress across Biology, Chemistry and Physics. Supabase will email you a verification link after signup.">
    <label className="mb-6 flex gap-3 rounded-2xl border-2 border-ink bg-cream-soft p-4 text-sm leading-6">
      <input type="checkbox" form="signup-form" required checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-orange-dark" />
      <span>I am {MINIMUM_AGE} or over. If I am under 13, a parent or carer knows I am signing up. By creating an account you agree to our <Link className="font-extrabold text-orange-dark underline" href="/terms" target="_blank">Terms</Link>. Our <Link className="font-extrabold text-orange-dark underline" href="/privacy" target="_blank">Privacy notice</Link> explains how we use your information.</span>
    </label>
    {/* Google creates the account in one click, so its button waits for the box above. */}
    <div inert={!agreed} className={agreed ? undefined : "opacity-50"}><GoogleSignInButton label="Sign up with Google" /></div>
    <form id="signup-form" className="space-y-5" onSubmit={submit}>
      <label className="block text-sm font-bold">First name<input className={fieldClass} value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" placeholder="Your first name" required /></label>
      <label className="block text-sm font-bold">Email address<input className={fieldClass} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
      <label className="block text-sm font-bold">Password<div className="relative"><input className={`${fieldClass} pr-16`} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="At least 8 characters" minLength={8} required /><button className="absolute right-4 top-[1.3rem] text-xs font-black text-orange-dark" type="button" onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? "Hide" : "Show"}</button></div></label>
      <label className="block text-sm font-bold">Confirm password<input className={fieldClass} type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Type your password again" required /></label>
      {error && <p className={errorClass} role="alert">{error}</p>}
      <button className={primaryButtonClass} disabled={busy} type="submit">{busy ? "Creating account…" : "Create free account"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-ink-soft">Already have an account? <Link className="font-extrabold text-orange-dark" href="/login">Sign in</Link></p>
  </AuthLayout>;
}
