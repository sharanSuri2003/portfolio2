import DemoShell from "@/components/demos/demo-shell";
import type { DemoMeta } from "@/lib/demos";

/**
 * Full-viewport frame for self-contained static HTML/CSS/JS bundles stored
 * under `public/demo-bundles/<slug>/`.
 *
 * Serving the bundle inside a clean Next.js route at `/demos/<slug>` keeps
 * shareable URLs extensionless across both static export and Node/Nginx
 * deployments, preserves meta tags/noindex on the route, and guarantees
 * complete CSS/JS isolation for the static bundle.
 */
export default function StaticDemoFrame({ demo }: { demo: DemoMeta }) {
  if (!demo.bundlePath) {
    throw new Error(
      `Static demo "${demo.slug}" is missing "bundlePath" in src/lib/demos.ts.`
    );
  }

  return (
    <DemoShell demo={demo}>
      <iframe
        src={demo.bundlePath}
        title={demo.title}
        allowFullScreen
        className='fixed inset-0 h-dvh w-screen border-0 bg-transparent'
      />
    </DemoShell>
  );
}
