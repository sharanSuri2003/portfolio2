#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const ROOT = process.cwd();
const REGISTRY_PATH = path.join(ROOT, "src", "lib", "demos.ts");
const DEMOS_APP_DIR = path.join(ROOT, "src", "app", "(demos)", "demos");
const PUBLIC_DIR = path.join(ROOT, "public");
const PUBLIC_BUNDLES_DIR = path.join(PUBLIC_DIR, "demo-bundles");
const SITE_URL = "https://sharansuri.in";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_KINDS = new Set(["react", "static"]);
const VALID_STATUSES = new Set(["draft", "active", "archived"]);
const VALID_VISIBILITIES = new Set(["unlisted", "public"]);

function extractLiteral(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map(extractLiteral);
  }
  return undefined;
}

function readRegisteredDemos() {
  const sourceText = fs.readFileSync(REGISTRY_PATH, "utf8");
  const sourceFile = ts.createSourceFile(
    REGISTRY_PATH,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );

  let demosArray = null;
  ts.forEachChild(sourceFile, (node) => {
    if (!ts.isVariableStatement(node)) return;
    for (const decl of node.declarationList.declarations) {
      if (
        ts.isIdentifier(decl.name) &&
        decl.name.text === "demos" &&
        decl.initializer &&
        ts.isArrayLiteralExpression(decl.initializer)
      ) {
        demosArray = decl.initializer;
      }
    }
  });

  if (!demosArray) {
    throw new Error('Could not locate `export const demos: DemoMeta[] = [...]` in src/lib/demos.ts.');
  }

  return demosArray.elements.map((el, index) => {
    if (!ts.isObjectLiteralExpression(el)) {
      throw new Error(`Entry #${index + 1} in demos[] must be an object literal.`);
    }
    const obj = {};
    for (const prop of el.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key = ts.isIdentifier(prop.name)
          ? prop.name.text
          : ts.isStringLiteral(prop.name)
            ? prop.name.text
            : null;
        if (key) {
          obj[key] = extractLiteral(prop.initializer);
        }
      }
    }
    return obj;
  });
}

function isDemoIndexable(demo) {
  if (demo.status !== "active") return false;
  if (typeof demo.indexable === "boolean") return demo.indexable;
  return demo.visibility === "public";
}

function isDemoInSitemap(demo) {
  return demo.status === "active" && demo.visibility === "public" && isDemoIndexable(demo);
}

function main() {
  const errors = [];
  const demos = readRegisteredDemos();
  const seenSlugs = new Set();
  const referencedBundleDirs = new Set();

  for (const [index, demo] of demos.entries()) {
    const label = demo.slug ? `demo "${demo.slug}"` : `demos[${index}]`;

    if (typeof demo.slug !== "string" || !SLUG_RE.test(demo.slug)) {
      errors.push(`${label}: invalid slug (must be lowercase kebab-case).`);
      continue;
    }

    if (seenSlugs.has(demo.slug)) {
      errors.push(`${label}: duplicate slug in src/lib/demos.ts.`);
    }
    seenSlugs.add(demo.slug);

    for (const field of ["title", "client", "description"]) {
      if (typeof demo[field] !== "string" || demo[field].trim() === "") {
        errors.push(`${label}: missing required string field "${field}".`);
      }
    }

    if (!VALID_KINDS.has(demo.kind)) {
      errors.push(`${label}: invalid kind "${demo.kind}" (expected "react" or "static").`);
    }
    if (!VALID_STATUSES.has(demo.status)) {
      errors.push(
        `${label}: invalid status "${demo.status}" (expected "draft", "active", or "archived").`
      );
    }
    if (!VALID_VISIBILITIES.has(demo.visibility)) {
      errors.push(
        `${label}: invalid visibility "${demo.visibility}" (expected "unlisted" or "public").`
      );
    }

    for (const dateField of ["createdAt", "updatedAt"]) {
      if (typeof demo[dateField] !== "string" || !DATE_RE.test(demo[dateField])) {
        errors.push(`${label}: "${dateField}" must be YYYY-MM-DD.`);
      }
    }

    const pageFile = path.join(DEMOS_APP_DIR, demo.slug, "page.tsx");
    if (!fs.existsSync(pageFile)) {
      errors.push(
        `${label}: missing route file ${path.relative(ROOT, pageFile)}.`
      );
    }

    if (demo.kind === "static") {
      if (typeof demo.bundlePath !== "string" || !demo.bundlePath.startsWith("/demo-bundles/")) {
        errors.push(
          `${label}: static demos must define bundlePath starting with "/demo-bundles/".`
        );
      } else {
        const bundleFile = path.join(PUBLIC_DIR, demo.bundlePath.replace(/^\/+/, ""));
        if (!fs.existsSync(bundleFile)) {
          errors.push(
            `${label}: bundlePath file not found at ${path.relative(ROOT, bundleFile)}.`
          );
        }
        const parts = demo.bundlePath.split("/").filter(Boolean);
        if (parts[1]) referencedBundleDirs.add(parts[1]);
      }
    }

    for (const assetField of ["ogImage", "favicon"]) {
      if (typeof demo[assetField] === "string" && demo[assetField].startsWith("/")) {
        const assetFile = path.join(PUBLIC_DIR, demo[assetField].replace(/^\/+/, ""));
        if (!fs.existsSync(assetFile)) {
          errors.push(
            `${label}: ${assetField} file not found at ${path.relative(ROOT, assetFile)}.`
          );
        }
      }
    }
  }

  // Ensure every folder under src/app/(demos)/demos/<slug> is registered
  if (fs.existsSync(DEMOS_APP_DIR)) {
    for (const entry of fs.readdirSync(DEMOS_APP_DIR, { withFileTypes: true })) {
      if (
        !entry.isDirectory() ||
        entry.name.startsWith("_") ||
        entry.name.startsWith("[")
      ) {
        continue;
      }
      if (!seenSlugs.has(entry.name)) {
        errors.push(
          `Route directory src/app/(demos)/demos/${entry.name} is not registered in src/lib/demos.ts.`
        );
      }
    }
  }

  // Ensure every static bundle directory under public/demo-bundles/<slug> is referenced
  if (fs.existsSync(PUBLIC_BUNDLES_DIR)) {
    for (const entry of fs.readdirSync(PUBLIC_BUNDLES_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
      if (!referencedBundleDirs.has(entry.name)) {
        errors.push(
          `Static bundle public/demo-bundles/${entry.name} is not referenced by any static demo in src/lib/demos.ts.`
        );
      }
    }
  }

  if (errors.length > 0) {
    console.error("Demo registry validation failed:\n");
    for (const err of errors) {
      console.error(`  ✗ ${err}`);
    }
    process.exit(1);
  }

  console.log(`Validated ${demos.length} client demo(s):\n`);
  for (const demo of demos) {
    const robots = isDemoIndexable(demo) ? "index,follow" : "noindex,nofollow";
    const sitemap = isDemoInSitemap(demo) ? "in-sitemap" : "unlisted";
    console.log(
      `  ✓ ${demo.slug} [${demo.kind} | ${demo.status} | ${demo.visibility} | ${robots} | ${sitemap}]`
    );
    console.log(`    ${SITE_URL}/demos/${demo.slug}`);
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
