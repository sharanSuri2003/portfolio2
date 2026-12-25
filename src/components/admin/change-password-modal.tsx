"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, X } from "lucide-react";

interface ChangePasswordModalProps {
  onClose: () => void;
  onUpdated: () => void;
}

export default function ChangePasswordModal({
  onClose,
  onUpdated,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error || "Could not update password.");
        return;
      }

      onUpdated();
    } catch {
      setError("Network error while updating password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'
      role='dialog'
      aria-modal='true'
      aria-labelledby='change-password-title'
    >
      <div className='w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl'>
        <div className='flex items-start justify-between gap-4'>
          <div className='flex items-center gap-3'>
            <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-100'>
              <KeyRound className='h-4 w-4' />
            </div>
            <div>
              <h2
                id='change-password-title'
                className='text-sm font-semibold text-zinc-50'
              >
                Change Admin Password
              </h2>
              <p className='text-xs text-zinc-400'>
                Saved securely in SQLite; other active sessions will be signed out.
              </p>
            </div>
          </div>

          <button
            type='button'
            onClick={onClose}
            aria-label='Close'
            className='rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='mt-5 space-y-4'>
          <div>
            <label
              htmlFor='current-password'
              className='block text-xs font-medium text-zinc-300'
            >
              Current password
            </label>
            <input
              id='current-password'
              type='password'
              autoComplete='current-password'
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-500'
            />
          </div>

          <div>
            <label
              htmlFor='new-password'
              className='block text-xs font-medium text-zinc-300'
            >
              New password (min 8 characters)
            </label>
            <input
              id='new-password'
              type='password'
              autoComplete='new-password'
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-500'
            />
          </div>

          <div>
            <label
              htmlFor='confirm-password'
              className='block text-xs font-medium text-zinc-300'
            >
              Confirm new password
            </label>
            <input
              id='confirm-password'
              type='password'
              autoComplete='new-password'
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-500'
            />
          </div>

          {error && (
            <p className='rounded-xl border border-red-500/30 bg-red-950/50 px-3 py-2 text-xs text-red-200'>
              {error}
            </p>
          )}

          <div className='flex items-center justify-end gap-2 pt-2'>
            <button
              type='button'
              onClick={onClose}
              className='rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={saving}
              className='rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50'
            >
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
