"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Code2,
  ExternalLink,
  FileUp,
  Loader2,
  Lock,
  Sparkles,
  X,
} from "lucide-react";

import type { DemoStatus, DemoVisibility } from "@/lib/demos";
import type { ManagedDemo } from "@/lib/server/demos-store";

import {
  presetExpiryLocalValue,
  slugifyInput,
  STARTER_HTML_TEMPLATE,
} from "./admin-helpers";

interface CreateDemoModalProps {
  siteUrl: string;
  onClose: () => void;
  onCreated: (demo: ManagedDemo) => void;
}

export default function CreateDemoModal({
  siteUrl,
  onClose,
  onCreated,
}: CreateDemoModalProps) {
  const [kind, setKind] = useState<"html" | "redirect">("html");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<DemoStatus>("active");
  const [visibility, setVisibility] = useState<DemoVisibility>("unlisted");
  const [targetUrl, setTargetUrl] = useState("");
  const [htmlContent, setHtmlContent] = useState(STARTER_HTML_TEMPLATE);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [expiresAtLocal, setExpiresAtLocal] = useState("");
  const [passcode, setPasscode] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugTouched) {
      setSlug(slugifyInput(nextTitle));
    }
  }

  async function handleHtmlFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("HTML file exceeds the 2 MB limit.");
      return;
    }
    const text = await file.text();
    setHtmlContent(text);
    setUploadedFileName(file.name);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const cleanSlug = slugifyInput(slug);
    if (!cleanSlug) {
      setError("Please enter a valid lowercase kebab-case slug.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const expiresAt = expiresAtLocal
      ? new Date(expiresAtLocal).toISOString()
      : null;

    try {
      const response = await fetch("/api/admin/demos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: cleanSlug,
          kind,
          title: title.trim(),
          client: client.trim(),
          description: description.trim(),
          status,
          visibility,
          targetUrl: kind === "redirect" ? targetUrl.trim() : undefined,
          htmlContent: kind === "html" ? htmlContent : undefined,
          expiresAt,
          passcode: passcode.trim() || null,
          tags,
          internalNotes: internalNotes.trim(),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        demo?: ManagedDemo;
        error?: string;
      };

      if (!response.ok || !payload.demo) {
        setError(payload.error || "Could not create managed link.");
        setSubmitting(false);
        return;
      }

      onCreated(payload.demo);
    } catch {
      setError("Network error while creating managed link.");
      setSubmitting(false);
    }
  }

  const previewPath =
    kind === "redirect"
      ? `/go/${slug || "your-slug"}`
      : `/demos/${slug || "your-slug"}`;

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs'
      role='dialog'
      aria-modal='true'
      aria-labelledby='create-demo-title'
    >
      <div className='flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl'>
        <div className='flex items-center justify-between border-b border-zinc-800 px-6 py-4'>
          <div>
            <h2
              id='create-demo-title'
              className='text-base font-semibold text-zinc-50'
            >
              Create Managed Client Link
            </h2>
            <p className='mt-0.5 text-xs text-zinc-400'>
              Stored in SQLite and served live immediately — no rebuild required.
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close modal'
            className='rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className='flex-1 space-y-5 overflow-y-auto px-6 py-5'
        >
          {/* Link kind selector */}
          <div className='grid grid-cols-2 gap-3'>
            <button
              type='button'
              onClick={() => setKind("html")}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                kind === "html"
                  ? "border-zinc-300 bg-zinc-900 text-zinc-50"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <Code2 className='mt-0.5 h-4 w-4 shrink-0' />
              <div>
                <p className='text-xs font-semibold'>Standalone HTML Demo</p>
                <p className='mt-0.5 text-[11px] text-zinc-400'>
                  Paste or upload HTML served in an isolated sandbox at{" "}
                  <code className='font-mono'>/demos/&lt;slug&gt;</code>
                </p>
              </div>
            </button>

            <button
              type='button'
              onClick={() => setKind("redirect")}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                kind === "redirect"
                  ? "border-zinc-300 bg-zinc-900 text-zinc-50"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <ExternalLink className='mt-0.5 h-4 w-4 shrink-0' />
              <div>
                <p className='text-xs font-semibold'>Branded Short Redirect</p>
                <p className='mt-0.5 text-[11px] text-zinc-400'>
                  Tracked redirect with expiry &amp; passcode at{" "}
                  <code className='font-mono'>/go/&lt;slug&gt;</code>
                </p>
              </div>
            </button>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Title *
              </label>
              <input
                type='text'
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder='Acme Rebrand — Interactive Deck'
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
              />
            </div>

            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Client / Organization *
              </label>
              <input
                type='text'
                required
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder='Acme Studio'
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
              />
            </div>
          </div>

          <div>
            <label className='block text-xs font-medium text-zinc-300'>
              URL Slug *
            </label>
            <input
              type='text'
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
              }}
              placeholder='acme-rebrand-deck'
              className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
            />
            <p className='mt-1 font-mono text-[11px] text-zinc-500'>
              Share URL: {siteUrl}
              {previewPath}
            </p>
          </div>

          <div>
            <label className='block text-xs font-medium text-zinc-300'>
              Summary Description
            </label>
            <input
              type='text'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='Concise preview description for share metadata'
              className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
            />
          </div>

          {kind === "redirect" ? (
            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Destination URL *
              </label>
              <input
                type='url'
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder='https://figma.com/proto/...'
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
              />
            </div>
          ) : (
            <div>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <label className='block text-xs font-medium text-zinc-300'>
                  Standalone HTML Document *
                </label>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={() => {
                      setHtmlContent(STARTER_HTML_TEMPLATE);
                      setUploadedFileName(null);
                    }}
                    className='inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100'
                  >
                    <Sparkles className='h-3 w-3' />
                    Starter template
                  </button>
                  <label className='inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-zinc-500'>
                    <FileUp className='h-3 w-3' />
                    {uploadedFileName ? uploadedFileName : "Upload .html"}
                    <input
                      type='file'
                      accept='.html,.htm,text/html'
                      onChange={handleHtmlFileUpload}
                      className='hidden'
                    />
                  </label>
                </div>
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

          <div className='grid gap-4 sm:grid-cols-2'>
            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DemoStatus)}
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none'
              >
                <option value='active'>Active (live)</option>
                <option value='draft'>Draft (direct link, noindex)</option>
                <option value='archived'>Archived (blocked)</option>
              </select>
            </div>

            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Visibility
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as DemoVisibility)}
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none'
              >
                <option value='unlisted'>Unlisted (private direct link)</option>
                <option value='public'>Public (listed on /demos)</option>
              </select>
            </div>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div>
              <div className='flex items-center justify-between'>
                <label className='block text-xs font-medium text-zinc-300'>
                  Optional Expiration
                </label>
                <div className='flex gap-1'>
                  {[
                    { label: "24h", hrs: 24 },
                    { label: "7d", hrs: 168 },
                    { label: "30d", hrs: 720 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type='button'
                      onClick={() =>
                        setExpiresAtLocal(presetExpiryLocalValue(p.hrs))
                      }
                      className='rounded border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                    >
                      +{p.label}
                    </button>
                  ))}
                  {expiresAtLocal && (
                    <button
                      type='button'
                      onClick={() => setExpiresAtLocal("")}
                      className='rounded border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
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
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none'
              />
            </div>

            <div>
              <label className='flex items-center gap-1.5 text-xs font-medium text-zinc-300'>
                <Lock className='h-3 w-3 text-zinc-400' />
                Optional Client Passcode
              </label>
              <input
                type='text'
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder='Leave blank for open link'
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
              />
            </div>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Tags (comma-separated)
              </label>
              <input
                type='text'
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder='pitch, deck, landing'
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
              />
            </div>

            <div>
              <label className='block text-xs font-medium text-zinc-300'>
                Private Internal Notes
              </label>
              <input
                type='text'
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder='Sent to client on WhatsApp...'
                className='mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none'
              />
            </div>
          </div>

          {error && (
            <div
              role='alert'
              className='rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300'
            >
              {error}
            </div>
          )}

          <div className='flex items-center justify-end gap-2.5 border-t border-zinc-800 pt-4'>
            <button
              type='button'
              onClick={onClose}
              className='rounded-xl border border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={submitting}
              className='inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50'
            >
              {submitting && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
              Create Managed Link
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
