import { notFound, redirect } from "next/navigation";

import DemoShell from "@/components/demos/demo-shell";
import type { DemoMeta } from "@/lib/demos";
import { getManagedDemoBySlug } from "@/lib/server/demos-store";

function RedirectAction({ targetUrl }: { targetUrl: string }): never {
  redirect(targetUrl);
}

/**
 * Shared dynamic renderer for DB-managed links (`kind: "html"` and `kind: "redirect"`).
 * Used by both `/demos/[slug]` and `/go/[slug]`.
 */
export default async function ManagedDemoView({
  slug,
  routePrefix,
}: {
  slug: string;
  routePrefix: "/demos" | "/go";
}) {
  const demo = getManagedDemoBySlug(slug);
  if (!demo) {
    notFound();
  }

  // If a non-redirect demo (react/static/html) is opened via /go/<slug>,
  // forward to its canonical /demos/<slug> URL.
  if (routePrefix === "/go" && demo.kind !== "redirect") {
    redirect(`/demos/${demo.slug}`);
  }

  // Code-backed demos are served by their dedicated static route folders.
  if (demo.source === "code") {
    notFound();
  }

  const demoMeta: DemoMeta = {
    slug: demo.slug,
    title: demo.title,
    client: demo.client,
    description: demo.description,
    kind: "static",
    status: demo.status,
    visibility: demo.visibility,
    indexable: demo.indexable ?? undefined,
    createdAt: demo.createdAt.slice(0, 10),
    updatedAt: demo.updatedAt.slice(0, 10),
    ogImage: demo.ogImage ?? undefined,
    favicon: demo.favicon ?? undefined,
    themeColor: demo.themeColor ?? undefined,
    tags: demo.tags,
  };

  if (demo.kind === "redirect" && demo.targetUrl) {
    return (
      <DemoShell demo={demoMeta} requestPath={`${routePrefix}/${demo.slug}`}>
        <RedirectAction targetUrl={demo.targetUrl} />
      </DemoShell>
    );
  }

  if (demo.kind === "html") {
    return (
      <DemoShell demo={demoMeta} requestPath={`/demos/${demo.slug}`}>
        <iframe
          src={`/api/demos/${encodeURIComponent(demo.slug)}/content`}
          title={demo.title}
          sandbox='allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads'
          allowFullScreen
          className='fixed inset-0 h-dvh w-screen border-0 bg-transparent'
        />
      </DemoShell>
    );
  }

  notFound();
}
