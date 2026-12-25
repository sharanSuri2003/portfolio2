import DemoShell from "@/components/demos/demo-shell";
import {
  buildDemoMetadata,
  buildDemoViewport,
  getDemoBySlugOrThrow,
} from "@/lib/demos";

import StudioShowcase from "./_components/studio-showcase";

const SLUG = "kanso-studio";
const demo = getDemoBySlugOrThrow(SLUG);

export const metadata = buildDemoMetadata(demo);
export const viewport = buildDemoViewport(demo);

export default function KansoStudioDemoPage() {
  return (
    <DemoShell demo={demo}>
      <StudioShowcase />
    </DemoShell>
  );
}
