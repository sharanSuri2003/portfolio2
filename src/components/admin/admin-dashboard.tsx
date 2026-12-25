"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Archive,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

import type { DemoStatus, DemoVisibility } from "@/lib/demos";
import type {
  AdminDemosSummary,
  ManagedDemo,
  ManagedDemoKind,
} from "@/lib/server/demos-store";

import { formatAbsoluteDate, formatRelativeTime } from "./admin-helpers";
import ChangePasswordModal from "./change-password-modal";
import CreateDemoModal from "./create-demo-modal";
import DemoInspectorDrawer from "./demo-inspector-drawer";

interface AdminDashboardProps {
  initialDemos: ManagedDemo[];
  initialSummary: AdminDemosSummary;
  sessionExpiresAt: string;
  siteUrl: string;
}

function recomputeSummary(list: ManagedDemo[]): AdminDemosSummary {
  let codeCount = 0;
  let dbCount = 0;
  let active = 0;
  let draft = 0;
  let archived = 0;
  let expired = 0;
  let unlisted = 0;
  let pub = 0;
  let passcodeProtected = 0;
  let totalVisits = 0;
  let mostRecentView: AdminDemosSummary["mostRecentView"] = null;

  for (const d of list) {
    if (d.source === "code") codeCount += 1;
    else dbCount += 1;
    if (d.status === "active") active += 1;
    else if (d.status === "draft") draft += 1;
    else archived += 1;
    if (d.isExpired) expired += 1;
    if (d.visibility === "public") pub += 1;
    else unlisted += 1;
    if (d.hasPasscode) passcodeProtected += 1;
    totalVisits += d.visitCount;
    if (
      d.lastViewedAt &&
      (!mostRecentView || d.lastViewedAt > mostRecentView.lastViewedAt)
    ) {
      mostRecentView = {
        slug: d.slug,
        title: d.title,
        lastViewedAt: d.lastViewedAt,
      };
    }
  }

  return {
    total: list.length,
    codeCount,
    dbCount,
    active,
    draft,
    archived,
    expired,
    unlisted,
    public: pub,
    passcodeProtected,
    totalVisits,
    mostRecentView,
  };
}

export default function AdminDashboard({
  initialDemos,
  initialSummary,
  sessionExpiresAt,
  siteUrl,
}: AdminDashboardProps) {
  const [demos, setDemos] = useState<ManagedDemo[]>(initialDemos);
  const [summary, setSummary] = useState<AdminDemosSummary>(initialSummary);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DemoStatus>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | DemoVisibility
  >("all");
  const [kindFilter, setKindFilter] = useState<"all" | ManagedDemoKind>("all");
  const [protectionFilter, setProtectionFilter] = useState<
    "all" | "passcode" | "expiring"
  >("all");

  // UI overlays & quick action state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [inspectSlug, setInspectSlug] = useState<string | null>(null);
  const [busySlugs, setBusySlugs] = useState<Record<string, boolean>>({});
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone: "ok" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "ok" | "error" = "ok") => {
      const id = Date.now();
      setToast({ id, message, tone });
      setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3000);
    },
    []
  );

  const refreshDemos = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch("/api/admin/demos", { cache: "no-store" });
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (!response.ok) {
        throw new Error("Could not refresh links.");
      }
      const data = (await response.json()) as {
        demos: ManagedDemo[];
        summary: AdminDemosSummary;
      };
      setDemos(data.demos);
      setSummary(data.summary);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Failed to refresh",
        "error"
      );
    } finally {
      setRefreshing(false);
    }
  }, [showToast]);

  const handleCopyUrl = useCallback(
    async (url: string, slug?: string) => {
      try {
        await navigator.clipboard.writeText(url);
        if (slug) {
          setCopiedSlug(slug);
          setTimeout(() => {
            setCopiedSlug((curr) => (curr === slug ? null : curr));
          }, 1800);
        }
        showToast(`Copied ${url}`);
      } catch {
        showToast("Clipboard unavailable — copy from link address.", "error");
      }
    },
    [showToast]
  );

  async function quickPatch(
    slug: string,
    patch: Partial<{ status: DemoStatus; visibility: DemoVisibility }>,
    successLabel: string
  ) {
    setBusySlugs((prev) => ({ ...prev, [slug]: true }));
    try {
      const response = await fetch(
        `/api/admin/demos/${encodeURIComponent(slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      );
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as {
        demo?: ManagedDemo;
        error?: string;
      };
      if (!response.ok || !data.demo) {
        showToast(data.error || "Update failed.", "error");
        return;
      }
      const updatedDemo = data.demo;
      setDemos((prev) => {
        const next = prev.map((item) =>
          item.slug === slug ? updatedDemo : item
        );
        setSummary(recomputeSummary(next));
        return next;
      });
      showToast(successLabel);
    } catch {
      showToast("Network error while updating link.", "error");
    } finally {
      setBusySlugs((prev) => ({ ...prev, [slug]: false }));
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.location.assign("/login");
  }

  const filteredDemos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demos.filter((demo) => {
      if (statusFilter !== "all" && demo.status !== statusFilter) return false;
      if (visibilityFilter !== "all" && demo.visibility !== visibilityFilter)
        return false;
      if (kindFilter !== "all" && demo.kind !== kindFilter) return false;
      if (protectionFilter === "passcode" && !demo.hasPasscode) return false;
      if (protectionFilter === "expiring" && !demo.expiresAt) return false;

      if (q) {
        const haystack = [
          demo.slug,
          demo.title,
          demo.client,
          demo.description,
          demo.internalNotes,
          ...demo.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    demos,
    search,
    statusFilter,
    visibilityFilter,
    kindFilter,
    protectionFilter,
  ]);

  return (
    <div className='min-h-dvh bg-zinc-950 text-zinc-100'>
      {/* Sticky header */}
      <header className='sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md'>
        <div className='mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8'>
          <div className='flex items-center gap-3'>
            <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-100'>
              <ShieldCheck className='h-4 w-4' />
            </div>
            <div>
              <div className='flex items-center gap-2'>
                <h1 className='text-sm font-semibold tracking-tight text-zinc-50'>
                  sharansuri.in
                </h1>
                <span className='rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 uppercase'>
                  Admin
                </span>
              </div>
              <p className='text-[11px] text-zinc-500'>
                Client demos, shareable links &amp; SQLite live controls
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <span
              className='hidden text-[11px] text-zinc-500 md:inline'
              title={`Session expires ${formatAbsoluteDate(sessionExpiresAt)}`}
            >
              Session active
            </span>

            <button
              type='button'
              onClick={refreshDemos}
              disabled={refreshing}
              title='Sync & refresh'
              className='inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-50'
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className='hidden sm:inline'>Refresh</span>
            </button>

            <button
              type='button'
              onClick={() => setShowCreateModal(true)}
              className='inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white'
            >
              <Plus className='h-3.5 w-3.5' />
              New Link
            </button>

            <button
              type='button'
              onClick={() => setShowPasswordModal(true)}
              title='Change admin password'
              className='inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100'
            >
              <KeyRound className='h-3.5 w-3.5' />
              <span className='hidden sm:inline'>Password</span>
            </button>

            <button
              type='button'
              onClick={handleLogout}
              title='Sign out'
              className='inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-red-500/40 hover:text-red-300'
            >
              <LogOut className='h-3.5 w-3.5' />
              <span className='hidden sm:inline'>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className='mx-auto max-w-7xl px-5 py-8 sm:px-8'>
        {/* Summary KPI cards */}
        <section className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <div className='rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5'>
            <div className='flex items-center justify-between text-xs text-zinc-400'>
              <span>Total Links &amp; Demos</span>
              <Link2 className='h-4 w-4 text-zinc-500' />
            </div>
            <p className='mt-2.5 font-mono text-2xl font-semibold text-zinc-50'>
              {summary.total}
            </p>
            <p className='mt-1.5 text-[11px] text-zinc-500'>
              {summary.codeCount} code-synced · {summary.dbCount} DB-managed
            </p>
          </div>

          <div className='rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5'>
            <div className='flex items-center justify-between text-xs text-zinc-400'>
              <span>Active Live</span>
              <Sparkles className='h-4 w-4 text-emerald-400/80' />
            </div>
            <p className='mt-2.5 font-mono text-2xl font-semibold text-zinc-50'>
              {summary.active}
            </p>
            <p className='mt-1.5 text-[11px] text-zinc-500'>
              {summary.draft} draft · {summary.archived} archived
              {summary.expired > 0 ? ` · ${summary.expired} expired` : ""}
            </p>
          </div>

          <div className='rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5'>
            <div className='flex items-center justify-between text-xs text-zinc-400'>
              <span>Privacy &amp; Gates</span>
              <Lock className='h-4 w-4 text-amber-400/80' />
            </div>
            <p className='mt-2.5 font-mono text-2xl font-semibold text-zinc-50'>
              {summary.unlisted}
              <span className='ml-1.5 font-sans text-xs font-normal text-zinc-400'>
                unlisted
              </span>
            </p>
            <p className='mt-1.5 text-[11px] text-zinc-500'>
              {summary.public} public · {summary.passcodeProtected} passcode-gated
            </p>
          </div>

          <div className='rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5'>
            <div className='flex items-center justify-between text-xs text-zinc-400'>
              <span>Total Client Visits</span>
              <Eye className='h-4 w-4 text-sky-400/80' />
            </div>
            <p className='mt-2.5 font-mono text-2xl font-semibold text-zinc-50'>
              {summary.totalVisits}
            </p>
            <p className='mt-1.5 truncate text-[11px] text-zinc-500'>
              {summary.mostRecentView
                ? `Last: ${summary.mostRecentView.slug} (${formatRelativeTime(
                    summary.mostRecentView.lastViewedAt
                  )})`
                : "No client visits yet"}
            </p>
          </div>
        </section>

        {/* Search & filters */}
        <section className='mt-7 flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-4 lg:flex-row lg:items-center lg:justify-between'>
          <div className='relative flex-1'>
            <Search className='pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500' />
            <input
              type='search'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search by slug, title, client, tag, or internal note...'
              className='w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none'
            />
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <select
              aria-label='Filter by status'
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | DemoStatus)
              }
              className='rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none'
            >
              <option value='all'>Status: All</option>
              <option value='active'>Active</option>
              <option value='draft'>Draft</option>
              <option value='archived'>Archived</option>
            </select>

            <select
              aria-label='Filter by visibility'
              value={visibilityFilter}
              onChange={(e) =>
                setVisibilityFilter(e.target.value as "all" | DemoVisibility)
              }
              className='rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none'
            >
              <option value='all'>Visibility: All</option>
              <option value='unlisted'>Unlisted</option>
              <option value='public'>Public</option>
            </select>

            <select
              aria-label='Filter by kind'
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(e.target.value as "all" | ManagedDemoKind)
              }
              className='rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none'
            >
              <option value='all'>Kind: All</option>
              <option value='react'>React</option>
              <option value='static'>Static Bundle</option>
              <option value='html'>Managed HTML</option>
              <option value='redirect'>Redirect Link</option>
            </select>

            <select
              aria-label='Filter by protection'
              value={protectionFilter}
              onChange={(e) =>
                setProtectionFilter(
                  e.target.value as "all" | "passcode" | "expiring"
                )
              }
              className='rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none'
            >
              <option value='all'>Access: All</option>
              <option value='passcode'>Passcode Protected</option>
              <option value='expiring'>Has Expiration</option>
            </select>
          </div>
        </section>

        {/* Managed demos list */}
        <section className='mt-5 space-y-3'>
          {filteredDemos.length === 0 ? (
            <div className='rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 px-6 py-16 text-center'>
              <p className='text-sm font-medium text-zinc-300'>
                No matching client links
              </p>
              <p className='mt-1 text-xs text-zinc-500'>
                Adjust your search filters or create a new managed HTML demo or
                redirect link.
              </p>
            </div>
          ) : (
            filteredDemos.map((demo) => {
              const isBusy = Boolean(busySlugs[demo.slug]);
              const isArchived = demo.status === "archived";

              return (
                <article
                  key={demo.slug}
                  className='group rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 transition hover:border-zinc-700/90 hover:bg-zinc-900/65 sm:p-5'
                >
                  <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
                    {/* Left info */}
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <button
                          type='button'
                          onClick={() => setInspectSlug(demo.slug)}
                          className='truncate text-left text-sm font-semibold text-zinc-50 hover:underline'
                        >
                          {demo.title}
                        </button>

                        {/* Status badge */}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            demo.status === "active"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : demo.status === "draft"
                                ? "bg-sky-500/15 text-sky-300"
                                : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              demo.status === "active"
                                ? "bg-emerald-400"
                                : demo.status === "draft"
                                  ? "bg-sky-400"
                                  : "bg-zinc-500"
                            }`}
                          />
                          {demo.status}
                        </span>

                        {demo.isExpired && (
                          <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 uppercase'>
                            <Clock className='h-2.5 w-2.5' />
                            Expired
                          </span>
                        )}

                        {/* Visibility badge */}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            demo.visibility === "public"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : "border-zinc-800 bg-zinc-950 text-zinc-400"
                          }`}
                        >
                          {demo.visibility === "public" ? (
                            <Globe className='h-2.5 w-2.5' />
                          ) : (
                            <EyeOff className='h-2.5 w-2.5' />
                          )}
                          {demo.visibility}
                        </span>

                        {/* Source & kind */}
                        <span className='rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400'>
                          {demo.source === "code" ? "code" : "db"} · {demo.kind}
                        </span>

                        {demo.hasPasscode && (
                          <span className='inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300'>
                            <Lock className='h-2.5 w-2.5' />
                            Passcode
                          </span>
                        )}
                      </div>

                      <div className='mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400'>
                        <span className='font-medium text-zinc-300'>
                          {demo.client}
                        </span>
                        <span className='text-zinc-700'>·</span>
                        <code className='font-mono text-[11px] text-zinc-400'>
                          {demo.sharePath}
                        </code>
                        {demo.kind === "redirect" && demo.targetUrl && (
                          <>
                            <span className='text-zinc-700'>→</span>
                            <span className='max-w-xs truncate font-mono text-[11px] text-zinc-500'>
                              {demo.targetUrl}
                            </span>
                          </>
                        )}
                      </div>

                      {demo.internalNotes && (
                        <p className='mt-1.5 line-clamp-1 text-[11px] text-zinc-500'>
                          Note: {demo.internalNotes}
                        </p>
                      )}

                      <div className='mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500'>
                        <span className='inline-flex items-center gap-1'>
                          <Eye className='h-3 w-3' />
                          <strong className='font-mono font-medium text-zinc-300'>
                            {demo.visitCount}
                          </strong>{" "}
                          {demo.visitCount === 1 ? "visit" : "visits"}
                        </span>
                        <span>
                          Last viewed:{" "}
                          <span className='text-zinc-300'>
                            {formatRelativeTime(demo.lastViewedAt)}
                          </span>
                        </span>
                        {demo.expiresAt && !demo.isExpired && (
                          <span className='inline-flex items-center gap-1 text-amber-300/80'>
                            <Clock className='h-3 w-3' />
                            Expires {formatRelativeTime(demo.expiresAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right actions */}
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <button
                        type='button'
                        onClick={() => handleCopyUrl(demo.shareUrl, demo.slug)}
                        className='inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-900'
                      >
                        {copiedSlug === demo.slug ? (
                          <Check className='h-3.5 w-3.5 text-emerald-400' />
                        ) : (
                          <Copy className='h-3.5 w-3.5' />
                        )}
                        {copiedSlug === demo.slug ? "Copied" : "Copy URL"}
                      </button>

                      <a
                        href={demo.sharePath}
                        target='_blank'
                        rel='noopener noreferrer'
                        title='Open preview in new tab'
                        className='inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100'
                      >
                        <ExternalLink className='h-3.5 w-3.5' />
                        Open
                      </a>

                      <button
                        type='button'
                        disabled={isBusy}
                        onClick={() =>
                          quickPatch(
                            demo.slug,
                            {
                              visibility:
                                demo.visibility === "public"
                                  ? "unlisted"
                                  : "public",
                            },
                            demo.visibility === "public"
                              ? `Set "${demo.slug}" to unlisted`
                              : `Published "${demo.slug}" to /demos`
                          )
                        }
                        title='Toggle visibility'
                        className='inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100 disabled:opacity-50'
                      >
                        {demo.visibility === "public" ? (
                          <>
                            <EyeOff className='h-3.5 w-3.5' />
                            Unlist
                          </>
                        ) : (
                          <>
                            <Globe className='h-3.5 w-3.5' />
                            Make Public
                          </>
                        )}
                      </button>

                      <button
                        type='button'
                        disabled={isBusy}
                        onClick={() =>
                          quickPatch(
                            demo.slug,
                            { status: isArchived ? "active" : "archived" },
                            isArchived
                              ? `Reactivated "${demo.slug}"`
                              : `Archived "${demo.slug}"`
                          )
                        }
                        title={isArchived ? "Activate link" : "Archive link"}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                          isArchived
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                            : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-amber-500/40 hover:text-amber-300"
                        }`}
                      >
                        <Archive className='h-3.5 w-3.5' />
                        {isArchived ? "Activate" : "Archive"}
                      </button>

                      <button
                        type='button'
                        onClick={() => setInspectSlug(demo.slug)}
                        className='inline-flex items-center gap-1 rounded-xl bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:bg-zinc-700'
                      >
                        <SlidersHorizontal className='h-3.5 w-3.5' />
                        Manage
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      {showPasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowPasswordModal(false)}
          onUpdated={() => {
            setShowPasswordModal(false);
            showToast("Admin password updated.");
          }}
        />
      )}

      {showCreateModal && (
        <CreateDemoModal
          siteUrl={siteUrl}
          onClose={() => setShowCreateModal(false)}
          onCreated={(created) => {
            setShowCreateModal(false);
            setDemos((prev) => {
              const next = [created, ...prev];
              setSummary(recomputeSummary(next));
              return next;
            });
            showToast(`Created ${created.sharePath}`);
            setInspectSlug(created.slug);
          }}
        />
      )}

      {inspectSlug && (
        <DemoInspectorDrawer
          slug={inspectSlug}
          onClose={() => setInspectSlug(null)}
          onCopyUrl={(url) => handleCopyUrl(url, inspectSlug)}
          onUpdated={(updated) => {
            setDemos((prev) => {
              const next = prev.map((d) =>
                d.slug === updated.slug ? updated : d
              );
              setSummary(recomputeSummary(next));
              return next;
            });
          }}
          onDeleted={(deletedSlug) => {
            setInspectSlug(null);
            setDemos((prev) => {
              const next = prev.filter((d) => d.slug !== deletedSlug);
              setSummary(recomputeSummary(next));
              return next;
            });
            showToast(`Deleted "${deletedSlug}"`);
          }}
        />
      )}

      {toast && (
        <div
          role='status'
          className={`fixed right-5 bottom-5 z-50 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl ${
            toast.tone === "ok"
              ? "border-zinc-700 bg-zinc-900 text-zinc-100"
              : "border-red-500/40 bg-red-950/90 text-red-200"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
