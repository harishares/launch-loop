"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Code2, Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LaunchLoopLogo } from "@/components/LaunchLoopLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AuthForm({ mode }: { mode: "login" | "register" | "forgot" }) {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleOAuth = async (provider: "google" | "github" | "linkedin_oidc") => {
    if (!supabase) {
      setError("Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setError("Supabase is not configured yet. Add your Supabase URL and Anon Key in .env.local.");
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.push("/dashboard");
        router.refresh();
      } else if (mode === "register") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
        } else {
          setMessage("Account created! Check your email for the confirmation link before signing in.");
        }
      } else {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
        });
        if (resetErr) throw resetErr;
        setMessage("Password reset instructions have been sent if an account exists for that email.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication request failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>

      <div className="ll-card w-full max-w-md p-8 shadow-2xl shadow-black/40">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/">
            <LaunchLoopLogo size="md" />
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight">
          {mode === "login"
            ? "Welcome back"
            : mode === "register"
              ? "Create your account"
              : "Reset password"}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {mode === "forgot"
            ? "Enter your account email to receive a reset link."
            : "Continue your journey from idea to investment-ready."}
        </p>

        {!supabase && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            Supabase credentials are not configured in <code>.env.local</code> yet. Configure{" "}
            <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to
            enable authentication.
          </div>
        )}

        {mode !== "forgot" && (
          <>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleOAuth("google")}
                className="ll-btn-secondary flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium"
              >
                <Mail size={16} />
                <span>Continue with Google</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleOAuth("github")}
                className="ll-btn-secondary flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium"
              >
                <Code2 size={16} />
                <span>Continue with GitHub</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleOAuth("linkedin_oidc")}
                className="ll-btn-secondary flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium"
              >
                <Briefcase size={16} />
                <span>Continue with LinkedIn</span>
              </button>
            </div>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span>or email</span>
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === "register" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Full name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="ll-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="ll-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="ll-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {mode === "login" && (
            <div className="flex justify-end">
              <Link
                href="/auth/forgot-password"
                className="text-xs text-[var(--text-secondary)] hover:text-emerald-400"
              >
                Forgot password?
              </Link>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ll-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                <span>
                  {mode === "login"
                    ? "Continue"
                    : mode === "register"
                      ? "Create account"
                      : "Send reset link"}
                </span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[var(--text-secondary)]">
          {mode === "login" ? (
            <>
              New to LaunchLoop?{" "}
              <Link href="/auth/register" className="font-medium text-emerald-400 hover:underline">
                Start free
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/auth/login" className="font-medium text-emerald-400 hover:underline">
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
