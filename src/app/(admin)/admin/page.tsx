import type { Metadata } from "next";
import { redirect } from "next/navigation";

import AdminDashboard from "@/components/admin/admin-dashboard";
import { NOINDEX_ROBOTS, SITE_URL } from "@/lib/demos";
import { getCurrentAdminSession } from "@/lib/server/auth";
import { listManagedDemos } from "@/lib/server/demos-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Client Links & Demos",
  robots: NOINDEX_ROBOTS,
};

export default async function AdminPage() {
  const session = await getCurrentAdminSession();
  if (!session) {
    redirect("/login");
  }

  const { demos, summary } = listManagedDemos();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || SITE_URL).replace(
    /\/+$/,
    ""
  );

  return (
    <AdminDashboard
      initialDemos={demos}
      initialSummary={summary}
      sessionExpiresAt={session.expiresAt}
      siteUrl={siteUrl}
    />
  );
}
