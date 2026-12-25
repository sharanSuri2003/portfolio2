import DemoShell from "@/components/demos/demo-shell";
import { buildDemoViewport, getDemoBySlugOrThrow } from "@/lib/demos";
import { buildLiveDemoMetadata } from "@/lib/server/demos-store";

import StudioShowcase from "./_components/studio-showcase";

const SLUG = "kanso-studio";
const demo = getDemoBySlugOrThrow(SLUG);

export async function generateMetadata() {
  return buildLiveDemoMetadata(SLUG);
}

export const viewport = buildDemoViewport(demo);

export default function KansoStudioDemoPage() {
  return (
    <DemoShell demo={demo}>
      <StudioShowcase />
    </DemoShell>
  );
}
