import DemoShell from "@/components/demos/demo-shell";
import type { DemoMeta } from "@/lib/demos";
import { getManagedDemoBySlug } from "@/lib/server/demos-store";

/**
 * Full-viewport frame for self-contained static HTML/CSS/JS bundles stored
 * under `public/demo-bundles/<slug>/`.
 *
 * Serving the bundle inside a clean Next.js route at `/demos/<slug>` keeps
 * shareable URLs extensionless across both static export and Node/Nginx
 * deployments, preserves meta tags/noindex on the route, enforces live admin
 * controls via `<DemoShell />`, and guarantees complete CSS/JS isolation.
 */
export default async function StaticDemoFrame({ demo }: { demo: DemoMeta }) {
  const live = getManagedDemoBySlug(demo.slug);
  const bundlePath = live?.bundlePath ?? demo.bundlePath;
  const title = live?.title ?? demo.title;

  if (!bundlePath) {
    throw new Error(
      `Static demo "${demo.slug}" is missing "bundlePath" in src/lib/demos.ts.`
    );
  }

  return (
    <DemoShell demo={demo}>
      <iframe
        src={bundlePath}
        title={title}
        allowFullScreen
        className='fixed inset-0 h-dvh w-screen border-0 bg-transparent'
      />
    </DemoShell>
  );
}
