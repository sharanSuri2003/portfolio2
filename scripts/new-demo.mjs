#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const REGISTRY_PATH = path.join(ROOT, "src", "lib", "demos.ts");
const DEMOS_APP_DIR = path.join(ROOT, "src", "app", "(demos)", "demos");
const PUBLIC_DEMOS_DIR = path.join(ROOT, "public", "demos");
const PUBLIC_BUNDLES_DIR = path.join(ROOT, "public", "demo-bundles");
const ENTRY_MARKER = "// __NEW_DEMO_ENTRY__";
const SITE_URL = "https://sharansuri.in";
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SLUGS = new Set(["api", "index", "layout", "new", "not-found", "page"]);

function printUsage() {
  console.log(`Usage:
  npm run new-demo -- <slug> [options]

Options:
  --slug <kebab-case>          URL slug under /demos/<slug> (or pass as first arg)
  --client <name>              Client or organization name
  --title <title>              Page title shown in tabs and share previews
  --description <text>         Short summary for metadata
  --type <react|static>        Demo kind (default: react)
  --status <active|draft>      Initial status (default: active)
  --visibility <unlisted|public>  Default: unlisted (noindex, nofollow)
  --help                       Show this help text

Examples:
  npm run new-demo -- acme-launch --client "Acme Co" --title "Acme Launch Microsite"
  npm run new-demo -- studio-deck --client "North Studio" --type static`);
}

function toTitleCase(slug) {
  return slug
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function toPascalCase(slug) {
  return slug
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join("");
}

function parseArgs(argv) {
  const args = {
    slug: "",
    client: "",
    title: "",
    description: "",
    type: "react",
    status: "active",
    visibility: "unlisted",
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        throw new Error(`Missing value for --${key}`);
      }
      if (!(key in args)) {
        throw new Error(`Unknown option: --${key}`);
      }
      args[key] = next;
      i += 1;
      continue;
    }
    if (!args.slug) {
      args.slug = token;
    } else {
      throw new Error(`Unexpected positional argument: ${token}`);
    }
  }

  return args;
}

function writeFileSafe(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function buildRegistryEntry(meta) {
  const lines = [
    "  {",
    `    slug: ${JSON.stringify(meta.slug)},`,
    `    title: ${JSON.stringify(meta.title)},`,
    `    client: ${JSON.stringify(meta.client)},`,
    `    description: ${JSON.stringify(meta.description)},`,
    `    kind: ${JSON.stringify(meta.kind)},`,
    `    status: ${JSON.stringify(meta.status)},`,
    `    visibility: ${JSON.stringify(meta.visibility)},`,
    `    createdAt: ${JSON.stringify(meta.date)},`,
    `    updatedAt: ${JSON.stringify(meta.date)},`,
  ];

  if (meta.kind === "static") {
    lines.push(
      `    bundlePath: ${JSON.stringify(`/demo-bundles/${meta.slug}/index.html`)},`
    );
  }

  lines.push("  },");
  return lines.join("\n");
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.slug) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const slug = args.slug.trim().toLowerCase();
  if (!SLUG_RE.test(slug) || RESERVED_SLUGS.has(slug)) {
    throw new Error(
      `Invalid slug "${args.slug}". Use lowercase kebab-case (e.g. "acme-redesign").`
    );
  }

  if (args.type !== "react" && args.type !== "static") {
    throw new Error(`Invalid --type "${args.type}". Expected "react" or "static".`);
  }

  if (args.status !== "active" && args.status !== "draft") {
    throw new Error(
      `Invalid --status "${args.status}". Expected "active" or "draft".`
    );
  }

  if (args.visibility !== "unlisted" && args.visibility !== "public") {
    throw new Error(
      `Invalid --visibility "${args.visibility}". Expected "unlisted" or "public".`
    );
  }

  const demoRouteDir = path.join(DEMOS_APP_DIR, slug);
  if (fs.existsSync(demoRouteDir)) {
    throw new Error(`Demo route already exists: ${path.relative(ROOT, demoRouteDir)}`);
  }

  const registrySource = fs.readFileSync(REGISTRY_PATH, "utf8");
  if (registrySource.includes(`slug: ${JSON.stringify(slug)}`)) {
    throw new Error(`Slug "${slug}" is already registered in src/lib/demos.ts.`);
  }
  if (!registrySource.includes(ENTRY_MARKER)) {
    throw new Error(
      `Could not find insertion marker "${ENTRY_MARKER}" in src/lib/demos.ts.`
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const label = toTitleCase(slug);
  const componentName = `${toPascalCase(slug)}DemoPage`;
  const layoutName = `${toPascalCase(slug)}Layout`;
  const client = args.client.trim() || label;
  const title = args.title.trim() || `${client} — Client Preview`;
  const description =
    args.description.trim() || `Interactive web preview for ${client}.`;

  const createdFiles = [];

  if (args.type === "react") {
    const layoutPath = path.join(demoRouteDir, "layout.tsx");
    const stylesPath = path.join(demoRouteDir, "styles.css");
    const pagePath = path.join(demoRouteDir, "page.tsx");
    const assetKeepPath = path.join(PUBLIC_DEMOS_DIR, slug, ".gitkeep");

    writeFileSafe(
      layoutPath,
      `import type { ReactNode } from "react";

import "./styles.css";

export default function ${layoutName}({ children }: { children: ReactNode }) {
  return <div className='demo-${slug}'>{children}</div>;
}
`
    );

    writeFileSafe(
      stylesPath,
      `/* Scoped styles for ${title} (/demos/${slug}).
   Standard Tailwind v4 utilities are already available from src/app/(demos)/demos.css. */

.demo-${slug} {
  min-height: 100dvh;
}
`
    );

    writeFileSafe(
      pagePath,
      `import DemoShell from "@/components/demos/demo-shell";
import {
  buildDemoMetadata,
  buildDemoViewport,
  getDemoBySlugOrThrow,
} from "@/lib/demos";

const SLUG = ${JSON.stringify(slug)};
const demo = getDemoBySlugOrThrow(SLUG);

export const metadata = buildDemoMetadata(demo);
export const viewport = buildDemoViewport(demo);

export default function ${componentName}() {
  return (
    <DemoShell demo={demo}>
      <main className='flex min-h-dvh items-center justify-center bg-slate-950 px-6 py-16 text-slate-100'>
        <div className='w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/70 p-8'>
          <p className='text-xs font-medium tracking-[0.18em] text-slate-400 uppercase'>
            {demo.client}
          </p>
          <h1 className='mt-3 text-3xl font-semibold tracking-tight text-white'>
            {demo.title}
          </h1>
          <p className='mt-3 text-sm leading-relaxed text-slate-300'>
            {demo.description}
          </p>
        </div>
      </main>
    </DemoShell>
  );
}
`
    );

    writeFileSafe(assetKeepPath, "");
    createdFiles.push(layoutPath, stylesPath, pagePath, assetKeepPath);
  } else {
    const bundleDir = path.join(PUBLIC_BUNDLES_DIR, slug);
    if (fs.existsSync(bundleDir)) {
      throw new Error(
        `Static bundle directory already exists: ${path.relative(ROOT, bundleDir)}`
      );
    }

    const pagePath = path.join(demoRouteDir, "page.tsx");
    const indexPath = path.join(bundleDir, "index.html");
    const cssPath = path.join(bundleDir, "styles.css");
    const jsPath = path.join(bundleDir, "app.js");

    writeFileSafe(
      pagePath,
      `import StaticDemoFrame from "@/components/demos/static-demo-frame";
import {
  buildDemoMetadata,
  buildDemoViewport,
  getDemoBySlugOrThrow,
} from "@/lib/demos";

const SLUG = ${JSON.stringify(slug)};
const demo = getDemoBySlugOrThrow(SLUG);

export const metadata = buildDemoMetadata(demo);
export const viewport = buildDemoViewport(demo);

export default function ${componentName}() {
  return <StaticDemoFrame demo={demo} />;
}
`
    );

    const robotsMeta =
      args.visibility === "public"
        ? ""
        : '\n    <meta name="robots" content="noindex, nofollow" />';

    writeFileSafe(
      indexPath,
      `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />${robotsMeta}
    <title>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <main class="shell">
      <p class="eyebrow">${client.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>
      <h1>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</h1>
      <p class="desc">${description.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>
    </main>
    <script src="./app.js" defer></script>
  </body>
</html>
`
    );

    writeFileSafe(
      cssPath,
      `* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #0f172a;
  color: #f8fafc;
  font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
}

.shell {
  width: 100%;
  max-width: 640px;
  padding: 32px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
}

.eyebrow {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #94a3b8;
}

h1 {
  margin: 12px 0 0;
  font-size: 32px;
  line-height: 1.15;
}

.desc {
  margin: 12px 0 0;
  color: #cbd5e1;
  line-height: 1.6;
}
`
    );

    writeFileSafe(
      jsPath,
      `// Client-side script for ${slug} static bundle.\nconsole.info("Loaded static demo:", ${JSON.stringify(slug)});\n`
    );

    createdFiles.push(pagePath, indexPath, cssPath, jsPath);
  }

  const entry = buildRegistryEntry({
    slug,
    title,
    client,
    description,
    kind: args.type,
    status: args.status,
    visibility: args.visibility,
    date: today,
  });

  const updatedRegistry = registrySource.replace(
    `  ${ENTRY_MARKER}`,
    `${entry}\n  ${ENTRY_MARKER}`
  );
  fs.writeFileSync(REGISTRY_PATH, updatedRegistry, "utf8");

  console.log(`\nCreated ${args.type} demo "${slug}":`);
  for (const file of createdFiles) {
    console.log(`  - ${path.relative(ROOT, file)}`);
  }
  console.log(`  - src/lib/demos.ts (registered)`);
  console.log(`\nLocal preview:  http://localhost:3000/demos/${slug}`);
  console.log(`Shareable URL:  ${SITE_URL}/demos/${slug}`);
  console.log(
    `Next steps:     npm run check-demos && npx tsc --noEmit && npm run build\n`
  );
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
