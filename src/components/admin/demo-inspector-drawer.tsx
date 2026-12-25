"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Activity,
  Check,
  Copy,
  ExternalLink,
  FileUp,
  Loader2,
  Lock,
  LockOpen,
  RotateCcw,
  Save,
  Settings2,
  Trash2,
  X,
} from "lucide-react";

import type { DemoStatus, DemoVisibility } from "@/lib/demos";
import type {
  ManagedDemo,
  ManagedDemoDetail,
} from "@/lib/server/demos-store";

import {
  extractDomain,
  formatAbsoluteDate,
  formatRelativeTime,
  presetExpiryLocalValue,
  summarizeUserAgent,
  toDatetimeLocalValue,
} from "./admin-helpers";

interface DemoInspectorDrawerProps {
  slug: string;
  onClose: () => void;
  onUpdated: (demo: ManagedDemo) => void;
  onDeleted: (slug: string) => void;
  onCopyUrl: (url: string) => void;
}

export default function DemoInspectorDrawer({
  slug,
  onClose,
  onUpdated,
  onDeleted,
  onCopyUrl,
}: DemoInspectorDrawerProps) {
  const [detail, setDetail] = useState<ManagedDemoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"settings" | "visits">("settings");

  // Editable form state
  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<DemoStatus>("active");
  const [visibility, setVisibility] = useState<DemoVisibility>("unlisted");
  const [indexableMode, setIndexableMode] = useState<"auto" | "true" | "false">(
    "auto"
  );
  const [internalNotes, setInternalNotes] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [expiresAtLocal, setExpiresAtLocal] = useState("");
  const [newPasscode, setNewPasscode] = useState("");
  const [clearPasscode, setClearPasscode] = useState(false);
  const [htmlContent, setHtmlContent] = useState("");
  const [targetUrl, setTargetUrl] = useState("");

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  function hydrateForm(d: ManagedDemoDetail) {
    setDetail(d);
    setTitle(d.title);
    setClient(d.client);
    setDescription(d.description);
    setStatus(d.status);
    setVisibility(d.visibility);
    setIndexableMode(
      d.indexable === null ? "auto" : d.indexable ? "true" : "false"
    );
    setInternalNotes(d.internalNotes);
    setTagsRaw(d.tags.join(", "));
    setExpiresAtLocal(toDatetimeLocalValue(d.expiresAt));
    setNewPasscode("");
    setClearPasscode(false);
    setHtmlContent(d.htmlContent ?? "");
    setTargetUrl(d.targetUrl ?? "");
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFeedback(null);
    setConfirmDelete(false);

    fetch(`/api/admin/demos/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Failed to load demo details.");
        }
        return (await res.json()) as { demo: ManagedDemoDetail };
      })
      .then((data) => {
        if (!active) return;
        hydrateForm(data.demo);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({
          type: "error",
          message: err instanceof Error ? err.message : "Load error",
        });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function handleHtmlUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: "error", message: "HTML file exceeds 2 MB limit." });
      return;
    }
    const text = await file.text();
    setHtmlContent(text);
    setFeedback({ type: "ok", message: `Loaded "${file.name}" — click Save Changes.` });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || saving) return;

    setSaving(true);
    setFeedback(null);

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Record<string, unknown> = {
      title: title.trim(),
      client: client.trim(),
      description: description.trim(),
      status,
      visibility,
      indexable:
        indexableMode === "auto" ? null : indexableMode === "true",
      internalNotes: internalNotes.trim(),
      tags,
      expiresAt: expiresAtLocal ? new Date(expiresAtLocal).toISOString() : null,
    };

    if (clearPasscode) {
      payload.passcode = null;
    } else if (newPasscode.trim()) {
      payload.passcode = newPasscode.trim();
    }

    if (detail.kind === "html") {
      payload.htmlContent = htmlContent;
    }
    if (detail.kind === "redirect") {
      payload.targetUrl = targetUrl.trim();
    }

    try {
      const response = await fetch(
        `/api/admin/demos/${encodeURIComponent(slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json().catch(() => ({}))) as {
        demo?: ManagedDemoDetail;
        error?: string;
      };

      if (!response.ok || !data.demo) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to save changes.",
        });
        setSaving(false);
        return;
      }

      hydrateForm(data.demo);
      onUpdated(data.demo);
      setFeedback({ type: "ok", message: "Saved live to SQLite." });
    } catch {
      setFeedback({ type: "error", message: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetToCodeDefaults() {
    if (!detail || saving) return;
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/demos/${encodeURIComponent(slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resetToCodeDefaults: true }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        demo?: ManagedDemoDetail;
        error?: string;
      };
      if (!response.ok || !data.demo) {
        setFeedback({
          type: "error",
          message: data.error || "Reset failed.",
        });
        setSaving(false);
        return;
      }
      hydrateForm(data.demo);
      onUpdated(data.demo);
      setFeedback({
        type: "ok",
        message: "Restored metadata & lifecycle to src/lib/demos.ts defaults.",
      });
    } catch {
      setFeedback({ type: "error", message: "Network error while resetting." });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetVisits() {
    if (!detail || saving) return;
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/demos/${encodeURIComponent(slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resetVisits: true }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        demo?: ManagedDemoDetail;
        error?: string;
      };
      if (!response.ok || !data.demo) {
        setFeedback({
          type: "error",
          message: data.error || "Could not reset visit stats.",
        });
        setSaving(false);
        return;
      }
      hydrateForm(data.demo);
      onUpdated(data.demo);
      setFeedback({ type: "ok", message: "Visit stats cleared." });
    } catch {
      setFeedback({ type: "error", message: "Network error while clearing visits." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!detail || deleting) return;
    setDeleting(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/demos/${encodeURIComponent(slug)}`,
        { method: "DELETE" }
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Delete failed.",
        });
        setDeleting(false);
        return;
      }
      onDeleted(slug);
    } catch {
      setFeedback({ type: "error", message: "Network error while deleting." });
      setDeleting(false);
    }
  }

  return (
    <div
      className='fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs'
      role='dialog'
      aria-modal='true'
      aria-label='Manage link details'
    >
      <div className='flex h-full w-full max-w-xl flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl'>
        {/* Header */}
        <div className='flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-4'>
          <div className='min-w-0'>
            <div className='flex items-center gap-2'>
              <span className='truncate font-mono text-xs text-zinc-400'>
                {detail ? detail.sharePath : `/demos/${slug}`}
              </span>
              {detail && (
                <span className='rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 uppercase'>
                  {detail.source} · {detail.kind}
                </span>
              )}
            </div>
            <h2 className='mt-1 truncate text-base font-semibold text-zinc-50'>
              {detail?.title ?? slug}
            </h2>
          </div>

          <button
            type='button'
            onClick={onClose}
            aria-label='Close panel'
            className='rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        {/* Quick share bar + tabs */}
        {detail && (
          <div className='border-b border-zinc-800 bg-zinc-900/30 px-6 py-3'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => {
                    onCopyUrl(detail.shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className='inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800'
                >
                  {copied ? (
                    <Check className='h-3.5 w-3.5 text-emerald-400' />
                  ) : (
                    <Copy className='h-3.5 w-3.5' />
                  )}
                  {copied ? "Copied" : "Copy Share URL"}
                </button>
                <a
                  href={detail.sharePath}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800'
                >
                  <ExternalLink className='h-3.5 w-3.5' />
                  Open Preview
                </a>
              </div>

              <div className='inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs'>
                <button
                  type='button'
                  onClick={() => setTab("settings")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                    tab === "settings"
                      ? "bg-zinc-800 text-zinc-50"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Settings2 className='h-3.5 w-3.5' />
                  Settings
                </button>
                <button
                  type='button'
                  onClick={() => setTab("visits")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                    tab === "visits"
                      ? "bg-zinc-800 text-zinc-50"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Activity className='h-3.5 w-3.5' />
                  Visits ({detail.visitCount})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Body */}
        <div className='flex-1 overflow-y-auto px-6 py-5'>
          {loading ? (
            <div className='flex h-48 items-center justify-center text-sm text-zinc-400'>
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              Loading link details...
            </div>
          ) : !detail ? (
            <p className='text-sm text-red-300'>
              {feedback?.message || "Link could not be loaded."}
            </p>
          ) : tab === "settings" ? (
            <form onSubmit={handleSave} className='space-y-5'>
              {feedback && (
                <div
                  role='status'
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    feedback.type === "ok"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  {feedback.message}
                </div>
              )}

              <div className='grid gap-4 sm:grid-cols-2'>
                <div>
                  <label className='block text-xs font-medium text-zinc-300'>
                    Title
                  </label>
                  <input
                    type='text'
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none'
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-zinc-300'>
                    Client
                  </label>
                  <input
                    type='text'
                    required
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none'
                  />
                </div>
              </div>

              <div>
                <label className='block text-xs font-medium text-zinc-300'>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none'
                />
              </div>

              <div className='grid gap-3 sm:grid-cols-3'>
                <div>
                  <label className='block text-xs font-medium text-zinc-300'>
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as DemoStatus)}
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none'
                  >
                    <option value='active'>Active</option>
                    <option value='draft'>Draft</option>
                    <option value='archived'>Archived</option>
                  </select>
                </div>

                <div>
                  <label className='block text-xs font-medium text-zinc-300'>
                    Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as DemoVisibility)
                    }
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none'
                  >
                    <option value='unlisted'>Unlisted</option>
                    <option value='public'>Public</option>
                  </select>
                </div>

                <div>
                  <label className='block text-xs font-medium text-zinc-300'>
                    Search Indexing
                  </label>
                  <select
                    value={indexableMode}
                    onChange={(e) =>
                      setIndexableMode(
                        e.target.value as "auto" | "true" | "false"
                      )
                    }
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none'
                  >
                    <option value='auto'>Auto (public only)</option>
                    <option value='false'>Force noindex</option>
                    <option value='true'>Force index</option>
                  </select>
                </div>
              </div>

              {/* Expiration */}
              <div className='rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <label className='text-xs font-medium text-zinc-200'>
                    Link Expiration
                  </label>
                  <div className='flex gap-1'>
                    {[
                      { label: "+24h", hrs: 24 },
                      { label: "+7d", hrs: 168 },
                      { label: "+30d", hrs: 720 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type='button'
                        onClick={() =>
                          setExpiresAtLocal(presetExpiryLocalValue(p.hrs))
                        }
                        className='rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      >
                        {p.label}
                      </button>
                    ))}
                    {expiresAtLocal && (
                      <button
                        type='button'
                        onClick={() => setExpiresAtLocal("")}
                        className='rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type='datetime-local'
                  value={expiresAtLocal}
                  onChange={(e) => setExpiresAtLocal(e.target.value)}
                  className='mt-2 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none'
                />
                {detail.isExpired && (
                  <p className='mt-1.5 text-[11px] text-amber-400'>
                    Currently expired — visitors see the expired preview notice
                    until cleared or extended.
                  </p>
                )}
              </div>

              {/* Client Passcode Gate */}
              <div className='rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    {detail.hasPasscode && !clearPasscode ? (
                      <Lock className='h-3.5 w-3.5 text-amber-400' />
                    ) : (
                      <LockOpen className='h-3.5 w-3.5 text-zinc-500' />
                    )}
                    <span className='text-xs font-medium text-zinc-200'>
                      Client Access Passcode
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      detail.hasPasscode && !clearPasscode
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {clearPasscode
                      ? "Will remove on save"
                      : detail.hasPasscode
                        ? "Passcode active"
                        : "Open link"}
                  </span>
                </div>

                <div className='mt-2.5 flex gap-2'>
                  <input
                    type='text'
                    value={newPasscode}
                    onChange={(e) => {
                      setNewPasscode(e.target.value);
                      if (e.target.value) setClearPasscode(false);
                    }}
                    placeholder={
                      detail.hasPasscode
                        ? "Enter new passcode to rotate..."
                        : "Set a passcode to gate this preview..."
                    }
                    className='flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
                  />
                  {detail.hasPasscode && (
                    <button
                      type='button'
                      onClick={() => {
                        setClearPasscode((prev) => !prev);
                        setNewPasscode("");
                      }}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        clearPasscode
                          ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      {clearPasscode ? "Undo" : "Remove"}
                    </button>
                  )}
                </div>
                <p className='mt-1.5 text-[11px] text-zinc-500'>
                  Changing or removing the passcode immediately invalidates
                  previous client unlock cookies.
                </p>
              </div>

              {detail.kind === "redirect" && (
                <div>
                  <label className='block text-xs font-medium text-zinc-300'>
                    Destination URL
                  </label>
                  <input
                    type='url'
                    required
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none'
                  />
                </div>
              )}

              {detail.kind === "html" && (
                <div>
                  <div className='flex items-center justify-between'>
                    <label className='block text-xs font-medium text-zinc-300'>
                      HTML Source
                    </label>
                    <label className='inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-zinc-700'>
                      <FileUp className='h-3 w-3' />
                      Replace from .html
                      <input
                        type='file'
                        accept='.html,.htm,text/html'
                        onChange={handleHtmlUpload}
                        className='hidden'
                      />
                    </label>
                  </div>
                  <textarea
                    rows={8}
                    required
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 font-mono text-xs leading-relaxed text-zinc-200 focus:border-zinc-500 focus:outline-none'
                  />
                </div>
              )}

              <div>
                <label className='block text-xs font-medium text-zinc-300'>
                  Tags (comma-separated)
                </label>
                <input
                  type='text'
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none'
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-zinc-300'>
                  Private Internal Notes (owner-only)
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder='Client contact, call notes, deal context...'
                  className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
                />
              </div>

              <div className='flex items-center justify-end gap-2 pt-1'>
                <button
                  type='submit'
                  disabled={saving}
                  className='inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50'
                >
                  {saving ? (
                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <Save className='h-3.5 w-3.5' />
                  )}
                  Save Changes
                </button>
              </div>

              {/* Maintenance / Danger zone */}
              <div className='mt-6 rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-4'>
                <p className='text-xs font-semibold text-zinc-300'>
                  Lifecycle &amp; Maintenance
                </p>
                {detail.source === "code" && detail.codeRegistered ? (
                  <div className='mt-2.5 flex flex-wrap items-center justify-between gap-3'>
                    <p className='max-w-xs text-[11px] leading-relaxed text-zinc-500'>
                      Registered in <code className='font-mono'>src/lib/demos.ts</code>.
                      Code-backed demos cannot be deleted here — archive it to
                      disable access, or reset overrides back to code defaults.
                    </p>
                    <button
                      type='button'
                      onClick={handleResetToCodeDefaults}
                      disabled={saving}
                      className='inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500'
                    >
                      <RotateCcw className='h-3.5 w-3.5' />
                      Reset to code defaults
                    </button>
                  </div>
                ) : (
                  <div className='mt-2.5 flex flex-wrap items-center justify-between gap-3'>
                    <p className='max-w-xs text-[11px] leading-relaxed text-zinc-500'>
                      Permanently remove this DB-managed link and its visit logs
                      from SQLite.
                    </p>
                    {!confirmDelete ? (
                      <button
                        type='button'
                        onClick={() => setConfirmDelete(true)}
                        className='inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20'
                      >
                        <Trash2 className='h-3.5 w-3.5' />
                        Delete Link
                      </button>
                    ) : (
                      <div className='flex items-center gap-2'>
                        <button
                          type='button'
                          onClick={() => setConfirmDelete(false)}
                          className='rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300'
                        >
                          Cancel
                        </button>
                        <button
                          type='button'
                          onClick={handleDelete}
                          disabled={deleting}
                          className='inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50'
                        >
                          {deleting && (
                            <Loader2 className='h-3.5 w-3.5 animate-spin' />
                          )}
                          Confirm Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </form>
          ) : (
            <div className='space-y-5'>
              {feedback && (
                <div
                  role='status'
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    feedback.type === "ok"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  {feedback.message}
                </div>
              )}

              <div className='grid grid-cols-3 gap-3'>
                <div className='rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5'>
                  <p className='text-[11px] text-zinc-400'>Total Views</p>
                  <p className='mt-1 font-mono text-xl font-semibold text-zinc-50'>
                    {detail.visitCount}
                  </p>
                </div>
                <div className='rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5'>
                  <p className='text-[11px] text-zinc-400'>Unique Visitor Days</p>
                  <p className='mt-1 font-mono text-xl font-semibold text-zinc-50'>
                    {detail.uniqueVisitorDays}
                  </p>
                </div>
                <div className='rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5'>
                  <p className='text-[11px] text-zinc-400'>Last Viewed</p>
                  <p className='mt-1 text-xs font-medium text-zinc-200'>
                    {formatRelativeTime(detail.lastViewedAt)}
                  </p>
                </div>
              </div>

              <div className='flex items-center justify-between'>
                <p className='text-xs font-medium text-zinc-300'>
                  Recent Visits (bots &amp; owner sessions excluded)
                </p>
                {detail.visitCount > 0 && (
                  <button
                    type='button'
                    onClick={handleResetVisits}
                    disabled={saving}
                    className='rounded-lg border border-zinc-800 px-2.5 py-1 text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  >
                    Reset counter
                  </button>
                )}
              </div>

              {detail.recentVisits.length === 0 ? (
                <div className='rounded-xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500'>
                  No client visits recorded yet. Open the share link from an
                  incognito window or send it to a client to see live activity.
                </div>
              ) : (
                <div className='overflow-hidden rounded-xl border border-zinc-800'>
                  <table className='w-full text-left text-xs'>
                    <thead className='border-b border-zinc-800 bg-zinc-900/70 text-[11px] text-zinc-400'>
                      <tr>
                        <th className='px-3 py-2 font-medium'>Time</th>
                        <th className='px-3 py-2 font-medium'>Client</th>
                        <th className='px-3 py-2 font-medium'>Referrer</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-zinc-800/70'>
                      {detail.recentVisits.map((visit) => (
                        <tr key={visit.id} className='bg-zinc-950/60'>
                          <td
                            className='whitespace-nowrap px-3 py-2 font-mono text-[11px] text-zinc-300'
                            title={formatAbsoluteDate(visit.visitedAt)}
                          >
                            {formatRelativeTime(visit.visitedAt)}
                          </td>
                          <td className='px-3 py-2 text-[11px] text-zinc-300'>
                            {summarizeUserAgent(visit.userAgent)}
                          </td>
                          <td className='max-w-[140px] truncate px-3 py-2 text-[11px] text-zinc-400'>
                            {extractDomain(visit.referer)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
