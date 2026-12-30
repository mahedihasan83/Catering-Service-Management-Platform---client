"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";

import { AuthError, GoogleIcon } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { clearTokenCache } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { friendlyOAuthError, getErrorMessage } from "@/lib/format";
import { loginSchema, type LoginValues } from "@/lib/validations";
import { getDashboardPath } from "@/lib/dashboard";
import { sanitizeCallbackUrl } from "@/lib/security";

function friendlyAuthError(message?: string): string {
  const lower = (message ?? "").toLowerCase();
  if (lower.includes("invalid email or password") || lower.includes("invalid password") || lower.includes("credential")) {
    return "The email or password you entered is incorrect. Please try again.";
  }
  if (lower.includes("not found") || lower.includes("no user")) {
    return "We couldn't find an account with that email. Please check the address or register first.";
  }
  if (lower.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message || "We couldn't sign you in. Please try again.";
}

export function LoginForm({
  callbackUrl,
  initialError,
}: {
  callbackUrl?: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(initialError ?? null);
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const safeCallback = sanitizeCallbackUrl(callbackUrl);

  const onSubmit = async (values: LoginValues) => {
    setFormError(null);
    try {
      const result = await authClient.signIn.email({
        email: values.email.trim().toLowerCase(),
        password: values.password,
        rememberMe: true,
      });

      if (result.error) {
        setFormError(friendlyAuthError(result.error.message));
        return;
      }

      // Drop any JWT cached for a previous account before loading the new profile.
      clearTokenCache();
      const session = await authClient.getSession();
      const role = session.data?.user?.role ?? "customer";
      const destination = role === "customer" && safeCallback ? safeCallback : getDashboardPath(role);

      toast.success("Welcome back!", { description: "You're signed in to CaterPro." });
      router.replace(destination);
      router.refresh();
    } catch (error) {
      setFormError(friendlyAuthError(getErrorMessage(error)));
    }
  };

  const handleGoogle = async () => {
    setFormError(null);
    setGoogleLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/dashboard`,
        errorCallbackURL: `${window.location.origin}/login`,
      });
      if (result?.error) {
        setFormError(
          friendlyOAuthError(result.error.message) ?? result.error.message ?? "Google sign-in is not available right now.",
        );
        setGoogleLoading(false);
      }
    } catch (error) {
      setFormError(friendlyOAuthError(getErrorMessage(error)) ?? getErrorMessage(error));
      setGoogleLoading(false);
    }
  };

  const registerHref = safeCallback
    ? `/register?callbackUrl=${encodeURIComponent(safeCallback)}`
    : "/register";

  return (
    <div className="space-y-5">
      {formError && <AuthError message={formError} />}

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogle}
        disabled={googleLoading || isSubmitting}
        className="h-12 w-full rounded-full border-border bg-background text-sm font-semibold text-foreground hover:bg-secondary/60"
      >
        {googleLoading ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon className="size-4" />}
        Continue with Google
      </Button>

      <div className="flex items-center gap-3 text-[0.68rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" /> or continue with email <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-foreground">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            className={`input-base h-11 ${errors.email ? "border-destructive" : ""}`}
            {...register("email")}
          />
          {errors.email && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="block text-sm font-medium text-foreground">
              Password
            </label>
            <span className="text-xs text-muted-foreground">Minimum 8 characters</span>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className={`input-base h-11 pr-11 ${errors.password ? "border-destructive" : ""}`}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 h-12 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Signing you in…
            </>
          ) : (
            <>
              <LogIn className="size-4" /> Sign in to CaterPro
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New to CaterPro?{" "}
        <Link href={registerHref} className="font-semibold text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>

      <div className="rounded-2xl bg-secondary/55 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">Catering manager?</span> Manager accounts are created and
        approved by the CaterPro admin team.{" "}
        <Link href="/contact?topic=partner" className="font-semibold text-primary underline-offset-4 hover:underline">
          Apply as a partner
        </Link>
      </div>
    </div>
  );
}
