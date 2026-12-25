import type { Metadata } from "next";
import { redirect } from "next/navigation";

import LoginForm from "@/components/admin/login-form";
import { NOINDEX_ROBOTS } from "@/lib/demos";
import {
  getAuthConfigStatus,
  getCurrentAdminSession,
} from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  robots: NOINDEX_ROBOTS,
};

export default async function LoginPage() {
  const session = await getCurrentAdminSession();
  if (session) {
    redirect("/admin");
  }

  const config = getAuthConfigStatus();

  return (
    <LoginForm
      authConfigured={config.configured}
      authMode={config.mode}
    />
  );
}
