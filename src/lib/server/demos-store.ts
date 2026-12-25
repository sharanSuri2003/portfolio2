import type { Metadata } from "next";
import { cookies } from "next/headers";

import {
  demos as codeDemos,
  getDemoPath,
  getDemoUrl,
  NOINDEX_ROBOTS,
  SITE_URL,
  type DemoMeta,
  type DemoStatus,
  type DemoVisibility,
} from "@/lib/demos";

import { hashSecret, verifySecret } from "./crypto";
import { getDb, withTransaction } from "./db";
import {
  getDemoUnlockCookieName,
  hashVisitorIp,
  verifyDemoUnlockCookieValue,
} from "./auth";

export type ManagedDemoSource = "code" | "db";
export type ManagedDemoKind = "react" | "static" | "html" | "redirect";

export interface ManagedDemo {
  slug: string;
  source: ManagedDemoSource;
  codeRegistered: boolean;
  kind: ManagedDemoKind;
  title: string;
  client: string;
  description: string;
  status: DemoStatus;
  visibility: DemoVisibility;
  indexable: boolean | null;
  effectiveIndexable: boolean;
  internalNotes: string;
  bundlePath: string | null;
  targetUrl: string | null;
  ogImage: string | null;
  favicon: string | null;
  themeColor: string | null;
  colorScheme: string | null;
  tags: string[];
  expiresAt: string | null;
  isExpired: boolean;
  hasPasscode: boolean;
  passcodeVersion: number;
  visitCount: number;
  lastViewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sharePath: string;
  shareUrl: string;
}

export interface DemoVisitEntry {
  id: number;
  visitedAt: string;
  visitorHash: string | null;
  userAgent: string;
  referer: string;
  path: string;
}

export interface ManagedDemoDetail extends ManagedDemo {
  htmlContent: string | null;
  uniqueVisitorDays: number;
  recentVisits: DemoVisitEntry[];
}

export interface AdminDemosSummary {
  total: number;
  codeCount: number;
  dbCount: number;
  active: number;
  draft: number;
  archived: number;
  expired: number;
  unlisted: number;
  public: number;
  passcodeProtected: number;
  totalVisits: number;
  mostRecentView: { slug: string; title: string; lastViewedAt: string } | null;
}

export interface CreateManagedDemoInput {
  slug: string;
  kind: "html" | "redirect";
  title: string;
  client: string;
  description?: string;
  status?: DemoStatus;
  visibility?: DemoVisibility;
  indexable?: boolean | null;
  internalNotes?: string;
  htmlContent?: string;
  targetUrl?: string;
  tags?: string[];
  expiresAt?: string | null;
  passcode?: string | null;
}

export interface UpdateManagedDemoInput {
  title?: string;
  client?: string;
  description?: string;
  status?: DemoStatus;
  visibility?: DemoVisibility;
  indexable?: boolean | null;
  internalNotes?: string;
  htmlContent?: string | null;
  targetUrl?: string | null;
  tags?: string[];
  expiresAt?: string | null;
  passcode?: string | null;
  resetToCodeDefaults?: boolean;
  resetVisits?: boolean;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "go",
  "index",
  "layout",
  "login",
  "logout",
  "new",
  "not-found",
  "page",
]);
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MiB
const MAX_VISITS_PER_DEMO = 500;

const codeDemoMap = new Map<string, DemoMeta>(
  codeDemos.map((demo) => [demo.slug, demo])
);

const globalSync = globalThis as typeof globalThis & {
  __sharansuriCodeSyncKey?: string;
};

function getCodeSyncFingerprint(): string {
  return codeDemos
    .map((d) => `${d.slug}:${d.kind}:${d.bundlePath ?? ""}:${d.updatedAt}`)
    .join("|");
}

/**
 * Idempotently seeds every code-registered demo from `src/lib/demos.ts` into
 * SQLite. Existing admin overrides (status, visibility, title, expiration,
 * passcode, notes, visits) are preserved across server restarts and redeploys.
 */
export function syncCodeDemosToDb(force = false): void {
  const fingerprint = getCodeSyncFingerprint();
  if (!force && globalSync.__sharansuriCodeSyncKey === fingerprint) {
    return;
  }

  const nowIso = new Date().toISOString();

  withTransaction((db) => {
    const selectStmt = db.prepare("SELECT slug FROM demos WHERE slug = ?");
    const insertStmt = db.prepare(`
      INSERT INTO demos (
        slug, source, kind, title, client, description, status, visibility,
        indexable, internal_notes, bundle_path, html_content, target_url,
        og_image, favicon, theme_color, color_scheme, tags_json,
        expires_at, passcode_hash, passcode_version, visit_count,
        last_viewed_at, created_at, updated_at, code_synced_at
      ) VALUES (
        ?, 'code', ?, ?, ?, ?, ?, ?,
        ?, '', ?, NULL, NULL,
        ?, ?, ?, ?, ?,
        NULL, NULL, 0, 0,
        NULL, ?, ?, ?
      )
    `);
    const refreshCodeInfraStmt = db.prepare(`
      UPDATE demos
      SET source = 'code',
          kind = ?,
          bundle_path = ?,
          og_image = COALESCE(og_image, ?),
          favicon = COALESCE(favicon, ?),
          theme_color = COALESCE(theme_color, ?),
          color_scheme = COALESCE(color_scheme, ?),
          code_synced_at = ?
      WHERE slug = ?
    `);

    for (const demo of codeDemos) {
      const existing = selectStmt.get(demo.slug);
      const indexableInt =
        typeof demo.indexable === "boolean" ? (demo.indexable ? 1 : 0) : null;
      const tagsJson = JSON.stringify(demo.tags ?? []);

      if (!existing) {
        insertStmt.run(
          demo.slug,
          demo.kind,
          demo.title,
          demo.client,
          demo.description,
          demo.status,
          demo.visibility,
          indexableInt,
          demo.bundlePath ?? null,
          demo.ogImage ?? null,
          demo.favicon ?? null,
          demo.themeColor ?? null,
          demo.colorScheme ?? null,
          tagsJson,
          demo.createdAt,
          demo.updatedAt,
          nowIso
        );
      } else {
        refreshCodeInfraStmt.run(
          demo.kind,
          demo.bundlePath ?? null,
          demo.ogImage ?? null,
          demo.favicon ?? null,
          demo.themeColor ?? null,
          demo.colorScheme ?? null,
          nowIso,
          demo.slug
        );
      }
    }
  });

  globalSync.__sharansuriCodeSyncKey = fingerprint;
}

export function isTimestampExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  const ms = Date.parse(expiresAt);
  return Number.isFinite(ms) && ms <= Date.now();
}

export function getManagedDemoSharePath(
  slug: string,
  kind: ManagedDemoKind
): string {
  return kind === "redirect" ? `/go/${slug}` : getDemoPath(slug);
}

export function getManagedDemoShareUrl(
  slug: string,
  kind: ManagedDemoKind
): string {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || SITE_URL).replace(
    /\/+$/,
    ""
  );
  return `${baseUrl}${getManagedDemoSharePath(slug, kind)}`;
}

function parseTagsJson(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => String(item).trim())
      .filter((item) => item.length > 0)
      .slice(0, 20);
  } catch {
    return [];
  }
}

function computeEffectiveIndexable(args: {
  status: DemoStatus;
  visibility: DemoVisibility;
  indexable: boolean | null;
  isExpired: boolean;
  hasPasscode: boolean;
  kind: ManagedDemoKind;
}): boolean {
  if (args.status !== "active") return false;
  if (args.isExpired || args.hasPasscode) return false;
  if (args.kind === "redirect") return false;
  if (typeof args.indexable === "boolean") return args.indexable;
  return args.visibility === "public";
}

function mapDemoRow(row: Record<string, unknown>): ManagedDemo {
  const slug = String(row.slug);
  const source = (String(row.source) === "code" ? "code" : "db") as ManagedDemoSource;
  const kind = String(row.kind) as ManagedDemoKind;
  const status = String(row.status) as DemoStatus;
  const visibility = String(row.visibility) as DemoVisibility;
  const indexable =
    row.indexable === null || row.indexable === undefined
      ? null
      : Number(row.indexable) === 1;
  const expiresAt = row.expires_at ? String(row.expires_at) : null;
  const isExpired = isTimestampExpired(expiresAt);
  const hasPasscode = Boolean(row.passcode_hash);
  const effectiveIndexable = computeEffectiveIndexable({
    status,
    visibility,
    indexable,
    isExpired,
    hasPasscode,
    kind,
  });

  return {
    slug,
    source,
    codeRegistered: codeDemoMap.has(slug),
    kind,
    title: String(row.title),
    client: String(row.client),
    description: String(row.description ?? ""),
    status,
    visibility,
    indexable,
    effectiveIndexable,
    internalNotes: String(row.internal_notes ?? ""),
    bundlePath: row.bundle_path ? String(row.bundle_path) : null,
    targetUrl: row.target_url ? String(row.target_url) : null,
    ogImage: row.og_image ? String(row.og_image) : null,
    favicon: row.favicon ? String(row.favicon) : null,
    themeColor: row.theme_color ? String(row.theme_color) : null,
    colorScheme: row.color_scheme ? String(row.color_scheme) : null,
    tags: parseTagsJson(row.tags_json),
    expiresAt,
    isExpired,
    hasPasscode,
    passcodeVersion: Number(row.passcode_version ?? 0),
    visitCount: Number(row.visit_count ?? 0),
    lastViewedAt: row.last_viewed_at ? String(row.last_viewed_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    sharePath: getManagedDemoSharePath(slug, kind),
    shareUrl: getManagedDemoShareUrl(slug, kind),
  };
}

const BASE_DEMO_COLUMNS = `
  slug, source, kind, title, client, description, status, visibility,
  indexable, internal_notes, bundle_path, target_url, og_image, favicon,
  theme_color, color_scheme, tags_json, expires_at, passcode_hash,
  passcode_version, visit_count, last_viewed_at, created_at, updated_at
`;

export function listManagedDemos(): {
  demos: ManagedDemo[];
  summary: AdminDemosSummary;
} {
  syncCodeDemosToDb();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ${BASE_DEMO_COLUMNS}
       FROM demos
       ORDER BY
         CASE status WHEN 'active' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END,
         updated_at DESC,
         slug ASC`
    )
    .all();

  const list = rows.map(mapDemoRow);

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
    demos: list,
    summary: {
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
    },
  };
}

export function getManagedDemoBySlug(slug: string): ManagedDemo | null {
  syncCodeDemosToDb();
  const db = getDb();
  const row = db
    .prepare(`SELECT ${BASE_DEMO_COLUMNS} FROM demos WHERE slug = ?`)
    .get(slug);
  return row ? mapDemoRow(row) : null;
}

export function getManagedDemoDetail(slug: string): ManagedDemoDetail | null {
  syncCodeDemosToDb();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT ${BASE_DEMO_COLUMNS}, html_content FROM demos WHERE slug = ?`
    )
    .get(slug);
  if (!row) return null;

  const base = mapDemoRow(row);
  const visitRows = db
    .prepare(
      `SELECT id, visited_at, ip_hash, user_agent, referer, path
       FROM demo_visits
       WHERE slug = ?
       ORDER BY visited_at DESC, id DESC
       LIMIT 50`
    )
    .all(slug);

  const uniqueRow = db
    .prepare(
      `SELECT COUNT(DISTINCT ip_hash) AS count
       FROM demo_visits
       WHERE slug = ? AND ip_hash IS NOT NULL`
    )
    .get(slug) as { count?: number | bigint } | undefined;

  const recentVisits: DemoVisitEntry[] = visitRows.map((v) => ({
    id: Number(v.id),
    visitedAt: String(v.visited_at),
    visitorHash: v.ip_hash ? String(v.ip_hash) : null,
    userAgent: String(v.user_agent ?? ""),
    referer: String(v.referer ?? ""),
    path: String(v.path ?? ""),
  }));

  return {
    ...base,
    htmlContent: typeof row.html_content === "string" ? row.html_content : null,
    uniqueVisitorDays: Number(uniqueRow?.count ?? 0),
    recentVisits,
  };
}

export function getManagedDemoHtmlContent(
  slug: string
): { demo: ManagedDemo; htmlContent: string } | null {
  syncCodeDemosToDb();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT ${BASE_DEMO_COLUMNS}, html_content FROM demos WHERE slug = ?`
    )
    .get(slug);
  if (!row || String(row.kind) !== "html" || typeof row.html_content !== "string") {
    return null;
  }
  return {
    demo: mapDemoRow(row),
    htmlContent: row.html_content,
  };
}

export function getLivePublicDemos(): ManagedDemo[] {
  const { demos } = listManagedDemos();
  return demos.filter(
    (demo) =>
      demo.status === "active" &&
      demo.visibility === "public" &&
      !demo.isExpired
  );
}

export function getLiveSitemapDemos(): ManagedDemo[] {
  const { demos } = listManagedDemos();
  return demos.filter(
    (demo) =>
      demo.status === "active" &&
      demo.visibility === "public" &&
      !demo.isExpired &&
      demo.effectiveIndexable &&
      demo.kind !== "redirect"
  );
}

export class DemoValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "DemoValidationError";
    this.status = status;
  }
}

function validateSlug(raw: string): string {
  const slug = raw.trim().toLowerCase();
  if (!slug || slug.length > 80 || !SLUG_RE.test(slug)) {
    throw new DemoValidationError(
      "Slug must be lowercase kebab-case (letters, numbers, hyphens, max 80 chars)."
    );
  }
  if (RESERVED_SLUGS.has(slug)) {
    throw new DemoValidationError(`Slug "${slug}" is reserved.`);
  }
  return slug;
}

function validateTargetUrl(raw: string | undefined | null): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    throw new DemoValidationError("Redirect links require a destination URL.");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new DemoValidationError("Destination URL must be a valid URL.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new DemoValidationError(
      "Destination URL must use http:// or https://."
    );
  }
  if (trimmed.length > 2048) {
    throw new DemoValidationError("Destination URL is too long (max 2048 chars).");
  }
  return parsed.toString();
}

function validateHtmlContent(raw: string | undefined | null): string {
  const html = raw ?? "";
  if (!html.trim()) {
    throw new DemoValidationError("HTML demos require HTML content.");
  }
  if (Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
    throw new DemoValidationError("HTML content exceeds the 2 MB limit.");
  }
  return html;
}

function normalizeExpiresAt(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined || raw.trim() === "") {
    return null;
  }
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) {
    throw new DemoValidationError("Expiration timestamp must be a valid date/time.");
  }
  return new Date(ms).toISOString();
}

function normalizeStatus(raw: unknown): DemoStatus {
  if (raw === "active" || raw === "draft" || raw === "archived") return raw;
  throw new DemoValidationError('Status must be "active", "draft", or "archived".');
}

function normalizeVisibility(raw: unknown): DemoVisibility {
  if (raw === "unlisted" || raw === "public") return raw;
  throw new DemoValidationError('Visibility must be "unlisted" or "public".');
}

function normalizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    throw new DemoValidationError("Tags must be an array of strings.");
  }
  const unique = new Set<string>();
  for (const item of raw) {
    const clean = String(item).trim().slice(0, 40);
    if (clean) unique.add(clean);
    if (unique.size >= 20) break;
  }
  return [...unique];
}

export function createManagedDemo(input: CreateManagedDemoInput): ManagedDemo {
  syncCodeDemosToDb();

  const slug = validateSlug(input.slug);
  if (input.kind !== "html" && input.kind !== "redirect") {
    throw new DemoValidationError('Kind must be "html" or "redirect".');
  }

  const title = (input.title ?? "").trim();
  const client = (input.client ?? "").trim();
  if (!title || title.length > 160) {
    throw new DemoValidationError("Title is required (max 160 chars).");
  }
  if (!client || client.length > 120) {
    throw new DemoValidationError("Client name is required (max 120 chars).");
  }

  const description = (input.description ?? "").trim().slice(0, 500);
  const status = input.status ? normalizeStatus(input.status) : "active";
  const visibility = input.visibility
    ? normalizeVisibility(input.visibility)
    : "unlisted";
  const indexableInt =
    typeof input.indexable === "boolean" ? (input.indexable ? 1 : 0) : null;
  const internalNotes = (input.internalNotes ?? "").trim().slice(0, 4000);
  const expiresAt = normalizeExpiresAt(input.expiresAt);
  const tags = input.tags ? normalizeTags(input.tags) : [];

  const htmlContent =
    input.kind === "html" ? validateHtmlContent(input.htmlContent) : null;
  const targetUrl =
    input.kind === "redirect" ? validateTargetUrl(input.targetUrl) : null;

  const passcode = input.passcode?.trim() ?? "";
  if (passcode && passcode.length > 128) {
    throw new DemoValidationError("Passcode is too long (max 128 chars).");
  }
  const passcodeHash = passcode ? hashSecret(passcode) : null;
  const passcodeVersion = passcode ? 1 : 0;

  const nowIso = new Date().toISOString();

  if (codeDemoMap.has(slug)) {
    throw new DemoValidationError(
      `Slug "${slug}" already belongs to a code-registered demo.`,
      409
    );
  }

  withTransaction((db) => {
    const existing = db.prepare("SELECT slug FROM demos WHERE slug = ?").get(slug);
    if (existing) {
      throw new DemoValidationError(
        `A demo or link with slug "${slug}" already exists.`,
        409
      );
    }

    db.prepare(
      `INSERT INTO demos (
        slug, source, kind, title, client, description, status, visibility,
        indexable, internal_notes, bundle_path, html_content, target_url,
        og_image, favicon, theme_color, color_scheme, tags_json,
        expires_at, passcode_hash, passcode_version, visit_count,
        last_viewed_at, created_at, updated_at, code_synced_at
      ) VALUES (
        ?, 'db', ?, ?, ?, ?, ?, ?,
        ?, ?, NULL, ?, ?,
        NULL, NULL, NULL, NULL, ?,
        ?, ?, ?, 0,
        NULL, ?, ?, NULL
      )`
    ).run(
      slug,
      input.kind,
      title,
      client,
      description,
      status,
      visibility,
      indexableInt,
      internalNotes,
      htmlContent,
      targetUrl,
      JSON.stringify(tags),
      expiresAt,
      passcodeHash,
      passcodeVersion,
      nowIso,
      nowIso
    );
  });

  const created = getManagedDemoBySlug(slug);
  if (!created) {
    throw new Error(`Failed to reload newly created demo "${slug}".`);
  }
  return created;
}

export function updateManagedDemo(
  slug: string,
  input: UpdateManagedDemoInput
): ManagedDemo {
  syncCodeDemosToDb();
  const db = getDb();
  const existingRow = db
    .prepare(
      `SELECT ${BASE_DEMO_COLUMNS}, html_content FROM demos WHERE slug = ?`
    )
    .get(slug);
  if (!existingRow) {
    throw new DemoValidationError(`Demo "${slug}" not found.`, 404);
  }

  const existing = mapDemoRow(existingRow);
  const nowIso = new Date().toISOString();

  if (input.resetToCodeDefaults) {
    const codeDemo = codeDemoMap.get(slug);
    if (!codeDemo) {
      throw new DemoValidationError(
        `Demo "${slug}" is not backed by src/lib/demos.ts.`,
        400
      );
    }

    const indexableInt =
      typeof codeDemo.indexable === "boolean"
        ? codeDemo.indexable
          ? 1
          : 0
        : null;

    db.prepare(
      `UPDATE demos
       SET title = ?,
           client = ?,
           description = ?,
           status = ?,
           visibility = ?,
           indexable = ?,
           bundle_path = ?,
           tags_json = ?,
           expires_at = NULL,
           passcode_hash = NULL,
           passcode_version = passcode_version + 1,
           updated_at = ?
       WHERE slug = ?`
    ).run(
      codeDemo.title,
      codeDemo.client,
      codeDemo.description,
      codeDemo.status,
      codeDemo.visibility,
      indexableInt,
      codeDemo.bundlePath ?? null,
      JSON.stringify(codeDemo.tags ?? []),
      nowIso,
      slug
    );

    const updated = getManagedDemoBySlug(slug);
    if (!updated) throw new Error(`Failed to reload demo "${slug}".`);
    return updated;
  }

  const sets: string[] = [];
  const params: Array<string | number | null> = [];

  if (input.title !== undefined) {
    const title = input.title.trim();
    if (!title || title.length > 160) {
      throw new DemoValidationError("Title is required (max 160 chars).");
    }
    sets.push("title = ?");
    params.push(title);
  }

  if (input.client !== undefined) {
    const client = input.client.trim();
    if (!client || client.length > 120) {
      throw new DemoValidationError("Client name is required (max 120 chars).");
    }
    sets.push("client = ?");
    params.push(client);
  }

  if (input.description !== undefined) {
    sets.push("description = ?");
    params.push(input.description.trim().slice(0, 500));
  }

  if (input.status !== undefined) {
    sets.push("status = ?");
    params.push(normalizeStatus(input.status));
  }

  if (input.visibility !== undefined) {
    sets.push("visibility = ?");
    params.push(normalizeVisibility(input.visibility));
  }

  if (input.indexable !== undefined) {
    sets.push("indexable = ?");
    params.push(
      input.indexable === null ? null : input.indexable ? 1 : 0
    );
  }

  if (input.internalNotes !== undefined) {
    sets.push("internal_notes = ?");
    params.push(input.internalNotes.trim().slice(0, 4000));
  }

  if (input.tags !== undefined) {
    sets.push("tags_json = ?");
    params.push(JSON.stringify(normalizeTags(input.tags)));
  }

  if (input.expiresAt !== undefined) {
    sets.push("expires_at = ?");
    params.push(normalizeExpiresAt(input.expiresAt));
  }

  if (input.htmlContent !== undefined) {
    if (existing.kind !== "html") {
      throw new DemoValidationError(
        "HTML content can only be updated on managed HTML demos."
      );
    }
    sets.push("html_content = ?");
    params.push(validateHtmlContent(input.htmlContent));
  }

  if (input.targetUrl !== undefined) {
    if (existing.kind !== "redirect") {
      throw new DemoValidationError(
        "Target URL can only be updated on redirect links."
      );
    }
    sets.push("target_url = ?");
    params.push(validateTargetUrl(input.targetUrl));
  }

  if (input.passcode !== undefined) {
    if (input.passcode === null || input.passcode.trim() === "") {
      sets.push("passcode_hash = NULL");
      sets.push("passcode_version = passcode_version + 1");
    } else {
      const trimmed = input.passcode.trim();
      if (trimmed.length > 128) {
        throw new DemoValidationError("Passcode is too long (max 128 chars).");
      }
      sets.push("passcode_hash = ?");
      params.push(hashSecret(trimmed));
      sets.push("passcode_version = passcode_version + 1");
    }
  }

  if (input.resetVisits) {
    sets.push("visit_count = 0");
    sets.push("last_viewed_at = NULL");
  }

  if (sets.length === 0) {
    return existing;
  }

  sets.push("updated_at = ?");
  params.push(nowIso);
  params.push(slug);

  withTransaction((tx) => {
    tx.prepare(`UPDATE demos SET ${sets.join(", ")} WHERE slug = ?`).run(
      ...params
    );
    if (input.resetVisits) {
      tx.prepare("DELETE FROM demo_visits WHERE slug = ?").run(slug);
    }
  });

  const updated = getManagedDemoBySlug(slug);
  if (!updated) throw new Error(`Failed to reload demo "${slug}".`);
  return updated;
}

export function deleteManagedDemo(slug: string): void {
  syncCodeDemosToDb();
  const db = getDb();
  const row = db
    .prepare("SELECT slug, source FROM demos WHERE slug = ?")
    .get(slug) as { slug: string; source: string } | undefined;

  if (!row) {
    throw new DemoValidationError(`Demo "${slug}" not found.`, 404);
  }

  if (row.source === "code" && codeDemoMap.has(slug)) {
    throw new DemoValidationError(
      "Code-backed demos cannot be deleted from the dashboard. Archive it instead.",
      409
    );
  }

  db.prepare("DELETE FROM demos WHERE slug = ?").run(slug);
}

export function verifyDemoPasscode(
  slug: string,
  candidate: string
): { found: boolean; valid: boolean; passcodeVersion: number } {
  syncCodeDemosToDb();
  const db = getDb();
  const row = db
    .prepare(
      "SELECT passcode_hash, passcode_version FROM demos WHERE slug = ?"
    )
    .get(slug) as
    | { passcode_hash: string | null; passcode_version: number }
    | undefined;

  if (!row) {
    return { found: false, valid: false, passcodeVersion: 0 };
  }

  const passcodeVersion = Number(row.passcode_version ?? 0);
  if (!row.passcode_hash) {
    return { found: true, valid: true, passcodeVersion };
  }

  return {
    found: true,
    valid: verifySecret(candidate, String(row.passcode_hash)),
    passcodeVersion,
  };
}

export function recordDemoVisit(
  slug: string,
  meta: { ip: string; userAgent: string; referer: string; path: string }
): void {
  try {
    syncCodeDemosToDb();
    const nowIso = new Date().toISOString();
    const ipHash = meta.ip && meta.ip !== "unknown" ? hashVisitorIp(meta.ip) : null;

    withTransaction((db) => {
      const updated = db
        .prepare(
          `UPDATE demos
           SET visit_count = visit_count + 1,
               last_viewed_at = ?
           WHERE slug = ?`
        )
        .run(nowIso, slug);

      if (Number(updated.changes) === 0) return;

      db.prepare(
        `INSERT INTO demo_visits (slug, visited_at, ip_hash, user_agent, referer, path)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        slug,
        nowIso,
        ipHash,
        meta.userAgent.slice(0, 300),
        meta.referer.slice(0, 500),
        meta.path.slice(0, 200)
      );

      db.prepare(
        `DELETE FROM demo_visits
         WHERE slug = ?
           AND id NOT IN (
             SELECT id FROM demo_visits
             WHERE slug = ?
             ORDER BY id DESC
             LIMIT ?
           )`
      ).run(slug, slug, MAX_VISITS_PER_DEMO);
    });
  } catch (error) {
    console.error(`[demo-visits] Failed to record visit for "${slug}":`, error);
  }
}

export async function buildLiveDemoMetadata(
  slug: string,
  overrides?: Partial<Metadata>
): Promise<Metadata> {
  const demo = getManagedDemoBySlug(slug);
  if (!demo) {
    return {
      title: "Preview Not Found",
      robots: NOINDEX_ROBOTS,
      ...overrides,
    };
  }

  let isLocked = demo.hasPasscode;
  if (isLocked) {
    try {
      const cookieStore = await cookies();
      const unlockCookie = cookieStore.get(
        getDemoUnlockCookieName(demo.slug)
      )?.value;
      if (
        verifyDemoUnlockCookieValue(
          unlockCookie,
          demo.slug,
          demo.passcodeVersion
        )
      ) {
        isLocked = false;
      }
    } catch {
      // Outside request context, keep locked metadata safe.
    }
  }

  const path = getManagedDemoSharePath(demo.slug, demo.kind);
  const url = getDemoUrl(demo.slug);
  const title =
    demo.status === "archived"
      ? `${demo.title} (Archived)`
      : demo.isExpired
        ? `${demo.title} (Expired)`
        : isLocked
          ? `${demo.title} (Protected Preview)`
          : demo.title;

  return {
    title,
    description: isLocked
      ? "Enter your client access passcode to view this preview."
      : demo.description,
    alternates: demo.effectiveIndexable ? { canonical: path } : undefined,
    icons: demo.favicon ? { icon: demo.favicon } : undefined,
    openGraph: {
      type: "website",
      url,
      title,
      description: isLocked ? "Protected client preview." : demo.description,
      ...(demo.ogImage && !isLocked
        ? { images: [{ url: demo.ogImage }] }
        : {}),
    },
    twitter: {
      card: demo.ogImage && !isLocked ? "summary_large_image" : "summary",
      title,
      description: isLocked ? "Protected client preview." : demo.description,
      ...(demo.ogImage && !isLocked ? { images: [demo.ogImage] } : {}),
    },
    robots: demo.effectiveIndexable
      ? { index: true, follow: true }
      : NOINDEX_ROBOTS,
    ...overrides,
  };
}
