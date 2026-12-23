import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getDashboardPath, getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your CaterPro account to manage bookings, packages and payments.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await getServerSession();
  if (session?.user) {
    redirect(getDashboardPath(session.user.role));
  }

  const { callbackUrl } = await searchParams;

  return (
    <AuthShell
      eyebrow="Welcome back"
      heading={
        <>
          Sign in to <span className="text-primary italic">your table.</span>
        </>
      }
      description="Use your registered email and password, or continue with Google. You'll land on the dashboard that matches your role."
    >
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
