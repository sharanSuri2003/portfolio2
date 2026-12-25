"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface LoginFormProps {
  authConfigured: boolean;
  authMode: "hash" | "plaintext-dev" | "unconfigured";
}

export default function LoginForm({
  authConfigured,
  authMode,
}: LoginFormProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || submitting || !authConfigured) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(payload.error || "Sign-in failed. Please check your password.");
        setSubmitting(false);
        return;
      }

      window.location.assign("/admin");
    } catch {
      setError("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className='flex min-h-dvh flex-col items-center justify-center bg-zinc-950 px-6 py-12 text-zinc-100'>
      <div className='w-full max-w-sm'>
        <div className='mb-8 flex items-center justify-center gap-2.5 text-zinc-300'>
          <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-100'>
            <ShieldCheck className='h-4 w-4' />
          </div>
          <div>
            <p className='font-mono text-xs font-medium tracking-wider text-zinc-200 uppercase'>
              sharansuri.in
            </p>
            <p className='text-[11px] text-zinc-500'>Owner Admin Console</p>
          </div>
        </div>

        <div className='rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-7 shadow-2xl'>
          <h1 className='text-lg font-semibold tracking-tight text-zinc-50'>
            Sign in to continue
          </h1>
          <p className='mt-1.5 text-xs leading-relaxed text-zinc-400'>
            Private control panel for hosted client previews, shareable links,
            and visit activity.
          </p>

          {!authConfigured ? (
            <div className='mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200'>
              <div className='flex items-start gap-2.5'>
                <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-amber-400' />
                <div className='space-y-1.5'>
                  <p className='font-medium text-amber-100'>
                    Credentials not configured
                  </p>
                  <p className='leading-relaxed text-amber-200/80'>
                    Run <code className='rounded bg-black/40 px-1.5 py-0.5'>npm run hash-password</code>{" "}
                    and set <code className='rounded bg-black/40 px-1.5 py-0.5'>ADMIN_PASSWORD_HASH</code>{" "}
                    plus <code className='rounded bg-black/40 px-1.5 py-0.5'>SESSION_SECRET</code>{" "}
                    in <code className='rounded bg-black/40 px-1.5 py-0.5'>.env</code>.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className='mt-6 space-y-4'>
              <div>
                <label
                  htmlFor='admin-password'
                  className='block text-xs font-medium text-zinc-300'
                >
                  Admin Password
                </label>
                <div className='relative mt-1.5'>
                  <input
                    id='admin-password'
                    name='password'
                    type={showPassword ? "text" : "password"}
                    autoComplete='current-password'
                    autoFocus
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder='Enter owner password'
                    className='w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-10 pl-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
                  />
                  <button
                    type='button'
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className='absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 transition hover:text-zinc-300'
                  >
                    {showPassword ? (
                      <EyeOff className='h-4 w-4' />
                    ) : (
                      <Eye className='h-4 w-4' />
                    )}
                  </button>
                </div>
              </div>

              {authMode === "plaintext-dev" && (
                <p className='text-[11px] text-amber-400/80'>
                  Using local <code className='font-mono'>ADMIN_PASSWORD</code>{" "}
                  fallback. Prefer <code className='font-mono'>ADMIN_PASSWORD_HASH</code>{" "}
                  in production.
                </p>
              )}

              {error && (
                <div
                  role='alert'
                  className='rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300'
                >
                  {error}
                </div>
              )}

              <button
                type='submit'
                disabled={submitting || !password}
                className='flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50'
              >
                {submitting ? (
                  <>
                    <Loader2 className='h-4 w-4 animate-spin' />
                    Signing in...
                  </>
                ) : (
                  <>
                    Enter Dashboard
                    <ArrowRight className='h-4 w-4' />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        <p className='mt-6 text-center text-[11px] text-zinc-600'>
          Protected session · Noindex · SQLite-backed
        </p>
      </div>
    </main>
  );
}
