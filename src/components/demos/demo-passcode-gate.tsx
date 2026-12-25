"use client";

import { useState, type FormEvent } from "react";
import { Lock, ArrowRight, Loader2 } from "lucide-react";

interface DemoPasscodeGateProps {
  slug: string;
  title: string;
  client: string;
}

export default function DemoPasscodeGate({
  slug,
  title,
  client,
}: DemoPasscodeGateProps) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passcode.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/demos/${encodeURIComponent(slug)}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(payload.error || "Incorrect passcode. Please try again.");
        setSubmitting(false);
        return;
      }

      window.location.reload();
    } catch {
      setError("Network error while verifying passcode. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className='flex min-h-dvh items-center justify-center bg-neutral-950 px-6 py-12 text-neutral-100'>
      <div className='w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/75 p-8 shadow-2xl'>
        <div className='mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-950 text-neutral-200'>
          <Lock className='h-5 w-5' />
        </div>

        <div className='mt-5 text-center'>
          <p className='text-[11px] font-medium tracking-[0.18em] text-neutral-400 uppercase'>
            {client} · Protected Preview
          </p>
          <h1 className='mt-2 text-xl font-semibold tracking-tight text-neutral-50'>
            {title}
          </h1>
          <p className='mt-2.5 text-sm leading-relaxed text-neutral-400'>
            Enter the access passcode shared with you to unlock this client
            preview.
          </p>
        </div>

        <form onSubmit={handleSubmit} className='mt-6 space-y-4'>
          <div>
            <label
              htmlFor='demo-passcode'
              className='block text-xs font-medium text-neutral-300'
            >
              Access Passcode
            </label>
            <input
              id='demo-passcode'
              name='passcode'
              type='password'
              autoComplete='off'
              autoFocus
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder='Enter passcode'
              className='mt-1.5 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-400 focus:outline-none'
            />
          </div>

          {error && (
            <p
              role='alert'
              className='rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300'
            >
              {error}
            </p>
          )}

          <button
            type='submit'
            disabled={submitting || !passcode.trim()}
            className='flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50'
          >
            {submitting ? (
              <>
                <Loader2 className='h-4 w-4 animate-spin' />
                Verifying...
              </>
            ) : (
              <>
                Unlock Preview
                <ArrowRight className='h-4 w-4' />
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
