import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getDashboardPath, getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a free CaterPro customer account to explore catering packages and request bookings.",
};

export default async function RegisterPage({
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
      eyebrow="Join CaterPro"
      heading={
        <>
          Your next event starts <span className="text-primary italic">right here.</span>
        </>
      }
      description="Create a free customer account to explore verified catering packages, request bookings and pay securely after your event is served."
    >
      <RegisterForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
