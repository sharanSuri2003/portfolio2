import StaticDemoFrame from "@/components/demos/static-demo-frame";
import { buildDemoViewport, getDemoBySlugOrThrow } from "@/lib/demos";
import { buildLiveDemoMetadata } from "@/lib/server/demos-store";

const SLUG = "verve-static";
const demo = getDemoBySlugOrThrow(SLUG);

export async function generateMetadata() {
  return buildLiveDemoMetadata(SLUG);
}

export const viewport = buildDemoViewport(demo);

export default function VerveStaticDemoPage() {
  return <StaticDemoFrame demo={demo} />;
}
