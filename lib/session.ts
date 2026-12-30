import { headers } from "next/headers";
import { cache } from "react";
import { auth, type AuthSession } from "@/lib/auth";





export const getServerSession = cache(async (): Promise<AuthSession | null> => {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch (error) {
    
    
    const digest = (error as { digest?: string } | null)?.digest;
    if (digest === "DYNAMIC_SERVER_USAGE" || digest === "NEXT_DYNAMIC_SERVER_USAGE") {
      throw error;
    }
    console.error("[session] Failed to read session:", error);
    return null;
  }
});

export { getDashboardPath } from "@/lib/dashboard";
