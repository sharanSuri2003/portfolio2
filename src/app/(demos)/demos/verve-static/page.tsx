import StaticDemoFrame from "@/components/demos/static-demo-frame";
import {
  buildDemoMetadata,
  buildDemoViewport,
  getDemoBySlugOrThrow,
} from "@/lib/demos";

const SLUG = "verve-static";
const demo = getDemoBySlugOrThrow(SLUG);

export const metadata = buildDemoMetadata(demo);
export const viewport = buildDemoViewport(demo);

export default function VerveStaticDemoPage() {
  return <StaticDemoFrame demo={demo} />;
}
