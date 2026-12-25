import DemoShell from "@/components/demos/demo-shell";
import { buildDemoViewport, getDemoBySlugOrThrow } from "@/lib/demos";
import { buildLiveDemoMetadata } from "@/lib/server/demos-store";

import HarmonyStorefront from "./_components/harmony-storefront";

const SLUG = "harmony-chocolates";
const demo = getDemoBySlugOrThrow(SLUG);

export async function generateMetadata() {
  return buildLiveDemoMetadata(SLUG);
}

export const viewport = buildDemoViewport(demo);

export default function HarmonyChocolatesDemoPage() {
  return (
    <DemoShell demo={demo}>
      <HarmonyStorefront />
    </DemoShell>
  );
}
