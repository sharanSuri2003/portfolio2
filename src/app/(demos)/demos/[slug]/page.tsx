import type { Metadata } from "next";

import ManagedDemoView from "@/components/demos/managed-demo-view";
import { buildLiveDemoMetadata } from "@/lib/server/demos-store";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildLiveDemoMetadata(slug);
}

export default async function DynamicManagedDemoPage({ params }: PageProps) {
  const { slug } = await params;
  return <ManagedDemoView slug={slug} routePrefix='/demos' />;
}
